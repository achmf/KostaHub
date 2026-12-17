import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'
import { lewatHariIniWIB } from '../tanggal'

/** Tanggal kejadian: wajib, valid, dan tidak di masa depan menurut WIB. */
export const tanggalKejadian = (label: string) =>
  z.preprocess(
    (v) => (v ? new Date(v as string) : undefined), // new Date(null) akan menjadi 1 Januari 1970
    z
      .date({ error: (i) => `${label} ${i.input === undefined ? 'wajib diisi' : 'tidak valid'}` })
      .refine((t) => !lewatHariIniWIB(t), { message: `${label} tidak boleh di masa depan` }),
  )

/** Batas berat: sekitar dua kali bobot kambing Kosta jantan dewasa terberat. CHECK yang sama ada di database. */
export const BERAT_MAKS_KG = 100

/** Koma desimal ("32,5") diterima sama dengan titik; kosong = tidak diisi. */
export const beratOpsional = z.preprocess(
  (v) => (v == null || String(v).trim() === '' ? undefined : Number(String(v).trim().replace(',', '.'))),
  z
    .number({ error: 'Berat harus berupa angka, contoh 32,5' })
    .positive({ message: 'Berat harus lebih dari 0' })
    .max(BERAT_MAKS_KG, `Berat maksimal ${BERAT_MAKS_KG} kg`)
    .optional(),
)

export const beratSchema = z.object({
  hewanId: z.string({ error: 'Hewan tidak dipilih' }).min(1, 'Hewan tidak dipilih'),
  berat: beratOpsional.refine((v) => v !== undefined, { message: 'Berat wajib diisi' }).transform((v) => v as number),
  tanggal: tanggalKejadian('Tanggal penimbangan'),
  catatan: z.string().trim().max(BATAS.catatan, pesanMaks('Catatan', BATAS.catatan)).optional(),
})
