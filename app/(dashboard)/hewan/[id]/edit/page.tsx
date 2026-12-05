import { getFarmSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { redirect, notFound } from 'next/navigation'
import EditHewanForm from '@/components/Hewan/EditHewanForm'
import { statusHewan } from '@/lib/hewan-aktif'

export default async function EditHewanPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  const session = await getFarmSession()
  if (!session) redirect('/login')

  const farmFilter = session.role === 'SUPER_ADMIN' ? {} : { farmId: session.activeFarmId as string }

  const [hewan, semuaHewan] = await Promise.all([
    prisma.hewan.findUnique({ 
      where: { id: params.id },
      include: {
        bapak: { select: { id: true, tag: true, nama: true, kelamin: true } },
        induk: { select: { id: true, tag: true, nama: true, kelamin: true } },
        kematian: true,
        penjualan: { select: { id: true } },
      }
    }),
    prisma.hewan.findMany({
      where: { ...farmFilter },
      select: { id: true, tag: true, nama: true, kelamin: true },
      orderBy: { tag: 'asc' },
    }),
  ])

  if (!hewan) return notFound()

  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) {
    redirect('/hewan')
  }

  if (session.role === 'DINAS') redirect(`/hewan/${hewan.id}`)

  const finalSemuaHewan = [...semuaHewan]

  // Ensure parents are in the options even if they are not in the farm filter
  if (hewan.bapak && !finalSemuaHewan.some(h => h.id === hewan.bapak!.id)) {
    finalSemuaHewan.push(hewan.bapak as any)
  }
  if (hewan.induk && !finalSemuaHewan.some(h => h.id === hewan.induk!.id)) {
    finalSemuaHewan.push(hewan.induk as any)
  }

  return <EditHewanForm hewan={hewan} isMati={statusHewan(hewan) !== 'AKTIF'} semuaHewan={finalSemuaHewan} />
}
