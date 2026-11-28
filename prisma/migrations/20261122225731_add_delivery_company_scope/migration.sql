/*
  Warnings:

  - A unique constraint covering the columns `[id,deliveryCompanyId]` on the table `DeliveryCommandV2` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[deliveryCompanyId,businessId]` on the table `LogisticsOrigin` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `deliveryCompanyId` to the `Courier` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deliveryCompanyId` to the `DeliveryCommandV2` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deliveryCompanyId` to the `DeliveryStop` table without a default value. This is not possible if the table is not empty.
  - Added the required column `deliveryCompanyId` to the `LogisticsOrigin` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "DeliveryCommandV2_logisticsOriginId_createdAt_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_logisticsStatus_createdAt_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_source_createdAt_idx";

-- DropIndex
DROP INDEX "DeliveryStop_activeCourierId_status_idx";

-- DropIndex
DROP INDEX "DeliveryStop_destinationStatus_idx";

-- DropIndex
DROP INDEX "DeliveryStop_status_createdAt_idx";

-- DropIndex
DROP INDEX "LogisticsOrigin_isActive_name_idx";

-- AlterTable
ALTER TABLE "Courier" ADD COLUMN     "deliveryCompanyId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "DeliveryCommandV2" ADD COLUMN     "deliveryCompanyId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "DeliveryStop" ADD COLUMN     "deliveryCompanyId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "LogisticsOrigin" ADD COLUMN     "deliveryCompanyId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_deliveryCompanyId_logisticsStatus_created_idx" ON "DeliveryCommandV2"("deliveryCompanyId", "logisticsStatus", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_deliveryCompanyId_businessStatus_createdA_idx" ON "DeliveryCommandV2"("deliveryCompanyId", "businessStatus", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_deliveryCompanyId_createdAt_idx" ON "DeliveryCommandV2"("deliveryCompanyId", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_deliveryCompanyId_source_createdAt_idx" ON "DeliveryCommandV2"("deliveryCompanyId", "source", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DeliveryCommandV2_id_deliveryCompanyId_key" ON "DeliveryCommandV2"("id", "deliveryCompanyId");

-- CreateIndex
CREATE INDEX "DeliveryStop_deliveryCompanyId_status_createdAt_idx" ON "DeliveryStop"("deliveryCompanyId", "status", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryStop_deliveryCompanyId_activeCourierId_status_idx" ON "DeliveryStop"("deliveryCompanyId", "activeCourierId", "status");

-- CreateIndex
CREATE INDEX "DeliveryStop_deliveryCompanyId_destinationStatus_idx" ON "DeliveryStop"("deliveryCompanyId", "destinationStatus");

-- CreateIndex
CREATE INDEX "LogisticsOrigin_deliveryCompanyId_isActive_name_idx" ON "LogisticsOrigin"("deliveryCompanyId", "isActive", "name");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOrigin_deliveryCompanyId_businessId_key" ON "LogisticsOrigin"("deliveryCompanyId", "businessId");

-- AddForeignKey
ALTER TABLE "LogisticsOrigin" ADD CONSTRAINT "LogisticsOrigin_deliveryCompanyId_fkey" FOREIGN KEY ("deliveryCompanyId") REFERENCES "DeliveryCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryCommandV2" ADD CONSTRAINT "DeliveryCommandV2_deliveryCompanyId_fkey" FOREIGN KEY ("deliveryCompanyId") REFERENCES "DeliveryCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryStop" ADD CONSTRAINT "DeliveryStop_deliveryCompanyId_fkey" FOREIGN KEY ("deliveryCompanyId") REFERENCES "DeliveryCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Courier" ADD CONSTRAINT "Courier_deliveryCompanyId_fkey" FOREIGN KEY ("deliveryCompanyId") REFERENCES "DeliveryCompany"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
