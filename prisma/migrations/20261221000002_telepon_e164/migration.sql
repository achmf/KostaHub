-- Seragamkan nomor telepon ke format E.164 Indonesia (+62...), tanpa spasi atau tanda hubung.
ALTER TABLE "User" DROP CONSTRAINT "User_phone_check";

UPDATE "User" SET "phone" = NULL WHERE btrim("phone") = '';
UPDATE "User" SET "phone" = regexp_replace("phone", '[[:space:]().-]', '', 'g') WHERE "phone" IS NOT NULL;
UPDATE "User" SET "phone" = '+62' || substr("phone", 2) WHERE "phone" LIKE '0%';
UPDATE "User" SET "phone" = '+' || "phone" WHERE "phone" LIKE '62%';

-- AlterTable: "+" dan maksimal 15 digit (ITU-T E.164).
ALTER TABLE "User" ALTER COLUMN "phone" SET DATA TYPE VARCHAR(16);
ALTER TABLE "User" ADD CONSTRAINT "User_phone_check" CHECK ("phone" ~ '^\+62[1-9][0-9]{7,12}$');
