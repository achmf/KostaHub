import { Prisma } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import type { SessionData } from '@/services/hewan.service'
import type { PenjualanData } from '@/lib/validations/transaksi.schema'
import { hapusPengingat } from '@/services/pengingat.service'
import { alasanTidakAktif, statusHewan, validasiTanggalTransaksi } from '@/lib/hewan-aktif'

/**
 * Catat penjualan hewan. Status reproduksi sengaja tidak diubah.
 */
export async function catatPenjualanLogic(hewanId: string, data: PenjualanData, session: SessionData) {
  const hewan = await prisma.hewan.findUnique({
    where: { id: hewanId },
    include: { kematian: { select: { id: true } }, penjualan: { select: { id: true } } },
  })
  if (!hewan) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }

  const alasan = alasanTidakAktif(statusHewan(hewan))
  if (alasan) return { error: alasan }

  if (!validasiTanggalTransaksi(data.tanggalJual, hewan.tanggalLahir)) return { error: 'Tanggal penjualan tidak valid' }

  const hamil = await prisma.reproduksi.findMany({ where: { indukId: hewanId, status: 'HAMIL' }, select: { id: true } })
  try {
    await prisma.$transaction([
      prisma.penjualanHewan.create({
        data: {
          hewanId,
          tanggalJual: data.tanggalJual,
          harga: data.harga,
          pembeli: data.pembeli,
          kontakPembeli: data.kontakPembeli || null,
          catatan: data.catatan || null,
        },
      }),
      ...(await hapusPengingat(hewan.farmId, hewanId, hamil.map((r) => r.id))),
    ])
  } catch (e) {
    // Dua penjualan bersamaan: unique hewanId menolak yang kedua
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return { error: 'Hewan sudah terjual' }
    throw e
  }
  return { success: true }
}

/**
 * Batalkan penjualan (undo). Record dihapus, hewan kembali aktif dan bisa dijual lagi.
 */
export async function batalkanPenjualanLogic(hewanId: string, session: SessionData) {
  const hewan = await prisma.hewan.findUnique({ where: { id: hewanId } })
  if (!hewan) return { error: 'Hewan tidak ditemukan' }
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) return { error: 'Akses ditolak' }

  const existing = await prisma.penjualanHewan.findUnique({ where: { hewanId } })
  if (!existing) return { error: 'Tidak ada catatan penjualan untuk hewan ini' }

  await prisma.penjualanHewan.delete({ where: { hewanId } })
  return { success: true, message: 'Penjualan dibatalkan. Hewan kembali aktif.' }
}
