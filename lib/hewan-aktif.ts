import type { Prisma } from '@prisma/client'
import { lewatHariIniWIB } from '@/lib/tanggal'

/** Hewan yang masih hidup dan belum terjual. Pakai di semua query "hewan aktif". */
export const HEWAN_AKTIF = { kematian: { is: null }, penjualan: { is: null } } satisfies Prisma.HewanWhereInput

export type StatusHewan = 'AKTIF' | 'MATI' | 'TERJUAL'

/** MATI menang atas TERJUAL (tidak seharusnya terjadi bersamaan). */
export function statusHewan(h: { kematian?: unknown | null; penjualan?: unknown | null }): StatusHewan {
  if (h.kematian) return 'MATI'
  if (h.penjualan) return 'TERJUAL'
  return 'AKTIF'
}

export function alasanTidakAktif(s: StatusHewan): string | null {
  if (s === 'MATI') return 'Hewan sudah tercatat mati'
  if (s === 'TERJUAL') return 'Hewan sudah terjual'
  return null
}

/** Tanggal transaksi (jual/beli) tidak boleh di masa depan atau sebelum hewan lahir. */
export function validasiTanggalTransaksi(tanggal: Date, tanggalLahir: Date): boolean {
  return !lewatHariIniWIB(tanggal) && tanggal >= tanggalLahir
}
