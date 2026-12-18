'use client'

import { tambahHewan } from '@/actions/hewan'
import { useActionState, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { KostaButton, KostaSectionLabel, palette } from '@/components/KostaUI'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { HewanSelector } from '@/components/ui/HewanSelector'
import { BATAS } from '@/lib/batas-kolom'
import { KELAS_KOLOM } from '@/components/ui/kelas-kolom'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { DatePickerField } from '@/components/ui/DatePickerField'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { hewanSchema } from '@/lib/validations/hewan.schema'
import { pembelianSchema } from '@/lib/validations/transaksi.schema'



const labelStyle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono',monospace",
  fontSize: 11,
  letterSpacing: '0.08em',
  color: 'rgba(13,20,15,0.65)',
  display: 'block',
  marginBottom: 8,
}

interface Props {
  isSuperAdmin: boolean
  farms: { id: string; nama: string }[]
  defaultFarmId: string | null
  semuaHewan?: { id: string; tag: string; nama: string | null; kelamin: string }[]
}

export default function TambahHewanForm({ isSuperAdmin, farms, defaultFarmId, semuaHewan = [] }: Props) {
  const [state, formAction, isPending] = useActionState(async (_: unknown, formData: FormData) => {
    return await panggilAksi(() => tambahHewan(formData))
  }, null)

  const validasi = useValidasi((d) => ({
    ...(isSuperAdmin && !d.farmId ? { farmId: 'Farm harus dipilih' } : {}),
    ...salahPerKolom(hewanSchema.safeParse(d)),
    ...(d.asal === 'BELI'
      ? salahPerKolom(
          pembelianSchema.safeParse({ tanggalBeli: d.tanggalBeli, harga: d.hargaBeli, penjual: d.penjual, catatan: d.catatanBeli }),
          ([k]) => ({ harga: 'hargaBeli', catatan: 'catatanBeli' })[String(k)] ?? String(k),
        )
      : {}),
  }))

  const [farmId, setFarmId] = useState(defaultFarmId || '')
  const [kelamin, setKelamin] = useState('')
  const [kategori, setKategori] = useState('')
  const [bapakId, setBapakId] = useState('')
  const [indukId, setIndukId] = useState('')
  const [asal, setAsal] = useState('LAHIR')

  const KELAMIN_LABELS: Record<string, string> = { JANTAN: '♂ Jantan', BETINA: '♀ Betina' }
  const KATEGORI_LABELS: Record<string, string> = { ANAKAN: 'Anakan', DARA: 'Dara', JANTAN_MUDA: 'Jantan Muda', INDUKAN: 'Indukan', PEJANTAN: 'Pejantan' }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Back nav */}
      <Link
        href="/hewan"
        className="flex items-center gap-2 min-h-10 sm:min-h-0 mb-6 sm:mb-8 opacity-70 hover:opacity-100 transition-opacity"
        style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink }}
      >
        <ArrowLeft size={14} /> Kembali ke Populasi
      </Link>

      <div className="rounded-3xl overflow-hidden" style={{ background: '#fff', border: `1px solid ${palette.border}` }}>
        {/* Header */}
        <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8 sm:pb-6" style={{ background: palette.forest, color: palette.cream }}>
          <KostaSectionLabel>
            <span style={{ color: 'rgba(242,237,224,0.65)' }}>POPULASI · TAMBAH</span>
          </KostaSectionLabel>
          <h1
            className="mt-2"
            style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(26px, 7vw, 32px)', letterSpacing: '-0.025em', lineHeight: 1.05 }}
          >
            Tambah Data Hewan
          </h1>
          <p className="mt-2 opacity-70" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
            Masukkan data kambing baru ke dalam sistem.
          </p>
        </div>

        {/* Form body */}
        <form {...validasi.form} onSubmit={kirimTanpaReset(formAction)} className="px-5 py-6 sm:px-8 sm:py-8 space-y-5">
          {state?.error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl"
              style={{ background: 'rgba(181,68,59,0.10)', color: '#B5443B', fontFamily: "'Inter',sans-serif", fontSize: 13 }}
            >
              {state.error}
            </div>
          )}

          {isSuperAdmin && (
            <div>
              <label htmlFor="farmId" style={labelStyle}>FARM *</label>
              <input type="hidden" name="farmId" value={farmId} />
              <Select value={farmId} onValueChange={(v) => v && setFarmId(v)}>
                <SelectTrigger id="farmId" className={KELAS_KOLOM}>
                  <span className="flex-1 text-left line-clamp-1">{farmId ? farms.find(f => f.id === farmId)?.nama : '— Pilih Farm —'}</span>
                </SelectTrigger>
                <SelectContent>
                  {farms.map((f) => (
                    <SelectItem key={f.id} value={f.id}>{f.nama}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <PesanKolom salah={validasi.salah} nama="farmId" />
            </div>
          )}
          {!isSuperAdmin && defaultFarmId && (
            <input type="hidden" name="farmId" value={defaultFarmId} />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span style={labelStyle}>TAG</span>
              <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, lineHeight: 1.5, color: 'rgba(13,20,15,0.65)' }}>
                Dibuat otomatis: tahun lahir, kode farm, kelamin (1 jantan, 2 betina), nomor urut. Contoh 26032004.
              </p>
            </div>
            <div>
              <label htmlFor="nama" style={labelStyle}>NAMA (OPSIONAL)</label>
              <input id="nama" name="nama" maxLength={BATAS.namaHewan} placeholder="Nama panggilan" autoComplete="off" className={KELAS_KOLOM} />
              <PesanKolom salah={validasi.salah} nama="nama" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="kelamin" style={labelStyle}>JENIS KELAMIN *</label>
              <input type="hidden" name="kelamin" value={kelamin} />
              {/* Note: we omit required prop on native input if using controlled Select, so handle validation in action, or just add required to a hidden text input if needed.
                  But since action already validates, it's fine. */}
              <Select value={kelamin} onValueChange={(v) => v && setKelamin(v as any)}>
                <SelectTrigger id="kelamin" className={KELAS_KOLOM}>
                  <span className="flex-1 text-left line-clamp-1">{KELAMIN_LABELS[kelamin] || '— Pilih Kelamin —'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="JANTAN">♂ Jantan</SelectItem>
                  <SelectItem value="BETINA">♀ Betina</SelectItem>
                </SelectContent>
              </Select>
              <PesanKolom salah={validasi.salah} nama="kelamin" />
            </div>
            <div>
              <label htmlFor="kategori" style={labelStyle}>KATEGORI *</label>
              <input type="hidden" name="kategori" value={kategori} />
              <Select value={kategori} onValueChange={(v) => v && setKategori(v as any)}>
                <SelectTrigger id="kategori" className={KELAS_KOLOM}>
                  <span className="flex-1 text-left line-clamp-1">{KATEGORI_LABELS[kategori] || '— Pilih Kategori —'}</span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANAKAN">Anakan</SelectItem>
                  <SelectItem value="DARA">Dara</SelectItem>
                  <SelectItem value="JANTAN_MUDA">Jantan Muda</SelectItem>
                  <SelectItem value="INDUKAN">Indukan</SelectItem>
                  <SelectItem value="PEJANTAN">Pejantan</SelectItem>
                </SelectContent>
              </Select>
              <PesanKolom salah={validasi.salah} nama="kategori" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tanggalLahir" style={labelStyle}>TANGGAL LAHIR *</label>
              <DatePickerField
                name="tanggalLahir"
                required
                disableFuture
                placeholder="Pilih tanggal lahir"
              />
              <PesanKolom salah={validasi.salah} nama="tanggalLahir" />
            </div>
            <div>
              <label htmlFor="berat" style={labelStyle}>BERAT BADAN (KG)</label>
              <input id="berat" name="berat" type="text" inputMode="decimal" pattern="[0-9]+([.,][0-9]+)?" title="Angka, contoh 32,5" placeholder="0,0" className={KELAS_KOLOM} />
              <PesanKolom salah={validasi.salah} nama="berat" />
            </div>
          </div>

          <div>
            <label htmlFor="hargaTaksiran" style={labelStyle}>HARGA TAKSIRAN (RP, OPSIONAL)</label>
            <input id="hargaTaksiran" name="hargaTaksiran" type="text" inputMode="numeric" placeholder="3.500.000" className={KELAS_KOLOM} />
            <PesanKolom salah={validasi.salah} nama="hargaTaksiran" />
          </div>

          <div className="space-y-4">
            <span id="asal-hewan" style={labelStyle}>ASAL HEWAN</span>
            <div role="radiogroup" aria-labelledby="asal-hewan" className="flex gap-6" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
              <label className="flex items-center gap-2">
                <input type="radio" name="asal" value="LAHIR" checked={asal === 'LAHIR'} onChange={() => setAsal('LAHIR')} /> Lahir di farm
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="asal" value="BELI" checked={asal === 'BELI'} onChange={() => setAsal('BELI')} /> Dibeli
              </label>
            </div>
            {asal === 'BELI' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tanggalBeli" style={labelStyle}>TANGGAL BELI *</label>
                  <DatePickerField name="tanggalBeli" required disableFuture placeholder="Pilih tanggal beli" />
                  <PesanKolom salah={validasi.salah} nama="tanggalBeli" />
                </div>
                <div>
                  <label htmlFor="hargaBeli" style={labelStyle}>HARGA BELI (RP) *</label>
                  <input id="hargaBeli" required name="hargaBeli" type="text" inputMode="numeric" placeholder="3.500.000" className={KELAS_KOLOM} />
                  <PesanKolom salah={validasi.salah} nama="hargaBeli" />
                </div>
                <div>
                  <label htmlFor="penjual" style={labelStyle}>PENJUAL *</label>
                  <input id="penjual" required name="penjual" maxLength={BATAS.pihak} autoComplete="off" className={KELAS_KOLOM} />
                  <PesanKolom salah={validasi.salah} nama="penjual" />
                </div>
                <div>
                  <label htmlFor="catatanBeli" style={labelStyle}>CATATAN</label>
                  <input id="catatanBeli" name="catatanBeli" maxLength={BATAS.catatan} autoComplete="off" className={KELAS_KOLOM} />
                  <PesanKolom salah={validasi.salah} nama="catatanBeli" />
                </div>
              </div>
            )}
          </div>

          {/* ASAL USUL / Silsilah */}
          {semuaHewan.length > 0 && (
            <div
              className="space-y-4 pt-2 pb-1"
              style={{ borderTop: `1px solid ${palette.border}` }}
            >
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)', paddingTop: 12 }}>
                ASAL USUL (OPSIONAL)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="bapakId" style={labelStyle}>JANTAN ♂</label>
                  <HewanSelector
                    name="bapakId"
                    value={bapakId}
                    onChange={(v) => setBapakId(v)}
                    hewanList={[{id: '', tag: '— Tidak diketahui —', nama: null}, ...semuaHewan.filter((h) => h.kelamin === 'JANTAN')]}
                    placeholder="— Tidak diketahui —"
                  />
                </div>
                <div>
                  <label htmlFor="indukId" style={labelStyle}>INDUK ♀</label>
                  <HewanSelector
                    name="indukId"
                    value={indukId}
                    onChange={(v) => setIndukId(v)}
                    hewanList={[{id: '', tag: '— Tidak diketahui —', nama: null}, ...semuaHewan.filter((h) => h.kelamin === 'BETINA')]}
                    placeholder="— Tidak diketahui —"
                  />
                </div>
              </div>
              <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)', marginTop: -8 }}>
                Data silsilah digunakan untuk deteksi potensi kawin sedarah di fitur reproduksi.
              </p>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <Link href="/hewan" className="sm:flex-1">
              <KostaButton variant="outline" type="button" className="w-full justify-center">
                Batal
              </KostaButton>
            </Link>
            <KostaButton type="submit" disabled={isPending} className="w-full sm:flex-1 justify-center">
              {isPending ? 'Menyimpan…' : 'Simpan Data'}
            </KostaButton>
          </div>
        </form>
      </div>
    </div>
  )
}
