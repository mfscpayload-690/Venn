# VENN
## Master Implementation Prompt for AI-Assisted Development

**Project Status**: MVP Development (Vibe Coding)  
**Timeline**: 16 weeks to production  
**AI Agents**: Google Antigravity, Kiro IDE, Codex  
**Deployment**: Vercel (Frontend) + HuggingFace Spaces (Backend)  
**Created**: 2026-06-12

---

## SECTION 1: PROJECT VISION & POSITIONING

### 1.1 Core Problem Statement
Developers, DevOps engineers, and security teams lack actionable vulnerability intelligence. Existing solutions have critical gaps:

- **NVD/CVE dashboards**: Raw data without context (CVSS scores alone are useless)
- **Dependabot/Snyk**: Framework-specific, overwhelm with false positives
- **Commercial platforms** (Tenable, Rapid7): $$$, overkill for SMBs and indie developers
- **Gap**: No unified platform that combines **authoritative CVE sources** + **contextual risk scoring** + **real-time matching** + **actionable remediation** + **multilingual support**

### 1.2 PVIP's Position
**The vulnerability intelligence platform built for developers and ops teams, not just security teams.**

**Unique selling points**:
1. **Context-aware risk scoring**: CVSS × {KEV active, PoC maturity, user's stack relevance, vendor patch timeline}
2. **Real-time watchlist matching**: Hourly ingestion → instant alerts when *your* stack is affected
3. **Multilingual summaries**: Sarvam AI TTS/translation for Hindi/Malayalam/Tamil
4. **Supply chain ready**: Scan `requirements.txt`, `package.json`, `go.mod` for recursive vulns
5. **Integration ecosystem**: Webhooks, SIEM feeds (Splunk/ELK), MISP export, Slack bot
6. **Developer-first UX**: No vendor jargon, clear "impact on your setup" explanations

### 1.3 Target Users (Personas)
1. **DevOps Engineer** (Primary): "I have 200 servers. I need to know which CVEs actually matter."
2. **Security Engineer/CISO**: "I need to prove vulnerability posture to the board."
3. **Security Researcher/Enthusiast**: "I want to see correlations between exploits and CVEs."

---

## SECTION 2: TECHNICAL ARCHITECTURE

### 2.1 Data Flow Overview
```
THREAT INTELLIGENCE INGESTION (External)
    ↓
[CVE Program (MITRE), NVD/NIST, CISA KEV, Exploit DB, ...]
    ↓
FEED AGGREGATOR (Nuxt Server Route + Worker)
    ├─ Scheduled Sync (Hourly)
    ├─ Deduplication & Schema Mapping
    └─ Update PostgreSQL
    ↓
NLP/ENRICHMENT ENGINE
    ├─ Extract CVSS, product tags via regex
    ├─ Sarvam AI translation (summaries)
    └─ Vendor alias normalization
    ↓
INTELLIGENT PROCESSING
    ├─ Risk Scoring Engine (CVSS + context)
    └─ Watchlist Matcher (Product tags → user watchlists)
    ↓
PERSISTENCE & ALERTS
    ├─ PostgreSQL (CVE corpus, user data)
    ├─ Redis Queue (alert jobs, caching)
    └─ Notification Hub (Email, Slack, webhooks)
    ↓
USER-FACING FEATURES (Nuxt Frontend + Backend API)
    ├─ Dashboard (risk summary, trends)
    ├─ Watchlists (CRUD)
    ├─ Search & Analysis
    └─ Reports (AI-generated)
    ↓
INTELLIGENCE EXPORT & INTEGRATIONS
    ├─ API Gateway (REST/GraphQL, rate-limited)
    ├─ SIEM Export (Splunk, ELK feeds)
    ├─ Threat Intel (OpenTAXII, MISP feed)
    └─ Webhooks (3rd-party apps, custom workflows)
```

### 2.2 Technology Stack

#### Frontend (Vercel)
- **Framework**: Nuxt 4 (Vue 3, Composition API)
- **Language**: TypeScript
- **Styling**: TailwindCSS + shadcn/nuxt
- **State Management**: TanStack Query (data fetching, caching)
- **Charts**: Recharts (risk trends, heatmaps)
- **Auth**: Nuxt Auth (GitHub OAuth initial, SAML later)
- **Deployment**: Vercel (auto-deploy on push, serverless)

#### Backend (HuggingFace Spaces / Vercel Edge Functions Hybrid)
- **Framework**: Nuxt Server Routes (H3 HTTP framework)
- **Language**: TypeScript
- **Database ORM**: Prisma (PostgreSQL)
- **Job Queue**: Bull Queue (Redis-backed, runs locally in dev, Vercel Cron for prod)
- **API Style**: REST (v1), GraphQL (Phase 2)
- **Auth**: JWT (Nuxt AuthJS)
- **Deployment**:
  - **Primary**: Vercel Edge Functions (API routes, scheduled cron jobs)
  - **Fallback**: HuggingFace Spaces (if Vercel cron too restrictive; containerized Node.js)

#### Database
- **Primary DB**: PostgreSQL (Vercel Postgres or Neon)
- **Cache Layer**: Redis (Vercel KV or Upstash)
- **Full-text search**: PostgreSQL `tsvector` (MVP), Elasticsearch (Phase 2+)

#### Threat Intelligence Integrations
- **NVD Feed**: https://services.nvd.nist.gov/rest/json/cves/2.0
- **CISA KEV**: https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json
- **Exploit DB**: Custom scraper or API (edb.json)
- **CPE Parser**: Native JS (CPE 2.3 standard)
- **Sarvam AI**: Translation API (500K chars/month free credits)

#### External Services
- **Sarvam AI**: Multilingual translation + TTS (summaries, audit briefs)
- **GitHub OAuth**: Developer auth
- **Stripe**: Payment processing (Pro/Business tiers)
- **Slack API**: Bot integration (Phase 2)
- **SendGrid**: Email notifications
- **Vercel/Neon**: PostgreSQL hosting
- **Upstash**: Redis (serverless)

### 2.3 Repository Structure
```
pvip/
├── .env.example                    # Environment variables template
├── .github/
│   ├── workflows/
│   │   ├── test.yml               # Run on PR
│   │   └── deploy.yml             # Deploy on main
│   └── ...
├── server/
│   ├── api/
│   │   ├── vulnerabilities/
│   │   │   ├── index.ts           # GET /api/vulnerabilities (search, filter)
│   │   │   ├── [id].ts            # GET /api/vulnerabilities/:id (detail)
│   │   │   └── trending.ts        # GET /api/vulnerabilities/trending
│   │   ├── watchlists/
│   │   │   ├── index.ts           # GET/POST /api/watchlists
│   │   │   └── [id].ts            # GET/PUT/DELETE /api/watchlists/:id
│   │   ├── alerts/
│   │   │   ├── index.ts           # GET /api/alerts (user's matched alerts)
│   │   │   └── [id]/ack.ts        # POST acknowledge alert
│   │   ├── reports/
│   │   │   └── index.ts           # POST generate report (AI summary)
│   │   ├── auth/
│   │   │   ├── login.ts           # GitHub OAuth init
│   │   │   ├── callback.ts        # GitHub OAuth callback
│   │   │   └── logout.ts
│   │   ├── integrations/
│   │   │   ├── webhook.ts         # POST webhook for 3rd-party
│   │   │   ├── siem/
│   │   │   │   ├── splunk.ts
│   │   │   │   └── elk.ts
│   │   │   └── misp.ts            # OpenTAXII feed export
│   │   └── health.ts              # GET /api/health (liveness probe)
│   ├── db/
│   │   ├── schema.prisma          # Prisma schema (ORM definition)
│   │   ├── seed.ts                # Seed NVD dump on first run
│   │   └── migrations/            # Prisma migrations folder
│   ├── middleware/
│   │   ├── auth.ts                # JWT validation middleware
│   │   ├── rateLimit.ts           # Rate limiting (API quotas)
│   │   └── cors.ts
│   ├── workers/
│   │   ├── ingest-feed.ts         # Hourly cron: fetch CVE feeds
│   │   ├── risk-scorer.ts         # Daily: recalculate risk scores
│   │   ├── alert-dispatcher.ts    # Hourly: match watchlists, send notifications
│   │   ├── cache-warmer.ts        # Warm Redis cache with trending vulns
│   │   └── cleanup.ts             # Weekly: purge old alerts
│   ├── lib/
│   │   ├── sarvam-client.ts       # Sarvam AI API integration (TTS, translation)
│   │   ├── nvd-parser.ts          # Parse NVD JSON feed, extract CPE
│   │   ├── cisa-kev-parser.ts     # Parse CISA KEV JSON
│   │   ├── cpe-utils.ts           # CPE matching logic
│   │   ├── risk-engine.ts         # Risk scoring algorithm
│   │   ├── notification.ts        # Email + Slack helpers
│   │   ├── auth-helpers.ts        # JWT generation/validation
│   │   └── db-helpers.ts          # Database query helpers
│   ├── middleware.ts              # Nuxt middleware entry
│   └── tsconfig.json
├── app/
│   ├── layouts/
│   │   ├── default.vue
│   │   └── auth.vue
│   ├── pages/
│   │   ├── index.vue              # Dashboard (login redirect if not auth)
│   │   ├── vulnerabilities/
│   │   │   ├── index.vue          # Search & explore CVEs
│   │   │   └── [id].vue           # CVE detail page
│   │   ├── watchlists/
│   │   │   ├── index.vue          # List user's watchlists
│   │   │   ├── [id].vue           # Edit watchlist
│   │   │   └── create.vue         # Create new watchlist
│   │   ├── alerts/
│   │   │   └── index.vue          # User's matched alerts
│   │   ├── reports/
│   │   │   ├── index.vue          # List generated reports
│   │   │   └── [id].vue           # View report detail
│   │   ├── settings/
│   │   │   ├── profile.vue
│   │   │   ├── notifications.vue
│   │   │   └── api-keys.vue
│   │   ├── login.vue              # GitHub OAuth login page
│   │   └── 404.vue
│   ├── components/
│   │   ├── DashboardSummary.vue   # Risk cards, severity breakdown
│   │   ├── RiskTrend.vue          # Chart: 7d/30d/90d trends
│   │   ├── VulnTable.vue          # Reusable CVE table (search, alerts page)
│   │   ├── WatchlistForm.vue      # Form to add/edit watchlist
│   │   ├── AlertCard.vue          # Single alert card
│   │   ├── SeverityBadge.vue      # CVSS color badge
│   │   ├── ExploitMaturityBadge.vue
│   │   └── ...
│   ├── composables/
│   │   ├── useVulnerabilities.ts  # Fetch & filter vulns
│   │   ├── useWatchlists.ts       # CRUD watchlists
│   │   ├── useAlerts.ts           # Fetch user's alerts
│   │   ├── useAuth.ts             # Auth state management
│   │   └── usePagination.ts       # Table pagination helper
│   ├── app.vue                    # Root layout
│   ├── app.config.ts              # Nuxt app config
│   └── nuxt.config.ts             # Nuxt configuration
├── prisma/
│   └── schema.prisma              # Database schema (tables, relations)
├── public/
│   ├── logo.svg
│   ├── favicon.ico
│   └── ...
├── tests/
│   ├── unit/
│   │   ├── risk-engine.test.ts
│   │   ├── cpe-utils.test.ts
│   │   └── ...
│   ├── e2e/
│   │   ├── auth.e2e.ts
│   │   ├── watchlist-flow.e2e.ts
│   │   └── ...
│   └── fixtures/
│       └── sample-cves.json       # Mock CVE data for testing
├── docs/
│   ├── API.md                     # REST API documentation
│   ├── ARCHITECTURE.md            # System design deep-dive
│   ├── DEPLOYMENT.md              # Vercel + HF Spaces setup
│   ├── RISK_SCORING.md            # Risk algorithm explanation
│   └── THREAT_INTEL_SOURCES.md    # Feed sources & refresh rates
├── .env.example                   # Environment template
├── .gitignore
├── package.json
├── pnpm-lock.yaml
├── tsconfig.json
├── vitest.config.ts               # Test configuration
└── README.md
```

---

## SECTION 3: DETAILED DATA MODELS & DATABASE SCHEMA

### 3.1 Prisma Schema (server/db/schema.prisma)
```prisma
// This file is the single source of truth for database structure

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model User {
  id                String    @id @default(cuid())
  email             String    @unique
  name              String?
  githubId          String    @unique
  githubLogin       String
  githubAvatar      String?
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  tier              String    @default("free") // free, pro, business, enterprise
  apiKeyHash        String?   @unique
  slackWebhookUrl   String?
  emailNotification Boolean   @default(true)
  
  watchlists        Watchlist[]
  alerts            Alert[]
  riskSnapshots     RiskSnapshot[]
  reports           Report[]
  auditLogs         AuditLog[]
}

model Vulnerability {
  id                  Int       @id @default(autoincrement())
  cveId               String    @unique @db.VarChar(20)
  description         String    @db.Text
  cvssScore           Float     // 0-10, from NVD
  cvssVector          String?   @db.VarChar(100) // CVSS:3.1/AV:N/AC:L/...
  publishedDate       DateTime
  lastModifiedDate    DateTime  @updatedAt
  
  // Affected products: {"vendor": "...", "product": "...", "versions": [...]}
  affectedProducts    Json      @db.Json
  
  // References: [{"url": "...", "type": "vendor_fix"}, ...]
  references          Json      @db.Json
  
  // Threat intelligence enrichment
  isKnownExploited    Boolean   @default(false) // From CISA KEV
  exploitMaturity     String?   @db.VarChar(50) // POC_AVAILABLE, ACTIVE_EXPLOITATION, FUNCTIONAL, PROOF_OF_CONCEPT, UNPROVEN
  pocUrl              String?   // Link to PoC if available
  
  // AI-generated content
  summaryEn           String?   @db.Text // English summary
  summaryHi           String?   @db.Text // Hindi summary (Sarvam)
  summaryMa           String?   @db.Text // Malayalam summary
  remediationGuidance String?   @db.Text // How to fix it
  
  // Internal metadata
  feedSourceId        String?   // Which feed ingested this (nvd, cisa, edb)
  lastIngested        DateTime  @default(now())
  
  // Full-text search index (PostgreSQL tsvector)
  searchVector        Unsupported("tsvector")?
  
  // Relations
  alerts              Alert[]
  
  @@index([cvssScore])
  @@index([publishedDate])
  @@index([isKnownExploited])
  @@fulltext([description, summaryEn], map: "cve_fulltext")
}

model Watchlist {
  id          Int       @id @default(autoincrement())
  userId      String
  name        String    @db.VarChar(100)
  description String?   @db.Text
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt
  
  // Products to monitor: [
  //   { vendor: "ubuntu", product: "linux", versions: ["22.04", "20.04"], type: "os" },
  //   { vendor: "postgresql", product: "postgresql", versions: ["*"], type: "database" },
  //   { vendor: "nginx", product: "nginx", versions: ["1.24.*"], type: "webserver" }
  // ]
  products    Json      @db.Json
  
  // Alert rules
  minCvssScore      Float     @default(7.0)
  alertOnKevOnly    Boolean   @default(false)
  requirePoC        Boolean   @default(false)
  
  // Notification preferences (override user defaults)
  notifyEmail       Boolean   @default(true)
  notifySlack       Boolean   @default(false)
  
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  alerts      Alert[]
  
  @@unique([userId, name])
  @@index([userId])
}

model Alert {
  id                Int       @id @default(autoincrement())
  userId            String
  vulnerabilityId   Int
  watchlistId       Int
  createdAt         DateTime  @default(now())
  
  // Computed at creation time
  riskScore         Float     // Result of risk engine
  severity          String    @db.VarChar(20) // critical, high, medium, low
  
  // User interactions
  acknowledged      Boolean   @default(false)
  acknowledgedAt    DateTime?
  dismissedAt       DateTime?
  
  // Notification delivery status
  emailSent         Boolean   @default(false)
  slackSent         Boolean   @default(false)
  
  user              User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  vulnerability     Vulnerability @relation(fields: [vulnerabilityId], references: [id], onDelete: Cascade)
  watchlist         Watchlist @relation(fields: [watchlistId], references: [id], onDelete: Cascade)
  
  @@unique([userId, vulnerabilityId, watchlistId])
  @@index([userId])
  @@index([vulnerabilityId])
  @@index([watchlistId])
  @@index([acknowledged])
  @@index([createdAt])
}

model RiskSnapshot {
  id              Int       @id @default(autoincrement())
  userId          String
  snapshotDate    DateTime  // Date of the snapshot (not creation time)
  
  // Severity breakdown
  criticalCount   Int       @default(0) // CVSS 9.0-10.0
  highCount       Int       @default(0) // CVSS 7.0-8.9
  mediumCount     Int       @default(0) // CVSS 4.0-6.9
  lowCount        Int       @default(0) // CVSS 0-3.9
  
  // Trend analysis
  trend7d         Float?    // Slope of risk over 7 days (-1.0 to 1.0)
  activeExploitCount Int    @default(0)
  
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@unique([userId, snapshotDate])
  @@index([userId])
  @@index([snapshotDate])
}

model Report {
  id              Int       @id @default(autoincrement())
  userId          String
  title           String    @db.VarChar(200)
  content         String    @db.Text // Markdown
  format          String    @default("markdown") // markdown, html, pdf
  generatedAt     DateTime  @default(now())
  
  // Report scope
  reportType      String    @db.VarChar(50) // executive_summary, detailed_analysis, compliance_attestation
  watchlistId     Int?      // If scoped to a watchlist
  dateRange       Json?     // { from: "2024-01-01", to: "2024-01-31" }
  
  // AI metadata
  aiModel         String?   @db.VarChar(50) // sarvam, claude, gpt-4
  aiCost          Float?    // Cost in credits/dollars
  
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([generatedAt])
}

model AuditLog {
  id              Int       @id @default(autoincrement())
  userId          String
  action          String    @db.VarChar(100) // create_watchlist, acknowledge_alert, generate_report
  resourceType    String    @db.VarChar(50)  // watchlist, alert, report
  resourceId      String?
  details         Json?
  createdAt       DateTime  @default(now())
  
  user            User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  
  @@index([userId])
  @@index([createdAt])
}

model FeedMetadata {
  id              Int       @id @default(autoincrement())
  feedSource      String    @unique @db.VarChar(100) // nvd, cisa_kev, exploit_db, etc.
  lastSyncTime    DateTime
  lastSyncStatus  String    @default("pending") // pending, success, failed
  entriesAdded    Int       @default(0)
  entriesUpdated  Int       @default(0)
  errorMessage    String?   @db.Text
}
```

### 3.2 Key Relationships & Queries
```typescript
// Example: Get user's unacknowledged alerts with full CVE data
const userAlerts = await prisma.alert.findMany({
  where: {
    userId: "user-id",
    acknowledged: false,
  },
  include: {
    vulnerability: true,
    watchlist: true,
  },
  orderBy: { riskScore: 'desc' },
  take: 50,
});

// Example: Get trending vulnerabilities (last 7 days, not yet in user's watchlists)
const trending = await prisma.vulnerability.findMany({
  where: {
    publishedDate: {
      gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    },
    isKnownExploited: true,
  },
  orderBy: { cvssScore: 'desc' },
  take: 10,
});

// Example: Calculate user's risk posture snapshot
const criticalAlerts = await prisma.alert.count({
  where: {
    userId: "user-id",
    acknowledged: false,
    severity: "critical",
  },
});
```

---

## SECTION 4: THREAT INTELLIGENCE INGESTION & FEED HANDLING

### 4.1 Feed Sources & Refresh Strategy
| Source | URL | Format | Refresh | Priority | Notes |
|---|---|---|---|---|---|
| **NVD (NIST)** | https://services.nvd.nist.gov/rest/json/cves/2.0 | JSON (REST API) | Hourly | P0 | Authoritative, ~300k CVEs |
| **CISA KEV** | https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json | JSON | Daily | P0 | Active exploitation flags |
| **Exploit DB** | https://www.exploit-db.com (scraper or API) | HTML/CSV | Daily | P1 | PoC availability |
| **GitHub Advisories** | https://api.github.com/graphql (SBOM advisories) | GraphQL | Real-time | P1 | Package-specific |
| **Debian Security** | https://security-tracker.debian.org (optional) | Custom | Daily | P2 | For Debian/Ubuntu users |

### 4.2 Ingest Worker (server/workers/ingest-feed.ts)
```typescript
// Run hourly via Vercel Cron or HuggingFace scheduled task

import { PrismaClient } from '@prisma/client';
import { parseNVDFeed, parseCISAKEV, parseExploitDB } from '~/server/lib/feed-parsers';
import { normalizeCPE, deduplicateProducts } from '~/server/lib/cpe-utils';

const prisma = new PrismaClient();

export async function ingestAllFeeds() {
  console.log('[INGEST] Starting feed synchronization...');
  
  try {
    // Step 1: Get last sync timestamp
    const metadata = await prisma.feedMetadata.findUnique({
      where: { feedSource: 'nvd' },
    });
    const lastSync = metadata?.lastSyncTime || new Date(0);
    
    // Step 2: Fetch NVD feed (only NEW CVEs since lastSync)
    console.log('[INGEST] Fetching NVD feed...');
    const nvdResponse = await fetch(
      `https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=${lastSync.toISOString()}`
    );
    const nvdData = await nvdResponse.json();
    
    let nvdAdded = 0, nvdUpdated = 0;
    for (const nvdItem of nvdData.vulnerabilities || []) {
      const cveId = nvdItem.cve.id; // e.g., "CVE-2024-1234"
      const cvssScore = nvdItem.metrics?.cvssMetricV31?.[0]?.cvssData?.baseScore || 0;
      const cvssVector = nvdItem.metrics?.cvssMetricV31?.[0]?.cvssData?.vectorString;
      
      // Parse affected products from CPE matching
      const affectedProducts = extractAffectedProducts(nvdItem.cve.configurations);
      
      // Parse references
      const references = nvdItem.cve.references?.map(ref => ({
        url: ref.url,
        type: ref.tags?.[0] || 'vendor_fix',
      })) || [];
      
      // Check if exists
      const existing = await prisma.vulnerability.findUnique({
        where: { cveId },
      });
      
      if (existing) {
        // Update existing (if severity changed, etc.)
        await prisma.vulnerability.update({
          where: { cveId },
          data: {
            cvssScore,
            cvssVector,
            affectedProducts,
            references,
            lastModifiedDate: new Date(),
          },
        });
        nvdUpdated++;
      } else {
        // Insert new
        await prisma.vulnerability.create({
          data: {
            cveId,
            description: nvdItem.cve.descriptions?.[0]?.value || '',
            cvssScore,
            cvssVector,
            publishedDate: new Date(nvdItem.cve.published),
            affectedProducts,
            references,
            feedSourceId: 'nvd',
          },
        });
        nvdAdded++;
      }
    }
    
    // Step 3: Fetch and merge CISA KEV (flags active exploitation)
    console.log('[INGEST] Fetching CISA KEV catalog...');
    const cisaResponse = await fetch(
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
    );
    const cisaData = await cisaResponse.json();
    
    for (const item of cisaData.vulnerabilities || []) {
      const cveId = item.cveID; // e.g., "CVE-2024-1234"
      
      await prisma.vulnerability.update({
        where: { cveId },
        data: {
          isKnownExploited: true,
          exploitMaturity: 'ACTIVE_EXPLOITATION',
        },
      });
    }
    
    // Step 4: Update feed metadata
    await prisma.feedMetadata.upsert({
      where: { feedSource: 'nvd' },
      create: {
        feedSource: 'nvd',
        lastSyncTime: new Date(),
        lastSyncStatus: 'success',
        entriesAdded: nvdAdded,
        entriesUpdated: nvdUpdated,
      },
      update: {
        lastSyncTime: new Date(),
        lastSyncStatus: 'success',
        entriesAdded: nvdAdded,
        entriesUpdated: nvdUpdated,
      },
    });
    
    console.log(`[INGEST] Completed: Added ${nvdAdded}, Updated ${nvdUpdated}`);
    
  } catch (error) {
    console.error('[INGEST] Failed:', error);
    await prisma.feedMetadata.update({
      where: { feedSource: 'nvd' },
      data: {
        lastSyncStatus: 'failed',
        errorMessage: error.message,
      },
    });
  } finally {
    await prisma.$disconnect();
  }
}

// Helper: Extract affected products from NVD CPE configurations
function extractAffectedProducts(configs: any[]): any[] {
  const products: any[] = [];
  
  for (const config of configs || []) {
    for (const node of config.nodes || []) {
      if (node.negate) continue; // Skip negated matches
      
      for (const cpeMatch of node.cpeMatch || []) {
        const cpe = cpeMatch.criteria; // CPE 2.3: cpe:2.3:a:vendor:product:version:*:*:*:*:*:*:*
        const parts = cpe.split(':');
        
        if (parts.length >= 6) {
          products.push({
            vendor: parts[3],
            product: parts[4],
            version: parts[5],
            type: parts[2], // a=application, o=operating system, h=hardware
          });
        }
      }
    }
  }
  
  // Deduplicate and normalize
  return deduplicateProducts(products);
}

// Export for Vercel Cron
export default async (req: any, res: any) => {
  await ingestAllFeeds();
  res.status(200).json({ message: 'Feed ingestion completed' });
};
```

### 4.3 Cron Configuration (vercel.json)
```json
{
  "crons": [
    {
      "path": "/api/cron/ingest-feeds",
      "schedule": "0 * * * *"
    },
    {
      "path": "/api/cron/recalculate-risks",
      "schedule": "0 2 * * *"
    },
    {
      "path": "/api/cron/dispatch-alerts",
      "schedule": "*/15 * * * *"
    }
  ]
}
```

---

## SECTION 5: RISK SCORING ENGINE (CORE ALGORITHM)

### 5.1 Risk Scoring Logic (server/lib/risk-engine.ts)

The risk score is the **heart of PVIP**. It transforms raw CVSS into **contextual, actionable severity**.

```typescript
import { Vulnerability, Watchlist, User } from '@prisma/client';

export interface RiskContext {
  vulnerability: any; // Full vuln object
  userWatchlist: any; // User's watchlist product definition
  userRiskApartite?: number; // User's risk appetite (0-1, 0=conservative, 1=aggressive)
}

export function calculateRiskScore(context: RiskContext): {
  score: number; // 0-10
  severity: string; // critical, high, medium, low
  factors: {
    baseScore: number;
    kevBoost: number;
    pocBoost: number;
    recencyBoost: number;
    relevanceMultiplier: number;
    patchAvailabilityReduction: number;
  };
} {
  const { vulnerability, userWatchlist } = context;
  
  // ===== STEP 1: Baseline (CVSS) =====
  let baseScore = vulnerability.cvssScore || 0; // 0-10
  
  // ===== STEP 2: Known Exploited Vulnerability (KEV) Boost =====
  // If CISA has flagged this as actively exploited, boost by 30%
  let kevBoost = 1.0;
  if (vulnerability.isKnownExploited) {
    kevBoost = 1.3; // 30% increase
  }
  
  // ===== STEP 3: Exploit Maturity (PoC Availability) =====
  // The more mature the exploit, the higher the risk
  let pocBoost = 1.0;
  switch (vulnerability.exploitMaturity) {
    case 'ACTIVE_EXPLOITATION':
      pocBoost = 1.5; // 50% boost
      break;
    case 'FUNCTIONAL':
      pocBoost = 1.3; // 30% boost
      break;
    case 'POC_AVAILABLE':
      pocBoost = 1.15; // 15% boost
      break;
    case 'PROOF_OF_CONCEPT':
      pocBoost = 1.1; // 10% boost
      break;
    default:
      pocBoost = 1.0;
  }
  
  // ===== STEP 4: Recency Boost =====
  // Newer vulnerabilities are more likely to be exploited before patches
  let recencyBoost = 1.0;
  const daysOld = (Date.now() - new Date(vulnerability.publishedDate).getTime()) 
    / (1000 * 60 * 60 * 24);
  
  if (daysOld <= 7) {
    recencyBoost = 1.2; // 20% boost for vulns < 1 week old
  } else if (daysOld <= 30) {
    recencyBoost = 1.1; // 10% boost for vulns < 1 month old
  } else if (daysOld > 180) {
    recencyBoost = 0.9; // 10% reduction for old unpatched vulns
  }
  
  // ===== STEP 5: Relevance Multiplier (Does this affect the user's stack?) =====
  // This is the KEY differentiator from raw CVSS
  let relevanceMultiplier = 0.5; // Default: 50% relevance for unknown products
  
  if (productMatches(vulnerability.affectedProducts, userWatchlist.products)) {
    relevanceMultiplier = 1.0; // 100% relevance if it affects their exact product
  }
  
  // If version is unaffected, reduce relevance
  const userWatchlistVersion = userWatchlist.products.map((p: any) => p.versions).flat();
  if (!versionMatches(vulnerability.affectedProducts, userWatchlistVersion)) {
    relevanceMultiplier = 0.3; // 30% relevance if product matches but version doesn't
  }
  
  // ===== STEP 6: Patch Availability Reduction =====
  // If a patch is available, users can reduce risk faster
  let patchReduction = 1.0;
  if (vulnerability.references?.some((ref: any) => ref.type === 'vendor_fix')) {
    patchReduction = 0.85; // 15% reduction if vendor has released a patch
  }
  
  // ===== CALCULATE FINAL SCORE =====
  let finalScore = 
    baseScore 
    * kevBoost 
    * pocBoost 
    * recencyBoost 
    * relevanceMultiplier 
    * patchReduction;
  
  // Cap at 10
  finalScore = Math.min(finalScore, 10);
  
  // ===== DETERMINE SEVERITY =====
  let severity: string;
  if (finalScore >= 9.0) severity = 'critical';
  else if (finalScore >= 7.0) severity = 'high';
  else if (finalScore >= 4.0) severity = 'medium';
  else severity = 'low';
  
  return {
    score: Math.round(finalScore * 100) / 100, // 2 decimals
    severity,
    factors: {
      baseScore,
      kevBoost,
      pocBoost,
      recencyBoost,
      relevanceMultiplier,
      patchAvailabilityReduction: patchReduction,
    },
  };
}

// Helper: Check if vulnerability affects products in user's watchlist
function productMatches(
  vulnProducts: any[],
  watchlistProducts: any[]
): boolean {
  for (const vulnProd of vulnProducts) {
    for (const watchProd of watchlistProducts) {
      // Normalize vendor/product names (lowercase, remove spaces)
      const vulnKey = `${vulnProd.vendor}:${vulnProd.product}`.toLowerCase().replace(/\s/g, '');
      const watchKey = `${watchProd.vendor}:${watchProd.product}`.toLowerCase().replace(/\s/g, '');
      
      if (vulnKey === watchKey) {
        return true;
      }
      
      // Fuzzy matching for vendor aliases (e.g., "postgres" vs "postgresql")
      if (isSameVendor(vulnProd.vendor, watchProd.vendor) &&
          isSameProduct(vulnProd.product, watchProd.product)) {
        return true;
      }
    }
  }
  
  return false;
}

// Helper: Fuzzy vendor matching
function isSameVendor(a: string, b: string): boolean {
  const aliases: { [key: string]: string[] } = {
    'postgresql': ['postgres', 'pg'],
    'microsoft': ['msft', 'ms'],
    'apache': ['httpd'],
  };
  
  const aLower = a.toLowerCase();
  const bLower = b.toLowerCase();
  
  if (aLower === bLower) return true;
  
  for (const [key, vals] of Object.entries(aliases)) {
    if (aLower === key && vals.some(v => bLower === v)) return true;
    if (bLower === key && vals.some(v => aLower === v)) return true;
  }
  
  return false;
}

// Helper: Fuzzy product matching
function isSameProduct(a: string, b: string): boolean {
  const aliases: { [key: string]: string[] } = {
    'linux': ['kernel', 'ubuntu', 'debian'],
    'nginx': ['ngx'],
    'openssh': ['ssh', 'sshd'],
  };
  
  const aLower = a.toLowerCase();
  const bLower = b.toLowerCase();
  
  if (aLower === bLower) return true;
  
  for (const [key, vals] of Object.entries(aliases)) {
    if (aLower === key && vals.some(v => bLower === v)) return true;
    if (bLower === key && vals.some(v => aLower === v)) return true;
  }
  
  return false;
}

// Helper: Version matching (supports wildcards)
function versionMatches(vulnProducts: any[], watchlistVersions: string[]): boolean {
  for (const vulnProd of vulnProducts) {
    const vulnVer = vulnProd.version || '*';
    
    for (const watchVer of watchlistVersions) {
      // Wildcard match (e.g., "1.24.*" matches "1.24.0", "1.24.1", etc.)
      if (matchVersion(vulnVer, watchVer)) {
        return true;
      }
    }
  }
  
  return false;
}

function matchVersion(vulnVersion: string, watchVersion: string): boolean {
  if (watchVersion === '*') return true;
  if (vulnVersion === '*') return true;
  
  // Wildcard suffix (e.g., "1.24.*")
  if (watchVersion.endsWith('.*')) {
    const prefix = watchVersion.slice(0, -2);
    return vulnVersion.startsWith(prefix);
  }
  
  return vulnVersion === watchVersion;
}
```

### 5.2 Risk Recalculation Worker (Daily)
```typescript
// server/workers/risk-scorer.ts

export async function recalculateAllRiskScores() {
  console.log('[RISK-SCORER] Starting daily risk recalculation...');
  
  try {
    // Get all unique users
    const users = await prisma.user.findMany();
    
    for (const user of users) {
      // Get user's watchlists
      const watchlists = await prisma.watchlist.findMany({
        where: { userId: user.id },
      });
      
      // Get all vulnerabilities published in last 90 days
      const vulns = await prisma.vulnerability.findMany({
        where: {
          publishedDate: {
            gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000),
          },
        },
      });
      
      // For each watchlist, recalculate risk for matching vulns
      for (const watchlist of watchlists) {
        for (const vuln of vulns) {
          const riskCalc = calculateRiskScore({
            vulnerability: vuln,
            userWatchlist: watchlist,
          });
          
          // Create or update alert
          const existingAlert = await prisma.alert.findUnique({
            where: {
              userId_vulnerabilityId_watchlistId: {
                userId: user.id,
                vulnerabilityId: vuln.id,
                watchlistId: watchlist.id,
              },
            },
          });
          
          if (riskCalc.score >= watchlist.minCvssScore) {
            // Alert should exist
            if (existingAlert) {
              await prisma.alert.update({
                where: { id: existingAlert.id },
                data: {
                  riskScore: riskCalc.score,
                  severity: riskCalc.severity,
                },
              });
            } else {
              // Create new alert
              await prisma.alert.create({
                data: {
                  userId: user.id,
                  vulnerabilityId: vuln.id,
                  watchlistId: watchlist.id,
                  riskScore: riskCalc.score,
                  severity: riskCalc.severity,
                },
              });
            }
          } else if (existingAlert) {
            // Alert should not exist (risk dropped below threshold)
            await prisma.alert.delete({
              where: { id: existingAlert.id },
            });
          }
        }
      }
      
      // Create risk snapshot for this user
      const criticalAlerts = await prisma.alert.count({
        where: {
          userId: user.id,
          acknowledged: false,
          severity: 'critical',
        },
      });
      
      const highAlerts = await prisma.alert.count({
        where: {
          userId: user.id,
          acknowledged: false,
          severity: 'high',
        },
      });
      
      const mediumAlerts = await prisma.alert.count({
        where: {
          userId: user.id,
          acknowledged: false,
          severity: 'medium',
        },
      });
      
      const lowAlerts = await prisma.alert.count({
        where: {
          userId: user.id,
          acknowledged: false,
          severity: 'low',
        },
      });
      
      // Calculate trend (slope over last 7 days)
      const snapshot7d = await prisma.riskSnapshot.findMany({
        where: {
          userId: user.id,
          snapshotDate: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        orderBy: { snapshotDate: 'asc' },
      });
      
      let trend7d = 0;
      if (snapshot7d.length >= 2) {
        const first = snapshot7d[0].criticalCount;
        const last = snapshot7d[snapshot7d.length - 1].criticalCount;
        trend7d = (last - first) / snapshot7d.length; // Simple slope
      }
      
      // Create snapshot
      await prisma.riskSnapshot.create({
        data: {
          userId: user.id,
          snapshotDate: new Date(),
          criticalCount: criticalAlerts,
          highCount: highAlerts,
          mediumCount: mediumAlerts,
          lowCount: lowAlerts,
          trend7d,
          activeExploitCount: await prisma.alert.count({
            where: {
              userId: user.id,
              acknowledged: false,
              vulnerability: { isKnownExploited: true },
            },
          }),
        },
      });
    }
    
    console.log('[RISK-SCORER] Completed');
    
  } catch (error) {
    console.error('[RISK-SCORER] Failed:', error);
  }
}
```

---

## SECTION 6: API ENDPOINTS (REST v1)

### 6.1 Authentication Endpoints

**POST /api/auth/login**
```
Request:
  None (redirects to GitHub OAuth)
  
Response: 302 Redirect to GitHub
```

**GET /api/auth/callback**
```
Request:
  Query: ?code=<github_code>
  
Response: 200 OK
  {
    "user": {
      "id": "user-id",
      "email": "dev@example.com",
      "tier": "free"
    },
    "token": "eyJhbGc..." (JWT)
  }
```

**POST /api/auth/logout**
```
Request:
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  { "message": "Logged out" }
```

### 6.2 Vulnerabilities Endpoints

**GET /api/vulnerabilities**
```
Request:
  Query:
    - search: "postgres" (free-text search)
    - severity: "critical,high" (comma-separated)
    - isKnownExploited: true/false
    - cvssMin: 7.0
    - publishedAfter: "2024-01-01"
    - page: 1
    - limit: 20
    
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "data": [
      {
        "cveId": "CVE-2024-1234",
        "description": "...",
        "cvssScore": 8.5,
        "publishedDate": "2024-01-15T00:00:00Z",
        "isKnownExploited": true,
        "exploitMaturity": "ACTIVE_EXPLOITATION",
        "affectedProducts": [
          { "vendor": "postgresql", "product": "postgresql", "versions": ["12", "13"] }
        ]
      }
    ],
    "pagination": {
      "total": 342,
      "page": 1,
      "limit": 20,
      "pages": 18
    }
  }
```

**GET /api/vulnerabilities/:id**
```
Request:
  Path: /api/vulnerabilities/CVE-2024-1234
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "cveId": "CVE-2024-1234",
    "description": "...",
    "cvssScore": 8.5,
    "cvssVector": "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H",
    "publishedDate": "2024-01-15T00:00:00Z",
    "isKnownExploited": true,
    "exploitMaturity": "ACTIVE_EXPLOITATION",
    "pocUrl": "https://github.com/...",
    "affectedProducts": [...],
    "references": [
      { "url": "https://...", "type": "vendor_fix" },
      { "url": "https://...", "type": "exploit" }
    ],
    "summaryEn": "PostgreSQL versions 12-15 are vulnerable to...",
    "remediationGuidance": "Upgrade to 12.17 or later..."
  }
```

**GET /api/vulnerabilities/trending**
```
Request:
  Query:
    - days: 7 (default, options: 7, 30, 90)
    - limit: 10
    
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "data": [
      {
        "cveId": "CVE-2024-5678",
        "cvssScore": 9.8,
        "newlyPublished": 1,
        "daysSincePoc": 2,
        "percentActiveExploit": 45
      }
    ]
  }
```

### 6.3 Watchlist Endpoints

**GET /api/watchlists**
```
Request:
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "data": [
      {
        "id": 1,
        "name": "Production Stack",
        "products": [
          { "vendor": "postgresql", "product": "postgresql", "versions": ["14.*"], "type": "database" },
          { "vendor": "nginx", "product": "nginx", "versions": ["1.24.*"], "type": "webserver" }
        ],
        "minCvssScore": 7.0,
        "alertCount": 3,
        "criticalCount": 1,
        "createdAt": "2024-01-10T00:00:00Z"
      }
    ]
  }
```

**POST /api/watchlists**
```
Request:
  Headers: Authorization: Bearer <token>
  Body:
    {
      "name": "Production Stack",
      "description": "Our main prod servers",
      "products": [
        { "vendor": "ubuntu", "product": "linux", "versions": ["22.04"], "type": "os" },
        { "vendor": "postgresql", "product": "postgresql", "versions": ["14.*"], "type": "database" },
        { "vendor": "nginx", "product": "nginx", "versions": ["1.24.*"], "type": "webserver" }
      ],
      "minCvssScore": 7.0,
      "alertOnKevOnly": false,
      "requirePoC": false
    }
    
Response: 201 Created
  {
    "id": 1,
    "name": "Production Stack",
    ...
  }
```

**PUT /api/watchlists/:id**
```
Request:
  Path: /api/watchlists/1
  Headers: Authorization: Bearer <token>
  Body: (same as POST)
    
Response: 200 OK
  { id: 1, name: "...", ... }
```

**DELETE /api/watchlists/:id**
```
Request:
  Path: /api/watchlists/1
  Headers: Authorization: Bearer <token>
  
Response: 204 No Content
```

### 6.4 Alerts Endpoints

**GET /api/alerts**
```
Request:
  Query:
    - acknowledged: false
    - severity: "critical,high"
    - page: 1
    - limit: 50
    
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "data": [
      {
        "id": 123,
        "cveId": "CVE-2024-1234",
        "watchlistName": "Production Stack",
        "riskScore": 8.9,
        "severity": "critical",
        "description": "...",
        "createdAt": "2024-01-15T10:30:00Z",
        "acknowledged": false
      }
    ],
    "pagination": { ... }
  }
```

**POST /api/alerts/:id/ack**
```
Request:
  Path: /api/alerts/123/ack
  Headers: Authorization: Bearer <token>
  Body:
    {
      "comment": "Patched in prod deployment v2.3"
    }
    
Response: 200 OK
  {
    "id": 123,
    "acknowledged": true,
    "acknowledgedAt": "2024-01-15T11:00:00Z"
  }
```

### 6.5 Reports Endpoints

**POST /api/reports**
```
Request:
  Headers: Authorization: Bearer <token>
  Body:
    {
      "reportType": "executive_summary", // or detailed_analysis, compliance_attestation
      "watchlistId": 1,
      "dateRange": { "from": "2024-01-01", "to": "2024-01-31" }
    }
    
Response: 202 Accepted
  {
    "reportId": 42,
    "status": "generating",
    "estimatedTime": "45 seconds"
  }
  (Returns immediately; report generated async)
```

**GET /api/reports/:id**
```
Request:
  Path: /api/reports/42
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "id": 42,
    "title": "Vulnerability Summary - December 2024",
    "reportType": "executive_summary",
    "content": "# Executive Summary\n\nYour production stack...",
    "format": "markdown",
    "generatedAt": "2024-01-15T10:45:00Z",
    "aiModel": "sarvam"
  }
```

### 6.6 Dashboard Endpoint

**GET /api/dashboard**
```
Request:
  Headers: Authorization: Bearer <token>
  
Response: 200 OK
  {
    "summary": {
      "criticalCount": 3,
      "highCount": 12,
      "mediumCount": 28,
      "lowCount": 94,
      "activeExploitCount": 2,
      "trend7d": 0.5 // Positive = worsening
    },
    "recentAlerts": [
      {
        "cveId": "CVE-2024-5678",
        "severity": "critical",
        "riskScore": 9.8,
        "createdAt": "2024-01-15T09:00:00Z"
      }
    ],
    "riskTrend": [
      { "date": "2024-01-08", "critical": 2, "high": 10, "medium": 25 },
      { "date": "2024-01-09", "critical": 2, "high": 11, "medium": 26 },
      ...
    ],
    "topVulnerabilities": [
      {
        "cveId": "CVE-2024-1234",
        "cvssScore": 9.8,
        "affectsCount": 3, // Affects 3 of user's watchlists
        "activeExploit": true
      }
    ]
  }
```

### 6.7 Health Check Endpoint

**GET /api/health**
```
Request:
  None
  
Response: 200 OK
  {
    "status": "healthy",
    "timestamp": "2024-01-15T12:00:00Z",
    "database": "connected",
    "lastIngest": "2024-01-15T12:00:00Z"
  }
```

---

## SECTION 7: FRONTEND COMPONENTS & PAGES

### 7.1 Key Pages

**pages/index.vue** (Dashboard)
- Summary cards: Critical, High, Medium, Low counts
- Risk trend chart (7d/30d/90d selector)
- Recent alerts table
- Top vulnerabilities by score
- "Add Watchlist" CTA

**pages/vulnerabilities/index.vue** (Search & Explore)
- Search bar with autocomplete
- Filter sidebar: Severity, CVSS min, KEV flag, PoC status, date range
- Table: CVE ID, severity badge, CVSS, affected products, KEV flag, action buttons
- Pagination

**pages/vulnerabilities/[id].vue** (CVE Detail)
- CVE metadata (ID, CVSS, vector, published date)
- Description + AI summary (English + regional translations)
- Affected products table
- References (vendor fix, exploit links)
- Remediation guidance
- "Add to Watchlist" button
- Related CVEs (same vendor/product)

**pages/watchlists/index.vue** (Watchlist Management)
- List: Watchlist name, product count, alert count, actions (edit, delete)
- "Create New Watchlist" button

**pages/watchlists/create.vue** (Create/Edit Watchlist)
- Form:
  - Name, description
  - Add products: Vendor autocomplete, Product autocomplete, Version input
  - Alert rules: Min CVSS, KEV only, Require PoC
  - Notification prefs: Email, Slack
- "Save" button

**pages/alerts/index.vue** (User's Alerts)
- Filter: Acknowledged, severity, watchlist, date range
- Table: CVE ID, severity, risk score, watchlist, created date, action (acknowledge)
- Acknowledge modal with comment field

**pages/reports/index.vue** (Reports)
- List: Report title, date generated, type
- "Generate New Report" button
- Links to view/download

**pages/settings/profile.vue**
- User profile (email, name, tier, GitHub avatar)
- Tier info + upgrade link
- Delete account

**pages/settings/api-keys.vue** (For Pro tier)
- List API keys: Name, created date, last used, actions (regenerate, delete)
- "Create New API Key" button

**pages/settings/notifications.vue**
- Email: Enable/disable, digest frequency (immediate, daily, weekly)
- Slack: Webhook URL, enable/disable
- Test notification button

---

## SECTION 8: IMPLEMENTATION ROADMAP (16 Weeks)

### Phase 1: Foundation (Weeks 1-4)

**Week 1-2: Project Setup & Database**
- [ ] Initialize Nuxt 4 project with TypeScript
- [ ] Set up PostgreSQL + Prisma
- [ ] Create Prisma schema (vulnerabilities, watchlists, alerts, users, etc.)
- [ ] Run migrations
- [ ] Set up Vercel + GitHub integration
- [ ] Configure environment variables (.env.example)
- [ ] Create GitHub OAuth app, get credentials

**Deliverable**: Nuxt skeleton with working DB connection, schema finalized

**Week 3: Feed Ingestion Pipeline**
- [ ] Implement NVD feed parser (server/lib/nvd-parser.ts)
- [ ] Implement CISA KEV parser (server/lib/cisa-kev-parser.ts)
- [ ] Implement ingest worker (server/workers/ingest-feed.ts)
- [ ] Set up Prisma seed script to load initial NVD dump (~300k CVEs)
- [ ] Implement feed metadata tracking
- [ ] Test with 1000 sample CVEs

**Deliverable**: Fully seeded PostgreSQL with CVEs, hourly ingest worker tested

**Week 4: Risk Scoring Engine**
- [ ] Implement risk scoring algorithm (server/lib/risk-engine.ts)
- [ ] Implement product matching logic (CPE 2.3 parsing)
- [ ] Implement version matching (wildcard support)
- [ ] Write unit tests for risk engine
- [ ] Implement risk recalculation worker
- [ ] Test with sample watchlists

**Deliverable**: Risk scoring engine verified, worker deployed to Vercel Cron

### Phase 2: Core API (Weeks 5-8)

**Week 5: Authentication & User Management**
- [ ] Implement GitHub OAuth flow (server/api/auth/login.ts, callback.ts)
- [ ] Implement JWT generation & validation (server/lib/auth-helpers.ts)
- [ ] Implement user CRUD (create on first login, update profile)
- [ ] Implement middleware for protected routes
- [ ] Create login page (pages/login.vue)
- [ ] Test OAuth flow end-to-end

**Deliverable**: GitHub OAuth working, JWT tokens issued/validated

**Week 6: Vulnerabilities & Search API**
- [ ] Implement GET /api/vulnerabilities (search, filter, pagination)
- [ ] Implement GET /api/vulnerabilities/:id (detail)
- [ ] Implement GET /api/vulnerabilities/trending
- [ ] Add full-text search index (PostgreSQL tsvector)
- [ ] Implement autocomplete for product names
- [ ] Add caching layer (Redis) for search results
- [ ] Test with 100k CVEs, measure query latency

**Deliverable**: Search API working, <500ms response times

**Week 7: Watchlist CRUD**
- [ ] Implement GET/POST /api/watchlists
- [ ] Implement PUT/DELETE /api/watchlists/:id
- [ ] Implement product validation (fuzzy matching)
- [ ] Implement version normalization (1.24.* expansion)
- [ ] Test watchlist creation with various products

**Deliverable**: Full watchlist CRUD API, tested

**Week 8: Alert Generation & Dispatcher**
- [ ] Implement alert matching logic (watchlist × CVE)
- [ ] Implement alert dispatcher worker (send emails)
- [ ] Implement GET /api/alerts endpoint
- [ ] Implement acknowledge alert endpoint
- [ ] Integrate SendGrid for emails
- [ ] Test alert generation on new CVE ingestion

**Deliverable**: Alerts generated and emailed to users

### Phase 3: Dashboard & Frontend (Weeks 9-12)

**Week 9: Dashboard UI**
- [ ] Design & implement DashboardSummary component (risk cards)
- [ ] Design & implement RiskTrend chart (Recharts)
- [ ] Implement /api/dashboard endpoint
- [ ] Create pages/index.vue (dashboard page)
- [ ] Implement TanStack Query hooks for data fetching
- [ ] Add loading states & error handling

**Deliverable**: Dashboard rendering with real data, auto-refreshing

**Week 10: Search & Vulnerabilities Pages**
- [ ] Create pages/vulnerabilities/index.vue (search page)
- [ ] Create VulnTable component (reusable)
- [ ] Implement filter sidebar with all filters
- [ ] Create pages/vulnerabilities/[id].vue (detail page)
- [ ] Integrate Sarvam AI summaries (show on detail page)
- [ ] Test search performance with large result sets

**Deliverable**: Search & detail pages working, summaries displaying

**Week 11: Watchlist & Alert Pages**
- [ ] Create pages/watchlists/index.vue (list)
- [ ] Create pages/watchlists/create.vue (form with product autocomplete)
- [ ] Create WatchlistForm component
- [ ] Create pages/alerts/index.vue (user's alerts)
- [ ] Create AlertCard component
- [ ] Implement acknowledge modal

**Deliverable**: All watchlist/alert pages functional

**Week 12: Reports & Settings**
- [ ] Create pages/reports/index.vue
- [ ] Implement report generation endpoint (POST /api/reports)
- [ ] Implement Markdown report template
- [ ] Create pages/settings/* (profile, api-keys, notifications)
- [ ] Add user tier display & upgrade link
- [ ] Implement API key generation & revocation

**Deliverable**: Reports & settings fully functional

### Phase 4: Integration & Polish (Weeks 13-16)

**Week 13: Sarvam AI Integration**
- [ ] Implement Sarvam translation API client (server/lib/sarvam-client.ts)
- [ ] Add translation to report generation (Hindi, Malayalam, Tamil)
- [ ] Generate audio briefs (TTS) for critical alerts
- [ ] Store translations in DB (summaryHi, summaryMa, etc.)
- [ ] Test translation quality with 10 sample CVEs

**Deliverable**: Multilingual summaries & audio briefs working

**Week 14: Performance & Optimization**
- [ ] Implement Redis caching for common searches
- [ ] Optimize database queries (indexes, query plans)
- [ ] Implement pagination & lazy loading for large tables
- [ ] Run load tests (simulate 100+ concurrent users)
- [ ] Measure & optimize Core Web Vitals (Vercel Analytics)
- [ ] Compress assets, enable gzip

**Deliverable**: <1s dashboard load, <500ms API responses at scale

**Week 15: Security & Compliance**
- [ ] OWASP Top 10 audit:
  - [ ] SQL injection prevention (Prisma ORM handles)
  - [ ] XSS prevention (Vue 3 auto-escapes)
  - [ ] CSRF tokens (Nuxt middleware)
  - [ ] Rate limiting (server/middleware/rateLimit.ts)
  - [ ] Input validation (Zod schemas)
- [ ] Implement audit logging (AuditLog table)
- [ ] Add CORS configuration
- [ ] Set security headers (CSP, X-Frame-Options, etc.)
- [ ] Test with OWASP ZAP scanner

**Deliverable**: Security audit passed, no critical vulns

**Week 16: Launch Prep & Documentation**
- [ ] Create API documentation (Swagger/OpenAPI)
- [ ] Create user onboarding flow (first-time watchlist creation)
- [ ] Create landing page (public)
- [ ] Set up Stripe for payments (Pro/Business tiers)
- [ ] Beta testing with 5-10 friendly users
- [ ] Gather feedback, iterate
- [ ] Write deployment guide (docs/DEPLOYMENT.md)
- [ ] Public launch & announcement

**Deliverable**: Production-ready, first paying customers acquired

---

## SECTION 9: DEPLOYMENT ARCHITECTURE

### 9.1 Vercel Deployment (Frontend + Serverless Backend)

**vercel.json** (Configuration)
```json
{
  "buildCommand": "nuxi build",
  "outputDirectory": ".output/public",
  "installCommand": "pnpm install",
  "crons": [
    {
      "path": "/api/cron/ingest-feeds",
      "schedule": "0 * * * *"
    },
    {
      "path": "/api/cron/recalculate-risks",
      "schedule": "0 2 * * *"
    },
    {
      "path": "/api/cron/dispatch-alerts",
      "schedule": "*/15 * * * *"
    }
  ],
  "env": {
    "DATABASE_URL": "@database_url",
    "REDIS_URL": "@redis_url",
    "GITHUB_CLIENT_ID": "@github_client_id",
    "GITHUB_CLIENT_SECRET": "@github_client_secret",
    "SARVAM_API_KEY": "@sarvam_api_key",
    "SENDGRID_API_KEY": "@sendgrid_api_key",
    "JWT_SECRET": "@jwt_secret"
  }
}
```

**Vercel PostgreSQL** (via Vercel Postgres)
- Managed PostgreSQL database
- Automatic backups
- Read replicas (when scaling)

**Vercel KV** (Redis alternative for serverless)
- Serverless Redis
- Perfect for caching, job queue
- No long-running connections needed

**Vercel Cron Jobs**
- `0 * * * *`: Ingest feeds hourly
- `0 2 * * *`: Recalculate risks daily at 2 AM
- `*/15 * * * *`: Dispatch alerts every 15 minutes

### 9.2 HuggingFace Spaces (Fallback Backend)

If Vercel's free tier becomes limiting (cron job duration, memory), deploy to HuggingFace Spaces:

**Dockerfile** (HF Spaces)
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package.json pnpm-lock.yaml ./
RUN npm install -g pnpm && pnpm install --frozen-lockfile

COPY . .

RUN pnpm build

EXPOSE 3000

CMD ["node", ".output/server/index.mjs"]
```

