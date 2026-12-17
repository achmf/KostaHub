-- Batas ukuran semua kolom teks (lib/batas-kolom.ts), kode farm, dan tag hewan format YYFFKNNN (lib/tag-hewan.ts).
-- Bila ada nilai yang melebihi batas, ALTER gagal dan seluruh migrasi dibatalkan; tidak ada teks yang terpotong diam-diam.

-- Nomor telepon lebih dari 20 karakter pasti bukan nomor telepon (E.164 maksimal 15 digit)
UPDATE "User" SET "phone" = NULL WHERE length("phone") > 20;

-- DropForeignKey
ALTER TABLE "PushSubscription" DROP CONSTRAINT "PushSubscription_userId_fkey";

-- DropForeignKey
ALTER TABLE "UserFarm" DROP CONSTRAINT "UserFarm_userId_fkey";

-- DropForeignKey
ALTER TABLE "UserFarm" DROP CONSTRAINT "UserFarm_farmId_fkey";

-- DropForeignKey
ALTER TABLE "Hewan" DROP CONSTRAINT "Hewan_farmId_fkey";

-- DropForeignKey
ALTER TABLE "Hewan" DROP CONSTRAINT "Hewan_bapakId_fkey";

-- DropForeignKey
ALTER TABLE "Hewan" DROP CONSTRAINT "Hewan_indukId_fkey";

-- DropForeignKey
ALTER TABLE "TagRfid" DROP CONSTRAINT "TagRfid_hewanId_fkey";

-- DropForeignKey
ALTER TABLE "RekamMedis" DROP CONSTRAINT "RekamMedis_hewanId_fkey";

-- DropForeignKey
ALTER TABLE "RekamMedis" DROP CONSTRAINT "RekamMedis_dokterId_fkey";

-- DropForeignKey
ALTER TABLE "Reproduksi" DROP CONSTRAINT "Reproduksi_indukId_fkey";

-- DropForeignKey
ALTER TABLE "Reproduksi" DROP CONSTRAINT "Reproduksi_pejantanId_fkey";

-- DropForeignKey
ALTER TABLE "Reproduksi" DROP CONSTRAINT "Reproduksi_anakId_fkey";

-- DropForeignKey
ALTER TABLE "TransferHewan" DROP CONSTRAINT "TransferHewan_hewanId_fkey";

-- DropForeignKey
ALTER TABLE "TransferHewan" DROP CONSTRAINT "TransferHewan_fromFarmId_fkey";

-- DropForeignKey
ALTER TABLE "TransferHewan" DROP CONSTRAINT "TransferHewan_toFarmId_fkey";

-- DropForeignKey
ALTER TABLE "BeratBadan" DROP CONSTRAINT "BeratBadan_hewanId_fkey";

-- DropForeignKey
ALTER TABLE "Notifikasi" DROP CONSTRAINT "Notifikasi_farmId_fkey";

-- DropForeignKey
ALTER TABLE "KematianHewan" DROP CONSTRAINT "KematianHewan_hewanId_fkey";

-- DropForeignKey
ALTER TABLE "PenjualanHewan" DROP CONSTRAINT "PenjualanHewan_hewanId_fkey";

-- DropForeignKey
ALTER TABLE "PembelianHewan" DROP CONSTRAINT "PembelianHewan_hewanId_fkey";

