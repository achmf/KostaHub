import { z } from 'zod'
import { Kelamin } from '@prisma/client'
import { tanggalKejadian } from './umum'

// "1,8" (koma desimal Indonesia) diterima sama dengan "1.8"; kosong = tidak diisi
const beratLahir = z
  .string()
  .trim()
  .transform((v) => (v === '' ? undefined : Number(v.replace(',', '.'))))
  .refine((v) => v === undefined || (Number.isFinite(v) && v > 0 && v <= 15), {
    message: 'Berat lahir harus antara 0,1 – 15 kg',
  })

export const anakSchema = z.object({
  kelamin: z.nativeEnum(Kelamin, { error: 'Pilih kelamin anak' }),
  berat: beratLahir,
})

export const hasilLahirSchema = z
  .object({
    tanggalLahir: tanggalKejadian('Tanggal lahir'),
    anak: z.array(anakSchema).min(1).max(3, { message: 'Maksimal 3 anak per kelahiran' }),
  })

export const perkawinanSchema = z
  .object({
    indukId: z.string({ error: 'Induk tidak dipilih' }).min(1, 'Induk tidak dipilih'),
    pejantanId: z.string({ error: 'Pejantan tidak dipilih' }).min(1, 'Pejantan tidak dipilih'),
    tanggalKawin: tanggalKejadian('Tanggal kawin'),
  })
  .refine((d) => d.indukId !== d.pejantanId, { message: 'Induk dan pejantan tidak boleh hewan yang sama', path: ['pejantanId'] })

/** Isi form kelahiran menjadi bentuk yang dicek hasilLahirSchema; dipakai form dan server. */
export function bacaFormHasil(d: Record<string, unknown>) {
  const jumlah = Number(d.jumlahAnak)
  return {
    tanggalLahir: d.tanggalLahir,
    // Dibatasi supaya angka besar dari luar form tidak membuat daftar raksasa; lebih dari 3 ditolak skema
    anak: Array.from({ length: Number.isInteger(jumlah) ? Math.min(Math.max(jumlah, 0), 4) : 0 }, (_, i) => ({
      kelamin: d[`kelamin_${i}`],
      berat: String(d[`berat_${i}`] ?? ''),
    })),
  }
}