**docker-compose.yml** (Local dev)
```yaml
version: '3.8'
services:
  postgres:
    image: postgres:16
    environment:
      POSTGRES_DB: pvip
      POSTGRES_USER: pvip_user
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  app:
    build: .
    ports:
      - "3000:3000"
    depends_on:
      - postgres
      - redis
    environment:
      DATABASE_URL: postgresql://pvip_user:dev_password@postgres:5432/pvip
      REDIS_URL: redis://redis:6379
      NODE_ENV: development

volumes:
  postgres_data:
```

---

## SECTION 10: USAGE EXAMPLES & USER FLOWS

### 10.1 First-Time User (Onboarding)

1. User visits pvip.app
2. Clicks "Sign in with GitHub"
3. Redirected to GitHub OAuth → approves → redirected back
4. JWT token stored in localStorage
5. Redirected to /watchlists/create (onboarding)
6. Form: "What's your tech stack?"
   - Add products: Ubuntu 22.04, PostgreSQL 14, Nginx 1.24
7. Creates watchlist "Production"
8. System runs risk scorer, creates alerts
9. Redirected to dashboard
10. Shows "3 critical, 12 high vulnerabilities affecting your stack"

### 10.2 Daily Workflow (DevOps Engineer)

1. Morning: Check email digest (daily summary)
   - "2 new critical vulnerabilities in PostgreSQL"
   - Links to dashboard
