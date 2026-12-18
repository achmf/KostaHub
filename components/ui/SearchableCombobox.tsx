'use client'

import { useState, useRef, useEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronsUpDown, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ComboboxOption {
  value: string
  label: string
  sublabel?: string
}

interface SearchableComboboxProps {
  id?: string
  name: string
  options: ComboboxOption[]
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyText?: string
  className?: string
  required?: boolean
}

export function SearchableCombobox({
  id,
  name,
  options,
  value,
  onChange,
  placeholder = 'Pilih...',
  searchPlaceholder = 'Cari...',
  emptyText = 'Tidak ditemukan.',
  className,
  required
}: SearchableComboboxProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [internalValue, setInternalValue] = useState(value || '')
  const [search, setSearch] = useState('')
  const [aktif, setAktif] = useState(0)
  const daftarId = useId()
  
  const containerRef = useRef<HTMLDivElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)
  
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0 })

  const currentValue = value !== undefined ? value : internalValue

  const updatePosition = () => {
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect()
      setCoords({
        top: rect.bottom,
        left: rect.left,
        width: rect.width
      })
    }
  }

  useEffect(() => {
    if (isOpen) {
      updatePosition()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        containerRef.current && !containerRef.current.contains(target) &&
        dropdownRef.current && !dropdownRef.current.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    const handleScroll = (e: Event) => {
      const target = e.target as Node
      // Ignore scroll if it's inside the dropdown itself
      if (dropdownRef.current && dropdownRef.current.contains(target)) {
        return
      }
      updatePosition()
    }
    
    const handleResize = () => {
      updatePosition()
    }

    document.addEventListener('mousedown', handleClickOutside)
    window.addEventListener('scroll', handleScroll, true) // capture phase to get all scrolls
    window.addEventListener('resize', handleResize)
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      window.removeEventListener('scroll', handleScroll, true)
      window.removeEventListener('resize', handleResize)
    }
  }, [isOpen])

  const filteredOptions = options.filter(o => 
    o.label.toLowerCase().includes(search.toLowerCase()) || 
    (o.sublabel && o.sublabel.toLowerCase().includes(search.toLowerCase()))
  )

  const selectedOption = options.find(o => o.value === currentValue)

  const handleSelect = (val: string) => {
    setInternalValue(val)
    onChange?.(val)
    setSearch('')
    setIsOpen(false)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!isOpen) return setIsOpen(true)
      const berikut = Math.min(Math.max(aktif + (e.key === 'ArrowDown' ? 1 : -1), 0), filteredOptions.length - 1)
      setAktif(berikut)
      dropdownRef.current?.children[berikut]?.scrollIntoView({ block: 'nearest' })
    } else if (e.key === 'Enter' && isOpen) {
      e.preventDefault()
      if (filteredOptions[aktif]) handleSelect(filteredOptions[aktif].value)
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      setIsOpen(false)
    }
  }

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    handleSelect('')
  }

  const renderDropdown = () => (
    <div 
      ref={dropdownRef}
      id={daftarId}
      role="listbox"
      data-slot="select-content"
      className="fixed mt-1 overflow-y-auto overscroll-contain rounded-xl border border-[rgba(13,20,15,0.12)] bg-white shadow-lg p-1"
      style={{ 
        top: coords.top, 
        left: coords.left, 
        width: coords.width, 
        maxHeight: '240px',
        zIndex: 99999,
        visibility: coords.width === 0 ? 'hidden' : 'visible'
      }}
    >
      {filteredOptions.length === 0 ? (
         <div className="py-4 text-center text-[13px] text-gray-500">{emptyText}</div>
      ) : (
         filteredOptions.map((o, i) => (
           <button
             type="button"
             role="option"
             id={`${daftarId}-${i}`}
             aria-selected={currentValue === o.value}
             tabIndex={-1}
             key={o.value}
             onClick={() => handleSelect(o.value)}
             onMouseEnter={() => setAktif(i)}
             className={cn("flex w-full items-center px-2 py-2 text-left cursor-pointer rounded-lg text-[13px] transition-colors", i === aktif && "bg-[rgba(13,20,15,0.06)]")}
           >
             <Check className={cn("mr-2 h-4 w-4 shrink-0", currentValue === o.value ? "opacity-100" : "opacity-0")} />
             <span className="truncate">{o.label} {o.sublabel && <span className="opacity-50 ml-1">({o.sublabel})</span>}</span>
           </button>
         ))
      )}
    </div>
  )

  return (
    <div className="relative w-full" ref={containerRef}>
      <input type="hidden" name={name} value={currentValue} required={required} />
      
      <div 
        className={cn(
          "flex h-[42px] w-full items-center justify-between rounded-[10px] border border-[rgba(13,20,15,0.12)] bg-white px-3 text-[14px] outline-none transition-all shadow-sm cursor-text",
          isOpen ? "border-[#C7873E] ring-4 ring-[rgba(199,135,62,0.12)]" : "hover:bg-[rgba(13,20,15,0.02)]",
          className
        )}
        onClick={() => setIsOpen(true)}
      >
        {currentValue && !isOpen ? (
          <div className="flex-1 flex items-center justify-between min-w-0 pr-2">
             <button type="button" id={id} className="flex-1 h-full truncate text-left cursor-pointer">{selectedOption?.label}</button>
             <button type="button" onClick={handleClear} aria-label="Hapus pilihan" className="text-gray-400 hover:text-[rgba(13,20,15,0.8)] px-1 shrink-0 ml-2">
               <X size={14} />
             </button>
          </div>
        ) : (
          <input
            id={id}
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-controls={daftarId}
            aria-activedescendant={isOpen && filteredOptions[aktif] ? `${daftarId}-${aktif}` : undefined}
            autoFocus={isOpen}
            onKeyDown={handleKeyDown}
            className="w-full bg-transparent outline-none h-full placeholder:text-gray-400" 
            placeholder={currentValue ? selectedOption?.label : (isOpen ? searchPlaceholder : placeholder)} 
            value={search}
            onChange={(e) => { setSearch(e.target.value); setAktif(0); setIsOpen(true); }}
            onFocus={() => setIsOpen(true)}
          />
        )}
        {!currentValue || isOpen ? <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" /> : null}
      </div>

      {isOpen && typeof document !== 'undefined' ? createPortal(renderDropdown(), document.body) : null}
    </div>
  )
}
