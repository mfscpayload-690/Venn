# Project Context: Venn (Contextual Vulnerability Intelligence Platform)

> **Document Status**: Complete & Evidence-Based  
> **Source Repository**: `mfscpayload-690/Venn`  
> **Environment**: Arch Linux (x86_64), Node.js v26.12.1, pnpm 12.15.0  
> **Investigation Date**: 2026-10-24  
> **Verification Level**: All conclusions explicitly marked as **[Confirmed]**, **[Inferred]**, or **[Unknown]** with supporting repository file paths.

---

## 1. Project Identity and Purpose

- **Project Name**: Venn (formerly referred to in early specification documentation as "PVIP" — Personal Vulnerability Intelligence Platform) **[Confirmed: `package.json#L2`, `nuxt.config.ts#L10`, `docs/VENN_START_HERE.md#L1`]**.
- **Core Mission**: Provide developer- and DevOps-centric vulnerability intelligence by monitoring software components (vendor, product, version) and scoring risks based on actual deployment context, CISA Known Exploited Vulnerabilities (KEV) status, Proof-of-Concept availability, and patch availability **[Confirmed: `nuxt.config.ts#L12`, `server/lib/risk-engine.ts#L32-L134`, `docs/VENN_MASTER_PROMPT.md#L1-L30`]**.
- **Primary Value Proposition**: Traditional vulnerability scanners flood teams with raw CVSS alerts regardless of relevance. Venn contextually scales CVSS scores down if software is unmonitored or patched, and scales scores up (to critical 10.0) if a vulnerability is actively exploited in the wild (CISA KEV) or has active functional exploit code **[Confirmed: `server/lib/risk-engine.ts#L52-L133`, `tests/unit/risk-engine.test.ts#L4-L56`]**.

---

## 2. Technology Stack

| Category | Technology / Library | Version / Details | Status | Evidence Path |
| :--- | :--- | :--- | :--- | :--- |
| **Meta-Framework** | Nuxt | `^4.5.2` (Nuxt 4 structure with `app/` folder) | Confirmed | `package.json#L19` |
| **Frontend Framework** | Vue 3 | `^3.5.40` (Composition API, `<script setup>`) | Confirmed | `package.json#L20` |
| **Client Router** | Vue Router | `^5.2.0` (managed by Nuxt pages) | Confirmed | `package.json#L21` |
| **CSS & Design** | Tailwind CSS | `@nuxtjs/tailwindcss` `^6.14.0`, `@tailwindcss/vite` `^4.3.3` | Confirmed | `package.json#L24-L25`, `nuxt.config.ts#L6` |
| **Icons** | Lucide Icons | `lucide-vue-next` `^1.0.0`, `@lucide/vue` `^1.28.0` | Confirmed | `package.json#L16-L18` |
| **Server Engine** | Nitro / H3 | Embedded within Nuxt 4, H3 event handlers | Confirmed | `server/middleware/security-headers.ts#L1-L3` |
| **Database ORM** | Prisma | `^5.22.0` (`@prisma/client` `^5.22.0`) | Confirmed | `package.json#L17,L27`, `prisma/schema.prisma#L6-L8` |
| **Local Database** | SQLite | `file:./dev.db` (local dev setup) | Confirmed | `prisma/schema.prisma#L2`, `.env` |
| **Target Database** | PostgreSQL | Specified for production deployment (Neon / Vercel Postgres) | Inferred | `docs/VENN_START_HERE.md#L6`, `docs/VENN_MASTER_PROMPT.md#L45` |
| **Language** | TypeScript | Solution tsconfig referencing `.nuxt/tsconfig.*.json` | Confirmed | `tsconfig.json#L1-L18` |
| **Test Runner** | Vitest | `^4.1.10` | Confirmed | `package.json#L29`, `package.json#L11` |
| **Script Runner** | `tsx` | `^4.23.8` | Confirmed | `package.json#L28`, `package.json#L12-L13` |
| **Package Manager** | `pnpm` | `12.15.0` with `pnpm-workspace.yaml` and `pnpm-lock.yaml` | Confirmed | `pnpm-workspace.yaml#L1-L6`, `pnpm-lock.yaml` |

---

## 3. Repository Structure

