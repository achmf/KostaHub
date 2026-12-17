import { prisma } from '@/lib/prisma'
import { getFarmSession } from '@/lib/auth'
import { redirect } from 'next/navigation'
import LaporanClient from './LaporanClient'
import { HEWAN_AKTIF } from '@/lib/hewan-aktif'
import { kelompokMedis } from '@/lib/kategori-medis'

export default async function LaporanPage(props: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
  const session = await getFarmSession()
  if (!session) redirect('/login')
  if (session.role === 'PETUGAS') redirect('/')
  const searchParams = await props.searchParams

  let farmId = session.activeFarmId as string | null
  if (session.role === 'SUPER_ADMIN' && searchParams.farmId) {
    farmId = searchParams.farmId
  }

  const hewanFarmFilter = farmId ? { farmId } : {}
  const medisFarmFilter = farmId ? { hewan: { farmId } } : {}
  const reproduksiFarmFilter = farmId ? { induk: { farmId } } : {}
  const beratFarmFilter = farmId ? { hewan: { farmId } } : {}

  const isGlobal = !farmId

  // ─── ALL QUERIES IN ONE PARALLEL BATCH ─────────────────────
  const [
    farmResult,
    kehamilanAktif, jadwalMedis, inbreedingAlerts,
    hewanMasuk, hewanKeluar, mutasiData,
    medisData, breedingData, beratData,
    hewanHidup, totalMasuk, totalHidup, totalMati, totalMutasi, totalMedis, totalReproduksi, beratDipantau, reproduksiPerStatus, totalInbreeding,
    jualRows, beliRows, medisPerKategori,
  ] = await Promise.all([
    // Farm name lookup
    farmId
      ? prisma.farm.findUnique({ where: { id: farmId }, select: { nama: true } })
      : Promise.resolve(null),
    // Action items
    prisma.reproduksi.findMany({
      where: { status: 'HAMIL', ...reproduksiFarmFilter },
      include: {
        induk: { select: { tag: true, nama: true, farm: { select: { nama: true } } } },
        pejantan: { select: { tag: true } },
      },
      orderBy: { estimasiLahir: 'asc' },
      take: 10,
    }),
    prisma.rekamMedis.findMany({
      where: { tanggalLanjut: { gte: new Date() }, ...medisFarmFilter },
      include: { hewan: { select: { tag: true, nama: true } } },
      orderBy: { tanggalLanjut: 'asc' },
      take: 10,
    }),
    prisma.reproduksi.findMany({
      where: { inbreedingWarning: true, ...reproduksiFarmFilter },
      include: { induk: { select: { tag: true } }, pejantan: { select: { tag: true } } },
      orderBy: { tanggalKawin: 'desc' },
      take: 5,
    }),
    // Laporan 1: Keluar-Masuk
    prisma.hewan.findMany({
      where: { ...hewanFarmFilter },
      include: { farm: { select: { nama: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.kematianHewan.findMany({
      where: { ...(farmId ? { hewan: { farmId } } : {}) },
      include: { hewan: { include: { farm: { select: { nama: true } } } } },
      orderBy: { tanggalMati: 'desc' },
      take: 100,
    }),
    prisma.transferHewan.findMany({
      where: farmId ? { OR: [{ fromFarmId: farmId }, { toFarmId: farmId }] } : {},
      include: {
        hewan: { select: { tag: true, nama: true, kategori: true, farmId: true } },
        fromFarm: { select: { nama: true } },
        toFarm: { select: { nama: true } },
      },
      orderBy: { tanggal: 'desc' },
      take: 100,
    }),
    // Laporan 2: Kesehatan & Medis
    prisma.rekamMedis.findMany({
      where: medisFarmFilter,
      include: {
        hewan: {
          select: { tag: true, nama: true, kategori: true, farm: { select: { nama: true } } },
        },
      },
      orderBy: { tanggal: 'desc' },
      take: 200,
    }),
    // Laporan 3: Breeding
    prisma.reproduksi.findMany({
      where: reproduksiFarmFilter,
      include: {
        induk: { select: { tag: true, nama: true, berat: true, farm: { select: { nama: true } } } },
        pejantan: { select: { tag: true, nama: true, berat: true } },
        anak: { select: { tag: true, nama: true, kelamin: true, berat: true } },
      },
      orderBy: { tanggalKawin: 'desc' },
      take: 100,
    }),
    // Laporan 4: Pertumbuhan Bobot
    prisma.beratBadan.findMany({
      where: beratFarmFilter,
      include: {
        hewan: {
          select: {
            id: true, tag: true, nama: true, kategori: true, kelamin: true,
            tanggalLahir: true, farm: { select: { nama: true } },
          },
        },
      },
      orderBy: [{ hewanId: 'asc' }, { tanggal: 'asc' }],
      // shortcut: memuat semua baris berat, ganti ke groupBy kalau > 20k baris
    }),
    // Ternak Hidup: populasi sebenarnya (kematian is null), sama dengan dashboard
    prisma.hewan.findMany({
      where: { ...HEWAN_AKTIF, ...hewanFarmFilter },
      include: { farm: { select: { nama: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    // Total memakai filter yang sama dengan tabelnya
    prisma.hewan.count({ where: hewanFarmFilter }),
    prisma.hewan.count({ where: { ...HEWAN_AKTIF, ...hewanFarmFilter } }),
    prisma.kematianHewan.count({ where: farmId ? { hewan: { farmId } } : {} }),
    prisma.transferHewan.count({ where: farmId ? { OR: [{ fromFarmId: farmId }, { toFarmId: farmId }] } : {} }),
    prisma.rekamMedis.count({ where: medisFarmFilter }),
    prisma.reproduksi.count({ where: reproduksiFarmFilter }),
    prisma.beratBadan.groupBy({ by: ['hewanId'], where: beratFarmFilter }),
    // Kartu statistik breeding: hitung dari seluruh data, bukan dari 100 baris tabel
    prisma.reproduksi.groupBy({ by: ['status'], where: { ...reproduksiFarmFilter, NOT: { status: 'HAMIL', induk: { penjualan: { isNot: null } } } }, _count: { _all: true } }),
    prisma.reproduksi.count({ where: { ...reproduksiFarmFilter, inbreedingWarning: true } }),
    // Ringkasan jual beli (seluruh riwayat; laporan ini belum punya filter periode)
    // Dijumlah di JS: SUM Int di database bisa overflow di atas ~2,1 miliar
    prisma.penjualanHewan.findMany({ where: { hewan: hewanFarmFilter }, select: { harga: true } }),
    prisma.pembelianHewan.findMany({ where: { hewan: hewanFarmFilter }, select: { harga: true } }),
    prisma.rekamMedis.groupBy({ by: ['kategori'], where: medisFarmFilter, _count: { _all: true } }),
  ])

  const totals = {
    hidup: totalHidup,
    masuk: totalMasuk,
    mati: totalMati,
    mutasi: totalMutasi,
    medis: totalMedis,
    medisPerKelompok: medisPerKategori.reduce<Record<string, number>>((s, r) => {
      const k = kelompokMedis(r.kategori)
      s[k] = (s[k] ?? 0) + r._count._all
      return s
    }, {}),
    reproduksi: totalReproduksi,
    dipantau: beratDipantau.length,
    reproduksiHamil: reproduksiPerStatus.find((r) => r.status === 'HAMIL')?._count._all ?? 0,
    reproduksiLahir: reproduksiPerStatus.find((r) => r.status === 'LAHIR')?._count._all ?? 0,
    reproduksiGagal: reproduksiPerStatus.find((r) => r.status === 'GAGAL')?._count._all ?? 0,
    reproduksiInbreeding: totalInbreeding,
    terjualJumlah: jualRows.length,
    terjualTotal: jualRows.reduce((s, r) => s + r.harga, 0),
    belianJumlah: beliRows.length,
    belianTotal: beliRows.reduce((s, r) => s + r.harga, 0),
  }

  const farmName = farmResult?.nama ?? ''

  // Group berat per hewan
  const beratPerHewan = new Map<string, {
    hewan: { id: string; tag: string; nama: string | null; kategori: string; kelamin: string; tanggalLahir: Date; farm: { nama: string } | null }
    records: { tanggal: Date; berat: number; catatan: string | null }[]
  }>()
  beratData.forEach(b => {
    if (!beratPerHewan.has(b.hewanId)) {
      beratPerHewan.set(b.hewanId, { hewan: b.hewan as any, records: [] })
    }
    beratPerHewan.get(b.hewanId)!.records.push({
      tanggal: b.tanggal,
      berat: b.berat,
      catatan: b.catatan,
    })
  })

  const pertumbuhanData = Array.from(beratPerHewan.values()).map(entry => {
    const records = entry.records
    const beratAwal = records[0]?.berat ?? 0
    const beratAkhir = records[records.length - 1]?.berat ?? 0
    const selisih = beratAkhir - beratAwal
    const daysDiff = records.length > 1
      ? (records[records.length - 1].tanggal.getTime() - records[0].tanggal.getTime()) / (1000 * 60 * 60 * 24)
      : 0
    const adg = daysDiff > 0 ? Math.round((selisih / daysDiff) * 1000) / 1000 : 0 // kg/hari

    return {
      hewan: entry.hewan,
      records: records.map(r => ({
        tanggal: r.tanggal.toISOString(),
        berat: r.berat,
        catatan: r.catatan,
      })),
      beratAwal,
      beratAkhir,
      selisih: Math.round(selisih * 10) / 10,
      adg,
      totalPengukuran: records.length,
    }
  })

  const data = {
    // Action Items

    kehamilanAktif: kehamilanAktif.map(r => ({
      id: r.id, indukTag: r.induk?.tag, indukNama: r.induk?.nama,
      pejantanTag: r.pejantan?.tag, estimasiLahir: r.estimasiLahir.toISOString(),
      tanggalKawin: r.tanggalKawin.toISOString(), farm: r.induk?.farm?.nama,
    })),
    jadwalMedis: jadwalMedis.map(r => ({
      id: r.id, tag: r.hewan?.tag, nama: r.hewan?.nama,
      diagnosis: r.diagnosis, tanggalLanjut: r.tanggalLanjut!.toISOString(),
    })),
    inbreedingAlerts: inbreedingAlerts.map(r => ({
      id: r.id, indukTag: r.induk?.tag, pejantanTag: r.pejantan?.tag,
      tanggalKawin: r.tanggalKawin.toISOString(),
    })),

    // Laporan 1: Keluar-Masuk
    hewanMasuk: hewanMasuk.map(h => ({
      id: h.id, tag: h.tag, nama: h.nama, kelamin: h.kelamin,
      kategori: h.kategori, berat: h.berat,
      tanggalLahir: h.tanggalLahir.toISOString(),
      createdAt: h.createdAt.toISOString(),
      updatedAt: h.updatedAt.toISOString(),
      farm: h.farm?.nama,
    })),
    hewanHidup: hewanHidup.map(h => ({
      id: h.id, tag: h.tag, nama: h.nama, kelamin: h.kelamin,
      kategori: h.kategori, berat: h.berat,
      tanggalLahir: h.tanggalLahir.toISOString(),
      createdAt: h.createdAt.toISOString(),
      updatedAt: h.updatedAt.toISOString(),
      farm: h.farm?.nama,
    })),
    // hewanKeluar = kematian records
    hewanKeluar: hewanKeluar.map(k => ({
      id: k.hewan.id, tag: k.hewan.tag, nama: k.hewan.nama, kelamin: k.hewan.kelamin,
      kategori: k.hewan.kategori, berat: k.hewan.berat,
      tanggalLahir: k.hewan.tanggalLahir.toISOString(),
      createdAt: k.hewan.createdAt.toISOString(),
      updatedAt: k.tanggalMati.toISOString(), // tanggal keluar = tanggal mati
      tanggalMati: k.tanggalMati.toISOString(),
      penyebab: k.penyebab,
      farm: k.hewan.farm?.nama,
      status: 'MATI', // legacy compat untuk LaporanClient display
    })),
    mutasiData: mutasiData.map(t => ({
      id: t.id, hewanId: t.hewanId, tag: t.hewan?.tag, nama: t.hewan?.nama, kategori: t.hewan?.kategori,
      fromFarm: t.fromFarm?.nama, toFarm: t.toFarm?.nama,
      tanggal: t.tanggal.toISOString(), alasan: t.alasan,
      bisaDibuka: session.role === 'SUPER_ADMIN' || t.hewan.farmId === farmId,
    })),

    // Laporan 2: Kesehatan & Medis
    medisData: medisData.map(m => ({
      id: m.id, hewanId: m.hewanId, hewanTag: m.hewan?.tag, hewanNama: m.hewan?.nama,
      hewanKategori: m.hewan?.kategori, farm: m.hewan?.farm?.nama,
      tanggal: m.tanggal.toISOString(), kategori: kelompokMedis(m.kategori),
      diagnosis: m.diagnosis, obat: m.obat, namaDokter: m.namaDokter,
      notes: m.notes,
      tanggalLanjut: m.tanggalLanjut?.toISOString() ?? null,
    })),

    // Laporan 3: Breeding
    breedingData: breedingData.map(r => ({
      id: r.id,
      indukId: r.indukId,
      pejantanId: r.pejantanId,
      indukTag: r.induk?.tag, indukNama: r.induk?.nama, indukBerat: r.induk?.berat,
      pejantanTag: r.pejantan?.tag, pejantanNama: r.pejantan?.nama, pejantanBerat: r.pejantan?.berat,
      tanggalKawin: r.tanggalKawin.toISOString(),
      estimasiLahir: r.estimasiLahir.toISOString(),
      status: r.status, inbreedingWarning: r.inbreedingWarning,
      anakTag: r.anakTag,
      anak: r.anak ? {
        tag: r.anak.tag, nama: r.anak.nama,
        kelamin: r.anak.kelamin, berat: r.anak.berat,
      } : null,
      farm: r.induk?.farm?.nama,
    })),

    // Laporan 4: Pertumbuhan
    pertumbuhanData,
    totals,
  }

  return <LaporanClient data={data} isGlobal={isGlobal} farmName={farmName} farmId={farmId} />
}
