/*
  Warnings:

  - Added the required column `contactNumber` to the `Order` table without a default value. This is not possible if the table is not empty.
  - Added the required column `dropAddress` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "contactNumber" TEXT NOT NULL,
ADD COLUMN     "dropAddress" TEXT NOT NULL;
