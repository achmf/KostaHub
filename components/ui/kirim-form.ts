import { startTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'

/** Menjalankan server action. Koneksi putus menjadi `{ error }`, bukan layar error; redirect() tetap diteruskan. */
export async function panggilAksi<T>(aksi: () => Promise<T>): Promise<T | { error: string }> {
  try {
    return await aksi()
  } catch (e) {
    unstable_rethrow(e)
    return { error: 'Data belum terkirim. Periksa koneksi internet Anda, lalu coba lagi.' }
  }
}

/** Dipakai di onSubmit, bukan action=, supaya React tidak mengosongkan isian saat server mengembalikan error. */
export const kirimTanpaReset = (aksi: (data: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  const data = new FormData(e.currentTarget)
  startTransition(() => aksi(data))
}
