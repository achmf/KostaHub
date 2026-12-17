import { z } from 'zod'
import { Kelamin, KategoriHewan } from '@prisma/client'
import { BATAS, pesanMaks } from '../batas-kolom'
import { rupiahOpsional } from './transaksi.schema'
import { beratOpsional, tanggalKejadian } from './umum'

export const hewanSchema = z.object({
  rfidUid: z.string().optional().nullable(),
  nama: z.string().max(BATAS.namaHewan, pesanMaks('Nama', BATAS.namaHewan)).optional(),
  kelamin: z.nativeEnum(Kelamin, { error: 'Pilih jenis kelamin' }),
  kategori: z.nativeEnum(KategoriHewan, { error: 'Pilih kategori hewan' }),
  berat: beratOpsional,
  tanggalLahir: tanggalKejadian('Tanggal lahir'),
  hargaTaksiran: rupiahOpsional,
  bapakId: z.string().optional(),
  indukId: z.string().optional(),
  farmId: z.string().optional(), // Dibutuhkan untuk Super Admin saat tambah
}).refine(
  d => {
    if (d.kategori === 'INDUKAN' || d.kategori === 'DARA') return d.kelamin === 'BETINA'
    if (d.kategori === 'PEJANTAN' || d.kategori === 'JANTAN_MUDA') return d.kelamin === 'JANTAN'
    return true
  },
  { message: 'Kategori tidak sesuai kelamin', path: ['kategori'] },
)
