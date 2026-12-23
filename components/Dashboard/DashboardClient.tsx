'use client'

import { motion, useInView, animate, AnimatePresence } from 'framer-motion'
import { useEffect, useRef, useState, useMemo } from 'react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar,
  XAxis, YAxis, Tooltip, AreaChart, Area, LineChart, Line,
} from 'recharts'
import {
  TrendingDown, AlertCircle, Calendar, Syringe,
  Scale,
} from 'lucide-react'
import { KostaPageHeader, KostaCard, Badge, KostaSectionLabel, palette } from '@/components/KostaUI'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatKg } from '@/lib/format'
import { formatTanggalWIB, hariIniWIB } from '@/lib/tanggal'



const pieColors = [palette.moss, palette.ink, palette.ochre, palette.mossSoft, palette.ochreSoft]
const chartGreen = '#3F7A4E'
const chartRed = '#B5443B'
const chartAmber = '#D9A23C' // used in birth success rate widget

const KATEGORI_LABEL: Record<string, string> = {
  INDUKAN: 'Indukan',
  PEJANTAN: 'Pejantan',
  ANAKAN: 'Anakan',
  DARA: 'Dara',
  JANTAN_MUDA: 'Jantan Muda',
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

// ─── PRESET OPTIONS ────────────────────────────────────────
const PRESETS = [
  { label: '1 Bln', months: 1 },
  { label: '3 Bln', months: 3 },
  { label: '6 Bln', months: 6 },
  { label: '1 Thn', months: 12 },
] as const

export type DateFilter = { type: 'preset'; months: number } | { type: 'custom'; start: string; end: string }

function getDateRange(filter: DateFilter): { from: Date; to: Date } {
  if (filter.type === 'custom') {
    const from = filter.start ? new Date(filter.start) : new Date(2000, 0, 1)
    const to = filter.end ? new Date(filter.end) : new Date()
    from.setHours(0, 0, 0, 0)
    to.setHours(23, 59, 59, 999)
    return { from, to }
  }
  const from = new Date()
  // Bulan berjalan ikut dihitung: "6 Bln" = 6 bulan kalender. Tanggal 1 dulu agar akhir bulan tidak meluap
  from.setDate(1)
  from.setMonth(from.getMonth() - filter.months + 1)
  from.setHours(0, 0, 0, 0)
  return { from, to: new Date() }
}

// ─── CUSTOM RANGE CALENDAR COMPONENT ─────────────────────────────
function RangeCalendar({
  start,
  end,
  onChange,
}: {
  start: string
  end: string
  onChange: (start: string, end: string) => void
}) {
  const parsed = start ? new Date(start) : new Date()
  const [viewDate, setViewDate] = useState(() => new Date(parsed.getFullYear(), parsed.getMonth(), 1))

  const year = viewDate.getFullYear()
  const month = viewDate.getMonth()
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 100 }, (_, i) => currentYear - 50 + i)

  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const firstDay = new Date(year, month, 1).getDay() // 0 = Sunday

  const handlePrev = () => setViewDate(new Date(year, month - 1, 1))
  const handleNext = () => setViewDate(new Date(year, month + 1, 1))

  const days = []
  for (let i = 0; i < firstDay; i++) {
    days.push(null)
  }
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i)
  }

  const getDateStr = (d: number) => {
    const next = new Date(year, month, d)
    const offset = next.getTimezoneOffset() * 60000
    return new Date(next.getTime() - offset).toISOString().split('T')[0]
  }

  const isStart = (d: number) => start && getDateStr(d) === start
  const isEnd = (d: number) => end && getDateStr(d) === end
  const inRange = (d: number) => {
    if (!start || !end) return false
    const str = getDateStr(d)
    return str > start && str < end
  }

  const selectDate = (d: number) => {
    const localStr = getDateStr(d)
    if (start && end) {
      onChange(localStr, '')
    } else if (start && !end) {
      if (localStr >= start) {
        onChange(start, localStr)
      } else {
        onChange(localStr, '')
      }
    } else {
      onChange(localStr, '')
    }
  }

  return (
    <div className="w-full sm:w-[230px]">
      <div className="flex items-center justify-between mb-3 px-1">
        <button onClick={handlePrev} aria-label="Bulan sebelumnya" className="w-10 h-10 sm:w-auto sm:h-auto flex items-center justify-center p-1.5 rounded-full hover:bg-black/5 transition-colors cursor-pointer text-ink">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
        </button>
        <div className="flex gap-1" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 500, color: palette.ink }}>
          <Select value={String(month)} onValueChange={(val) => val && setViewDate(new Date(year, parseInt(val), 1))}>
            <SelectTrigger className="h-10 sm:h-7 border-none bg-transparent shadow-none px-1.5 py-0 w-auto hover:bg-black/5 rounded text-[13px] font-medium text-ink gap-1 [&_svg]:size-3.5 focus-visible:ring-0 focus-visible:ring-offset-0">
              <SelectValue>{monthNames[month]}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {monthNames.map((m, i) => (
                <SelectItem key={i} value={String(i)}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <Select value={String(year)} onValueChange={(val) => val && setViewDate(new Date(parseInt(val), month, 1))}>
            <SelectTrigger className="h-10 sm:h-7 border-none bg-transparent shadow-none px-1.5 py-0 w-auto hover:bg-black/5 rounded text-[13px] font-medium text-ink gap-1 [&_svg]:size-3.5 focus-visible:ring-0 focus-visible:ring-offset-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <button onClick={handleNext} aria-label="Bulan berikutnya" className="w-10 h-10 sm:w-auto sm:h-auto flex items-center justify-center p-1.5 rounded-full hover:bg-black/5 transition-colors cursor-pointer text-ink">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6"/></svg>
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center mb-1">
        {['M', 'S', 'S', 'R', 'K', 'J', 'S'].map((d, i) => (
          <div key={i} style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.4 }}>
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {days.map((d, i) => {
          if (!d) return <div key={i} className="aspect-square" />
          
          const isS = isStart(d)
          const isE = isEnd(d)
          const inR = inRange(d)
          const active = isS || isE

          return (
            <div key={i} className="relative aspect-square flex items-center justify-center">
              {inR && (
                <div className="absolute inset-y-0 -inset-x-0.5" style={{ background: 'rgba(13,20,15,0.06)' }} />
              )}
              {isS && end && (
                <div className="absolute inset-y-0 right-0 w-1/2" style={{ background: 'rgba(13,20,15,0.06)' }} />
              )}
              {isE && start && (
                <div className="absolute inset-y-0 left-0 w-1/2" style={{ background: 'rgba(13,20,15,0.06)' }} />
              )}
              <button
                onClick={() => selectDate(d)}
                className="relative z-10 w-full aspect-square sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-all cursor-pointer hover:bg-black/5 text-[13px] sm:text-[12px]"
                style={{
                  fontFamily: "'JetBrains Mono',monospace",
                  background: active ? palette.ink : 'transparent',
                  color: active ? palette.cream : palette.ink,
                  fontWeight: active ? 500 : 400,
                }}
              >
                {d}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── PER-CARD FILTER PILLS ─────────────────────────────────
function ChartFilter({
  value,
  onChange,
}: {
  value: DateFilter
  onChange: (val: DateFilter) => void
}) {
  const [showCustom, setShowCustom] = useState(false)
  const [tempStart, setTempStart] = useState(value.type === 'custom' ? value.start : '')
  const [tempEnd, setTempEnd] = useState(value.type === 'custom' ? value.end : '')
  const containerRef = useRef<HTMLDivElement>(null)
  // Dropdown bulan/tahun di-portal ke body: tekanan di sana tetap "di dalam" lewat pohon React
  const insidePressRef = useRef<Event | null>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (event !== insidePressRef.current && containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowCustom(false)
      }
    }
    if (showCustom) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showCustom])

  // Update temp state when value changes from outside
  useEffect(() => {
    if (value.type === 'custom') {
      setTempStart(value.start)
      setTempEnd(value.end)
    }
  }, [value])

  return (
    <div
      className="relative flex items-center gap-2 w-full sm:w-auto"
      ref={containerRef}
      onMouseDownCapture={(e) => { insidePressRef.current = e.nativeEvent }}
    >
      {/* Presets */}
      <div className="flex flex-1 flex-wrap items-center gap-1 sm:flex-initial">
        {PRESETS.map((p) => {
          const active = value.type === 'preset' && value.months === p.months
          return (
            <button
              key={p.months}
              onClick={() => {
                setShowCustom(false)
                onChange({ type: 'preset', months: p.months })
              }}
              className="cursor-pointer h-10 flex-1 px-1 whitespace-nowrap text-[12px] sm:h-auto sm:flex-initial sm:px-2 sm:py-1 sm:text-[11px] rounded-full transition-all hover:bg-black/5"
              style={{
                fontFamily: "'JetBrains Mono',monospace",
                letterSpacing: '0.02em',
                border: `1px solid ${active ? palette.ink : palette.border}`,
                background: active ? palette.ink : 'transparent',
                color: active ? palette.cream : 'rgba(13,20,15,0.65)',
              }}
            >
              {p.label}
            </button>
          )
        })}
      </div>

      {/* Toggle Button */}
      <button 
        onClick={() => setShowCustom(!showCustom)}
        aria-label="Pilih rentang tanggal"
        aria-expanded={showCustom}
        className="w-10 h-10 shrink-0 flex items-center justify-center sm:w-auto sm:h-auto p-1.5 rounded-full transition-all cursor-pointer relative z-10 hover:bg-black/5"
        style={{ 
          background: showCustom || value.type === 'custom' ? palette.ink : 'transparent',
          border: `1px solid ${showCustom || value.type === 'custom' ? palette.ink : 'rgba(13,20,15,0.1)'}`,
        }}
        title="Pilih rentang tanggal"
      >
        <Calendar 
          size={14} 
          style={{ 
            color: showCustom || value.type === 'custom' ? palette.cream : palette.ink,
            opacity: showCustom || value.type === 'custom' ? 1 : 0.5 
          }} 
        />
      </button>

      {/* Custom Date Popover */}
      <AnimatePresence>
        {showCustom && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 sm:left-auto sm:w-max top-full mt-2 p-4 sm:p-5 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.12)] z-50 flex flex-col gap-4"
            style={{ 
              background: '#ffffff', 
              border: `1px solid ${palette.border}`,
            }}
          >
            <div className="flex items-center gap-4 px-2 pt-1">
              <div className="flex-1 flex flex-col">
                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginBottom: 2 }}>MULAI</span>
                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink, fontWeight: tempStart ? 500 : 400 }}>{tempStart ? formatTanggalWIB(new Date(tempStart)) : 'Pilih tanggal'}</span>
              </div>
              <div className="w-4 border-t border-dashed border-ink opacity-30" />
              <div className="flex-1 flex flex-col text-right">
                <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5, marginBottom: 2 }}>SELESAI</span>
                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink, fontWeight: tempEnd ? 500 : 400 }}>{tempEnd ? formatTanggalWIB(new Date(tempEnd)) : 'Pilih tanggal'}</span>
              </div>
            </div>

            <RangeCalendar 
              start={tempStart} 
              end={tempEnd} 
              onChange={(s, e) => {
                setTempStart(s)
                setTempEnd(e)
              }} 
            />

            <div className="pt-3 flex items-center justify-end gap-2" style={{ borderTop: `1px solid ${palette.border}` }}>
              <button 
                onClick={() => setShowCustom(false)}
                className="h-10 flex-1 sm:h-auto sm:flex-initial px-3 py-1.5 rounded-lg transition-colors hover:bg-black/5 cursor-pointer text-[13px] sm:text-[12px]"
                style={{ fontFamily: "'Inter',sans-serif", fontWeight: 500, color: palette.ink }}
              >
                Batal
              </button>
              <button 
                disabled={!tempStart || !tempEnd}
                onClick={() => {
                  if (tempStart && tempEnd) {
                    onChange({ type: 'custom', start: tempStart, end: tempEnd })
                    setShowCustom(false)
                  }
                }}
                className="h-10 flex-1 sm:h-auto sm:flex-initial px-4 py-1.5 rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed text-[13px] sm:text-[12px]"
                style={{ 
                  background: palette.ink, 
                  color: palette.cream,
                  fontFamily: "'Inter',sans-serif", 
                  fontWeight: 500 
                }}
              >
                Terapkan
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// ─── CLIENT-SIDE AGGREGATION HELPERS ──────────────────────
function buildTrendData(
  raw: { createdAt: string }[],
  keluarRaw: string[],
  filter: DateFilter
) {
  const { from, to } = getDateRange(filter)

  const map = new Map<string, { masuk: number; keluar: number }>()
  const cur = new Date(from.getFullYear(), from.getMonth(), 1)
  const end = new Date(to.getFullYear(), to.getMonth(), 1)
  while (cur <= end) {
    const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '00')}`
    map.set(key, { masuk: 0, keluar: 0 })
    cur.setMonth(cur.getMonth() + 1)
  }

  raw.forEach((h) => {
    const d = new Date(h.createdAt)
    if (d >= from && d <= to) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '00')}`
      const entry = map.get(key)
      if (entry) entry.masuk++
    }
  })

  keluarRaw.forEach((t) => {
    const d = new Date(t)
    if (d >= from && d <= to) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '00')}`
      const entry = map.get(key)
      if (entry) entry.keluar++
    }
  })

  return Array.from(map.entries()).map(([key, val]) => {
    const [yr, mo] = key.split('-')
    const label =
      map.size > 12
        ? `${monthNames[parseInt(mo) - 1]} '${yr.slice(2)}`
        : monthNames[parseInt(mo) - 1]
    return { label, ...val }
  })
}

