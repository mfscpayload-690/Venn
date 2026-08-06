# VENN Quick Reference Guides
## For AI-Assisted Development (Google Antigravity, Kiro IDE, Codex)

---

## 1. DATABASE SCHEMA QUICK REFERENCE

### Core Tables
```
Vulnerability (300k rows at MVP)
├─ cveId (UNIQUE): "CVE-2024-1234"
├─ cvssScore: 0-10
├─ isKnownExploited: boolean (from CISA)
├─ exploitMaturity: "POC_AVAILABLE" | "ACTIVE_EXPLOITATION" | ...
└─ affectedProducts: JSON [{vendor, product, versions}]

Watchlist
├─ userId (FK)
├─ name: "Production Stack"
├─ products: JSON [{vendor, product, versions, type}]
├─ minCvssScore: 7.0
└─ alertOnKevOnly, requirePoC: boolean

Alert (matches Watchlist × Vulnerability)
├─ userId (FK)
├─ vulnerabilityId (FK)
├─ watchlistId (FK)
├─ riskScore: calculated by risk engine
├─ severity: "critical" | "high" | "medium" | "low"
└─ acknowledged: boolean

RiskSnapshot (daily user-level risk posture)
├─ userId (FK)
├─ snapshotDate: DATE
├─ criticalCount, highCount, mediumCount, lowCount: INT
└─ trend7d: FLOAT (slope)

User
├─ githubId (UNIQUE)
├─ email
├─ tier: "free" | "pro" | "business"
└─ apiKeyHash (optional)

FeedMetadata (track ingestion health)
├─ feedSource: "nvd" | "cisa_kev" | "exploit_db"
├─ lastSyncTime: TIMESTAMP
└─ lastSyncStatus: "success" | "failed"
```

### Query Patterns
```sql
-- Get user's unacknowledged alerts
SELECT * FROM alerts WHERE user_id = ? AND acknowledged = false
ORDER BY risk_score DESC;

-- Find if watchlist product matches vulnerability
SELECT * FROM vulnerabilities 
WHERE affected_products @> '{"vendor": "postgresql"}'::jsonb;

-- Calculate user's risk snapshot
SELECT severity, COUNT(*) FROM alerts 
WHERE user_id = ? AND acknowledged = false 
GROUP BY severity;
```

---

## 2. API ROUTE STRUCTURE

### File Paths & HTTP Methods
```
/api/vulnerabilities
  GET    → Search, filter, paginate
  
/api/vulnerabilities/:id
  GET    → Detail with summaries
  
/api/watchlists
  GET    → List user's watchlists
  POST   → Create watchlist
  
/api/watchlists/:id
  PUT    → Update watchlist
  DELETE → Delete watchlist
  
/api/alerts
  GET    → User's alerts (filter, paginate)
  
/api/alerts/:id/ack
  POST   → Acknowledge alert
  
/api/dashboard
  GET    → Summary stats + trends
  
/api/reports
  POST   → Generate report (async)
  
/api/reports/:id
  GET    → Retrieve report
  
/api/health
  GET    → Liveness probe
  
/api/auth/login
  GET    → Redirect to GitHub OAuth
  
/api/auth/callback
  GET    → Handle OAuth callback, return JWT
  
/api/auth/logout
  POST   → Invalidate session
```

### Cron Jobs (Vercel)
```
0 * * * *      → /api/cron/ingest-feeds (hourly)
0 2 * * *      → /api/cron/recalculate-risks (daily @ 2 AM)
*/15 * * * *   → /api/cron/dispatch-alerts (every 15 min)
```

---

## 3. RISK SCORING FORMULA (COMPACT)

