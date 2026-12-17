-- Aturan isi data yang sama dengan validasi aplikasi di lib/validations.
-- Tanggal "tidak di masa depan" dan aturan antartabel hanya dicek aplikasi: CHECK harus tetap dan hanya melihat satu baris.

-- Password
ALTER TABLE "User" ADD COLUMN "passwordChangedAt" TIMESTAMP(3), ADD COLUMN "mustChangePassword" BOOLEAN NOT NULL DEFAULT false;

-- Semua akun lama dibuat sebelum syarat password baru berlaku
UPDATE "User" SET "mustChangePassword" = true;

-- Hash lama bercost 10 tetap sah sampai pemiliknya mengganti password
ALTER TABLE "User"
  ADD CONSTRAINT "User_name_check" CHECK (char_length(btrim("name")) >= 3),
  ADD CONSTRAINT "User_email_check" CHECK ("email" ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  ADD CONSTRAINT "User_password_check" CHECK ("password" ~ '^\$2[aby]\$1[0-4]\$[./A-Za-z0-9]{53}$'),
  ADD CONSTRAINT "User_phone_check" CHECK ("phone" ~ '^\+?[0-9 ()-]+$' AND char_length(regexp_replace("phone", '[^0-9]', '', 'g')) BETWEEN 8 AND 15),
  ADD CONSTRAINT "User_failedLogins_check" CHECK ("failedLogins" >= 0);

ALTER TABLE "Farm"
  ADD CONSTRAINT "Farm_nama_check" CHECK (char_length(btrim("nama")) >= 3),
  ADD CONSTRAINT "Farm_kode_check" CHECK ("kode" BETWEEN 1 AND 99),
  ADD CONSTRAINT "Farm_lat_check" CHECK ("lat" BETWEEN -90 AND 90),
  ADD CONSTRAINT "Farm_lng_check" CHECK ("lng" BETWEEN -180 AND 180);

ALTER TABLE "Hewan"
  ADD CONSTRAINT "Hewan_tag_check" CHECK ("tag" ~ '^[0-9]{4}[12][0-9]{3,6}$' AND substr("tag", 5, 1) = CASE "kelamin" WHEN 'JANTAN' THEN '1' ELSE '2' END),
  ADD CONSTRAINT "Hewan_kategori_check" CHECK (
    "kategori" = 'ANAKAN'
    OR ("kategori" IN ('INDUKAN', 'DARA') AND "kelamin" = 'BETINA')
    OR ("kategori" IN ('PEJANTAN', 'JANTAN_MUDA') AND "kelamin" = 'JANTAN')
  ),
  ADD CONSTRAINT "Hewan_berat_check" CHECK ("berat" > 0 AND "berat" <= 100),
  ADD CONSTRAINT "Hewan_hargaTaksiran_check" CHECK ("hargaTaksiran" > 0),
  ADD CONSTRAINT "Hewan_orangTua_check" CHECK ("bapakId" <> "id" AND "indukId" <> "id" AND "bapakId" <> "indukId");

ALTER TABLE "BeratBadan" ADD CONSTRAINT "BeratBadan_berat_check" CHECK ("berat" > 0 AND "berat" <= 100);

ALTER TABLE "RekamMedis"
  ADD CONSTRAINT "RekamMedis_diagnosis_check" CHECK (btrim("diagnosis") <> ''),
  ADD CONSTRAINT "RekamMedis_tanggalLanjut_check" CHECK ("tanggalLanjut" >= "tanggal");

ALTER TABLE "Reproduksi"
  ADD CONSTRAINT "Reproduksi_pasangan_check" CHECK ("indukId" <> "pejantanId"),
  ADD CONSTRAINT "Reproduksi_estimasiLahir_check" CHECK ("estimasiLahir" > "tanggalKawin");

ALTER TABLE "PenjualanHewan"
  ADD CONSTRAINT "PenjualanHewan_harga_check" CHECK ("harga" > 0),
  ADD CONSTRAINT "PenjualanHewan_pembeli_check" CHECK (btrim("pembeli") <> '');

ALTER TABLE "PembelianHewan"
  ADD CONSTRAINT "PembelianHewan_harga_check" CHECK ("harga" > 0),
  ADD CONSTRAINT "PembelianHewan_penjual_check" CHECK (btrim("penjual") <> '');

ALTER TABLE "Notifikasi" ADD CONSTRAINT "Notifikasi_isi_check" CHECK (btrim("title") <> '' AND btrim("message") <> '');
