/*
  Warnings:

  - You are about to drop the column `destinationAddress` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `destinationLatitude` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `destinationLongitude` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `distanceKm` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `paymentAmount` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the column `quotedCost` on the `DeliveryCommandV2` table. All the data in the column will be lost.
  - You are about to drop the `DeliveryCommandAssignment` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "CommandSource" AS ENUM ('BUSINESS_APP', 'LOGISTICS_PANEL', 'CONSUMER_APP', 'API');

-- CreateEnum
CREATE TYPE "DeliveryStopStatus" AS ENUM ('PENDING_DESTINATION', 'PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "StopAssignmentStatus" AS ENUM ('ASSIGNED', 'ACCEPTED', 'RELEASED', 'REASSIGNED', 'COMPLETED');

-- CreateEnum
CREATE TYPE "CourierRouteStatus" AS ENUM ('DRAFT', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ActorType" AS ENUM ('SYSTEM', 'DISPATCHER', 'COURIER', 'BUSINESS');

-- DropForeignKey
ALTER TABLE "DeliveryCommandAssignment" DROP CONSTRAINT "DeliveryCommandAssignment_commandId_fkey";

-- DropForeignKey
ALTER TABLE "DeliveryCommandAssignment" DROP CONSTRAINT "DeliveryCommandAssignment_courierId_fkey";

-- DropIndex
DROP INDEX "DeliveryCommandV2_businessId_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_businessStatus_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_logisticsStatus_idx";

-- AlterTable
ALTER TABLE "DeliveryCommandV2" DROP COLUMN "destinationAddress",
DROP COLUMN "destinationLatitude",
DROP COLUMN "destinationLongitude",
DROP COLUMN "distanceKm",
DROP COLUMN "paymentAmount",
DROP COLUMN "quotedCost",
ADD COLUMN     "logisticsOriginId" TEXT,
ADD COLUMN     "source" "CommandSource" NOT NULL DEFAULT 'BUSINESS_APP';

-- DropTable
DROP TABLE "DeliveryCommandAssignment";

-- CreateTable
CREATE TABLE "LogisticsOrigin" (
    "id" TEXT NOT NULL,
    "businessId" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "address" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "zoneId" TEXT,
    "defaultNotes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LogisticsOrigin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeliveryStop" (
    "id" TEXT NOT NULL,
    "commandId" TEXT NOT NULL,
    "routeId" TEXT,
    "activeCourierId" TEXT,
    "sequence" INTEGER,
    "destinationAddress" TEXT,
    "destinationLatitude" DOUBLE PRECISION,
    "destinationLongitude" DOUBLE PRECISION,
    "distanceKm" DOUBLE PRECISION,
    "quotedCost" INTEGER,
    "paymentAmount" INTEGER,
    "notes" TEXT,
    "failureReason" TEXT,
    "status" "DeliveryStopStatus" NOT NULL DEFAULT 'PENDING',
    "pickedUpAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeliveryStop_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CourierRoute" (
    "id" TEXT NOT NULL,
    "courierId" TEXT NOT NULL,
    "status" "CourierRouteStatus" NOT NULL DEFAULT 'DRAFT',
    "startedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CourierRoute_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StopAssignment" (
    "id" TEXT NOT NULL,
    "stopId" TEXT NOT NULL,
    "courierId" TEXT NOT NULL,
    "status" "StopAssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
    "assignedByType" "ActorType",
    "assignedById" TEXT,
    "releaseReason" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),
    "releasedAt" TIMESTAMP(3),

    CONSTRAINT "StopAssignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOrigin_businessId_key" ON "LogisticsOrigin"("businessId");

-- CreateIndex
CREATE INDEX "LogisticsOrigin_isActive_name_idx" ON "LogisticsOrigin"("isActive", "name");

-- CreateIndex
CREATE INDEX "LogisticsOrigin_phone_idx" ON "LogisticsOrigin"("phone");

-- CreateIndex
CREATE INDEX "DeliveryStop_activeCourierId_status_idx" ON "DeliveryStop"("activeCourierId", "status");

-- CreateIndex
CREATE INDEX "DeliveryStop_commandId_status_idx" ON "DeliveryStop"("commandId", "status");

-- CreateIndex
CREATE INDEX "DeliveryStop_routeId_sequence_idx" ON "DeliveryStop"("routeId", "sequence");

-- CreateIndex
CREATE INDEX "DeliveryStop_status_idx" ON "DeliveryStop"("status");

-- CreateIndex
CREATE INDEX "CourierRoute_courierId_status_idx" ON "CourierRoute"("courierId", "status");

-- CreateIndex
CREATE INDEX "StopAssignment_stopId_status_idx" ON "StopAssignment"("stopId", "status");

-- CreateIndex
CREATE INDEX "StopAssignment_courierId_status_idx" ON "StopAssignment"("courierId", "status");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_businessId_businessStatus_createdAt_idx" ON "DeliveryCommandV2"("businessId", "businessStatus", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_logisticsOriginId_createdAt_idx" ON "DeliveryCommandV2"("logisticsOriginId", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_logisticsStatus_createdAt_idx" ON "DeliveryCommandV2"("logisticsStatus", "createdAt");

-- AddForeignKey
ALTER TABLE "DeliveryCommandV2" ADD CONSTRAINT "DeliveryCommandV2_logisticsOriginId_fkey" FOREIGN KEY ("logisticsOriginId") REFERENCES "LogisticsOrigin"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryStop" ADD CONSTRAINT "DeliveryStop_commandId_fkey" FOREIGN KEY ("commandId") REFERENCES "DeliveryCommandV2"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryStop" ADD CONSTRAINT "DeliveryStop_routeId_fkey" FOREIGN KEY ("routeId") REFERENCES "CourierRoute"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryStop" ADD CONSTRAINT "DeliveryStop_activeCourierId_fkey" FOREIGN KEY ("activeCourierId") REFERENCES "Courier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CourierRoute" ADD CONSTRAINT "CourierRoute_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "Courier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StopAssignment" ADD CONSTRAINT "StopAssignment_stopId_fkey" FOREIGN KEY ("stopId") REFERENCES "DeliveryStop"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StopAssignment" ADD CONSTRAINT "StopAssignment_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "Courier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
