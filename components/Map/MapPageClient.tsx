'use client'

import dynamic from 'next/dynamic'
import { useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Search, SlidersHorizontal, Layers,
  Activity, CheckCircle2, AlertCircle, PanelLeftClose, PanelLeftOpen,
  Flame, CircleDot, PenLine, X,
} from 'lucide-react'
import PaginationControl from '@/components/Admin/PaginationControl'
import { usePagination } from '@/hooks/usePagination'
import { useRouter, useSearchParams } from 'next/navigation'
import { SearchBar } from '@/components/Layout/SearchBar'
import { FilterSheet } from '@/components/Layout/FilterSheet'

import { palette } from '@/components/KostaUI'
import { formatAngka } from '@/lib/format'

const FarmMap = dynamic(() => import('@/components/Map/FarmMap'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center w-full h-full" style={{ background: 'rgba(13,20,15,0.04)' }}>
      <div className="text-center">
        <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin mx-auto mb-4"
          style={{ borderColor: `${palette.moss} transparent ${palette.moss} ${palette.moss}` }} />
        <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.muted }}>Memuat peta…</p>
      </div>
    </div>
  ),
})

export interface Farm {
  id: string
  nama: string
  alamat: string | null
  lat: number | null
  lng: number | null
  geojson: string | null
  deskripsi: string | null
  status: string
  _count: { hewan: number }
  hewanAktif: number
  hewanMati: number
  hewanIndukan: number
  hewanPejantan: number
}

export type MapLayer = 'street' | 'satellite' | 'terrain'

function StatPill({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-5 py-3 rounded-xl"
      style={{ background: '#fff', border: `1px solid ${palette.border}` }}>
      <span style={{ fontFamily: "'Fraunces',serif", fontSize: 22, fontWeight: 400, color: color || palette.ink }}>{value}</span>
      <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.muted, marginTop: 2 }}>{label}</span>
    </div>
  )
}

