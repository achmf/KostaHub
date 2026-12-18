import { describe, it, expect } from 'vitest'
import { formatAngka, formatKg } from '../format'
import { kelompokMedis } from '../kategori-medis'

describe('format angka Indonesia', () => {
  it('memakai koma desimal dan titik ribuan', () => expect(formatAngka(1234.56)).toBe('1.234,6'))
  it('berat kosong tanpa satuan', () => {
    expect(formatKg(23.5)).toBe('23,5 kg')
    expect(formatKg(null)).toBe('—')
  })
})

describe('kelompokMedis', () => {
  it('kategori rinci dari form masuk ke kelompok laporan', () => {
    expect(kelompokMedis('PENGOBATAN_INFEKSI')).toBe('PENGOBATAN')
    expect(kelompokMedis('PEMERIKSAAN_RUTIN')).toBe('PEMERIKSAAN')
    expect(kelompokMedis('PARTUS')).toBe('LAINNYA')
  })
})
