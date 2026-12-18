'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { toast } from 'sonner'

export type NotifikasiItem = {
  id: string
  title: string
  message: string
  tanggal: string
  isRead: boolean
  type: string
  farmId: string | null
}

const POLL_INTERVAL = 60_000 // 60 detik
/** Event window agar badge lonceng di header ikut ter-update saat status baca berubah */
export const NOTIF_BERUBAH = 'kostahub:notifikasi-berubah'

/** null = gagal; pengguna sudah diberi tahu lewat toast */
async function kirimStatusBaca(body: { id: string } | { all: true }) {
  try {
    const res = await fetch('/api/notifikasi/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch {
    toast.error('Gagal mengubah status notifikasi. Periksa koneksi lalu coba lagi.')
    return null
  }
}

export function useNotifikasi() {
  const [list, setList] = useState<NotifikasiItem[]>([])
  const [loading, setLoading] = useState(true)
  const [gagal, setGagal] = useState(false)
  const prevIdsRef = useRef<Set<string>>(new Set())
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchNotifikasi = useCallback(async (showToast = false) => {
    try {
      const res = await fetch('/api/notifikasi')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data: NotifikasiItem[] = await res.json()

      setList(data)
      setGagal(false)

      if (showToast) {
        const newItems = data.filter(
          (n) => !n.isRead && !prevIdsRef.current.has(n.id)
        )
        newItems.forEach((n) => {
          toast(n.title, {
            description: n.message,
            duration: 5000,
            action: { label: 'Lihat', onClick: () => window.location.href = '/notifikasi' },
          })
        })
      }

      prevIdsRef.current = new Set(data.map((n) => n.id))
    } catch (err) {
      console.error('[useNotifikasi] fetch error:', err)
      setGagal(true)
    } finally {
      setLoading(false)
    }
  }, [])

  // Initial fetch + polling
  useEffect(() => {
    fetchNotifikasi(false)
    pollRef.current = setInterval(() => fetchNotifikasi(true), POLL_INTERVAL)
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [fetchNotifikasi])

  const markRead = useCallback(async (id: string) => {
    const data = await kirimStatusBaca({ id })
    if (!data) return
    setList((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: data.isRead } : n))
    )
    window.dispatchEvent(new Event(NOTIF_BERUBAH))
  }, [])

  const markAllRead = useCallback(async () => {
    if (!(await kirimStatusBaca({ all: true }))) return
    setList((prev) => prev.map((n) => ({ ...n, isRead: true })))
    window.dispatchEvent(new Event(NOTIF_BERUBAH))
    toast.success('Semua notifikasi ditandai sudah dibaca')
  }, [])

  const refetch = useCallback(() => {
    setLoading(true)
    return fetchNotifikasi(false)
  }, [fetchNotifikasi])

  const unreadCount = list.filter((n) => !n.isRead).length

  return {
    list,
    loading,
    gagal,
    unreadCount,
    markRead,
    markAllRead,
    refetch,
  }
}
