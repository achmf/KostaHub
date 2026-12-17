'use client'

import { useRef, useState } from 'react'

type Data = Record<string, FormDataEntryValue>
type Salah = Record<string, string>
type Hasil = { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }

/** Pesan pertama tiap kolom dari satu hasil Zod. `nama` mengubah path skema menjadi nama input bila berbeda. */
export function salahPerKolom(hasil: Hasil, nama: (path: PropertyKey[]) => string = (p) => String(p[0])): Salah {
  const salah: Salah = {}
  for (const i of hasil.error?.issues ?? []) salah[nama(i.path)] ??= i.message
  return salah
}

/**
 * Mengecek form dengan skema yang sama seperti server sebelum dikirim, lalu menunjuk kolom yang salah.
 * Pakai: <form {...validasi.form}> dan <PesanKolom salah={validasi.salah} nama="berat" />.
 */
export function useValidasi(periksa: (data: Data) => Salah) {
  const [salah, setSalah] = useState<Salah>({})
  const sudahDikirim = useRef(false)

  const cek = (form: HTMLFormElement) => {
    const hasil = periksa(Object.fromEntries(new FormData(form)))
    setSalah(hasil)
    for (const el of Array.from(form.elements) as HTMLInputElement[]) {
      if (!el.name) continue
      if (hasil[el.name]) {
        el.setAttribute('aria-invalid', 'true')
        el.setAttribute('aria-describedby', `salah-${el.name}`)
      } else if (el.getAttribute('aria-describedby') === `salah-${el.name}`) {
        el.removeAttribute('aria-invalid')
        el.removeAttribute('aria-describedby')
      }
    }
    return hasil
  }
  const cekUlang = (e: React.SyntheticEvent<HTMLFormElement>) => {
    if (sudahDikirim.current) cek(e.currentTarget)
  }

  return {
    salah,
    form: {
      noValidate: true,
      // Fase capture: berjalan sebelum onSubmit atau action milik form
      onSubmitCapture: (e: React.FormEvent<HTMLFormElement>) => {
        sudahDikirim.current = true
        const hasil = cek(e.currentTarget)
        const pertama = (Array.from(e.currentTarget.elements) as HTMLInputElement[]).find((el) => el.name && hasil[el.name])
        if (Object.keys(hasil).length === 0) {
          sudahDikirim.current = false
          return
        }
        e.preventDefault()
        e.stopPropagation()
        // Pilihan dan tanggal memakai input tersembunyi; fokus ke tombol pembukanya
        const sasaran = pertama?.type === 'hidden' ? pertama.parentElement?.querySelector('button') : pertama
        sasaran?.focus()
      },
      onInput: cekUlang,
      // Pilihan dan tanggal mengembalikan fokus ke form setelah dipilih
      onFocus: cekUlang,
      onReset: () => {
        sudahDikirim.current = false
        setSalah({})
      },
    },
  }
}

export function PesanKolom({ salah, nama }: { salah: Salah; nama: string }) {
  if (!salah[nama]) return null
  return (
    <p id={`salah-${nama}`} role="alert" className="mt-1.5 text-[12.5px] font-medium text-[#B5443B]" style={{ fontFamily: "'Inter',sans-serif" }}>
      {salah[nama]}
    </p>
  )
}
