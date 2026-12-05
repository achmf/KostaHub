import { describe, it, expect } from 'vitest'
import { penjualanSchema, pembelianSchema, rupiahOpsional } from '../validations/transaksi.schema'

const jual = { tanggalJual: '2026-05-10', harga: '1.500.000', pembeli: 'Pak Budi' }

describe('penjualanSchema', () => {
  it('parses harga with dot separators', () => {
    const r = penjualanSchema.safeParse(jual)
    expect(r.success && r.data.harga).toBe(1500000)
  })
  it('parses harga with Rp prefix', () => {
    const r = penjualanSchema.safeParse({ ...jual, harga: 'Rp 2.000.000' })
    expect(r.success && r.data.harga).toBe(2000000)
  })
  it.each(['0', '-5', ''])('rejects harga %j', (harga) =>
    expect(penjualanSchema.safeParse({ ...jual, harga }).success).toBe(false))
  it('harga max Int32: 2.147.483.647 lolos, 2.147.483.648 ditolak', () => {
    expect(penjualanSchema.safeParse({ ...jual, harga: '2.147.483.647' }).success).toBe(true)
    const r = penjualanSchema.safeParse({ ...jual, harga: '2.147.483.648' })
    expect(!r.success && r.error.issues[0].message).toBe('Harga terlalu besar')
  })
  it('blank pembeli rejected with message', () => {
    const r = penjualanSchema.safeParse({ ...jual, pembeli: '   ' })
    expect(!r.success && r.error.issues[0].message).toBe('Nama pembeli wajib diisi')
  })
})

describe('pembelianSchema', () => {
  const beli = { tanggalBeli: '2026-05-10', harga: '500000', penjual: 'Pak Joko' }
  it('valid passes', () => expect(pembelianSchema.safeParse(beli).success).toBe(true))
  it('blank penjual rejected', () => {
    const r = pembelianSchema.safeParse({ ...beli, penjual: ' ' })
    expect(!r.success && r.error.issues[0].message).toBe('Nama penjual wajib diisi')
  })
})

describe('rupiahOpsional', () => {
  it('empty string and undefined become undefined', () => {
    expect(rupiahOpsional.parse('')).toBeUndefined()
    expect(rupiahOpsional.parse(undefined)).toBeUndefined()
  })
  it('parses value', () => expect(rupiahOpsional.parse('Rp 1.000')).toBe(1000))
})