```text
Venn/
├── .env                      # Local environment configuration (DATABASE_URL, JWT_SECRET, feeds)
├── .env.example              # Template environment file
├── .gitignore                # Git ignore patterns
├── README.md                 # Minimal starter documentation
├── nuxt.config.ts            # Nuxt 4 configuration (Tailwind module, HTML metadata, fonts)
├── package.json              # NPM dependencies and execution scripts
├── pnpm-lock.yaml            # Pnpm deterministic lockfile
├── pnpm-workspace.yaml       # Pnpm workspace build permissions
├── tsconfig.json             # Root TypeScript project references
│
├── app/                      # Nuxt 4 frontend application root
│   ├── app.vue               # Root application shell (<NuxtLayout><NuxtPage /></NuxtLayout>)
│   ├── layouts/
│   │   └── default.vue       # Primary layout (glassmorphism dark navigation bar, user avatar, footer)
│   ├── components/
│   │   ├── SeverityBadge.vue # Color-coded risk badge (critical/high/medium/low with score)
│   │   └── DashboardSummary.vue # 4-card KPI metric grid (Critical, High, CISA KEV, Monitored Stacks)
│   └── pages/
│       ├── index.vue         # Executive Threat Dashboard (/ route)
│       ├── alerts/
│       │   └── index.vue     # Security Alerts Hub (/alerts route with ack modal)
│       ├── watchlists/
│       │   ├── index.vue     # Monitored Stack Watchlists Manager (/watchlists route)
│       │   └── create.vue    # Interactive Watchlist Creator form (/watchlists/create route)
│       └── vulnerabilities/
│           ├── index.vue     # Vulnerability Corpus search and table (/vulnerabilities route)
│           └── [id].vue      # Vulnerability Detail page (/vulnerabilities/:id route)
│
├── server/                   # Nitro/H3 backend server root
│   ├── api/                  # REST API endpoints
│   │   ├── health.ts         # GET /api/health (database connection and corpus count probe)
│   │   ├── dashboard.ts      # GET /api/dashboard (summary metrics, recent alerts, top threats)
│   │   ├── alerts/
│   │   │   ├── index.ts      # GET /api/alerts (paginated list of user alerts)
│   │   │   └── [id]/ack.ts   # POST /api/alerts/:id/ack (acknowledge alert with comment)
│   │   ├── watchlists/
│   │   │   ├── index.ts      # GET /api/watchlists & POST /api/watchlists
│   │   │   └── [id].ts       # PUT /api/watchlists/:id & DELETE /api/watchlists/:id
│   │   └── vulnerabilities/
│   │       ├── index.ts      # GET /api/vulnerabilities (search, filter, pagination)
│   │       └── [id].ts       # GET /api/vulnerabilities/:id (CVE record detail)
│   ├── lib/                  # Core algorithms and utilities
│   │   ├── risk-engine.ts    # calculateRiskScore() formula implementation
│   │   ├── cpe-utils.ts      # CPE 2.3 parser, vendor/product alias normalization, wildcard matcher
│   │   ├── nvd-parser.ts     # NVD 2.0 CVE JSON response parser
│   │   └── cisa-kev-parser.ts # CISA Known Exploited Vulnerabilities catalog parser
│   ├── middleware/
│   │   └── security-headers.ts # OWASP security headers (CSP, X-Frame-Options, XSS, nosniff)
│   └── workers/              # Background data jobs
│       ├── ingest-feed.ts    # runFeedIngestion() (fetches CISA KEV + NVD API)
│       └── risk-scorer.ts    # runRiskRecalculation() (matches watchlists × CVEs → Alerts)
│
├── prisma/                   # Database definition and seed data
│   ├── schema.prisma         # Prisma schema (SQLite local, models: User, Vulnerability, Watchlist, Alert, etc.)
│   ├── dev.db                # SQLite database binary file
│   └── seed.ts               # Database seed script (creates dev user, sample watchlist, and 5 real CVEs)
│
├── scripts/                  # Standalone CLI tools
│   ├── run-workers.ts        # CLI runner triggering runRiskRecalculation()
│   └── tsconfig.json         # Standalone TypeScript compiler options for script execution
│
├── tests/                    # Vitest unit test suites
│   └── unit/
│       ├── risk-engine.test.ts # Tests for risk scoring formula and multiplier boosts
│       └── cpe-utils.test.ts   # Tests for vendor alias normalization, CPE parsing, version matching
│
├── public/                   # Static browser assets
│   ├── favicon.ico
│   └── robots.txt
│
└── docs/                     # Comprehensive architectural documentation & specifications
    ├── VENN_START_HERE.md    # Getting started roadmap and phase timeline
    ├── VENN_QUICK_REFERENCE.md # Quick reference cheat sheet (schemas, API routes, scoring formulas)
    ├── VENN_MASTER_PROMPT.md # 15,000-word comprehensive technical specification
    └── VENN_AGENT_PROMPTS.md # Agent-specific implementation instructions
```

