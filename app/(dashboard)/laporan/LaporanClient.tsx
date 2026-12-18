'use client'

import Link from 'next/link'
import { useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'
import PaginationControl from '@/components/Admin/PaginationControl'
import { usePagination } from '@/hooks/usePagination'
import { useToast } from '@/components/ToastProvider'
import { SearchBar } from '@/components/Layout/SearchBar'
import {
  FileSpreadsheet, Download, Stethoscope,
  ArrowUpDown, ArrowUp, ArrowDown,
  Syringe, FlaskConical, Pill, FileText, Scissors,
  TrendingUp, TrendingDown, Minus,
  ArrowRightLeft, PackagePlus, PackageMinus,
  ChevronDown, ChevronUp,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  LineChart, Line, ResponsiveContainer,
} from 'recharts'
import { KostaPageHeader, KostaCard, KostaButton, Badge, palette } from '@/components/KostaUI'
import { formatAngka, formatKg } from '@/lib/format'
import { formatTanggalWIB, hariIniWIB } from '@/lib/tanggal'
import { LABEL_KELOMPOK_MEDIS as KATEGORI_MEDIS_LABEL, type KelompokMedis } from '@/lib/kategori-medis'

type TabType = 'keluar-masuk' | 'medis' | 'breeding' | 'pertumbuhan'

const KATEGORI_MEDIS_ICON: Record<string, React.ReactNode> = {
  VAKSINASI: <Syringe size={13} />,
  VITAMIN: <FlaskConical size={13} />,
  PENGOBATAN: <Pill size={13} />,
  PEMERIKSAAN: <Stethoscope size={13} />,
  PERAWATAN_LUKA: <Scissors size={13} />,
  LAINNYA: <FileText size={13} />,
}

const KATEGORI_HEWAN_LABEL: Record<string, string> = {
  INDUKAN: 'Indukan', PEJANTAN: 'Pejantan', ANAKAN: 'Anakan', DARA: 'Dara', JANTAN_MUDA: 'Jantan Muda',
}

const PENYEBAB_LABEL: Record<string, string> = {
  PENYAKIT: 'Penyakit', KECELAKAAN: 'Kecelakaan', USIA_TUA: 'Usia tua', MELAHIRKAN: 'Komplikasi melahirkan', LAINNYA: 'Lainnya',
}

const STATUS_REPRO_LABEL: Record<string, string> = { HAMIL: 'Hamil', LAHIR: 'Lahir', GAGAL: 'Gagal' }

const formatAdg = (n: number) => `${n > 0 ? '+' : ''}${n.toLocaleString('id-ID', { maximumFractionDigits: 3 })}`

const KATEGORI_MEDIS_COLOR: Record<string, string> = {
  VAKSINASI: palette.moss,
  VITAMIN: palette.ochreText,
  PENGOBATAN: palette.rose,
  PEMERIKSAAN: '#41658A',
  PERAWATAN_LUKA: '#7A5C2E',
  LAINNYA: palette.ink,
}

export default function LaporanClient({ data, isGlobal, farmName, farmId }: { data: any; isGlobal: boolean; farmName: string; farmId?: string | null }) {
  const [tab, setTab] = useState<TabType>('keluar-masuk')
  const [exportLoading, setExportLoading] = useState(false)
  const { showToast } = useToast()

  async function handleExport() {
    setExportLoading(true)
    try {
      const params = farmId ? `?farmId=${farmId}` : ''
      const res    = await fetch(`/api/farm/laporan/export${params}`)
      if (!res.ok) throw new Error('Unduh gagal')
      const blob = await res.blob()
      const url  = URL.createObjectURL(blob)
      const a    = document.createElement('a')
      const date = hariIniWIB()
      a.href     = url
      a.download = `KostaHub-Laporan-${farmName.replace(/[^a-zA-Z0-9]/g, '-')}-${date}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      showToast({ title: 'Gagal mengunduh laporan. Coba lagi.', type: 'error' })
    } finally {
      setExportLoading(false)
    }
  }



  const tabs: { key: TabType; label: string; sub: string; count: number }[] = [
    { key: 'keluar-masuk', label: 'Status & Riwayat Ternak', sub: 'Aktif, masuk, keluar, mutasi', count: (data.totals?.masuk ?? 0) + (data.totals?.mati ?? 0) + (data.totals?.mutasi ?? 0) },
    { key: 'medis', label: 'Kesehatan & Medis', sub: 'Vaksin, vitamin, pengobatan', count: data.totals?.medis ?? 0 },
    { key: 'breeding', label: 'Perkawinan', sub: 'Perkawinan & kelahiran', count: data.totals?.reproduksi ?? 0 },
    { key: 'pertumbuhan', label: 'Pertumbuhan Bobot', sub: 'Penimbangan berkala', count: data.totals?.dipantau ?? 0 },
  ]

  return (
    <div>
      <KostaPageHeader
        title={isGlobal ? 'Laporan Semua Farm' : `Laporan ${farmName}`}
        description="Riwayat ternak, kesehatan, perkawinan, dan pertumbuhan bobot."
        action={
          <KostaButton
            onClick={handleExport}
            disabled={exportLoading}
            className="whitespace-nowrap min-h-10 md:min-h-0"
          >
            {exportLoading ? (
              <>
                <svg width="16" height="16" className="md:w-[14px] md:h-[14px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  style={{ animation: 'spin 1s linear infinite', opacity: 0.7 }}>
                  <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                </svg>
                <span style={{ opacity: 0.7 }}>Membuat file...</span>
              </>
            ) : (
              <>
                <FileSpreadsheet size={16} className="md:w-[14px] md:h-[14px]" style={{ color: palette.ochre }} />
                <span>Export Laporan</span>
                <span className="hidden md:inline" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, letterSpacing: '0.05em' }}>.xlsx</span>
                <Download size={14} className="md:w-[12px] md:h-[12px]" style={{ opacity: 0.45, marginLeft: 2 }} />
              </>
            )}
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
          </KostaButton>
        }
      />



      {/* ─── TAB NAV ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {tabs.map((t, i) => (
          <motion.button
            key={t.key}
            onClick={() => setTab(t.key)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            aria-pressed={tab === t.key}
            className="cursor-pointer rounded-2xl p-4 text-left transition-all"
            style={{
              background: tab === t.key ? palette.ink : '#fff',
              color: tab === t.key ? palette.cream : palette.ink,
              border: `1px solid ${tab === t.key ? palette.ink : palette.border}`,
              boxShadow: tab === t.key ? '0 4px 16px rgba(13,20,15,0.15)' : 'none',
            }}
          >
            <div style={{
              fontFamily: "'JetBrains Mono',monospace", fontSize: 11,
              letterSpacing: '0.08em',
              opacity: 0.65,
              marginBottom: 6,
            }}>
              {String(i + 1).padStart(2, '0')} / LAPORAN
            </div>
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 500, marginBottom: 2 }}>
              {t.label}
            </div>
            <div style={{
              fontFamily: "'Inter',sans-serif", fontSize: 12,
              opacity: 0.65,
            }}>
              {t.sub}
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <span style={{
                fontFamily: "'Fraunces',serif", fontSize: 22,
                letterSpacing: '-0.025em',
                color: tab === t.key ? palette.cream : palette.moss,
              }}>
                {t.count}
              </span>
              <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.5 }}>data</span>
            </div>
          </motion.button>
        ))}
      </div>

      {/* ─── CONTENT ─────────────────────────────────────── */}
      <AnimatePresence mode="wait">
        {tab === 'keluar-masuk' && <LaporanKeluarMasuk key="km" data={data} isGlobal={isGlobal} />}
        {tab === 'medis' && <LaporanMedis key="medis" data={data.medisData} totals={data.totals} />}
        {tab === 'breeding' && <LaporanBreeding key="breeding" data={data.breedingData} totals={data.totals} />}
        {tab === 'pertumbuhan' && <LaporanPertumbuhan key="pertumbuhan" data={data.pertumbuhanData} />}
      </AnimatePresence>
    </div>
  )
}



// ─── LAPORAN 1: STATUS & RIWAYAT TERNAK ────────────────────────
function LaporanKeluarMasuk({ data, isGlobal }: { data: any; isGlobal: boolean }) {
  // Kolom farm hanya berguna bila laporan memuat lebih dari satu farm
  const gridAktif = `0.8fr 1fr 0.9fr 0.7fr 0.7fr 0.8fr${isGlobal ? ' 0.8fr' : ''}`
  const gridMati = `0.8fr 1fr 0.6fr 0.8fr 0.8fr 1fr${isGlobal ? ' 0.8fr' : ''}`
  const [activeSection, setActiveSection] = useState<'aktif' | 'masuk' | 'mati' | 'mutasi'>('aktif')
  const searchParams = useSearchParams()
  const q = searchParams.get('q')?.toLowerCase() || ''

  // hewanKeluar = semua kematian records (synthetic status: 'MATI')
  const hewanMasuk = data.hewanMasuk ?? []
  const hewanKeluar = data.hewanKeluar ?? []
  const hewanMati = hewanKeluar // semua keluar = mati
  const hewanAktif = data.hewanHidup ?? []
  const totals = data.totals
  const mutasi = data.mutasiData ?? []

  const sections = [
    { key: 'aktif' as const, label: 'Ternak Hidup', icon: <PackagePlus size={13} />, count: totals?.hidup ?? 0, color: palette.moss },
    { key: 'masuk' as const, label: 'Ternak Masuk', icon: <PackagePlus size={13} />, count: totals?.masuk ?? 0, color: palette.ink },
    { key: 'mati' as const, label: 'Ternak Mati', icon: <PackageMinus size={13} />, count: totals?.mati ?? 0, color: palette.rose },
    { key: 'mutasi' as const, label: 'Mutasi', icon: <ArrowRightLeft size={13} />, count: totals?.mutasi ?? 0, color: '#41658A' },
  ]

  const getActiveData = () => {
    switch (activeSection) {
      case 'aktif': return hewanAktif
      case 'masuk': return hewanMasuk
      case 'mati': return hewanMati
      case 'mutasi': return mutasi
      default: return []
    }
  }

  const activeData = getActiveData()
  const jumlahSeksi = sections.find((s) => s.key === activeSection)?.count ?? 0

  const filteredData = useMemo(() => {
    return activeData.filter((item: any) => {
      if (activeSection === 'mutasi') {
        return !q || item.tag?.toLowerCase().includes(q) || item.nama?.toLowerCase().includes(q) ||
          item.fromFarm?.toLowerCase().includes(q) || item.toFarm?.toLowerCase().includes(q)
      }
      return !q || item.tag?.toLowerCase().includes(q) || item.nama?.toLowerCase().includes(q)
    })
  }, [activeData, q, activeSection])

  const pagination = usePagination(filteredData, 20, activeSection)

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {/* Section toggle */}
      <KostaCard className="mb-4 p-2">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          {sections.map(s => (
            <button
              key={s.key}
              onClick={() => { setActiveSection(s.key) }}
              aria-pressed={activeSection === s.key}
              className="cursor-pointer rounded-xl px-3 sm:px-4 py-3 flex items-center gap-2 text-left transition-all"
              style={{
                background: activeSection === s.key ? s.color : 'transparent',
                color: activeSection === s.key ? '#fff' : palette.ink,
              }}
            >
              <span style={{ opacity: activeSection === s.key ? 1 : 0.5 }}>{s.icon}</span>
              <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5, fontWeight: activeSection === s.key ? 500 : 400 }}>
                {s.label}
              </span>
              <span className="ml-auto" style={{
                fontFamily: "'JetBrains Mono',monospace", fontSize: 12,
                opacity: activeSection === s.key ? 0.9 : 0.65,
              }}>
                {s.count}
              </span>
            </button>
          ))}
        </div>
      </KostaCard>

      <div className="mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          { label: 'Penjualan', n: totals?.terjualJumlah ?? 0, total: totals?.terjualTotal ?? 0, color: '#41658A' },
          { label: 'Pembelian', n: totals?.belianJumlah ?? 0, total: totals?.belianTotal ?? 0, color: palette.ochreText },
        ].map(c => (
          <KostaCard key={c.label} className="p-4">
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.6 }}>{c.label}</div>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 15, fontWeight: 600, color: c.color }}>
              {c.n} ekor · Rp {c.total.toLocaleString('id-ID')}
            </div>
          </KostaCard>
        ))}
      </div>

      <div className="mb-5 flex flex-row items-center justify-between gap-3 sm:gap-4 mt-5">
        <SearchBar placeholder="Cari tag atau nama ternak..." />
        {jumlahSeksi > activeData.length && (
          <span className="shrink-0" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.65 }}>{activeData.length} terbaru</span>
        )}
      </div>

      <KostaCard className="overflow-hidden">

        {filteredData.length === 0 && <NoResults />}

        {/* ── MOBILE: card list ── */}
        {filteredData.length > 0 && (
          <div className="flex flex-col divide-y md:hidden" style={{ borderColor: palette.border }}>
            {pagination.paged.map((item: any) => {
              if (activeSection === 'mutasi') {
                return (
                  <div key={item.id} className="px-4 py-3.5 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{item.tag}</div>
                        <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>{item.nama || <span style={{ opacity: 0.4 }}>—</span>}</div>
                      </div>
                      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.6, flexShrink: 0 }}>{formatDate(item.tanggal)}</div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap" style={{ borderTop: `1px solid rgba(13,20,15,0.05)`, paddingTop: 8 }}>
                      <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{item.fromFarm?.replace('Farm ', '') || '—'}</span>
                      <span style={{ opacity: 0.4 }}>→</span>
                      <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{item.toFarm?.replace('Farm ', '') || '—'}</span>
                      {item.alasan && <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.55 }}>· {item.alasan}</span>}
                    </div>
                  </div>
                )
              }
              // aktif / masuk / mati
              return (
                <Link key={item.id} href={`/hewan/${item.id}`} className="block px-4 py-3.5 active:bg-black/[0.03] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{item.tag}</span>
                        <Badge variant={item.kategori === 'INDUKAN' ? 'moss' : item.kategori === 'PEJANTAN' ? 'ink' : 'ochre'}>
                          {KATEGORI_HEWAN_LABEL[item.kategori] ?? item.kategori}
                        </Badge>
                        <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{item.kelamin === 'JANTAN' ? '♂ Jantan' : '♀ Betina'}</span>
                      </div>
                      <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>{item.nama || <span style={{ opacity: 0.4 }}>Tanpa Nama</span>}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div style={{ fontFamily: "'Fraunces',serif", fontSize: 15 }}>{formatKg(item.berat)}</div>
                      {activeSection === 'mati' && item.tanggalMati ? (
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.rose, marginTop: 2 }}>
                          Mati {formatDate(item.tanggalMati)}
                        </div>
                      ) : (
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginTop: 2 }}>
                          {formatDate(item.createdAt)}
                        </div>
                      )}
                    </div>
                  </div>
                  {activeSection === 'mati' && item.penyebab && (
                    <div className="mt-1.5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.55 }}>
                      Penyebab: {PENYEBAB_LABEL[item.penyebab] ?? item.penyebab}
                    </div>
                  )}
                </Link>
              )
            })}
          </div>
        )}

        {/* ── DESKTOP: horizontal-scroll table ── */}
        <div className={`overflow-x-auto hidden ${filteredData.length ? 'md:block' : ''}`}>
        {/* Masuk & Aktif table */}
        {(activeSection === 'aktif' || activeSection === 'masuk') && (
          <>
            <TableHeader cols={['TAG', 'NAMA', 'KATEGORI', 'KELAMIN', 'BERAT', 'TGL DAFTAR', ...(isGlobal ? ['FARM'] : [])]} grid={gridAktif} />
            {pagination.paged.map((h: any, i: number) => (
              <TableRow key={h.id} i={i} grid={gridAktif} cells={[
                <Link key="c1" href={`/hewan/${h.id}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3" onClick={(e) => e.stopPropagation()}><span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{h.tag}</span></Link>,
                <Link key="c2" href={`/hewan/${h.id}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3" onClick={(e) => e.stopPropagation()}><span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5 }}>{h.nama || <span style={{ opacity: 0.4 }}>—</span>}</span></Link>,
                <Badge key="c3" variant={h.kategori === 'INDUKAN' ? 'moss' : h.kategori === 'PEJANTAN' ? 'ink' : 'ochre'}>{KATEGORI_HEWAN_LABEL[h.kategori] ?? h.kategori}</Badge>,
                <span key="c4" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{h.kelamin === 'JANTAN' ? '♂ Jantan' : '♀ Betina'}</span>,
                <span key="c5" style={{ fontFamily: "'Fraunces',serif", fontSize: 14 }}>{formatKg(h.berat)}</span>,
                <span key="c6" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>{formatDate(h.createdAt)}</span>,
                ...(isGlobal ? [<span key="c7" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.7 }}>{h.farm || '—'}</span>] : []),
              ]} />
            ))}
          </>
        )}
        
        {/* Mati table */}
        {activeSection === 'mati' && (
          <>
            <TableHeader cols={['TAG', 'NAMA', 'BERAT', 'TGL DAFTAR', 'TANGGAL MATI', 'PENYEBAB', ...(isGlobal ? ['FARM'] : [])]} grid={gridMati} />
            {pagination.paged.map((h: any, i: number) => (
              <TableRow key={h.id} i={i} grid={gridMati} cells={[
                <Link key="c1" href={`/hewan/${h.id}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3" onClick={(e) => e.stopPropagation()}><span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{h.tag}</span></Link>,
                <Link key="c2" href={`/hewan/${h.id}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3" onClick={(e) => e.stopPropagation()}><span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5 }}>{h.nama || '—'}</span></Link>,
                <span key="c3" style={{ fontFamily: "'Fraunces',serif", fontSize: 14 }}>{formatKg(h.berat)}</span>,
                <span key="c4" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>{formatDate(h.createdAt)}</span>,
                <span key="c5" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.rose }}>{h.tanggalMati ? formatDate(h.tanggalMati) : '—'}</span>,
                <span key="c6" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.6 }}>
                  {PENYEBAB_LABEL[h.penyebab] ?? '—'}
                </span>,
                ...(isGlobal ? [<span key="c7" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.7 }}>{h.farm || '—'}</span>] : []),
              ]} />
            ))}
          </>
        )}

        {/* Mutasi table */}
        {activeSection === 'mutasi' && (
          <>
            <TableHeader cols={['TAG', 'NAMA', 'DARI FARM', 'KE FARM', 'TGL TRANSFER', 'ALASAN']} grid="0.7fr 0.9fr 1fr 1fr 0.8fr 1.4fr" />
            {pagination.paged.map((t: any, i: number) => (
              <TableRow key={t.id} i={i} grid="0.7fr 0.9fr 1fr 1fr 0.8fr 1.4fr" cells={[
                <TautanHewan key="c1" id={t.bisaDibuka ? t.hewanId : null}><span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{t.tag}</span></TautanHewan>,
                <TautanHewan key="c2" id={t.bisaDibuka ? t.hewanId : null}><span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5 }}>{t.nama || '—'}</span></TautanHewan>,
                <span key="c3" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{t.fromFarm?.replace('Farm ', '')}</span>,
                <span key="c4" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{t.toFarm?.replace('Farm ', '')}</span>,
                <span key="c5" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>{formatDate(t.tanggal)}</span>,
                <span key="c6" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.7 }}>{t.alasan || '—'}</span>,
              ]} />
            ))}
          </>
        )}
        </div>

        {filteredData.length > 0 && (
          <div className="px-5 pb-4">
            <PaginationControl page={pagination.page} totalPages={pagination.totalPages} onPrev={pagination.onPrev} onNext={pagination.onNext} totalItems={filteredData.length} perPage={20} />
          </div>
        )}
      </KostaCard>
    </motion.div>
  )
}


// ─── LAPORAN 2: KESEHATAN & MEDIS ──────────────────────────
function LaporanMedis({ data, totals }: { data: any[]; totals: any }) {
  const [filterKategori, setFilterKategori] = useState<KelompokMedis | 'ALL'>('ALL')
  const searchParams = useSearchParams()
  const q = searchParams.get('q')?.toLowerCase() || ''

  const filtered = useMemo(() => {
    return (data ?? []).filter((m: any) => {
      const matchKat = filterKategori === 'ALL' || m.kategori === filterKategori
      const matchSearch = !q || m.hewanTag?.toLowerCase().includes(q) ||
        m.hewanNama?.toLowerCase().includes(q) || m.diagnosis?.toLowerCase().includes(q) ||
        m.obat?.toLowerCase().includes(q) || m.namaDokter?.toLowerCase().includes(q)
      return matchKat && matchSearch
    })
  }, [data, filterKategori, q])

  const medisP = usePagination(filtered, 20, filterKategori)

  // Dihitung dari seluruh rekam medis, bukan dari 200 baris tabel
  const stats: Record<string, number> = totals?.medisPerKelompok ?? {}

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-4">
        {(Object.keys(KATEGORI_MEDIS_LABEL) as KelompokMedis[]).map(k => (
          <button
            type="button"
            key={k}
            aria-pressed={filterKategori === k}
            className="p-4 text-left cursor-pointer transition-all rounded-2xl"
            onClick={() => setFilterKategori(filterKategori === k ? 'ALL' : k)}
            style={{
              background: '#fff',
              border: filterKategori === k ? `2px solid ${KATEGORI_MEDIS_COLOR[k]}` : `1px solid ${palette.border}`,
            }}
          >
            <div className="flex items-center gap-2 mb-2" style={{ color: KATEGORI_MEDIS_COLOR[k] }}>
              {KATEGORI_MEDIS_ICON[k]}
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.04em' }}>
                {KATEGORI_MEDIS_LABEL[k].toUpperCase()}
              </span>
            </div>
            <div style={{ fontFamily: "'Fraunces',serif", fontSize: 26, letterSpacing: '-0.02em', color: KATEGORI_MEDIS_COLOR[k] }}>
              {stats[k] ?? 0}
            </div>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-row items-center justify-between gap-3 sm:gap-4 mt-2">
        <SearchBar placeholder="Cari tag, diagnosis, atau petugas..." />
      </div>

      <KostaCard className="overflow-hidden">
        <div className="px-5 py-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-b" style={{ borderColor: palette.border }}>
          {filterKategori !== 'ALL' && (
            <button
              type="button"
              className="relative flex items-center gap-1 px-2 py-1 rounded-full text-xs cursor-pointer after:absolute after:-inset-2"
              onClick={() => setFilterKategori('ALL')}
              aria-label={`Hapus filter ${KATEGORI_MEDIS_LABEL[filterKategori]}`}
              style={{ background: `${KATEGORI_MEDIS_COLOR[filterKategori]}15`, color: KATEGORI_MEDIS_COLOR[filterKategori] }}
            >
              {KATEGORI_MEDIS_LABEL[filterKategori]} ✕
            </button>
          )}
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.65 }}>{filtered.length} rekaman{(totals?.medis ?? 0) > data.length ? ` dari ${data.length} terbaru` : ''}</span>
        </div>

        {/* ── MOBILE: card list ── */}
        {filtered.length === 0 ? <NoResults /> : (
          <div className="flex flex-col divide-y md:hidden" style={{ borderColor: palette.border }}>
            {medisP.paged.map((m: any) => (
              <Link key={m.id} href={`/hewan/${m.hewanId}`} className="block px-4 py-3.5 active:bg-black/[0.03] transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Kategori + Tanggal */}
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span
                        className="flex items-center gap-1 px-2 py-0.5 rounded-full"
                        style={{
                          background: `${KATEGORI_MEDIS_COLOR[m.kategori]}15`,
                          color: KATEGORI_MEDIS_COLOR[m.kategori],
                          fontFamily: "'Inter',sans-serif", fontSize: 12,
                        }}
                      >
                        {KATEGORI_MEDIS_ICON[m.kategori]}
                        {KATEGORI_MEDIS_LABEL[m.kategori as KelompokMedis]}
                      </span>
                      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5 }}>
                        {formatDate(m.tanggal)}
                      </span>
                    </div>
                    {/* Hewan */}
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{m.hewanTag}</div>
                    {m.hewanNama && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.55 }}>{m.hewanNama}</div>}
                    {/* Diagnosis */}
                    <div className="mt-2" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>{m.diagnosis}</div>
                    {m.notes && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.5, marginTop: 2 }}>{m.notes}</div>}
                  </div>
                </div>
                {/* Obat + Dokter */}
                {(m.obat || m.namaDokter) && (
                  <div className="flex flex-wrap gap-x-4 mt-2" style={{ borderTop: `1px solid rgba(13,20,15,0.05)`, paddingTop: 8 }}>
                    {m.obat && <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.7 }}>Obat: {m.obat}</span>}
                    {m.namaDokter && <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.7 }}>Petugas: {m.namaDokter}</span>}
                    {m.tanggalLanjut && <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.6 }}>Kontrol: {formatDate(m.tanggalLanjut)}</span>}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}

        {/* ── DESKTOP: horizontal-scroll table ── */}
        <div className={`overflow-x-auto hidden ${filtered.length ? 'md:block' : ''}`}>
        <TableHeader
          cols={['TANGGAL', 'TAG', 'KATEGORI', 'DIAGNOSIS / TINDAKAN', 'OBAT / VAKSIN', 'PETUGAS', 'KONTROL']}
          grid="0.7fr 0.7fr 0.9fr 1.6fr 1fr 0.9fr 0.7fr"
        />
        {medisP.paged.map((m: any, i: number) => (
          <TableRow key={m.id} i={i} grid="0.7fr 0.7fr 0.9fr 1.6fr 1fr 0.9fr 0.7fr" cells={[
            <span key="c1" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}>{formatDate(m.tanggal)}</span>,
            <Link key="c2" href={`/hewan/${m.hewanId}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3" onClick={(e) => e.stopPropagation()}>
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{m.hewanTag}</div>
              {m.hewanNama && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.5 }}>{m.hewanNama}</div>}
            </Link>,
            <span key="c3"
              className="flex items-center gap-1.5 px-2 py-1 rounded-full text-xs"
              style={{
                background: `${KATEGORI_MEDIS_COLOR[m.kategori]}15`,
                color: KATEGORI_MEDIS_COLOR[m.kategori],
                fontFamily: "'Inter',sans-serif", fontSize: 12,
              }}
            >
              {KATEGORI_MEDIS_ICON[m.kategori]}
              {KATEGORI_MEDIS_LABEL[m.kategori as KelompokMedis]}
            </span>,
            <div key="c4">
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5 }}>{m.diagnosis}</div>
              {m.notes && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.5, marginTop: 2 }}>{m.notes}</div>}
            </div>,
            <span key="c5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>{m.obat || <span style={{ opacity: 0.35 }}>—</span>}</span>,
            <span key="c6" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.7 }}>{m.namaDokter || '—'}</span>,
            <span key="c7" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.6 }}>
              {m.tanggalLanjut ? formatDate(m.tanggalLanjut) : '—'}
            </span>,
          ]} />
        ))}
        </div>
      </KostaCard>
      {filtered.length > 0 && (
        <div className="px-5 pb-4">
          <PaginationControl page={medisP.page} totalPages={medisP.totalPages} onPrev={medisP.onPrev} onNext={medisP.onNext} totalItems={filtered.length} perPage={20} />
        </div>
      )}
    </motion.div>
  )
}


