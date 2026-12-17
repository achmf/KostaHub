'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import AddFarmModal from '@/components/Admin/AddFarmModal'
import { palette } from '@/components/KostaUI'

export default function AdminFarmsHeader({ 
  canCreate = true,
  owners = [] 
}: { 
  canCreate?: boolean
  owners?: { id: string; name: string; email: string }[]
}) {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  return (
    <>
      <div className="mb-8 flex items-start sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 11, letterSpacing: '0.08em', color: 'rgba(13,20,15,0.65)', marginBottom: 8 }}>
            MANAJEMEN FARM
          </div>
          <h1 style={{ fontFamily: "'Fraunces',serif", fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 400, letterSpacing: '-0.025em' }}>
            Semua <span style={{ fontStyle: 'italic', color: palette.ochreText }}>Farm</span>
          </h1>
          <p style={{ fontFamily: "'Inter',sans-serif", fontSize: 14, color: 'rgba(13,20,15,0.65)', marginTop: 4 }}>
            Daftar semua peternakan yang terdaftar di sistem.
          </p>
        </div>
        
        {canCreate && (
          <button
            onClick={() => setIsAddModalOpen(true)}
            aria-label="Tambah Farm"
            className="shrink-0 flex items-center justify-center gap-2 min-w-10 min-h-10 px-3 md:px-4 py-2.5 rounded-xl transition-all hover:-translate-y-0.5 active:translate-y-0"
            style={{
              background: palette.forest,
              color: palette.cream,
              fontFamily: "'Inter',sans-serif",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            <Plus size={16} className="md:w-[16px] md:h-[16px]" />
            <span>Tambah<span className="hidden sm:inline"> Farm</span></span>
          </button>
        )}
      </div>

      <AddFarmModal open={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} owners={owners} />
    </>
  )
}
