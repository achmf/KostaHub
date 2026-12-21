import { Suspense } from 'react'
import { prisma } from '@/lib/prisma'
import { getFarmSession } from '@/lib/auth'
import { redirect, notFound } from 'next/navigation'
import { ArrowLeft, Edit, Scale, Calendar, MapPin, Stethoscope, GitBranch } from 'lucide-react'
import Link from 'next/link'
import { Badge, KostaCard, KostaSectionLabel, KostaButton } from '@/components/KostaUI'

const LOCAL_PALETTE = {
  forest: '#1B2A1F',
  cream: '#F2EDE0',
  ink: '#0D140F',
  border: 'rgba(13,20,15,0.10)',
  moss: '#3F5B3A',
  danger: '#B5443B',
}
import { RekamMedisHistory } from '@/components/Hewan/RekamMedisHistory'
import { buildSilsilahTree } from '@/lib/silsilah'
import { SilsilahTree } from '@/components/Hewan/SilsilahTree'
import { HewanAvatarProfile } from '@/components/Hewan/HewanAvatarProfile'
import { FITUR_RFID } from '@/lib/utils'
import { HybridTagManager } from '@/components/Hewan/HybridTagManager'
import { BatalkanKematianButton } from '@/components/Hewan/BatalkanKematianButton'
import { BatalkanPenjualanButton } from '@/components/Hewan/BatalkanPenjualanButton'
import { CatatPenjualanButton } from '@/components/Hewan/CatatPenjualanModal'
import { statusHewan } from '@/lib/hewan-aktif'
import { formatTanggalWIB, umurBulan } from '@/lib/tanggal'
import { formatAngka, formatKg } from '@/lib/format'
import { HapusRecordButton } from '@/components/HapusRecordButton'
import { hapusBeratBadan } from '@/actions/berat'

const KATEGORI_LABEL: Record<string, string> = {
  INDUKAN: 'Indukan', PEJANTAN: 'Pejantan', ANAKAN: 'Anakan',
  DARA: 'Dara', JANTAN_MUDA: 'Jantan Muda',
}

const KATEGORI_VARIANT: Record<string, 'emerald' | 'ink' | 'ochre' | 'moss' | 'amber'> = {
  INDUKAN: 'moss', PEJANTAN: 'ink', ANAKAN: 'ochre', DARA: 'emerald', JANTAN_MUDA: 'amber',
}

const PENYEBAB_LABEL: Record<string, string> = {
  PENYAKIT: 'Penyakit',
  KECELAKAAN: 'Kecelakaan',
  USIA_TUA: 'Usia Tua',
  MELAHIRKAN: 'Komplikasi Melahirkan',
  LAINNYA: 'Lainnya',
}

// ── Deferred silsilah — streams in after hero is painted ──────────────────────
async function SilsilahSection({ hewanId }: { hewanId: string }) {
  const tree = await buildSilsilahTree(hewanId)
  return <SilsilahTree tree={tree} />
}

function SilsilahSkeleton() {
  return (
    <div className="animate-pulse space-y-3 py-2">
      {[80, 60, 70, 50].map((w, i) => (
        <div
          key={i}
          className="h-8 rounded-lg"
          style={{ width: `${w}%`, background: 'rgba(13,20,15,0.06)' }}
        />
      ))}
    </div>
  )
}