---

## 4. How to Run the Project

### Prerequisites
- Node.js >= 18 (Local runtime: `v26.12.1`) **[Confirmed]**
- pnpm >= 8 (Local runtime: `12.15.0`) **[Confirmed]**

### Environment Configuration
- Inspect `.env.example` for required variables **[Confirmed: `.env.example#L1-L16`]**.
- Local `.env` contains:
  - `DATABASE_URL`: Path to SQLite database (`file:./dev.db`)
  - `NODE_ENV`: Runtime environment (`development`)
  - `PORT`: Server port
  - `NUXT_TELEMETRY_DISABLED`: Disabled (`1`)
  - `JWT_SECRET`: Secret for auth signing
  - `NVD_API_URL`: NVD API endpoint
  - `CISA_KEV_URL`: CISA KEV JSON endpoint
  - `DEV_MOCK_AUTH`: Toggle for mock dev user

### Commands
1. **Install Dependencies**:
   ```bash
   pnpm install
   ```
2. **Seed Local Database**:
   ```bash
   pnpm db:seed
   ```
   *Action*: Executes `prisma/seed.ts` via `tsx`, ensuring `dev@example.com`, `Production Core Stack` watchlist, and sample CVEs exist.
3. **Start Development Server**:
   ```bash
   pnpm dev
   ```
   *Action*: Launches Nuxt 4 development server on `http://localhost:3000` with telemetry disabled.
4. **Trigger Background Risk Worker**:
   ```bash
   pnpm workers:run
   ```
   *Action*: Executes `scripts/run-workers.ts` to recompute alert scores and update `RiskSnapshot`.

---

## 5. How to Test, Lint, Format, and Type-Check

### Testing
- **Command**: `pnpm test` (or `npx vitest run`) **[Confirmed: `package.json#L11`]**.
- **Coverage**: Executes all tests in `tests/unit/`.
- **Current Test Status**: 2 test files, 8 tests passing (~150ms execution time).

### Linting and Formatting
- **Current Status**: **[Confirmed: No ESLint or Prettier config files or scripts present in `package.json`]**.
- Future agents should maintain existing code conventions: 2-space indentation, single quotes, trailing commas in objects/arrays, and semicolon usage.

### Type-Checking
- Nuxt generates TypeScript typings into `.nuxt/tsconfig.*.json` via `pnpm postinstall` (`nuxt prepare`).
- `vue-tsc` is not currently in `devDependencies`. Running `npx nuxi typecheck` prompts interactively for checker installation **[Confirmed]**. Agents should avoid running interactive typecheck commands.

---

## 6. Application Startup and Execution Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Web Browser
    participant Layout as app/layouts/default.vue
    participant Page as app/pages/index.vue
    participant API as server/api/dashboard.ts
    participant DB as prisma/dev.db (SQLite)

    User->>Layout: GET /
    Layout->>Layout: Render Header, NavLinks, Dev Profile
    Layout->>Page: Mount <NuxtPage />
    Page->>API: useFetch('/api/dashboard')
    API->>DB: prisma.user.findFirst('dev@example.com')
    API->>DB: prisma.alert.findMany(unacknowledged)
    API->>DB: prisma.vulnerability.findMany(top critical)
    DB-->>API: Query Results
    API-->>Page: { summary, recentAlerts, topVulnerabilities }
    Page->>Page: Render DashboardSummary & Alert rows
    Page-->>User: Interactive Reactive UI
