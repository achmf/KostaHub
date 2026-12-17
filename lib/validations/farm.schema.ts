import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'

export const farmSchema = z.object({
  nama: z.string().min(3, { message: 'Nama farm minimal 3 karakter' }).max(BATAS.namaFarm, pesanMaks('Nama farm', BATAS.namaFarm)),
  alamat: z.string().max(BATAS.alamat, pesanMaks('Alamat', BATAS.alamat)).optional(),
  lat: z.coerce.number().optional().or(z.literal('')),
  lng: z.coerce.number().optional().or(z.literal('')),
  deskripsi: z.string().max(BATAS.deskripsi, pesanMaks('Deskripsi', BATAS.deskripsi)).optional(),
  status: z.string().optional(),
  geojson: z.string().max(BATAS.geojson, pesanMaks('Data area kandang', BATAS.geojson)).optional(),
  ownerId: z.string().optional(),
})

export const farmRegistrationSchema = z.object({
  farmNama: z.string().min(3, { message: 'Nama farm minimal 3 karakter' }).max(BATAS.namaFarm, pesanMaks('Nama farm', BATAS.namaFarm)),
  farmAlamat: z.string().max(BATAS.alamat, pesanMaks('Alamat', BATAS.alamat)).optional(),
  farmLat: z.coerce.number().optional().or(z.literal('')),
  farmLng: z.coerce.number().optional().or(z.literal('')),
  farmDeskripsi: z.string().max(BATAS.deskripsi, pesanMaks('Deskripsi', BATAS.deskripsi)).optional(),
  // farmSertifikat is a File object, zod can validate instance of File but we'll handle it manually for simplicity or use z.any()
})
