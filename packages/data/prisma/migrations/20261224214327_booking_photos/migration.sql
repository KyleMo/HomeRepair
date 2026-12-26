-- CreateEnum
CREATE TYPE "RepairPhotoKind" AS ENUM ('ModelTag', 'Problem');

-- CreateTable
CREATE TABLE "repair_photos" (
    "id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "booking_repair_id" TEXT NOT NULL,
    "kind" "RepairPhotoKind" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "content_type" TEXT NOT NULL,
    "sort" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "repair_photos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "repair_photos_booking_repair_id_idx" ON "repair_photos"("booking_repair_id");

-- AddForeignKey
ALTER TABLE "repair_photos" ADD CONSTRAINT "repair_photos_booking_repair_id_fkey" FOREIGN KEY ("booking_repair_id") REFERENCES "booking_repairs"("id") ON DELETE CASCADE ON UPDATE CASCADE;
