import { unstable_cache } from 'next/cache'
import { Prisma } from '@prisma/client'
import { prisma } from './prisma'
import { awalBulanWIB, awalHariWIB, hariIniWIB } from './tanggal'
import { kelompokMedis, LABEL_KELOMPOK_MEDIS } from './kategori-medis'
import { rataRataBerat } from './statistik'
import { HEWAN_AKTIF } from '@/lib/hewan-aktif'

// ─── Revalidation windows ────────────────────────────────────
const REVALIDATE_SHORT = 30   // 30 detik — dashboard data
const REVALIDATE_LONG  = 300  // 5 menit — laporan, analytics

// ─── Cache Tags ──────────────────────────────────────────────
// Digunakan oleh revalidateTag() di server actions
export const CACHE_TAGS = {
  dashboard: 'dashboard',
  admin: 'admin',
  hewan: 'hewan',
  medis: 'medis',
  reproduksi: 'reproduksi',
  laporan: 'laporan',
  berat: 'berat',
  farm: 'farm',
  staff: 'staff',
  notifikasi: 'notifikasi',
} as const

const startOfToday = () => awalHariWIB()
// Akhir hari ke-n dari hari ini (WIB)
const daysFromToday = (n: number) => new Date(startOfToday().getTime() + (n + 1) * 86_400_000 - 1)

