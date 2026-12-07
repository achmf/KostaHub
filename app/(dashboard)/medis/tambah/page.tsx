import { prisma } from '@/lib/prisma'
import { getFarmSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { TambahMedisForm } from '@/components/Medis/TambahMedisForm'
import { HEWAN_AKTIF } from '@/lib/hewan-aktif'

export default async function TambahMedisPage(props: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
  const session = await getFarmSession()
  if (!session) redirect('/login')
  const searchParams = await props.searchParams

  let farmId = session.activeFarmId as string | null
  if (session.role === 'SUPER_ADMIN' && searchParams.farmId) {
    farmId = searchParams.farmId
  }
  const farmFilter = farmId ? { farmId } : {}

  const hewan = await prisma.hewan.findMany({
    where: { ...HEWAN_AKTIF, ...farmFilter },
    select: { id: true, tag: true, nama: true }
  })


  return <TambahMedisForm hewan={hewan} defaultHewanId={searchParams.hewanId} />
}
