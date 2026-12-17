import type { Prisma } from '@prisma/client'
import { awalanTag, bentukTag, duaDigitTahunWIB, urutBerikutnya, type KelaminHewan } from '@/lib/tag-hewan'

/** Buat satu tag per kelamin yang diminta, berurutan. Wajib dipanggil di transaksi yang sama dengan penyimpanan hewan. */
export async function buatTag(
  tx: Prisma.TransactionClient,
  kodeFarm: string,
  tanggalLahir: Date,
  kelamin: KelaminHewan[],
): Promise<string[]> {
  const tahun = duaDigitTahunWIB(tanggalLahir)
  const awalan = awalanTag(tahun, kodeFarm)
  // Dua petugas menyimpan bersamaan: yang kedua menunggu sampai transaksi pertama selesai, jadi nomor tidak kembar
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${awalan}))`
  // Semua farm, bukan hanya farm ini: hewan yang sudah ditransfer tetap memakai nomor dari farm asalnya
  const ada = await tx.hewan.findMany({ where: { tag: { startsWith: awalan } }, select: { tag: true } })
  const mulai = urutBerikutnya(ada.map((h) => h.tag), awalan)
  return kelamin.map((k, i) => bentukTag({ tahun, kodeFarm, kelamin: k, urut: mulai + i }))
}
