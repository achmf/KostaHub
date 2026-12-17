import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'
import { KategoriMedis } from '@prisma/client'
import { tanggalKejadian } from './umum'

export const medisSchema = z.object({
  tanggal: tanggalKejadian('Tanggal pemeriksaan'),
  kategori: z.nativeEnum(KategoriMedis, { error: 'Pilih kategori tindakan' }),
  diagnosis: z.string().trim().min(1, { message: 'Diagnosis wajib diisi' }).max(BATAS.diagnosis, pesanMaks('Diagnosis', BATAS.diagnosis)),
  obat: z.string().trim().min(1, { message: 'Nama obat wajib diisi' }).max(BATAS.obat, pesanMaks('Obat', BATAS.obat)).nullable().default(null),
  notes: z.string().trim().max(BATAS.catatanMedis, pesanMaks('Catatan', BATAS.catatanMedis)).default(''),
  dokter: z.string().trim().max(BATAS.namaDokter, pesanMaks('Nama dokter', BATAS.namaDokter)).default(''),
  tanggalLanjut: z.coerce.date({ error: 'Tanggal lanjut tidak valid' }).optional(),
}).refine(
  d => !d.tanggalLanjut || d.tanggalLanjut >= d.tanggal,
  { message: 'Tanggal kontrol lanjutan tidak boleh sebelum tanggal pemeriksaan', path: ['tanggalLanjut'] },
)

/** Isi form rekam medis menjadi bentuk yang dicek medisSchema; dipakai form dan server. */
export function bacaFormMedis(d: Record<string, unknown>) {
  const pilihan = d.obat_kategori
  return {
    tanggal: d.tanggal,
    kategori: d.kategori,
    diagnosis: d.diagnosis ?? '',
    obat: pilihan === 'LAINNYA' ? (d.obat_custom ?? '') : !pilihan || pilihan === 'NONE' || pilihan === 'TIDAK_ADA' ? null : pilihan,
    notes: d.notes ?? '',
    dokter: d.dokter ?? '',
    tanggalLanjut: d.butuhNotifikasi === 'on' || d.butuhNotifikasi === 'true' ? d.tanggalLanjut : undefined,
  }
}
