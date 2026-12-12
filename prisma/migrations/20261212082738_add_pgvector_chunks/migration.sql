CREATE EXTENSION IF NOT EXISTS vector;

-- CreateTable
CREATE TABLE "CardChunk" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "chunkIndex" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "embedding" vector(768),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CardChunk_cardId_idx" ON "CardChunk"("cardId");

-- AddForeignKey
ALTER TABLE "CardChunk" ADD CONSTRAINT "CardChunk_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX "CardChunk_embedding_idx"
ON "CardChunk" USING hnsw ("embedding" vector_cosine_ops);