// ─── LAPORAN 3: BREEDING ────────────────────────────────────
function LaporanBreeding({ data, totals }: { data: any[]; totals: any }) {
  const [filterStatus, setFilterStatus] = useState<string>('ALL')
  const searchParams = useSearchParams()
  const q = searchParams.get('q')?.toLowerCase() || ''
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return (data ?? []).filter((r: any) => {
      const matchStatus = filterStatus === 'ALL' || (filterStatus === 'inbreeding' ? r.inbreedingWarning : r.status === filterStatus)
      const matchSearch = !q || r.indukTag?.toLowerCase().includes(q) ||
        r.pejantanTag?.toLowerCase().includes(q) || r.indukNama?.toLowerCase().includes(q) ||
        r.pejantanNama?.toLowerCase().includes(q)
      return matchStatus && matchSearch
    })
  }, [data, filterStatus, q])

  const breedingP = usePagination(filtered, 15, filterStatus)

  const stats = {
    HAMIL: totals?.reproduksiHamil ?? 0,
    LAHIR: totals?.reproduksiLahir ?? 0,
    GAGAL: totals?.reproduksiGagal ?? 0,
    inbreeding: totals?.reproduksiInbreeding ?? 0,
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { key: 'HAMIL', label: 'Sedang Hamil', color: palette.ochreText },
          { key: 'LAHIR', label: 'Berhasil Lahir', color: palette.moss },
          { key: 'GAGAL', label: 'Gagal / Keguguran', color: palette.rose },
          { key: 'inbreeding', label: 'Risiko Kawin Sedarah', color: palette.ink },
        ].map(s => (
          <button
            type="button"
            key={s.key}
            aria-pressed={filterStatus === s.key}
            className="p-4 sm:p-5 text-left cursor-pointer transition-all rounded-2xl"
            onClick={() => setFilterStatus(filterStatus === s.key ? 'ALL' : s.key)}
            style={{
              background: '#fff',
              border: filterStatus === s.key ? `2px solid ${s.color}` : `1px solid ${palette.border}`,
            }}
          >
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.5, marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(26px, 7vw, 32px)', letterSpacing: '-0.025em', color: s.color }}>
              {stats[s.key as keyof typeof stats]}
            </div>
          </button>
        ))}
      </div>

      <div className="mb-5 flex flex-row items-center justify-between gap-3 sm:gap-4 mt-5">
        <SearchBar placeholder="Cari tag induk atau pejantan..." />
      </div>

      <KostaCard className="overflow-hidden">
        <div className="px-5 py-3 flex items-center gap-3 border-b" style={{ borderColor: palette.border }}>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.65 }}>{filtered.length} perkawinan{(totals?.reproduksi ?? 0) > data.length ? ` dari ${data.length} terbaru` : ''}</span>
        </div>

        {/* Breeding cards */}
        <div className="divide-y" style={{ borderColor: palette.border }}>
          {filtered.length === 0 ? <NoResults /> : breedingP.paged.map((r: any, i: number) => {
            const isExpanded = expandedId === r.id
            const daysToLahir = Math.round((new Date(hariIniWIB(new Date(r.estimasiLahir))).getTime() - new Date(hariIniWIB()).getTime()) / 86400000)
            const isOverdue = daysToLahir < 0 && r.status === 'HAMIL'

            return (
              <motion.div key={r.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.02, 0.3) }}>
                <div
                  className="px-5 py-4 cursor-pointer hover:bg-black/[0.02] transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : r.id)}
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    {/* Status dot */}
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ background: r.status === 'HAMIL' ? palette.amber : r.status === 'LAHIR' ? palette.moss : palette.rose }}
                    />

                    {/* Induk + Pejantan */}
                    <div className="flex-1 min-w-[200px] grid grid-cols-2 lg:grid-cols-4 gap-3 items-center">
                      <div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginBottom: 2 }}>INDUK</div>
                        <Link href={`/hewan/${r.indukId}`} onClick={(e) => e.stopPropagation()} className="hover:underline hover:text-moss transition-colors">
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{r.indukTag}</div>
                          {r.indukNama && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.55 }}>{r.indukNama}</div>}
                        </Link>
                      </div>
                      <div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginBottom: 2 }}>PEJANTAN</div>
                        <Link href={`/hewan/${r.pejantanId}`} onClick={(e) => e.stopPropagation()} className="hover:underline hover:text-moss transition-colors">
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{r.pejantanTag}</div>
                          {r.pejantanNama && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.55 }}>{r.pejantanNama}</div>}
                        </Link>
                      </div>
                      <div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginBottom: 2 }}>TGL KAWIN</div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{formatDate(r.tanggalKawin)}</div>
                      </div>
                      <div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginBottom: 2 }}>EST. LAHIR</div>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{formatDate(r.estimasiLahir)}</div>
                        {r.status === 'HAMIL' && (
                          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, color: isOverdue ? palette.rose : palette.ochreText }}>
                            {isOverdue ? `Lewat ${Math.abs(daysToLahir)} hari` : daysToLahir === 0 ? 'Hari ini' : `${daysToLahir} hari lagi`}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right side */}
                    <div className="flex items-center gap-3 flex-shrink-0 ml-auto">
                      <Badge variant={r.status === 'HAMIL' ? 'amber' : r.status === 'LAHIR' ? 'emerald' : 'rose'}>{STATUS_REPRO_LABEL[r.status]}</Badge>
                      {r.inbreedingWarning && <Badge variant="rose">Kawin sedarah</Badge>}
                      <TombolRinci terbuka={isExpanded} onClick={() => setExpandedId(isExpanded ? null : r.id)} />
                    </div>
                  </div>
                </div>

                {/* Expanded detail — height dan opacity dipisah: FM v12 crash 'frame.join' bila digabung */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                      <div className="px-5 pb-5 pt-2 grid grid-cols-2 lg:grid-cols-4 gap-4"
                        style={{ background: 'rgba(13,20,15,0.02)', borderTop: `1px solid ${palette.border}` }}
                      >
                        <DetailItem label="Berat Induk" value={formatKg(r.indukBerat)} />
                        <DetailItem label="Berat Pejantan" value={formatKg(r.pejantanBerat)} />
                        <DetailItem label="Farm" value={r.farm || '—'} />
                        <DetailItem label="Risiko Kawin Sedarah" value={r.inbreedingWarning ? 'Ya' : 'Tidak'} />
                        {r.anak && (
                          <>
                            <DetailItem label="Tag Anak" value={r.anak.tag} />
                            <DetailItem label="Nama Anak" value={r.anak.nama || '—'} />
                            <DetailItem label="Kelamin Anak" value={r.anak.kelamin === 'JANTAN' ? '♂ Jantan' : '♀ Betina'} />
                            <DetailItem label="Berat Anak" value={formatKg(r.anak.berat)} />
                          </>
                        )}
                        {r.anakTag && !r.anak && (
                          <DetailItem label="Tag Anak" value={r.anakTag} />
                        )}
                      </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>
      </KostaCard>
      {filtered.length > 0 && (
        <PaginationControl page={breedingP.page} totalPages={breedingP.totalPages} onPrev={breedingP.onPrev} onNext={breedingP.onNext} totalItems={filtered.length} perPage={15} />
      )}
    </motion.div>
  )
}

