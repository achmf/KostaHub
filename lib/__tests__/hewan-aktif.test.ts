import { describe, it, expect } from 'vitest'
import { statusHewan, alasanTidakAktif } from '../hewan-aktif'

describe('statusHewan', () => {
  it('AKTIF jika tidak mati dan tidak terjual', () => {
    expect(statusHewan({ kematian: null, penjualan: null })).toBe('AKTIF')
  })
  it('MATI jika ada kematian', () => {
    expect(statusHewan({ kematian: {}, penjualan: null })).toBe('MATI')
  })
  it('TERJUAL jika ada penjualan', () => {
    expect(statusHewan({ kematian: null, penjualan: {} })).toBe('TERJUAL')
  })
  it('MATI menang atas TERJUAL', () => {
    expect(statusHewan({ kematian: {}, penjualan: {} })).toBe('MATI')
  })
})

describe('alasanTidakAktif', () => {
  it('pesan per status', () => {
    expect(alasanTidakAktif('AKTIF')).toBeNull()
    expect(alasanTidakAktif('MATI')).toBe('Hewan sudah tercatat mati')
    expect(alasanTidakAktif('TERJUAL')).toBe('Hewan sudah terjual')
  })
})
