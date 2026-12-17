import { prisma } from '@/lib/prisma'
import { hariIniWIB } from '@/lib/tanggal'
import { cekOrangTua } from '@/lib/aturan-silsilah'
import { ambilOrangTua, getAncestorIds } from '@/lib/silsilah'
import { type Kelamin, type KategoriHewan } from '@prisma/client'
import { statusHewan, alasanTidakAktif, validasiTanggalTransaksi } from '@/lib/hewan-aktif'
import { BATAS, pesanMaks } from '@/lib/batas-kolom'
import { buatTag } from '@/services/tag.service'
import { TAG_REGEX, bentukTag, duaDigitTahunWIB, kodeFarmTeks } from '@/lib/tag-hewan'
import type { PembelianData } from '@/lib/validations/transaksi.schema'

export type SessionData = { role: string; activeFarmId?: string | null }

export async function createHewanLogic(data: any, session: SessionData, overrideFarmId?: string, pembelian?: PembelianData) {
  const farmId = session.role === 'SUPER_ADMIN' ? overrideFarmId : session.activeFarmId
  if (!farmId) return { error: 'Farm harus dipilih' }

  const farm = await prisma.farm.findUnique({ where: { id: farmId }, select: { kode: true } })
  if (!farm) return { error: 'Farm tidak ditemukan' }

  if (data.rfidUid) {
    const checkRfid = await prisma.tagRfid.findUnique({ where: { rfidUid: data.rfidUid } })
    if (checkRfid) return { error: `RFID UID "${data.rfidUid}" sudah terdaftar di sistem` }
  }

  const bapakId: string | undefined = data.bapakId || undefined
  const indukId: string | undefined = data.indukId || undefined
  const ortu = await ambilOrangTua([bapakId, indukId])
  if ((bapakId && !ortu.has(bapakId)) || (indukId && !ortu.has(indukId))) return { error: 'Orang tua tidak ditemukan' }
  const errOrtu = cekOrangTua({
    anak: { farmId, tanggalLahir: data.tanggalLahir },
    bapak: bapakId ? ortu.get(bapakId) : null,
    induk: indukId ? ortu.get(indukId) : null,
  })
  if (errOrtu) return { error: errOrtu }

  // Validasi sebelum menulis apa pun; pembelian dibuat nested sehingga satu transaksi dengan hewan
  if (pembelian && !validasiTanggalTransaksi(pembelian.tanggalBeli, data.tanggalLahir)) return { error: 'Tanggal pembelian tidak valid' }

  await prisma.$transaction(async (tx) => {
    const [tag] = await buatTag(tx, kodeFarmTeks(farm.kode), data.tanggalLahir, [data.kelamin])
    await tx.hewan.create({ data: {
      tag,
      nama: data.nama || null,
      kelamin: data.kelamin as Kelamin,
      kategori: data.kategori as KategoriHewan,
      berat: typeof data.berat === 'number' ? data.berat : null,
      ...(typeof data.berat === 'number' && { beratHistory: { create: { tanggal: new Date(hariIniWIB()), berat: data.berat, catatan: 'Berat awal' } } }),
      hargaTaksiran: data.hargaTaksiran ?? null,
      tanggalLahir: data.tanggalLahir,
      farmId,
      bapakId: data.bapakId || null,
      indukId: data.indukId || null,
      ...(data.rfidUid && { tagsRfid: { create: { rfidUid: data.rfidUid } } }),
      ...(pembelian && { pembelian: { create: { tanggalBeli: pembelian.tanggalBeli, harga: pembelian.harga, penjual: pembelian.penjual, catatan: pembelian.catatan || null } } }),
    } })
  })
  return { success: true }
}

export async function transferHewanLogic(hewanId: string, toFarmId: string, alasan: string | undefined, session: SessionData) {
  const hewan = await prisma.hewan.findUnique({ where: { id: hewanId }, include: { kematian: true, penjualan: true } })
  if (!hewan) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }
  const alasanNonaktif = alasanTidakAktif(statusHewan(hewan))
  if (alasanNonaktif) return { error: alasanNonaktif }
  if (alasan && alasan.length > BATAS.alasanTransfer) return { error: pesanMaks('Alasan', BATAS.alasanTransfer) }
  if (hewan.farmId === toFarmId) return { error: 'Hewan sudah berada di farm tersebut' }

  const tagConflict = await prisma.hewan.findUnique({ where: { tag_farmId: { tag: hewan.tag, farmId: toFarmId } } })
  if (tagConflict) return { error: `Transfer gagal: Tag "${hewan.tag}" sudah digunakan di farm tujuan.` }

  await prisma.$transaction([
    prisma.transferHewan.create({
      data: { hewanId, fromFarmId: hewan.farmId, toFarmId, alasan: alasan || null, tanggal: new Date() }
    }),
    prisma.hewan.update({ where: { id: hewanId }, data: { farmId: toFarmId } })
  ])
  return { success: true }
}

