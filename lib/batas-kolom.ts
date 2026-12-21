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
  /** Nomor telepon format E.164: "+" dan maksimal 15 digit termasuk kode negara, mis. +6281234567890. */
  telepon: 16,
  /** Alasan penolakan akun atau farm yang ditulis admin. */
  alasanTolak: 255,
  namaFarm: 100,
  /** Alamat lengkap hasil pencarian lokasi (jalan, kelurahan, kecamatan, kota, provinsi). */
  alamat: 255,
  deskripsi: 500,
  /** GeoJSON poligon kandang, kira-kira 40 karakter per titik, jadi sekitar 500 titik. */
  geojson: 20000,
  /** Path foto hewan: "/api/files/hewan/" (17) + uuid (36) + "/" + uuid (36) + ".webp" (5) = 95 karakter (lib/storage.ts). */
  urlFoto: 95,
  /** Path sertifikat: "/api/files/sertifikat/" (22) + uuid (36) + ".webp" (5) = 63 karakter (lib/storage.ts). */
  urlSertifikat: 63,
  /** Tag hewan buatan sistem: 5 digit kode + nomor urut 3 sampai 6 digit (lib/tag-hewan.ts) = paling panjang 11. */
  tag: 11,
  /** Daftar tag anak sekelahiran: maksimal 3 tag x 11 karakter + 2 pemisah ", " = 37 karakter. */
  anakTag: 37,
  namaHewan: 50,
  diagnosis: 255,
  obat: 255,
  namaDokter: 100,
  catatanMedis: 500,
  /** Catatan singkat pada berat, kematian, penjualan, dan pembelian. */
  catatan: 255,
  alasanTransfer: 255,
  /** Nama pembeli atau penjual hewan. */
  pihak: 100,
  /** Judul notifikasi; judul otomatis terpanjang "Jadwal Kontrol Medis: <tag> (<nama>)" = 86 karakter. */
  judulNotifikasi: 100,
  pesanNotifikasi: 500,
  /** Kunci dedup notifikasi, paling panjang "BERAT-" (6) + uuid (36) + "-YYYY-MM" (8) = 50 karakter. */
  refKey: 50,
  /** Alamat push service berbeda-beda per browser; FCM sekitar 200-300 karakter. */
  endpointPush: 1000,
  /** Kunci publik P-256 (65 byte) dalam base64url = 87 karakter. */
  kunciP256dh: 88,
  /** Rahasia autentikasi push (16 byte) dalam base64url = 22 karakter. */
  kunciAuth: 24,
} as const

export const pesanMaks = (label: string, maks: number) => `${label} maksimal ${maks} karakter`
