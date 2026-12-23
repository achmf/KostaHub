import { prisma } from '@/lib/prisma'
import { getFarmSession } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { ArrowLeft, Edit, Calendar, Activity, Eye, Plus } from 'lucide-react'
import Link from 'next/link'
import { Badge, KostaCard, KostaButton } from '@/components/KostaUI'
import { RekamMedisHistory } from '@/components/Hewan/RekamMedisHistory'
import { statusHewan } from '@/lib/hewan-aktif'



export default async function RekamMedisHewanPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  const session = await getFarmSession()
  if (!session) redirect('/login')

  const hewanId = params.id
  const hewan = await prisma.hewan.findUnique({
    where: { id: hewanId },
    include: {
      farm: true,
      rekamMedis: { orderBy: { tanggal: 'desc' } },
      kematian: true,
      penjualan: { select: { id: true } },
    },
  })

  if (!hewan) notFound()
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) redirect('/medis')

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back nav */}
      <div className="flex items-center justify-between gap-3 mb-6 md:mb-8">
        <Link
          href="/medis"
          className="flex items-center gap-2 min-w-10 min-h-10 md:min-w-0 md:min-h-0 opacity-70 hover:opacity-100 transition-opacity"
          style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}
        >
          <ArrowLeft size={16} className="md:w-[14px] md:h-[14px]" /> <span className="sr-only md:not-sr-only">Kembali ke Rekam Medis</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href={`/hewan/${hewan.id}`}>
            <KostaButton variant="outline" size="sm" className="px-3 md:px-4 min-h-10 md:min-h-0">
              <Eye size={16} className="md:w-[13px] md:h-[13px]" /> <span className="sr-only md:not-sr-only">Buka Profil Hewan</span>
            </KostaButton>
          </Link>
          {session.role !== 'DINAS' && (
            <Link href={`/medis/tambah?hewanId=${hewan.id}`}>
              <KostaButton size="sm" className="px-3 md:px-4 min-h-10 md:min-h-0">
                <Plus size={16} className="md:w-[13px] md:h-[13px]" /> <span>Tambah Catatan</span>
              </KostaButton>
            </Link>
          )}
        </div>
      </div>

      {/* Hero card */}
      <KostaCard className="overflow-hidden mb-5 border-none shadow-sm">
        <div className="px-5 py-6 sm:px-8 sm:py-8 relative" style={{ background: 'linear-gradient(145deg, #1B2A1F 0%, #2A3C2E 100%)', color: '#F2EDE0' }}>
          {/* Decorative subtle pattern/overlay */}
          <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#F2EDE0 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
          <div className="relative z-10 flex justify-between items-start gap-4">
            <div className="min-w-0">
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.55 }}>
                {hewan.tag}
              </div>
              <h1 className="mt-3 mb-4 wrap-anywhere" style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(1.75rem, 7vw, 2.5rem)', lineHeight: 1, letterSpacing: '-0.025em' }}>
                Riwayat Medis: {hewan.nama || 'Tanpa Nama'}
              </h1>
              <div className="flex gap-2 flex-wrap">
                <Badge variant={hewan.kelamin === 'JANTAN' ? 'ink' : 'cream'} surface="dark">
                  {hewan.kelamin === 'BETINA' ? '♀ Betina' : '♂ Jantan'}
                </Badge>
                {statusHewan(hewan) === 'AKTIF' && <Badge variant="emerald" surface="dark">Hidup</Badge>}
                {statusHewan(hewan) === 'TERJUAL' && <Badge variant="amber" surface="dark">Terjual</Badge>}
                {hewan.kematian && <Badge variant="rose" surface="dark">Mati</Badge>}
              </div>
            </div>
            <div className="relative z-10 text-right shrink-0">
              <div className="opacity-50" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>TOTAL CATATAN</div>
              <div style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(2.5rem, 10vw, 3.5rem)', lineHeight: 1, color: '#F2EDE0', marginTop: '0.25rem' }}>
                {hewan.rekamMedis.length}
              </div>
            </div>
          </div>
        </div>
      </KostaCard>

      {/* Medical records list */}
      <RekamMedisHistory records={hewan.rekamMedis} canEdit={session.role !== 'DINAS'} />
    </div>
  )
}