```
Final Score = BaseScore × KEVBoost × PoCBoost × RecencyBoost × RelevanceMultiplier × PatchReduction

Where:
  BaseScore = CVSS (0-10)
  KEVBoost = 1.3 if in CISA catalog, else 1.0
  PoCBoost = 1.5 (active) | 1.3 (functional) | 1.15 (poc) | 1.1 (proof) | 1.0 (none)
  RecencyBoost = 1.2 (<7d) | 1.1 (7-30d) | 1.0 (30-180d) | 0.9 (>180d)
  RelevanceMultiplier = 1.0 (exact match) | 0.5 (unknown) | 0.3 (product match, version mismatch)
  PatchReduction = 0.85 if vendor patch available, else 1.0
  
Severity Tiers:
  9.0-10.0  → critical
  7.0-8.9   → high
  4.0-6.9   → medium
  0.0-3.9   → low
```

**Key Insight**: Raw CVSS 7.0 + KEV + PoC available = 7.0 × 1.3 × 1.15 ≈ 10.4 (capped at 10.0 = critical)

---

## 4. NVD FEED INGESTION WALKTHROUGH

### Step 1: Fetch Feed
```typescript
const url = `https://services.nvd.nist.gov/rest/json/cves/2.0?pubStartDate=${lastSync}`;
const data = await fetch(url).json();
```

### Step 2: Parse CVE Item
```typescript
const cveId = item.cve.id;                    // "CVE-2024-1234"
const cvssScore = item.metrics?.cvssMetricV31?.[0]?.cvssData?.baseScore;
const cvssVector = item.metrics?.cvssMetricV31?.[0]?.cvssData?.vectorString;
const description = item.cve.descriptions[0]?.value;
const publishedDate = new Date(item.cve.published);

// Parse CPE (affected products)
const affectedProducts = [];
for (const config of item.cve.configurations || []) {
  for (const node of config.nodes || []) {
    if (node.negate) continue;
    for (const cpeMatch of node.cpeMatch || []) {
      const cpe = cpeMatch.criteria;  // "cpe:2.3:a:vendor:product:version:*:*:*:*:*:*:*"
      const parts = cpe.split(':');
      affectedProducts.push({
        vendor: parts[3],
        product: parts[4],
        version: parts[5],
        type: parts[2],  // a=app, o=os, h=hardware
      });
    }
  }
}
```

### Step 3: Merge with CISA KEV
```typescript
const cisaKev = await fetch('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json').json();
const isExploited = cisaKev.vulnerabilities.some(v => v.cveID === cveId);
```

### Step 4: Upsert to DB
```typescript
await prisma.vulnerability.upsert({
  where: { cveId },
  create: { cveId, cvssScore, description, ... },
  update: { cvssScore, ... }  // If exists, update severity/metadata
});
```

---

## 5. WATCHLIST PRODUCT MATCHING

### Version Matching Logic
```typescript
function matchVersion(vulnVersion: string, watchVersion: string): boolean {
  // "1.24.*" matches "1.24.0", "1.24.1", etc.
  if (watchVersion.endsWith('.*')) {
    return vulnVersion.startsWith(watchVersion.slice(0, -2));
  }
  // Exact match
  return vulnVersion === watchVersion;
}

// Vendor aliases
const aliases = {
  'postgresql': ['postgres', 'pg'],
  'microsoft': ['msft', 'ms'],
  'openssh': ['ssh', 'sshd'],
};
```

**Example**:
- Watchlist: Ubuntu 22.04 + PostgreSQL 14.*
- Vuln: "PostgreSQL 14.0-14.10" → **MATCH** (14 < 14.*)
- Vuln: "PostgreSQL 15.0" → **NO MATCH** (15 not in watchlist)
- Vuln: "Nginx 1.24.1" → **NO MATCH** (Nginx not in watchlist)

---

## 6. SARVAM AI INTEGRATION CHECKLIST

### API Keys & Environment
```bash
SARVAM_API_KEY=your_key_here
MONTHLY_LIMIT=1000  # platform credits
```

### Translation Workflow
```typescript
// Costs ~2 credits per 100 characters
const text = vulnerability.description;  // ~500 chars = 10 credits
const summaryHi = await translateText(text, 'hi');
const summaryMa = await translateText(text, 'ml');

