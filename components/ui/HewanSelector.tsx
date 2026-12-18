'use client'

import { useState } from 'react'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Check, ChevronsUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { KELAS_KOLOM } from './kelas-kolom'

export interface HewanOption {
  id: string
  tag: string
  nama: string | null
}

interface HewanSelectorProps {
  hewanList: HewanOption[]
  name?: string
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  required?: boolean
  className?: string
  error?: boolean
}

export function HewanSelector({
  hewanList,
  name,
  value,
  onChange,
  placeholder = "— Cari atau Pilih Hewan —",
  required = false,
  className,
  error = false,
}: HewanSelectorProps) {
  const [open, setOpen] = useState(false)
  // Fallback state if it's used uncontrolled
  const [internalValue, setInternalValue] = useState(value || '')
  
  const currentValue = value !== undefined ? value : internalValue
  
  const handleSelect = (val: string) => {
    setInternalValue(val)
    if (onChange) {
      onChange(val)
    }
    setOpen(false)
  }

  const selectedHewan = hewanList.find((h) => h.id === currentValue)

  return (
    <>
      {name && <input type="hidden" name={name} value={currentValue} required={required} />}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={name}
          role="combobox"
          aria-expanded={open}
          className={cn(
            KELAS_KOLOM,
            "flex items-center justify-between focus-visible:ring-2 focus-visible:ring-[#3F5B3A]/40 disabled:cursor-not-allowed disabled:opacity-50",
            !selectedHewan && "text-[rgba(13,20,15,0.6)]",
            error && "border-red-500 focus:ring-red-500",
            className
          )}
        >
          <span className="truncate text-left">
            {selectedHewan
              ? `${selectedHewan.tag}${selectedHewan.nama ? ` — ${selectedHewan.nama}` : ''}`
              : placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        <PopoverContent className="w-(--anchor-width) max-w-[calc(100vw-1.5rem)] p-0 rounded-xl border-border shadow-lg" align="start">
          <Command>
            <CommandInput placeholder="Cari tag atau nama hewan..." className="text-sm h-11" />
            <CommandList>
              <CommandEmpty>Hewan tidak ditemukan.</CommandEmpty>
              <CommandGroup>
                {hewanList.map((h) => (
                  <CommandItem
                    key={h.id}
                    value={`${h.tag} ${h.nama || ''}`}
                    onSelect={() => handleSelect(h.id)}
                    className="rounded-lg my-1 cursor-pointer"
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        currentValue === h.id ? "opacity-100" : "opacity-0"
                      )}
                    />
                    {h.tag}{h.nama ? ` — ${h.nama}` : ''}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  )
}
