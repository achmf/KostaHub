'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, AlertCircle, Loader2, Lock } from 'lucide-react'
import { changePassword } from '@/actions/profil'
import type { ProfileActionState } from '@/actions/profil'
import { KostaButton, KostaCard, KostaSectionLabel, palette } from '@/components/KostaUI'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { InputPassword } from '@/components/ui/InputPassword'
import { changePasswordSchema } from '@/lib/validations/auth.schema'

const initialState: ProfileActionState = {}

export function ChangePasswordForm({ identitas }: { identitas: { name: string; email: string } }) {
  const [state, formAction, isPending] = useActionState(
    (lama: ProfileActionState, data: FormData): Promise<ProfileActionState> => panggilAksi(() => changePassword(lama, data)),
    initialState,
  )
  const formRef = useRef<HTMLFormElement>(null)
  const [lengkap, setLengkap] = useState(false)
  const validasi = useValidasi((d) => salahPerKolom(changePasswordSchema(identitas).safeParse(d)))

  useEffect(() => {
    if (state.success) formRef.current?.reset()
  }, [state])

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
    >
      <KostaCard>
        <div className="px-6 py-5 border-b" style={{ borderColor: palette.border }}>
          <div className="flex items-center gap-2">
            <Lock size={15} style={{ color: palette.moss }} />
            <div style={{ fontFamily: "'Fraunces',serif", fontSize: 17, color: palette.ink }}>
              Ganti Password
            </div>
          </div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: 'rgba(13,20,15,0.65)', marginTop: 4 }}>
            Masukkan password saat ini untuk mengubah password baru.
          </div>
        </div>

        <form {...validasi.form} ref={formRef} onSubmit={kirimTanpaReset(formAction)} className="px-6 py-5 flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="current-password"><KostaSectionLabel>PASSWORD SAAT INI</KostaSectionLabel></label>
            <InputPassword id="current-password" name="currentPassword" placeholder="Masukkan password lama Anda" autoComplete="current-password" />
            <PesanKolom salah={validasi.salah} nama="currentPassword" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="new-password"><KostaSectionLabel>PASSWORD BARU</KostaSectionLabel></label>
            <InputPassword id="new-password" name="newPassword" syarat identitas={identitas} onLengkap={setLengkap} />
            <PesanKolom salah={validasi.salah} nama="newPassword" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="confirm-password"><KostaSectionLabel>KONFIRMASI PASSWORD BARU</KostaSectionLabel></label>
            <InputPassword id="confirm-password" name="confirmPassword" placeholder="Ulangi password baru" />
            <PesanKolom salah={validasi.salah} nama="confirmPassword" />
          </div>

          {/* Feedback */}
          <AnimatePresence mode="wait">
            {state?.error && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-2 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(181,68,59,0.08)', border: '1px solid rgba(181,68,59,0.2)' }}
                role="alert"
              >
                <AlertCircle size={14} style={{ color: '#B5443B' }} />
                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: '#B5443B' }}>
                  {state.error}
                </span>
              </motion.div>
            )}
            {state?.success && (
              <motion.div
                key="success"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className="flex items-center gap-2 px-4 py-3 rounded-xl"
                style={{ background: 'rgba(63,122,78,0.08)', border: '1px solid rgba(63,122,78,0.2)' }}
                role="status"
              >
                <CheckCircle size={14} style={{ color: '#3F7A4E' }} />
                <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: '#3F7A4E' }}>
                  {state.success}
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <KostaButton type="submit" variant="primary" disabled={isPending || !lengkap} className="self-stretch sm:self-start justify-center">
            {isPending ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
            {isPending ? 'Memproses...' : 'Ubah Password'}
          </KostaButton>
        </form>
      </KostaCard>
    </motion.div>
  )
}