export async function editHewanLogic(hewanId: string, data: any, session: SessionData) {
  const existing = await prisma.hewan.findUnique({ 
    where: { id: hewanId },
    include: { tagsRfid: { where: { status: 'AKTIF' } }, kematian: true, penjualan: true, farm: { select: { kode: true } } }
  })
  if (!existing) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && existing.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }
  const alasan = alasanTidakAktif(statusHewan(existing))
  if (alasan) return { error: alasan }

  const activeTag = existing.tagsRfid[0]

  if (data.rfidUid && (!activeTag || activeTag.rfidUid !== data.rfidUid)) {
    const checkRfid = await prisma.tagRfid.findUnique({ where: { rfidUid: data.rfidUid } })
    if (checkRfid) return { error: `RFID UID "${data.rfidUid}" sudah digunakan oleh hewan lain` }
  }

  // Hanya orang tua yang diganti yang divalidasi; data lama yang tidak valid tetap bisa diedit (trade-off yang disetujui)
  const bapakId: string | undefined = data.bapakId && data.bapakId !== existing.bapakId ? data.bapakId : undefined
  const indukId: string | undefined = data.indukId && data.indukId !== existing.indukId ? data.indukId : undefined
  const ortu = await ambilOrangTua([bapakId, indukId])
  if ((bapakId && !ortu.has(bapakId)) || (indukId && !ortu.has(indukId))) return { error: 'Orang tua tidak ditemukan' }
  const errOrtu = cekOrangTua({
    anak: { id: hewanId, farmId: existing.farmId, tanggalLahir: data.tanggalLahir },
    bapak: bapakId ? ortu.get(bapakId) : null,
    induk: indukId ? ortu.get(indukId) : null,
    leluhurBapak: bapakId ? await getAncestorIds(bapakId) : undefined,
    leluhurInduk: indukId ? await getAncestorIds(indukId) : undefined,
  })
  if (errOrtu) return { error: errOrtu }

  await prisma.$transaction(async (tx) => {
    // Form edit tidak mengirim rfidUid (undefined) → jangan sentuh tag; tag dikelola di HybridTagManager
    if (data.rfidUid !== undefined && data.rfidUid !== (activeTag?.rfidUid || null)) {
      if (activeTag) {
        await tx.tagRfid.update({ where: { id: activeTag.id }, data: { status: 'DICOPOT', tanggalCopot: new Date() } })
      }
      if (data.rfidUid) {
        await tx.tagRfid.create({ data: { hewanId, rfidUid: data.rfidUid } })
      }
    }

    // Tag memuat tahun lahir dan kelamin, jadi ikut berubah bila salah satunya dikoreksi; kode farm asal dipertahankan
    let tag = existing.tag
    const tahun = duaDigitTahunWIB(data.tanggalLahir)
    const formatBaru = TAG_REGEX.test(tag)
    const kodeFarm = formatBaru ? tag.slice(2, 4) : kodeFarmTeks(existing.farm.kode)
    if (!formatBaru || tag.slice(0, 2) !== tahun) {
      ;[tag] = await buatTag(tx, kodeFarm, data.tanggalLahir, [data.kelamin])
    } else {
      tag = bentukTag({ tahun, kodeFarm, kelamin: data.kelamin, urut: Number(tag.slice(5)) })
    }

    await tx.hewan.update({
      where: { id: hewanId },
      data: {
        tag,
        nama: data.nama || null,
        kelamin: data.kelamin as Kelamin,
        kategori: data.kategori as KategoriHewan,
        hargaTaksiran: data.hargaTaksiran ?? null,
        tanggalLahir: data.tanggalLahir,
        bapakId: data.bapakId || null,
        indukId: data.indukId || null,
      }
    })
  })

  return { success: true }
}
