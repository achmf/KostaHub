import { prisma } from '@/lib/prisma'
import { Plus, Dna } from 'lucide-react'
import { getFarmSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { KostaPageHeader, KostaButton, KostaSectionLabel } from '@/components/KostaUI'
import { palette } from '@/lib/palette'
import ReproduksiClient from './ReproduksiClient'
import { statusHewan } from '@/lib/hewan-aktif'




export default async function ReproduksiPage(props: {
  searchParams: Promise<{ [key: string]: string | undefined }>
}) {
  const searchParams = await props.searchParams
  const session = await getFarmSession()
  if (!session) redirect('/login')

  let farmId = session.activeFarmId as string | null
  if (session.role === 'SUPER_ADMIN' && searchParams.farmId) {
    farmId = searchParams.farmId
  }
  const farmFilter = farmId ? { induk: { farmId } } : {}

  const semua = await prisma.reproduksi.findMany({
    where: farmFilter,
    include: {
      induk: { select: { id: true, tag: true, nama: true, farm: { select: { nama: true } }, kematian: { select: { id: true } }, penjualan: { select: { id: true } } } },
      pejantan: { select: { id: true, tag: true, nama: true } },
    },
    orderBy: { estimasiLahir: 'asc' },
  })

  // Kehamilan berjalan dulu (terdekat di atas), lalu riwayat dari yang terbaru
  const reproduksiList = [
    ...semua.filter((r) => r.status === 'HAMIL'),
    ...semua.filter((r) => r.status !== 'HAMIL').reverse(),
  ]

  // Induk yang sudah dijual tetap berstatus HAMIL (riwayat), tapi bukan kehamilan berjalan di farm ini
  const hamil = reproduksiList.filter((r) => r.status === 'HAMIL' && statusHewan(r.induk) === 'AKTIF').length
  const lahir = reproduksiList.filter((r) => r.status === 'LAHIR').length
  const gagal = reproduksiList.filter((r) => r.status === 'GAGAL').length
  // Hanya kehamilan yang sudah selesai (lahir/gagal) — yang masih hamil belum punya hasil
  const successRate = lahir + gagal > 0
    ? `${Math.round((lahir / (lahir + gagal)) * 100)}%`
    : '—'

  return (
    <div>
      <KostaPageHeader
        title="Perkawinan & Kehamilan"
        description="Estimasi kelahiran dihitung otomatis +150 hari dari tanggal kawin."
        action={
          session.role !== 'DINAS' ? (
            <Link href="/reproduksi/tambah">
              <KostaButton>
                <Plus size={13} /> Catat Perkawinan
              </KostaButton>
            </Link>
          ) : undefined
        }
      />

      {/* Stat cards */}
      <div className="grid grid-cols-12 gap-3 sm:gap-4 mb-6">
        {[
          { l: 'Sedang hamil', v: hamil, tone: palette.ochreText, icon: <Dna size={14} /> },
          { l: 'Sudah lahir', v: lahir, tone: palette.emerald, icon: <Dna size={14} /> },
          { l: 'Gagal / keguguran', v: gagal, tone: palette.rose, icon: <Dna size={14} /> },
          { l: 'Tingkat berhasil', v: successRate, tone: palette.moss, icon: <Dna size={14} /> },
        ].map((s) => (
          <div
            key={s.l}
            className="col-span-6 md:col-span-3 rounded-2xl p-5"
            style={{ background: '#fff', border: `1px solid ${palette.border}` }}
          >
            <div className="flex items-center justify-between mb-2">
              <KostaSectionLabel>{s.l}</KostaSectionLabel>
              <span style={{ color: s.tone }}>{s.icon}</span>
            </div>
            <div
              style={{
                fontFamily: "'Fraunces',serif",
                fontSize: 38,
                lineHeight: 1,
                letterSpacing: '-0.025em',
                color: s.tone,
              }}
            >
              {s.v}
            </div>
          </div>
        ))}
      </div>

      {/* ── Client Component List ── */}
      <ReproduksiClient reproduksiList={reproduksiList} canEdit={session.role !== 'DINAS'} />
    </div>
  )
}
