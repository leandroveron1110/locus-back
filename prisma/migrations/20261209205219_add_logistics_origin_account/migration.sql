/*
  Warnings:

  - A unique constraint covering the columns `[businessId,deliveryCompanyId]` on the table `LogisticsOrigin` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "LogisticsOrigin_businessId_key";

-- CreateTable
CREATE TABLE "LogisticsOriginAccount" (
    "id" TEXT NOT NULL,
    "logisticsOriginId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LogisticsOriginAccount_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOriginAccount_logisticsOriginId_key" ON "LogisticsOriginAccount"("logisticsOriginId");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOriginAccount_email_key" ON "LogisticsOriginAccount"("email");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOrigin_businessId_deliveryCompanyId_key" ON "LogisticsOrigin"("businessId", "deliveryCompanyId");

-- AddForeignKey
ALTER TABLE "LogisticsOriginAccount" ADD CONSTRAINT "LogisticsOriginAccount_logisticsOriginId_fkey" FOREIGN KEY ("logisticsOriginId") REFERENCES "LogisticsOrigin"("id") ON DELETE CASCADE ON UPDATE CASCADE;
