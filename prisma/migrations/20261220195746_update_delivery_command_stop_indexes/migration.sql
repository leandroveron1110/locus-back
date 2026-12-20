-- DropIndex
DROP INDEX "DeliveryCommandV2_businessId_businessStatus_createdAt_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_deliveryCompanyId_businessStatus_createdA_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_deliveryCompanyId_createdAt_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_deliveryCompanyId_logisticsStatus_created_idx";

-- DropIndex
DROP INDEX "DeliveryCommandV2_deliveryCompanyId_source_createdAt_idx";

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_logisticsOriginId_logisticsStatus_created_idx" ON "DeliveryCommandV2"("logisticsOriginId", "logisticsStatus", "createdAt");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_logisticsOriginId_updatedAt_idx" ON "DeliveryCommandV2"("logisticsOriginId", "updatedAt");

-- CreateIndex
CREATE INDEX "DeliveryStop_id_deliveryCompanyId_status_idx" ON "DeliveryStop"("id", "deliveryCompanyId", "status");