function buildBeratData(
  raw: { tanggal: string; berat: number }[],
  filter: DateFilter
) {
  const { from, to } = getDateRange(filter)

  const map = new Map<string, { masuk: number; mati: number }>()
  const cur = new Date(from.getFullYear(), from.getMonth(), 1)
  const end = new Date(to.getFullYear(), to.getMonth(), 1)
  while (cur <= end) {
    const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '00')}`
    map.set(key, { masuk: 0, mati: 0 })
    cur.setMonth(cur.getMonth() + 1)
  }

  const beratMap = new Map<string, { total: number; count: number }>()
  raw.forEach((b) => {
    // titik sudah per bulan: pilih berdasarkan kunci bulan, bukan rentang waktu
    const d = new Date(b.tanggal)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '00')}`
    if (map.has(key)) {
      const entry = beratMap.get(key) || { total: 0, count: 0 }
      entry.total += b.berat
      entry.count++
      beratMap.set(key, entry)
    }
  })

  return Array.from(map.keys()).map((key) => {
    const [yr, mo] = key.split('-')
    const label =
      map.size > 12
        ? `${monthNames[parseInt(mo) - 1]} '${yr.slice(2)}`
        : monthNames[parseInt(mo) - 1]
    const entry = beratMap.get(key)
    return {
      label,
      avgBerat: entry ? Math.round((entry.total / entry.count) * 10) / 10 : null,
    }
  })
}

