'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus, Syringe, Dna, Scale, Bell, Check,
  CheckCheck, BellOff, BellRing, RefreshCw, Loader2,
} from 'lucide-react'
import Link from 'next/link'
import type { TipeNotifikasi } from '@prisma/client'
import { TUJUAN_NOTIF } from '@/components/Layout/NotificationDropdown'
import { useNotifikasi } from '@/hooks/useNotifikasi'
import { usePushSubscription } from '@/hooks/usePushSubscription'
import { KostaPageHeader, KostaButton, Badge, palette } from '@/components/KostaUI'
import PaginationControl from '@/components/Admin/PaginationControl'
import { usePagination } from '@/hooks/usePagination'
import { formatTanggalWIB } from '@/lib/tanggal'

const ICONS: Record<string, React.FC<{ size?: number }>> = {
  MEDIS: Syringe,
  LAHIR: Dna,
  BERAT: Scale,
}



const TYPE_LABEL: Record<string, string> = {
  ALL: 'Semua',
  MEDIS: 'Jadwal Medis',
  VAKSIN: 'Vaksinasi',
  LAHIR: 'Kelahiran',
  BERAT: 'Timbang',
  CUSTOM: 'Pengumuman',
}

const FILTER = ['ALL', 'MEDIS', 'LAHIR', 'BERAT', 'CUSTOM'] as const
type FilterType = (typeof FILTER)[number]

