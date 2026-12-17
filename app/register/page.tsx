'use client'

import { useState } from 'react'
import { registerOwner } from '@/actions/register'
import { motion } from 'framer-motion'
import {
  ArrowUpRight, User, Phone, Mail, Lock, ShieldCheck,
} from 'lucide-react'
import { GoatMark } from '@/components/GoatMark'
import { KostaSpinner } from '@/components/KostaUI'
import { BATAS } from '@/lib/batas-kolom'
import Link from 'next/link'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { InputPassword } from '@/components/ui/InputPassword'
import { registerOwnerSchema } from '@/lib/validations/auth.schema'

const palette = {
  cream: '#F2EDE0',
  forest: '#1B2A1F',
  ink: '#0D140F',
  ochre: '#C7873E', ochreText: '#85561C',
  border: 'rgba(13,20,15,0.12)',
  moss: '#3F5B3A',
  danger: '#B5443B',
}

type IkonProps = React.FC<{ size?: number; style?: React.CSSProperties }>

function LabelKolom({ id, label, icon: Icon, required }: { id: string; label: string; icon: IkonProps; required?: boolean }) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-1.5 mb-2"
      style={{
        fontFamily: "'JetBrains Mono',monospace",
        fontSize: 11,
        letterSpacing: '0.08em',
        color: 'rgba(13,20,15,0.65)',
      }}
    >
      <Icon size={12} style={{ opacity: 0.6 }} />
      {label}
      {required && <span style={{ color: palette.danger }}>*</span>}
    </label>
  )
}

function InputField({
  id, label, icon, type = 'text', name, required = false, placeholder, autoComplete, maxLength,
}: {
  id: string
  label: string
  icon: IkonProps
  type?: string
  name: string
  required?: boolean
  placeholder?: string
  autoComplete?: string
  maxLength?: number
}) {
  return (
    <div>
      <LabelKolom id={id} icon={icon} label={label} required={required} />
      <input
        id={id}
        type={type}
        name={name}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        className="w-full px-4 py-3 rounded-xl transition-all"
        style={{
          background: 'rgba(13,20,15,0.03)',
          border: `1px solid ${palette.border}`,
          fontFamily: "'Inter',sans-serif",
          fontSize: 14,
          color: palette.ink,
          outline: 'none',
        }}
        onFocus={(e) => {
          e.currentTarget.style.borderColor = palette.ochre
          e.currentTarget.style.background = '#fff'
        }}
        onBlur={(e) => {
          e.currentTarget.style.borderColor = palette.border
          e.currentTarget.style.background = 'rgba(13,20,15,0.03)'
        }}
      />
    </div>
  )
}

