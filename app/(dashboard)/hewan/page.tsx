import { prisma } from '@/lib/prisma'
import { getFarmSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { HewanClient } from './HewanClient'

export default async function HewanPage(props: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
  const searchParams = await props.searchParams
  const session = await getFarmSession()
  if (!session) redirect('/login')

  let farmId = session.activeFarmId as string | null
  if (session.role === 'SUPER_ADMIN' && searchParams.farmId) {
    farmId = searchParams.farmId
  }
  const farmFilter = farmId ? { farmId } : {}

  const hewanList = await prisma.hewan.findMany({
    where: farmFilter,
    include: { 
      farm: { select: { nama: true } },
      beratHistory: {
        orderBy: { tanggal: 'desc' },
        take: 3
      },
      _count: { select: { rekamMedis: true } }, // count only, no row fetch
      penjualan: { select: { tanggalJual: true } },
      kematian: { select: { tanggalMati: true } }, // for status badge: ada = mati, null = hidup
      tagsRfid: { where: { status: 'AKTIF' }, select: { rfidUid: true } }, // pencarian via UID (reader USB)
    },
    orderBy: { createdAt: 'desc' }
  })

  const isSuperAdmin = session.role === 'SUPER_ADMIN'

  return <HewanClient hewanList={hewanList as any} isSuperAdmin={isSuperAdmin} canEdit={session.role !== 'DINAS'} />
}