2. Opens dashboard
3. Sees new alerts, severity breakdown
4. Clicks on "CVE-2024-9999" (PostgreSQL RCE)
5. Views detail page:
   - CVSS 9.8, CISA KEV flagged
   - PoC available on GitHub
   - Affected: PostgreSQL 12-15
   - Vendor fix available in 14.11, 15.6
   - Remediation: "Upgrade to 15.6 or later"
6. Clicks "Acknowledge" → comments "Upgrading in next deploy window"
7. Alert marked as "handled"

### 10.3 Security Review (CISO)

1. Quarterly: Generate compliance report
2. Opens /reports/create
3. Selects "Executive Summary" + date range (last 90 days)
4. System generates report:
   - "Your organization tracked 245 new vulnerabilities"
   - "8 required immediate patching (CVSS 9+)"
   - "6 were patched within 7 days (compliance threshold)"
   - "Trend: +2% new vulns/week (improving from +5%)"
5. Report available as PDF + Markdown
6. Shares with board

### 10.4 Researcher (Threat Intelligence)

1. Browses /vulnerabilities (search page)
2. Filters: KEV flag = true, Exploit maturity = "ACTIVE"
3. Views trending dashboard
4. Clicks on "CVE-2024-1000" (0-day)
5. Detail page shows:
   - PoC link (GitHub)
   - Affected products (5 different vendors)
   - Related CVEs (same vendor, same component)
