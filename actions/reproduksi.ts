'use server'

import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { ambilOrangTua } from '@/lib/silsilah'
import { checkInbreeding } from '@/lib/inbreeding'
import { generateNotifikasiOtomatis } from '@/lib/notifikasi-generator'
import { withMutationAuth } from '@/lib/auth'
import { invalidateHewan, invalidateNotifikasi, invalidateReproduksi } from '@/lib/cache-invalidation'
import { buatTag } from '@/services/tag.service'
import { kodeFarmTeks } from '@/lib/tag-hewan'
import { bacaFormHasil, hasilLahirSchema, perkawinanSchema } from '@/lib/validations/reproduksi.schema'
import { umurBulan } from '@/lib/tanggal'
import { statusHewan, alasanTidakAktif } from '@/lib/hewan-aktif'

export type TambahReproduksiState = {
  warning?: boolean
  sharedAncestors?: { id: string; tag: string; nama: string | null; kelamin: string }[]
  error?: string
} | null

export const tambahReproduksi = withMutationAuth(async (session, formData: FormData): Promise<TambahReproduksiState> => {
  const parsed = perkawinanSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { indukId, pejantanId, tanggalKawin } = parsed.data

  const induk = await prisma.hewan.findUnique({ where: { id: indukId } })
  if (!induk) return { error: 'Induk tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && induk.farmId !== session.activeFarmId) {
    return { error: 'Akses ditolak' }
  }
  const ortu = await ambilOrangTua([indukId, pejantanId])
  const pejantan = ortu.get(pejantanId)
  if (!pejantan) return { error: 'Pejantan tidak ditemukan' }
  if (pejantan.kelamin !== 'JANTAN') return { error: 'Bapak harus jantan' }
  if (induk.kelamin !== 'BETINA') return { error: 'Induk harus betina' }
  if (pejantan.farmId !== induk.farmId) return { error: 'Orang tua harus dari farm yang sama' }
  if (pejantan.tidakAktif || ortu.get(indukId)?.tidakAktif) return { error: 'Induk/pejantan sudah mati atau terjual' }
  // Umur dihitung pada tanggal kawin, bukan hari ini: perkawinan lampau tetap harus memenuhi batas umur saat itu.
  if (umurBulan(induk.tanggalLahir, tanggalKawin) < 8 || umurBulan(pejantan.tanggalLahir, tanggalKawin) < 8) {
    return { error: 'Induk dan pejantan minimal berumur 8 bulan saat kawin' }
  }
  const masihHamil = await prisma.reproduksi.count({ where: { indukId, status: 'HAMIL' } })
  if (masihHamil > 0) return { error: 'Induk ini masih tercatat hamil' }
  // Override kawin sedarah hanya untuk Super Admin dan Owner — jangan percaya hidden field dari client
  const forceSubmit = formData.get('forceSubmit') === 'true' && (session.role === 'SUPER_ADMIN' || session.role === 'OWNER')

  // Estimasi lahir = +150 hari
  const estimasiLahir = new Date(tanggalKawin)
  estimasiLahir.setDate(estimasiLahir.getDate() + 150)

  // Cek inbreeding jika bukan force submit
  if (!forceSubmit) {
    const inbreedingResult = await checkInbreeding(indukId, pejantanId)
    if (inbreedingResult.isRisk) {
      return {
        warning: true,
        sharedAncestors: inbreedingResult.sharedAncestors,
      }
    }
  }

  const tersimpan = await prisma.$transaction(async (tx) => {
    // Kunci baris induk supaya dua kiriman bersamaan tidak membuat dua kehamilan
    await tx.$queryRaw`SELECT 1 FROM "Hewan" WHERE "id" = ${indukId} FOR UPDATE`
    if (await tx.reproduksi.count({ where: { indukId, status: 'HAMIL' } })) return false
    await tx.reproduksi.create({
      data: { indukId, pejantanId, tanggalKawin, estimasiLahir, status: 'HAMIL', inbreedingWarning: forceSubmit },
    })
    return true
  })
  if (!tersimpan) return { error: 'Induk ini masih tercatat hamil' }

  // Notifikasi H-7 dibuat generator; jalankan sekarang supaya push langsung terkirim jika sudah dekat
  after(() => generateNotifikasiOtomatis(induk.farmId))

  invalidateReproduksi()
  redirect('/reproduksi')
})

export type CatatHasilState = { success: true; jumlahAnak: number; tags: string[] } | { error: string }

/**
 * Menutup kehamilan: LAHIR (anak otomatis terdaftar dengan induk & pejantan → silsilah ikut terbentuk)
 * atau GAGAL (keguguran). Hanya untuk status HAMIL.
 */