// ─── DASHBOARD STATS ─────────────────────────────────────────
export const getCachedDashboardData = unstable_cache(
  async (farmId: string | null) => {
    const farmFilter = farmId ? { farmId } : {}
    const kematianFarmFilter = farmId ? { hewan: { farmId } } : {}
    const reproduksiFarmFilter = farmId ? { induk: { farmId } } : {}
    // Hamil hanya dihitung untuk induk yang masih aktif (bukan mati/terjual)
    const hamilFilter = { induk: { is: { ...HEWAN_AKTIF, ...farmFilter } } }

    // ── SINGLE BATCH: all stats in one Promise.all ──
    const [
      totalHewan,
      indukan,
      pejantan,
      mati,
      reproduksiHamil,
      notifikasiMedis,
      jumlahJadwalMedis,
      kategoriStats,
      totalLahir,
      totalGagal,
      allHewan,
      allWeights,
      totalHamil,
      lahir7Hari,
      dalamPerawatan,
    ] = await Promise.all([
      prisma.hewan.count({ where: { ...HEWAN_AKTIF, ...farmFilter } }),
      prisma.hewan.count({ where: { kategori: 'INDUKAN', ...HEWAN_AKTIF, ...farmFilter } }),
      prisma.hewan.count({ where: { kategori: 'PEJANTAN', ...HEWAN_AKTIF, ...farmFilter } }),
      prisma.kematianHewan.count({ where: kematianFarmFilter }),
      prisma.reproduksi.findMany({
        where: {
          status: 'HAMIL',
          ...hamilFilter,
        },
        orderBy: { estimasiLahir: 'asc' },
        take: 5,
        include: { induk: true },
      }),
      prisma.notifikasi.findMany({
        where: {
          tanggal: { gte: awalHariWIB() },
          type: 'MEDIS',
          ...(farmId ? { farmId } : {}),
        },
        orderBy: { tanggal: 'asc' },
        take: 5,
      }),
      // daftar di atas dibatasi 5 baris, jadi jumlah totalnya dihitung terpisah (where sama)
      prisma.notifikasi.count({
        where: {
          tanggal: { gte: awalHariWIB() },
          type: 'MEDIS',
          ...(farmId ? { farmId } : {}),
        },
      }),
      prisma.hewan.groupBy({
        by: ['kategori'],
        _count: true,
        where: { ...HEWAN_AKTIF, ...farmFilter },
      }),
      prisma.reproduksi.count({ where: { status: 'LAHIR', ...reproduksiFarmFilter } }),
      prisma.reproduksi.count({ where: { status: 'GAGAL', ...reproduksiFarmFilter } }),
      prisma.hewan.findMany({
        where: { ...HEWAN_AKTIF, ...farmFilter },
        select: { id: true, tanggalLahir: true },
      }),
      prisma.hewan.findMany({
        where: { berat: { not: null }, ...HEWAN_AKTIF, ...farmFilter },
        select: { id: true, berat: true },
      }),
      // reproduksiHamil di atas dibatasi 5 baris, jadi jumlahnya dihitung terpisah
      prisma.reproduksi.count({ where: { status: 'HAMIL', ...hamilFilter } }),
      prisma.reproduksi.count({
        where: { status: 'HAMIL', estimasiLahir: { gte: startOfToday(), lte: daysFromToday(7) }, ...hamilFilter },
      }),
      // Dalam perawatan = hewan hidup yang masih punya jadwal kontrol lanjutan
      prisma.hewan.count({
        where: { ...HEWAN_AKTIF, rekamMedis: { some: { tanggalLanjut: { gte: startOfToday() } } }, ...farmFilter },
      }),
    ])

    // ── Derived calculations ──
    // totalHewan = hewan aktif (hidup, belum terjual); kematian dibagi hidup + mati
    const mortalityRate = totalHewan + mati > 0 ? Math.round((mati / (totalHewan + mati)) * 100) : 0
    const totalReproduksiSelesai = totalLahir + totalGagal
    const birthSuccessRate = totalReproduksiSelesai > 0
      ? Math.round((totalLahir / totalReproduksiSelesai) * 100)
      : 0

    // Distribusi umur
    const allHewanHidup = allHewan // sudah difilter HEWAN_AKTIF
    const now = new Date()
    const ageGroups = { '0-6 bln': 0, '6-12 bln': 0, '1-2 thn': 0, '2-3 thn': 0, '3+ thn': 0 }
    allHewanHidup.forEach(h => {
      const months = (now.getTime() - h.tanggalLahir.getTime()) / (1000 * 60 * 60 * 24 * 30.44)
      if (months < 6) ageGroups['0-6 bln']++
      else if (months < 12) ageGroups['6-12 bln']++
      else if (months < 24) ageGroups['1-2 thn']++
      else if (months < 36) ageGroups['2-3 thn']++
      else ageGroups['3+ thn']++
    })
    const distribusiUmur = Object.entries(ageGroups)
      .map(([name, value]) => ({ name, value }))
      .filter(d => d.value > 0)

    // Rata-rata berat (exclude dead animals)
    const avgBerat = rataRataBerat(allWeights.map(h => ({ berat: h.berat, mati: false })))

    // Kategori data (hidup saja)
    const kategoriData = kategoriStats.map(k => ({
      name: k.kategori === 'INDUKAN' ? 'Indukan'
        : k.kategori === 'PEJANTAN' ? 'Pejantan'
        : k.kategori === 'ANAKAN' ? 'Anakan'
        : k.kategori === 'DARA' ? 'Dara'
        : 'Jantan Muda',
      value: k._count,
    })).filter(k => k.value > 0)

    return {
      totalHewan,
      indukan,
      pejantan,
      mati,
      mortalityRate,
      birthSuccessRate,
      totalLahir,
      totalGagal,
      avgBerat,
      kategoriData,
      distribusiUmur,
      kategoriStats,
      reproduksiHamil,
      notifikasiMedis,
      jumlahJadwalMedis,
      totalHamil,
      lahir7Hari,
      dalamPerawatan,
    }
  },
  ['dashboard-stats'],
  { revalidate: REVALIDATE_SHORT, tags: [CACHE_TAGS.dashboard] }
)

