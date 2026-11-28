/*
  Warnings:

  - You are about to drop the column `zoneId` on the `LogisticsOrigin` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "LogisticsOrigin" DROP COLUMN "zoneId",
ADD COLUMN     "logisticsNodeId" TEXT;

-- AddForeignKey
ALTER TABLE "LogisticsOrigin" ADD CONSTRAINT "LogisticsOrigin_logisticsNodeId_fkey" FOREIGN KEY ("logisticsNodeId") REFERENCES "logistics_nodes"("id") ON DELETE SET NULL ON UPDATE CASCADE;
