import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'
import { tanggalKejadian } from './umum'

// Terima "Rp 1.500.000" / "1.500.000" / 1500000; buang semua non-digit.
// "-5" jadi "5" (tanda minus ikut dibuang), jadi tolak lewat cek bahwa input tidak mengandung "-".
export const rupiah = z
  .preprocess(
    (v) => {
      const s = String(v ?? '')
      return s.includes('-') ? 0 : Number(s.replace(/\D/g, ''))
    },
    z.number().int().positive('Harga harus lebih dari 0').max(2_147_483_647, 'Harga terlalu besar'),
  ) as z.ZodType<number>

export const rupiahOpsional = z.preprocess(
  (v) => (v === undefined || v === null || String(v).trim() === '' ? undefined : v),
  rupiah.optional(),
)

export const penjualanSchema = z.object({
  tanggalJual: tanggalKejadian('Tanggal penjualan'),
  harga: rupiah,
  pembeli: z.string().trim().min(1, 'Nama pembeli wajib diisi').max(BATAS.pihak, pesanMaks('Nama pembeli', BATAS.pihak)),
  kontakPembeli: z.string().max(BATAS.kontak, pesanMaks('Kontak pembeli', BATAS.kontak)).optional(),
  catatan: z.string().max(BATAS.catatan, pesanMaks('Catatan', BATAS.catatan)).optional(),
})

export const pembelianSchema = z.object({
  tanggalBeli: tanggalKejadian('Tanggal pembelian'),
  harga: rupiah,
  penjual: z.string().trim().min(1, 'Nama penjual wajib diisi').max(BATAS.pihak, pesanMaks('Nama penjual', BATAS.pihak)),
  catatan: z.string().max(BATAS.catatan, pesanMaks('Catatan', BATAS.catatan)).optional(),
})

export type PenjualanData = z.infer<typeof penjualanSchema>
export type PembelianData = z.infer<typeof pembelianSchema>