// ─── DASHBOARD TREND DATA (time-series, heavier query) ──────
export const getCachedDashboardTrends = unstable_cache(
  async (farmId: string | null) => {
    const farmFilter = farmId ? { farmId } : {}
    const kematianFarmFilter = farmId ? { hewan: { farmId } } : {}
    const medisFarmFilter = farmId ? { hewan: { farmId } } : {}

    const twoYearsAgo = new Date()
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2)
    twoYearsAgo.setHours(0, 0, 0, 0)

    const [trendRaw, kematianTrendRaw, penjualanTrendRaw, beratRaw, diagnosisRaw] = await Promise.all([
      prisma.hewan.findMany({
        where: { createdAt: { gte: twoYearsAgo }, ...farmFilter },
        select: { createdAt: true },
      }),
      prisma.kematianHewan.findMany({
        where: { tanggalMati: { gte: twoYearsAgo }, ...kematianFarmFilter },
        select: { tanggalMati: true },
      }),
      prisma.penjualanHewan.findMany({
        where: { tanggalJual: { gte: twoYearsAgo }, ...kematianFarmFilter },
        select: { tanggalJual: true },
      }),
      // Rata-rata berat per bulan (WIB), tanpa batas jumlah baris.
      // "tanggal" bertipe timestamp tanpa zona dan disimpan Prisma sebagai UTC, jadi
      // dianggap UTC dulu, baru dikonversi ke WIB sebelum dipotong per bulan.
      prisma.$queryRaw<{ bulan: string; berat: number }[]>`
        SELECT to_char(date_trunc('month', b."tanggal" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Jakarta'), 'YYYY-MM') AS bulan,
               AVG(b."berat")::float8 AS berat
        FROM "BeratBadan" b
        JOIN "Hewan" h ON h."id" = b."hewanId"
        WHERE b."tanggal" >= ${twoYearsAgo}
        ${farmId ? Prisma.sql`AND h."farmId" = ${farmId}` : Prisma.empty}
        GROUP BY 1
        ORDER BY 1
      `,
      prisma.rekamMedis.findMany({
        where: { ...medisFarmFilter, tanggal: { gte: twoYearsAgo } },
        select: { diagnosis: true, tanggal: true },
      }),
    ])

    return {
      trendRaw: trendRaw.map(h => ({ createdAt: h.createdAt.toISOString(), status: 'AKTIF' })),
      // Keluar = mati + terjual
      keluarRaw: [...kematianTrendRaw.map(k => k.tanggalMati), ...penjualanTrendRaw.map(p => p.tanggalJual)].map(t => t.toISOString()),
      // satu titik per bulan; diberi tanggal 2 WIB agar jatuh di bulan yang sama di zona waktu browser mana pun
      beratRaw: beratRaw.map(b => ({ tanggal: new Date(`${b.bulan}-02T00:00:00+07:00`).toISOString(), berat: b.berat })),
      diagnosisRaw: diagnosisRaw.map(d => ({ diagnosis: d.diagnosis, tanggal: d.tanggal.toISOString() })),
    }
  },
  ['dashboard-trends'],
  { revalidate: REVALIDATE_SHORT, tags: [CACHE_TAGS.dashboard] }
)