6. Creates custom watchlist: "Track 0-days" (CVSS 8+, KEV, PoC available)
7. Sets up Slack notifications via /settings/notifications

---

## SECTION 11: MONETIZATION STRATEGY

### Free Tier
- 5 watchlists
- 100 alerts/month
- 30-day history
- Dashboard + search only
- Community support

### Pro Tier ($29/month)
- Unlimited watchlists
- Unlimited alerts
- 90-day history
- API v1 (1k requests/month)
- Email support
- 10 custom AI summaries/month (Sarvam)

### Business Tier ($99/month)
- All Pro +
- Team collaboration (5 seats)
- Audit trails
- SIEM integration (Splunk/ELK feeds)
- Slack bot
- SoC 2 compliance templates
- Priority support

### Enterprise (Custom Pricing)
- White-label, custom domain
- On-prem deployment option
- Advanced risk modeling
- Unlimited API requests
- Dedicated integration engineer
- Custom threat intel source setup

**Revenue Target**: 500 paying users (Pro/Business mix) by Year 1 = ~$150k ARR, 70% gross margin.

---

## SECTION 12: SARVAM AI INTEGRATION SPECIFICS

### 12.1 Translation API (500K chars/month)

Use to translate vulnerability summaries to Hindi/Malayalam/Tamil:

