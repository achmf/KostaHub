'use server'

import { prisma } from '@/lib/prisma'
import { withAuth, withMutationAuth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { invalidateBerat } from '@/lib/cache-invalidation'
import { beratSchema } from '@/lib/validations/umum'
import { statusHewan, alasanTidakAktif } from '@/lib/hewan-aktif'

import { redirect } from 'next/navigation'

export const addBeratBadan = withMutationAuth(async (session, formData: FormData) => {
  const parsed = beratSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { hewanId, berat, tanggal, catatan } = parsed.data

  const hewan = await prisma.hewan.findUnique({ where: { id: hewanId }, include: { kematian: true, penjualan: true } })
  if (!hewan) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) {
    return { error: 'Akses ditolak' }
  }
  const alasan = alasanTidakAktif(statusHewan(hewan))
  if (alasan) return { error: alasan }

  // Hewan.berat = penimbangan bertanggal terbaru, bukan input terakhir (backdate aman)
  await prisma.$transaction(async (tx) => {
    await tx.beratBadan.create({ data: { hewanId, berat, tanggal, catatan: catatan || null } })
    const terbaru = await tx.beratBadan.findFirst({
      where: { hewanId },
      orderBy: [{ tanggal: 'desc' }, { createdAt: 'desc' }],
    })
    await tx.hewan.update({ where: { id: hewanId }, data: { berat: terbaru?.berat ?? berat } })
  })

  invalidateBerat()
  revalidatePath(`/hewan/${hewanId}`)
  redirect('/berat')
})

export const hapusBeratBadan = withMutationAuth(async (session, id: string) => {
  const rec = await prisma.beratBadan.findUnique({
    where: { id },
    include: { hewan: { select: { farmId: true } } },
  })
  if (!rec) return { error: 'Data penimbangan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && rec.hewan.farmId !== session.activeFarmId) {
    return { error: 'Akses ditolak' }
  }

  // Hewan.berat kembali ke penimbangan terbaru yang tersisa (null jika habis)
  await prisma.$transaction(async (tx) => {
    await tx.beratBadan.delete({ where: { id } })
    const terbaru = await tx.beratBadan.findFirst({
      where: { hewanId: rec.hewanId },
      orderBy: [{ tanggal: 'desc' }, { createdAt: 'desc' }],
    })
    await tx.hewan.update({ where: { id: rec.hewanId }, data: { berat: terbaru?.berat ?? null } })
  })

  invalidateBerat()
  revalidatePath('/berat')
  revalidatePath(`/hewan/${rec.hewanId}`)
  return { success: true as const }
})

export const getBeratHistory = withAuth(async (session, hewanId: string) => {
  const hewan = await prisma.hewan.findUnique({ where: { id: hewanId } })
  if (!hewan) throw new Error('Hewan tidak ditemukan')
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) {
    throw new Error('Akses ditolak')
  }

  return prisma.beratBadan.findMany({
    where: { hewanId },
    orderBy: { tanggal: 'asc' }
  })
})
