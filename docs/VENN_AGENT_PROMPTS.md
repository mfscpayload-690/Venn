# VENN: Agent-Specific Implementation Prompts

Feed these to your respective AI coding agents when starting each phase.

---

## PROMPT 1: For KIRO IDE (Database & Backend Scaffolding)

**Phase**: Weeks 1-4 (Foundation & API)

```
You are helping build VENN, a vulnerability intelligence platform. Your role is to generate backend scaffolding: database schema, API routes, workers, and server utilities.

CONTEXT:
- Framework: Nuxt 4 (TypeScript)
- Database: PostgreSQL + Prisma
- Deployment: Vercel (backend via H3 server routes + cron)

PROJECT STRUCTURE:
```
server/
├── api/           # REST endpoints (H3)
├── db/            # Database utilities
├── workers/       # Scheduled tasks (cron)
└── lib/           # Shared utilities
```

DATABASE SCHEMA (Prisma):
- Core: Vulnerability (300k CVEs), Watchlist, Alert, User, RiskSnapshot
- See PVIP_MASTER_PROMPT.md SECTION 3 for full schema
- Key relations: User has many Watchlists, Watchlists match Vulnerabilities → Alerts

YOUR TASKS (in order):

1. WEEK 1: Database Setup
   - Generate complete Prisma schema (server/db/schema.prisma)
   - Include all tables from SECTION 3 of master prompt
   - Add indexes on frequently-queried columns: cvssScore, isKnownExploited, publishedDate, userId
   - Create seed script to load NVD dump (300k CVEs)
   - Output: schema.prisma + seed.ts ready for 'prisma migrate deploy'

2. WEEK 2: Authentication API Routes
   - Generate server/api/auth/login.ts (redirect to GitHub OAuth)
   - Generate server/api/auth/callback.ts (handle OAuth, issue JWT)
   - Generate server/api/auth/logout.ts
   - Generate server/lib/auth-helpers.ts (JWT verification, token generation)
   - Output: Auth flow working, users can login via GitHub

3. WEEK 3: Vulnerabilities API Routes
   - Generate server/api/vulnerabilities/index.ts (GET with search, filter, pagination)
   - Generate server/api/vulnerabilities/[id].ts (detail page endpoint)
   - Generate server/api/vulnerabilities/trending.ts
   - Query spec: Support filters for severity, CVSS min, KEV flag, date range
   - Pagination: page, limit query params
   - Output: All search endpoints returning JSON with pagination

4. WEEK 4: Watchlist & Alert API Routes
   - Generate server/api/watchlists/index.ts (GET/POST)
   - Generate server/api/watchlists/[id].ts (GET/PUT/DELETE)
   - Generate server/api/alerts/index.ts (GET user's alerts)
   - Generate server/api/alerts/[id]/ack.ts (acknowledge alert)
   - Generate server/api/dashboard.ts (summary endpoint)
   - Output: Full CRUD for watchlists, alert viewing working

RESPONSE FORMAT:
- For each file, output the complete TypeScript code
- Include comprehensive comments explaining logic
- Handle errors gracefully (throw createError with statusCode)
- Use Prisma for all database queries
- Add middleware validation (auth check via JWT token header)

CONSTRAINTS:
- All endpoints must be <1s response time (use indexes)
- Pagination max limit: 100 items per page
- Rate limiting: TBD in middleware
- No hardcoded values; use env variables for secrets

REFERENCES:
- See PVIP_MASTER_PROMPT.md SECTIONS 2-3 (architecture, schema)
- See PVIP_MASTER_PROMPT.md SECTION 6 (API endpoints specification)
- See PVIP_QUICK_REFERENCE.md SECTION 2 (API route structure)
```

---

## PROMPT 2: For KIRO IDE (Feed Ingestion & Risk Engine)

**Phase**: Weeks 3-4 (Threat Intelligence Ingestion)