```typescript
// server/lib/sarvam-client.ts

import axios from 'axios';

const SARVAM_API_URL = 'https://api.sarvam.ai/v1';
const SARVAM_API_KEY = process.env.SARVAM_API_KEY;

export async function translateText(
  text: string,
  targetLanguage: 'hi' | 'ml' | 'ta' // Hindi, Malayalam, Tamil
): Promise<string> {
  const response = await axios.post(
    `${SARVAM_API_URL}/translate`,
    {
      input: text,
      source_language: 'en',
      target_language: targetLanguage === 'hi' ? 'Hindi' : targetLanguage === 'ml' ? 'Malayalam' : 'Tamil',
    },
    {
      headers: {
        'Authorization': `Bearer ${SARVAM_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  
  return response.data.output;
}

// Usage in vulnerability ingestion
export async function enrichVulnerabilityWithTranslations(
  vuln: any,
  summaryEn: string
): Promise<void> {
  try {
    const summaryHi = await translateText(summaryEn, 'hi');
    const summaryMa = await translateText(summaryEn, 'ml');
    
    await prisma.vulnerability.update({
      where: { id: vuln.id },
      data: {
        summaryEn,
        summaryHi,
        summaryMa,
      },
    });
  } catch (error) {
    console.error('Translation failed:', error);
  }
}
```

### 12.2 Speech Generation (7 hours capacity)

Generate audio briefs for critical alerts:

```typescript
// server/lib/sarvam-client.ts (extended)

