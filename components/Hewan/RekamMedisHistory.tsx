'use client'

import { useState } from 'react'
import { KostaCard, KostaSectionLabel, Badge, KostaDialog, KostaButton, KostaEmptyState, palette } from '@/components/KostaUI'
import { Calendar, User, Pill, FileText, ImageIcon, Stethoscope } from 'lucide-react'
import Image from 'next/image'
import PaginationControl from '@/components/Admin/PaginationControl'
import { usePagination } from '@/hooks/usePagination'
import { HapusRecordButton } from '@/components/HapusRecordButton'
import { hapusRekamMedis } from '@/actions/medis'
import { formatTanggalWIB } from '@/lib/tanggal'



interface RekamMedis {
  id: string
  tanggal: Date
  diagnosis: string
  obat: string | null
  namaDokter: string | null
  notes: string | null
  fotoUrl: string | null
  tanggalLanjut: Date | null
}

export function RekamMedisHistory({ records, canEdit = false }: { records: RekamMedis[]; canEdit?: boolean }) {
  const [selectedRecord, setSelectedRecord] = useState<RekamMedis | null>(null)

  const PER_PAGE = 5
  const { paged: currentRecords, page, totalPages, onPrev, onNext } = usePagination(records, PER_PAGE)

  if (records.length === 0) {
    return (
      <KostaCard className="p-5 sm:p-6">
        <KostaEmptyState
          title="Belum ada riwayat medis"
          hint="Tambahkan catatan medis pertama untuk hewan ini."
        />
      </KostaCard>
    )
  }

  return (
    <>
      <KostaCard className="p-5 sm:p-6">
        <KostaSectionLabel>RIWAYAT REKAM MEDIS</KostaSectionLabel>
        <div className="mt-4 divide-y" style={{ borderColor: palette.border }}>
          {currentRecords.map((m) => (
            <div 
              key={m.id} 
              className="relative py-4 flex items-start gap-4 hover:bg-black/[0.02] hover:-translate-y-px rounded-xl px-3 -mx-3 transition-all duration-300 group"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-110 transition-transform duration-300"
                style={{ background: 'rgba(199,135,62,0.12)', color: palette.ochreText }}
              >
                <Stethoscope size={16} />
              </div>
              <div className="flex-1 min-w-0 pt-0.5">
                {/* after: memperluas area klik ke seluruh baris */}
                <button type="button" onClick={() => setSelectedRecord(m)} className="block text-left wrap-anywhere cursor-pointer after:absolute after:inset-0 after:rounded-xl" style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, fontWeight: 500, color: palette.ink }}>{m.diagnosis}</button>
                <div className="opacity-60 mt-1 flex items-center gap-2 flex-wrap" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>
                  <span>{formatTanggalWIB(new Date(m.tanggal))}</span>
                  <span>·</span>
                  <span>{m.namaDokter ?? 'Petugas tidak dicatat'}</span>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1.5 shrink-0">

                {m.tanggalLanjut && (
                  <span className="text-[11px] opacity-50 flex items-center gap-1" style={{ fontFamily: "'JetBrains Mono',monospace" }}>
                    <Calendar size={10} /> {formatTanggalWIB(new Date(m.tanggalLanjut))}
                  </span>
                )}
              </div>
              {canEdit && <div className="relative z-10"><HapusRecordButton id={m.id} action={hapusRekamMedis} label="rekam medis" /></div>}
            </div>
          ))}
        </div>
        {records.length > 0 && (
          <div className="mt-6">
            <PaginationControl
              page={page}
              totalPages={totalPages}
              onPrev={onPrev}
              onNext={onNext}
              totalItems={records.length}
              perPage={PER_PAGE}
            />
          </div>
        )}
      </KostaCard>

      <KostaDialog
        isOpen={!!selectedRecord}
        onClose={() => setSelectedRecord(null)}
        title="Detail Rekam Medis"
        maxWidth="2xl"
      >
        {selectedRecord && (
          <div className="space-y-6">
            <div className="flex items-center justify-between border-b pb-4" style={{ borderColor: palette.border }}>
              <div>
                <div style={{ fontFamily: "'Fraunces',serif", fontSize: 24, letterSpacing: '-0.02em', color: palette.ink }}>
                  {selectedRecord.diagnosis}
                </div>
                <div className="opacity-60 flex items-center gap-2 mt-1" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 12 }}>
                  <Calendar size={12} /> {formatTanggalWIB(new Date(selectedRecord.tanggal))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl" style={{ background: 'rgba(13,20,15,0.03)' }}>
                <div className="flex items-center gap-2 opacity-50 mb-1" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.05em' }}>
                  <User size={12} /> PETUGAS
                </div>
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
                  {selectedRecord.namaDokter || 'Tidak ditentukan'}
                </div>
              </div>
              <div className="p-4 rounded-xl" style={{ background: 'rgba(13,20,15,0.03)' }}>
                <div className="flex items-center gap-2 opacity-50 mb-1" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.05em' }}>
                  <Pill size={12} /> OBAT / TINDAKAN
                </div>
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
                  {selectedRecord.obat || 'Tidak ada'}
                </div>
              </div>
            </div>

            {selectedRecord.tanggalLanjut && (
              <div className="p-4 rounded-xl border" style={{ borderColor: palette.border, background: 'rgba(199,135,62,0.05)' }}>
                <div className="flex items-center gap-2 text-ochre mb-1" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.05em', color: palette.ochreText }}>
                  <Calendar size={12} /> JADWAL TINDAK LANJUT
                </div>
                <div style={{ fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
                  {formatTanggalWIB(new Date(selectedRecord.tanggalLanjut))}
                </div>
              </div>
            )}

            {selectedRecord.notes && (
              <div>
                <div className="flex items-center gap-2 opacity-50 mb-2" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.05em' }}>
                  <FileText size={12} /> CATATAN MEDIS
                </div>
                <div className="p-4 rounded-xl border leading-relaxed break-words" style={{ borderColor: palette.border, fontFamily: "'Inter',sans-serif", fontSize: 14 }}>
                  {selectedRecord.notes}
                </div>
              </div>
            )}

            {selectedRecord.fotoUrl && (
              <div>
                <div className="flex items-center gap-2 opacity-50 mb-2" style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.05em' }}>
                  <ImageIcon size={12} /> LAMPIRAN FOTO
                </div>
                <div className="rounded-xl overflow-hidden border" style={{ borderColor: palette.border }}>
                  <Image 
                    src={selectedRecord.fotoUrl} 
                    alt="Foto rekam medis" 
                    width={800} 
                    height={400} 
                    className="w-full h-auto object-cover"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end pt-4">
              <KostaButton variant="outline" onClick={() => setSelectedRecord(null)} className="w-full sm:w-auto justify-center">Tutup</KostaButton>
            </div>
          </div>
        )}
      </KostaDialog>
    </>
  )
}
