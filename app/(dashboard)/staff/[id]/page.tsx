import { getFarmSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect } from 'next/navigation'
import { ProfileInfoCard } from '@/components/Profile/ProfileInfoCard'
import ClientEditStaffForm from '@/components/Staff/ClientEditStaffForm'
import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { palette } from '@/lib/palette'

export default async function StaffProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const session = await getFarmSession()
  if (!session) redirect('/login')
  if (session.role !== 'OWNER' && session.role !== 'SUPER_ADMIN') redirect('/')
  if (!session.activeFarmId && session.role === 'OWNER') redirect('/')

  const staff = await prisma.user.findUnique({
    where: { id },
    omit: { password: true }, // objek ini diteruskan ke komponen klien
    include: { farms: true },
  })

  if (!staff || staff.deletedAt) redirect('/staff')

  // Verify ownership
  if (session.role === 'OWNER') {
    const isMemberOfActiveFarm = staff.farms.some((uf) => uf.farmId === session.activeFarmId)
    if (!isMemberOfActiveFarm) redirect('/staff')
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <Link
          href="/staff"
          className="flex w-fit items-center gap-1 text-sm py-2.5 -mt-2.5 mb-1.5 transition-opacity hover:opacity-70"
          style={{ color: 'rgba(13,20,15,0.65)' }}
        >
          <ChevronLeft size={16} />
          Kembali ke Kelola Staff
        </Link>
        <h1
          style={{
            fontFamily: "'Fraunces',serif",
            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
            fontWeight: 400,
            letterSpacing: '-0.025em',
          }}
        >
          Profil Petugas
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <ProfileInfoCard
            name={staff.name}
            email={staff.email}
            phone={staff.phone}
            role={staff.role}
            createdAt={staff.createdAt}
          />
        </div>
        
        {session.role === 'OWNER' && (
          <div className="bg-white rounded-2xl p-6" style={{ border: `1px solid ${palette.border}` }}>
            <div className="mb-6">
              <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: 20, fontWeight: 500 }}>
                Ubah Profil Petugas
              </h2>
              <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: 'rgba(13,20,15,0.65)' }}>
                Perbarui nama, nomor telepon, atau ubah password untuk {staff.name}.
              </p>
            </div>
            
            <ClientEditStaffForm staff={staff} />
          </div>
        )}
      </div>
    </div>
  )
}
