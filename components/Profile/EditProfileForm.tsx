'use client'

import { useActionState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CheckCircle, AlertCircle, Loader2, Save } from 'lucide-react'
import { updateProfile } from '@/actions/profil'
import type { ProfileActionState } from '@/actions/profil'
import { BATAS } from '@/lib/batas-kolom'
import { KostaButton, KostaCard, KostaSectionLabel, palette } from '@/components/KostaUI'
import { KELAS_KOLOM } from '@/components/ui/kelas-kolom'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { updateProfileSchema } from '@/lib/validations/auth.schema'

const initialState: ProfileActionState = {}

interface EditProfileFormProps {
  name: string
  phone: string | null
}

export function EditProfileForm({ name, phone }: EditProfileFormProps) {
  const [state, formAction, isPending] = useActionState(
    (lama: ProfileActionState, data: FormData): Promise<ProfileActionState> => panggilAksi(() => updateProfile(lama, data)),
    initialState,
  )
  const validasi = useValidasi((d) => salahPerKolom(updateProfileSchema.safeParse(d)))

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
    >
      <KostaCard>
        <div className="px-6 py-5 border-b" style={{ borderColor: palette.border }}>
          <div style={{ fontFamily: "'Fraunces',serif", fontSize: 17, color: palette.ink }}>
            Ubah Profil
          </div>
          <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: 'rgba(13,20,15,0.65)', marginTop: 4 }}>
            Perbarui nama dan nomor telepon Anda.
          </div>
        </div>

        <form {...validasi.form} onSubmit={kirimTanpaReset(formAction)} className="px-6 py-5 flex flex-col gap-5">
          {/* Nama */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-name"><KostaSectionLabel>NAMA LENGKAP</KostaSectionLabel></label>
            <input
              id="profile-name"
              name="name" maxLength={BATAS.namaOrang}
              type="text"
              autoComplete="name"
              defaultValue={name}
              required
              placeholder="Nama lengkap Anda"
              className={KELAS_KOLOM}
            />
            <PesanKolom salah={validasi.salah} nama="name" />
          </div>

          {/* Telepon */}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="profile-phone"><KostaSectionLabel>NOMOR TELEPON</KostaSectionLabel></label>
            <input
              id="profile-phone"
              name="phone" maxLength={BATAS.telepon}
              type="tel"
              autoComplete="tel"
              defaultValue={phone ?? ''}
              placeholder="Contoh: +6281234567890"
              className={KELAS_KOLOM}
            />
            <PesanKolom salah={validasi.salah} nama="phone" />
            <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
              Format: 08xx, +62xx, atau 62xx
            </div>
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
                <AlertCircle size={14} style={{ color: '#B5443B', flexShrink: 0 }} />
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

          <KostaButton type="submit" variant="primary" disabled={isPending} className="self-stretch sm:self-start justify-center">
            {isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            {isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
          </KostaButton>
        </form>
      </KostaCard>
    </motion.div>
  )
}
