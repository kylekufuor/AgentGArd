-- CreateTable
CREATE TABLE "block_response_configs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "theme" TEXT NOT NULL DEFAULT 'dark',
    "blockMode" TEXT NOT NULL DEFAULT 'branded',
    "customMessage" TEXT,
    "showBranding" BOOLEAN NOT NULL DEFAULT true,
    "showThreatType" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "block_response_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "block_response_configs_userId_key" ON "block_response_configs"("userId");

-- CreateIndex
CREATE INDEX "block_response_configs_userId_idx" ON "block_response_configs"("userId");

-- AddForeignKey
ALTER TABLE "block_response_configs" ADD CONSTRAINT "block_response_configs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