export async function generateSpeech(
  text: string,
  language: 'en' | 'hi' | 'ml' = 'en'
): Promise<Buffer> {
  // Note: Sarvam's TTS is via speech generation endpoint
  // Typically returns MP3 or WAV buffer
  
  const response = await axios.post(
    `${SARVAM_API_URL}/text-to-speech`,
    {
      input: text,
      language: language === 'en' ? 'English' : language === 'hi' ? 'Hindi' : 'Malayalam',
      voice_id: 'default', // Can customize voice
    },
    {
      headers: {
        'Authorization': `Bearer ${SARVAM_API_KEY}`,
      },
      responseType: 'arraybuffer',
    }
  );
  
  return response.data;
}

// Usage: Generate audio brief for critical alert
export async function generateAlertBrief(alert: any): Promise<string> {
  const text = `Critical alert: ${alert.vulnerability.cveId}. 
               ${alert.vulnerability.summaryEn}. 
               Action required: ${alert.vulnerability.remediationGuidance}`;
  
  const audioBuffer = await generateSpeech(text, 'en');
  
  // Save to storage (e.g., S3 or Vercel KV)
  const filename = `alert-brief-${alert.id}.mp3`;
  await saveToStorage(filename, audioBuffer);
  
  return `/storage/${filename}`; // Public URL
}
```

### 12.3 Budget Management

Track Sarvam credits:

```typescript
// server/lib/sarvam-client.ts (extended)

