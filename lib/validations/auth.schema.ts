import { z } from 'zod'
import { Role } from '@prisma/client'
import { BATAS, pesanMaks } from '../batas-kolom'
import { salahPassword, type IdentitasPassword } from './password'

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

const namaSchema = z.string({ error: 'Nama wajib diisi' }).trim().min(3, { message: 'Nama minimal 3 karakter' }).max(...maks('Nama', BATAS.namaOrang))
const emailSchema = z.string({ error: 'Email wajib diisi' }).trim().toLowerCase().max(...maks('Email', BATAS.email)).pipe(z.email({ message: 'Email tidak valid' }))
const wajib = (pesan: string) => z.string({ error: pesan }).min(1, { message: pesan })

/** Syarat password butuh nama dan email, jadi dicek pada tingkat objek. */
const cekPassword = (ctx: z.RefinementCtx, kolom: string, password: string, identitas: IdentitasPassword) => {
  const salah = salahPassword(password, identitas)
  if (salah) ctx.addIssue({ code: 'custom', message: salah, path: [kolom] })
}
const cekKonfirmasi = (ctx: z.RefinementCtx, password: string, konfirmasi: string) => {
  if (password !== konfirmasi) ctx.addIssue({ code: 'custom', message: 'Password dan konfirmasi tidak cocok', path: ['confirmPassword'] })
}

export const loginSchema = z.object({
  email: emailSchema,
  password: wajib('Password wajib diisi'),
})

const akunBaru = z.object({
  name: namaSchema,
  email: emailSchema,
  password: wajib('Password wajib diisi'),
  phone: teleponSchema,
})

export const registerOwnerSchema = akunBaru
  .extend({ confirmPassword: wajib('Konfirmasi password wajib diisi') })
  .superRefine((d, ctx) => {
    cekPassword(ctx, 'password', d.password, d)
    cekKonfirmasi(ctx, d.password, d.confirmPassword)
  })

export const updateProfileSchema = z.object({ name: namaSchema, phone: teleponSchema })

/** Dipakai halaman wajib ganti password; identitas diambil dari sesi. */
export const passwordBaruSchema = (identitas: IdentitasPassword) =>
  z
    .object({ newPassword: wajib('Password baru wajib diisi'), confirmPassword: wajib('Konfirmasi password wajib diisi') })
    .superRefine((d, ctx) => {
      cekPassword(ctx, 'newPassword', d.newPassword, identitas)
      cekKonfirmasi(ctx, d.newPassword, d.confirmPassword)
    })

export const changePasswordSchema = (identitas: IdentitasPassword) =>
  z.object({ currentPassword: wajib('Password lama wajib diisi') }).and(passwordBaruSchema(identitas))

export const createStaffSchema = akunBaru.superRefine((d, ctx) => cekPassword(ctx, 'password', d.password, d))

export const createUserSchema = akunBaru
  .extend({ role: z.nativeEnum(Role, { error: 'Role tidak valid' }) })
  .superRefine((d, ctx) => cekPassword(ctx, 'password', d.password, d))

/** Password kosong = tidak diganti. Email tidak bisa diubah, jadi diberikan terpisah. */
export const updateStaffSchema = (email: string) =>
  z.object({ name: namaSchema, phone: teleponSchema, password: z.string().default('') }).superRefine((d, ctx) => {
    if (d.password) cekPassword(ctx, 'password', d.password, { name: d.name, email })
  })
