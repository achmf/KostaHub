import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'
import { KategoriMedis } from '@prisma/client'

export const medisSchema = z.object({
  tanggal: z.coerce.date({ error: 'Tanggal tidak valid' }),
  kategori: z.nativeEnum(KategoriMedis, { error: 'Kategori tidak valid' }),
  diagnosis: z.string().trim().min(1, { message: 'Diagnosis wajib diisi' }).max(BATAS.diagnosis, pesanMaks('Diagnosis', BATAS.diagnosis)),
  obat: z.string().trim().max(BATAS.obat, pesanMaks('Obat', BATAS.obat)).nullable().default(null),
  notes: z.string().trim().max(BATAS.catatanMedis, pesanMaks('Catatan', BATAS.catatanMedis)).default(''),
  dokter: z.string().trim().max(BATAS.namaDokter, pesanMaks('Nama dokter', BATAS.namaDokter)).default(''),
  tanggalLanjut: z.coerce.date({ error: 'Tanggal lanjut tidak valid' }).optional(),
}).refine(
  d => !d.tanggalLanjut || d.tanggalLanjut >= d.tanggal,
  { message: 'Tanggal kontrol lanjutan tidak boleh sebelum tanggal pemeriksaan', path: ['tanggalLanjut'] },
)