// Track usage
trackSarvamUsage('translate', text.length / 100 * 2);
```

### Speech Generation (TTS)
```typescript
// Costs ~1 credit per second of audio
// Typical alert brief: 30 seconds = 30 credits
const audioBuffer = await generateSpeech(alertText, 'en');
```

### Budget Monitoring
- Translation: 500K chars = ~10,000 credits @ 20 credits per 1000 chars
- Speech: 7 hours = ~25,200 seconds = ~25,200 credits
- **Strategy**: Use sparingly in MVP (only on demand), batch in Phase 2

---

## 7. FRONTEND COMPONENT TREE

```
App.vue (Root)
├── default.vue (Auth Layout)
│   ├── Navigation (Logo, user menu, links)
│   └── pages/**/*.vue (Protected routes)
│       ├── pages/index.vue (Dashboard)
│       │   ├── DashboardSummary (Risk cards)
│       │   ├── RiskTrend (Chart)
│       │   ├── RecentAlerts (Table)
│       │   └── TopVulnerabilities
│       ├── pages/vulnerabilities/index.vue (Search)
│       │   ├── FilterSidebar
│       │   └── VulnTable (Reusable)
│       ├── pages/vulnerabilities/[id].vue (Detail)
│       │   ├── CVE Header
│       │   ├── Summaries (EN, HI, ML)
│       │   ├── AffectedProducts (Table)
│       │   ├── References
│       │   ├── RemediationGuidance
│       │   └── AddToWatchlist (Button)
│       ├── pages/watchlists/index.vue
│       │   └── WatchlistList
│       ├── pages/watchlists/create.vue
│       │   └── WatchlistForm
│       ├── pages/alerts/index.vue
│       │   ├── AlertFilter
│       │   └── AlertCard[]
│       ├── pages/reports/index.vue
│       │   └── ReportList
│       └── pages/settings/**/*.vue
│           ├── ProfileForm
│           ├── ApiKeyManager
│           └── NotificationPrefs
└── auth.vue (Unauthenticated Layout)
    └── pages/login.vue
```

### Composable Patterns
```typescript
// useVulnerabilities.ts - TanStack Query wrapper
const { data, isPending, error } = useVulnerabilities({ 
  search: 'postgres',
  severity: ['critical', 'high'],
  page: 1 
});

// useWatchlists.ts - CRUD with mutation
const { mutate: createWatchlist, isPending } = useCreateWatchlist();
createWatchlist({ name: 'Prod', products: [...] });

// useAlerts.ts - Real-time with polling
const { data: alerts } = useAlerts({ refetchInterval: 60000 });

// useAuth.ts - JWT + user state
const { user, token, login, logout } = useAuth();
```

---

## 8. DEPLOYMENT CHECKLIST (VERCEL + HF SPACES)

### Pre-Deployment
- [ ] All tests passing (`pnpm test`)
- [ ] No console errors (`pnpm build`)
- [ ] Environment variables in Vercel dashboard (Settings > Environment Variables)
- [ ] Database migrations run (`prisma migrate deploy`)
- [ ] Cron jobs configured in vercel.json

### Vercel Setup
```bash
# Install Vercel CLI
npm install -g vercel

# Login & link project
vercel link

# Deploy
vercel deploy --prod
```

### HF Spaces Fallback
```bash
# Create HF Spaces repo
# Add Dockerfile + docker-compose.yml
# Set environment secrets in HF Spaces UI

# Build & test locally
docker-compose up

# Push to HF Spaces repo (git-based)
git push huggingface main
```

### Post-Deployment
- [ ] Test `/api/health` endpoint
- [ ] Verify feed ingestion ran (check `FeedMetadata.lastSyncTime`)
- [ ] Create test user via GitHub OAuth
- [ ] Create test watchlist
- [ ] Verify alert generation
- [ ] Monitor Sentry for errors (first 24h)
- [ ] Check Vercel Analytics dashboard

---

## 9. COMMON IMPLEMENTATION PATTERNS

### Pagination
```typescript
// API endpoint
const page = parseInt(req.query.page || '1');
const limit = parseInt(req.query.limit || '20');
const skip = (page - 1) * limit;

