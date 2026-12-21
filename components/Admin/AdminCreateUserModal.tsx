'use client'

import { BATAS } from '@/lib/batas-kolom'
import { useEffect, useRef, useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  X, UserPlus, Loader2, CheckCircle2, AlertCircle,
  User, Mail, Phone, Shield,
} from 'lucide-react'
import { createUserByAdmin } from '@/actions/admin'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { InputPassword } from '@/components/ui/InputPassword'
import { createUserSchema } from '@/lib/validations/auth.schema'

const palette = {
  ink: '#0D140F',
  ochre: '#C7873E', ochreText: '#85561C',
  forest: '#1B2A1F',
  moss: '#3F5B3A',
  border: 'rgba(13,20,15,0.10)',
  muted: 'rgba(13,20,15,0.65)',
  bg: '#F2EDE0',
}

const ROLES = [
  { value: 'SUPER_ADMIN', label: 'Super Admin', color: '#B5443B', desc: 'Akses penuh ke seluruh sistem.' },
  { value: 'OWNER',   label: 'Owner',   color: '#85561C', desc: 'Pemilik peternakan, memiliki akses penuh ke sistem farm.' },
  { value: 'PETUGAS', label: 'Petugas', color: '#2C5F8A', desc: 'Staf operasional, input data harian.' },
  { value: 'DINAS',   label: 'Dinas',   color: '#1E78A0', desc: 'Hanya melihat data di panel admin.' },
]

interface Props {
  open: boolean
  onClose: () => void
}

const MAKS: Record<string, number> = { name: BATAS.namaOrang, email: BATAS.email, phone: BATAS.telepon }

function InputField({
  id, label, icon: Icon, type = 'text', placeholder, required, autoComplete, salah,
}: {
  id: string
  label: string
  icon: React.ElementType
  type?: string
  placeholder: string
  required?: boolean
  salah: Record<string, string>
  autoComplete?: string
}) {
  return (
    <div>
      <label
        htmlFor={id}
        style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.muted }}
        className="block mb-1.5"
      >
        {label.toUpperCase()}{required && <span style={{ color: palette.ochreText }}> *</span>}
      </label>
      <div
        className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
        style={{ background: 'rgba(13,20,15,0.03)', border: `1px solid ${palette.border}` }}
      >
        <Icon size={13} style={{ color: palette.muted, flexShrink: 0 }} />
        <input
          id={id}
          name={id}
          maxLength={MAKS[id]}
          type={type}
          placeholder={placeholder}
          required={required}
          autoComplete={autoComplete}
          className="flex-1 min-w-0 bg-transparent outline-none"
          style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink }}
        />
      </div>
      <PesanKolom salah={salah} nama={id} />
    </div>
  )
}