export const catatHasilReproduksi = withMutationAuth(async (session, reproduksiId: string, formData: FormData): Promise<CatatHasilState> => {
  const repro = await prisma.reproduksi.findUnique({
    where: { id: reproduksiId },
    include: { induk: { select: { farmId: true, farm: { select: { kode: true } }, kematian: { select: { id: true } }, penjualan: { select: { id: true } } } } },
  })
  if (!repro) return { error: 'Data kehamilan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && repro.induk.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }
  const alasan = alasanTidakAktif(statusHewan(repro.induk))
  if (alasan) return { error: alasan }
  if (repro.status !== 'HAMIL') return { error: 'Hasil kehamilan ini sudah pernah dicatat' }

  const pengingatLahir = { farmId: repro.induk.farmId, refKey: { in: [`LAHIR-${reproduksiId}`, `TELAT-${reproduksiId}`] } }
  const hasil = formData.get('hasil')
  if (hasil === 'GAGAL') {
    const { count } = await prisma.reproduksi.updateMany({ where: { id: reproduksiId, status: 'HAMIL' }, data: { status: 'GAGAL' } })
    if (count === 0) return { error: 'Hasil kehamilan ini sudah pernah dicatat' }
    await prisma.notifikasi.deleteMany({ where: pengingatLahir })
    invalidateReproduksi()
    revalidatePath('/reproduksi')
    return { success: true, jumlahAnak: 0, tags: [] }
  }
  if (hasil !== 'LAHIR') return { error: 'Pilih hasil kehamilan: lahir atau gagal' }

  const parsed = hasilLahirSchema.safeParse(bacaFormHasil(Object.fromEntries(formData)))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { tanggalLahir, anak } = parsed.data

  if (tanggalLahir < repro.tanggalKawin) return { error: 'Tanggal lahir tidak boleh sebelum tanggal kawin' }

  const farmId = repro.induk.farmId

  const tags = await prisma.$transaction(async (tx) => {
    // Klaim dulu: kiriman kedua yang bersamaan tidak boleh mendaftarkan anak dua kali
    const { count } = await tx.reproduksi.updateMany({ where: { id: reproduksiId, status: 'HAMIL' }, data: { status: 'LAHIR' } })
    if (count === 0) return null
    const tags = await buatTag(tx, kodeFarmTeks(repro.induk.farm.kode), tanggalLahir, anak.map((a) => a.kelamin))
    const ids: string[] = []
    for (const [i, a] of anak.entries()) {
      const kid = await tx.hewan.create({
        data: {
          tag: tags[i],
          kelamin: a.kelamin,
          kategori: 'ANAKAN',
          tanggalLahir,
          berat: a.berat ?? null,
          farmId,
          indukId: repro.indukId,
          bapakId: repro.pejantanId,
        },
      })
      if (a.berat !== undefined) {
        await tx.beratBadan.create({ data: { hewanId: kid.id, tanggal: tanggalLahir, berat: a.berat, catatan: 'Berat lahir' } })
      }
      ids.push(kid.id)
    }
    await tx.reproduksi.update({
      where: { id: reproduksiId },
      data: { anakId: ids[0], anakTag: tags.join(', ') },
    })
    await tx.notifikasi.deleteMany({ where: pengingatLahir })
    return tags
  })
  if (!tags) return { error: 'Hasil kehamilan ini sudah pernah dicatat' }

  invalidateReproduksi()
  invalidateHewan()
  revalidatePath('/reproduksi')
  return { success: true, jumlahAnak: anak.length, tags }
})

export const hapusReproduksi = withMutationAuth(async (session, id: string) => {
  const repro = await prisma.reproduksi.findUnique({
    where: { id },
    include: { induk: { select: { farmId: true } } },
  })
  if (!repro) return { error: 'Data kehamilan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && repro.induk.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }
  // LAHIR: anak sudah terdaftar dengan induk & pejantan ini
  if (repro.status === 'LAHIR') return { error: 'Kehamilan dengan kelahiran tercatat tidak bisa dihapus' }

  await prisma.$transaction(async (tx) => {
    await tx.reproduksi.delete({ where: { id } })
    await tx.notifikasi.deleteMany({ where: { farmId: repro.induk.farmId, refKey: { in: [`LAHIR-${id}`, `TELAT-${id}`] } } })
  })

  invalidateReproduksi()
  invalidateNotifikasi()
  revalidatePath('/reproduksi')
  revalidatePath(`/hewan/${repro.indukId}`)
  return { success: true as const }
})