const [data, total] = await Promise.all([
  prisma.vulnerability.findMany({ skip, take: limit }),
  prisma.vulnerability.count(),
]);

res.json({
  data,
  pagination: {
    total,
    page,
    limit,
    pages: Math.ceil(total / limit),
  },
});
```

### Protected Route Middleware
```typescript
// server/middleware/auth.ts
export default defineEventHandler((event) => {
  if (event.node.req.url.startsWith('/api/') && !event.node.req.url.includes('auth')) {
    const token = getHeader(event, 'authorization')?.replace('Bearer ', '');
    if (!token || !verifyJWT(token)) {
      throw createError({ statusCode: 401, message: 'Unauthorized' });
    }
  }
});
```

### Rate Limiting
```typescript
// server/middleware/rateLimit.ts
const cache = new Map(); // In production, use Redis

export default defineEventHandler((event) => {
  const ip = getClientIP(event);
  const key = `${ip}:${Date.now() / 60000}`;
  
  cache.set(key, (cache.get(key) || 0) + 1);
  
  if (cache.get(key) > 100) { // 100 req/min
    throw createError({ statusCode: 429, message: 'Too many requests' });
  }
});
```

### Error Handling
```typescript
// server/api/vulnerabilities/index.ts
try {
  const data = await prisma.vulnerability.findMany({ ... });
  return data;
} catch (error) {
  console.error('[API] Error:', error);
  throw createError({
    statusCode: 500,
    message: 'Failed to fetch vulnerabilities',
  });
}
```

---

## 10. TESTING QUICK START

### Unit Test Template
```typescript
// tests/unit/risk-engine.test.ts
import { describe, it, expect } from 'vitest';
import { calculateRiskScore } from '~/server/lib/risk-engine';

describe('Risk Scoring', () => {
  it('calculates baseline CVSS', () => {
    const result = calculateRiskScore({
      vulnerability: { cvssScore: 7.5, isKnownExploited: false, exploitMaturity: null },
      userWatchlist: { products: [] },
    });
    expect(result.score).toBeLessThanOrEqual(7.5);
  });
});
```

### Run Tests
```bash
pnpm test              # Run all
pnpm test --ui        # Browser UI
pnpm test --coverage  # Coverage report
```

### E2E Test Template (Playwright)
```typescript
// tests/e2e/auth.e2e.ts
import { test, expect } from '@playwright/test';

test('GitHub OAuth login flow', async ({ page }) => {
  await page.goto('http://localhost:3000');
  await page.click('text=Sign in with GitHub');
  // Playwright auto-handles OAuth in headless mode
  await expect(page).toHaveURL('/'); // Redirected to dashboard
});
```

---

## 11. KEY FILES TO CREATE (PRIORITY ORDER)

### Week 1-2
```
prisma/schema.prisma          ← DATABASE SCHEMA
server/db/seed.ts             ← Load NVD dump
```

### Week 3-4
```
server/lib/nvd-parser.ts      ← FEED PARSING
server/lib/risk-engine.ts     ← RISK SCORING
server/workers/ingest-feed.ts ← INGESTION WORKER
```

### Week 5-8
```
server/api/auth/             ← GITHUB OAUTH
server/api/vulnerabilities/  ← SEARCH API
server/api/watchlists/       ← WATCHLIST CRUD
server/api/alerts/           ← ALERT ENDPOINTS
```

### Week 9-12
```
app/pages/index.vue          ← DASHBOARD
app/pages/vulnerabilities/   ← SEARCH & DETAIL
app/pages/watchlists/        ← WATCHLIST UI
app/components/              ← REUSABLE COMPONENTS
```

### Week 13-16
```
server/lib/sarvam-client.ts  ← AI INTEGRATION
.github/workflows/           ← CI/CD
tests/                       ← TEST SUITES
```

---

## 12. DEBUGGING TIPS

### Issue: No alerts generated
```bash
# Check feed metadata
SELECT * FROM "FeedMetadata" WHERE "feedSource" = 'nvd';

# Verify vulnerabilities exist
SELECT COUNT(*) FROM "Vulnerability";

