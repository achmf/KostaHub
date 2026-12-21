import { readFileSync } from 'node:fs'
import { describe, it, expect } from 'vitest'
import { BATAS } from '../batas-kolom'
import { registerOwnerSchema, teleponSchema, updateStaffSchema } from '../validations/auth.schema'
import { farmSchema } from '../validations/farm.schema'
import { hewanSchema } from '../validations/hewan.schema'
import { medisSchema } from '../validations/medis.schema'
import { pembelianSchema, penjualanSchema } from '../validations/transaksi.schema'

const skema = readFileSync('prisma/schema.prisma', 'utf8')
const ukuran = (model: string, kolom: string) => {
  const isi = skema.match(new RegExp(`model ${model} \\{([\\s\\S]*?)\\n\\}`))![1]
  return Number(isi.match(new RegExp(`^\\s+${kolom}\\s.*@db\\.VarChar\\((\\d+)\\)`, 'm'))?.[1])
}

describe('ukuran kolom database sama dengan batas aplikasi', () => {
  it.each([
    ['User', 'name', 'namaOrang'], ['User', 'email', 'email'], ['User', 'password', 'hashPassword'],
    ['User', 'phone', 'telepon'], ['User', 'rejectionReason', 'alasanTolak'],
    ['PushSubscription', 'endpoint', 'endpointPush'], ['PushSubscription', 'p256dh', 'kunciP256dh'], ['PushSubscription', 'auth', 'kunciAuth'],
    ['Farm', 'nama', 'namaFarm'], ['Farm', 'alamat', 'alamat'], ['Farm', 'deskripsi', 'deskripsi'],
    ['Farm', 'geojson', 'geojson'], ['Farm', 'sertifikatUrl', 'urlSertifikat'], ['Farm', 'rejectionReason', 'alasanTolak'],
    ['Hewan', 'tag', 'tag'], ['Hewan', 'nama', 'namaHewan'], ['Hewan', 'fotoUrl', 'urlFoto'], ['RekamMedis', 'fotoUrl', 'urlFoto'],
    ['RekamMedis', 'diagnosis', 'diagnosis'], ['RekamMedis', 'obat', 'obat'], ['RekamMedis', 'namaDokter', 'namaDokter'], ['RekamMedis', 'notes', 'catatanMedis'],
    ['Reproduksi', 'anakTag', 'anakTag'], ['TransferHewan', 'alasan', 'alasanTransfer'],
    ['BeratBadan', 'catatan', 'catatan'], ['KematianHewan', 'catatan', 'catatan'],
    ['Notifikasi', 'title', 'judulNotifikasi'], ['Notifikasi', 'message', 'pesanNotifikasi'], ['Notifikasi', 'refKey', 'refKey'],
    ['PenjualanHewan', 'pembeli', 'pihak'], ['PenjualanHewan', 'kontakPembeli', 'telepon'], ['PenjualanHewan', 'catatan', 'catatan'],
    ['PembelianHewan', 'penjual', 'pihak'], ['PembelianHewan', 'catatan', 'catatan'],
  ] as const)('%s.%s', (model, kolom, kunci) => expect(ukuran(model, kolom)).toBe(BATAS[kunci]))

  it('kolom buatan sistem sepanjang nilai terpanjang yang dibentuk aplikasi', () => {
    const uuid = '123e4567-e89b-42d3-a456-426614174000'
    expect(`/api/files/hewan/${uuid}/${uuid}.webp`).toHaveLength(BATAS.urlFoto)
    expect(`/api/files/sertifikat/${uuid}.webp`).toHaveLength(BATAS.urlSertifikat)
    expect(`BERAT-${uuid}-2026-12`).toHaveLength(BATAS.refKey)
    expect(Array(3).fill('x'.repeat(BATAS.tag)).join(', ')).toHaveLength(BATAS.anakTag)
  })

  it('tag RFID 64 karakter, sama dengan batas di actions/rfid.ts', () => expect(ukuran('TagRfid', 'rfidUid')).toBe(64))

  it('semua kolom id dan foreign key 36 karakter', () => {
    const id = [...skema.matchAll(/^\s+(id|\w+Id)\s+String.*$/gm)]
    expect(id.length).toBeGreaterThan(20)
    for (const [baris] of id) expect(baris).toContain('@db.VarChar(36)')
  })
})

