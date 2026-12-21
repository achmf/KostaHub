import { z } from 'zod'
import { Role } from '@prisma/client'
import { BATAS, pesanMaks } from '../batas-kolom'
import { salahPassword, type IdentitasPassword } from './password'

const maks = (label: string, n: number) => [n, pesanMaks(label, n)] as const
/** Ubah ke format E.164 Indonesia: buang spasi, titik, kurung, dan tanda hubung; awalan 0 atau 62 menjadi +62. */
export function normalTelepon(v: string): string {
  const s = v.replace(/[\s().-]/g, '')
  if (s.startsWith('0')) return '+62' + s.slice(1)
  if (s.startsWith('62')) return '+' + s
  return s
}

/** Kosong = tidak diisi. Disimpan sebagai +62 diikuti 8 sampai 13 digit (maksimal 15 digit menurut E.164). */
export const teleponSchema = z
  .string()
  .trim()
  .transform(normalTelepon)
  .refine((v) => v === '' || /^\+62[1-9]\d{7,12}$/.test(v), {
    message: 'Nomor telepon tidak valid. Contoh: +6281234567890',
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