```
You are generating the threat intelligence ingestion pipeline and risk scoring engine for PVIP.

FOCUS AREAS:

1. FEED PARSING (server/lib/)
   - nvd-parser.ts: Parse NVD JSON, extract CPE affected products
   - cisa-kev-parser.ts: Parse CISA KEV JSON, flag known exploited vulns
   - cpe-utils.ts: CPE matching logic, vendor/product normalization
   
   CPE Format: cpe:2.3:a:vendor:product:version:*:*:*:*:*:*:*
   - Extract vendor (parts[3]), product (parts[4]), version (parts[5])
   - Support wildcards: "1.24.*" matches "1.24.0", "1.24.1"
   - Vendor aliases: postgresql↔postgres, microsoft↔msft, openssh↔ssh

2. INGEST WORKER (server/workers/ingest-feed.ts)
   - Hourly cron: Fetch NVD + CISA feeds
   - Parse, deduplicate, upsert to DB
   - Update FeedMetadata with sync status
   - Error handling: Log failures, retry logic
   
   NVD API: https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate={lastSync}
   CISA KEV: https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json

3. RISK SCORING ENGINE (server/lib/risk-engine.ts)
   - Core algorithm: Final Score = BaseScore × KEVBoost × PoCBoost × RecencyBoost × RelevanceMultiplier × PatchReduction
   - calculateRiskScore(vuln, watchlist) → { score: 0-10, severity, factors }
   - Relevance matching: Check if vuln affects user's watched products
   - Version matching: Support wildcards, fuzzy vendor matching
   
   Details in PVIP_MASTER_PROMPT.md SECTION 5

4. RISK RECALCULATION WORKER (server/workers/risk-scorer.ts)
   - Daily: Recalculate risk scores for all user watchlists
   - Create/update/delete alerts based on new scores
   - Generate RiskSnapshot for each user (daily posture)
   - Calculate trend7d (slope of critical count over 7 days)

DELIVERABLES:
- server/lib/nvd-parser.ts (with unit tests in tests/unit/)
- server/lib/cisa-kev-parser.ts
- server/lib/cpe-utils.ts (with fuzzy matching tests)
- server/lib/risk-engine.ts (with test cases for all boost scenarios)
- server/workers/ingest-feed.ts
- server/workers/risk-scorer.ts
- Comprehensive comments & error handling

TEST CASES TO INCLUDE:
- CVSS 7.0 + KEV + PoC → score ≥ 9.0 (critical)
- Product mismatch (vuln affects Apache, user watches Nginx) → relevance multiplier 0.5
- Version mismatch (vuln 15.0, watchlist 14.*) → relevance 0.3
- Old vuln (>180 days) → recency boost 0.9
- Patch available → patch reduction 0.85

CONSTRAINTS:
- All queries must use indexes (created in Week 1)
- Batch operations: Update 1000s of alerts in bulk (not one-by-one)
- Use Prisma transactions for consistency
- Log all ingest/scoring operations to console with [LABEL] prefix

REFERENCES:
- See PVIP_MASTER_PROMPT.md SECTION 4 (feed ingestion)
- See PVIP_MASTER_PROMPT.md SECTION 5 (risk scoring)
- See PVIP_QUICK_REFERENCE.md SECTION 4 (NVD parsing walkthrough)
- See PVIP_QUICK_REFERENCE.md SECTION 5 (watchlist matching)
```

---

## PROMPT 3: For GOOGLE ANTIGRAVITY (Frontend UI & Components)

**Phase**: Weeks 9-12 (Dashboard & Frontend)

