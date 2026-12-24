-- RedefineTables
CREATE TABLE "new_Alert" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "vulnerabilityId" INTEGER NOT NULL,
    "watchlistId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "eligible" BOOLEAN NOT NULL DEFAULT false,
    "riskEvidence" TEXT,
    "riskScore" REAL NOT NULL,
    "severity" TEXT NOT NULL,
    "acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "acknowledgedAt" DATETIME,
    "dismissedAt" DATETIME,
    "comment" TEXT,
    "emailSent" BOOLEAN NOT NULL DEFAULT false,
    "slackSent" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Alert_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Alert_vulnerabilityId_fkey" FOREIGN KEY ("vulnerabilityId") REFERENCES "Vulnerability" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Alert_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "Watchlist" ("id") ON DELETE NO ACTION ON UPDATE CASCADE
);
INSERT INTO "new_Alert" ("acknowledged", "acknowledgedAt", "comment", "createdAt", "dismissedAt", "eligible", "emailSent", "id", "riskEvidence", "riskScore", "severity", "slackSent", "userId", "vulnerabilityId", "watchlistId") SELECT "acknowledged", "acknowledgedAt", "comment", "createdAt", "dismissedAt", "eligible", "emailSent", "id", "riskEvidence", "riskScore", "severity", "slackSent", "userId", "vulnerabilityId", "watchlistId" FROM "Alert";
DROP TABLE "Alert";
ALTER TABLE "new_Alert" RENAME TO "Alert";
CREATE INDEX "Alert_userId_eligible_acknowledged_riskScore_idx" ON "Alert"("userId", "eligible", "acknowledged", "riskScore");
CREATE INDEX "Alert_vulnerabilityId_idx" ON "Alert"("vulnerabilityId");
CREATE INDEX "Alert_watchlistId_eligible_acknowledged_idx" ON "Alert"("watchlistId", "eligible", "acknowledged");
CREATE INDEX "Alert_acknowledged_idx" ON "Alert"("acknowledged");
CREATE INDEX "Alert_createdAt_idx" ON "Alert"("createdAt");
CREATE UNIQUE INDEX "Alert_userId_vulnerabilityId_watchlistId_key" ON "Alert"("userId", "vulnerabilityId", "watchlistId");
