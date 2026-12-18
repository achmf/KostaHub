import { useEffect, useRef } from 'react'

// Dialog yang sedang terbuka; hanya yang paling atas menanggapi Escape (mis. konfirmasi hapus di atas dialog detail)
const tumpukan: object[] = []

/**
 * Selama dialog terbuka: kunci scroll halaman, tutup dengan Escape, pindahkan fokus ke dialog, lalu kembalikan saat ditutup.
 * Pasang ref hasilnya di elemen role="dialog" bersama tabIndex={-1}.
 */
export function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  const tutup = useRef(onClose)
  useEffect(() => { tutup.current = onClose })

  useEffect(() => {
    if (!open) return
    const milik = {}
    const pemicu = document.activeElement as HTMLElement | null
    tumpukan.push(milik)
    document.body.style.overflow = 'hidden'
    if (!ref.current?.contains(document.activeElement)) ref.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || tumpukan.at(-1) !== milik) return
      // Escape pada pilihan atau kalender yang terbuka cukup menutup pilihan itu, bukan seluruh form
      if (document.querySelector('[data-slot="popover-content"], [data-slot="select-content"]')) return
      tutup.current()
    }
    // Fase capture: dibaca sebelum pilihan yang terbuka menutup dirinya
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      tumpukan.splice(tumpukan.indexOf(milik), 1)
      if (tumpukan.length === 0) document.body.style.overflow = ''
      pemicu?.focus()
    }
  }, [open])

  return ref
}