export default async function HewanDetailPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params
  const session = await getFarmSession()
  if (!session) redirect('/login')

  const hewanId = params.id
  const hewan = await prisma.hewan.findUnique({
    where: { id: hewanId },
    include: {
      farm: true,
      beratHistory: { orderBy: { tanggal: 'desc' }, take: 5 },
      rekamMedis: { orderBy: { tanggal: 'desc' }, take: 5 },
      tagsRfid: true,
      kematian: true,
      penjualan: true,
      pembelian: true,
      _count: { select: { rekamMedis: true, beratHistory: true } },
    },
  })

  if (!hewan) notFound()
  if (session.role !== 'SUPER_ADMIN' && hewan.farmId !== session.activeFarmId) redirect('/hewan')
  const canEdit = session.role !== 'DINAS'

  const status = statusHewan(hewan)
  const isMati = status === 'MATI'
  const umur = umurBulan(hewan.tanggalLahir, hewan.kematian?.tanggalMati ?? hewan.penjualan?.tanggalJual ?? new Date())

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back nav */}
      <div className="flex flex-wrap items-center gap-3 mb-6 sm:mb-8">
        <Link
          href="/hewan"
          className="mr-auto flex items-center gap-2 min-h-10 opacity-70 hover:opacity-100 transition-all duration-300 hover:-translate-x-1"
          style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}
        >
          <ArrowLeft size={16} className="md:w-[14px] md:h-[14px]" /> <span>Kembali ke Populasi</span>
        </Link>
        {canEdit && status === 'AKTIF' && (
          <CatatPenjualanButton hewanId={hewan.id} hewanNama={hewan.nama || hewan.tag} hewanTag={hewan.tag} />
        )}
        {canEdit && status === 'AKTIF' && (
          <Link href={`/hewan/${hewan.id}/edit`}>
            <KostaButton variant="outline" className="hover:bg-black/5 px-3 md:px-4">
              <Edit size={16} className="md:w-[13px] md:h-[13px]" /> <span>Edit Data</span>
            </KostaButton>
          </Link>
        )}
      </div>

      {/* Hero card */}
      <KostaCard className="overflow-hidden mb-5">
        <div className="px-5 sm:px-8 pt-6 sm:pt-8 pb-16 flex flex-col sm:flex-row gap-6 sm:gap-8 items-start sm:items-center" style={{ background: LOCAL_PALETTE.forest, color: LOCAL_PALETTE.cream }}>
          <HewanAvatarProfile hewanId={hewan.id} fotoUrl={hewan.fotoUrl} nama={hewan.nama} tag={hewan.tag} />

          <div className="min-w-0">
            <div
              style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.55 }}
            >
              {hewan.tag}
            </div>
            <h1
              className="mt-3"
              style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(2rem,5vw,3.5rem)', lineHeight: 1, letterSpacing: '-0.025em' }}
            >
              {hewan.nama || 'Tanpa Nama'}
            </h1>
            <div className="mt-5 flex gap-2 flex-wrap">
              <Badge variant={KATEGORI_VARIANT[hewan.kategori] ?? 'cream'} surface="dark">
                {KATEGORI_LABEL[hewan.kategori] ?? hewan.kategori}
              </Badge>
              {isMati
                ? <Badge variant="rose" surface="dark">Mati</Badge>
                : status === 'TERJUAL'
                  ? <Badge variant="amber" surface="dark">Terjual</Badge>
                  : <Badge variant="emerald" surface="dark">Hidup</Badge>
              }
              <Badge variant="ink" surface="dark">{hewan.kelamin === 'BETINA' ? '♀ Betina' : '♂ Jantan'}</Badge>
            </div>
          </div>
        </div>

        {/* Stat cards offset into hero */}
        <div className="px-5 sm:px-8 -mt-10 pb-5 sm:pb-8">
          <div className={`grid grid-cols-2 gap-3 max-md:[&>*:last-child:nth-child(odd)]:col-span-2 ${hewan.hargaTaksiran ? 'md:grid-cols-5' : 'md:grid-cols-4'}`}>
            {[
              { icon: <Calendar size={12} />, l: 'TANGGAL LAHIR', v: formatTanggalWIB(hewan.tanggalLahir), sub: `${umur} bulan` },
              { icon: <Scale size={12} />, l: 'BERAT TERKINI', v: formatKg(hewan.berat), sub: hewan.berat ? 'penimbangan terakhir' : 'belum ditimbang' },
              ...(hewan.hargaTaksiran ? [{ icon: <Scale size={12} />, l: 'HARGA TAKSIRAN', v: `Rp ${hewan.hargaTaksiran.toLocaleString('id-ID')}`, sub: 'estimasi nilai' }] : []),
              { icon: <MapPin size={12} />, l: 'FARM', v: hewan.farm.nama.replace('Farm ', ''), sub: 'lokasi terdaftar' },
              { icon: <Stethoscope size={12} />, l: 'REKAM MEDIS', v: `${hewan._count.rekamMedis}`, sub: 'catatan tersimpan' },
            ].map((c) => (
              <div key={c.l} className="p-3 rounded-xl transition-all duration-300 hover:shadow-md hover:-translate-y-1 hover:border-black/10 bg-white" style={{ border: `1px solid ${LOCAL_PALETTE.border}` }}>
                <div className="flex items-center gap-1.5 opacity-60" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em' }}>
                  {c.icon} {c.l}
                </div>
                <div className="mt-1.5" style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(17px, 5vw, 20px)', letterSpacing: '-0.02em' }}>{c.v}</div>
                <div className="opacity-55" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{c.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </KostaCard>

      {/* Kematian info card (only if dead) */}
      {isMati && hewan.kematian && (
        <KostaCard className="p-5 sm:p-6 mb-5" style={{ borderColor: 'rgba(181,68,59,0.25)', background: 'rgba(181,68,59,0.04)' }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-3">
                <KostaSectionLabel>CATATAN KEMATIAN</KostaSectionLabel>
              </div>
              <div className="space-y-1.5">
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
                  <span className="opacity-55 mr-2">Tanggal:</span>
                  <span>{hewan.kematian.tanggalMati.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                </div>
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
                  <span className="opacity-55 mr-2">Penyebab:</span>
                  <span>{PENYEBAB_LABEL[hewan.kematian.penyebab] ?? hewan.kematian.penyebab}</span>
                </div>
                {hewan.kematian.catatan && (
                  <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
                    <span className="opacity-55 mr-2">Catatan:</span>
                    <span>{hewan.kematian.catatan}</span>
                  </div>
                )}
              </div>
            </div>
            {canEdit && <BatalkanKematianButton hewanId={hewan.id} hewanNama={hewan.nama || hewan.tag} />}
          </div>
        </KostaCard>
      )}

      {/* Penjualan info card (only if sold) */}
      {status === 'TERJUAL' && hewan.penjualan && (
        <KostaCard className="p-5 sm:p-6 mb-5" style={{ borderColor: 'rgba(63,91,58,0.25)', background: 'rgba(63,91,58,0.04)' }}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="mb-3">
                <KostaSectionLabel>CATATAN PENJUALAN</KostaSectionLabel>
              </div>
              <div className="space-y-1.5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
                <div><span className="opacity-55 mr-2">Tanggal:</span>{hewan.penjualan.tanggalJual.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                <div><span className="opacity-55 mr-2">Harga:</span>Rp {hewan.penjualan.harga.toLocaleString('id-ID')}</div>
                <div><span className="opacity-55 mr-2">Pembeli:</span>{hewan.penjualan.pembeli}</div>
                {hewan.penjualan.kontakPembeli && <div><span className="opacity-55 mr-2">No. HP:</span>{hewan.penjualan.kontakPembeli}</div>}
                {hewan.penjualan.catatan && <div><span className="opacity-55 mr-2">Catatan:</span>{hewan.penjualan.catatan}</div>}
              </div>
            </div>
            {canEdit && <BatalkanPenjualanButton hewanId={hewan.id} hewanNama={hewan.nama || hewan.tag} />}
          </div>
        </KostaCard>
      )}

      {/* Pembelian info card (only if bought from outside) */}
      {hewan.pembelian && (
        <KostaCard className="p-5 sm:p-6 mb-5">
          <div className="mb-3">
            <KostaSectionLabel>PEMBELIAN</KostaSectionLabel>
          </div>
          <div className="space-y-1.5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
            <div><span className="opacity-55 mr-2">Tanggal:</span>{hewan.pembelian.tanggalBeli.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div><span className="opacity-55 mr-2">Harga:</span>Rp {hewan.pembelian.harga.toLocaleString('id-ID')}</div>
            <div><span className="opacity-55 mr-2">Penjual:</span>{hewan.pembelian.penjual}</div>
            {hewan.pembelian.catatan && <div><span className="opacity-55 mr-2">Catatan:</span>{hewan.pembelian.catatan}</div>}
          </div>
        </KostaCard>
      )}

      {/* Weight history */}
      {hewan.beratHistory.length > 0 && (
        <KostaCard className="p-5 sm:p-6 mb-5">
          <KostaSectionLabel>RIWAYAT PENIMBANGAN{hewan._count.beratHistory > 5 ? ` (5 DARI ${hewan._count.beratHistory})` : ''}</KostaSectionLabel>
          <div className="mt-4 divide-y" style={{ borderColor: LOCAL_PALETTE.border }}>
            {hewan.beratHistory.map((h) => (
              <div key={h.id} className="py-3.5 px-3 flex items-center justify-between gap-3 hover:bg-black/5 rounded-lg -mx-3 transition-colors">
                <div className="min-w-0">
                  <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5 }}>
                    {h.tanggal.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </div>
                  {h.catatan && (
                    <div className="opacity-55 mt-0.5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>
                      {h.catatan}
                    </div>
                  )}
                </div>
                <div className="shrink-0 ml-auto" style={{ fontFamily: "'Fraunces',serif", fontSize: 22, letterSpacing: '-0.02em', color: LOCAL_PALETTE.moss }}>
                  {formatAngka(h.berat)}
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, opacity: 0.6 }}> kg</span>
                </div>
                {canEdit && <HapusRecordButton id={h.id} action={hapusBeratBadan} label="penimbangan" />}
              </div>
            ))}
          </div>
        </KostaCard>
      )}

      {/* Medical records */}
      <RekamMedisHistory records={hewan.rekamMedis} canEdit={canEdit} />
      {hewan._count.rekamMedis > 5 && (
        <Link
          href={`/medis/${hewan.id}`}
          className="mt-2 inline-flex items-center min-h-10 underline underline-offset-4"
          style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: LOCAL_PALETTE.moss }}
        >
          Lihat semua {hewan._count.rekamMedis} rekam medis
        </Link>
      )}

      {/* Silsilah — deferred via Suspense so hero renders immediately */}
      <KostaCard className="p-5 sm:p-6 mt-5">
        <div className="flex items-center gap-2 mb-1">
          <GitBranch size={13} style={{ color: LOCAL_PALETTE.moss }} />
          <KostaSectionLabel>SILSILAH KETURUNAN</KostaSectionLabel>
        </div>
        <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)', marginBottom: 20 }}>
          Pohon silsilah dihitung dari semua leluhur yang tercatat di sistem.
        </p>
        <Suspense fallback={<SilsilahSkeleton />}>
          <SilsilahSection hewanId={hewanId} />
        </Suspense>
      </KostaCard>

      {FITUR_RFID && canEdit && <HybridTagManager hewanId={hewan.id} tagStr={hewan.tag} existingTags={hewan.tagsRfid} />}
    </div>
  )
}
