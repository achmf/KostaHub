const angka = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })

/** 1234.5 → "1.234,5" */
export const formatAngka = (n: number): string => angka.format(n)

/** 23.5 → "23,5 kg"; belum ditimbang → "—" */
export const formatKg = (n: number | null | undefined): string => (n ? `${angka.format(n)} kg` : '—')