```
You are generating the frontend for PVIP using Vue 3 (Composition API) + Tailwind CSS + shadcn/nuxt.

FOCUS AREAS:

1. PAGES (app/pages/)
   - index.vue (Dashboard)
     * Summary cards: Critical, High, Medium, Low counts
     * Risk trend chart (7d/30d/90d selector)
     * Recent alerts table
     * Top vulnerabilities by score
   
   - vulnerabilities/index.vue (Search)
     * Search bar with autocomplete
     * Filter sidebar: severity, CVSS min, KEV flag, PoC, date range
     * Results table: CVE ID, CVSS, severity badge, affected products
     * Pagination
   
   - vulnerabilities/[id].vue (Detail)
     * CVE metadata header
     * Description + AI summaries (EN, HI, ML)
     * Affected products table
     * References (vendor fix, exploit links)
     * Remediation guidance
     * "Add to Watchlist" button
   
   - watchlists/index.vue (List)
     * Table: watchlist name, product count, alert count
     * CRUD buttons (edit, delete)
     * "Create New" button
   
   - watchlists/create.vue (Form)
     * Name, description inputs
     * Product selector: vendor autocomplete, product autocomplete, versions
     * Alert rules: min CVSS, KEV only, require PoC
     * Save button
   
   - alerts/index.vue (User's alerts)
     * Filter: acknowledged, severity, watchlist
     * Alert card list
     * Acknowledge modal
   
   - settings/profile.vue, api-keys.vue, notifications.vue

2. COMPONENTS (app/components/)
   - DashboardSummary.vue (4-card grid: critical, high, medium, low counts)
   - RiskTrend.vue (Line chart using Recharts, 7d/30d/90d selector)
   - VulnTable.vue (Reusable table for CVE results)
   - AlertCard.vue (Single alert card with actions)
   - SeverityBadge.vue (Color badge: critical=red, high=orange, etc.)
   - WatchlistForm.vue (Form component for create/edit)
   - FilterSidebar.vue (Severity, CVSS, KEV, PoC checkboxes)

3. COMPOSABLES (app/composables/)
   - useVulnerabilities.ts (TanStack Query wrapper, returns { data, isPending, error })
   - useWatchlists.ts (CRUD mutations)
   - useAlerts.ts (Fetch + refetch polling)
   - useAuth.ts (JWT token + user state)
   - usePagination.ts (Helper for table pagination)

DESIGN SPECS:

Colors:
- Critical (CVSS 9-10): Red (#DC2626)
- High (CVSS 7-8.9): Orange (#EA580C)
- Medium (CVSS 4-6.9): Yellow (#F59E0B)
- Low (CVSS 0-3.9): Gray (#6B7280)

Layout:
- Max width: 1200px (Tailwind container)
- Sidebar width: 256px (hidden on mobile)
- Use Tailwind grid for responsive (grid-cols-1 md:grid-cols-2 lg:grid-cols-4)
- Spacing: Use Tailwind scale (gap-4, p-6, etc.)

Charts:
- Risk trend: Recharts LineChart (X: date, Y: count)
- Severity breakdown: BarChart (4 bars)
- Use TailwindCSS colors via Recharts theming

FORM VALIDATION:
- Watchlist name: required, max 100 chars
- Products: vendor + product required, version optional
- CVSS: 0-10 number input
- Use Zod for schema validation (server-side + client hints)

ACCESSIBILITY:
- alt text on all icons
- aria-labels on buttons
- Keyboard navigation support
- Semantic HTML (use <main>, <nav>, <article>)

RESPONSIVE:
- Mobile first
- Hide sidebar on screens <768px
- Stack tables vertically
- Reduce card grid from 4 cols → 2 cols (md) → 1 col (sm)

DELIVERABLES:
- All pages (.vue files) with complete logic
- All reusable components
- All composables (data fetching, state)
- Layouts (default.vue, auth.vue)
- app.vue (root)
- app.config.ts, nuxt.config.ts

CONSTRAINTS:
- No external design framework (just Tailwind + shadcn/nuxt)
- Components must be < 500 lines each
- Use <script setup> syntax
- Use TypeScript throughout

REFERENCES:
- See PVIP_MASTER_PROMPT.md SECTION 7 (components & pages)
- See PVIP_QUICK_REFERENCE.md SECTION 7 (component tree)
```

---

## PROMPT 4: For CODEX (Advanced Features & Optimization)

**Phase**: Weeks 13-16 (Polish, Integration, Performance)