function FarmCard({ farm, selected, onSelect }: { farm: Farm; selected: boolean; onSelect: () => void }) {
  const isActive = farm.status === 'AKTIF'
  return (
    <motion.button
      layout
      onClick={onSelect}
      whileTap={{ scale: 0.98 }}
      className="cursor-pointer w-full text-left rounded-xl p-4 transition-all"
      style={{
        background: selected ? palette.forest : '#fff',
        border: `1px solid ${selected ? palette.forest : palette.border}`,
        color: selected ? palette.cream : palette.ink,
      }}
    >
      <div className="flex items-start gap-3">
        <div className="w-2 h-2 rounded-full mt-1.5 shrink-0"
          style={{ background: isActive ? '#4ade80' : 'rgba(13,20,15,0.25)' }} />
        <div className="flex-1 min-w-0">
          <div style={{ fontFamily: "'Inter',sans-serif", fontWeight: 600, fontSize: 13 }} className="truncate">
            {farm.nama}
          </div>
          {farm.alamat && (
            <div className="text-xs mt-0.5 truncate"
              style={{ color: selected ? 'rgba(242,237,224,0.6)' : palette.muted, fontFamily: "'Inter',sans-serif" }}>
              {farm.alamat}
            </div>
          )}
          <div className="flex items-center gap-3 mt-2">
            <span className="flex items-center gap-1"
              style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: selected ? 'rgba(242,237,224,0.7)' : palette.muted }}>
              <Activity size={10} />
              {farm._count.hewan} hewan
            </span>
            {farm.lat ? (
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: selected ? 'rgba(242,237,224,0.7)' : palette.muted }}>
                <MapPin size={9} className="inline mr-0.5" />GPS
              </span>
            ) : (
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: selected ? '#E2B883' : '#85561C' }}>Tanpa GPS</span>
            )}
            {farm.geojson && (
              <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: selected ? 'rgba(242,237,224,0.7)' : palette.moss }}>
                ◆ Area
              </span>
            )}
          </div>
        </div>
      </div>


      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            style={{ overflow: 'hidden' }}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="mt-3 pt-3 grid grid-cols-2 gap-2"
              style={{ borderTop: '1px solid rgba(242,237,224,0.15)' }}
            >
              {[
                { label: 'AKTIF', val: farm.hewanAktif },
                { label: 'INDUKAN', val: farm.hewanIndukan },
                { label: 'PEJANTAN', val: farm.hewanPejantan },
                { label: 'MATI', val: farm.hewanMati },
              ].map(s => (
                <div key={s.label} className="text-center rounded-lg py-1.5" style={{ background: 'rgba(242,237,224,0.08)' }}>
                  <div style={{ fontFamily: "'Fraunces',serif", fontSize: 16 }}>{s.val}</div>
                  <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.7 }}>{s.label}</div>
                </div>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

// ─── Radius Panel ──────────────────────────────────────────────────────────────
function RadiusPanel({
  radiusKm,
  onRadiusChange,
  farmsInRadius,
  onSelectFarm,
}: {
  radiusKm: number
  onRadiusChange: (km: number) => void
  farmsInRadius: Farm[]
  onSelectFarm: (farm: Farm) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 8 }}
      className="mx-3 mb-3 mt-3 lg:mt-0 max-lg:order-first rounded-xl overflow-hidden"
      style={{ border: `1px solid rgba(199,135,62,0.3)`, background: 'rgba(199,135,62,0.06)' }}
    >
      <div className="px-4 pt-3 pb-2">
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.ochreText, marginBottom: 8 }}>
          ANALISIS RADIUS
        </div>
        <div className="flex items-center justify-between mb-2">
          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.ink }}>
            Radius: <strong>{radiusKm} km</strong>
          </span>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.ochreText }}>
            {farmsInRadius.length} farm
          </span>
        </div>
        <input
          type="range"
          aria-label="Radius dalam kilometer"
          min={5}
          max={200}
          step={5}
          value={radiusKm}
          onChange={e => onRadiusChange(Number(e.target.value))}
          className="w-full h-10 lg:h-auto"
          style={{ accentColor: palette.ochre }}
        />
        <div className="flex justify-between mt-1">
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.muted }}>5 km</span>
          <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.muted }}>200 km</span>
        </div>
      </div>

      {farmsInRadius.length > 0 && (
        <div className="px-3 pb-3 space-y-1.5 max-h-36 overflow-y-auto">
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.muted, padding: '4px 4px 2px' }}>
            FARM DALAM RADIUS
          </div>
          {farmsInRadius.map(f => (
            <button
              key={f.id}
              onClick={() => onSelectFarm(f)}
              className="cursor-pointer w-full text-left px-3 py-2 rounded-lg transition-all hover:bg-white"
              style={{ background: 'rgba(255,255,255,0.6)', border: `1px solid ${palette.border}` }}
            >
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 600, color: palette.ink }}>{f.nama}</div>
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.muted }}>{f._count.hewan} hewan</div>
            </button>
          ))}
        </div>
      )}

      {farmsInRadius.length === 0 && (
        <div className="px-4 pb-3 text-center">
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.muted }}>Tidak ada farm dalam radius ini</p>
        </div>
      )}
    </motion.div>
  )
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function MapPageClient({ farms: initialFarms, role }: { farms: Farm[]; role: string }) {
  const searchParams = useSearchParams()
  const q = searchParams.get('q')?.toLowerCase() || ''
  const filterStatus = searchParams.get('status') || 'ALL'

  const [farms, setFarms] = useState<Farm[]>(initialFarms)
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null)
  const [layer, setLayer] = useState<MapLayer>('street')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // GIS feature toggles
  const [showHeatmap, setShowHeatmap] = useState(false)
  const [showRadius, setShowRadius] = useState(false)
  const [drawMode, setDrawMode] = useState(false)
  const [radiusKm, setRadiusKm] = useState(50)
  // Pusat awal = farm pertama yang punya GPS; Bandung hanya bila belum ada satu pun
  const [radiusCenter, setRadiusCenter] = useState(() => {
    const f = initialFarms.find((x) => x.lat && x.lng)
    return { lat: f?.lat ?? -6.9175, lng: f?.lng ?? 107.6191 }
  })
  const [farmsInRadius, setFarmsInRadius] = useState<Farm[]>([])

  const filteredFarms = useMemo(() => {
    return farms.filter(f => {
      const matchSearch = f.nama.toLowerCase().includes(q) ||
        (f.alamat?.toLowerCase().includes(q) ?? false)
      const matchStatus = filterStatus === 'ALL' || f.status === filterStatus
      return matchSearch && matchStatus
    })
  }, [farms, q, filterStatus])

  const PER_PAGE = 20
  const { paged: currentFarms, page, totalPages, onPrev, onNext } = usePagination(filteredFarms, PER_PAGE)

  const totalHewan = farms.reduce((a, f) => a + f._count.hewan, 0)
  const farmAktif = farms.filter(f => f.status === 'AKTIF').length
  const farmGPS = farms.filter(f => f.lat && f.lng).length
  const farmNoGPS = farms.filter(f => !f.lat || !f.lng).length

  // Update farm geojson locally after draw save (avoid full page reload)
  const handleDrawSaved = useCallback((farmId: string, geojson: string | null) => {
    setFarms(prev => prev.map(f => f.id === farmId ? { ...f, geojson } : f))
    setSelectedFarm(prev => prev?.id === farmId ? { ...prev, geojson } : prev)
  }, [])

  const handleFarmsInRadius = useCallback((inRadius: Farm[]) => {
    setFarmsInRadius(inRadius)
  }, [])

  // Toggle heatmap: disable other modes when activating
  function toggleHeatmap() {
    setShowHeatmap(p => !p)
  }

  function toggleRadius() {
    if (!showRadius) {
      // Center on selected farm or default
      if (selectedFarm?.lat && selectedFarm?.lng) {
        setRadiusCenter({ lat: selectedFarm.lat, lng: selectedFarm.lng })
      }
    }
    setShowRadius(p => !p)
  }

  // Di bawah lg peta ditumpuk di atas daftar farm — gulir ke peta agar hasil aksi terlihat
  function revealMap() {
    if (!window.matchMedia('(min-width: 1024px)').matches) {
      document.getElementById('farm-map')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  function startDraw() {
    if (!selectedFarm) return
    setDrawMode(true)
    setSidebarOpen(false)
    revealMap()
  }

  function stopDraw() {
    setDrawMode(false)
    setSidebarOpen(true)
  }

  const toolbarButtons = [
    {
      key: 'heatmap',
      icon: <Flame size={13} />,
      label: 'Peta Panas',
      active: showHeatmap,
      onClick: toggleHeatmap,
      color: '#C7873E',
    },
    {
      key: 'radius',
      icon: <CircleDot size={13} />,
      label: 'Radius',
      active: showRadius,
      onClick: toggleRadius,
      color: '#3F5B3A',
    },
    ...(role === 'OWNER' ? [{
      key: 'draw',
      icon: <PenLine size={13} />,
      label: selectedFarm ? 'Gambar Kandang' : 'Pilih Farm',
      active: drawMode,
      onClick: drawMode ? stopDraw : selectedFarm ? startDraw : undefined,
      disabled: !selectedFarm && !drawMode,
      color: '#1B2A1F',
    }] : []),
  ]

  return (
    <div className="flex flex-col lg:min-h-[calc(100vh-153px)]">
      {/* Page header */}
      <div className="mb-5">
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.muted, marginBottom: 6 }}>
          PETA FARM
        </div>
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 400, letterSpacing: '-0.025em', color: palette.ink }}>
              Pemantauan Lokasi Farm
            </h1>
            <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, color: palette.muted, marginTop: 4 }}>
              Visualisasi geografis lokasi, status, dan distribusi ternak per farm.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {/* GIS Tool buttons */}
            {toolbarButtons.map(btn => (
              <button
                key={btn.key}
                onClick={btn.onClick}
                disabled={btn.disabled}
                className="cursor-pointer flex flex-auto sm:flex-none items-center justify-center gap-1.5 px-3 py-2 min-h-10 lg:min-h-0 rounded-xl transition-all"
                style={{
                  fontFamily: "'Inter',sans-serif",
                  fontSize: 12,
                  background: btn.active ? btn.color : '#fff',
                  color: btn.active ? (btn.key === 'heatmap' ? palette.ink : '#F2EDE0') : btn.disabled ? palette.muted : palette.ink,
                  border: `1px solid ${btn.active ? btn.color : palette.border}`,
                  opacity: btn.disabled ? 0.5 : 1,
                  cursor: btn.disabled ? 'not-allowed' : 'pointer',
                }}
                title={btn.disabled ? 'Pilih farm di sidebar terlebih dahulu' : undefined}
              >
                {btn.icon}
                {btn.label}
                {btn.active && <X size={11} style={{ opacity: 0.7 }} />}
              </button>
            ))}

            {/* Layer toggle */}
            <div className="flex w-full sm:w-auto items-center gap-1 p-1 rounded-xl" style={{ background: '#fff', border: `1px solid ${palette.border}` }}>
              {(['street', 'satellite', 'terrain'] as const).map(l => (
                <button
                  key={l}
                  onClick={() => setLayer(l)}
                  className="cursor-pointer flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-3 py-1.5 min-h-10 lg:min-h-0 rounded-lg transition-all"
                  style={{
                    fontFamily: "'Inter',sans-serif",
                    fontSize: 12,
                    background: layer === l ? palette.forest : 'transparent',
                    color: layer === l ? palette.cream : palette.muted,
                  }}
                >
                  <Layers size={12} />
                  {l === 'street' ? 'Jalan' : l === 'satellite' ? 'Satelit' : 'Medan'}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stats bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <StatPill label="TOTAL FARM" value={farms.length} />
        <StatPill label="FARM AKTIF" value={farmAktif} color={palette.moss} />
        <StatPill label="TOTAL TERNAK" value={formatAngka(totalHewan)} color={palette.ochreText} />
        <StatPill label="TERPETAKAN" value={`${farmGPS}/${farms.length}`} color={farmNoGPS > 0 ? '#B5443B' : palette.moss} />
      </div>

      {/* Main: sidebar + map */}
      <div className="flex flex-col-reverse lg:flex-row gap-4 flex-1 lg:min-h-[560px]">
        {/* Sidebar */}
        <AnimatePresence initial={false}>
          {sidebarOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 35 }}
              className="shrink-0 flex flex-col rounded-2xl overflow-hidden max-lg:w-full!"
              style={{ background: '#fff', border: `1px solid ${palette.border}` }}
            >
              {/* Search + filter */}
              <div className="p-4 flex flex-row items-center justify-between gap-3 sm:gap-4" style={{ borderBottom: `1px solid ${palette.border}` }}>
                <SearchBar placeholder="Cari nama farm…" />
                <FilterSheet 
                  filters={[
                    {
                      paramName: 'status',
                      title: 'Status Farm',
                      options: [
                        { value: 'ALL', label: 'Semua Status' },
                        { value: 'AKTIF', label: 'Aktif' },
                        { value: 'NONAKTIF', label: 'Nonaktif' }
                      ]
                    }
                  ]} 
                />
              </div>

              {/* Farm list */}
              <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
                {filteredFarms.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <SlidersHorizontal size={24} style={{ color: palette.muted, marginBottom: 8 }} />
                    <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.muted }}>Tidak ada farm ditemukan</p>
                  </div>
                ) : (
                  <>
                    {currentFarms.map(farm => (
                      <FarmCard
                        key={farm.id}
                        farm={farm}
                        selected={selectedFarm?.id === farm.id}
                        onSelect={() => {
                          const deselect = selectedFarm?.id === farm.id
                          setSelectedFarm(deselect ? null : farm)
                          if (!deselect && farm.lat && farm.lng) revealMap()
                        }}
                      />
                    ))}
                    {filteredFarms.length > 0 && (
                      <div className="mt-2 mb-1 px-1">
                        <PaginationControl
                          page={page}
                          totalPages={totalPages}
                          onPrev={onPrev}
                          onNext={onNext}
                          totalItems={filteredFarms.length}
                          perPage={PER_PAGE}
                        />
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Radius panel — shown when radius mode active */}
              <AnimatePresence>
                {showRadius && (
                  <RadiusPanel
                    radiusKm={radiusKm}
                    onRadiusChange={setRadiusKm}
                    farmsInRadius={farmsInRadius}
                    onSelectFarm={farm => {
                      setSelectedFarm(farm)
                    }}
                  />
                )}
              </AnimatePresence>

              {/* No-GPS warning */}
              {farmNoGPS > 0 && (
                <div className="mx-3 mb-3 flex items-start gap-2 p-3 rounded-xl"
                  style={{ background: 'rgba(199,135,62,0.10)', border: '1px solid rgba(199,135,62,0.25)' }}>
                  <AlertCircle size={13} style={{ color: palette.ochre, marginTop: 1, flexShrink: 0 }} />
                  <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.ochreText, lineHeight: 1.5 }}>
                    {farmNoGPS} farm belum memiliki koordinat GPS.
                  </p>
                </div>
              )}
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Map container */}
        {/* isolate: z-index pane Leaflet (400–1000) tidak menembus header sticky & drawer menu */}
        <div
          id="farm-map"
          className={`relative isolate rounded-2xl overflow-hidden scroll-mt-20 min-h-[320px] lg:h-auto lg:flex-1 ${drawMode ? 'h-[75dvh]' : 'h-[55dvh]'}`}
          style={{ border: `1px solid ${palette.border}` }}
        >
          {/* Sidebar toggle */}
          <button
            onClick={() => setSidebarOpen(p => !p)}
            className="cursor-pointer absolute top-3 left-3 z-[1000] flex items-center gap-1.5 px-3 py-2 min-h-10 lg:min-h-0 rounded-xl shadow-sm transition-all hover:shadow-md"
            style={{
              background: '#fff',
              border: `1px solid ${palette.border}`,
              fontFamily: "'JetBrains Mono',monospace",
              fontSize: 11,
              letterSpacing: '0.1em',
              color: palette.ink,
            }}
          >
            {sidebarOpen ? <PanelLeftClose size={12} /> : <PanelLeftOpen size={12} />}
            {sidebarOpen ? 'TUTUP' : 'PANEL'}
          </button>

          {/* Active mode badge */}
          {(showHeatmap || showRadius || drawMode) && (
            <div className="absolute top-3 right-3 z-[1000] flex flex-wrap items-center justify-end gap-1.5 max-w-[calc(100%-7rem)] whitespace-nowrap pointer-events-none">
              {showHeatmap && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                  style={{ background: palette.ochre, color: palette.ink, fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em' }}>
                  <Flame size={10} /> PETA PANAS
                </div>
              )}
              {showRadius && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                  style={{ background: palette.moss, color: '#fff', fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em' }}>
                  <CircleDot size={10} /> RADIUS {radiusKm} KM
                </div>
              )}
              {drawMode && (
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl"
                  style={{ background: palette.forest, color: palette.cream, fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em' }}>
                  <PenLine size={10} /> MODE GAMBAR
                </div>
              )}
            </div>
          )}

          <FarmMap
            farms={filteredFarms}
            selectedFarm={selectedFarm}
            onSelectFarm={setSelectedFarm}
            layer={layer}
            role={role}
            isAdmin={role === 'SUPER_ADMIN'}
            showHeatmap={showHeatmap}
            showRadius={showRadius}
            drawMode={drawMode}
            onDrawClose={stopDraw}
            onDrawSaved={handleDrawSaved}
            radiusKm={radiusKm}
            radiusCenter={radiusCenter}
            onRadiusCenterChange={(lat, lng) => setRadiusCenter({ lat, lng })}
            onFarmsInRadius={handleFarmsInRadius}
          />
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-x-4 gap-y-2 sm:gap-6 flex-wrap">
        {[
          { color: '#4ade80', label: 'Farm Aktif' },
          { color: 'rgba(13,20,15,0.65)', label: 'Farm Nonaktif' },
          { color: palette.ochre, label: 'Tidak ada GPS' },
        ].map(l => (
          <div key={l.label} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }} />
            <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.muted }}>{l.label}</span>
          </div>
        ))}
        <div className="flex items-center gap-2">
          <CheckCircle2 size={12} style={{ color: palette.moss }} />
          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.muted }}>Batas area kandang</span>
        </div>
        <div className="flex items-center gap-2">
          <Flame size={12} style={{ color: palette.ochre }} />
          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.muted }}>Peta panas kepadatan ternak</span>
        </div>
        <div className="flex items-center gap-2">
          <CircleDot size={12} style={{ color: palette.moss }} />
          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.muted }}>Analisis radius</span>
        </div>
      </div>
    </div>
  )
}
