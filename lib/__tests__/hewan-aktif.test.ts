import { describe, it, expect } from 'vitest'
import { statusHewan, alasanTidakAktif, validasiTanggalTransaksi } from '../hewan-aktif'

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

describe('validasiTanggalTransaksi', () => {
  const lahir = new Date('2024-01-01T00:00:00+07:00')
  it('hari ini valid', () => {
    expect(validasiTanggalTransaksi(new Date(), lahir)).toBe(true)
  })
  it('besok tidak valid', () => {
    expect(validasiTanggalTransaksi(new Date(Date.now() + 86_400_000 * 1.5), lahir)).toBe(false)
  })
  it('sebelum lahir tidak valid', () => {
    expect(validasiTanggalTransaksi(new Date('2023-12-31T00:00:00+07:00'), lahir)).toBe(false)
  })
})