```

1. **Browser Navigation**: Request hits Nuxt Nitro engine.
2. **Security Headers**: `server/middleware/security-headers.ts` intercepts request and applies OWASP headers (`Content-Security-Policy`, `X-Frame-Options: DENY`, `X-XSS-Protection`, `X-Content-Type-Options: nosniff`).
3. **App Mounting**: `app/app.vue` wraps page rendering with `<NuxtLayout><NuxtPage /></NuxtLayout>`.
4. **Layout Shell**: `app/layouts/default.vue` renders sticky navigation with route-active indicators, system status indicator (`Feeds Synced`), and user profile (`Venn Dev User - PRO Plan`).
5. **Page Data Hydration**: Page components execute SSR/client queries using Nuxt's `useFetch` composable pointing to local REST endpoints in `server/api/`.
6. **Backend Persistence**: Server endpoints query Prisma ORM (`prisma.vulnerability`, `prisma.alert`, `prisma.watchlist`, `prisma.user`), format stringified JSON fields, and return clean JSON payloads.

---

## 7. Architecture Overview

### Frontend Architecture (`app/`)
- Nuxt 4 directory structure: components, pages, and layouts live inside `app/` rather than the repository root.
- Pure Vue 3 Composition API using `<script setup>` syntax.
- Styling powered by Tailwind CSS utility classes with custom dark-mode aesthetics (deep slate `bg-slate-950`, border highlights `border-slate-800`, cyan/indigo accents).
- Icons provided by `lucide-vue-next`.
- Reactive state handled locally per page via `ref` and Nuxt's `useFetch` / `$fetch` without Pinia/Vuex dependencies **[Confirmed: no Pinia in `package.json`]**.

### Backend Architecture (`server/`)
- Serverless-compatible Nitro API routes inside `server/api/`.
- Single database access layer using Prisma Client (`@prisma/client`).
- Security middleware in `server/middleware/security-headers.ts`.
- Background batch processing functions located in `server/workers/` designed to be invoked either programmatically (e.g. upon watchlist changes), via standalone script (`scripts/run-workers.ts`), or scheduled via cron.

---

## 8. Feature and Domain Map

### 1. Executive Threat Dashboard (`/`)
- **Path**: `app/pages/index.vue` **[Confirmed]**
- **Purpose**: High-level security posture summary for the active user.
- **Key Elements**:
  - `DashboardSummary.vue`: 4 KPI cards for Critical Risk, High Risk, CISA KEV Exploited, and Monitored Stacks.
  - High-Priority Alerts table with inline "Acknowledge" button.
  - Top Threat Feed displaying recent critical CVEs from the corpus.
- **Backend Route**: `server/api/dashboard.ts` **[Confirmed]**.

### 2. Vulnerability Search & Corpus (`/vulnerabilities`)
- **Path**: `app/pages/vulnerabilities/index.vue` **[Confirmed]**
- **Purpose**: Searchable, paginated index of all ingested CVEs.
- **Key Elements**:
  - Search input with 300ms debounce across CVE ID, vendor, product, and description.
  - Filter toggle for "CISA KEV Only" and CVSS score threshold dropdown.
  - Paginated table showing CVE ID, SeverityBadge, description snippet, primary affected product, published date, and detail action.
- **Backend Route**: `server/api/vulnerabilities/index.ts` **[Confirmed]**.

### 3. Vulnerability Detail & Remediation (`/vulnerabilities/:id`)
- **Path**: `app/pages/vulnerabilities/[id].vue` **[Confirmed]**
- **Purpose**: Deep inspection of an individual CVE record.
- **Key Elements**:
  - Header with CVE ID, publication date, CVSS badge, and CISA KEV status.
  - Full vulnerability description and CVSS Vector string.
  - Affected components table (Vendor, Product, Version Range, Type).
  - Remediation guidance block and external reference advisory links.
- **Backend Route**: `server/api/vulnerabilities/[id].ts` **[Confirmed]**.

### 4. Monitored Stack Watchlists (`/watchlists`)
- **Path**: `app/pages/watchlists/index.vue` **[Confirmed]**
- **Purpose**: Manage technology stacks that the user wants to monitor.
- **Key Elements**:
  - Grid of watchlist cards with component counts, active alert counts, and component badges (e.g., `postgresql/postgresql (14.*)`).
  - Delete watchlist action (with confirmation dialog).
- **Backend Route**: `server/api/watchlists/index.ts`, `server/api/watchlists/[id].ts` **[Confirmed]**.

### 5. Watchlist Creator Form (`/watchlists/create`)
- **Path**: `app/pages/watchlists/create.vue` **[Confirmed]**
- **Purpose**: Interactive creation of custom technology stacks.
- **Key Elements**:
  - Watchlist Name and Description inputs.
  - Dynamic component list (add/remove components with vendor, product, version pattern).
  - Slider for minimum CVSS alert threshold (default: 7.0).
  - Checkbox for "Alert only on CISA KEV Exploited Vulns".
  - Submits to `POST /api/watchlists` and triggers async risk recalculation.
- **Backend Route**: `server/api/watchlists/index.ts` **[Confirmed]**.

### 6. Security Alerts Hub (`/alerts`)
- **Path**: `app/pages/alerts/index.vue` **[Confirmed]**
- **Purpose**: Triage and resolve contextual alerts generated for user watchlists.
- **Key Elements**:
  - Filter dropdown to toggle between "Unacknowledged Alerts" and "Acknowledged History".
  - Alert cards detailing CVE ID, SeverityBadge, CISA KEV tag, Watchlist name, description, and risk factors.
  - Acknowledge Alert modal allowing user to submit remediation comments or ticket IDs.
- **Backend Route**: `server/api/alerts/index.ts`, `server/api/alerts/[id]/ack.ts` **[Confirmed]**.

### 7. Contextual Risk Engine
- **Path**: `server/lib/risk-engine.ts` **[Confirmed]**
- **Purpose**: Core mathematical algorithm calculating tailored risk score (0.0 to 10.0).
- **Formula**:
  $$\text{Final Score} = \text{BaseScore} \times \text{KEVBoost} \times \text{PoCBoost} \times \text{RecencyBoost} \times \text{RelevanceMultiplier} \times \text{PatchReduction}$$
- **Boost Values**:
  - `BaseScore`: Raw CVSS score (0.0 – 10.0).
  - `KEVBoost`: `1.3` if in CISA KEV catalog, otherwise `1.0`.
  - `PoCBoost`: `1.5` (`ACTIVE_EXPLOITATION`), `1.3` (`FUNCTIONAL`), `1.15` (`POC_AVAILABLE`), `1.1` (`PROOF_OF_CONCEPT`), `1.0` (unproven).
  - `RecencyBoost`: `1.2` ($\le 7$ days), `1.1` ($\le 30$ days), `1.0` (30–180 days), `0.9` ($> 180$ days).
  - `RelevanceMultiplier`: `1.0` (version match in watchlist), `0.3` (product match, version mismatch), `0.5` (unmonitored/unknown).
  - `PatchReduction`: `0.85` if vendor patch/fix exists, otherwise `1.0`.
- **Severity Classification**:
  - Critical: Score $\ge 9.0$
  - High: Score $\ge 7.0$
  - Medium: Score $\ge 4.0$
  - Low: Score $< 4.0$

---

## 9. Data and API Contracts

### Database Models (`prisma/schema.prisma`)
1. **`User`**: Dev/production user profile. (id, email, githubId, githubLogin, tier, apiKeyHash, slackWebhookUrl, emailNotification).
2. **`Vulnerability`**: CVE intelligence corpus. (id, cveId, description, cvssScore, cvssVector, publishedDate, lastModifiedDate, affectedProducts [JSON string], references [JSON string], isKnownExploited, exploitMaturity, pocUrl, summaryEn, remediationGuidance).
3. **`Watchlist`**: Monitored technology stacks. (id, userId, name, description, products [JSON string], minCvssScore, alertOnKevOnly, requirePoC, notifyEmail, notifySlack).
4. **`Alert`**: Tailored match between Watchlist and Vulnerability. (id, userId, vulnerabilityId, watchlistId, riskScore, severity, acknowledged, acknowledgedAt, comment, emailSent, slackSent).
5. **`RiskSnapshot`**: Daily aggregated posture tracking. (id, userId, snapshotDate, criticalCount, highCount, mediumCount, lowCount, trend7d, activeExploitCount).
6. **`Report`**: Generated markdown/PDF security reports.
7. **`AuditLog`**: System actions audit trail.
8. **`FeedMetadata`**: Feed sync timestamps, status, entry counts, and error tracking.

*Note on Data Storage*: SQLite does not have a native `Json` type in Prisma; JSON arrays (`affectedProducts`, `references`, `products`) are stored as serialized JSON strings in `String` columns and parsed via `JSON.parse()` in endpoints **[Confirmed: `prisma/schema.prisma#L41`, `server/api/vulnerabilities/index.ts#L50-L51`]**.