export function ClientNotifList() {
  const {
    list, loading, gagal, unreadCount,
    markRead, markAllRead, refetch,
  } = useNotifikasi()
  const push = usePushSubscription()
  const pushOn = push.status === 'subscribed'

  const [filter, setFilter] = useState<FilterType>('ALL')
  const [pendingId, setPendingId] = useState<string | null>(null)

  const filtered = list.filter((n) => filter === 'ALL' || n.type === filter)

  const PER_PAGE = 15
  const { paged, page, totalPages, onPrev, onNext } = usePagination(filtered, PER_PAGE)

  const handleMarkRead = async (id: string) => {
    setPendingId(id)
    await markRead(id)
    setPendingId(null)
  }

  return (
    <>
      <div>
        <KostaPageHeader
          title="Notifikasi Operasional"
          description={
            unreadCount > 0
              ? `${unreadCount} notifikasi belum dibaca — jadwal medis, kelahiran, dan penimbangan.`
              : loading
                ? 'Memuat notifikasi…'
                : gagal
                  ? 'Notifikasi belum bisa dimuat.'
                  : 'Semua notifikasi sudah dibaca. Tidak ada yang perlu tindakan.'
          }
          action={
            <div className="flex items-center gap-2">
              {/* Refresh */}
              <button
                onClick={refetch}
                disabled={loading}
                className="cursor-pointer w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors"
                style={{ border: `1px solid ${palette.border}` }}
                title="Muat ulang"
                aria-label="Muat ulang notifikasi"
              >
                {loading
                  ? <Loader2 size={14} className="animate-spin" style={{ opacity: 0.5 }} />
                  : <RefreshCw size={14} style={{ opacity: 0.6 }} />
                }
              </button>

              {/* Push toggle (disembunyikan jika browser/server tidak mendukung) */}
              {push.status !== 'unsupported' && (
                <button
                  onClick={pushOn ? push.unsubscribe : push.subscribe}
                  disabled={push.busy}
                  aria-pressed={pushOn}
                  className="cursor-pointer w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-colors disabled:opacity-50"
                  style={{
                    border: `1px solid ${palette.border}`,
                    color: pushOn ? palette.moss : 'rgba(13,20,15,0.65)',
                  }}
                  title={pushOn ? 'Matikan notifikasi di perangkat ini' : 'Aktifkan notifikasi di perangkat ini'}
                  aria-label={pushOn ? 'Matikan notifikasi di perangkat ini' : 'Aktifkan notifikasi di perangkat ini'}
                >
                  {pushOn ? <BellRing size={14} /> : <BellOff size={14} />}
                </button>
              )}

              {/* Mark all read */}
              {unreadCount > 0 && (
                <KostaButton variant="outline" onClick={markAllRead}>
                  <CheckCheck size={13} /> Baca Semua
                </KostaButton>
              )}
            </div>
          }
        />

        {/* Izin push diblokir: beri tahu caranya, jangan terus menawarkan */}
        {push.status === 'denied' && (
          <div className="mb-4 flex items-center gap-3 px-4 py-3 rounded-2xl" style={{ border: `1px solid ${palette.border}`, fontFamily: "'Inter',sans-serif", fontSize: 12.5, color: 'rgba(13,20,15,0.7)' }}>
            <BellOff size={14} style={{ flexShrink: 0 }} />
            Notifikasi diblokir browser. Izinkan lewat ikon gembok di samping alamat situs → Notifikasi.
          </div>
        )}

        {/* Push permission banner (hanya jika belum pernah ditanya) */}
        {push.status === 'default' && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 flex flex-wrap items-center gap-3 sm:gap-4 px-4 sm:px-5 py-4 rounded-2xl"
            style={{
              background: 'rgba(63,122,78,0.06)',
              border: '1px solid rgba(63,122,78,0.2)',
            }}
          >
            <BellRing size={16} style={{ color: palette.moss, flexShrink: 0 }} />
            <div className="flex-1 min-w-0">
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, fontWeight: 500 }}>
                Aktifkan notifikasi di perangkat ini
              </div>
              <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, opacity: 0.6, marginTop: 2 }}>
                Pengingat jadwal medis, kelahiran, penimbangan, dan pengumuman tetap masuk ke HP walau aplikasi ditutup.
              </div>
            </div>
            <KostaButton onClick={push.subscribe} disabled={push.busy} className="w-full sm:w-auto justify-center">
              <BellRing size={12} /> Aktifkan
            </KostaButton>
          </motion.div>
        )}

        {/* Filter chips */}
        <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
          {FILTER.map((f) => {
            const count = f === 'ALL' ? list.length : list.filter((n) => n.type === f).length
            const unread = f === 'ALL'
              ? list.filter((n) => !n.isRead).length
              : list.filter((n) => n.type === f && !n.isRead).length
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className="cursor-pointer relative shrink-0 whitespace-nowrap min-h-10 sm:min-h-0 px-4 py-2 rounded-full flex items-center gap-2"
                style={{
                  fontFamily: "'JetBrains Mono',monospace",
                  fontSize: 11,
                  letterSpacing: '0.1em',
                  border: `1px solid ${palette.border}`,
                }}
              >
                {filter === f && (
                  <motion.div
                    layoutId="notif-pill"
                    className="absolute inset-0 rounded-full"
                    style={{ background: palette.ink }}
                  />
                )}
                <span className="relative" style={{ color: filter === f ? palette.cream : palette.ink }}>
                  {TYPE_LABEL[f].toUpperCase()}
                </span>
                <span className="relative" style={{
                  color: filter === f ? 'rgba(242,237,224,0.65)' : 'rgba(13,20,15,0.65)',
                  fontSize: 11,
                }}>
                  {count}
                </span>
                {unread > 0 && (
                  <span
                    className="relative w-1.5 h-1.5 rounded-full"
                    style={{ background: filter === f ? palette.cream : palette.ochre }}
                  />
                )}
              </button>
            )
          })}
        </div>

        {/* List */}
        <div className="space-y-2.5">
          {loading && list.length === 0 && (
            <div className="py-16 flex items-center justify-center gap-3"
              style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, opacity: 0.5 }}>
              <Loader2 size={16} className="animate-spin" />
              Memuat notifikasi...
            </div>
          )}

          {!loading && gagal && (
            <div role="alert" className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-2xl" style={{ background: 'rgba(181,68,59,0.08)', color: '#B5443B', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
              <span className="flex-1 min-w-48">Gagal memuat notifikasi. Periksa koneksi lalu coba lagi.</span>
              <KostaButton variant="outline" onClick={refetch}>Coba lagi</KostaButton>
            </div>
          )}

          {!loading && !gagal && filtered.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="py-16 text-center"
              style={{ fontFamily: "'Fraunces',serif", fontSize: 22, fontStyle: 'italic', color: palette.moss }}
            >
              Tidak ada notifikasi{filter !== 'ALL' ? ` ${TYPE_LABEL[filter]}` : ''}.
            </motion.div>
          )}

          <AnimatePresence>
            {paged.map((n, i) => {
              const Icon = ICONS[n.type] ?? Bell
              const tone = { bg: 'rgba(13,20,15,0.08)', fg: palette.ink }
              const isPending = pendingId === n.id
              const href = TUJUAN_NOTIF[n.type as TipeNotifikasi]
              // Tombol tandai-dibaca tetap di luar Link agar tidak ada interaktif bersarang
              const Isi = href ? Link : 'div'

              return (
                <motion.div
                  key={n.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8, height: 0, marginBottom: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="rounded-2xl p-4 flex items-center gap-3 sm:gap-4 group hover:-translate-y-0.5"
                  style={{
                    background: n.isRead ? 'rgba(255,255,255,0.5)' : '#fff',
                    border: `1px solid ${n.isRead ? palette.border : 'rgba(13,20,15,0.12)'}`,
                    boxShadow: n.isRead ? 'none' : '0 4px 16px rgba(13,20,15,0.06)',
                    opacity: n.isRead ? 0.72 : 1,
                    transition: 'all 0.3s ease',
                  }}
                >
                  {/* Icon */}
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ background: tone.bg, color: tone.fg }}
                  >
                    <Icon size={16} />
                  </div>

                  {/* Content */}
                  <Isi href={href as string} className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="default">
                        {TYPE_LABEL[n.type] ?? n.type}
                      </Badge>
                      {!n.isRead && (
                        <span className="w-1.5 h-1.5 rounded-full" style={{ background: palette.ochre }} />
                      )}
                    </div>
                    <div
                      className="mt-1.5 wrap-anywhere"
                      style={{
                        fontFamily: "'Inter',sans-serif",
                        fontSize: 14,
                        fontWeight: n.isRead ? 400 : 500,
                      }}
                    >
                      {n.title}
                    </div>
                    <div
                      className="mt-0.5 line-clamp-4 sm:line-clamp-2 wrap-anywhere"
                      style={{ fontFamily: "'Inter',sans-serif", fontSize: 12.5, opacity: 0.65 }}
                    >
                      {/* Strip internal ref key from message */}
                      {n.message.replace(/\s*\[ref:[^\]]+\]/g, '')}
                    </div>
                    <div
                      className="mt-1"
                      style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, opacity: 0.45 }}
                    >
                      {formatTanggalWIB(new Date(n.tanggal))}
                    </div>
                  </Isi>

                  {/* Mark read button */}
                  <button
                    onClick={() => handleMarkRead(n.id)}
                    disabled={isPending}
                    className="cursor-pointer w-10 h-10 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 transition-all"
                    title={n.isRead ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
                    aria-label={n.isRead ? 'Tandai belum dibaca' : 'Tandai sudah dibaca'}
                    style={{
                      border: `1px solid ${n.isRead ? palette.border : 'rgba(63,122,78,0.3)'}`,
                      background: n.isRead ? 'transparent' : 'rgba(63,122,78,0.08)',
                      color: n.isRead ? 'rgba(13,20,15,0.65)' : palette.emerald,
                    }}
                  >
                    {isPending
                      ? <Loader2 size={13} className="animate-spin" />
                      : <Check size={13} />
                    }
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>

          {filtered.length > 0 && (
            <PaginationControl
              page={page}
              totalPages={totalPages}
              onPrev={onPrev}
              onNext={onNext}
              totalItems={filtered.length}
              perPage={PER_PAGE}
            />
          )}
        </div>
      </div>
    </>
  )
}
