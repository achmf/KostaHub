import { z } from 'zod'
import { FarmStatus } from '@prisma/client'
import { BATAS, pesanMaks } from '../batas-kolom'

// Kosong harus menjadi undefined lebih dulu: Number('') = 0, farm akan tersimpan di titik 0,0
const koordinat = (label: string, batas: number) =>
  z.preprocess(
    (v) => (v == null || String(v).trim() === '' ? undefined : Number(v)),
    z
      .number({ error: `${label} harus berupa angka` })
      .min(-batas, `${label} harus antara -${batas} dan ${batas}`)
      .max(batas, `${label} harus antara -${batas} dan ${batas}`)
      .optional(),
  )

const namaFarm = z.string({ error: 'Nama farm wajib diisi' }).trim().min(3, { message: 'Nama farm minimal 3 karakter' }).max(BATAS.namaFarm, pesanMaks('Nama farm', BATAS.namaFarm))
const alamat = z.string().trim().max(BATAS.alamat, pesanMaks('Alamat', BATAS.alamat)).optional()
const deskripsi = z.string().trim().max(BATAS.deskripsi, pesanMaks('Deskripsi', BATAS.deskripsi)).optional()

const titik = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]).rest(z.number())
const cincin = z
  .array(titik)
  .min(4) // segitiga: 3 titik + titik pertama diulang sebagai penutup
  .refine((c) => c[0][0] === c.at(-1)![0] && c[0][1] === c.at(-1)![1])
const poligon = z.object({ type: z.literal('Polygon'), coordinates: z.array(cincin).min(1) })
const areaKandang = z.union([poligon, z.object({ type: z.literal('Feature'), geometry: poligon })])

/** Pesan kesalahan area kandang, atau null bila teksnya poligon GeoJSON yang benar. */
export function salahGeojson(teks: unknown): string | null {
  if (typeof teks !== 'string') return 'Format area kandang tidak valid'
  if (teks.length > BATAS.geojson) return 'Area kandang terlalu rinci, kurangi jumlah titik'
  try {
    return areaKandang.safeParse(JSON.parse(teks)).success ? null : 'Area kandang harus berupa poligon dengan minimal 3 titik'
  } catch {
    return 'Format area kandang tidak valid'
  }
}

export const farmSchema = z.object({
  nama: namaFarm,
  alamat,
  lat: koordinat('Latitude', 90),
  lng: koordinat('Longitude', 180),
  deskripsi,
  status: z.nativeEnum(FarmStatus, { error: 'Status farm tidak valid' }).optional(),
  ownerId: z.string().optional(),
})

export const farmRegistrationSchema = z.object({
  farmNama: namaFarm,
  farmAlamat: alamat,
  farmLat: koordinat('Latitude', 90),
  farmLng: koordinat('Longitude', 180),
  farmDeskripsi: deskripsi,
  // farmSertifikat dicek terpisah oleh simpanFile (lib/storage.ts)
})
