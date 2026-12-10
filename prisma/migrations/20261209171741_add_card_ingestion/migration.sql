-- CreateEnum
CREATE TYPE "IngestStatus" AS ENUM ('NONE', 'PENDING', 'READY', 'FAILED');

-- AlterTable
ALTER TABLE "Card" ADD COLUMN     "extractedText" TEXT,
ADD COLUMN     "ingestError" TEXT,
ADD COLUMN     "ingestStatus" "IngestStatus" NOT NULL DEFAULT 'NONE';
