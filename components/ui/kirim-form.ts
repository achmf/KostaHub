import { startTransition } from 'react'
import { unstable_rethrow } from 'next/navigation'

/** Menjalankan server action. Koneksi putus menjadi `{ error }`, bukan layar error; redirect() tetap diteruskan. */
export async function panggilAksi<T>(aksi: () => Promise<T>): Promise<T | { error: string }> {
  try {
    const hasil = await aksi()
    // Pesan gagal ada di atas form; di layar kecil letaknya di luar layar saat tombol simpan ditekan
    if (hasil && typeof hasil === 'object' && 'error' in hasil && hasil.error) {
      setTimeout(() => document.querySelector('form [role=alert]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150)
    }
    return hasil
  } catch (e) {
    unstable_rethrow(e)
    return { error: 'Data belum terkirim karena koneksi atau server bermasalah. Coba lagi sebentar lagi.' }
  }
}

/** Dipakai di onSubmit, bukan action=, supaya React tidak mengosongkan isian saat server mengembalikan error. */
export const kirimTanpaReset = (aksi: (data: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  const data = new FormData(e.currentTarget)
  startTransition(() => aksi(data))
}
