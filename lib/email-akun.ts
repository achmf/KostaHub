import { prisma } from '@/lib/prisma'

/**
 * Cari akun tanpa membedakan huruf besar/kecil: akun lama bisa tersimpan "Budi@gmail.com".
 * Prisma memakai ILIKE untuk mode insensitive, jadi "_" di email ikut cocok dengan huruf lain; sebab itu hasilnya disaring lagi.
 */
export async function cariIdAkun(email: string): Promise<string | undefined> {
  const kandidat = await prisma.user.findMany({
    where: { email: { equals: email, mode: 'insensitive' } },
    select: { id: true, email: true },
  })
  const tepat = kandidat.find((u) => u.email === email)
  return (tepat ?? kandidat.find((u) => u.email.toLowerCase() === email.toLowerCase()))?.id
}
