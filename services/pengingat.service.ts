import { prisma } from '@/lib/prisma'

/**
 * Operasi penghapus pengingat otomatis (kontrol medis, kelahiran, penimbangan) milik hewan yang mati atau terjual.
 * Dijalankan di dalam transaksi pemanggil. Kuncinya mengikuti refKey di lib/notifikasi-generator.ts.
 */
export async function hapusPengingat(farmId: string, hewanId: string, reproduksiIds: string[]) {
  const medis = await prisma.rekamMedis.findMany({ where: { hewanId, tanggalLanjut: { not: null } }, select: { id: true } })
  return [
    prisma.notifikasi.deleteMany({
      where: {
        farmId,
        OR: [
          { refKey: { in: [...medis.map((m) => `MEDIS-${m.id}`), ...reproduksiIds.flatMap((id) => [`LAHIR-${id}`, `TELAT-${id}`])] } },
          { refKey: { startsWith: `BERAT-${hewanId}-` } },
        ],
      },
    }),
  ]
}
