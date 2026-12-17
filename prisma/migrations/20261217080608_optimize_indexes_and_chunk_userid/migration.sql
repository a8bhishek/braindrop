/*
  Warnings:

  - A unique constraint covering the columns `[cardId,chunkIndex]` on the table `CardChunk` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `userId` to the `CardChunk` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "CardChunk_cardId_idx";

-- AlterTable
ALTER TABLE "CardChunk" ADD COLUMN "userId" TEXT;

UPDATE "CardChunk" cc
SET "userId" = c."userId"
FROM "Card" c
WHERE c."id" = cc."cardId";

ALTER TABLE "CardChunk" ALTER COLUMN "userId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "Card_userId_createdAt_idx" ON "Card"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Card_userId_type_idx" ON "Card"("userId", "type");

-- CreateIndex
CREATE INDEX "CardChunk_userId_idx" ON "CardChunk"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "CardChunk_cardId_chunkIndex_key" ON "CardChunk"("cardId", "chunkIndex");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");
