import { prisma } from '@/lib/prisma'
import AdminActivityClient from '@/components/Admin/AdminActivityClient'
import { LABEL_KELOMPOK_MEDIS, kelompokMedis } from '@/lib/kategori-medis'
import { formatTanggalWIB } from '@/lib/tanggal'

export const metadata = { title: 'Activity Log — Admin KostaHub' }

const LABEL_PERAN = { SUPER_ADMIN: 'Super Admin', OWNER: 'Owner', PETUGAS: 'Petugas', DINAS: 'Dinas' }
const LABEL_PERSETUJUAN = { PENDING: 'Menunggu', APPROVED: 'Disetujui', REJECTED: 'Ditolak' }

export default async function ActivityPage() {
  // All 5 queries are independent — run in parallel
  const [recentHewan, recentMedis, recentFarms, recentUsers, recentReproduksi] = await Promise.all([
    // 1. Recent hewan added
    prisma.hewan.findMany({
      take: 30,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, tag: true, nama: true, createdAt: true,
        farm: { select: { id: true, nama: true } },
      },
    }),
    // 2. Recent rekam medis
    prisma.rekamMedis.findMany({
      take: 30,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, tanggal: true, createdAt: true, kategori: true, diagnosis: true,
        hewan: { select: { tag: true, farm: { select: { id: true, nama: true } } } },
      },
    }),
    // 3. Recent farm registrations
    prisma.farm.findMany({
      take: 30,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, nama: true, createdAt: true,
        members: {
          where: { user: { role: 'OWNER' } },
          take: 1,
          select: { user: { select: { name: true } } },
        },
      },
    }),
    // 4. Recent user registrations
    prisma.user.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      where: { deletedAt: null },
      select: {
        id: true, name: true, role: true, createdAt: true, approvalStatus: true,
      },
    }),
    // 5. Recent reproduksi events
    prisma.reproduksi.findMany({
      take: 20,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, status: true, createdAt: true, tanggalKawin: true,
        induk: { select: { tag: true, farm: { select: { id: true, nama: true } } } },
      },
    }),
  ])

  // Build unified activity items
  type ActivityItem = {
    id: string
    type: 'hewan' | 'medis' | 'farm' | 'user' | 'reproduksi'
    title: string
    subtitle: string
    farmId?: string
    farmNama?: string
    timestamp: Date
  }

  const items: ActivityItem[] = [
    ...recentHewan.map((h) => ({
      id: `hewan-${h.id}`,
      type: 'hewan' as const,
      title: `Hewan baru: ${h.nama ?? h.tag}`,
      subtitle: `Tag ${h.tag} ditambahkan ke ${h.farm.nama}`,
      farmId: h.farm.id,
      farmNama: h.farm.nama,
      timestamp: h.createdAt,
    })),
    ...recentMedis.map((m) => ({
      id: `medis-${m.id}`,
      type: 'medis' as const,
      title: `Rekam medis: ${m.diagnosis.slice(0, 40)}${m.diagnosis.length > 40 ? '…' : ''}`,
      subtitle: `Hewan ${m.hewan.tag} di ${m.hewan.farm.nama} — ${LABEL_KELOMPOK_MEDIS[kelompokMedis(m.kategori)]}`,
      farmId: m.hewan.farm.id,
      farmNama: m.hewan.farm.nama,
      timestamp: m.createdAt,
    })),
    ...recentFarms.map((f) => ({
      id: `farm-${f.id}`,
      type: 'farm' as const,
      title: `Farm terdaftar: ${f.nama}`,
      subtitle: `Owner: ${f.members[0]?.user?.name ?? 'Tidak diketahui'}`,
      farmId: f.id,
      farmNama: f.nama,
      timestamp: f.createdAt,
    })),
    ...recentUsers.map((u) => ({
      id: `user-${u.id}`,
      type: 'user' as const,
      title: `Pengguna baru: ${u.name}`,
      subtitle: `Peran: ${LABEL_PERAN[u.role]} — Status: ${LABEL_PERSETUJUAN[u.approvalStatus]}`,
      timestamp: u.createdAt,
    })),
    ...recentReproduksi.map((r) => ({
      id: `repro-${r.id}`,
      type: 'reproduksi' as const,
      title: `Reproduksi ${r.status.toLowerCase()}: Induk ${r.induk.tag}`,
      subtitle: `${r.induk.farm.nama} — Kawin: ${formatTanggalWIB(r.tanggalKawin)}`,
      farmId: r.induk.farm.id,
      farmNama: r.induk.farm.nama,
      timestamp: r.createdAt,
    })),
  ]

  // Sort descending by timestamp, take 100 most recent
  items.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
  const activityItems = items.slice(0, 100).map((i) => ({
    ...i,
    timestamp: i.timestamp.toISOString(),
  }))

  return <AdminActivityClient activities={activityItems} />
}
