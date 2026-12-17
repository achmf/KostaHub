/** Syarat password, dipakai bersama oleh form (daftar syarat) dan server (penolakan). */

export type IdentitasPassword = { name?: string | null; email?: string | null }

const MIN_KARAKTER = 12
/** bcrypt mengabaikan byte setelah ke-72 tanpa peringatan. */
const MAKS_BYTE = 72

const URUTAN = ['0123456789', '1234567890', 'abcdefghijklmnopqrstuvwxyz', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const POTONGAN_URUTAN = URUTAN.flatMap((u) => [u, [...u].reverse().join('')]).flatMap((u) =>
  Array.from({ length: u.length - 3 }, (_, i) => u.slice(i, i + 4)),
)

// shortcut: daftar pendek kata sandi umum, ganti ke daftar password bocor jika aplikasi dipakai luas
const KATA_UMUM = [
  'administrator', 'alhamdulillah', 'peternakan', 'katasandi', 'indonesia', 'bismillah', 'kostahub', 'superman',
  'password', 'passw', 'changeme', 'sunshine', 'princess', 'football', 'baseball', 'iloveyou', 'starwars', 'trustno',
  'whatever', 'petugas', 'kambing', 'rahasia', 'merdeka', 'jakarta', 'bandung', 'persija', 'letmein', 'welcome',
  'default', 'michael', 'charlie', 'qwerty', 'dragon', 'monkey', 'master', 'shadow', 'batman', 'jordan', 'secret',
  'sayang', 'anjing', 'garuda', 'persib', 'ternak', 'kucing', 'admin', 'login', 'guest', 'hello', 'cinta', 'sandi',
  'kosta', 'owner', 'user', 'root', 'test', 'pass', 'love', 'farm', 'abc',
].sort((a, b) => b.length - a.length)

const GANTI: Record<string, string> = { '@': 'a', '4': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', $: 's', '5': 's', '7': 't' }
const kembalikanHuruf = (s: string) => s.replace(/[@431!0$57]/g, (c) => GANTI[c])

/** Password umum = berisi kata umum dan hurufnya nyaris habis bila kata itu dibuang. */
function passwordUmum(pw: string): boolean {
  const inti = pw.toLowerCase().replace(/^[^a-z]+|[^a-z]+$/g, '')
  return [inti, kembalikanHuruf(inti)].some((s) => {
    const huruf = s.replace(/[^a-z]/g, '')
    const sisa = KATA_UMUM.reduce((t, k) => t.replaceAll(k, ''), huruf)
    return sisa !== huruf && sisa.length < 4
  })
}

function memuatIdentitas(pw: string, { name, email }: IdentitasPassword): boolean {
  const nama = (name ?? '').toLowerCase()
  const surat = (email ?? '').toLowerCase()
  const lokal = surat.split('@')[0]
  const terlarang = [
    'kostahub',
    nama.replace(/[^a-z0-9]/g, ''),
    lokal,
    // Kata pendek seperti "Adi" terlalu sering muncul di dalam kata lain
    ...[...nama.split(/[^a-z0-9]+/), ...lokal.split(/[^a-z]+/)].filter((k) => k.length >= 4),
  ].filter((k) => k.length >= 3)
  const kecil = pw.toLowerCase()
  return [kecil, kembalikanHuruf(kecil)].some((s) => terlarang.some((k) => s.includes(k)))
}

/** Syarat dengan `ringkas` selalu tampil di form. Sisanya baru tampil bila dilanggar. */
export const SYARAT_PASSWORD: { teks: string; ringkas?: string; penuhi: (pw: string, identitas: IdentitasPassword) => boolean }[] = [
  {
    teks: `Minimal ${MIN_KARAKTER} karakter, maksimal ${MAKS_BYTE}`,
    ringkas: `${MIN_KARAKTER}–${MAKS_BYTE} karakter`,
    penuhi: (pw) => [...pw].length >= MIN_KARAKTER && new TextEncoder().encode(pw).length <= MAKS_BYTE,
  },
  { teks: 'Ada huruf besar', ringkas: 'Huruf besar', penuhi: (pw) => /[A-Z]/.test(pw) },
  { teks: 'Ada huruf kecil', ringkas: 'Huruf kecil', penuhi: (pw) => /[a-z]/.test(pw) },
  { teks: 'Ada angka', ringkas: 'Angka', penuhi: (pw) => /[0-9]/.test(pw) },
  { teks: 'Ada simbol, misalnya # atau !', ringkas: 'Simbol (# atau !)', penuhi: (pw) => /[^\p{L}\p{N}\s]/u.test(pw) },
  {
    teks: 'Tidak ada karakter sama 3 kali berturut-turut atau urutan seperti 1234, abcd, qwerty',
    penuhi: (pw) => {
      const kecil = pw.toLowerCase()
      return pw !== '' && !/([\s\S])\1\1/u.test(kecil) && !POTONGAN_URUTAN.some((u) => kecil.includes(u))
    },
  },
  { teks: 'Tidak memuat nama, email, atau kata "kostahub"', penuhi: (pw, id) => pw !== '' && !memuatIdentitas(pw, id) },
  { teks: 'Bukan password umum seperti Password123!', penuhi: (pw) => pw !== '' && !passwordUmum(pw) },
]

/** Pesan syarat pertama yang belum terpenuhi, atau null bila password diterima. */
export function salahPassword(pw: string, identitas: IdentitasPassword = {}): string | null {
  const gagal = SYARAT_PASSWORD.find((s) => !s.penuhi(pw, identitas))
  return gagal ? `Password belum memenuhi syarat: ${gagal.teks}` : null
}
