'use client'

import { addBeratBadan } from '@/actions/berat'
import Link from 'next/link'
import { hariIniWIB } from '@/lib/tanggal'
import { ArrowLeft } from 'lucide-react'
import { useActionState, useState } from 'react'
import { KostaButton, KostaSectionLabel, palette } from '@/components/KostaUI'
import { DatePickerField } from '@/components/ui/DatePickerField'
import { BATAS } from '@/lib/batas-kolom'
import { KELAS_AREA, KELAS_KOLOM } from '@/components/ui/kelas-kolom'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { HewanSelector } from '@/components/ui/HewanSelector'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { beratSchema } from '@/lib/validations/umum'


const labelStyle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em',
  color: 'rgba(13,20,15,0.65)', display: 'block', marginBottom: 8,
}

type HewanOption = { id: string; tag: string; nama: string | null }

export function TambahBeratForm({ hewanList, defaultHewanId }: { hewanList: HewanOption[], defaultHewanId?: string }) {
  const [state, formAction, isPending] = useActionState(async (_: unknown, formData: FormData) => {
    return await panggilAksi(() => addBeratBadan(formData))
  }, null)

  const [hewanId, setHewanId] = useState(defaultHewanId ?? '')
  const validasi = useValidasi((d) => salahPerKolom(beratSchema.safeParse(d)))
  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/berat" className="flex w-fit items-center gap-2 min-h-10 mb-4 md:min-h-0 md:mb-8 opacity-70 hover:opacity-100 transition-opacity"
        style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink }}>
        <ArrowLeft size={14} /> Kembali ke Berat Badan
      </Link>

      <div className="rounded-3xl overflow-hidden" style={{ background: '#fff', border: `1px solid ${palette.border}` }}>
        <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8 sm:pb-6" style={{ background: palette.forest, color: palette.cream }}>
          <KostaSectionLabel>
            <span style={{ color: 'rgba(242,237,224,0.65)' }}>BERAT BADAN · CATAT</span>
          </KostaSectionLabel>
          <h1 className="mt-2" style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(26px, 7vw, 32px)', letterSpacing: '-0.025em', lineHeight: 1.05 }}>
            Catat Penimbangan
          </h1>
          <p className="mt-2 opacity-70" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
            Catat hasil penimbangan rutin untuk memantau kurva pertumbuhan.
          </p>
        </div>

        <form {...validasi.form} onSubmit={kirimTanpaReset(formAction)} className="px-5 py-6 sm:px-8 sm:py-8 space-y-5">
          {state?.error && (
            <div role="alert" className="px-4 py-3 rounded-xl" style={{ background: 'rgba(181,68,59,0.1)', color: '#B5443B', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
              {state.error}
            </div>
          )}
          
          <div>
            <label htmlFor="hewanId" style={labelStyle}>HEWAN *</label>
            <HewanSelector
              name="hewanId"
              hewanList={hewanList}
              value={hewanId}
              onChange={setHewanId}
              required
            />
            <PesanKolom salah={validasi.salah} nama="hewanId" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tanggal" style={labelStyle}>TANGGAL TIMBANG *</label>
              <DatePickerField
                name="tanggal"
                required
                defaultValue={hariIniWIB()}
                disableFuture
                placeholder="Pilih tanggal timbang"
              />
              <PesanKolom salah={validasi.salah} nama="tanggal" />
            </div>
            <div>
              <label htmlFor="berat" style={labelStyle}>BERAT (KG) *</label>
              <input id="berat" required name="berat" type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" title="Angka, contoh 32,5" placeholder="cth: 32,5" className={KELAS_KOLOM} />
              <PesanKolom salah={validasi.salah} nama="berat" />
            </div>
          </div>

          <div>
            <label htmlFor="catatan" style={labelStyle}>CATATAN (OPSIONAL)</label>
            <textarea id="catatan" name="catatan" maxLength={BATAS.catatan} rows={3} className={KELAS_AREA} placeholder="Catatan tambahan (kondisi fisik, dll)" />
            <PesanKolom salah={validasi.salah} nama="catatan" />
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <Link href="/berat">
              <KostaButton variant="outline" type="button" className="w-full sm:w-auto justify-center">Batal</KostaButton>
            </Link>
            <KostaButton type="submit" disabled={isPending} className="w-full sm:w-auto justify-center">
              {isPending ? 'Menyimpan…' : 'Simpan Penimbangan'}
            </KostaButton>
          </div>
        </form>
      </div>
    </div>
  )
}
