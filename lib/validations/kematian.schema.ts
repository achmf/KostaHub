import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'
import { PenyebabKematian } from '@prisma/client'
import { tanggalKejadian } from './umum'

export const kematianSchema = z.object({
  tanggalMati: tanggalKejadian('Tanggal kematian'),
  penyebab: z.nativeEnum(PenyebabKematian, { error: 'Penyebab kematian tidak valid' }),
  catatan: z.string().max(BATAS.catatan, pesanMaks('Catatan', BATAS.catatan)).optional(),
})
