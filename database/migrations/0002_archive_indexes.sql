-- DropIndex
DROP INDEX "Watchlist_userId_idx";

-- DropIndex
DROP INDEX "Alert_userId_idx";

-- DropIndex
DROP INDEX "Alert_watchlistId_idx";

-- AlterTable
ALTER TABLE "Watchlist" ADD COLUMN "archivedAt" DATETIME;

-- CreateIndex
CREATE INDEX "Vulnerability_lastModifiedDate_idx" ON "Vulnerability"("lastModifiedDate");

-- CreateIndex
CREATE INDEX "Watchlist_userId_archivedAt_createdAt_idx" ON "Watchlist"("userId", "archivedAt", "createdAt");

-- CreateIndex
CREATE INDEX "Alert_userId_eligible_acknowledged_riskScore_idx" ON "Alert"("userId", "eligible", "acknowledged", "riskScore");

-- CreateIndex
CREATE INDEX "Alert_watchlistId_eligible_acknowledged_idx" ON "Alert"("watchlistId", "eligible", "acknowledged");