-- AlterTable
ALTER TABLE "User" DROP CONSTRAINT "User_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "name" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "email" SET DATA TYPE VARCHAR(254),
ALTER COLUMN "password" SET DATA TYPE VARCHAR(60),
ALTER COLUMN "phone" SET DATA TYPE VARCHAR(20),
ALTER COLUMN "rejectionReason" SET DATA TYPE VARCHAR(255),
ADD CONSTRAINT "User_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "PushSubscription" DROP CONSTRAINT "PushSubscription_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "userId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "endpoint" SET DATA TYPE VARCHAR(1000),
ALTER COLUMN "p256dh" SET DATA TYPE VARCHAR(88),
ALTER COLUMN "auth" SET DATA TYPE VARCHAR(24),
ADD CONSTRAINT "PushSubscription_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Farm" DROP CONSTRAINT "Farm_pkey",
ADD COLUMN     "kode" SERIAL NOT NULL,
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "nama" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "alamat" SET DATA TYPE VARCHAR(500),
ALTER COLUMN "geojson" SET DATA TYPE VARCHAR(20000),
ALTER COLUMN "deskripsi" SET DATA TYPE VARCHAR(1000),
ALTER COLUMN "sertifikatUrl" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "rejectionReason" SET DATA TYPE VARCHAR(255),
ADD CONSTRAINT "Farm_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "UserFarm" DROP CONSTRAINT "UserFarm_pkey",
ALTER COLUMN "userId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "farmId" SET DATA TYPE VARCHAR(36),
ADD CONSTRAINT "UserFarm_pkey" PRIMARY KEY ("userId", "farmId");

-- AlterTable
ALTER TABLE "Hewan" DROP CONSTRAINT "Hewan_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "tag" SET DATA TYPE VARCHAR(30),
ALTER COLUMN "nama" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "fotoUrl" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "farmId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "bapakId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "indukId" SET DATA TYPE VARCHAR(36),
ADD CONSTRAINT "Hewan_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "TagRfid" DROP CONSTRAINT "TagRfid_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ADD CONSTRAINT "TagRfid_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "RekamMedis" DROP CONSTRAINT "RekamMedis_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "diagnosis" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "obat" SET DATA TYPE VARCHAR(255),
ALTER COLUMN "dokterId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "namaDokter" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "notes" SET DATA TYPE VARCHAR(1000),
ALTER COLUMN "fotoUrl" SET DATA TYPE VARCHAR(100),
ADD CONSTRAINT "RekamMedis_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Reproduksi" DROP CONSTRAINT "Reproduksi_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "indukId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "pejantanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "anakTag" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "anakId" SET DATA TYPE VARCHAR(36),
ADD CONSTRAINT "Reproduksi_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "TransferHewan" DROP CONSTRAINT "TransferHewan_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "fromFarmId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "toFarmId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "alasan" SET DATA TYPE VARCHAR(255),
ADD CONSTRAINT "TransferHewan_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BeratBadan" DROP CONSTRAINT "BeratBadan_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(500),
ADD CONSTRAINT "BeratBadan_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Notifikasi" DROP CONSTRAINT "Notifikasi_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "title" SET DATA TYPE VARCHAR(150),
ALTER COLUMN "message" SET DATA TYPE VARCHAR(500),
ALTER COLUMN "readBy" SET DATA TYPE VARCHAR(36)[],
ALTER COLUMN "farmId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "refKey" SET DATA TYPE VARCHAR(60),
ADD CONSTRAINT "Notifikasi_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "KematianHewan" DROP CONSTRAINT "KematianHewan_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(500),
ADD CONSTRAINT "KematianHewan_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "PenjualanHewan" DROP CONSTRAINT "PenjualanHewan_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "pembeli" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "kontakPembeli" SET DATA TYPE VARCHAR(50),
ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(500),
ADD CONSTRAINT "PenjualanHewan_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "PembelianHewan" DROP CONSTRAINT "PembelianHewan_pkey",
ALTER COLUMN "id" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "hewanId" SET DATA TYPE VARCHAR(36),
ALTER COLUMN "penjual" SET DATA TYPE VARCHAR(100),
ALTER COLUMN "catatan" SET DATA TYPE VARCHAR(500),
ADD CONSTRAINT "PembelianHewan_pkey" PRIMARY KEY ("id");

-- Kode farm mengikuti urutan pendaftaran
UPDATE "Farm" f SET "kode" = u.n
FROM (SELECT "id", row_number() OVER (ORDER BY "createdAt", "id") AS n FROM "Farm") u
WHERE u."id" = f."id";

-- CreateIndex
CREATE UNIQUE INDEX "Farm_kode_key" ON "Farm"("kode");

