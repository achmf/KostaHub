'use client'

import { useTransition } from 'react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { switchFarm } from '@/actions/switchFarm'
import { useToast } from '@/components/ToastProvider'

interface FarmSelectorProps {
  farms: { id: string; nama: string }[]
}

/** Pindah farm aktif di sesi (nama farm yang sedang dibuka sudah tampil di header). */
export default function FarmSelector({ farms }: FarmSelectorProps) {
  const { showToast } = useToast()
  const [pending, startTransition] = useTransition()

  const handleValueChange = (farmId: string | null) => {
    if (!farmId) return
    startTransition(async () => {
      try {
        await switchFarm(farmId)
      } catch (e) {
        if (e instanceof Error && e.message === 'NEXT_REDIRECT') throw e
        showToast({ title: 'Farm belum aktif atau gagal dibuka.', type: 'error' })
      }
    })
  }

  return (
    <Select value={null} onValueChange={handleValueChange} disabled={pending}>
      <SelectTrigger
        size="sm"
        aria-label="Ganti farm"
        className="relative h-9 pl-6 rounded-full border-border/40 bg-white hover:bg-white shadow-none min-w-[130px]"
        style={{
          fontFamily: "'Inter',sans-serif",
          fontSize: 13,
          color: '#0D140F',
        }}
      >
        {/* Ochre dot indicator */}
        <span
          className="absolute left-2.5 w-1.5 h-1.5 rounded-full pointer-events-none shrink-0"
          style={{ background: '#C7873E' }}
        />
        <SelectValue>{() => (pending ? 'Membuka…' : 'Ganti farm')}</SelectValue>
      </SelectTrigger>
      <SelectContent align="end">
        {farms.map((farm) => (
          <SelectItem key={farm.id} value={farm.id}>
            {farm.nama}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