let sarvamCreditsUsed = 0;
const MONTHLY_LIMIT = 1000; // 1000 platform credits

export function trackSarvamUsage(action: 'translate' | 'tts', units: number) {
  sarvamCreditsUsed += units;
  
  if (sarvamCreditsUsed > MONTHLY_LIMIT) {
    console.warn(`[SARVAM] Approaching credit limit: ${sarvamCreditsUsed}/${MONTHLY_LIMIT}`);
  }
}

// During translation (cost: ~2 credits per 100 chars translated)
const estimatedCost = (summaryEn.length / 100) * 2;
trackSarvamUsage('translate', estimatedCost);

// Log to DB for auditing
await prisma.auditLog.create({
  data: {
    userId: 'system',
    action: 'sarvam_translation',
    resourceType: 'vulnerability',
    details: {
      cveId: vuln.cveId,
      charactersTranslated: summaryEn.length,
      estimatedCreditsUsed: estimatedCost,
    },
  },
});
```

---

## SECTION 13: ENVIRONMENT VARIABLES & SECRETS

Create `.env.example`:

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/pvip
REDIS_URL=redis://localhost:6379

# Auth
GITHUB_CLIENT_ID=xxx
GITHUB_CLIENT_SECRET=xxx
JWT_SECRET=your_secret_key_here

# API Keys
SARVAM_API_KEY=xxx
SENDGRID_API_KEY=xxx
STRIPE_SECRET_KEY=xxx
STRIPE_PUBLISHABLE_KEY=xxx

# External Services
CVE_FEED_URL=https://services.nvd.nist.gov/rest/json/cves/2.0
CISA_KEV_URL=https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json

# Deployment
NODE_ENV=development
VERCEL_URL=https://pvip.vercel.app
```

