/*
  Warnings:

  - The values [PENDING_DESTINATION] on the enum `DeliveryStopStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `assignedCouriers` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `isShareable` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `requiredCouriers` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `routeId` on the `DeliveryStop` table. All the data in the column will be lost.
  - You are about to drop the column `sequence` on the `DeliveryStop` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "DestinationStatus" AS ENUM ('PENDING', 'CONFIRMED');

-- AlterEnum
BEGIN;
CREATE TYPE "DeliveryStopStatus_new" AS ENUM ('PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'FAILED', 'CANCELLED');
ALTER TABLE "DeliveryStop" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "DeliveryStop" ALTER COLUMN "status" TYPE "DeliveryStopStatus_new" USING ("status"::text::"DeliveryStopStatus_new");
ALTER TYPE "DeliveryStopStatus" RENAME TO "DeliveryStopStatus_old";
ALTER TYPE "DeliveryStopStatus_new" RENAME TO "DeliveryStopStatus";
DROP TYPE "DeliveryStopStatus_old";
ALTER TABLE "DeliveryStop" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- AlterEnum
ALTER TYPE "LogisticsCommandStatusV2" ADD VALUE 'CANCELLED';

-- AlterEnum
ALTER TYPE "StopAssignmentStatus" ADD VALUE 'CANCELLED';

-- DropForeignKey
ALTER TABLE "DeliveryStop" DROP CONSTRAINT "DeliveryStop_routeId_fkey";

-- DropIndex
DROP INDEX "DeliveryStop_routeId_sequence_idx";

-- DropIndex
DROP INDEX "DeliveryStop_status_idx";

-- AlterTable
ALTER TABLE "DeliveryCommandV2" DROP COLUMN "assignedCouriers",
DROP COLUMN "isShareable",
DROP COLUMN "requiredCouriers",
ALTER COLUMN "businessStatus" DROP NOT NULL,
ALTER COLUMN "businessStatus" DROP DEFAULT;

-- AlterTable
ALTER TABLE "DeliveryStop" DROP COLUMN "routeId",
DROP COLUMN "sequence",
ADD COLUMN     "destinationConfirmedAt" TIMESTAMP(3),
ADD COLUMN     "destinationConfirmedById" TEXT,
ADD COLUMN     "destinationConfirmedByType" "ActorType",
ADD COLUMN     "destinationStatus" "DestinationStatus" NOT NULL DEFAULT 'PENDING';

-- DropEnum
DROP TYPE "CommandAssignmentStatus";

-- CreateTable
CREATE TABLE "DeliveryStopDestinationHistory" (
    "id" TEXT NOT NULL,
    "stopId" TEXT NOT NULL,
    "previousAddress" TEXT,
    "previousLatitude" DOUBLE PRECISION,
    "previousLongitude" DOUBLE PRECISION,
    "newAddress" TEXT NOT NULL,
    "newLatitude" DOUBLE PRECISION,
    "newLongitude" DOUBLE PRECISION,
    "actorType" "ActorType" NOT NULL,
    "actorId" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeliveryStopDestinationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierRouteStop" (
    "id" TEXT NOT NULL,
    "routeId" TEXT NOT NULL,
    "stopId" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,

    CONSTRAINT "CourierRouteStop_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "DeliveryStopDestinationHistory_stopId_createdAt_idx" ON "DeliveryStopDestinationHistory"("stopId", "createdAt");

-- CreateIndex
CREATE INDEX "CourierRouteStop_stopId_idx" ON "CourierRouteStop"("stopId");

-- CreateIndex
CREATE UNIQUE INDEX "CourierRouteStop_routeId_stopId_key" ON "CourierRouteStop"("routeId", "stopId");

-- CreateIndex
CREATE UNIQUE INDEX "CourierRouteStop_routeId_sequence_key" ON "CourierRouteStop"("routeId", "sequence");

-- CreateIndex
CREATE INDEX "CourierRoute_status_createdAt_idx" ON "CourierRoute"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_businessId_createdAt_idx" ON "DeliveryCommandV2"("businessId", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_businessStatus_createdAt_idx" ON "DeliveryCommandV2"("businessStatus", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_source_createdAt_idx" ON "DeliveryCommandV2"("source", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryStop_status_createdAt_idx" ON "DeliveryStop"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryStop_destinationStatus_idx" ON "DeliveryStop"("destinationStatus");

-- AddForeignKey
ALTER TABLE "DeliveryStopDestinationHistory" ADD CONSTRAINT "DeliveryStopDestinationHistory_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "DeliveryStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierRouteStop" ADD CONSTRAINT "CourierRouteStop_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "CourierRoute"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierRouteStop" ADD CONSTRAINT "CourierRouteStop_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "DeliveryStop"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