// ─── ADMIN DASHBOARD ──────────────────────────────────────────
export const getCachedAdminDashboard = unstable_cache(
  async () => {
    const now = new Date()
    const thisMonthStart = awalBulanWIB(now)
    const lastMonthEnd = new Date(thisMonthStart.getTime() - 1)
    const lastMonthStart = awalBulanWIB(lastMonthEnd)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    // ── ALL stats + trends in ONE batch ──
    const [
      totalFarm, farmAktif, totalUser, totalHewan, totalMati,
      pendingApprovals, totalOwner,
      farmBulanIni, farmBulanLalu, userBulanIni, userBulanLalu,
      hewanMasukBulanIni, hewanMasukBulanLalu,
      hewanMatiBulanIni, hewanMatiBulanLalu,
      totalLahir, totalGagal, totalHamil,
      kategoriStats,
    ] = await Promise.all([
      prisma.farm.count(),
      prisma.farm.count({ where: { status: 'AKTIF' } }),
      prisma.user.count({ where: { deletedAt: null, approvalStatus: 'APPROVED' } }),
      prisma.hewan.count({ where: { ...HEWAN_AKTIF } }),
      prisma.kematianHewan.count(),
      prisma.farm.count({ where: { status: 'NONAKTIF', deletedAt: null, rejectionReason: null } }),
      prisma.user.count({ where: { role: 'OWNER', deletedAt: null } }),
      // Trends
      prisma.farm.count({ where: { createdAt: { gte: thisMonthStart } } }),
      prisma.farm.count({ where: { createdAt: { gte: lastMonthStart, lte: lastMonthEnd } } }),
      prisma.user.count({ where: { createdAt: { gte: thisMonthStart }, deletedAt: null } }),
      prisma.user.count({ where: { createdAt: { gte: lastMonthStart, lte: lastMonthEnd }, deletedAt: null } }),
      prisma.hewan.count({ where: { createdAt: { gte: thisMonthStart } } }),
      prisma.hewan.count({ where: { createdAt: { gte: lastMonthStart, lte: lastMonthEnd } } }),
      prisma.kematianHewan.count({ where: { tanggalMati: { gte: thisMonthStart } } }),
      prisma.kematianHewan.count({ where: { tanggalMati: { gte: lastMonthStart, lte: lastMonthEnd } } }),
      // Reproduksi
      prisma.reproduksi.count({ where: { status: 'LAHIR' } }),
      prisma.reproduksi.count({ where: { status: 'GAGAL' } }),
      prisma.reproduksi.count({ where: { status: 'HAMIL', induk: { is: HEWAN_AKTIF } } }),
      // Kategori
      prisma.hewan.groupBy({ by: ['kategori'], _count: true, where: { ...HEWAN_AKTIF } }),
    ])

    // ── Second batch: heavier queries ──
    // 6 bulan kalender (WIB) termasuk bulan ini
    const bulanTren = [thisMonthStart]
    while (bulanTren.length < 6) bulanTren.unshift(awalBulanWIB(new Date(bulanTren[0].getTime() - 1)))
    const sixMonthsAgo = bulanTren[0]

    const [hewanBaru, kematianBaru, penjualanBaru, farms, allMedis, recentPending] = await Promise.all([
      prisma.hewan.findMany({
        where: { createdAt: { gte: sixMonthsAgo } },
        select: { createdAt: true },
      }),
      prisma.kematianHewan.findMany({
        where: { tanggalMati: { gte: sixMonthsAgo } },
        select: { tanggalMati: true },
      }),
      prisma.penjualanHewan.findMany({
        where: { tanggalJual: { gte: sixMonthsAgo } },
        select: { tanggalJual: true },
      }),
      prisma.farm.findMany({
        select: {
          id: true, nama: true, status: true, updatedAt: true,
          _count: { select: { hewan: { where: HEWAN_AKTIF }, members: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.rekamMedis.findMany({
        select: { diagnosis: true },
      }),
      prisma.farm.findMany({
        where: { status: 'NONAKTIF', deletedAt: null, rejectionReason: null },
        include: {
          members: {
            include: { user: { select: { id: true, name: true, email: true } } },
            where: { user: { role: 'OWNER', deletedAt: null } },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
    ])

    // ── Kematian per farm (batch query instead of N queries) ──
    const allFarmIds = farms.map(f => f.id)
    const kematianPerFarm = await prisma.kematianHewan.groupBy({
      by: ['hewanId'],
      where: { hewan: { farmId: { in: allFarmIds } } },
    })
    // We need farm-level counts, so let's get hewan→farm mapping
    const hewanFarmMap = await prisma.hewan.findMany({
      where: { id: { in: kematianPerFarm.map(k => k.hewanId) } },
      select: { id: true, farmId: true },
    })
    const hewanFarmLookup = new Map(hewanFarmMap.map(h => [h.id, h.farmId]))
    const farmKematianMap = new Map<string, number>()
    kematianPerFarm.forEach(k => {
      const fId = hewanFarmLookup.get(k.hewanId)
      if (fId) farmKematianMap.set(fId, (farmKematianMap.get(fId) || 0) + 1)
    })

    // Inactive farm detection — aktivitas terakhir: hewan, medis, berat, atau reproduksi
    const latestActivity = await prisma.$queryRaw<{ farmId: string; terakhir: Date }[]>`
      SELECT h."farmId", MAX(a."waktu") AS "terakhir"
      FROM "Hewan" h
      JOIN (
        SELECT "id" AS "hewanId", "updatedAt" AS "waktu" FROM "Hewan"
        UNION ALL SELECT "hewanId", "createdAt" FROM "RekamMedis"
        UNION ALL SELECT "hewanId", "createdAt" FROM "BeratBadan"
        UNION ALL SELECT "indukId", "updatedAt" FROM "Reproduksi"
      ) a ON a."hewanId" = h."id"
      GROUP BY h."farmId"
    `
    const latestPerFarm = new Map(latestActivity.map(a => [a.farmId, a.terakhir]))

    // ── Compute derived data ──
    function calcDelta(curr: number, prev: number) {
      if (prev === 0) return curr > 0 ? 100 : 0
      return Math.round(((curr - prev) / prev) * 100)
    }

    // totalHewan hanya hewan hidup; angka kematian dibagi hewan yang pernah tercatat (hidup + mati)
    const mortalityRate = totalHewan + totalMati > 0 ? Math.round((totalMati / (totalHewan + totalMati)) * 100) : 0
    const totalReproduksiSelesai = totalLahir + totalGagal
    const birthSuccessRate = totalReproduksiSelesai > 0
      ? Math.round((totalLahir / totalReproduksiSelesai) * 100) : 0

    const trend = {
      farm: { curr: farmBulanIni, delta: calcDelta(farmBulanIni, farmBulanLalu) },
      user: { curr: userBulanIni, delta: calcDelta(userBulanIni, userBulanLalu) },
      hewanMasuk: { curr: hewanMasukBulanIni, delta: calcDelta(hewanMasukBulanIni, hewanMasukBulanLalu) },
      hewanMati: { curr: hewanMatiBulanIni, delta: calcDelta(hewanMatiBulanIni, hewanMatiBulanLalu) },
    }

    // Trend populasi 6 bulan
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
    const trendMap = new Map<string, { masuk: number; keluar: number }>()
    const kunciBulan = (d: Date) => hariIniWIB(d).slice(0, 7)
    bulanTren.forEach(d => trendMap.set(kunciBulan(d), { masuk: 0, keluar: 0 }))
    hewanBaru.forEach(h => { const e = trendMap.get(kunciBulan(h.createdAt)); if (e) e.masuk++ })
    // Keluar = mati + terjual
    for (const d of [...kematianBaru.map(k => k.tanggalMati), ...penjualanBaru.map(p => p.tanggalJual)]) {
      const e = trendMap.get(kunciBulan(d)); if (e) e.keluar++
    }
    const trendData = Array.from(trendMap.entries()).map(([key, val]) => {
      const m = key.split('-')[1]
      return { label: monthNames[parseInt(m) - 1], ...val }
    })

    // Farm comparison
    const farmsWithHealth = farms.map(f => {
      const mati = farmKematianMap.get(f.id) ?? 0
      const hidup = f._count.hewan // hanya hewan aktif (hidup, belum terjual)
      const total = hidup + mati
      const healthScore = total > 0 ? Math.round((hidup / total) * 100) : 100
      const mortalityRateFarm = total > 0 ? Math.round((mati / total) * 100) : 0
      return { ...f, aktif: hidup, mati, total, healthScore, mortalityRateFarm }
    })
    const farmComparison = farmsWithHealth.map(f => ({
      id: f.id,
      nama: f.nama.length > 18 ? f.nama.slice(0, 18) + '…' : f.nama,
      namaPanjang: f.nama,
      hewan: f.aktif,
      user: f._count.members,
      status: f.status,
      healthScore: f.healthScore,
      mortalityRateFarm: f.mortalityRateFarm,
    }))

    // Inactive farms
    const inactiveFarms = farmsWithHealth
      .filter(f => f.status === 'AKTIF')
      .filter(f => {
        const lastAct = latestPerFarm.get(f.id)
        return !lastAct || lastAct < thirtyDaysAgo
      })
      .map(f => ({
        id: f.id, nama: f.nama,
        reason: latestPerFarm.get(f.id)
          ? `Tidak ada aktivitas ${Math.floor((now.getTime() - latestPerFarm.get(f.id)!.getTime()) / (1000 * 60 * 60 * 24))} hari`
          : 'Belum ada data hewan',
      }))

    // High mortality alerts
    const highMortalityFarms = farmsWithHealth
      .filter(f => f.mortalityRateFarm > 20 && f.total > 0 && f.status === 'AKTIF')
      .map(f => ({ id: f.id, nama: f.nama, mortalityRate: f.mortalityRateFarm }))
      .slice(0, 5)

    // Kategori data
    const kategoriData = kategoriStats.map(k => ({
      name: k.kategori === 'INDUKAN' ? 'Indukan'
        : k.kategori === 'PEJANTAN' ? 'Pejantan'
        : k.kategori === 'ANAKAN' ? 'Anakan'
        : k.kategori === 'DARA' ? 'Dara'
        : 'Jantan Muda',
      value: k._count,
    })).filter(k => k.value > 0)

    // Top diagnosa
    const diagnosisCount = new Map<string, number>()
    allMedis.forEach(m => {
      const d = m.diagnosis.trim()
      if (d) diagnosisCount.set(d, (diagnosisCount.get(d) || 0) + 1)
    })
    const topDiagnosa = Array.from(diagnosisCount.entries())
      .sort((a, b) => b[1] - a[1]).slice(0, 6)
      .map(([name, count]) => ({ name, count }))

    // Farm alerts
    const farmAlerts: { id: string; nama: string; reason: string }[] = []
    farms.forEach(f => {
      if (f.status === 'NONAKTIF') farmAlerts.push({ id: f.id, nama: f.nama, reason: 'Farm Nonaktif' })
      else if (f._count.hewan === 0) farmAlerts.push({ id: f.id, nama: f.nama, reason: 'Tidak ada hewan' })
    })

    return {
      stats: {
        totalFarm, farmAktif, totalUser, totalHewan,
        mortalityRate, pendingApprovals, totalOwner,
        birthSuccessRate, totalHamil,
      },
      trend,
      trendData,
      farmComparison,
      kategoriData,
      topDiagnosa,
      farmAlerts,
      inactiveFarms,
      highMortalityFarms,
      recentPending: recentPending.map(farm => ({
        id: farm.id,
        name: farm.members[0]?.user?.name ?? '(Owner)',
        email: farm.members[0]?.user?.email ?? '',
        createdAt: farm.createdAt.toISOString(),
      })),
    }
  },
  ['admin-dashboard'],
  { revalidate: REVALIDATE_SHORT, tags: [CACHE_TAGS.admin] }
)

// ─── ADMIN ANALYTICS ──────────────────────────────────────────
export const getCachedAdminAnalytics = unstable_cache(
  async () => {
    const farms = await prisma.farm.findMany({
      select: { id: true, nama: true, status: true },
      orderBy: { createdAt: 'asc' },
    })

    // ── ONE groupBy instead of N×6 individual queries ──
    const [hewanGrouped, allHewan, allMedis] = await Promise.all([
      prisma.hewan.groupBy({
        by: ['farmId', 'kategori'],
        _count: true,
        where: { ...HEWAN_AKTIF },
      }),
      prisma.hewan.findMany({ where: { ...HEWAN_AKTIF }, select: { id: true, tanggalLahir: true, farmId: true } }),
      prisma.rekamMedis.findMany({
        select: { diagnosis: true, kategori: true },
      }),
    ])

    // Also get reproduksi grouped by farm
    const reproduksiByFarm = await prisma.$queryRawUnsafe<Array<{ farmId: string; status: string; count: bigint }>>(
      `SELECT h."farmId", r."status", COUNT(*)::bigint as count
       FROM "Reproduksi" r
       JOIN "Hewan" h ON r."indukId" = h."id"
       WHERE r."status" <> 'HAMIL' OR NOT EXISTS (SELECT 1 FROM "PenjualanHewan" p WHERE p."hewanId" = h."id")
       GROUP BY h."farmId", r."status"`
    )

    // Kematian per farm via groupBy
    const kematianGrouped = await prisma.$queryRawUnsafe<Array<{ farmId: string; count: bigint }>>(
      `SELECT h."farmId", COUNT(*)::bigint as count
       FROM "KematianHewan" k
       JOIN "Hewan" h ON k."hewanId" = h."id"
       GROUP BY h."farmId"`
    )
    const kematianMap = new Map(kematianGrouped.map(k => [k.farmId, Number(k.count)]))

    // Build hewanPerFarm from groupBy results
    const hewanPerFarm = farms.map(farm => {
      const farmHewan = hewanGrouped.filter(h => h.farmId === farm.id)
      const getCount = (kategori: string) => farmHewan.find(h => h.kategori === kategori)?._count ?? 0
      const hidup = farmHewan.reduce((sum, h) => sum + h._count, 0)
      const mati = kematianMap.get(farm.id) ?? 0
      const totalHewan = hidup + mati
      return {
        id: farm.id,
        nama: farm.nama.length > 14 ? farm.nama.slice(0, 14) + '…' : farm.nama,
        namaPanjang: farm.nama,
        status: farm.status,
        indukan: getCount('INDUKAN'),
        pejantan: getCount('PEJANTAN'),
        anakan: getCount('ANAKAN'),
        dara: getCount('DARA'),
        jantanMuda: getCount('JANTAN_MUDA'),
        total: hidup,
        mati,
        mortalityRate: totalHewan > 0 ? Math.round((mati / totalHewan) * 100) : 0,
      }
    })

    // Build reproduksiPerFarm from raw query
    const reproduksiPerFarm = farms.map(farm => {
      const farmReproduksi = reproduksiByFarm.filter(r => r.farmId === farm.id)
      const getCount = (status: string) => Number(farmReproduksi.find(r => r.status === status)?.count ?? 0)
      const lahir = getCount('LAHIR')
      const gagal = getCount('GAGAL')
      const total = lahir + gagal
      return {
        nama: farm.nama.length > 14 ? farm.nama.slice(0, 14) + '…' : farm.nama,
        namaPanjang: farm.nama,
        lahir,
        gagal,
        hamil: getCount('HAMIL'),
        successRate: total > 0 ? Math.round((lahir / total) * 100) : 0,
      }
    })

    // Distribusi umur
    const allHewanHidup = allHewan // sudah difilter HEWAN_AKTIF
    const now = new Date()
    const ageGroups: Record<string, number> = { '0–6 bln': 0, '6–12 bln': 0, '1–2 thn': 0, '2–3 thn': 0, '3+ thn': 0 }
    allHewanHidup.forEach(h => {
      const months = (now.getTime() - h.tanggalLahir.getTime()) / (1000 * 60 * 60 * 24 * 30.44)
      if (months < 6) ageGroups['0–6 bln']++
      else if (months < 12) ageGroups['6–12 bln']++
      else if (months < 24) ageGroups['1–2 thn']++
      else if (months < 36) ageGroups['2–3 thn']++
      else ageGroups['3+ thn']++
    })
    const distribusiUmur = Object.entries(ageGroups)
      .map(([name, value]) => ({ name, value }))
      .filter(d => d.value > 0)

    // Top diagnosa + kategori medis
    const diagMap = new Map<string, number>()
    const kategoriMedisMap = new Map<string, number>()
    allMedis.forEach(m => {
      const d = m.diagnosis.trim()
      if (d) diagMap.set(d, (diagMap.get(d) || 0) + 1)

      const name = LABEL_KELOMPOK_MEDIS[kelompokMedis(m.kategori)]
      kategoriMedisMap.set(name, (kategoriMedisMap.get(name) || 0) + 1)
    })
    const topDiagnosa = Array.from(diagMap.entries())
      .sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([name, count]) => ({ name, count }))
    const kategoriMedisData = Array.from(kategoriMedisMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value }))

    return { hewanPerFarm, reproduksiPerFarm, distribusiUmur, topDiagnosa, kategoriMedisData }
  },
  ['admin-analytics'],
  { revalidate: REVALIDATE_LONG, tags: [CACHE_TAGS.admin] }
)
