import { prisma } from '@/lib/prisma'
import { getFarmSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { TambahBeratForm } from '@/components/Berat/TambahBeratForm'
import { HEWAN_AKTIF } from '@/lib/hewan-aktif'

export default async function TambahBeratPage(props: { searchParams: Promise<{ hewanId?: string; farmId?: string }> }) {
  const session = await getFarmSession()
  if (!session) redirect('/login')
  const searchParams = await props.searchParams
  const hewanId = searchParams?.hewanId

  let farmId = session.activeFarmId as string | null
  if (session.role === 'SUPER_ADMIN' && searchParams?.farmId) {
    farmId = searchParams.farmId
  }
  const farmFilter = farmId ? { farmId } : {}

  const hewanList = await prisma.hewan.findMany({
    where: { ...HEWAN_AKTIF, ...farmFilter },
    select: { id: true, tag: true, nama: true }
  })

  return <TambahBeratForm hewanList={hewanList} defaultHewanId={hewanId} />
}