---

## SECTION 14: TESTING STRATEGY

### Unit Tests
```typescript
// tests/unit/risk-engine.test.ts

import { calculateRiskScore } from '~/server/lib/risk-engine';

describe('Risk Scoring Engine', () => {
  it('should calculate baseline CVSS score', () => {
    const result = calculateRiskScore({
      vulnerability: { cvssScore: 7.5, isKnownExploited: false },
      userWatchlist: { products: [] },
    });
    expect(result.score).toBeLessThanOrEqual(7.5);
  });
  
  it('should boost score for KEV vulnerabilities', () => {
    const result = calculateRiskScore({
      vulnerability: { cvssScore: 7.0, isKnownExploited: true },
      userWatchlist: { products: [] },
    });
    expect(result.score).toBeGreaterThan(7.0);
  });
  
  it('should reduce score if product not relevant', () => {
    const result = calculateRiskScore({
      vulnerability: { 
        cvssScore: 9.0,
        affectedProducts: [{ vendor: 'apache', product: 'http_server' }]
      },
      userWatchlist: { products: [{ vendor: 'nginx', product: 'nginx' }] },
    });
    expect(result.score).toBeLessThan(9.0);
  });
});
```

### E2E Tests
```typescript
// tests/e2e/watchlist-flow.e2e.ts

describe('Watchlist Flow', () => {
  it('should create watchlist, generate alerts, acknowledge', async () => {
    // 1. Login
    const loginRes = await fetch('/api/auth/login?code=test_code');
    const { token } = await loginRes.json();
    
    // 2. Create watchlist
    const watchlistRes = await fetch('/api/watchlists', {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        name: 'Test Stack',
        products: [{ vendor: 'postgresql', product: 'postgresql', versions: ['14.*'] }],
      }),
    });
    const { id: watchlistId } = await watchlistRes.json();
    
    // 3. Trigger risk scoring (simulate)
    await runRiskScorer();
    
    // 4. Get alerts
    const alertsRes = await fetch('/api/alerts', {
      headers: { 'Authorization': `Bearer ${token}` },
    });
    const { data: alerts } = await alertsRes.json();
    expect(alerts.length).toBeGreaterThan(0);
    
    // 5. Acknowledge alert
    const ackRes = await fetch(`/api/alerts/${alerts[0].id}/ack`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ comment: 'Patched' }),
    });
    expect(ackRes.status).toBe(200);
  });
});
```

---

## SECTION 15: CI/CD PIPELINE (.github/workflows)

**test.yml** (Run on every PR)
```yaml
name: Test
on: [pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: password
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'pnpm'
      
      - run: pnpm install
      - run: pnpm run build
      - run: pnpm run test
      - run: pnpm run lint
```

**deploy.yml** (Deploy on push to main)
```yaml
name: Deploy
on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: vercel/action@v1
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
```

---

## SECTION 16: KEY METRICS & MONITORING

### Performance Metrics
- **Dashboard load time**: < 1 second
- **Search response time**: < 500ms
- **API response time (p95)**: < 1s
- **Database query time (p95)**: < 200ms
- **Uptime**: 99.9%

### Business Metrics
- **Unique users**: Track daily/monthly
- **Watchlists created**: Track adoption
- **Alerts generated**: Track usage intensity
- **Conversion rate**: Free → Pro
- **Churn rate**: Pro/Business retention

### Monitoring Stack
- **Vercel Analytics**: Built-in
- **Sentry**: Error tracking
- **LogRocket**: User session replay (optional)
- **Stripe Dashboard**: Subscription metrics
- **PostgreSQL**: Slow query logs

---

## SECTION 17: GO-TO-MARKET STRATEGY

### Early Adopters
1. **Open-source communities**: Python/JavaScript/Rust (Hacker News, Reddit)
2. **DevSecOps practitioners**: Twitter, DevSecOps subreddit
3. **Security researchers**: CyberDefense, OSINT communities
4. **Indie developers**: IndieHackers, ProductHunt

### Content Strategy
1. **Blog post**: "Why CVSS 9+ is misleading" (data + analysis)
2. **Twitter thread**: CVE categorization myths + PVIP demo
3. **GitHub trending tool**: CLI that scans Docker images against PVIP API
4. **Meetup talk**: "Building vulnerability intelligence for developers"

### Launch (Week 16)
1. Submit to ProductHunt
2. Share on HackerNews
3. Post to r/cybersecurity, r/devops
4. Email cybersecurity mailing lists
5. Ask early beta users for testimonials

---

## SECTION 18: VIBE CODING WORKFLOW

### Best Practices for AI-Assisted Development

1. **Feed the full context to AI agents**
   - Share this prompt in full
   - AI agents need the architecture diagram + implementation plan
   - Use Ctrl+Shift+P (GitHub Copilot) for contextual suggestions

2. **Iterative refinement**
   - Start with skeleton (Nuxt boilerplate)
   - AI agents generate core logic (risk engine, API routes)
   - You review & iterate
   - Test with actual data

3. **Checkpoints**
   - After each major component, verify with test data
   - Don't proceed until API tests pass
   - Daily commits to GitHub (Copilot can track diffs)

4. **Using Kiro IDE**
   - Kiro specializes in full-stack scaffolding
   - Use it for: database migrations, API route generation, component scaffolding
   - Provide detailed prompts from SECTIONS 5-7 (API, risk scoring, DB schema)

5. **Using Google Antigravity**
   - Best for: UI/UX, frontend components, design polish
   - Provide component specs from SECTION 7
   - Let it generate Vue 3 + Tailwind components

6. **Using Codex**
   - Best for: Complex business logic, algorithm optimization
   - Feed it SECTION 5 (risk scoring) + SECTION 4 (feed parsing)
   - Use for code review & optimization

---

## FINAL CHECKLIST

**Before Launching to Public**:
- [ ] All 16 weeks completed
- [ ] 100+ CVEs successfully ingested
- [ ] Risk scorer tested with 10+ user scenarios
- [ ] All API endpoints responding < 1s
- [ ] Authentication (GitHub OAuth) working
- [ ] Sarvam AI integration tested (translations generated)
- [ ] Email alerts sent successfully
- [ ] Dashboard renders without errors
- [ ] Database backups configured
- [ ] OWASP Top 10 security audit passed
- [ ] Performance optimized (Vercel Analytics green)
- [ ] Documentation complete
- [ ] 5-10 beta users gave feedback
- [ ] Stripe payments working
- [ ] Error tracking (Sentry) configured
- [ ] Deployment tested on Vercel + HF Spaces fallback

---

## GLOSSARY

- **CVE**: Common Vulnerabilities and Exposures (ID format: CVE-YYYY-NNNN)
- **CVSS**: Common Vulnerability Scoring System (0-10 scale)
- **KEV**: Known Exploited Vulnerabilities (CISA catalog of vulns being actively exploited)
- **NVD**: National Vulnerability Database (NIST-operated, authoritative CVE source)
- **PoC**: Proof of Concept (working exploit code)
- **CPE**: Common Platform Enumeration (vendor:product:version format)
- **Watchlist**: User's list of products/vendors to monitor
- **Risk Score**: Contextual vulnerability severity (CVSS × context factors)
- **Alert**: Match between a vulnerability and a user's watchlist

---

**END OF MASTER PROMPT**

This document is your complete technical specification. Feed it to your AI agents section by section, and they'll generate production-ready code. Good luck, and happy vibe coding!

