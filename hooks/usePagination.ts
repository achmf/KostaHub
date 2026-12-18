import { useState, useMemo } from 'react'
import { useSearchParams } from 'next/navigation'

// Pencarian dan filter di URL mengembalikan ke halaman pertama; filter lokal dikirim lewat `filter`
export function usePagination<T>(items: T[], perPage = 10, filter = '') {
  const [page, setPage] = useState(0)
  const totalPages = Math.ceil(items.length / perPage)

  const kunci = `${useSearchParams()}|${filter}`
  const [kunciLama, setKunciLama] = useState(kunci)
  const berubah = kunci !== kunciLama
  if (berubah) setKunciLama(kunci)

  // Reset page if items shrink (e.g. after filter change)
  const safePage = berubah ? 0 : Math.min(page, Math.max(0, totalPages - 1))
  if (safePage !== page) setPage(safePage)

  const paged = useMemo(() => {
    const start = safePage * perPage
    return items.slice(start, start + perPage)
  }, [items, safePage, perPage])

  return {
    paged,
    page: safePage,
    totalPages,
    onPrev: () => setPage((p) => Math.max(0, p - 1)),
    onNext: () => setPage((p) => Math.min(totalPages - 1, p + 1)),
    setPage,
  }
}