describe('validasi menolak teks yang melebihi kolom', () => {
  const x = (n: number) => 'x'.repeat(n)
  const akun = { name: 'Budi Santoso', email: 'budi@contoh.id', password: 'Kandang#Serang27', confirmPassword: 'Kandang#Serang27' }
  it('nama akun', () => {
    expect(registerOwnerSchema.safeParse({ ...akun, name: x(100) }).success).toBe(true)
    expect(registerOwnerSchema.safeParse({ ...akun, name: x(101) }).success).toBe(false)
  })
  it('edit petugas: password kosong berarti tidak diganti', () => {
    expect(updateStaffSchema('budi@contoh.id').safeParse({ name: 'Budi', phone: '', password: '' }).success).toBe(true)
    expect(updateStaffSchema('budi@contoh.id').safeParse({ name: 'Budi', password: '123' }).success).toBe(false)
  })
  it('farm', () => expect(farmSchema.safeParse({ nama: 'Koni Farm', alamat: x(256) }).success).toBe(false))
  it('nama hewan', () => expect(hewanSchema.safeParse({ kelamin: 'BETINA', kategori: 'DARA', tanggalLahir: '2026-01-01', nama: x(51) }).success).toBe(false))
  it('medis', () => {
    const m = { tanggal: '2026-01-01', kategori: 'VITAMIN', diagnosis: 'Sehat' }
    expect(medisSchema.safeParse(m).success).toBe(true)
    expect(medisSchema.safeParse({ ...m, notes: x(500) }).success).toBe(true)
    expect(medisSchema.safeParse({ ...m, notes: x(501) }).success).toBe(false)
    expect(medisSchema.safeParse({ ...m, obat: x(256) }).success).toBe(false)
  })
  it('pembeli dan penjual', () => {
    expect(penjualanSchema.safeParse({ tanggalJual: '2026-01-01', harga: '1', pembeli: x(101) }).success).toBe(false)
    expect(pembelianSchema.safeParse({ tanggalBeli: '2026-01-01', harga: '1', penjual: x(101) }).success).toBe(false)
  })
})

describe('kontak pembeli memakai format telepon', () => {
  const jual = (kontakPembeli?: string) => penjualanSchema.safeParse({ tanggalJual: '2026-01-01', harga: '1', pembeli: 'Budi', kontakPembeli })
  it('08... disimpan sebagai +62...', () => expect(jual('0812 3456 7890').data?.kontakPembeli).toBe('+6281234567890'))
  it('boleh kosong', () => expect(jual('').success && jual(undefined).success).toBe(true))
  it('alamat ditolak', () => expect(jual('Jl. Raya Serang').success).toBe(false))
})

describe('teleponSchema', () => {
  it.each([
    ['', ''],
    ['+6281234567890', '+6281234567890'],
    ['081234567890', '+6281234567890'],
    ['6281234567890', '+6281234567890'],
    ['+62 812-3456-7890', '+6281234567890'],
    ['(021) 1234.5678', '+622112345678'],
    ['+62812345678901', '+62812345678901'],
  ])('menerima %s sebagai %s', (v, hasil) => expect(teleponSchema.parse(v)).toBe(hasil))
  it('boleh tidak diisi', () => expect(teleponSchema.parse(undefined)).toBeUndefined())
  it.each(['123', 'abc08123456', '+6512345678', '+620812345678', '+6281234567890123', '0812345'])('menolak %s', (v) =>
    expect(teleponSchema.safeParse(v).success).toBe(false))
  it('nomor terpanjang (15 digit) pas dengan ukuran kolom', () => expect(teleponSchema.parse('+628123456789012')).toHaveLength(BATAS.telepon))
})
