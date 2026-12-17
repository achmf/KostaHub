'use client'

import { useState, useTransition } from 'react'
import { updateStaff } from '@/actions/staff'
import { KostaButton, palette } from '@/components/KostaUI'
import { BATAS } from '@/lib/batas-kolom'
import { User, Phone, Lock } from 'lucide-react'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { InputPassword } from '@/components/ui/InputPassword'
import { updateStaffSchema } from '@/lib/validations/auth.schema'

export default function ClientEditStaffForm({ staff }: { staff: any }) {
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()

  const validasi = useValidasi((d) => salahPerKolom(updateStaffSchema(staff.email).safeParse(d)))

  async function handleUpdate(formData: FormData) {
    setError('')
    setSuccess(false)
    startTransition(async () => {
      const result = await updateStaff(staff.id, formData)
      if (result.error) {
        setError(result.error)
      } else {
        setSuccess(true)
      }
    })
  }

  return (
    <form {...validasi.form} action={handleUpdate} className="space-y-4">
      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 text-red-600 text-sm border border-red-100">
          {error}
        </div>
      )}
      {success && (
        <div className="px-4 py-3 rounded-xl bg-green-50 text-green-700 text-sm border border-green-100">
          Profil berhasil diperbarui.
        </div>
      )}

      <div>
        <label className="flex items-center gap-1.5 mb-2 text-xs font-mono tracking-widest text-gray-500">
          <User size={12} />NAMA <span className="text-red-500">*</span>
        </label>
        <input
          name="name" maxLength={BATAS.namaOrang}
          required
          autoComplete="off"
          defaultValue={staff.name}
          className="w-full px-4 py-3 rounded-xl bg-gray-50/50 border text-sm outline-none"
          style={{ borderColor: palette.border }}
        />
        <PesanKolom salah={validasi.salah} nama="name" />
      </div>

      <div>
        <label className="flex items-center gap-1.5 mb-2 text-xs font-mono tracking-widest text-gray-500">
          <Phone size={12} />NO. TELEPON
        </label>
        <input
          name="phone" maxLength={BATAS.telepon}
          type="tel"
          autoComplete="off"
          defaultValue={staff.phone || ''}
          className="w-full px-4 py-3 rounded-xl bg-gray-50/50 border text-sm outline-none"
          style={{ borderColor: palette.border }}
        />
        <PesanKolom salah={validasi.salah} nama="phone" />
      </div>

      <div>
        <label className="flex items-center gap-1.5 mb-2 text-xs font-mono tracking-widest text-gray-500">
          <Lock size={12} />PASSWORD BARU
        </label>
        <InputPassword id="edit-staff-password" name="password" placeholder="Kosongkan jika tidak diubah" syarat identitas={staff} />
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
