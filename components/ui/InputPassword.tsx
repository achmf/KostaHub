'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Eye, EyeOff, X } from 'lucide-react'
import { SYARAT_PASSWORD, type IdentitasPassword } from '@/lib/validations/password'

const KELAS = 'w-full rounded-xl border border-[rgba(13,20,15,0.12)] bg-[rgba(13,20,15,0.03)] py-3 pl-4 pr-11 text-sm text-[#0D140F] outline-none focus:border-[#C7873E] focus:bg-white aria-invalid:border-[#B5443B]'

interface Props {
  id: string
  name: string
  placeholder?: string
  autoComplete?: 'new-password' | 'current-password'
  /** Tampilkan daftar syarat password baru di bawah kolom. */
  syarat?: boolean
  /** Nama dan email pemilik akun. Kolom `name` dan `email` di form yang sama didahulukan. */
  identitas?: IdentitasPassword
  /** Dipanggil saat semua syarat terpenuhi atau belum. */
  onLengkap?: (lengkap: boolean) => void
}

/** Kolom password dengan tombol lihat. Tanpa maxLength: password tempelan yang terpotong diam-diam tidak bisa dipakai login. */
export function InputPassword({ id, name, placeholder, autoComplete = 'new-password', syarat, identitas, onLengkap }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [terlihat, setTerlihat] = useState(false)
  const [terpenuhi, setTerpenuhi] = useState<boolean[]>(() => SYARAT_PASSWORD.map(() => false))

  const daftar = SYARAT_PASSWORD.map((s, i) => ({ ...s, ok: terpenuhi[i] }))
  const utama = daftar.filter((s) => s.ringkas)
  // Ditahan sampai syarat utama lengkap supaya tidak berkedip selagi pengguna mengetik
  const pelanggaran = utama.every((s) => s.ok) ? daftar.filter((s) => !s.ringkas && !s.ok) : []

  useEffect(() => {
    const form = input.current?.form
    if (!form || !syarat) return
    const baca = () => {
      const isi = (n: string) => (form.elements.namedItem(n) as HTMLInputElement | null)?.value
      const milik = { name: isi('name') ?? identitas?.name, email: isi('email') ?? identitas?.email }
      const hasil = SYARAT_PASSWORD.map((s) => s.penuhi(input.current?.value ?? '', milik))
      setTerpenuhi(hasil)
      onLengkap?.(hasil.every(Boolean))
    }
    // Event reset terjadi sebelum nilai dikosongkan
    const setelahReset = () => setTimeout(baca)
    form.addEventListener('input', baca)
    form.addEventListener('reset', setelahReset)
    return () => {
      form.removeEventListener('input', baca)
      form.removeEventListener('reset', setelahReset)
    }
  }, [syarat, identitas?.name, identitas?.email, onLengkap])

  return (
    <div style={{ fontFamily: "'Inter',sans-serif" }}>
      <div className="relative">
        <input
          ref={input}
          id={id}
          name={name}
          type={terlihat ? 'text' : 'password'}
          required
          autoComplete={autoComplete}
          placeholder={placeholder}
          aria-details={syarat ? `${id}-syarat` : undefined}
          className={KELAS}
        />
        <button
          type="button"
          onClick={() => setTerlihat((v) => !v)}
          aria-label={terlihat ? 'Sembunyikan password' : 'Tampilkan password'}
          className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center text-[rgba(13,20,15,0.55)] hover:text-[#0D140F]"
        >
          {terlihat ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      {syarat && (
        <div id={`${id}-syarat`} className="mt-2.5 text-[12.5px] leading-snug">
          <ul aria-label="Syarat password" className="grid grid-cols-2 gap-x-4 gap-y-1">
            {utama.map((s) => (
              <li key={s.teks} className="flex items-start gap-2" style={{ color: s.ok ? '#3F5B3A' : 'rgba(13,20,15,0.62)' }}>
                {s.ok ? <Check size={14} className="mt-px shrink-0" /> : <X size={14} className="mt-px shrink-0 opacity-60" />}
                <span>
                  {s.ringkas}
                  <span className="sr-only">{s.ok ? ', terpenuhi' : ', belum terpenuhi'}</span>
                </span>
              </li>
            ))}
          </ul>
          <div role="status" className="text-[#B5443B]">
            {pelanggaran.map((s) => <p key={s.teks} className="mt-1.5">{s.teks}</p>)}
          </div>
        </div>
      )}
    </div>
  )
}
