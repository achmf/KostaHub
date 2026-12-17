'use client'

import { tambahReproduksi, type TambahReproduksiState } from '@/actions/reproduksi'
import Link from 'next/link'
import { hariIniWIB } from '@/lib/tanggal'
import { ArrowLeft, AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react'
import { useActionState, useState, useCallback, useRef } from 'react'
import { KostaButton, KostaSectionLabel, palette } from '@/components/KostaUI'
import { HewanSelector } from '@/components/ui/HewanSelector'
import { DatePickerField } from '@/components/ui/DatePickerField'
import { kirimTanpaReset, panggilAksi } from '@/components/ui/kirim-form'
import { PesanKolom, salahPerKolom, useValidasi } from '@/components/ui/useValidasi'
import { perkawinanSchema } from '@/lib/validations/reproduksi.schema'


const labelStyle: React.CSSProperties = {
  fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em',
  color: 'rgba(13,20,15,0.65)', display: 'block', marginBottom: 8,
}

type HewanOption = { id: string; tag: string; nama: string | null }

type InbreedingWarning = {
  isRisk: boolean
  sharedAncestors: { id: string; tag: string; nama: string | null; kelamin: string }[]
}

export function TambahReproduksiForm({
  indukan,
  pejantan,
  isSuperAdmin = false,
}: {
  indukan: HewanOption[]
  pejantan: HewanOption[]
  isSuperAdmin?: boolean
}) {
  // Peringatan dari server hanya berlaku untuk pasangan yang dikirim
  const [pasanganBerubah, setPasanganBerubah] = useState(false)
  const [state, formAction, isPending] = useActionState(
    async (_: unknown, formData: FormData): Promise<TambahReproduksiState> => {
      setPasanganBerubah(false)
      return await panggilAksi(() => tambahReproduksi(formData))
    },
    null
  )

  const validasi = useValidasi((d) => salahPerKolom(perkawinanSchema.safeParse(d)))
  const [inbreedingWarning, setInbreedingWarning] = useState<InbreedingWarning | null>(null)
  const [gagalMemeriksa, setGagalMemeriksa] = useState(false)
  const [isCheckingInbreeding, setIsCheckingInbreeding] = useState(false)
  const [overrideConfirmed, setOverrideConfirmed] = useState(false)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const selectedIndukId = useRef<string>('')
  const selectedPejantanId = useRef<string>('')

  const checkInbreeding = useCallback(async (indukId: string, pejantanId: string) => {
    if (!indukId || !pejantanId) return

    setIsCheckingInbreeding(true)
    try {
      const res = await fetch('/api/check-inbreeding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ indukId, pejantanId }),
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const hasil = await res.json()
      // Pasangan sudah diganti selagi menunggu jawaban
      if (indukId !== selectedIndukId.current || pejantanId !== selectedPejantanId.current) return
      setInbreedingWarning(hasil)
      setGagalMemeriksa(false)
    } catch {
      // Respons error jangan dianggap "tidak ada risiko"
      setGagalMemeriksa(true)
    } finally {
      setIsCheckingInbreeding(false)
    }
  }, [])

  const handleSelectionChange = useCallback((type: 'induk' | 'pejantan', value: string) => {
    if (type === 'induk') selectedIndukId.current = value
    else selectedPejantanId.current = value
    setPasanganBerubah(true)
    setInbreedingWarning(null)
    setGagalMemeriksa(false)
    setOverrideConfirmed(false)

    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => {
      checkInbreeding(selectedIndukId.current, selectedPejantanId.current)
    }, 500)
  }, [checkInbreeding])

  const warningFromServer = state?.warning && !pasanganBerubah ? state : null
  const sharedAncestors = warningFromServer?.sharedAncestors || inbreedingWarning?.sharedAncestors || []
  const hasRisk = inbreedingWarning?.isRisk || warningFromServer?.warning

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/reproduksi" className="flex w-fit items-center gap-2 min-h-10 mb-4 md:min-h-0 md:mb-8 opacity-70 hover:opacity-100 transition-opacity"
        style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: palette.ink }}>
        <ArrowLeft size={14} /> Kembali ke Reproduksi
      </Link>

      <div className="rounded-3xl overflow-hidden" style={{ background: '#fff', border: `1px solid ${palette.border}` }}>
        {/* Header */}
        <div className="px-5 pt-6 pb-5 sm:px-8 sm:pt-8 sm:pb-6" style={{ background: palette.forest, color: palette.cream }}>
          <KostaSectionLabel>
            <span style={{ color: 'rgba(242,237,224,0.65)' }}>REPRODUKSI · CATAT</span>
          </KostaSectionLabel>
          <h1 className="mt-2" style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(26px, 7vw, 32px)', letterSpacing: '-0.025em', lineHeight: 1.05 }}>
            Catat Perkawinan
          </h1>
          <p className="mt-2 opacity-70" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
            Sistem akan memeriksa potensi kawin sedarah secara otomatis.
          </p>
        </div>

        <form {...validasi.form} onSubmit={kirimTanpaReset(formAction)} className="px-5 py-6 sm:px-8 sm:py-8 space-y-5">
          {state?.error && (
            <div role="alert" className="px-4 py-3 rounded-xl" style={{ background: 'rgba(181,68,59,0.1)', color: '#B5443B', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
              {state.error}
            </div>
          )}
          {/* Pasangan selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="indukId" style={labelStyle}>INDUK BETINA ♀ *</label>
              <HewanSelector
                name="indukId"
                hewanList={indukan}
                onChange={(val) => handleSelectionChange('induk', val)}
                placeholder="— Pilih Indukan —"
                required
              />
              <PesanKolom salah={validasi.salah} nama="indukId" />
            </div>
            <div>
              <label htmlFor="pejantanId" style={labelStyle}>PEJANTAN ♂ *</label>
              <HewanSelector
                name="pejantanId"
                hewanList={pejantan}
                onChange={(val) => handleSelectionChange('pejantan', val)}
                placeholder="— Pilih Pejantan —"
                required
              />
              <PesanKolom salah={validasi.salah} nama="pejantanId" />
            </div>
          </div>

          {/* Tanggal kawin */}
          <div>
            <label htmlFor="tanggalKawin" style={labelStyle}>TANGGAL KAWIN *</label>
            <DatePickerField
              name="tanggalKawin"
              required
              defaultValue={hariIniWIB()}
              disableFuture
              placeholder="Pilih tanggal kawin"
            />
            <PesanKolom salah={validasi.salah} nama="tanggalKawin" />
            <p className="mt-1 opacity-60" style={{ fontFamily: "'Inter',sans-serif", fontSize: 12 }}>
              Estimasi lahir = tanggal kawin + 150 hari.
            </p>
          </div>

          {/* Checking indicator */}
          {isCheckingInbreeding && (
            <div className="flex items-center gap-2 py-2" style={{ color: 'rgba(13,20,15,0.65)', fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
              <div className="animate-spin w-4 h-4 rounded-full border-2" style={{ borderColor: 'rgba(13,20,15,0.15)', borderTopColor: palette.moss }} />
              Memeriksa silsilah…
            </div>
          )}

          {gagalMemeriksa && !isCheckingInbreeding && (
            <div role="alert" className="flex items-start gap-2 py-2.5 px-4 rounded-xl" style={{ background: 'rgba(199,135,62,0.10)', border: '1px solid rgba(199,135,62,0.3)', color: palette.ochreText, fontFamily: "'Inter',sans-serif", fontSize: 13 }}>
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              Gagal memeriksa silsilah. Silsilah diperiksa lagi saat Anda menyimpan.
            </div>
          )}

          {/* Inbreeding Warning Panel */}
          {hasRisk && !isCheckingInbreeding && (
            <div
              className="rounded-2xl p-4 sm:p-5 space-y-4"
              style={{ background: 'rgba(178, 75, 75, 0.05)', border: '1.5px solid rgba(178, 75, 75, 0.15)' }}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} style={{ color: palette.rose, flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontFamily: "'Fraunces',serif", fontSize: 18, color: palette.rose, letterSpacing: '-0.01em' }}>
                    Peringatan: Potensi Kawin Sedarah
                  </div>
                  <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: 'rgba(13,20,15,0.7)', marginTop: 4 }}>
                    Sistem menemukan leluhur yang sama antara indukan dan pejantan yang dipilih.
                    Kawin sedarah dapat menyebabkan cacat genetik pada keturunan.
                  </div>
                </div>
              </div>

              {/* Shared ancestors list */}
              {sharedAncestors.length > 0 && (
                <div>
                  <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: palette.rose, marginBottom: 8 }}>
                    LELUHUR YANG SAMA ({sharedAncestors.length})
                  </div>
                  <div className="space-y-1.5">
                    {sharedAncestors.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg"
                        style={{ background: 'rgba(181,68,59,0.08)', border: '1px solid rgba(181,68,59,0.15)' }}
                      >
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12, color: palette.rose }}>
                          {a.kelamin === 'JANTAN' ? '♂' : '♀'}
                        </span>
                        <span style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, color: palette.rose }}>
                          {a.tag}
                        </span>
                        {a.nama && (
                          <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 12, color: 'rgba(13,20,15,0.65)' }}>
                            — {a.nama}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Override for Super Admin */}
              {isSuperAdmin ? (
                <div className="pt-1">
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={overrideConfirmed}
                      onChange={(e) => setOverrideConfirmed(e.target.checked)}
                      className="mt-0.5 flex-shrink-0"
                      style={{ accentColor: palette.rose, width: 16, height: 16 }}
                    />
                    <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: 'rgba(13,20,15,0.75)', lineHeight: 1.5 }}>
                      Saya memahami risiko genetik dari kawin sedarah dan tetap ingin melanjutkan.
                      Data ini akan dicatat sebagai <strong>kawin sedarah yang disetujui</strong>.
                    </span>
                  </label>
                </div>
              ) : (
                <div className="flex items-center gap-2 pt-1" style={{ color: 'rgba(13,20,15,0.65)', fontFamily: "'Inter',sans-serif", fontSize: 12 }}>
                  <ShieldAlert size={14} style={{ color: palette.rose }} />
                  Hanya Super Admin atau Owner yang dapat melanjutkan perkawinan dengan risiko kawin sedarah.
                </div>
              )}
            </div>
          )}

          {/* No risk indicator */}
          {inbreedingWarning && !inbreedingWarning.isRisk && !isCheckingInbreeding && (
            <div className="flex items-center gap-2 py-2 px-4 rounded-xl" style={{ background: 'rgba(63,122,78,0.08)', border: '1px solid rgba(63,122,78,0.2)' }}>
              <CheckCircle2 size={15} style={{ color: '#3F7A4E' }} />
              <span style={{ fontFamily: "'Inter',sans-serif", fontSize: 13, color: '#3F7A4E' }}>
                Tidak ditemukan risiko kawin sedarah.
              </span>
            </div>
          )}

          {/* Hidden forceSubmit field */}
          <input type="hidden" name="forceSubmit" value={overrideConfirmed ? 'true' : 'false'} />

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row gap-3 pt-2">
            <Link href="/reproduksi">
              <KostaButton variant="outline" type="button" className="w-full sm:w-auto justify-center">Batal</KostaButton>
            </Link>
            <KostaButton
              type="submit"
              disabled={isPending || (!!hasRisk && (!isSuperAdmin || !overrideConfirmed))}
              className="w-full sm:w-auto justify-center"
            >
              {isPending ? 'Menyimpan…' : 'Simpan Perkawinan'}
            </KostaButton>
          </div>
        </form>
      </div>
    </div>
  )
}
