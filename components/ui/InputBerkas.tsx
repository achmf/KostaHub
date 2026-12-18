'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { KELAS_KOLOM } from './kelas-kolom'

/** Input file dengan teks Indonesia; teks bawaan browser mengikuti bahasa browser. */
export function InputBerkas({ id, name, accept }: { id: string; name: string; accept: string }) {
  const [berkas, setBerkas] = useState('')
  return (
    <div className={cn(KELAS_KOLOM, 'relative flex items-center gap-3 pl-1.5 focus-within:border-[#C7873E] focus-within:bg-white')}>
      <span className="shrink-0 rounded-lg bg-[rgba(13,20,15,0.08)] px-3 py-1.5 text-[13px] font-medium">Pilih berkas</span>
      <span className="min-w-0 truncate text-[13px] text-[rgba(13,20,15,0.65)]">{berkas || 'Belum ada berkas dipilih'}</span>
      <input
        id={id}
        type="file"
        name={name}
        accept={accept}
        onChange={(e) => setBerkas(e.target.files?.[0]?.name ?? '')}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  )
}
