import { getFarmSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import StaffManager from '@/components/Staff/StaffManager'

export default async function StaffPage() {
  const session = await getFarmSession()
  if (!session) redirect('/login')
  if (session.role !== 'OWNER' && session.role !== 'SUPER_ADMIN') redirect('/')
  if (!session.activeFarmId && session.role === 'OWNER') redirect('/')

  const farmId = session.activeFarmId!
  const [userFarmMembers, farm] = await Promise.all([
    prisma.userFarm.findMany({
      where: { farmId },
      include: { user: { omit: { password: true } } }, // diteruskan ke komponen klien
    }),
    prisma.farm.findUnique({
      where: { id: farmId },
      select: { nama: true },
    }),
  ])
  const staff = userFarmMembers
    .map((uf) => uf.user)
    .filter((u) => ['PETUGAS'].includes(u.role) && u.approvalStatus === 'APPROVED' && !u.deletedAt)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  return (
    <div>
      <div className="mb-8">
        <div
          style={{
            fontFamily: "'JetBrains Mono',monospace",
            fontSize: 11,
            letterSpacing: '0.08em',
            color: 'rgba(13,20,15,0.65)',
            marginBottom: 6,
          }}
        >
          {farm?.nama?.toUpperCase() ?? 'FARM'}
        </div>
        <h1
          style={{
            fontFamily: "'Fraunces',serif",
            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
            fontWeight: 400,
            letterSpacing: '-0.025em',
          }}
        >
          Kelola Staff
        </h1>
        <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, color: 'rgba(13,20,15,0.65)', marginTop: 4 }}>
          Tambah atau hapus petugas dan dokter untuk farm Anda.
        </p>
      </div>

      <StaffManager staff={staff} isOwner={session.role === 'OWNER'} />
    </div>
  )
}
