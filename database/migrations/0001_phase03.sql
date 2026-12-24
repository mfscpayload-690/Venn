-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "githubId" TEXT NOT NULL,
    "githubLogin" TEXT NOT NULL,
    "githubAvatar" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "tier" TEXT NOT NULL DEFAULT 'free',
    "apiKeyHash" TEXT,
    "slackWebhookUrl" TEXT,
    "emailNotification" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "Vulnerability" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "cveId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "cvssScore" REAL,
    "cvssVector" TEXT,
    "publishedDate" DATETIME,
    "lastModifiedDate" DATETIME,
    "configurations" TEXT,
    "vulnStatus" TEXT,
    "affectedProducts" TEXT NOT NULL,
    "references" TEXT NOT NULL,
    "isKnownExploited" BOOLEAN NOT NULL DEFAULT false,
    "exploitMaturity" TEXT,
    "pocUrl" TEXT,
    "summaryEn" TEXT,
    "remediationGuidance" TEXT,
    "feedSourceId" TEXT,
    "lastIngested" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Watchlist" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "products" TEXT NOT NULL,
    "reviewItems" TEXT NOT NULL DEFAULT '[]',
    "minCvssScore" REAL NOT NULL DEFAULT 7.0,
    "alertOnKevOnly" BOOLEAN NOT NULL DEFAULT false,
    "requirePoC" BOOLEAN NOT NULL DEFAULT false,
    "notifyEmail" BOOLEAN NOT NULL DEFAULT true,
    "notifySlack" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Watchlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Alert" (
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
    CONSTRAINT "Alert_vulnerabilityId_fkey" FOREIGN KEY ("vulnerabilityId") REFERENCES "Vulnerability" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Alert_watchlistId_fkey" FOREIGN KEY ("watchlistId") REFERENCES "Watchlist" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RiskSnapshot" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "snapshotDate" DATETIME NOT NULL,
    "criticalCount" INTEGER NOT NULL DEFAULT 0,
    "highCount" INTEGER NOT NULL DEFAULT 0,
    "mediumCount" INTEGER NOT NULL DEFAULT 0,
    "lowCount" INTEGER NOT NULL DEFAULT 0,
    "trend7d" REAL,
    "activeExploitCount" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "RiskSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Report" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "format" TEXT NOT NULL DEFAULT 'markdown',
    "generatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reportType" TEXT NOT NULL,
    "watchlistId" INTEGER,
    "dateRange" TEXT,
    CONSTRAINT "Report_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "details" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "FeedMetadata" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "feedSource" TEXT NOT NULL,
    "lastSyncTime" DATETIME NOT NULL,
    "lastSyncStatus" TEXT NOT NULL DEFAULT 'pending',
    "entriesAdded" INTEGER NOT NULL DEFAULT 0,
    "entriesUpdated" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_githubId_key" ON "User"("githubId");

-- CreateIndex
CREATE UNIQUE INDEX "User_apiKeyHash_key" ON "User"("apiKeyHash");

-- CreateIndex
CREATE UNIQUE INDEX "Vulnerability_cveId_key" ON "Vulnerability"("cveId");

-- CreateIndex
CREATE INDEX "Vulnerability_cvssScore_idx" ON "Vulnerability"("cvssScore");

-- CreateIndex
CREATE INDEX "Vulnerability_publishedDate_idx" ON "Vulnerability"("publishedDate");

-- CreateIndex
CREATE INDEX "Vulnerability_isKnownExploited_idx" ON "Vulnerability"("isKnownExploited");

-- CreateIndex
CREATE INDEX "Watchlist_userId_idx" ON "Watchlist"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Watchlist_userId_name_key" ON "Watchlist"("userId", "name");

-- CreateIndex
CREATE INDEX "Alert_userId_idx" ON "Alert"("userId");

-- CreateIndex
CREATE INDEX "Alert_vulnerabilityId_idx" ON "Alert"("vulnerabilityId");

-- CreateIndex
CREATE INDEX "Alert_watchlistId_idx" ON "Alert"("watchlistId");

-- CreateIndex
CREATE INDEX "Alert_acknowledged_idx" ON "Alert"("acknowledged");

-- CreateIndex
CREATE INDEX "Alert_createdAt_idx" ON "Alert"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_userId_vulnerabilityId_watchlistId_key" ON "Alert"("userId", "vulnerabilityId", "watchlistId");

-- CreateIndex
CREATE INDEX "RiskSnapshot_userId_idx" ON "RiskSnapshot"("userId");

-- CreateIndex
CREATE INDEX "RiskSnapshot_snapshotDate_idx" ON "RiskSnapshot"("snapshotDate");

-- CreateIndex
CREATE UNIQUE INDEX "RiskSnapshot_userId_snapshotDate_key" ON "RiskSnapshot"("userId", "snapshotDate");

-- CreateIndex
CREATE INDEX "Report_userId_idx" ON "Report"("userId");

-- CreateIndex
CREATE INDEX "Report_generatedAt_idx" ON "Report"("generatedAt");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "FeedMetadata_feedSource_key" ON "FeedMetadata"("feedSource");
