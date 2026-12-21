-- 1. Nomor telepon pengguna dan pembeli diseragamkan ke format E.164 Indonesia (+62...), tanpa spasi atau tanda hubung.
ALTER TABLE "User" DROP CONSTRAINT "User_phone_check";

UPDATE "User" SET "phone" = NULL WHERE btrim("phone") = '';
UPDATE "User" SET "phone" = regexp_replace("phone", '[[:space:]().-]', '', 'g') WHERE "phone" IS NOT NULL;
UPDATE "User" SET "phone" = '+62' || substr("phone", 2) WHERE "phone" LIKE '0%';
UPDATE "User" SET "phone" = '+' || "phone" WHERE "phone" LIKE '62%';

UPDATE "PenjualanHewan" SET "kontakPembeli" = NULL WHERE btrim("kontakPembeli") = '';
UPDATE "PenjualanHewan" SET "kontakPembeli" = regexp_replace("kontakPembeli", '[[:space:]().-]', '', 'g') WHERE "kontakPembeli" IS NOT NULL;
UPDATE "PenjualanHewan" SET "kontakPembeli" = '+62' || substr("kontakPembeli", 2) WHERE "kontakPembeli" LIKE '0%';
UPDATE "PenjualanHewan" SET "kontakPembeli" = '+' || "kontakPembeli" WHERE "kontakPembeli" LIKE '62%';
-- Kontak lama yang bukan nomor telepon (misalnya alamat) dipindah ke catatan agar tidak hilang.
UPDATE "PenjualanHewan"
SET "catatan" = left(concat_ws(' | ', "catatan", 'Kontak: ' || "kontakPembeli"), 255), "kontakPembeli" = NULL
WHERE "kontakPembeli" IS NOT NULL AND "kontakPembeli" !~ '^\+62[1-9][0-9]{7,12}$';

-- 2. Ukuran kolom mengikuti format isinya: telepon "+" dan maksimal 15 digit (ITU-T E.164),
--    kolom buatan sistem sepanjang nilai terpanjang yang dapat dibentuk aplikasi.
ALTER TABLE "User" ALTER COLUMN "phone" SET DATA TYPE VARCHAR(16);
ALTER TABLE "PenjualanHewan" ALTER COLUMN "kontakPembeli" SET DATA TYPE VARCHAR(16);
ALTER TABLE "Reproduksi" ALTER COLUMN "anakTag" SET DATA TYPE VARCHAR(37);
ALTER TABLE "Notifikasi" ALTER COLUMN "refKey" SET DATA TYPE VARCHAR(50);
ALTER TABLE "Hewan" ALTER COLUMN "fotoUrl" SET DATA TYPE VARCHAR(95);
ALTER TABLE "RekamMedis" ALTER COLUMN "fotoUrl" SET DATA TYPE VARCHAR(95);
ALTER TABLE "Farm" ALTER COLUMN "sertifikatUrl" SET DATA TYPE VARCHAR(63);

ALTER TABLE "User" ADD CONSTRAINT "User_phone_check" CHECK ("phone" ~ '^\+62[1-9][0-9]{7,12}$');
ALTER TABLE "PenjualanHewan" ADD CONSTRAINT "PenjualanHewan_kontakPembeli_check" CHECK ("kontakPembeli" ~ '^\+62[1-9][0-9]{7,12}$');