function buildTopDiagnosis(
  raw: { diagnosis: string; tanggal: string }[],
  filter: DateFilter
) {
  const { from, to } = getDateRange(filter)

  const count = new Map<string, number>()
  raw.forEach((m) => {
    const d = new Date(m.tanggal)
    if (d >= from && d <= to) {
      const name = m.diagnosis.trim()
      if (name) count.set(name, (count.get(name) || 0) + 1)
    }
  })

  return Array.from(count.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, c]) => ({ name, count: c }))
}

// ─── UTILITIES ─────────────────────────────────────────────
function Count({ to, suffix = '', desimal = 0 }: { to: number; suffix?: string; desimal?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, {
      duration: 1.2,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (x) => setV(x),
    })
    return () => c.stop()
  }, [inView, to])
  return (
    <span ref={ref}>
      {desimal > 0
        ? v.toLocaleString('id-ID', { minimumFractionDigits: desimal, maximumFractionDigits: desimal })
        : Math.round(v).toLocaleString('id-ID')}
      {suffix}
    </span>
  )
}

function EmptyChart({ message }: { message: string }) {
  return (
    <div className="h-full flex items-center justify-center">
      <span
        style={{
          fontFamily: "'Inter',sans-serif",
          fontSize: 13,
          fontStyle: 'italic',
          opacity: 0.4,
        }}
      >
        {message}
      </span>
    </div>
  )
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="w-2 h-2 rounded-full" style={{ background: color }} />
      <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.6 }}>
        {label}
      </span>
    </div>
  )
}