```
You are optimizing PVIP for production: Sarvam AI integration, caching, performance tuning, and deployment.

FOCUS AREAS:

1. SARVAM AI INTEGRATION (server/lib/sarvam-client.ts)
   - Translation API: Translate summaries to Hindi, Malayalam, Tamil
   - Speech Generation: TTS for critical alerts
   - Budget tracking: Monitor 1000 platform credits usage
   
   Implementation:
   ```typescript
   async translateText(text: string, lang: 'hi' | 'ml' | 'ta'): Promise<string>
   async generateSpeech(text: string, lang: 'en' | 'hi' | 'ml'): Promise<Buffer>
   function trackSarvamUsage(action: 'translate' | 'tts', credits: number)
   ```
   
   Usage strategy:
   - Translate vulnerability summaries on first ingest (one-time per CVE)
   - Generate TTS audio briefs for critical alerts (on-demand)
   - Track usage in AuditLog for compliance

2. REDIS CACHING (server/lib/cache-helpers.ts)
   - Cache search results (key: "search:postgres:page:1", TTL: 1h)
   - Cache trending vulnerabilities (key: "trending:7d", TTL: 6h)
   - Cache user's risk snapshot (key: "risk:${userId}", TTL: 1h)
   - Pre-warm cache on ingest completion
   
   Implementation:
   ```typescript
   async getCachedOrFetch(key, fetchFn, ttlSeconds)
   async invalidateCache(pattern)
   ```

3. DATABASE QUERY OPTIMIZATION
   - Profile slow queries (use EXPLAIN ANALYZE)
   - Add missing indexes on: cvssScore, publishedDate, isKnownExploited
   - Use pagination (don't fetch all 300k CVEs)
   - Use connection pooling (Vercel Postgres handles this)
   - N+1 prevention: Always include() relations in Prisma queries

4. PERFORMANCE MONITORING
   - Vercel Analytics: Track Core Web Vitals
   - Sentry: Error tracking + performance monitoring
   - Custom logging: [LABEL] timestamps for critical paths
   
   Targets:
   - Dashboard load: <1s
   - API response (p95): <500ms
   - Search query: <500ms
   - Ingest worker: <30 min for 10k new CVEs

5. DEPLOYMENT & DEVOPS
   - Vercel configuration (vercel.json)
   - Environment variables template (.env.example)
   - GitHub Actions CI/CD workflows
   - Database migration strategy (Prisma migrations)
   - Monitoring setup (Sentry DSN, analytics)

SPECIFIC TASKS:

A. Caching Implementation
   - Implement cache layer in Vercel KV (Redis-compatible)
   - Add cache invalidation logic on:
     * New CVE ingestion
     * User watchlist update
     * Alert generation
   - Test cache hit rate (aim for >80% on search queries)

B. Query Optimization
   - Profile 10 slowest queries (EXPLAIN ANALYZE output)
   - Add indexes for each slow query
   - Rewrite N+1 queries using Prisma include()
   - Measure latency before/after

C. Sarvam AI Integration
   - Implement translation worker (async, batched)
   - Implement TTS generation endpoint
   - Add credit tracking dashboard (for internal use)
   - Handle API errors gracefully (retry with exponential backoff)

D. Security Hardening
   - Add rate limiting middleware (100 req/min per IP)
   - Add request validation (Zod schemas)
   - Add CORS headers
   - Add CSP (Content Security Policy)
   - SQL injection prevention (Prisma ORM prevents, but validate input)
   - XSS prevention (Vue 3 auto-escapes, verify in templates)

E. Deployment
   - Create vercel.json with cron jobs
   - Create GitHub Actions workflows (test + deploy)
   - Document deployment process (docs/DEPLOYMENT.md)
   - Test deployment locally with docker-compose
   - Test on staging before production push

DELIVERABLES:
- server/lib/sarvam-client.ts (complete, with error handling)
- server/lib/cache-helpers.ts (Redis wrapper)
- server/middleware/rateLimit.ts
- server/middleware/cors.ts
- vercel.json (cron configuration)
- .env.example (all required vars)
- .github/workflows/test.yml, deploy.yml
- docs/DEPLOYMENT.md
- Performance audit report (queries optimized, latency improvement %)

CONSTRAINTS:
- All integrations must handle failures gracefully
- No breaking changes to existing API
- All new code must be typed (TypeScript strict mode)
- Every cache invalidation must be tested
- Sarvam usage must stay within 1000 credits/month

REFERENCES:
- See PVIP_MASTER_PROMPT.md SECTION 12 (Sarvam integration)
- See PVIP_MASTER_PROMPT.md SECTION 9 (deployment)
- See PVIP_MASTER_PROMPT.md SECTION 14 (testing)
- See PVIP_QUICK_REFERENCE.md SECTION 6 (Sarvam quickstart)
```