export default function AdminCreateUserModal({ open, onClose }: Props) {
  const formRef = useRef<HTMLFormElement>(null)
  const [isPending, startTransition] = useTransition()
  const [lengkap, setLengkap] = useState(false)
  const validasi = useValidasi((d) => salahPerKolom(createUserSchema.safeParse(d)))
  const [selectedRole, setSelectedRole] = useState('OWNER')
  const [result, setResult] = useState<{ error?: string; success?: boolean } | null>(null)

  function handleClose() {
    if (isPending) return
    setResult(null)
    setSelectedRole('OWNER')
    formRef.current?.reset()
    onClose()
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setResult(null)
    const data = new FormData(e.currentTarget)
    startTransition(async () => {
      const res = await createUserByAdmin(data)
      setResult(res)
      if (res.success) {
        // Auto-close after 1.5s on success
        setTimeout(handleClose, 1500)
      }
    })
  }

  // Kunci scroll halaman & tutup dengan Escape selama modal terbuka
  // (tanpa deps supaya handleClose yang dipakai selalu versi terbaru)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && handleClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  })

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-[200]"
            style={{ background: 'rgba(13,20,15,0.45)', backdropFilter: 'blur(4px)' }}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: 'spring', stiffness: 400, damping: 35 }}
            onClick={(e) => e.target === e.currentTarget && handleClose()}
            className="fixed z-[201] inset-0 flex overflow-y-auto overscroll-contain p-3 sm:p-4"
          >
            <div
              className="m-auto w-full max-w-md rounded-2xl overflow-hidden"
              style={{ background: '#fff', border: `1px solid ${palette.border}`, boxShadow: '0 24px 64px rgba(13,20,15,0.18)' }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4"
                style={{ borderBottom: `1px solid ${palette.border}`, background: 'rgba(13,20,15,0.02)' }}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-8 h-8 rounded-xl flex items-center justify-center"
                    style={{ background: 'rgba(63,91,58,0.12)' }}
                  >
                    <UserPlus size={14} style={{ color: palette.moss }} />
                  </div>
                  <div>
                    <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, fontWeight: 600, color: palette.ink }}>
                      Buat Pengguna Baru
                    </div>
                    <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.1em', color: palette.muted }}>
                      ADMIN · MANAJEMEN PENGGUNA
                    </div>
                  </div>
                </div>
                <button
                  onClick={handleClose}
                  disabled={isPending}
                  aria-label="Tutup"
                  className="cursor-pointer w-10 h-10 -mr-2 sm:mr-0 sm:w-7 sm:h-7 rounded-lg flex items-center justify-center transition-all hover:bg-black/5"
                  style={{ color: palette.muted }}
                >
                  <X size={14} />
                </button>
              </div>

              {/* Form */}
              <form {...validasi.form} ref={formRef} onSubmit={handleSubmit} className="p-5 space-y-4">
                {/* Name + Email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-3">
                  <InputField id="name" salah={validasi.salah} label="Nama Lengkap" icon={User} placeholder="Contoh: Budi Santoso" required autoComplete="off" />
                  <InputField id="email" salah={validasi.salah} label="Email" icon={Mail} type="email" placeholder="nama@email.com" required autoComplete="off" />
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="password"
                    style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.muted }}
                    className="block mb-1.5"
                  >
                    PASSWORD SEMENTARA<span style={{ color: palette.ochreText }}> *</span>
                  </label>
                  <InputPassword id="password" name="password" placeholder="Pengguna menggantinya saat pertama masuk" syarat onLengkap={setLengkap} />
                  <PesanKolom salah={validasi.salah} nama="password" />
                </div>

                {/* Phone */}
                <InputField id="phone" salah={validasi.salah} label="No. Telepon" icon={Phone} type="tel" placeholder="+6281234567890 (opsional)" autoComplete="off" />

                {/* Role */}
                <div>
                  <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.muted, marginBottom: 8 }}>
                    PERAN <span style={{ color: palette.ochreText }}>*</span>
                  </div>
                  <input type="hidden" name="role" value={selectedRole} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {ROLES.map((r) => (
                      <button
                        key={r.value}
                        type="button"
                        onClick={() => setSelectedRole(r.value)}
                        className="cursor-pointer text-left p-3 rounded-xl transition-all"
                        style={{
                          background: selectedRole === r.value ? `${r.color}12` : 'rgba(13,20,15,0.02)',
                          border: `1px solid ${selectedRole === r.value ? r.color : palette.border}`,
                        }}
                      >
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Shield size={10} style={{ color: r.color }} />
                          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, fontWeight: 600, color: r.color }}>
                            {r.label}
                          </span>
                        </div>
                        <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: palette.muted, lineHeight: 1.4 }}>
                          {r.desc}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Feedback */}
                <AnimatePresence>
                  {result && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                      style={{
                        background: result.success ? 'rgba(63,91,58,0.08)' : 'rgba(181,68,59,0.08)',
                        border: `1px solid ${result.success ? 'rgba(63,91,58,0.25)' : 'rgba(181,68,59,0.25)'}`,
                      }}
                    >
                      {result.success ? (
                        <CheckCircle2 size={13} style={{ color: palette.moss, flexShrink: 0 }} />
                      ) : (
                        <AlertCircle size={13} style={{ color: '#B5443B', flexShrink: 0 }} />
                      )}
                      <span style={{
                        fontFamily: "'Inter',sans-serif",
                        fontSize: 12,
                        color: result.success ? palette.moss : '#B5443B',
                      }}>
                        {result.success ? 'Pengguna berhasil dibuat.' : result.error}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Actions */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleClose}
                    disabled={isPending}
                    className="cursor-pointer min-h-10 sm:min-h-0 px-4 py-2 rounded-xl transition-all hover:bg-black/5"
                    style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.muted, border: `1px solid ${palette.border}` }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isPending || !lengkap}
                    className="cursor-pointer flex items-center justify-center gap-1.5 min-h-10 sm:min-h-0 px-5 py-2 rounded-xl transition-all"
                    style={{
                      fontFamily: "'Inter',sans-serif",
                      fontSize: 13,
                      fontWeight: 500,
                      background: isPending ? 'rgba(27,42,31,0.6)' : palette.forest,
                      color: '#F2EDE0',
                      opacity: isPending || !lengkap ? 0.6 : 1,
                    }}
                  >
                    {isPending ? (
                      <><Loader2 size={13} className="animate-spin" /> Membuat...</>
                    ) : (
                      <><UserPlus size={13} /> Buat Pengguna</>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