# Check risk scorer output
-- Add console.log in risk-scorer.ts, run manually
node server/workers/risk-scorer.ts

# Verify watchlist products match
SELECT * FROM "Vulnerability" 
WHERE "affectedProducts" @> '{"vendor":"postgresql"}'::jsonb LIMIT 5;
```

### Issue: Risk scores too low
```bash
# Debug risk calculation
console.log('Score factors:', riskCalc.factors);

# Check: Is product matching correctly?
const matches = productMatches(vuln.affectedProducts, watchlist.products);
console.log('Product match:', matches);

# Check: Is recency boost applied?
const daysOld = (Date.now() - vuln.publishedDate) / (1000*60*60*24);
console.log('Days old:', daysOld, 'Boost:', recencyBoost);
```

### Issue: Slow search queries
```sql
-- Check index usage
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM "Vulnerability" 
WHERE "cvssScore" >= 7.0 AND "isKnownExploited" = true
ORDER BY "publishedDate" DESC;

-- Create missing indexes
CREATE INDEX idx_vuln_cvss ON "Vulnerability"("cvssScore");
CREATE INDEX idx_vuln_kev ON "Vulnerability"("isKnownExploited");
```

---

## 13. SARVAM AI INTEGRATION QUICKSTART

### Get API Key
1. Sign up at https://sarvam.ai
2. Navigate to API keys dashboard
3. Create new key, copy to env

### Translation (Example)
```typescript
const response = await fetch('https://api.sarvam.ai/v1/translate', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${process.env.SARVAM_API_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    input: 'PostgreSQL 14.0-14.10 contains a critical RCE vulnerability.',
    source_language: 'en',
    target_language: 'Hindi', // or Malayalam, Tamil
  }),
});

const { output } = await response.json();
console.log(output); // Hindi translation
```

### Speech Generation (Example)
```typescript
const response = await fetch('https://api.sarvam.ai/v1/text-to-speech', {
  method: 'POST',
  headers: { 'Authorization': `Bearer ${process.env.SARVAM_API_KEY}` },
  body: JSON.stringify({
    input: 'Critical vulnerability CVE-2024-1234 in PostgreSQL requires immediate patching.',
    language: 'English',
  }),
  responseType: 'arraybuffer',
});

// response.data = MP3 audio buffer
fs.writeFileSync('alert.mp3', response.data);
```

---

## 14. STRIPE PAYMENT INTEGRATION (PHASE 2+)

### Pricing Model
```
Free: $0/month (5 watchlists, 100 alerts/mo)
Pro: $29/month (unlimited watchlists, API access)
Business: $99/month (team, SIEM integration, audit logs)
```

### Implementation
```typescript
// server/api/checkout.ts
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

export default defineEventHandler(async (event) => {
  const { priceId } = await readBody(event);
  const session = await stripe.checkout.sessions.create({
    payment_method_types: ['card'],
    line_items: [{ price: priceId, quantity: 1 }],
    mode: 'subscription',
    success_url: 'https://pvip.app/settings/billing?success=true',
    cancel_url: 'https://pvip.app/settings/billing?canceled=true',
  });
  return { sessionId: session.id };
});
```

---

## 15. MONITORING & OBSERVABILITY

### Vercel Analytics (Built-in)
- Dashboard load time
- API response times
- Error rate
- Edge function execution

### Sentry Setup (Error Tracking)
```typescript
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@sentry/nuxt/module'],
  sentry: {
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV,
  },
});

// Auto-captures errors from middleware, API routes, components
```

### Custom Metrics (Minimal)
```typescript
// Track CVE ingestion
console.log(`[INGEST] ${new Date().toISOString()} - Added ${count} CVEs`);

// Track alert generation
console.log(`[ALERT] User ${userId}: ${alertCount} new alerts`);

// Track API usage
console.log(`[API] ${method} ${path} - ${statusCode} (${duration}ms)`);
```

---

**END OF QUICK REFERENCE**

Print or bookmark this document. Share relevant sections with your AI agents before they start coding.