// ─── INTERFACES ────────────────────────────────────────────
interface ReproItem {
  id: string
  induk: { nama: string | null; tag: string }
  estimasiLahir: string | Date
}

interface NotifItem {
  id: string
  title?: string
  message?: string
  tanggal: string | Date
}

interface KategoriStat {
  kategori: string
  _count: number
}

interface OverviewData {
  mortalityRate: number
  birthSuccessRate: number
  totalLahir: number
  totalGagal: number
  totalHamil: number
  lahir7Hari: number
  avgBerat: number | null
  kategoriData: { name: string; value: number }[]
  distribusiUmur: { name: string; value: number }[]
}

// ─── MAIN COMPONENT ────────────────────────────────────────
export default function DashboardClient({
  stats,
  reproduksiHamil,
  notifikasiMedis,
  jumlahJadwalMedis,
  kategoriStats,
  isSuperAdmin,
  farmCount,
  overviewData,
  trendRaw,
  keluarRaw,
  beratRaw,
  diagnosisRaw,
}: {
  stats: {
    totalHewan: number
    indukan: number
    pejantan: number
    sedangSakit: number
    mati: number
  }
  reproduksiHamil: ReproItem[]
  notifikasiMedis: NotifItem[]
  jumlahJadwalMedis: number
  kategoriStats: KategoriStat[]
  isSuperAdmin: boolean
  farmCount: number
  overviewData: OverviewData
  trendRaw: { createdAt: string }[]
  keluarRaw?: string[]
  beratRaw: { tanggal: string; berat: number }[]
  diagnosisRaw: { diagnosis: string; tanggal: string }[]
}) {
  const perawatan = stats.sedangSakit

  const pieData = kategoriStats.map((k) => ({
    name: KATEGORI_LABEL[k.kategori] ?? k.kategori,
    value: k._count,
  }))

  // ─── Per-card filter state (default 6 bulan) ───────────
  const [trendFilter, setTrendFilter] = useState<DateFilter>({ type: 'preset', months: 6 })
  const [beratFilter, setBeratFilter] = useState<DateFilter>({ type: 'preset', months: 6 })
  const [diagnosisFilter, setDiagnosisFilter] = useState<DateFilter>({ type: 'preset', months: 6 })

  // ─── Computed chart data (client-side filtering) ────────
  const trendData = useMemo(
    () => buildTrendData(trendRaw, keluarRaw ?? [], trendFilter),
    [trendRaw, keluarRaw, trendFilter]
  )

  const beratTrendData = useMemo(
    () => buildBeratData(beratRaw, beratFilter),
    [beratRaw, beratFilter]
  )
  const topDiagnosa = useMemo(
    () => buildTopDiagnosis(diagnosisRaw, diagnosisFilter),
    [diagnosisRaw, diagnosisFilter]
  )

  return (
    <div>
      <KostaPageHeader
        title="Selamat datang kembali."
        description={
          isSuperAdmin
            ? `Data agregat dari ${farmCount} farm aktif.`
            : 'Kondisi farm hari ini.'
        }
      />

      {/* ─── PRIMARY STAT ROW ────────────────────────────── */}
      <div className="grid grid-cols-12 gap-4 mb-4">
        {/* Big card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="col-span-12 xl:col-span-6 rounded-2xl p-5 sm:p-7 relative overflow-hidden"
          style={{ background: palette.ink, color: palette.cream }}
        >
          <div className="flex items-start justify-between">
            <div>
              <KostaSectionLabel>
                <span style={{ color: 'rgba(242,237,224,0.65)' }}>TOTAL POPULASI</span>
              </KostaSectionLabel>
              <div
                className="mt-3"
                style={{
                  fontFamily: "'Fraunces',serif",
                  fontSize: 'clamp(3rem,7vw,5.5rem)',
                  lineHeight: 0.95,
                  letterSpacing: '-0.03em',
                }}
              >
                <Count to={stats.totalHewan} />
              </div>
              <div
                className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1"
                style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}
              >
                <span className="flex items-center gap-1" style={{ color: palette.ochreSoft }}>
                  ekor terdaftar aktif
                </span>
                <span className="opacity-50">·</span>
                <span className="opacity-70">{overviewData.mortalityRate}% angka kematian</span>
              </div>
            </div>
          </div>
          {/* Decorative goat */}
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute right-6 bottom-4 opacity-15"
          >
            <svg width="120" height="120" viewBox="0 0 64 64" fill="none">
              <path
                d="M14 30c0-3 2-5 5-5h2l-2-6c-.5-1.5 1-3 2.4-2.2L26 19l4-2 4 2 4.6-2.2C40 16 41.5 17.5 41 19l-2 6h2c3 0 5 2 5 5v6c0 6-4 11-10 13l-1 5h-4l-1-3h-4l-1 3h-4l-1-5c-6-2-10-7-10-13v-6z"
                stroke={palette.cream}
                strokeWidth="1.4"
              />
            </svg>
          </motion.div>
        </motion.div>

        {/* Small stat cards */}
        {[
          { l: 'Indukan Aktif', v: stats.indukan, t: 'betina dewasa', tone: palette.moss },
          { l: 'Pejantan', v: stats.pejantan, t: 'siap kawin', tone: palette.ink },
          { l: 'Dalam Perawatan', v: perawatan, t: perawatan > 0 ? 'perlu kontrol lanjutan' : 'tidak ada jadwal kontrol', tone: perawatan > 0 ? palette.ochreText : palette.ink, warn: perawatan > 0, lebar: true },
        ].map((s, i) => (
          <motion.div
            key={s.l}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.07 }}
            className={`${s.lebar ? 'col-span-12' : 'col-span-6'} sm:col-span-4 xl:col-span-2 rounded-2xl p-4 sm:p-5`}
            style={{ background: '#fff', border: `1px solid ${palette.border}` }}
          >
            <div className="flex items-center justify-between gap-2">
              <KostaSectionLabel>{s.l}</KostaSectionLabel>
              {s.warn && <AlertCircle size={14} className="shrink-0" style={{ color: palette.ochre }} />}
            </div>
            <div
              className="mt-3"
              style={{
                fontFamily: "'Fraunces',serif",
                fontSize: 'clamp(32px, 9vw, 40px)',
                lineHeight: 1,
                letterSpacing: '-0.025em',
                color: s.tone,
              }}
            >
              <Count to={s.v} />
            </div>
            <div
              className="mt-2"
              style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}
            >
              {s.t}
            </div>
          </motion.div>
        ))}
      </div>

      {/* ─── SECONDARY STAT STRIP ────────────────────────── */}
      <KostaCard className="p-4 sm:p-5 mb-4 grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-5 sm:gap-6">
        {[
          {
            l: 'Hewan mati',
            v: stats.mati,
            hint: `${overviewData.mortalityRate}% dari hewan tercatat`,
            icon: <TrendingDown size={14} style={{ color: palette.ink }} />,
          },
          {
            l: 'Estimasi lahir 7 hari',
            v: overviewData.lahir7Hari,
            hint: '150 hari dari tanggal kawin',
            icon: <Calendar size={14} style={{ color: palette.ink }} />,
          },
          {
            l: 'Jadwal Medis',
            v: jumlahJadwalMedis,
            hint: 'hari ini & mendatang',
            icon: <Syringe size={14} style={{ color: palette.ink }} />,
          },
          {
            l: 'Rata-rata Berat',
            v: overviewData.avgBerat,
            desimal: 1,
            hint: 'kg, populasi aktif',
            icon: <Scale size={14} style={{ color: palette.ink }} />,
          },
        ].map((s) => (
          <div key={s.l} className="flex flex-col">
            <div className="flex items-center gap-2">
              {s.icon}
              <KostaSectionLabel>{s.l}</KostaSectionLabel>
            </div>
            <div
              className="mt-1"
              style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(24px, 7vw, 28px)', letterSpacing: '-0.02em' }}
            >
              {s.v == null ? '—' : <Count to={s.v} desimal={s.desimal} />}
            </div>
            <div
              style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}
            >
              {s.hint}
            </div>
          </div>
        ))}
      </KostaCard>

      {/* ─── TREN POPULASI + DISTRIBUSI KATEGORI ─────────── */}
      <div className="grid grid-cols-12 gap-4 mb-4">
        {/* Tren Populasi — filter di dalam kartu */}
        <KostaCard className="col-span-12 lg:col-span-8 p-4 sm:p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <KostaSectionLabel>TREN POPULASI</KostaSectionLabel>
            </div>
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <ChartFilter value={trendFilter} onChange={setTrendFilter} />
              <div className="flex flex-wrap gap-3 sm:ml-1">
                <LegendDot color={chartGreen} label="Masuk" />
                <LegendDot color={chartRed} label="Keluar" />
              </div>
            </div>
          </div>
          <div className="h-56 lg:h-auto lg:flex-1 lg:min-h-56">
            {trendData.some((t) => t.masuk > 0 || t.keluar > 0) ? (
              <ResponsiveContainer>
                <AreaChart data={trendData}>
                  <defs>
                    <linearGradient id="gradMasuk" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartGreen} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={chartGreen} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    style={{
                      fontFamily: "'JetBrains Mono',monospace",
                      fontSize: 11,
                      fill: palette.ink,
                      opacity: 0.6,
                    }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    style={{
                      fontFamily: "'JetBrains Mono',monospace",
                      fontSize: 11,
                      fill: palette.ink,
                      opacity: 0.4,
                    }}
                    width={30}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(13,20,15,0.05)', stroke: 'rgba(13,20,15,0.15)' }}
                    itemStyle={{ color: '#ffffff' }}
                    labelStyle={{ color: '#ffffff' }}
                    contentStyle={{
                      backgroundColor: '#0D140F',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 8,
                      fontFamily: "'Inter',sans-serif",
                      fontSize: 12,
                      opacity: 1,
                    }}
                  />
                  <Area
                    type="linear"
                    dataKey="masuk"
                    stroke={chartGreen}
                    fill="url(#gradMasuk)"
                    strokeWidth={2}
                    name="Masuk"
                  />
                  <Area
                    type="linear"
                    dataKey="keluar"
                    stroke={chartRed}
                    fill="transparent"
                    strokeWidth={1.5}
                    strokeDasharray="4 3"
                    name="Keluar"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Belum ada data tren dalam rentang ini" />
            )}
          </div>
        </KostaCard>

        {/* Distribusi Kategori (tidak time-filtered) */}
        <KostaCard className="col-span-12 lg:col-span-4 p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-2">
            <KostaSectionLabel>DISTRIBUSI KATEGORI</KostaSectionLabel>
            <span
              className="shrink-0"
              style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.5 }}
            >
              {stats.totalHewan} EKOR
            </span>
          </div>
          <div className="flex flex-col items-center mt-2">
            <div className="w-40 h-40 relative">
              {/* Background text (under the chart) */}
              <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none z-0">
                <div
                  style={{
                    fontFamily: "'Fraunces',serif",
                    fontSize: 30,
                    lineHeight: 1,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {stats.totalHewan}
                </div>
                <div
                  style={{
                    fontFamily: "'JetBrains Mono',monospace",
                    fontSize: 11,
                    letterSpacing: '0.08em',
                    opacity: 0.6,
                  }}
                >
                  AKTIF
                </div>
              </div>

              {/* Chart and Tooltip (over the text) */}
              <div className="absolute inset-0 z-10">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={2}
                      stroke="none"
                      startAngle={90}
                      endAngle={-270}
                    >
                      {pieData.map((_, i) => (
                        <Cell key={i} fill={pieColors[i % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      cursor={{ fill: 'rgba(13,20,15,0.05)', stroke: 'rgba(13,20,15,0.15)' }}
                      itemStyle={{ color: '#ffffff' }}
                      labelStyle={{ color: '#ffffff' }}
                      contentStyle={{
                        backgroundColor: '#0D140F',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: 8,
                        fontFamily: "'Inter',sans-serif",
                        fontSize: 12,
                        opacity: 1,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="w-full grid gap-1.5 mt-3">
              {pieData.map((p, i) => (
                <div key={p.name} className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{ background: pieColors[i % pieColors.length] }}
                  />
                  <span className="flex-1" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>
                    {p.name}
                  </span>
                  <span
                    style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, opacity: 0.65 }}
                  >
                    {p.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </KostaCard>
      </div>

      {/* ─── REPRODUKSI + TOP DIAGNOSA + DISTRIBUSI UMUR ──── */}
      <div className="grid grid-cols-12 gap-4 mb-4">
        {/* Reproduksi Overview (tidak time-filtered) */}
        <KostaCard
          className="col-span-12 md:col-span-6 xl:col-span-4 p-4 sm:p-6 flex flex-col"
          style={{ background: palette.ink, color: palette.cream, border: 'none' }}
        >
          <KostaSectionLabel>
            <span style={{ color: 'rgba(242,237,224,0.65)' }}>RINGKASAN REPRODUKSI</span>
          </KostaSectionLabel>
          <div className="flex flex-1 items-center gap-4 sm:gap-6 mt-4">
            <div className="relative w-28 h-28 flex-shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(242,237,224,0.12)" strokeWidth="8" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke={overviewData.birthSuccessRate >= 70 ? chartGreen : chartAmber}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={`${(overviewData.birthSuccessRate / 100) * 264} 264`}
                  transform="rotate(-90 50 50)"
                  style={{ transition: 'stroke-dasharray 0.8s ease-out' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  style={{
                    fontFamily: "'Fraunces',serif",
                    fontSize: 24,
                    letterSpacing: '-0.02em',
                  }}
                >
                  {overviewData.totalLahir + overviewData.totalGagal > 0 ? `${overviewData.birthSuccessRate}%` : '—'}
                </span>
                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 11, opacity: 0.6 }}>
                  berhasil
                </span>
              </div>
            </div>
            <div className="grid gap-3">
              {[
                { label: 'Hamil aktif', value: overviewData.totalHamil, color: chartAmber },
                { label: 'Berhasil lahir', value: overviewData.totalLahir, color: chartGreen },
                { label: 'Gagal', value: overviewData.totalGagal, color: chartRed },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full" style={{ background: s.color }} />
                  <span
                    style={{
                      fontFamily: "'Fraunces',serif",
                      fontSize: 18,
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {s.value}
                  </span>
                  <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.6 }}>
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </KostaCard>

        {/* Top Diagnosa — filter di dalam kartu */}
        <KostaCard className="col-span-12 md:col-span-6 xl:col-span-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <KostaSectionLabel>DIAGNOSA TERBANYAK</KostaSectionLabel>
            <ChartFilter value={diagnosisFilter} onChange={setDiagnosisFilter} />
          </div>
          {topDiagnosa.length > 0 ? (
            <div className="grid gap-2">
              {topDiagnosa.map((d, i) => {
                const maxCount = topDiagnosa[0].count
                const pct = maxCount > 0 ? (d.count / maxCount) * 100 : 0
                return (
                  <div key={d.name}>
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className="min-w-0 wrap-anywhere"
                        style={{
                          fontFamily: "'Inter',sans-serif",
                          fontSize: 12.5,
                          color: palette.ink,
                        }}
                      >
                        {d.name}
                      </span>
                      <span
                        className="shrink-0 ml-3"
                        style={{
                          fontFamily: "'JetBrains Mono',monospace",
                          fontSize: 12,
                          opacity: 0.6,
                        }}
                      >
                        {d.count}
                      </span>
                    </div>
                    <div
                      className="h-1.5 rounded-full"
                      style={{ background: 'rgba(13,20,15,0.06)' }}
                    >
                      <motion.div
                        className="h-full rounded-full"
                        style={{ background: i === 0 ? palette.ochre : palette.mossSoft }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.5, delay: i * 0.08 }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <EmptyChart message="Tidak ada diagnosa dalam rentang ini" />
          )}
        </KostaCard>

        {/* Distribusi Umur (tidak time-filtered) */}
        <KostaCard className="col-span-12 xl:col-span-4 p-4 sm:p-6">
          <KostaSectionLabel>DISTRIBUSI UMUR POPULASI</KostaSectionLabel>
          {overviewData.distribusiUmur.length > 0 ? (
            <div className="h-52 mt-3">
              <ResponsiveContainer>
                <BarChart
                  data={overviewData.distribusiUmur}
                  layout="vertical"
                  margin={{ left: 10 }}
                >
                  <YAxis
                    dataKey="name"
                    type="category"
                    axisLine={false}
                    tickLine={false}
                    width={84}
                    style={{
                      fontFamily: "'JetBrains Mono',monospace",
                      fontSize: 11,
                      fill: palette.ink,
                      opacity: 0.6,
                    }}
                  />
                  <XAxis type="number" hide />
                  <Tooltip
                    cursor={{ fill: 'rgba(13,20,15,0.05)', stroke: 'rgba(13,20,15,0.15)' }}
                    itemStyle={{ color: '#ffffff' }}
                    labelStyle={{ color: '#ffffff' }}
                    contentStyle={{
                      backgroundColor: '#0D140F',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 8,
                      fontFamily: "'Inter',sans-serif",
                      fontSize: 12,
                      opacity: 1,
                    }}
                    formatter={(v: unknown) => [`${v as number} ekor`, 'Jumlah']}
                  />
                  <Bar
                    dataKey="value"
                    fill={palette.moss}
                    radius={[0, 6, 6, 0]}
                    name="Jumlah"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyChart message="Belum ada data umur" />
          )}
        </KostaCard>
      </div>

      {/* ─── TREN BERAT BADAN — filter di dalam kartu ─────── */}
      {beratRaw.length > 0 && (
        <KostaCard className="p-4 sm:p-6 mb-4">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <KostaSectionLabel>TREN RATA-RATA BERAT BADAN</KostaSectionLabel>
              <Badge variant="ochre">SAAT INI {formatKg(overviewData.avgBerat)}</Badge>
            </div>
            <ChartFilter value={beratFilter} onChange={setBeratFilter} />
          </div>
          <div className="h-48">
            {beratTrendData.some((b) => b.avgBerat !== null) ? (
              <ResponsiveContainer>
                <LineChart data={beratTrendData}>
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    interval="preserveStartEnd"
                    style={{
                      fontFamily: "'JetBrains Mono',monospace",
                      fontSize: 11,
                      fill: palette.ink,
                      opacity: 0.6,
                    }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    style={{
                      fontFamily: "'JetBrains Mono',monospace",
                      fontSize: 11,
                      fill: palette.ink,
                      opacity: 0.4,
                    }}
                    width={54}
                    unit=" kg"
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(13,20,15,0.05)', stroke: 'rgba(13,20,15,0.15)' }}
                    itemStyle={{ color: '#ffffff' }}
                    labelStyle={{ color: '#ffffff' }}
                    contentStyle={{
                      backgroundColor: '#0D140F',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: 8,
                      fontFamily: "'Inter',sans-serif",
                      fontSize: 12,
                      opacity: 1,
                    }}
                    formatter={(v) => [formatKg(v as number), 'Rata-rata Berat']}
                  />
                  <Line
                    type="linear"
                    connectNulls
                    dataKey="avgBerat"
                    stroke={palette.ochre}
                    strokeWidth={2.5}
                    dot={{ fill: palette.ochre, r: 4, strokeWidth: 0 }}
                    name="Rata-rata Berat"
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart message="Belum ada data berat dalam rentang ini" />
            )}
          </div>
        </KostaCard>
      )}

      {/* ─── BOTTOM LISTS ────────────────────────────────── */}
      <div className="grid grid-cols-12 gap-4">
        {/* Estimasi kelahiran */}
        <KostaCard className="col-span-12 lg:col-span-7 p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <KostaSectionLabel>ESTIMASI KELAHIRAN</KostaSectionLabel>
              <div
                className="mt-1"
                style={{ fontFamily: "'Fraunces',serif", fontSize: 22, letterSpacing: '-0.02em' }}
              >
                Kelahiran terdekat
              </div>
            </div>
            <Badge variant="amber">{overviewData.totalHamil} HAMIL</Badge>
          </div>
          <div className="divide-y" style={{ borderColor: palette.border }}>
            {reproduksiHamil.length === 0 && (
              <div
                className="py-6 text-center opacity-60"
                style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}
              >
                Belum ada kehamilan tercatat.
              </div>
            )}
            {reproduksiHamil.slice(0, 5).map((r, i) => {
              const days = Math.round(
                (new Date(hariIniWIB(new Date(r.estimasiLahir))).getTime() - new Date(hariIniWIB()).getTime()) / 86400000
              )
              return (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="py-3 flex items-center gap-4"
                  style={{ borderColor: palette.border }}
                >
                  <div
                    className="w-9 h-9 shrink-0 rounded-full flex items-center justify-center"
                    style={{
                      background: 'rgba(63,91,58,0.12)',
                      color: palette.moss,
                      fontFamily: "'Fraunces',serif",
                      fontSize: 14,
                    }}
                  >
                    {(r.induk.nama || r.induk.tag || '?').slice(0, 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="wrap-anywhere" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
                      {r.induk.nama || 'Tanpa Nama'}
                    </div>
                    <div
                      className="opacity-60 break-all"
                      style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}
                    >
                      {r.induk.tag}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div
                      style={{
                        fontFamily: "'Fraunces',serif",
                        fontSize: 18,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {days === 0 ? 'Hari ini' : Math.abs(days)}
                    </div>
                    <div
                      style={{
                        fontFamily: "'JetBrains Mono',monospace",
                        fontSize: 11,
                        opacity: 0.55,
                      }}
                    >
                      {days > 0 ? 'HARI LAGI' : days < 0 ? 'HARI LEWAT' : 'PERKIRAAN LAHIR'}
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </KostaCard>

        {/* Vaksin notifikasi */}
        <KostaCard className="col-span-12 lg:col-span-5 p-4 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <KostaSectionLabel>NOTIFIKASI MEDIS</KostaSectionLabel>
              <div
                className="mt-1"
                style={{ fontFamily: "'Fraunces',serif", fontSize: 22, letterSpacing: '-0.02em' }}
              >
                Jadwal kontrol
              </div>
            </div>
            <Badge variant="ochre">{jumlahJadwalMedis} JADWAL</Badge>
          </div>
          <div className="space-y-2.5">
            {notifikasiMedis.length === 0 && (
              <div
                className="py-8 text-center opacity-60"
                style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}
              >
                Tidak ada jadwal kontrol.
              </div>
            )}
            {notifikasiMedis.slice(0, 5).map((n: NotifItem, i: number) => (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex gap-3 p-3 rounded-lg"
                style={{
                  background: 'rgba(199,135,62,0.08)',
                  border: '1px solid rgba(199,135,62,0.18)',
                }}
              >
                <Syringe size={14} className="shrink-0" style={{ color: palette.ochre, marginTop: 3 }} />
                <div className="flex-1 min-w-0">
                  <div className="wrap-anywhere" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
                    {n.title ?? n.message ?? 'Jadwal kontrol'}
                  </div>
                  <div
                    className="opacity-60 mt-0.5"
                    style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11 }}
                  >
                    {formatTanggalWIB(new Date(n.tanggal))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </KostaCard>
      </div>
    </div>
  )
}
