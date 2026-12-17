import bcrypt from 'bcryptjs'
import { prisma } from './prisma'
import { kunciSetelahGagal } from './login-lock'

export const BCRYPT_COST = 12

/**
 * Kolom User yang selalu berubah bersama password. `passwordChangedAt` mengeluarkan sesi lama di semua perangkat;
 * `wajibGanti` untuk password yang dibuatkan orang lain (Owner atau Super Admin).
 */
export async function dataPassword(password: string, { wajibGanti }: { wajibGanti: boolean }) {
  return {
    password: await bcrypt.hash(password, BCRYPT_COST),
    passwordChangedAt: new Date(),
    mustChangePassword: wajibGanti,
    failedLogins: 0,
    lockedUntil: null,
  }
}

/** Mencatat satu kali salah password, lalu mengunci akun bila sudah mencapai batas. */
export async function catatGagalPassword(userId: string, now: Date) {
  // Increment atomik di DB agar tebakan paralel tetap terhitung
  const { failedLogins } = await prisma.user.update({
    where: { id: userId },
    data: { failedLogins: { increment: 1 } },
    select: { failedLogins: true },
  })
  const lockedUntil = kunciSetelahGagal(failedLogins, now)
  if (lockedUntil) {
    await prisma.user.update({ where: { id: userId }, data: { failedLogins: 0, lockedUntil } })
  }
}
