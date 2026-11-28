-- AlterTable
ALTER TABLE "DeliveryCommandV2" ADD COLUMN     "logisticsNodeId" TEXT;

-- AlterTable
ALTER TABLE "negocios" ADD COLUMN     "logisticsNodeId" TEXT;

-- CreateTable
CREATE TABLE "logistics_nodes" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "polygon" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "logistics_nodes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "logistics_node_neighbors" (
    "id" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "neighborNodeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "logistics_node_neighbors_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "logistics_nodes_code_key" ON "logistics_nodes"("code");

-- CreateIndex
CREATE INDEX "logistics_nodes_isActive_idx" ON "logistics_nodes"("isActive");

-- CreateIndex
CREATE INDEX "logistics_node_neighbors_nodeId_idx" ON "logistics_node_neighbors"("nodeId");

-- CreateIndex
CREATE INDEX "logistics_node_neighbors_neighborNodeId_idx" ON "logistics_node_neighbors"("neighborNodeId");

-- CreateIndex
CREATE UNIQUE INDEX "logistics_node_neighbors_nodeId_neighborNodeId_key" ON "logistics_node_neighbors"("nodeId", "neighborNodeId");

-- CreateIndex
CREATE INDEX "DeliveryCommandV2_logisticsNodeId_idx" ON "DeliveryCommandV2"("logisticsNodeId");

-- CreateIndex
CREATE INDEX "negocios_logisticsNodeId_idx" ON "negocios"("logisticsNodeId");

-- AddForeignKey
ALTER TABLE "negocios" ADD CONSTRAINT "negocios_logisticsNodeId_fkey" FOREIGN KEY ("logisticsNodeId") REFERENCES "logistics_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logistics_node_neighbors" ADD CONSTRAINT "logistics_node_neighbors_nodeId_fkey" FOREIGN KEY ("nodeId") REFERENCES "logistics_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "logistics_node_neighbors" ADD CONSTRAINT "logistics_node_neighbors_neighborNodeId_fkey" FOREIGN KEY ("neighborNodeId") REFERENCES "logistics_nodes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeliveryCommandV2" ADD CONSTRAINT "DeliveryCommandV2_logisticsNodeId_fkey" FOREIGN KEY ("logisticsNodeId") REFERENCES "logistics_nodes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