---

## PROMPT 5: For ANY AGENT (General Coding Guidelines)

```
PVIP PROJECT GUIDELINES (Apply to all code generation)

1. TYPESCRIPT FIRST
   - All code must be TypeScript (.ts, not .js)
   - Use strict mode: tsconfig.json with "strict": true
   - Type all function params and returns
   - Use interfaces for data structures (not type)

2. ERROR HANDLING
   - Use try-catch for async operations
   - Log errors with [LABEL] prefix: console.error('[API] Error:', error)
   - Throw createError for HTTP endpoints (provides status codes)
   - Never silent failures; always log or throw

3. NAMING CONVENTIONS
   - Files: kebab-case (use-auth.ts, risk-engine.ts)
   - Functions/variables: camelCase
   - Constants: UPPER_CASE
   - React/Vue components: PascalCase
   - Database tables: PascalCase (User, Vulnerability, Alert)
   - API endpoints: kebab-case (/api/watchlists, /api/alerts)

4. COMMENTS & DOCUMENTATION
   - Comment complex logic (risk scoring, matching algorithms)
   - Skip obvious comments ("get user from DB")
   - Use JSDoc for exported functions
   - Add examples for critical functions

5. TESTING
   - Include unit tests for utility functions (risk-engine, cpe-utils)
   - Test edge cases: null, empty strings, boundary values
   - E2E tests for user flows (login → create watchlist → generate alerts)
   - Aim for >80% code coverage on core logic

6. PERFORMANCE
   - Pagination: Always limit results (max 100 items)
   - Caching: Cache expensive operations (search, trending)
   - Indexes: Create on frequently-filtered columns
   - Batch operations: Never loop-and-query (use bulk operations)
   - Monitor: Use console.time() for critical paths

7. SECURITY
   - Validate all user input (use Zod)
   - Never trust query params (validate type, length)
   - Hash sensitive data (API keys, JWTs)
   - Use HTTPS only (Vercel enforces)
   - Set security headers (CSP, X-Frame-Options)

8. CODE STYLE
   - Max line length: 100 characters
   - Use 2-space indentation
   - Trailing commas in objects/arrays
   - Semicolons required
   - Single quotes for strings

9. DEPENDENCIES
   - Prefer built-in Nuxt/Prisma features
   - Minimize external dependencies (each is a risk)
   - Pin versions in package.json
   - Document why each dependency is needed

10. GIT COMMITS
    - Commit message format: "[phase] description" (e.g., "[WEEK3] Add risk scoring")
    - Keep commits atomic (one feature per commit)
    - Push to GitHub regularly (daily checkpoints)

EXAMPLE CODE PATTERNS:

API Endpoint (H3):
```typescript
export default defineEventHandler(async (event) => {
  // Validate auth
  const token = getHeader(event, 'authorization')?.replace('Bearer ', '');
  if (!token || !verifyJWT(token)) {
    throw createError({ statusCode: 401, message: 'Unauthorized' });
  }
  
  try {
    // Fetch data
    const data = await prisma.vulnerability.findMany({
      where: { cvssScore: { gte: 7.0 } },
      take: 20,
    });
    
    return data;
  } catch (error) {
    console.error('[API] /vulnerabilities error:', error);
    throw createError({ statusCode: 500, message: 'Internal server error' });
  }
});
```

Composable (Vue):
```typescript
import { ref, computed } from 'vue';
import { useQuery } from '@tanstack/vue-query';

