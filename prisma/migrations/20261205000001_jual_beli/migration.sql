-- AlterTable
ALTER TABLE "Hewan" ADD COLUMN     "hargaTaksiran" INTEGER;

-- CreateTable
CREATE TABLE "PenjualanHewan" (
    "id" TEXT NOT NULL,
    "hewanId" TEXT NOT NULL,
    "tanggalJual" TIMESTAMP(3) NOT NULL,
    "harga" INTEGER NOT NULL,
    "pembeli" TEXT NOT NULL,
    "kontakPembeli" TEXT,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PenjualanHewan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PembelianHewan" (
    "id" TEXT NOT NULL,
    "hewanId" TEXT NOT NULL,
    "tanggalBeli" TIMESTAMP(3) NOT NULL,
    "harga" INTEGER NOT NULL,
    "penjual" TEXT NOT NULL,
    "catatan" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PembelianHewan_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PenjualanHewan_hewanId_key" ON "PenjualanHewan"("hewanId");

-- CreateIndex
CREATE INDEX "PenjualanHewan_tanggalJual_idx" ON "PenjualanHewan"("tanggalJual");

-- CreateIndex
CREATE UNIQUE INDEX "PembelianHewan_hewanId_key" ON "PembelianHewan"("hewanId");

-- CreateIndex
CREATE INDEX "PembelianHewan_tanggalBeli_idx" ON "PembelianHewan"("tanggalBeli");

-- AddForeignKey
ALTER TABLE "PenjualanHewan" ADD CONSTRAINT "PenjualanHewan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PembelianHewan" ADD CONSTRAINT "PembelianHewan_hewanId_fkey" FOREIGN KEY ("hewanId") REFERENCES "Hewan"("id") ON DELETE CASCADE ON UPDATE CASCADE;
