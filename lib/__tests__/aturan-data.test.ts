import { describe, it, expect } from 'vitest'
import { farmSchema, salahGeojson } from '../validations/farm.schema'
import { hewanSchema } from '../validations/hewan.schema'
import { perkawinanSchema } from '../validations/reproduksi.schema'
import { beratSchema } from '../validations/umum'

const besok = () => new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10)

describe('farm', () => {
  const lolos = (d: object) => farmSchema.safeParse({ nama: 'Koni Farm', ...d }).success
  it('koordinat kosong tidak berubah menjadi 0', () => {
    expect(farmSchema.parse({ nama: 'Koni Farm', lat: '', lng: '' }).lat).toBeUndefined()
  })
  it('batas lintang dan bujur', () => {
    expect(lolos({ lat: '-6.18', lng: '106.12' })).toBe(true)
    expect(lolos({ lat: '-90', lng: '180' })).toBe(true)
    expect(lolos({ lat: '90.1', lng: '0' })).toBe(false)
    expect(lolos({ lat: '0', lng: '-180.1' })).toBe(false)
    expect(lolos({ lat: 'abc' })).toBe(false)
  })
  it('nama berisi spasi saja dan status di luar daftar ditolak', () => {
    expect(lolos({ nama: '     ' })).toBe(false)
    expect(lolos({ status: 'BEBAS' })).toBe(false)
  })
})

describe('area kandang', () => {
  const cincin = [[106.1, -6.1], [106.2, -6.1], [106.2, -6.2], [106.1, -6.1]]
  const poligon = (coordinates: unknown) => JSON.stringify({ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates } })
  it('menerima poligon dari peta', () => {
    expect(salahGeojson(poligon([cincin]))).toBeNull()
    expect(salahGeojson(JSON.stringify({ type: 'Polygon', coordinates: [cincin] }))).toBeNull()
  })
  it.each([
    ['bukan JSON', '{'], ['jenis lain', JSON.stringify({ type: 'Point', coordinates: [106, -6] })], ['hanya punya type', '{"type":"apa saja"}'],
    ['kurang dari 3 titik', poligon([cincin.slice(0, 2)])], ['tidak tertutup', poligon([[...cincin.slice(0, 3), [106.3, -6.3]]])],
    ['koordinat di luar batas', poligon([[[200, 0], [1, 1], [2, 2], [200, 0]]])],
  ])('menolak %s', (_, teks) => expect(salahGeojson(teks)).not.toBeNull())
})

describe('berat', () => {
  const berat = (b: unknown) => beratSchema.safeParse({ hewanId: 'h1', tanggal: '2026-01-01', berat: b })
  it('koma desimal dan batas 100 kg', () => {
    expect(berat('32,5').data?.berat).toBe(32.5)
    expect(berat('100').success).toBe(true)
  })
  it.each(['100,1', '0', '-5', '', 'abc'])('menolak "%s"', (b) => expect(berat(b).success).toBe(false))
})

describe('tanggal kejadian dan perkawinan', () => {
  const hewan = { kelamin: 'BETINA', kategori: 'DARA', tanggalLahir: '2026-01-01' }
  it('tanggal lahir di masa depan ditolak', () => {
    expect(hewanSchema.safeParse(hewan).success).toBe(true)
    expect(hewanSchema.safeParse({ ...hewan, tanggalLahir: besok() }).success).toBe(false)
  })
  it('induk dan pejantan tidak boleh sama', () => {
    const d = { indukId: 'a', pejantanId: 'b', tanggalKawin: '2026-01-01' }
    expect(perkawinanSchema.safeParse(d).success).toBe(true)
    expect(perkawinanSchema.safeParse({ ...d, pejantanId: 'a' }).success).toBe(false)
    expect(perkawinanSchema.safeParse({ ...d, tanggalKawin: '' }).success).toBe(false)
  })
})
