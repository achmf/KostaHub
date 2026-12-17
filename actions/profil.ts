'use server'

import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { getSessionTanpaPenjaga, setSessionCookie, withAuth } from '@/lib/auth'
import { catatGagalPassword, dataPassword } from '@/lib/akun'
import { sedangTerkunci } from '@/lib/login-lock'
import bcrypt from 'bcryptjs'
import { changePasswordSchema, passwordBaruSchema, updateProfileSchema } from '@/lib/validations/auth.schema'

export type ProfileActionState = { error?: string; success?: string }

// ─── Update Profile (nama + telepon) ──────────────────────────────────────────

export const updateProfile = withAuth(async (session, _prevState: ProfileActionState, formData: FormData): Promise<ProfileActionState> => {
  const parsed = updateProfileSchema.safeParse(Object.fromEntries(formData))

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { name, phone } = parsed.data

  try {
    await prisma.user.update({
      where: { id: session.id },
      data: { name, phone: phone || null },
    })

    // Refresh JWT session agar nama di header ikut update
    await setSessionCookie({ ...session, name })

    return { success: 'Profil berhasil diperbarui.' }
  } catch {
    return { error: 'Gagal memperbarui profil. Coba lagi.' }
  }
})

// ─── Change Password ───────────────────────────────────────────────────────────

export const changePassword = withAuth(async (session, _prevState: ProfileActionState, formData: FormData): Promise<ProfileActionState> => {
  // Hash, nama, dan email selalu dari server, bukan dari client
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { password: true, name: true, email: true, lockedUntil: true },
  })
  if (!user) return { error: 'Akun tidak ditemukan atau sudah dinonaktifkan.' }

  const parsed = changePasswordSchema(user).safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { currentPassword, newPassword } = parsed.data

  if (currentPassword === newPassword) {
    return { error: 'Password baru tidak boleh sama dengan password lama.' }
  }

  try {
    // Aturan kunci sama dengan login: sesi yang dicuri tidak boleh dipakai menebak password lama
    const now = new Date()
    if (sedangTerkunci(user.lockedUntil, now)) return { error: 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' }
    if (!(await bcrypt.compare(currentPassword, user.password))) {
      await catatGagalPassword(session.id, now)
      return { error: 'Password saat ini tidak sesuai.' }
    }

    await prisma.user.update({ where: { id: session.id }, data: await dataPassword(newPassword, { wajibGanti: false }) })
    // Sesi lama di semua perangkat gugur; perangkat ini langsung mendapat sesi baru
    await setSessionCookie(session)

    return { success: 'Password berhasil diubah. Perangkat lain otomatis keluar.' }
  } catch {
    return { error: 'Gagal mengubah password. Coba lagi.' }
  }
})

// ─── Wajib Ganti Password (akun lama atau password buatan Owner/Admin) ─────────

export async function buatPasswordBaru(_prevState: ProfileActionState, formData: FormData): Promise<ProfileActionState> {
  const session = await getSessionTanpaPenjaga()
  if (!session) redirect('/login')
  // Password lama tidak diminta di sini, jadi hanya boleh untuk akun yang memang diwajibkan
  if (!session.mustChangePassword) redirect('/')

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: session.id },
    select: { password: true, name: true, email: true },
  })
  const parsed = passwordBaruSchema(user).safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }
  const { newPassword } = parsed.data
  if (await bcrypt.compare(newPassword, user.password)) {
    return { error: 'Password baru tidak boleh sama dengan password lama.' }
  }

  await prisma.user.update({ where: { id: session.id }, data: await dataPassword(newPassword, { wajibGanti: false }) })
  await setSessionCookie(session)
  redirect('/')
}
