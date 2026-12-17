import { prisma } from '@/lib/prisma'
import { Prisma, type PenyebabKematian } from '@prisma/client'
import type { SessionData } from '@/services/hewan.service'
import { lewatHariIniWIB } from '@/lib/tanggal'
import { alasanTidakAktif } from '@/lib/hewan-aktif'
import { hapusPengingat } from '@/services/pengingat.service'

export type CatatKematianData = {
  tanggalMati: Date
  penyebab: PenyebabKematian
  catatan?: string | null
}

/**
 * Catat kematian hewan. Satu hewan hanya bisa mati satu kali (dijaga oleh @unique di DB).
 */
export async function catatKematianLogic(hewanId: string, data: CatatKematianData, session: SessionData) {
  const hewan = await prisma.hewan.findUnique({ where: { id: hewanId }, include: { penjualan: { select: { id: true } } } })
  if (!hewan) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }
  if (hewan.penjualan) return { error: alasanTidakAktif('TERJUAL') }

  const existing = await prisma.kematianHewan.findUnique({ where: { hewanId } })
  if (existing) return { error: 'Hewan ini sudah tercatat mati' }

  if (lewatHariIniWIB(data.tanggalMati) || data.tanggalMati < hewan.tanggalLahir) return { error: 'Tanggal kematian tidak valid' }

  // Kehamilan yang masih berjalan ikut ditutup supaya tidak jadi data yatim
  const tutup = await prisma.reproduksi.findMany({ where: { indukId: hewanId, status: 'HAMIL' }, select: { id: true } })
  try {
    await prisma.$transaction([
      prisma.kematianHewan.create({
        data: {
          hewanId,
          tanggalMati: data.tanggalMati,
          penyebab: data.penyebab,
          catatan: data.catatan || null,
        },
      }),
      prisma.reproduksi.updateMany({ where: { indukId: hewanId, status: 'HAMIL' }, data: { status: 'GAGAL' } }),
      ...(await hapusPengingat(hewan.farmId, hewanId, tutup.map((r) => r.id))),
    ])
  } catch (e) {
    // Dua pencatatan bersamaan: unique hewanId menolak yang kedua
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return { error: 'Hewan ini sudah tercatat mati' }
    throw e
  }
  return { success: true }
}

/**
 * Batalkan pencatatan kematian (undo). Hapus record KematianHewan.
 */
export async function batalkanKematianLogic(hewanId: string, session: SessionData) {
  const hewan = await prisma.hewan.findUnique({ where: { id: hewanId } })
  if (!hewan) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }

  const existing = await prisma.kematianHewan.findUnique({ where: { hewanId } })
  if (!existing) return { error: 'Tidak ada catatan kematian untuk hewan ini' }

  await prisma.kematianHewan.delete({ where: { hewanId } })
  return { success: true, message: 'Kematian dibatalkan. Status kehamilan yang sudah ditutup tidak berubah.' }
}

/**
 * Hitung jumlah kematian di sebuah farm, dengan filter periode opsional.
 */
export async function countKematianFarm(farmId: string | null, from?: Date, to?: Date) {
  const tanggalFilter = from || to ? {
    tanggalMati: {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    },
  } : {}

  return prisma.kematianHewan.count({
    where: {
      ...(farmId ? { hewan: { farmId } } : {}),
      ...tanggalFilter,
    },
  })
}

/**
 * Hitung jumlah hewan yang pernah mati di beberapa farm sekaligus (batch, efisien untuk analytics).
 * Returns map: farmId -> jumlah mati
 */
export async function countKematianPerFarm(farmIds: string[], from?: Date, to?: Date) {
  const tanggalFilter = from || to ? {
    tanggalMati: {
      ...(from ? { gte: from } : {}),
      ...(to ? { lte: to } : {}),
    },
  } : {}

  const results = await prisma.kematianHewan.findMany({
    where: {
      hewan: { farmId: { in: farmIds } },
      ...tanggalFilter,
    },
    select: { hewan: { select: { farmId: true } } },
  })

  const countMap = new Map<string, number>(farmIds.map(id => [id, 0]))
  results.forEach(r => {
    const fid = r.hewan.farmId
    countMap.set(fid, (countMap.get(fid) ?? 0) + 1)
  })
  return countMap
}
