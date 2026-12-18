import type { KategoriMedis } from '@prisma/client'

export type KelompokMedis = 'VAKSINASI' | 'VITAMIN' | 'PENGOBATAN' | 'PEMERIKSAAN' | 'PERAWATAN_LUKA' | 'LAINNYA'

const KELOMPOK: Record<KategoriMedis, KelompokMedis> = {
  VAKSINASI: 'VAKSINASI',
  VITAMIN: 'VITAMIN',
  PENGOBATAN: 'PENGOBATAN',
  PENGOBATAN_INFEKSI: 'PENGOBATAN',
  PENGOBATAN_PARASIT: 'PENGOBATAN',
  PEMERIKSAAN: 'PEMERIKSAAN',
  PEMERIKSAAN_RUTIN: 'PEMERIKSAAN',
  PERAWATAN_LUKA: 'PERAWATAN_LUKA',
  PARTUS: 'LAINNYA',
  POTONG_KUKU: 'LAINNYA',
  LAINNYA: 'LAINNYA',
}

export const LABEL_KELOMPOK_MEDIS: Record<KelompokMedis, string> = {
  VAKSINASI: 'Vaksinasi',
  VITAMIN: 'Vitamin',
  PENGOBATAN: 'Pengobatan',
  PEMERIKSAAN: 'Pemeriksaan',
  PERAWATAN_LUKA: 'Perawatan Luka',
  LAINNYA: 'Lainnya',
}

/** Kelompok laporan. Form menyimpan kategori rinci (mis. PENGOBATAN_INFEKSI), laporan merangkumnya. */
export const kelompokMedis = (kategori: string): KelompokMedis => KELOMPOK[kategori as KategoriMedis] ?? 'LAINNYA'
