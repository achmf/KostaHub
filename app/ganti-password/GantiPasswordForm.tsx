'use client'

import { useActionState, useState } from 'react'
import { buatPasswordBaru, type ProfileActionState } from '@/actions/profil'
import { logout } from '@/actions/auth'
import { KostaButton, KostaSectionLabel } from '@/components/KostaUI'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { InputPassword } from '@/components/ui/InputPassword'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { passwordBaruSchema } from '@/lib/validations/auth.schema'

export default function GantiPasswordForm({ identitas }: { identitas: { name: string; email: string } }) {
  const [state, formAction, isPending] = useActionState(
    (lama: ProfileActionState, data: FormData) => panggilAksi(() => buatPasswordBaru(lama, data)),
    {},
  )
  const [lengkap, setLengkap] = useState(false)
  const validasi = useValidasi((d) => salahPerKolom(passwordBaruSchema(identitas).safeParse(d)))

  return (
    <div className="p-6 sm:p-8" style={{ fontFamily: "'Inter',sans-serif" }}>
      <form {...validasi.form} onSubmit={kirimTanpaReset(formAction)} className="space-y-5">
        {state.error && (
          <div role="alert" className="px-4 py-3 rounded-xl text-[13px] text-[#B5443B] bg-[rgba(181,68,59,0.10)] border border-[rgba(181,68,59,0.25)]">
            {state.error}
          </div>
        )}
        {/* Memberi tahu pengelola password di browser akun mana yang diganti */}
        <input type="text" name="username" autoComplete="username" value={identitas.email} readOnly hidden />
        <div>
          <label htmlFor="password-baru" className="block mb-2"><KostaSectionLabel>PASSWORD BARU</KostaSectionLabel></label>
          <InputPassword id="password-baru" name="newPassword" syarat identitas={identitas} onLengkap={setLengkap} />
          <PesanKolom salah={validasi.salah} nama="newPassword" />
        </div>
        <div>
          <label htmlFor="password-konfirmasi" className="block mb-2"><KostaSectionLabel>KONFIRMASI PASSWORD BARU</KostaSectionLabel></label>
          <InputPassword id="password-konfirmasi" name="confirmPassword" placeholder="Ketik ulang password baru" />
          <PesanKolom salah={validasi.salah} nama="confirmPassword" />
        </div>
        <KostaButton type="submit" disabled={isPending || !lengkap} className="w-full justify-center">
          {isPending ? 'Menyimpan…' : 'Simpan dan Lanjutkan'}
        </KostaButton>
      </form>
      <form action={logout} className="mt-4 text-center">
        <button type="submit" className="cursor-pointer min-h-11 px-4 text-[13px] text-[rgba(13,20,15,0.62)] underline-offset-4 hover:underline">
          Keluar
        </button>
      </form>
    </div>
  )
}