-- AddForeignKey
ALTER TABLE "PushSubscription" ADD CONSTRAINT "PushSubscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFarm" ADD CONSTRAINT "UserFarm_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserFarm" ADD CONSTRAINT "UserFarm_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hewan" ADD CONSTRAINT "Hewan_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hewan" ADD CONSTRAINT "Hewan_bapakId_fkey" FOREIGN KEY ("bapakId") REFERENCES "Hewan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Hewan" ADD CONSTRAINT "Hewan_indukId_fkey" FOREIGN KEY ("indukId") REFERENCES "Hewan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TagRfid" ADD CONSTRAINT "TagRfid_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RekamMedis" ADD CONSTRAINT "RekamMedis_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RekamMedis" ADD CONSTRAINT "RekamMedis_dokterId_fkey" FOREIGN KEY ("dokterId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reproduksi" ADD CONSTRAINT "Reproduksi_indukId_fkey" FOREIGN KEY ("indukId") REFERENCES "Hewan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reproduksi" ADD CONSTRAINT "Reproduksi_pejantanId_fkey" FOREIGN KEY ("pejantanId") REFERENCES "Hewan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reproduksi" ADD CONSTRAINT "Reproduksi_anakId_fkey" FOREIGN KEY ("anakId") REFERENCES "Hewan"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferHewan" ADD CONSTRAINT "TransferHewan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferHewan" ADD CONSTRAINT "TransferHewan_fromFarmId_fkey" FOREIGN KEY ("fromFarmId") REFERENCES "Farm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TransferHewan" ADD CONSTRAINT "TransferHewan_toFarmId_fkey" FOREIGN KEY ("toFarmId") REFERENCES "Farm"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BeratBadan" ADD CONSTRAINT "BeratBadan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notifikasi" ADD CONSTRAINT "Notifikasi_farmId_fkey" FOREIGN KEY ("farmId") REFERENCES "Farm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KematianHewan" ADD CONSTRAINT "KematianHewan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PenjualanHewan" ADD CONSTRAINT "PenjualanHewan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PembelianHewan" ADD CONSTRAINT "PembelianHewan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Tag lama diganti format baru. Farm asal = farm pengirim pada transfer pertama, atau farm sekarang bila belum pernah pindah.
-- Tahun memakai kalender WIB, sama dengan duaDigitTahunWIB() di aplikasi.
CREATE TEMP TABLE "_peta_tag" ON COMMIT DROP AS
WITH asal AS (
  SELECT h."id", h."farmId", h."tag" AS lama, h."kelamin", h."tanggalLahir", h."createdAt",
         to_char(h."tanggalLahir" + interval '7 hours', 'YY') AS yy,
         COALESCE((SELECT t."fromFarmId" FROM "TransferHewan" t WHERE t."hewanId" = h."id" ORDER BY t."tanggal", t."createdAt" LIMIT 1), h."farmId") AS "farmAsal"
  FROM "Hewan" h
)
SELECT a."id", a."farmId", a.lama,
       a.yy || lpad(f."kode"::text, 2, '0') || CASE a."kelamin" WHEN 'JANTAN' THEN '1' ELSE '2' END
       || lpad(a.n::text, GREATEST(3, length(a.n::text)), '0') AS baru
FROM (SELECT *, row_number() OVER (PARTITION BY "farmAsal", yy ORDER BY "tanggalLahir", "createdAt", "id") AS n FROM asal) a
JOIN "Farm" f ON f."id" = a."farmAsal";

UPDATE "Hewan" h SET "tag" = p.baru FROM "_peta_tag" p WHERE p."id" = h."id";

-- Judul dan isi notifikasi otomatis memuat tag, jadi ikut diganti (pengumuman admin tidak punya refKey)
UPDATE "Notifikasi" n
SET "title" = btrim(replace(' ' || n."title" || ' ', ' ' || p.lama || ' ', ' ' || p.baru || ' ')),
    "message" = btrim(replace(' ' || n."message" || ' ', ' ' || p.lama || ' ', ' ' || p.baru || ' '))
FROM "_peta_tag" p
WHERE n."refKey" IS NOT NULL AND n."farmId" = p."farmId"
  AND position(' ' || p.lama || ' ' IN ' ' || n."title" || ' ' || n."message" || ' ') > 0;
