import { describe, it, expect } from 'vitest'
import { changePasswordSchema, createStaffSchema, createUserSchema, passwordBaruSchema, registerOwnerSchema, updateStaffSchema } from '../validations/auth.schema'

const pw = 'Kandang#Serang27'
const ok = { name: 'Budi Santoso', email: 'budi@example.com', password: pw }
const kolomSalah = (hasil: { success: boolean; error?: { issues: { path: PropertyKey[] }[] } }) => hasil.error?.issues.map((i) => i.path[0])

describe('akun buatan Owner atau Admin', () => {
  it('menerima data yang benar dan merapikan spasi', () =>
    expect(createStaffSchema.parse({ ...ok, name: '  Budi Santoso ', email: ' budi@example.com ' })).toMatchObject({ name: ok.name, email: ok.email }))
  it.each([
    ['email', { email: 'x' }], ['name', { name: '   ' }], ['name', { name: 'Bu' }], ['phone', { phone: '12345' }],
    ['password', { password: '123456' }], ['password', { password: 'Santoso#Serang27' }],
  ])('menunjuk kolom %s yang salah', (kolom, ubah) => expect(kolomSalah(createStaffSchema.safeParse({ ...ok, ...ubah }))).toEqual([kolom]))
  it('peran di luar daftar ditolak', () => {
    expect(createUserSchema.safeParse({ ...ok, role: 'DINAS' }).success).toBe(true)
    expect(createUserSchema.safeParse({ ...ok, role: 'RAJA' }).success).toBe(false)
  })
  it('edit petugas: password tidak boleh memuat email walau email tidak ada di form', () =>
    expect(kolomSalah(updateStaffSchema('kandangserang@x.id').safeParse({ name: 'Budi', password: 'KandangSerang#27' }))).toEqual(['password']))
})

describe('konfirmasi password dicek di server', () => {
  it('registrasi', () => {
    expect(registerOwnerSchema.safeParse({ ...ok, confirmPassword: pw }).success).toBe(true)
    expect(kolomSalah(registerOwnerSchema.safeParse({ ...ok, confirmPassword: 'lain' }))).toEqual(['confirmPassword'])
  })
  it('ganti password', () => {
    const d = { currentPassword: 'lama', newPassword: pw, confirmPassword: pw }
    expect(changePasswordSchema(ok).safeParse(d).success).toBe(true)
    expect(kolomSalah(changePasswordSchema(ok).safeParse({ ...d, currentPassword: '' }))).toEqual(['currentPassword'])
    expect(kolomSalah(passwordBaruSchema(ok).safeParse({ ...d, newPassword: 'pendek', confirmPassword: 'pendek' }))).toEqual(['newPassword'])
  })
})
