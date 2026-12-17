import { describe, it, expect } from 'vitest'
import { TAG_REGEX, bentukTag, duaDigitTahunWIB, awalanTag, urutBerikutnya } from '../tag-hewan'

describe('bentukTag', () => {
  it('betina lahir 2026, farm 03, urutan 4 -> 26032004', () =>
    expect(bentukTag({ tahun: '26', kodeFarm: '03', kelamin: 'BETINA', urut: 4 })).toBe('26032004'))
  it('jantan memakai digit 1', () =>
    expect(bentukTag({ tahun: '25', kodeFarm: '12', kelamin: 'JANTAN', urut: 17 })).toBe('25121017'))
  it('urutan 1000 memanjang jadi 4 digit tanpa memecah 5 digit pertama', () => {
    const t = bentukTag({ tahun: '26', kodeFarm: '03', kelamin: 'BETINA', urut: 1000 })
    expect(t).toBe('260321000')
    expect(TAG_REGEX.test(t)).toBe(true)
  })
})

describe('TAG_REGEX', () => {
  it.each(['26032004', '260320004', '25121017'])('menerima %s', (t) => expect(TAG_REGEX.test(t)).toBe(true))
  it.each(['KST-03-DR-015', '2603004', '26033004', '26-03-2-004', '2603200', '260320000000'])('menolak %s', (t) =>
    expect(TAG_REGEX.test(t)).toBe(false))
})

describe('duaDigitTahunWIB', () => {
  it('1 Jan 2026 00:00 WIB (= 31 Des 2025 17:00 UTC) tetap 26', () =>
    expect(duaDigitTahunWIB(new Date('2025-12-31T17:00:00Z'))).toBe('26'))
  it('31 Des 2025 23:59 WIB tetap 25', () => expect(duaDigitTahunWIB(new Date('2025-12-31T16:59:00Z'))).toBe('25'))
  it('tahun 2009 ditulis 09', () => expect(duaDigitTahunWIB(new Date('2009-06-01T00:00:00Z'))).toBe('09'))
})

describe('urutBerikutnya', () => {
  const awalan = awalanTag('26', '03')
  it('belum ada hewan -> 1', () => expect(urutBerikutnya([], awalan)).toBe(1))
  it('mengambil urut terbesar dari jantan dan betina sekaligus', () =>
    expect(urutBerikutnya(['26031001', '26032002', '26031007'], awalan)).toBe(8))
  it('mengabaikan tahun lain, farm lain, dan tag format lama', () =>
    expect(urutBerikutnya(['25031009', '26041009', 'KST-03-ID-050', '26032002'], awalan)).toBe(3))
  it('urut 999 -> 1000', () => expect(urutBerikutnya(['26032999'], awalan)).toBe(1000))
})