---

## 10. Coding Conventions

- **Component Architecture**: Single File Components (`.vue`) using Vue 3 Composition API `<script setup>` syntax **[Confirmed: `app/layouts/default.vue#L94`, `app/components/SeverityBadge.vue#L14`]**.
- **Icon Imports**: Lucide icons are imported with explicit alias renaming:
  ```typescript
  import { ShieldAlert as ShieldAlertIcon } from 'lucide-vue-next';
  ```
- **H3 Route Handlers**: Defined with `defineEventHandler(async (event) => { ... })` and native H3 utilities (`getQuery`, `readBody`, `getRouterParam`, `createError`, `setResponseStatus`) **[Confirmed: `server/api/health.ts#L5`, `server/api/alerts/index.ts#L5-L6`]**.
- **Prisma Handling**: Instantiated at the module level:
  ```typescript
  import { PrismaClient } from '@prisma/client';
  const prisma = new PrismaClient();
  ```
- **Logging**: Console logs consistently use bracketed domain tags:
  `[API]`, `[WORKER-RISK]`, `[WORKER-INGEST]`, `[SEED]`, `[WORKER-RUNNER]`.
- **CSS / Styling**: Pure Tailwind utility classes. Strict dark mode palette:
  - Surface: `bg-slate-950`, `bg-slate-900/90`, `bg-slate-900`
  - Borders: `border-slate-800`, `border-slate-800/80`
  - Accents: `text-cyan-400`, `from-cyan-500 to-indigo-600`
  - Severity colors: red (critical), orange (high), amber (medium), slate (low).

