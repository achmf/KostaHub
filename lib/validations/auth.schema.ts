import { z } from 'zod'
import { BATAS, pesanMaks } from '../batas-kolom'

const maks = (label: string, n: number) => [n, pesanMaks(label, n)] as const
/** Kosong = tidak diisi. Maksimal 15 digit (E.164); "+", spasi, tanda hubung, dan kurung boleh. */
export const teleponSchema = z
  .string()
  .trim()
  .max(...maks('Nomor telepon', BATAS.telepon))
  .refine((v) => v === '' || (/^\+?[0-9 ()-]+$/.test(v) && /^\d{8,15}$/.test(v.replace(/\D/g, ''))), {
    message: 'Nomor telepon harus 8 sampai 15 digit angka',
  })
  .optional()

export const loginSchema = z.object({
  email: z.string().email({ message: 'Email tidak valid' }),
  password: z.string().min(1, { message: 'Password wajib diisi' }),
})

export const registerOwnerSchema = z.object({
  name: z.string().min(3, { message: 'Nama minimal 3 karakter' }).max(...maks('Nama', BATAS.namaOrang)),
  email: z.string().email({ message: 'Email tidak valid' }).max(...maks('Email', BATAS.email)),
  password: z.string().min(6, { message: 'Password minimal 6 karakter' }).max(...maks('Password', BATAS.passwordMaks)),
  phone: teleponSchema,
})

export const updateProfileSchema = z.object({
  name: z.string().min(3, { message: 'Nama minimal 3 karakter' }).max(...maks('Nama', BATAS.namaOrang)),
  phone: teleponSchema,
})

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, { message: 'Password lama wajib diisi' }),
  newPassword: z.string().min(6, { message: 'Password baru minimal 6 karakter' }).max(...maks('Password baru', BATAS.passwordMaks)),
  confirmPassword: z.string().min(6, { message: 'Konfirmasi password wajib diisi' }),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'Password baru dan konfirmasi tidak cocok',
  path: ['confirmPassword'],
})

export const createStaffSchema = z.object({
  name: z.string().min(1, { message: 'Nama wajib diisi' }).max(...maks('Nama', BATAS.namaOrang)),
  email: z.email({ message: 'Email tidak valid' }).max(...maks('Email', BATAS.email)),
  password: z.string().min(6, { message: 'Password minimal 6 karakter' }).max(...maks('Password', BATAS.passwordMaks)),
  phone: teleponSchema,
})

export const updateStaffSchema = createStaffSchema.omit({ email: true }).extend({
  password: createStaffSchema.shape.password.or(z.literal('')),
})

export const resetPasswordSchema = z.object({
  password: z.string().min(6, { message: 'Password minimal 6 karakter' }).max(...maks('Password', BATAS.passwordMaks)),
})
