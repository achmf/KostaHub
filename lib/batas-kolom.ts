/**
 * Batas panjang kolom teks, satu sumber untuk validasi aplikasi (Zod, maxLength form).
 * Angka yang sama dipasang di database lewat @db.VarChar(n) pada prisma/schema.prisma;
 * lib/__tests__/batas-kolom.test.ts memastikan keduanya tidak berbeda.
 */
export const BATAS = {
  /** UUID v4 berbentuk teks: 8-4-4-4-12 + 4 tanda hubung = 36 karakter. */
  id: 36,
  /** Nama orang (pengguna, petugas), cukup untuk nama lengkap Indonesia yang panjang. */
  namaOrang: 100,
  /** Batas alamat email menurut RFC 5321 (path 256 termasuk tanda kurung sudut). */
  email: 254,
  /** Hash bcrypt selalu 60 karakter. */
  hashPassword: 60,
  /** bcrypt hanya memakai 72 byte pertama password, sisanya diabaikan diam-diam. */
  passwordMaks: 72,
  /** Nomor telepon: maksimal 15 digit (E.164) ditambah "+", spasi, atau tanda hubung. */
  telepon: 20,
  /** Kontak pembeli: nomor telepon atau keterangan singkat kontak. */
  kontak: 50,
  /** Alasan penolakan akun atau farm yang ditulis admin. */
  alasanTolak: 255,
  namaFarm: 100,
  /** Alamat lengkap hasil pencarian lokasi (jalan, kelurahan, kecamatan, kota, provinsi). */
  alamat: 500,
  deskripsi: 1000,
  /** GeoJSON poligon kandang, kira-kira 40 karakter per titik, jadi sekitar 500 titik. */
  geojson: 20000,
  /** Path file di penyimpanan, paling panjang "/api/files/hewan/<uuid>/<uuid>.webp" = 95 karakter. */
  urlFile: 100,
  /** Tag hewan buatan sistem paling panjang 11 digit (lib/tag-hewan.ts), sisanya cadangan. */
  tag: 30,
  /** Daftar tag anak sekelahiran: maksimal 3 tag x 30 karakter + pemisah ", " = 94 karakter. */
  anakTag: 100,
  namaHewan: 50,
  diagnosis: 255,
  obat: 255,
  namaDokter: 100,
  catatanMedis: 1000,
  /** Catatan singkat pada berat, kematian, penjualan, dan pembelian. */
  catatan: 500,
  alasanTransfer: 255,
  /** Nama pembeli atau penjual hewan. */
  pihak: 100,
  /** Judul notifikasi; judul otomatis memuat tag dan nama hewan sehingga dibuat lebih longgar. */
  judulNotifikasi: 150,
  pesanNotifikasi: 500,
  /** Kunci dedup notifikasi, paling panjang "BERAT-<uuid>-YYYY-MM" = 50 karakter. */
  refKey: 60,
  /** Alamat push service berbeda-beda per browser; FCM sekitar 200-300 karakter. */
  endpointPush: 1000,
  /** Kunci publik P-256 (65 byte) dalam base64url = 87 karakter. */
  kunciP256dh: 88,
  /** Rahasia autentikasi push (16 byte) dalam base64url = 22 karakter. */
  kunciAuth: 24,
} as const

export const pesanMaks = (label: string, maks: number) => `${label} maksimal ${maks} karakter`
