/**
 * Format tag hewan (dibuat sistem, tidak diketik): YY FF K NNN, tanpa pemisah.
 *   YY  = 2 digit tahun lahir (WIB)           contoh 26
 *   FF  = 2 digit kode farm yang mencatat      contoh 03
 *   K   = 1 digit kelamin: 1 jantan, 2 betina  contoh 2
 *   NNN = nomor urut hewan kelahiran tahun itu di farm itu, minimal 3 digit
 * Contoh: 26032004 = betina, lahir 2026, farm 03, urutan ke-4.
 * Nomor urut berada di bagian paling belakang, jadi boleh bertambah panjang (1000 dst.)
 * tanpa membuat 5 digit pertama ambigu.
 */
export const TAG_REGEX = /^\d{2}\d{2}[12]\d{3,6}$/

/** shortcut: 2 digit hanya muat 99 farm, lebarkan FF bila farm terdaftar mendekati 99. */
export function kodeFarmTeks(kode: number): string {
  if (kode > 99) throw new Error(`Kode farm ${kode} melebihi 2 digit pada format tag`)
  return String(kode).padStart(2, '0')
}

export type KelaminHewan = 'JANTAN' | 'BETINA'

const WIB_MS = 7 * 60 * 60 * 1000

/** 2 digit tahun menurut kalender WIB, sama dengan yang dipakai pada migrasi data lama. */
export function duaDigitTahunWIB(tanggal: Date): string {
  return String(new Date(tanggal.getTime() + WIB_MS).getUTCFullYear() % 100).padStart(2, '0')
}

export function bentukTag(p: { tahun: string; kodeFarm: string; kelamin: KelaminHewan; urut: number }): string {
  return `${p.tahun}${p.kodeFarm}${p.kelamin === 'JANTAN' ? '1' : '2'}${String(p.urut).padStart(3, '0')}`
}

/** Awalan YYFF: bagian yang sama untuk semua hewan satu farm yang lahir pada tahun yang sama. */
export const awalanTag = (tahun: string, kodeFarm: string) => `${tahun}${kodeFarm}`

/** Nomor urut berikutnya = urut terbesar pada tag berawalan YYFF + 1. Tag yang bukan format ini diabaikan. */
export function urutBerikutnya(tagYangAda: string[], awalan: string): number {
  let maks = 0
  for (const t of tagYangAda) {
    if (!TAG_REGEX.test(t) || !t.startsWith(awalan)) continue
    maks = Math.max(maks, Number(t.slice(awalan.length + 1)))
  }
  return maks + 1
}