export default function RegisterPage() {
  const [error, setError]       = useState('')
  const [isPending, setIsPending] = useState(false)

  const [lengkap, setLengkap] = useState(false)
  const validasi = useValidasi((d) => salahPerKolom(registerOwnerSchema.safeParse(d)))

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)

    setIsPending(true)
    setError('')

    const result = await registerOwner(formData)
    // Jika ada error, registerOwner return { error } — jika tidak, redirect otomatis
    if (result?.error) {
      setError(result.error)
      setIsPending(false)
    }
    // Jika sukses, next/navigation redirect() sudah handle — tidak perlu setIsPending(false)
  }

  return (
    <div className="min-h-dvh flex p-4 sm:p-6" style={{ background: palette.cream }}>
      {/* Background waves */}
      <svg
        className="fixed inset-0 w-full h-full pointer-events-none overflow-hidden"
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        style={{ opacity: 0.06 }}
      >
        {[...Array(10)].map((_, i) => (
          <path
            key={i}
            d={`M0 ${10 + i * 9} Q 25 ${8 + i * 9 + (i % 2 ? 5 : -3)}, 50 ${10 + i * 9} T 100 ${10 + i * 9}`}
            stroke={palette.moss}
            strokeWidth="0.4"
            fill="none"
          />
        ))}
      </svg>

      <div className="relative z-10 m-auto w-full max-w-[480px]">
        {/* Brand */}
        <motion.div
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-center gap-2.5 mb-8 justify-center"
          style={{ color: palette.ink }}
        >
          <GoatMark className="w-8 h-8" />
          <span style={{ fontFamily: "'Fraunces',serif", fontWeight: 600, fontSize: 22, letterSpacing: '-0.02em' }}>
            KostaHub
          </span>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl overflow-hidden"
          style={{ background: '#fff', border: `1px solid ${palette.border}` }}
        >
          {/* Header */}
          <div className="p-6 sm:p-8" style={{ background: palette.forest, color: palette.cream }}>
            <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', opacity: 0.6 }}>
              BUAT AKUN OWNER
            </div>
            <h1
              className="mt-3 tracking-[-0.025em]"
              style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(1.6rem, 3.5vw, 2rem)', lineHeight: 1.1, fontWeight: 400 }}
            >
              Mulai kelola{' '}
              <span style={{ fontStyle: 'italic', color: palette.ochreText }}>farm Anda.</span>
            </h1>
            <p className="mt-3 opacity-70" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, lineHeight: 1.5 }}>
              Daftarkan akun, lalu tambahkan farm Anda. Setiap farm akan diverifikasi oleh admin sebelum aktif.
            </p>
          </div>

          {/* Form */}
          <form {...validasi.form} onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-4">
            {/* Error banner */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="px-4 py-3 rounded-xl"
                style={{
                  background: 'rgba(181,68,59,0.10)',
                  border: '1px solid rgba(181,68,59,0.25)',
                  fontFamily: "'Inter',sans-serif",
                  fontSize: 13,
                  color: palette.danger,
                }}
              >
                {error}
              </motion.div>
            )}

            <InputField
              id="reg-name"
              label="NAMA LENGKAP"
              icon={User}
              name="name" maxLength={BATAS.namaOrang}
              autoComplete="name"
              required
              placeholder="John Doe"
            />
            <PesanKolom salah={validasi.salah} nama="name" />
            <InputField
              id="reg-email"
              label="EMAIL"
              icon={Mail}
              type="email"
              name="email" maxLength={BATAS.email}
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
            <PesanKolom salah={validasi.salah} nama="email" />
            <div>
              <LabelKolom id="reg-password" icon={Lock} label="PASSWORD" required />
              <InputPassword id="reg-password" name="password" placeholder="Contoh susunan: dua kata, simbol, dan angka" syarat onLengkap={setLengkap} />
              <PesanKolom salah={validasi.salah} nama="password" />
            </div>
            <div>
              <LabelKolom id="reg-confirm-password" icon={ShieldCheck} label="KONFIRMASI PASSWORD" required />
              <InputPassword id="reg-confirm-password" name="confirmPassword" placeholder="Ulangi password Anda" />
              <PesanKolom salah={validasi.salah} nama="confirmPassword" />
            </div>
            <InputField
              id="reg-phone"
              label="NO. TELEPON"
              icon={Phone}
              type="tel"
              name="phone" maxLength={BATAS.telepon}
              autoComplete="tel"
              placeholder="08xxxxxxxxxx"
            />
            <PesanKolom salah={validasi.salah} nama="phone" />

            {/* Info box */}
            <div
              className="px-4 py-3 rounded-xl"
              style={{
                background: 'rgba(27,42,31,0.05)',
                border: `1px solid rgba(27,42,31,0.1)`,
                fontFamily: "'Inter',sans-serif",
                fontSize: 13,
                color: 'rgba(13,20,15,0.65)',
                lineHeight: 1.6,
              }}
            >
              <span style={{ fontWeight: 500, color: palette.ink }}>Selanjutnya:</span> Setelah akun dibuat, Anda akan diminta mendaftarkan farm Anda. Farm perlu diverifikasi admin sebelum bisa digunakan.
            </div>

            {/* Submit */}
            <button
              id="register-submit"
              type="submit"
              disabled={isPending || !lengkap}
              className="group w-full flex items-center justify-center gap-3 px-6 py-3.5 rounded-full transition-all"
              style={{
                background: isPending || !lengkap ? 'rgba(13,20,15,0.6)' : palette.ink,
                color: palette.cream,
                fontFamily: "'Inter',sans-serif",
                fontSize: 14,
                cursor: isPending || !lengkap ? 'not-allowed' : 'pointer',
              }}
            >
              {isPending ? <KostaSpinner size="sm" color="cream" /> : 'Buat Akun'}
              {!isPending && (
                <span
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-transform group-hover:rotate-45"
                  style={{ background: palette.ochre, color: palette.cream }}
                >
                  <ArrowUpRight size={14} />
                </span>
              )}
            </button>

            {/* Login link */}
            <div className="text-center" style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: 'rgba(13,20,15,0.65)' }}>
              Sudah punya akun?{' '}
              <Link href="/login" className="inline-block py-2.5 sm:py-0" style={{ color: palette.ochreText, fontWeight: 500 }}>
                Masuk
              </Link>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  )
}
