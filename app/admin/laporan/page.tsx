import { prisma } from '@/lib/prisma'
import { HEWAN_AKTIF } from '@/lib/hewan-aktif'
import { TZ } from '@/lib/tanggal'
import { formatAngka } from '@/lib/format'
import { FileText, Building2, Activity, Users, Heart, HeartCrack, Stethoscope, Printer } from 'lucide-react'
import LaporanExportButton from '@/components/Admin/LaporanExportButton'
import Link from 'next/link'

const palette = {
  ink: '#0D140F',
  ochre: '#C7873E', ochreText: '#85561C',
  border: 'rgba(13,20,15,0.09)',
  forest: '#1B2A1F',
  moss: '#3F5B3A',
  danger: '#B5443B',
  info: '#2C5F8A',
}

export default async function AdminLaporanPage() {
  const farms = await prisma.farm.findMany({
    include: {
      _count: { select: { members: true, hewan: true } },
    },
    orderBy: { nama: 'asc' },
  })

  // ── Batch counts via groupBy instead of N+1 per-farm queries ──
  const [
    hewanCounts, kematianCounts, hamilCounts, medisCounts, lahirCounts,
  ] = await Promise.all([
    prisma.hewan.groupBy({ by: ['farmId'], _count: true, where: HEWAN_AKTIF }),
    prisma.$queryRawUnsafe<Array<{ farmId: string; count: bigint }>>(
      `SELECT h."farmId", COUNT(*)::bigint as count FROM "KematianHewan" k JOIN "Hewan" h ON k."hewanId" = h."id" GROUP BY h."farmId"`
    ),
    prisma.$queryRawUnsafe<Array<{ farmId: string; count: bigint }>>(
      `SELECT h."farmId", COUNT(*)::bigint as count FROM "Reproduksi" r JOIN "Hewan" h ON r."indukId" = h."id" WHERE r."status" = 'HAMIL' AND NOT EXISTS (SELECT 1 FROM "KematianHewan" k WHERE k."hewanId" = h."id") AND NOT EXISTS (SELECT 1 FROM "PenjualanHewan" p WHERE p."hewanId" = h."id") GROUP BY h."farmId"`
    ),
    prisma.$queryRawUnsafe<Array<{ farmId: string; count: bigint }>>(
      `SELECT h."farmId", COUNT(*)::bigint as count FROM "RekamMedis" rm JOIN "Hewan" h ON rm."hewanId" = h."id" GROUP BY h."farmId"`
    ),
    prisma.$queryRawUnsafe<Array<{ farmId: string; count: bigint }>>(
      `SELECT h."farmId", COUNT(*)::bigint as count FROM "Reproduksi" r JOIN "Hewan" h ON r."indukId" = h."id" WHERE r."status" = 'LAHIR' GROUP BY h."farmId"`
    ),
  ])

  const hewanMap = new Map(hewanCounts.map(h => [h.farmId, h._count]))
  const kematianMap = new Map(kematianCounts.map(k => [k.farmId, Number(k.count)]))
  const hamilMap = new Map(hamilCounts.map(h => [h.farmId, Number(h.count)]))
  const medisMap = new Map(medisCounts.map(m => [m.farmId, Number(m.count)]))
  const lahirMap = new Map(lahirCounts.map(l => [l.farmId, Number(l.count)]))

  const farmDetailList = farms.map(farm => {
    const aktif = hewanMap.get(farm.id) ?? 0
    const mati = kematianMap.get(farm.id) ?? 0
    const hamil = hamilMap.get(farm.id) ?? 0
    const totalMedis = medisMap.get(farm.id) ?? 0
    const lahir = lahirMap.get(farm.id) ?? 0
    const totalHewan = aktif + mati // pernah tercatat: hidup + mati (terjual tidak dihitung)
    const mortalityRate = totalHewan > 0 ? Math.round((mati / totalHewan) * 100) : 0
    return {
      ...farm,
      aktif,
      mati,
      hamil,
      totalMedis,
      lahir,
      mortalityRate,
      totalHewan,
    }
  })


  const now = new Date()
  const tanggalLaporan = now.toLocaleDateString('id-ID', {
    timeZone: TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const totalHewan = farmDetailList.reduce((s, f) => s + f.aktif, 0)
  const totalMati = farmDetailList.reduce((s, f) => s + f.mati, 0)
  const totalUser = farmDetailList.reduce((s, f) => s + f._count.members, 0)
  const totalMedis = farmDetailList.reduce((s, f) => s + f.totalMedis, 0)
  const farmAktif = farmDetailList.filter((f) => f.status === 'AKTIF').length

  return (
    <div>
      {/* Header */}
      <div className="mb-8 flex items-start justify-between flex-wrap gap-4">
        <div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)', marginBottom: 8 }}>
            LAPORAN RESMI
          </div>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 400, letterSpacing: '-0.025em' }}>
            Laporan <span style={{ fontStyle: 'italic', color: palette.ochreText }}>Regional</span>
          </h1>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, color: 'rgba(13,20,15,0.65)', marginTop: 4 }}>
            Data diperbarui otomatis dari sistem. Terakhir: {tanggalLaporan}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/laporan/print"
            className="min-h-10 md:min-h-0 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 transition-colors hover:bg-black/5"
            style={{ border: '1px solid rgba(13,20,15,0.15)', color: '#0D140F', fontFamily: "'Inter', sans-serif", fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap' }}
          >
            <Printer size={15} /> Cetak / PDF
          </Link>
          <LaporanExportButton />
        </div>
      </div>

      {/* Ringkasan Eksekutif */}
      <div className="rounded-2xl p-6 mb-6" style={{ background: palette.forest, color: '#F2EDE0' }}>
        <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.6, marginBottom: 8 }}>
          RINGKASAN EKSEKUTIF
        </div>
        <div style={{ fontFamily: "'Fraunces',serif", fontSize: 18, fontWeight: 400, marginBottom: 16 }}>
          Status Peternakan Wilayah
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {[
            { label: 'Farm Terdaftar', value: farms.length, icon: Building2 },
            { label: 'Farm Aktif', value: farmAktif, icon: Building2 },
            { label: 'Total Hewan', value: totalHewan, icon: Activity },
            { label: 'Total Kematian', value: totalMati, icon: HeartCrack },
            { label: 'Anggota Farm', value: totalUser, icon: Users },
            { label: 'Rekam Medis', value: totalMedis, icon: Stethoscope },
          ].map((s) => {
            const Icon = s.icon
            return (
              <div key={s.label}>
                <div style={{ fontFamily: "'Fraunces',serif", fontSize: 26, fontWeight: 400 }}>{formatAngka(s.value)}</div>
                <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.7, marginTop: 4 }}>
                  {s.label.toUpperCase()}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Table Laporan per Farm */}
      <div className="rounded-2xl overflow-hidden mb-6" style={{ border: `1px solid ${palette.border}`, background: '#fff' }}>
        <div className="px-6 py-4" style={{ borderBottom: `1px solid ${palette.border}`, background: 'rgba(13,20,15,0.02)' }}>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)' }}>
            DATA DETAIL PER FARM
          </div>
        </div>
        {/* Mobile: kartu per farm (tabel tampil mulai md) */}
        <div className="md:hidden">
          {farmDetailList.map((farm) => (
            <div key={farm.id} className="px-4 py-4" style={{ borderTop: `1px solid ${palette.border}` }}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 wrap-anywhere" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, fontWeight: 500, color: palette.ink }}>{farm.nama}</div>
                <span
                  className="shrink-0 px-2 py-0.5 rounded-full"
                  style={{
                    background: farm.status === 'AKTIF' ? 'rgba(63,91,58,0.10)' : 'rgba(181,68,59,0.08)',
                    color: farm.status === 'AKTIF' ? palette.moss : palette.danger,
                    fontFamily: "'JetBrains Mono',monospace",
                    fontSize: 11,
                  }}
                >
                  {farm.status === 'AKTIF' ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              {farm.alamat && (
                <div className="mt-0.5" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>{farm.alamat}</div>
              )}
              <dl className="grid grid-cols-3 gap-x-3 gap-y-2 mt-3">
                {[
                  ['Hewan Aktif', formatAngka(farm.aktif)],
                  ['Kematian', `${formatAngka(farm.mati)} (${farm.mortalityRate}%)`],
                  ['Hamil', formatAngka(farm.hamil)],
                  ['Rekam Medis', formatAngka(farm.totalMedis)],
                  ['Anggota', formatAngka(farm._count.members)],
                ].map(([label, nilai]) => (
                  <div key={label}>
                    <dt style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>{label}</dt>
                    <dd style={{ fontFamily: "'Fraunces',serif", fontSize: 16, color: palette.ink }}>{nilai}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>

        <p className="hidden md:block xl:hidden px-6 py-2" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
          ↔ Geser tabel ke samping untuk melihat semua kolom
        </p>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full min-w-[880px]">
            <thead>
              <tr style={{ borderBottom: `1px solid ${palette.border}`, background: 'rgba(13,20,15,0.02)' }}>
                {['No', 'Nama Farm', 'Status', 'Hewan Aktif', 'Kematian', 'Hamil', 'Rekam Medis', 'Angka Kematian', 'Anggota'].map((col) => (
                  <th
                    key={col}
                    className="text-left px-4 py-3"
                    style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)', fontWeight: 400, whiteSpace: 'nowrap' }}
                  >
                    {col.toUpperCase()}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {farmDetailList.map((farm, i) => (
                <tr
                  key={farm.id}
                  style={{ borderBottom: i < farmDetailList.length - 1 ? `1px solid ${palette.border}` : 'none' }}
                  className="hover:bg-black/[0.015] transition-colors"
                >
                  <td className="px-4 py-3.5">
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: 'rgba(13,20,15,0.65)' }}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13.5, fontWeight: 500, color: palette.ink }}>
                      {farm.nama}
                    </div>
                    {farm.alamat && (
                      <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
                        {farm.alamat}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className="px-2 py-0.5 rounded-full"
                      style={{
                        background: farm.status === 'AKTIF' ? 'rgba(63,91,58,0.10)' : 'rgba(181,68,59,0.08)',
                        color: farm.status === 'AKTIF' ? palette.moss : palette.danger,
                        fontFamily: "'JetBrains Mono',monospace",
                        fontSize: 11,
                        letterSpacing: '0.08em',
                      }}
                    >
                      {farm.status === 'AKTIF' ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span style={{ fontFamily: "'Fraunces',serif", fontSize: 16, color: palette.ink }}>{farm.aktif}</span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span style={{ fontFamily: "'Fraunces',serif", fontSize: 16, color: farm.mati > 0 ? palette.danger : 'rgba(13,20,15,0.65)' }}>
                      {farm.mati}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span style={{ fontFamily: "'Fraunces',serif", fontSize: 16, color: palette.info }}>{farm.hamil}</span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: palette.moss }}>{farm.totalMedis}</span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span style={{
                      fontFamily: "'JetBrains Mono',monospace",
                      fontSize: 12,
                      fontWeight: 600,
                      color: farm.mortalityRate > 15 ? palette.danger : farm.mortalityRate > 7 ? palette.ochreText : palette.moss,
                    }}>
                      {farm.mortalityRate}%
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-center">
                    <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
                      {farm._count.members}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            {/* Totals row */}
            <tfoot>
              <tr style={{ borderTop: `2px solid ${palette.border}`, background: 'rgba(13,20,15,0.02)' }}>
                <td className="px-4 py-3.5" colSpan={3}>
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)' }}>
                    TOTAL — {farmDetailList.length} FARM
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span style={{ fontFamily: "'Fraunces',serif", fontSize: 17, fontWeight: 500, color: palette.ink }}>
                    {farmDetailList.reduce((s, f) => s + f.aktif, 0)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span style={{ fontFamily: "'Fraunces',serif", fontSize: 17, fontWeight: 500, color: palette.danger }}>
                    {farmDetailList.reduce((s, f) => s + f.mati, 0)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span style={{ fontFamily: "'Fraunces',serif", fontSize: 17, fontWeight: 500, color: palette.info }}>
                    {farmDetailList.reduce((s, f) => s + f.hamil, 0)}
                  </span>
                </td>
                <td className="px-4 py-3.5 text-center">
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 13, fontWeight: 500, color: palette.moss }}>
                    {farmDetailList.reduce((s, f) => s + f.totalMedis, 0)}
                  </span>
                </td>
                <td className="px-4 py-3.5" />
                <td className="px-4 py-3.5 text-center">
                  <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 13, fontWeight: 500, color: 'rgba(13,20,15,0.65)' }}>
                    {farmDetailList.reduce((s, f) => s + f._count.members, 0)}
                  </span>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  )
}
