'use client'

import { useState, useTransition, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { hariIniWIB } from '@/lib/tanggal'
import { motion, AnimatePresence } from 'framer-motion'
import { X, HandCoins } from 'lucide-react'
import { KostaButton, KostaSectionLabel, palette } from '@/components/KostaUI'
import { catatPenjualan } from '@/actions/penjualan'
import { BATAS } from '@/lib/batas-kolom'
import { DatePickerField } from '@/components/ui/DatePickerField'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { penjualanSchema } from '@/lib/validations/transaksi.schema'

const labelStyle = { fontFamily: "'JetBrains Mono',monospace", fontSize: 10, letterSpacing: '0.15em', color: 'rgba(13,20,15,0.55)', display: 'block', marginBottom: 8 } as const
const inputStyle = {
  background: 'rgba(13,20,15,0.03)',
  border: '1px solid rgba(13,20,15,0.12)',
  fontFamily: "'Inter',sans-serif",
  fontSize: 13,
  borderRadius: 12,
  padding: '10px 14px',
  width: '100%',
  outline: 'none',
  color: palette.ink,
} as const

interface Props {
  hewanId: string
  hewanNama: string
  hewanTag: string
  onClose: () => void
}

export function CatatPenjualanModal({ hewanId, hewanNama, hewanTag, onClose }: Props) {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const validasi = useValidasi((d) => salahPerKolom(penjualanSchema.safeParse(d)))
  const handleSubmit = (formData: FormData) => {
    startTransition(async () => {
      setError(null)
      const result = await catatPenjualan(hewanId, formData)
      if (result && 'error' in result) {
        setError(result.error ?? 'Terjadi kesalahan')
        return
      }
      onClose()
    })
  }

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        style={{ background: 'rgba(13,20,15,0.4)', backdropFilter: 'blur(4px)' }}
        onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ type: 'spring', stiffness: 400, damping: 35 }}
          className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl shadow-2xl"
          style={{ background: '#fff', border: '1px solid rgba(63,91,58,0.25)' }}
        >
          <div className="px-6 pt-6 pb-5" style={{ background: palette.moss, color: '#fff' }}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <KostaSectionLabel style={{ color: 'rgba(255,255,255,0.65)' }}>CATAT PENJUALAN</KostaSectionLabel>
                <div style={{ fontFamily: "'Fraunces',serif", fontSize: 20, lineHeight: 1.1, marginTop: 4 }}>
                  {hewanNama}
                </div>
                <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 10, opacity: 0.65, marginTop: 4 }}>
                  {hewanTag}
                </div>
              </div>
              <button
                onClick={onClose}
                className="cursor-pointer w-8 h-8 flex items-center justify-center rounded-full hover:bg-white/20 transition-colors shrink-0"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          <form {...validasi.form} action={handleSubmit} className="px-6 py-5 space-y-4">
            {error && (
              <div className="px-4 py-3 rounded-xl"
                style={{ background: 'rgba(181,68,59,0.10)', color: '#B5443B', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
                {error}
              </div>
            )}

            <div>
              <label style={labelStyle}>TANGGAL PENJUALAN *</label>
              <DatePickerField name="tanggalJual" required defaultValue={hariIniWIB()} disableFuture placeholder="Pilih tanggal penjualan" />
              <PesanKolom salah={validasi.salah} nama="tanggalJual" />
            </div>

            <div>
              <label style={labelStyle}>HARGA JUAL (RP) *</label>
              <input name="harga" required inputMode="numeric" placeholder="1.500.000" style={inputStyle} />
              <PesanKolom salah={validasi.salah} nama="harga" />
            </div>

            <div>
              <label style={labelStyle}>NAMA PEMBELI *</label>
              <input name="pembeli" maxLength={BATAS.pihak} required style={inputStyle} />
              <PesanKolom salah={validasi.salah} nama="pembeli" />
            </div>

            <div>
              <label style={labelStyle}>KONTAK PEMBELI (OPSIONAL)</label>
              <input name="kontakPembeli" maxLength={BATAS.kontak} placeholder="No. HP / alamat" style={inputStyle} />
              <PesanKolom salah={validasi.salah} nama="kontakPembeli" />
            </div>

            <div>
              <label style={labelStyle}>CATATAN (OPSIONAL)</label>
              <textarea name="catatan" maxLength={BATAS.catatan} rows={3} placeholder="Keterangan tambahan..." style={{ ...inputStyle, resize: 'vertical' }} />
              <PesanKolom salah={validasi.salah} nama="catatan" />
            </div>

            <div className="flex gap-3 pt-2">
              <KostaButton type="button" variant="outline" onClick={onClose} disabled={isPending} className="flex-1 justify-center">
                Batal
              </KostaButton>
              <KostaButton type="submit" disabled={isPending} className="flex-1 justify-center"
                style={{ background: palette.moss, color: '#fff', opacity: isPending ? 0.6 : 1 }}>
                {isPending ? 'Menyimpan…' : 'Catat Penjualan'}
              </KostaButton>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  )
}

/** Tombol pemicu modal, supaya halaman detail (server component) tidak perlu state. */
export function CatatPenjualanButton(props: Omit<Props, 'onClose'>) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <KostaButton variant="outline" onClick={() => setOpen(true)} className="px-3 md:px-4">
        <HandCoins size={14} /> <span>Catat Penjualan</span>
      </KostaButton>
      {open && <CatatPenjualanModal {...props} onClose={() => setOpen(false)} />}
    </>
  )
}
