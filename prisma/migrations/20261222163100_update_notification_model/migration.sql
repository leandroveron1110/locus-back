/*
  Warnings:

  - The `targetEntityType` column on the `Notification` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Made the column `priority` on table `Notification` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "NotificationEntityType" AS ENUM ('USER', 'BUSINESS', 'LOGISTICS_ORIGIN', 'DELIVERY_BASE', 'COURIER');

-- AlterEnum
ALTER TYPE "NotificationCategory" ADD VALUE 'LOGISTICS';

-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "dedupeKey" TEXT,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "readAt" TIMESTAMP(3),
ADD COLUMN     "sourceEntityId" TEXT,
ADD COLUMN     "sourceEntityType" "NotificationEntityType",
ALTER COLUMN "priority" SET NOT NULL,
DROP COLUMN "targetEntityType",
ADD COLUMN     "targetEntityType" "NotificationEntityType" NOT NULL DEFAULT 'USER';

-- CreateIndex
CREATE INDEX "Notification_targetEntityId_targetEntityType_isRead_timesta_idx" ON "Notification"("targetEntityId", "targetEntityType", "isRead", "timestamp" DESC);

-- CreateIndex
CREATE INDEX "Notification_targetEntityId_targetEntityType_isRead_idx" ON "Notification"("targetEntityId", "targetEntityType", "isRead");

-- CreateIndex
CREATE INDEX "Notification_dedupeKey_timestamp_idx" ON "Notification"("dedupeKey", "timestamp" DESC);
