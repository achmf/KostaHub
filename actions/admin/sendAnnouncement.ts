'use server'

import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { pushToFarms } from '@/lib/push'
import { revalidatePath } from 'next/cache'
import { BATAS, pesanMaks } from '@/lib/batas-kolom'
import { after } from 'next/server'

async function requireSuperAdmin() {
  const session = await getSession()
  if (!session || session.role !== 'SUPER_ADMIN') {
    throw new Error('Unauthorized')
  }
  return session
}

async function requireAdminOrDinas() {
  const session = await getSession()
  if (!session || (session.role !== 'SUPER_ADMIN' && session.role !== 'DINAS')) {
    throw new Error('Unauthorized')
  }
  return session
}

// ── Send Announcement to all active farms ──────────────────────────────────
export async function sendAnnouncement(data: { title: string; message: string }) {
  await requireSuperAdmin()

  const { title, message } = data
  if (!title?.trim() || !message?.trim()) {
    return { error: 'Judul dan pesan tidak boleh kosong' }
  }
  if (title.length > BATAS.judulNotifikasi) return { error: pesanMaks('Judul', BATAS.judulNotifikasi) }
  if (message.length > BATAS.pesanNotifikasi) return { error: pesanMaks('Pesan', BATAS.pesanNotifikasi) }

  const activeFarms = await prisma.farm.findMany({
    where: { status: 'AKTIF' },
    select: { id: true },
  })

  if (activeFarms.length === 0) {
    return { error: 'Tidak ada farm aktif untuk dikirim pengumuman' }
  }

  // Create one Notifikasi per active farm (type CUSTOM)
  await prisma.notifikasi.createMany({
    data: activeFarms.map((f) => ({
      title,
      message,
      tanggal: new Date(),
      type: 'CUSTOM',
      farmId: f.id,
    })),
  })

  // Push dikirim setelah respons supaya admin tidak menunggu
  after(() =>
    pushToFarms(activeFarms.map((f) => f.id), {
      title: `Pengumuman: ${title}`,
      body: message,
      url: '/notifikasi',
      tag: `pengumuman-${Date.now()}`,
    })
  )

  revalidatePath('/admin/announcements')
  return { success: true, count: activeFarms.length }
}

// ── Get past announcements (CUSTOM type) ────────────────────────────────────
export async function getAnnouncements() {
  await requireAdminOrDinas()

  // Get unique announcements by title+message (since one record per farm)
  const notifs = await prisma.notifikasi.findMany({
    where: { type: 'CUSTOM' },
    orderBy: { createdAt: 'desc' },
    distinct: ['title', 'message', 'createdAt'],
    take: 100,
    select: { title: true, message: true, createdAt: true },
  })

  // Deduplicate by title+message+date
  const seen = new Set<string>()
  return notifs.filter((n) => {
    const key = `${n.title}|${n.message}|${n.createdAt.toDateString()}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).slice(0, 20)
}
