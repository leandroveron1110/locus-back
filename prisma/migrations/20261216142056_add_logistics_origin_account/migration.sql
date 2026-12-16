/*
  Warnings:

  - You are about to drop the column `email` on the `LogisticsOriginAccount` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[username]` on the table `LogisticsOriginAccount` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[phone]` on the table `LogisticsOriginAccount` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `username` to the `LogisticsOriginAccount` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "LogisticsOriginAccount_email_key";

-- AlterTable
ALTER TABLE "LogisticsOriginAccount" DROP COLUMN "email",
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "username" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOriginAccount_username_key" ON "LogisticsOriginAccount"("username");

-- CreateIndex
CREATE UNIQUE INDEX "LogisticsOriginAccount_phone_key" ON "LogisticsOriginAccount"("phone");
