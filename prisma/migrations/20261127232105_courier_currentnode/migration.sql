-- AlterTable
ALTER TABLE "Courier" ADD COLUMN     "currentNodeId" TEXT,
ADD COLUMN     "lastSeenAt" TIMESTAMP(3),
ADD COLUMN     "targetNodeId" TEXT;

-- CreateIndex
CREATE INDEX "Courier_deliveryCompanyId_status_currentNodeId_idx" ON "Courier"("deliveryCompanyId", "status", "currentNodeId");

-- CreateIndex
CREATE INDEX "Courier_deliveryCompanyId_status_targetNodeId_idx" ON "Courier"("deliveryCompanyId", "status", "targetNodeId");

-- CreateIndex
CREATE INDEX "Courier_lastSeenAt_idx" ON "Courier"("lastSeenAt");
