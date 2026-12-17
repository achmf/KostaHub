'use server'

import { prisma } from '@/lib/prisma'
import { setSessionCookie } from '@/lib/auth'
import { dataPassword } from '@/lib/akun'
import { redirect } from 'next/navigation'

import { registerOwnerSchema } from '@/lib/validations/auth.schema'

type RegisterResult = { error?: string }

export async function registerOwner(formData: FormData): Promise<RegisterResult> {
  const parsed = registerOwnerSchema.safeParse(Object.fromEntries(formData))

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { name, email, password, phone } = parsed.data

  const existingUser = await prisma.user.findUnique({ where: { email } })
  if (existingUser) {
    return { error: 'Email sudah terdaftar' }
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      ...(await dataPassword(password, { wajibGanti: false })),
      role: 'OWNER',
      phone: phone || null,
      // Akun langsung aktif — yang butuh approval adalah FARM, bukan akun
      approvalStatus: 'APPROVED',
    },
  })

  // Auto-login setelah registrasi
  await setSessionCookie({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    activeFarmId: null,
  })

  // Arahkan ke halaman pendaftaran farm pertama
  redirect('/farms/new')
}
