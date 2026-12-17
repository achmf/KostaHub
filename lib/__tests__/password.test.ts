import { describe, it, expect } from 'vitest'
import { salahPassword, SYARAT_PASSWORD } from '../validations/password'

const id = { name: 'Budi Santoso', email: 'budi.ternak88@contoh.id' }

describe('salahPassword', () => {
  it.each(['Kandang#Serang27', 'Langit!Biru82Pagi', 'xV9$kLm2@Qpz', 'Gunung Karang #27'])('menerima %s', (pw) =>
    expect(salahPassword(pw, id)).toBeNull())

  it.each([
    ['', 0], ['Kandang#27a', 0], [`Aa1#${'xy'.repeat(35)}`, 0],
    ['kandang#serang27', 1], ['KANDANG#SERANG27', 2], ['Kandang#Serang', 3], ['Kandang0Serang27', 4],
    ['Kandanggg#Serang27', 5], ['Kandang#Srg1234', 5], ['Kandang#Srg9876', 5], ['Kandang#abcd27', 5], ['Qwerty#Serang27', 5],
    ['Santoso#Serang27', 6], ['S4nt0so#Serang27', 6], ['KostaHub#Serang27', 6], ['Budi.Ternak88#Xy', 6],
    ['Password#2027', 7], ['P@ssw0rd#2027', 7], ['AdminPassword#27', 7], ['Admin#83927461', 7],
  ])('menolak "%s" karena syarat ke-%i', (pw, ke) =>
    expect(salahPassword(pw, id)).toContain(SYARAT_PASSWORD[ke].teks))

  it('Password123! ditolak walau punya huruf besar, kecil, angka, dan simbol', () =>
    expect(SYARAT_PASSWORD[7].penuhi('Password123!', {})).toBe(false))

  it('batas 72 dihitung dalam byte, bukan karakter', () => {
    const pw = 'Aa1#' + 'éà'.repeat(18) // 40 karakter, 76 byte
    expect(salahPassword(pw)).toContain(SYARAT_PASSWORD[0].teks)
  })

  it('nama pendek tidak memblokir kata lain, nama lengkap tetap ditolak', () => {
    expect(salahPassword('Padi#Serang2790', { name: 'Adi Wijaya' })).toBeNull()
    expect(salahPassword('AdiWijaya#Srg27', { name: 'Adi Wijaya' })).not.toBeNull()
  })
})