---

## 11. Important Files and Entry Points

| File Path | Role | Key Export / Content |
| :--- | :--- | :--- |
| `app/app.vue` | Root Vue entry | `<NuxtLayout><NuxtPage /></NuxtLayout>` |
| `app/layouts/default.vue` | Global layout | Navigation bar, brand logo, status indicator, footer |
| `app/pages/index.vue` | Main dashboard | Executive threat posture & recent alerts table |
| `server/lib/risk-engine.ts` | Risk Engine | `calculateRiskScore(vuln, watchlist)` |
| `server/lib/cpe-utils.ts` | CPE & Matching | `normalizeVendor`, `normalizeProduct`, `parseCPE23`, `productMatches` |
| `server/workers/risk-scorer.ts`| Background worker | `runRiskRecalculation()` |
| `server/workers/ingest-feed.ts`| Feed ingestion | `runFeedIngestion()` |
| `prisma/schema.prisma` | DB schema | Prisma SQLite models |
| `prisma/seed.ts` | DB seeder | Creates dev user, watchlist, sample CVEs |
| `tests/unit/risk-engine.test.ts`| Unit tests | Vitest tests for risk engine |

---

## 12. Known Risks and Unknowns

1. **Local SQLite vs. Target PostgreSQL**:
   - *Risk*: `prisma/schema.prisma` uses `provider = "sqlite"` with stringified JSON fields. Moving to PostgreSQL will require updating the provider and handling JSON column types **[Confirmed]**.
2. **Mock Authentication**:
   - *Status*: Server routes currently mock authentication using `getOrCreateDevUser()` pointing to `dev@example.com` **[Confirmed: `server/api/dashboard.ts#L5-L23`]**. Full GitHub OAuth routes (`/api/auth/*`) specified in `docs/` are not yet active in code **[Confirmed]**.
3. **Multiple PrismaClient Instances**:
   - *Risk*: Each server route instantiates `new PrismaClient()`. In high-concurrency or serverless deployments, this could lead to connection exhaustion. A singleton Prisma client instance (`server/lib/prisma.ts`) is recommended **[Inferred]**.
4. **Feed Ingestion Live Network Dependencies**:
   - *Risk*: `server/workers/ingest-feed.ts` makes live calls to NIST NVD (`https://services.nvd.nist.gov/rest/json/cves/2.0`). NVD enforces strict IP rate limits when called without an API key **[Confirmed: `server/workers/ingest-feed.ts#L14-L57`]**.
5. **Absence of Typechecker and Linter Config**:
   - *Risk*: `package.json` has no linting or typechecking scripts, and `vue-tsc` is omitted from `devDependencies` **[Confirmed]**.

---

## 13. Recommended Next Steps for Future AI Coding Agents

1. **Create Prisma Singleton**: Refactor direct `new PrismaClient()` calls to a shared singleton utility (`server/lib/prisma.ts`) to avoid duplicate client pools.
2. **Add Missing Unit and Integration Tests**:
   - Add unit tests for `nvd-parser.ts` and `cisa-kev-parser.ts`.
   - Add API route integration tests with Vitest.
3. **Implement Full GitHub OAuth**: Build `server/api/auth/login.ts`, `server/api/auth/callback.ts`, and `server/lib/auth-helpers.ts` per `docs/VENN_AGENT_PROMPTS.md` Prompt 1.
4. **Add ESLint & vue-tsc Tooling**: Add `@nuxt/eslint` or `vue-tsc` to `devDependencies` and configure `pnpm lint` and `pnpm typecheck` scripts.
5. **AI Summarization Integration**: Wire up Sarvam AI or Gemini API endpoint for generating multilingual vulnerability summaries as specified in `docs/VENN_MASTER_PROMPT.md`.