// ─── LAPORAN 4: PERTUMBUHAN BOBOT ──────────────────────────
function LaporanPertumbuhan({ data }: { data: any[] }) {
  const searchParams = useSearchParams()
  const q = searchParams.get('q')?.toLowerCase() || ''
  const [sortBy, setSortBy] = useState<'adg' | 'selisih' | 'beratAkhir'>('adg')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const sorted = useMemo(() => {
    return (data ?? [])
      .filter((d: any) =>
        !q || d.hewan?.tag?.toLowerCase().includes(q) || d.hewan?.nama?.toLowerCase().includes(q)
      )
      .sort((a: any, b: any) => {
        const diff = a[sortBy] - b[sortBy]
        return sortDir === 'desc' ? -diff : diff
      })
  }, [data, q, sortBy, sortDir])

  const pertumbuhanP = usePagination(sorted, 15)

  const toggleSort = (key: typeof sortBy) => {
    if (sortBy === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortBy(key); setSortDir('desc') }
  }

  const SortIcon = ({ field }: { field: typeof sortBy }) => {
    if (sortBy !== field) return <ArrowUpDown size={11} style={{ opacity: 0.3 }} />
    return sortDir === 'desc' ? <ArrowDown size={11} /> : <ArrowUp size={11} />
  }

  // Summary stats
  const avgAdg = data?.length ? Math.round(data.reduce((a: number, d: any) => a + d.adg, 0) / data.length * 1000) / 1000 : 0
  const avgBerat = data?.length ? Math.round(data.reduce((a: number, d: any) => a + d.beratAkhir, 0) / data.length * 10) / 10 : 0

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        {[
          { label: 'Total Ternak Dipantau', value: String(data?.length ?? 0), sub: 'dengan data penimbangan', color: palette.moss },
          { label: 'Rata-rata Berat Saat Ini', value: formatKg(avgBerat), sub: 'berat terakhir tercatat', color: palette.ochreText },
          { label: 'Pertambahan Berat Harian', value: `${formatAdg(avgAdg)} kg`, sub: 'rata-rata per ekor per hari', color: palette.ink },
          { label: 'Total Pengukuran', value: String(data?.reduce((a: number, d: any) => a + d.totalPengukuran, 0) ?? 0), sub: 'rekaman berat badan', color: '#41658A' },
        ].map(s => (
          <KostaCard key={s.label} className="p-4 sm:p-5">
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.5, marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(20px, 5.6vw, 26px)', letterSpacing: '-0.025em', color: s.color }}>{s.value}</div>
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.45, marginTop: 4 }}>{s.sub}</div>
          </KostaCard>
        ))}
      </div>

      <div className="mb-5 flex flex-row items-center justify-between gap-3 sm:gap-4 mt-5">
        <SearchBar placeholder="Cari tag atau nama ternak..." />
      </div>

      <KostaCard className="overflow-hidden">
        <div className="px-5 py-3 flex items-center gap-3 border-b" style={{ borderColor: palette.border }}>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.65 }}>{sorted.length} ternak</span>
        </div>

        {/* ── MOBILE: card list with expand ── */}
        <div className="flex flex-col divide-y md:hidden" style={{ borderColor: palette.border }}>
          {sorted.length === 0 ? <NoResults /> : pertumbuhanP.paged.map((d: any, i: number) => {
            const isExpanded = expandedId === d.hewan?.tag
            const trendUp = d.selisih > 0
            const trendFlat = d.selisih === 0

            return (
              <motion.div key={d.hewan?.tag} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.015, 0.3) }}>
                <div
                  className="px-4 py-3.5 cursor-pointer active:bg-black/[0.02] transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : d.hewan?.tag)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/hewan/${d.hewan?.id}`}
                        className="hover:underline hover:text-moss transition-colors"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{d.hewan?.tag}</div>
                        {d.hewan?.nama && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.55 }}>{d.hewan.nama}</div>}
                      </Link>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.45, letterSpacing: '0.08em' }}>BERAT</div>
                          <div style={{ fontFamily: "'Fraunces',serif", fontSize: 14 }}>
                            {formatAngka(d.beratAwal)} → {formatKg(d.beratAkhir)}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.45, letterSpacing: '0.08em' }}>SELISIH</div>
                          <div
                            className="flex items-center gap-1"
                            style={{
                              fontFamily: "'Fraunces',serif", fontSize: 14,
                              color: trendFlat ? palette.ink : trendUp ? palette.moss : palette.rose,
                            }}
                          >
                            {trendFlat ? <Minus size={11} /> : trendUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                            {trendUp ? '+' : ''}{formatAngka(d.selisih)} kg
                          </div>
                        </div>
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.45, letterSpacing: '0.08em' }}>PER HARI</div>
                          <div style={{
                            fontFamily: "'JetBrains Mono',monospace", fontSize: 12,
                            color: d.adg > 0.05 ? palette.moss : d.adg < 0 ? palette.rose : palette.ink,
                          }}>
                            {formatAdg(d.adg)} kg/hari
                          </div>
                        </div>
                        <div>
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.45, letterSpacing: '0.08em' }}>TIMBANG</div>
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, opacity: 0.6 }}>{d.totalPengukuran}×</div>
                        </div>
                      </div>
                    </div>
                    <TombolRinci terbuka={isExpanded} onClick={() => setExpandedId(isExpanded ? null : d.hewan?.tag)} />
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                        <div className="px-4 py-4" style={{ background: 'rgba(13,20,15,0.02)', borderTop: `1px solid ${palette.border}` }}>
                          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.5, marginBottom: 10 }}>
                            RIWAYAT PENIMBANGAN
                          </div>
                          <div className="grid gap-2">
                            {d.records.map((rec: any, ri: number) => (
                              <div key={ri} className="flex items-center gap-3">
                                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.6, minWidth: 70 }}>
                                  {formatDate(rec.tanggal)}
                                </span>
                                <div
                                  className="h-1.5 rounded-full flex-1"
                                  style={{
                                    background: palette.moss, opacity: 0.5,
                                    maxWidth: `${Math.min((rec.berat / (d.beratAkhir * 1.2)) * 100, 100)}%`,
                                    minWidth: 4,
                                  }}
                                />
                                <span style={{ fontFamily: "'Fraunces',serif", fontSize: 13 }}>{formatKg(rec.berat)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>

        {/* ── DESKTOP: horizontal-scroll table ── */}
        <div className="overflow-x-auto hidden md:block">
        {/* Header dengan sort */}
        <div className="px-5 py-3 min-w-[700px] lg:min-w-0" style={{
          display: 'grid',
          gridTemplateColumns: '1fr 0.7fr 0.7fr 0.7fr 0.7fr 1fr 0.6fr',
          gap: 12,
          background: 'rgba(13,20,15,0.03)',
          borderBottom: `1px solid ${palette.border}`,
        }}>
          {[
            { label: 'TERNAK', key: null },
            { label: 'BERAT AWAL', key: null },
            { label: 'BERAT AKHIR', key: 'beratAkhir' as const },
            { label: 'SELISIH', key: 'selisih' as const },
            { label: 'KG PER HARI', key: 'adg' as const },
            { label: 'GRAFIK BERAT', key: null },
            { label: 'TIMBANG', key: null },
          ].map((col, i) => (
            <button
              type="button"
              key={i}
              disabled={!col.key}
              className={col.key ? 'cursor-pointer flex items-center gap-1 text-left select-none py-3 -my-3' : 'flex items-center text-left'}
              onClick={() => col.key && toggleSort(col.key)}
              style={{
                fontFamily: "'JetBrains Mono',monospace", fontSize: 11,
                letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)',
              }}
            >
              {col.label}
              {col.key && <SortIcon field={col.key} />}
            </button>
          ))}
        </div>

        <div className={`divide-y ${sorted.length ? 'min-w-[700px] lg:min-w-0' : ''}`} style={{ borderColor: palette.border }}>
          {sorted.length === 0 ? <NoResults /> : pertumbuhanP.paged.map((d: any, i: number) => {
            const isExpanded = expandedId === d.hewan?.tag
            const trendUp = d.selisih > 0
            const trendFlat = d.selisih === 0

            return (
              <motion.div key={d.hewan?.tag} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: Math.min(i * 0.015, 0.3) }}>
                <div
                  className="px-5 py-3 cursor-pointer hover:bg-black/[0.02] transition-colors"
                  style={{ display: 'grid', gridTemplateColumns: '1fr 0.7fr 0.7fr 0.7fr 0.7fr 1fr 0.6fr', gap: 12, alignItems: 'center' }}
                  onClick={() => setExpandedId(isExpanded ? null : d.hewan?.tag)}
                >
                  <Link href={`/hewan/${d.hewan?.id}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3" onClick={(e) => e.stopPropagation()}>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>{d.hewan?.tag}</div>
                    {d.hewan?.nama && <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.5 }}>{d.hewan.nama}</div>}
                    <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.4 }}>{KATEGORI_HEWAN_LABEL[d.hewan?.kategori] ?? d.hewan?.kategori}</div>
                  </Link>
                  <span style={{ fontFamily: "'Fraunces',serif", fontSize: 15 }}>{formatKg(d.beratAwal)}</span>
                  <span style={{ fontFamily: "'Fraunces',serif", fontSize: 15 }}>{formatKg(d.beratAkhir)}</span>
                  <span className="flex items-center gap-1" style={{
                    fontFamily: "'Fraunces',serif", fontSize: 15,
                    color: trendFlat ? palette.ink : trendUp ? palette.moss : palette.rose,
                  }}>
                    {trendFlat ? <Minus size={11} /> : trendUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                    {trendUp ? '+' : ''}{formatAngka(d.selisih)} kg
                  </span>
                  <span style={{
                    fontFamily: "'JetBrains Mono',monospace", fontSize: 12,
                    color: d.adg > 0.05 ? palette.moss : d.adg < 0 ? palette.rose : palette.ink,
                  }}>
                    {formatAdg(d.adg)}
                  </span>
                  {/* Mini sparkline */}
                  <div style={{ height: 32 }}>
                    {d.records.length > 1 ? (
                      <ResponsiveContainer width="100%" height={32}>
                        <LineChart data={d.records} margin={{ top: 4, bottom: 4, left: 0, right: 0 }}>
                          <Line
                            type="linear" dataKey="berat" dot={false}
                            stroke={trendUp ? palette.moss : trendFlat ? palette.ink : palette.rose}
                            strokeWidth={1.5}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    ) : (
                      <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.35 }}>1 data</span>
                    )}
                  </div>
                  <span className="flex items-center justify-between" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>
                    {d.totalPengukuran}×
                    <TombolRinci terbuka={isExpanded} onClick={() => setExpandedId(isExpanded ? null : d.hewan?.tag)} />
                  </span>
                </div>

                {/* Expanded detail — height dan opacity dipisah: FM v12 crash 'frame.join' bila digabung */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: 'auto' }}
                      exit={{ height: 0 }}
                      className="overflow-hidden"
                    >
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                      >
                      <div className="px-5 py-4" style={{ background: 'rgba(13,20,15,0.02)', borderTop: `1px solid ${palette.border}` }}>
                        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.5, marginBottom: 12 }}>
                          RIWAYAT PENIMBANGAN
                        </div>
                        <div className="grid gap-1.5">
                          {d.records.map((rec: any, ri: number) => (
                            <div key={ri} className="flex items-center gap-4">
                              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.6, minWidth: 80 }}>
                                {formatDate(rec.tanggal)}
                              </span>
                              <div
                                className="h-1.5 rounded-full order-1 md:order-none"
                                style={{
                                  width: `${Math.min((rec.berat / (d.beratAkhir * 1.2)) * 100, 100)}%`,
                                  background: palette.moss, opacity: 0.6,
                                  minWidth: 4,
                                }}
                              />
                              <span style={{ fontFamily: "'Fraunces',serif", fontSize: 14 }}>{formatKg(rec.berat)}</span>
                              {rec.catatan && (
                                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.5 }}>{rec.catatan}</span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </div>
        </div>
      </KostaCard>
      {sorted.length > 0 && (
        <PaginationControl page={pertumbuhanP.page} totalPages={pertumbuhanP.totalPages} onPrev={pertumbuhanP.onPrev} onNext={pertumbuhanP.onNext} totalItems={sorted.length} perPage={15} />
      )}
    </motion.div>
  )
}

// ─── SHARED HELPERS ─────────────────────────────────────────
function TableHeader({ cols, grid }: { cols: string[]; grid: string }) {
  return (
    <div className="px-5 py-3 min-w-[700px] lg:min-w-0" style={{
      display: 'grid', gridTemplateColumns: grid, gap: 12,
      background: 'rgba(13,20,15,0.03)', borderBottom: `1px solid ${palette.border}`,
      fontFamily: "'JetBrains Mono',monospace", fontSize: 11,
      letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)',
    }}>
      {cols.map(c => <div key={c}>{c}</div>)}
    </div>
  )
}

function TableRow({ cells, grid, i }: { cells: React.ReactNode[]; grid: string; i: number }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: Math.min(i * 0.015, 0.3) }}
      className="px-5 py-3 min-w-[700px] lg:min-w-0"
      style={{
        display: 'grid', gridTemplateColumns: grid, gap: 12,
        alignItems: 'center', borderBottom: `1px solid ${palette.border}`,
      }}
    >
      {cells.map((c, k) => <div key={k}>{c}</div>)}
    </motion.div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.5, marginBottom: 3 }}>
        {label.toUpperCase()}
      </div>
      <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>{value}</div>
    </div>
  )
}

function TautanHewan({ id, children }: { id: string | null; children: React.ReactNode }) {
  if (!id) return <>{children}</>
  return <Link href={`/hewan/${id}`} className="hover:underline hover:text-moss transition-colors block py-3 -my-3">{children}</Link>
}

function TombolRinci({ terbuka, onClick }: { terbuka: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={terbuka}
      aria-label={terbuka ? 'Tutup rincian' : 'Buka rincian'}
      onClick={(e) => { e.stopPropagation(); onClick() }}
      className="shrink-0 w-9 h-9 -my-2 flex items-center justify-center rounded-full cursor-pointer hover:bg-black/5"
    >
      {terbuka ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
    </button>
  )
}

function NoResults() {
  return (
    <div className="py-14 text-center" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, opacity: 0.65 }}>
      Tidak ada data yang cocok
    </div>
  )
}

function formatDate(dateStr: string): string {
  return formatTanggalWIB(new Date(dateStr))
}