export const useVulnerabilities = (filters: any) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['vulnerabilities', filters],
    queryFn: async () => {
      const params = new URLSearchParams(filters);
      const res = await fetch(`/api/vulnerabilities?${params}`, {
        headers: { 'Authorization': `Bearer ${useAuth().token.value}` },
      });
      return res.json();
    },
  });
  
  return { data: computed(() => data.value?.data), isLoading, error };
};
```

Worker (Cron):
```typescript
export async function runIngestFeed() {
  console.log('[INGEST] Starting...');
  try {
    const count = await ingestNVDFeed();
    console.log(`[INGEST] Added ${count} CVEs`);
  } catch (error) {
    console.error('[INGEST] Failed:', error);
  }
}

export default async (req: any, res: any) => {
  await runIngestFeed();
  res.status(200).json({ message: 'OK' });
};
```

FINAL CHECKLIST (Before submitting code):
- [ ] TypeScript compiles without errors
- [ ] All imports are correct
- [ ] Error handling is complete
- [ ] Comments explain complex logic
- [ ] Code follows naming conventions
- [ ] No console.log left in production code
- [ ] Tests are included (if applicable)
- [ ] Performance optimizations applied

QUESTIONS? Refer to:
- PVIP_MASTER_PROMPT.md (architecture, spec)
- PVIP_QUICK_REFERENCE.md (patterns, quick lookups)
- PVIP_AGENT_PROMPTS.md (this file, agent-specific guidance)
```

---

## USAGE INSTRUCTIONS

### How to Use These Prompts

1. **Kiro IDE** (Backend scaffolding):
   - Copy PROMPT 1 + PROMPT 5
   - At start of each week, feed it the relevant section
   - Example: "We're starting Week 3. Generate the ingest worker using PROMPT 2."

2. **Google Antigravity** (Frontend UI):
   - Copy PROMPT 3 + PROMPT 5
   - Feed it with high-level page descriptions
   - Example: "Generate the dashboard page (DashboardSummary, RiskTrend chart, RecentAlerts table)"

3. **Codex** (Optimization & advanced):
   - Copy PROMPT 4 + PROMPT 5
   - Use for performance tuning, deployment config, complex algorithms
   - Example: "Implement Sarvam AI translation integration with budget tracking"

### Workflow Example (Week 3)

```
Morning:
1. Give Kiro IDE: PROMPT 2 (Ingest worker)
   "Generate the NVD feed parser + ingest worker. Here's the spec..."

2. While Kiro works, give Codex: Risk engine optimization
   "Implement the risk scoring algorithm with all boost factors tested"

Afternoon:
3. Review generated code
4. Run tests locally: pnpm test
5. Fix any issues, commit to GitHub

Evening:
6. Deploy to Vercel: git push (auto-triggers CI/CD)
7. Monitor feed ingestion in logs
```

### Prompt Template (Customize as Needed)

If you need specific guidance beyond these 5 prompts, use this template:

```
[AGENT NAME], you're working on [FEATURE] for PVIP.

WHAT TO BUILD:
- [File path & name]
- [What it should do]
- [Key requirements]

CONTEXT:
- See PVIP_MASTER_PROMPT.md SECTION [X] for architecture
- See PVIP_QUICK_REFERENCE.md SECTION [Y] for patterns
- See PVIP_AGENT_PROMPTS.md PROMPT [Z] for related guidance

ACCEPTANCE CRITERIA:
- [ ] All tests pass
- [ ] No TypeScript errors
- [ ] Performance targets met: [X]
- [ ] Integration verified with [other component]

CONSTRAINTS:
- Must work with existing code
- Cannot break API compatibility
- Must handle errors gracefully

Go!
```

---

**END OF AGENT-SPECIFIC PROMPTS**

Print this file. Share relevant prompts with each agent. Update as needed.

