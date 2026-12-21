-- Ukuran kolom teks disesuaikan dengan fungsinya (lib/batas-kolom.ts).
-- Bila ada nilai yang melebihi ukuran baru, ALTER gagal dan seluruh migrasi dibatalkan; tidak ada teks yang terpotong.

ALTER TABLE "Farm" ALTER COLUMN "alamat" SET DATA TYPE VARCHAR(255);
ALTER TABLE "Farm" ALTER COLUMN "deskripsi" SET DATA TYPE VARCHAR(500);
ALTER TABLE "Hewan" ALTER COLUMN "tag" SET DATA TYPE VARCHAR(11);
ALTER TABLE "RekamMedis" ALTER COLUMN "notes" SET DATA TYPE VARCHAR(500);
ALTER TABLE "Reproduksi" ALTER COLUMN "anakTag" SET DATA TYPE VARCHAR(40);
ALTER TABLE "BeratBadan" ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(255);
ALTER TABLE "KematianHewan" ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(255);
ALTER TABLE "PenjualanHewan" ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(255);
ALTER TABLE "PembelianHewan" ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(255);
ALTER TABLE "Notifikasi" ALTER COLUMN "title" SET DATA TYPE VARCHAR(100);
