# Project File Map: Venn

> **Purpose**: Navigable directory and file architecture map for AI coding agents.  
> **Source Repository**: `mfscpayload-690/Venn`  
> **Classification Standard**: Every entry details Path, Responsibility, Important Exported Symbols, Related Files, and Modification Safety Assessment (Safe / Risky).

---

## 1. Top-Level Configuration & Environment

### `package.json`
- **Path**: `package.json`
- **Responsibility**: Declares project metadata, npm dependencies, and CLI script commands (`dev`, `build`, `test`, `db:seed`, `workers:run`).
- **Exported Symbols**: `scripts`, `dependencies`, `devDependencies`.
- **Related Files**: `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `nuxt.config.ts`.
- **Modification Safety**: **Risky**. Adding or changing package dependencies affects lockfiles and build pipelines. Ensure user consent and run `pnpm install` when updated.

### `nuxt.config.ts`
- **Path**: `nuxt.config.ts`
- **Responsibility**: Primary Nuxt 4 framework configuration. Registers Tailwind CSS module, disables telemetry, configures HTML title/meta tags, and preloads Inter and JetBrains Mono fonts.
- **Exported Symbols**: `default` (`defineNuxtConfig`).
- **Related Files**: `app/app.vue`, `package.json`.
- **Modification Safety**: **Risky**. Configures build-time modules, font CDNs, and application meta. Edits may break SSR rendering or styling modules.

### `tsconfig.json`
- **Path**: `tsconfig.json`
- **Responsibility**: Root TypeScript solution configuration pointing to `.nuxt/tsconfig.*.json` project references.
- **Exported Symbols**: `files: []`, `references`.
- **Related Files**: `.nuxt/tsconfig.app.json`, `.nuxt/tsconfig.server.json`, `scripts/tsconfig.json`.
- **Modification Safety**: **Risky**. Changes can disrupt Nuxt's automated TypeScript compilation and IDE diagnostics.

### `.env.example`
- **Path**: `.env.example`
- **Responsibility**: Documentation template for environment variables (`DATABASE_URL`, `NODE_ENV`, `PORT`, `NUXT_TELEMETRY_DISABLED`).
- **Exported Symbols**: N/A (Text key template).
- **Related Files**: `.env`.
- **Modification Safety**: **Safe**. Safe to add new required environment variable templates without secret values.

---

## 2. Frontend Application (`app/`)

### `app/app.vue`
- **Path**: `app/app.vue`
- **Responsibility**: Root Vue application shell. Mounts `<NuxtLayout>` and `<NuxtPage>`.
- **Exported Symbols**: Root Vue template.
- **Related Files**: `app/layouts/default.vue`, `app/pages/*`.
- **Modification Safety**: **Safe**. Safe for adding global providers, toasts, or application-level wrappers.

### `app/layouts/default.vue`
- **Path**: `app/layouts/default.vue`
- **Responsibility**: Default layout template with sticky glassmorphism dark header, navigation links (Dashboard, Vulnerabilities, Watchlists, Alerts Hub), route active indicator, system feed status badge, and global footer.
- **Exported Symbols**: Default layout component.
- **Related Files**: `app/app.vue`, `app/pages/*`.
- **Modification Safety**: **Safe**. Adding header actions, user menus, or footer links is low-risk.

### `app/components/SeverityBadge.vue`
- **Path**: `app/components/SeverityBadge.vue`
- **Responsibility**: Reusable pill badge displaying vulnerability severity (`critical`, `high`, `medium`, `low`) with pulsing status dots and numerical CVSS/risk scores.
- **Exported Symbols**: Props: `severity` (String), `score` (Number|String).
- **Related Files**: `app/pages/index.vue`, `app/pages/alerts/index.vue`, `app/pages/vulnerabilities/index.vue`, `app/pages/vulnerabilities/[id].vue`.
- **Modification Safety**: **Safe**. Self-contained presentation component with computed CSS color mappings.

### `app/components/DashboardSummary.vue`
- **Path**: `app/components/DashboardSummary.vue`
- **Responsibility**: 4-card metric summary grid for the Dashboard showing Critical Risk count, High Risk count, CISA KEV count, and Active Watchlists count.
- **Exported Symbols**: Props: `summary` (Object).
- **Related Files**: `app/pages/index.vue`, `server/api/dashboard.ts`.
- **Modification Safety**: **Safe**. Presentation component displaying KPI metrics.

### `app/pages/index.vue`
- **Path**: `app/pages/index.vue`
- **Responsibility**: Executive Threat Posture Dashboard (`/`). Displays hero action bar, `DashboardSummary`, High-Priority Alerts table with immediate acknowledgment action, and Top Threat Feed.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/dashboard.ts`, `server/api/alerts/[id]/ack.ts`, `app/components/DashboardSummary.vue`, `app/components/SeverityBadge.vue`.
- **Modification Safety**: **Safe**. Core dashboard page; ensure data contracts with `/api/dashboard` are preserved.

### `app/pages/alerts/index.vue`
- **Path**: `app/pages/alerts/index.vue`
- **Responsibility**: Security Alerts Hub (`/alerts`). Lists unacknowledged and acknowledged alerts with filter toggle. Contains an interactive modal for adding remediation comments and acknowledging alerts.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/alerts/index.ts`, `server/api/alerts/[id]/ack.ts`, `app/components/SeverityBadge.vue`.
- **Modification Safety**: **Safe**. Well-structured page with clear modal state management.

### `app/pages/watchlists/index.vue`
- **Path**: `app/pages/watchlists/index.vue`
- **Responsibility**: Watchlist Manager (`/watchlists`). Lists all monitored technology stacks in card format showing component tags, active alert counts, and delete actions.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/watchlists/index.ts`, `server/api/watchlists/[id].ts`, `app/pages/watchlists/create.vue`.
- **Modification Safety**: **Safe**. Handles list presentation and deletion requests.

### `app/pages/watchlists/create.vue`
- **Path**: `app/pages/watchlists/create.vue`
- **Responsibility**: Watchlist Creation Form (`/watchlists/create`). Allows adding dynamic component items (vendor, product, version pattern), quick component presets, and configuring CVSS score thresholds and CISA KEV filters.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/watchlists/index.ts`, `app/pages/watchlists/index.vue`.
- **Modification Safety**: **Safe**. Form state validated before submission to `POST /api/watchlists`.

### `app/pages/watchlists/[id].vue`
- **Path**: `app/pages/watchlists/[id].vue`
- **Responsibility**: Watchlist Edit Form (`/watchlists/:id`). Fetches existing watchlist configuration, provides quick component presets, allows modifying rules and monitored components, and updates via `PUT /api/watchlists/:id`.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/watchlists/[id].ts`, `app/pages/watchlists/index.vue`.
- **Modification Safety**: **Safe**. Clean reactive form with load/error states.

### `app/pages/vulnerabilities/index.vue`
- **Path**: `app/pages/vulnerabilities/index.vue`
- **Responsibility**: Vulnerability Corpus Search (`/vulnerabilities`). Free-text search with 300ms debounce across CVE ID, product, and description. Filters for KEV status and CVSS minimum. Paginated table with navigation controls.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/vulnerabilities/index.ts`, `app/pages/vulnerabilities/[id].vue`, `app/components/SeverityBadge.vue`.
- **Modification Safety**: **Safe**. Robust search and pagination logic.

### `app/pages/vulnerabilities/[id].vue`
- **Path**: `app/pages/vulnerabilities/[id].vue`
- **Responsibility**: CVE Detail and Remediation View (`/vulnerabilities/:id`). Renders comprehensive vulnerability record: description, CVSS vector, affected components table, remediation guidance, and advisory links.
- **Exported Symbols**: Default Page component.
- **Related Files**: `server/api/vulnerabilities/[id].ts`, `app/components/SeverityBadge.vue`.
- **Modification Safety**: **Safe**. Handles loading and error states cleanly.

---

## 3. Server Endpoints, Libraries, & Workers (`server/`)

### `server/lib/risk-engine.ts`
- **Path**: `server/lib/risk-engine.ts`
- **Responsibility**: Core algorithm calculating tailored risk scores and severity classifications based on CVSS base score, CISA KEV boost, PoC boost, recency boost, relevance multiplier, and patch reduction.
- **Exported Symbols**: `calculateRiskScore()`, `VulnerabilityInput`, `WatchlistInput`, `RiskScoreResult`.
- **Related Files**: `server/lib/cpe-utils.ts`, `server/workers/risk-scorer.ts`, `tests/unit/risk-engine.test.ts`.
- **Modification Safety**: **Risky**. Core algorithmic engine tested by unit tests. Any modification alters scoring across all alerts and snapshots.

### `server/lib/cpe-utils.ts`
- **Path**: `server/lib/cpe-utils.ts`
- **Responsibility**: CPE 2.3 criteria parser, vendor and product alias normalizer (e.g. postgresql ↔ postgres), version wildcard matcher (`14.*`), and watchlist product matching logic.
- **Exported Symbols**: `normalizeVendor()`, `normalizeProduct()`, `parseCPE23()`, `matchVersion()`, `productMatches()`, `deduplicateProducts()`, `ParsedCPE`, `ProductItem`.
- **Related Files**: `server/lib/risk-engine.ts`, `server/lib/nvd-parser.ts`, `tests/unit/cpe-utils.test.ts`.
- **Modification Safety**: **Risky**. Dictates whether a CVE matches a user's monitored stack. Aliases or matching changes directly impact alert generation.

### `server/lib/nvd-parser.ts`
- **Path**: `server/lib/nvd-parser.ts`
- **Responsibility**: Parses JSON payload from NIST NVD API 2.0. Extracts CVE ID, description, CVSS v3.1/v3.0/v2 scores, CPE node configurations, and references (vendor fix, exploit).
- **Exported Symbols**: `parseNVDItem()`, `parseNVDFeedResponse()`, `ParsedCVEItem`.
- **Related Files**: `server/lib/cpe-utils.ts`, `server/workers/ingest-feed.ts`.
- **Modification Safety**: **Safe to moderate**. Isolated parsing logic. Must handle varied NVD JSON edge cases gracefully.

### `server/lib/cisa-kev-parser.ts`
- **Path**: `server/lib/cisa-kev-parser.ts`
- **Responsibility**: Parses CISA Known Exploited Vulnerabilities catalog feed. Extracts CVE ID, vendor, product, dateAdded, and ransomware campaign associations.
- **Exported Symbols**: `parseCISAKEVFeed()`, `CISAExploitedVuln`.
- **Related Files**: `server/workers/ingest-feed.ts`.
- **Modification Safety**: **Safe**. Clean schema mapping function.

### `server/lib/prisma.ts`
- **Path**: `server/lib/prisma.ts`
- **Responsibility**: Singleton Prisma client instance provider with connection pooling to prevent pool leaks across serverless/Nuxt requests.
- **Exported Symbols**: `prisma`, `default`.
- **Related Files**: `prisma/schema.prisma`, all server routes in `server/api/`.
- **Modification Safety**: **Safe**. Core client instance.

### `server/lib/notifications.ts`
- **Path**: `server/lib/notifications.ts`
- **Responsibility**: Outbound alert dispatching service. Formats and posts rich Slack webhook notifications and logs email alert dispatches for critical and high severity threats.
- **Exported Symbols**: `sendSlackAlert()`, `dispatchAlertNotifications()`, `AlertNotificationPayload`.
- **Related Files**: `server/workers/risk-scorer.ts`, `tests/unit/notifications.test.ts`.
- **Modification Safety**: **Safe**. Isolated alert notification module.

### `server/middleware/security-headers.ts`
- **Path**: `server/middleware/security-headers.ts`
- **Responsibility**: Global H3 event middleware setting HTTP security headers (`nosniff`, `DENY` framing, XSS protection, Referrer-Policy, and CSP).
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: All incoming HTTP routes.
- **Modification Safety**: **Risky**. Restrictive CSP policies can block external fonts, CDNs, or WebSocket connections if improperly configured.

### `server/api/health.ts`
- **Path**: `server/api/health.ts`
- **Responsibility**: Liveness and readiness health probe (`GET /api/health`). Checks database connectivity, returns vulnerability count and feed sync status.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `prisma/schema.prisma`.
- **Modification Safety**: **Safe**. Diagnostic endpoint.

### `server/api/dashboard.ts`
- **Path**: `server/api/dashboard.ts`
- **Responsibility**: Endpoint `GET /api/dashboard`. Computes summary risk metrics, fetches unacknowledged high-risk alerts, and top critical CVEs for the dev user.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `app/pages/index.vue`, `prisma/schema.prisma`.
- **Modification Safety**: **Safe to moderate**. Ensure return contract matches `DashboardSummary` component expectations.

### `server/api/alerts/index.ts`
- **Path**: `server/api/alerts/index.ts`
- **Responsibility**: Endpoint `GET /api/alerts`. Paginated search of user alerts with filters for acknowledged status, severity, and watchlist ID.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `app/pages/alerts/index.vue`, `prisma/schema.prisma`.
- **Modification Safety**: **Safe**. Standard query handler.

### `server/api/alerts/[id]/ack.ts`
- **Path**: `server/api/alerts/[id]/ack.ts`
- **Responsibility**: Endpoint `POST /api/alerts/:id/ack`. Updates alert record to set `acknowledged = true`, records timestamp and optional comment.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `app/pages/alerts/index.vue`, `app/pages/index.vue`.
- **Modification Safety**: **Safe**. Isolated update mutation.

### `server/api/watchlists/index.ts`
- **Path**: `server/api/watchlists/index.ts`
- **Responsibility**: Endpoints `GET /api/watchlists` and `POST /api/watchlists`. Handles listing and creating technology watchlists. Triggers background risk recalculation upon creation.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `server/workers/risk-scorer.ts`, `app/pages/watchlists/create.vue`, `app/pages/watchlists/index.vue`.
- **Modification Safety**: **Safe to moderate**. Validates request body and parses stringified JSON columns.

### `server/api/watchlists/[id].ts`
- **Path**: `server/api/watchlists/[id].ts`
- **Responsibility**: Endpoints `PUT /api/watchlists/:id` and `DELETE /api/watchlists/:id`. Updates watchlist parameters (triggering risk recalculation) or deletes watchlist and cascaded alerts.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `server/workers/risk-scorer.ts`, `app/pages/watchlists/index.vue`.
- **Modification Safety**: **Safe**.

### `server/api/vulnerabilities/index.ts`
- **Path**: `server/api/vulnerabilities/index.ts`
- **Responsibility**: Endpoint `GET /api/vulnerabilities`. Full-text search and filtering (search term, min CVSS, KEV flag) over vulnerability database with pagination.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `app/pages/vulnerabilities/index.vue`.
- **Modification Safety**: **Safe**. Parses stringified JSON fields for client consumption.

### `server/api/vulnerabilities/[id].ts`
- **Path**: `server/api/vulnerabilities/[id].ts`
- **Responsibility**: Endpoint `GET /api/vulnerabilities/:id`. Looks up CVE record by `cveId` unique identifier and returns detail with parsed product/reference JSON.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `app/pages/vulnerabilities/[id].vue`.
- **Modification Safety**: **Safe**.

### `server/workers/risk-scorer.ts`
- **Path**: `server/workers/risk-scorer.ts`
- **Responsibility**: Computes risk matches between all user watchlists and vulnerabilities. Upserts Alert records and daily RiskSnapshot records.
- **Exported Symbols**: `runRiskRecalculation()`.
- **Related Files**: `server/lib/risk-engine.ts`, `scripts/run-workers.ts`, `server/api/watchlists/index.ts`.
- **Modification Safety**: **Risky**. Heavy batch processing job. Inefficient queries or transaction handling could degrade performance.

### `server/workers/ingest-feed.ts`
- **Path**: `server/workers/ingest-feed.ts`
- **Responsibility**: Threat intelligence feed ingestion worker. Fetches CISA KEV JSON and incremental NVD 2.0 CVE feed, parses items, and updates the database and `FeedMetadata`.
- **Exported Symbols**: `runFeedIngestion()`.
### `server/api/cron/ingest.ts`
- **Path**: `server/api/cron/ingest.ts`
- **Responsibility**: Protected cron endpoint (`POST`/`GET /api/cron/ingest`) verifying `CRON_SECRET` bearer token and triggering background `runFeedIngestion()`.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `server/workers/ingest-feed.ts`.
- **Modification Safety**: **Safe**. Automated scheduler entry point.

### `server/api/cron/recalculate.ts`
- **Path**: `server/api/cron/recalculate.ts`
- **Responsibility**: Protected cron endpoint (`POST`/`GET /api/cron/recalculate`) verifying `CRON_SECRET` bearer token and triggering background `runRiskRecalculation()`.
- **Exported Symbols**: `default` (H3 EventHandler).
- **Related Files**: `server/workers/risk-scorer.ts`.
- **Modification Safety**: **Safe**. Automated scheduler entry point.

---

## 4. Database, Scripts, & Tests

### `prisma/schema.prisma`
- **Path**: `prisma/schema.prisma`
- **Responsibility**: Prisma ORM schema definition with SQLite provider and models for `User`, `Vulnerability`, `Watchlist`, `Alert`, `RiskSnapshot`, `Report`, `AuditLog`, and `FeedMetadata`.
- **Exported Symbols**: Prisma Client schema generator.
- **Related Files**: `prisma/dev.db`, `prisma/seed.ts`, all server API endpoints.
- **Modification Safety**: **Risky**. Modifying schemas requires running `pnpm exec prisma db push` or migrations, and updating serialized JSON handlers.

### `prisma/seed.ts`
- **Path**: `prisma/seed.ts`
- **Responsibility**: Database seed script executed via `pnpm db:seed`. Populates dev user (`dev@example.com`), initial watchlist (`Production Core Stack`), and 5 real-world CVEs (`CVE-2024-6387`, `CVE-2024-3094`, `CVE-2024-1234`, `CVE-2024-21626`, `CVE-2024-9999`).
- **Exported Symbols**: `main()`.
- **Related Files**: `prisma/schema.prisma`, `package.json`.
- **Modification Safety**: **Safe**. Adding more sample CVEs or watchlist scenarios is safe.

### `scripts/run-workers.ts`
- **Path**: `scripts/run-workers.ts`
- **Responsibility**: Standalone Node CLI script to manually trigger `runRiskRecalculation()` from the command line (`pnpm workers:run`).
- **Exported Symbols**: Script entry point.
- **Related Files**: `server/workers/risk-scorer.ts`, `scripts/tsconfig.json`.
- **Modification Safety**: **Safe**. Standalone runner.

### `tests/unit/risk-engine.test.ts`
- **Path**: `tests/unit/risk-engine.test.ts`
- **Responsibility**: Vitest unit test suite validating CVSS baseline scores, KEV boost multiplier, active exploitation boost, and vendor patch reduction.
- **Exported Symbols**: Vitest test cases.
- **Related Files**: `server/lib/risk-engine.ts`.
- **Modification Safety**: **Safe**. Adding more regression tests for edge cases is encouraged.

### `tests/unit/cpe-utils.test.ts`
- **Path**: `tests/unit/cpe-utils.test.ts`
- **Responsibility**: Vitest unit test suite testing vendor alias normalization, product alias normalization, CPE 2.3 criteria parsing, version wildcard matching, and watchlist product matching.
- **Exported Symbols**: Vitest test cases.
- **Related Files**: `server/lib/cpe-utils.ts`.
- **Modification Safety**: **Safe**.

### `tests/unit/notifications.test.ts`
- **Path**: `tests/unit/notifications.test.ts`
- **Responsibility**: Vitest unit test suite validating Slack alert webhook payload construction, error handling, and user preference dispatching logic.
- **Exported Symbols**: Vitest test cases.
- **Related Files**: `server/lib/notifications.ts`.
- **Modification Safety**: **Safe**.
