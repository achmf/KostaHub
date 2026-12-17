'use client'

import { useState, useTransition } from 'react'
import { updateStaff } from '@/actions/staff'
import { KostaButton } from '@/components/KostaUI'
import { BATAS } from '@/lib/batas-kolom'
import { User, Phone, Lock } from 'lucide-react'
import { KELAS_KOLOM } from '@/components/ui/kelas-kolom'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { InputPassword } from '@/components/ui/InputPassword'
import { updateStaffSchema } from '@/lib/validations/auth.schema'

export default function ClientEditStaffForm({ staff }: { staff: any }) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const validasi = useValidasi((d) => salahPerKolom(updateStaffSchema(staff.email).safeParse(d)))

  const [versi, setVersi] = useState(0)

  function handleUpdate(formData: FormData) {
    setError('')
    setSuccess(false)
    startTransition(async () => {
      const result = await panggilAksi(() => updateStaff(staff.id, formData))
      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(true)
        setVersi((v) => v + 1) // kosongkan kolom password
      }
    })
  }

  return (
    <form {...validasi.form} onSubmit={kirimTanpaReset(handleUpdate)} className="space-y-4">
      {error && (
        <div role="alert" className="px-4 py-3 rounded-xl bg-[rgba(181,68,59,0.10)] text-[#B5443B] text-sm">
          {error}
        </div>
      )}
      {success && (
        <div role="status" className="px-4 py-3 rounded-xl bg-[rgba(63,122,78,0.10)] text-[#285133] text-sm">
          Profil berhasil diperbarui.
        </div>
      )}

      <div>
        <label htmlFor="edit-staff-name" className="flex items-center gap-1.5 mb-2 text-[11px] font-mono tracking-[0.08em] text-[rgba(13,20,15,0.65)]">
          <User size={12} />NAMA <span className="text-[#B5443B]">*</span>
        </label>
        <input
          id="edit-staff-name" name="name" maxLength={BATAS.namaOrang}
          required
          autoComplete="off"
          defaultValue={staff.name}
          className={KELAS_KOLOM}
        />
        <PesanKolom salah={validasi.salah} nama="name" />
      </div>

      <div>
        <label htmlFor="edit-staff-phone" className="flex items-center gap-1.5 mb-2 text-[11px] font-mono tracking-[0.08em] text-[rgba(13,20,15,0.65)]">
          <Phone size={12} />NO. TELEPON
        </label>
        <input
          id="edit-staff-phone" name="phone" maxLength={BATAS.telepon}
          type="tel"
          autoComplete="off"
          defaultValue={staff.phone || ''}
          className={KELAS_KOLOM}
        />
        <PesanKolom salah={validasi.salah} nama="phone" />
      </div>

      <div>
        <label htmlFor="edit-staff-password" className="flex items-center gap-1.5 mb-2 text-[11px] font-mono tracking-[0.08em] text-[rgba(13,20,15,0.65)]">
          <Lock size={12} />PASSWORD BARU
        </label>
        <InputPassword key={versi} id="edit-staff-password" name="password" placeholder="Kosongkan jika tidak diubah" syarat identitas={staff} />
        <PesanKolom salah={validasi.salah} nama="password" />
        <p className="mt-2 text-[12.5px] text-gray-600">Jika diubah, petugas keluar dari semua perangkat dan diminta membuat password sendiri saat masuk.</p>
      </div>

      <div className="pt-2">
        <KostaButton type="submit" disabled={isPending} className="w-full md:w-auto justify-center">
          {isPending ? 'Menyimpan…' : 'Simpan Perubahan'}
        </KostaButton>
      </div>
    </form>
  )
}
