# Project name: Venn
## Complete AI-Assisted Implementation Package

**Status**: Ready for vibe coding  
**Timeline**: 16 weeks to production MVP  
**Tech Stack**: Nuxt 4 + TypeScript + PostgreSQL + Vercel + HuggingFace Spaces  
**AI Agents**: Google Antigravity, Kiro IDE, Codex  

---

## 📦 What You Have

Three comprehensive documents have been created to guide your entire development process:

### 1. **VENN_MASTER_PROMPT.md** (Source of Truth)
- **Length**: ~15,000 words
- **Purpose**: Complete technical specification for your project
- **Contains**:
  - Project vision & market positioning
  - Full technology stack details
  - Data models & database schema (Prisma)
  - Threat intelligence ingestion strategy
  - Risk scoring algorithm (with formulas & edge cases)
  - Complete REST API specification
  - Frontend component tree & pages
  - 16-week implementation roadmap (phased)
  - Deployment architecture (Vercel + HF Spaces)
  - User flows & monetization strategy
  - Sarvam AI integration specifics
  - Monitoring & testing strategy

**When to use**: Feed sections to your AI agents as they start each phase. Reference for architectural decisions.

### 2. **PVIP_QUICK_REFERENCE.md** (Developer Cheat Sheet)
- **Length**: ~3,000 words
- **Purpose**: One-page quick lookups for common tasks
- **Contains**:
  - Database schema at a glance
  - API route structure (paths, methods)
  - Risk scoring formula (compact)
  - NVD feed ingestion walkthrough
  - Watchlist product matching logic
  - Sarvam AI integration quickstart
  - Frontend component tree
  - Deployment checklist
  - Common implementation patterns
  - Testing quick start
  - Key files to create (priority order)
  - Debugging tips

**When to use**: Pin this open while coding. Reference when unsure about a detail.

### 3. **PVIP_AGENT_PROMPTS.md** (AI Agent Instructions)
- **Length**: ~4,000 words
- **Purpose**: Tailored prompts for each AI coding agent
- **Contains**:
  - PROMPT 1: Kiro IDE (Database & Backend scaffolding)
  - PROMPT 2: Kiro IDE (Feed Ingestion & Risk Engine)
  - PROMPT 3: Google Antigravity (Frontend UI & Components)
  - PROMPT 4: Codex (Advanced Features & Optimization)
  - PROMPT 5: General coding guidelines (all agents)
  - Usage instructions
  - Workflow examples
  - Custom prompt template

**When to use**: Feed the relevant prompt to your AI agent at the start of each phase.

---

## 🚀 How to Get Started (Day 1)

### Step 1: Set Up GitHub Repository
```bash
git init pvip
cd pvip
git remote add origin https://github.com/YOUR_USERNAME/pvip.git
git branch -M main
```

### Step 2: Initialize Nuxt Project
```bash
npx nuxi@latest init pvip
cd pvip
pnpm install
```

### Step 3: Configure Environment
```bash
# Create .env.example (reference: PVIP_MASTER_PROMPT.md SECTION 13)
# Create .env.local (for local dev)

# Key variables to set:
DATABASE_URL=postgresql://... (Vercel Postgres or Neon)
REDIS_URL=redis://... (Vercel KV or Upstash)
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
SARVAM_API_KEY=...
JWT_SECRET=random_string_here
```

### Step 4: Install Dependencies
```bash
# Core
pnpm add -D prisma @prisma/client
pnpm add @nuxtauth/next nuxt-auth-utils
pnpm add h3 

# UI
pnpm add @nuxtjs/tailwindcss shadcn-nuxt

# Data fetching
pnpm add @tanstack/vue-query axios

# Charts
pnpm add recharts

# Validation
pnpm add zod

# Testing
pnpm add -D vitest @vue/test-utils @testing-library/vue playwright
```

### Step 5: Generate First Document to Agents
**Message to Kiro IDE**:
```
We're building PVIP (Personal Vulnerability Intelligence Platform). 
Here's our complete spec: [paste PVIP_MASTER_PROMPT.md]

For Week 1, generate:
1. Prisma schema (server/db/schema.prisma)
2. Seed script (server/db/seed.ts) to load 300k CVEs from NVD dump

Reference PVIP_MASTER_PROMPT.md SECTION 3 for the database schema.
```

---

## 📅 Weekly Breakdown

### **Weeks 1-2: Foundation**
**Deliverable**: Nuxt skeleton with PostgreSQL + schema finalized

**Agents to use**: 
- Kiro IDE: Database setup, schema generation, seed script

**Tasks**:
- [ ] GitHub repo initialized
- [ ] Nuxt 4 project scaffolded
- [ ] PostgreSQL set up (Vercel Postgres or local)
- [ ] Prisma schema complete (all tables from MASTER_PROMPT SECTION 3)
- [ ] Schema deployed: `prisma migrate deploy`
- [ ] NVD dump seeded (300k CVEs)

**Manual checklist**:
```bash
prisma migrate dev --name initial
prisma db seed
# Verify: SELECT COUNT(*) FROM "Vulnerability";  # Should be ~300k
```

---

### **Weeks 3-4: Threat Intelligence & Risk Scoring**
**Deliverable**: Fully seeded DB with working risk scorer + ingest worker

**Agents to use**: 
- Kiro IDE: Feed parsers, ingest worker, risk engine
- Codex: Algorithm optimization, test cases

**Tasks**:
- [ ] NVD feed parser (server/lib/nvd-parser.ts)
- [ ] CISA KEV parser (server/lib/cisa-kev-parser.ts)
- [ ] CPE utilities (server/lib/cpe-utils.ts) with fuzzy matching
- [ ] Risk scoring engine (server/lib/risk-engine.ts) with all boost factors
- [ ] Ingest worker (server/workers/ingest-feed.ts) — hourly cron
- [ ] Risk recalculation worker (server/workers/risk-scorer.ts) — daily cron
- [ ] Unit tests for risk engine (>90% coverage)

**Testing**:
```bash
# Test risk scoring with sample data
pnpm test tests/unit/risk-engine.test.ts

# Test ingest worker locally (one-time)
node server/workers/ingest-feed.ts

# Verify: SELECT COUNT(*) FROM "FeedMetadata";  # Should have ingest log
```

---

### **Weeks 5-8: Core API**
**Deliverable**: All API endpoints working, tested end-to-end

**Agents to use**: 
- Kiro IDE: API route generation
- Codex: Error handling, rate limiting

**Tasks**:
- [ ] Auth API routes (login, callback, logout)
- [ ] Vulnerabilities search API
- [ ] Watchlist CRUD API
- [ ] Alert generation & retrieval API
- [ ] Dashboard summary endpoint
- [ ] Rate limiting middleware
- [ ] CORS + security headers

**Testing**:
```bash
# Test auth flow
curl -X GET http://localhost:3000/api/auth/login

# Test search API
curl -X GET 'http://localhost:3000/api/vulnerabilities?search=postgres&severity=high' \
  -H "Authorization: Bearer YOUR_JWT"

# Test watchlist creation
curl -X POST http://localhost:3000/api/watchlists \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT" \
  -d '{
    "name": "Test Stack",
    "products": [{"vendor":"postgresql","product":"postgresql","versions":["14.*"]}]
  }'
```

---

### **Weeks 9-12: Frontend**
**Deliverable**: Dashboard + search + watchlist UI fully functional

**Agents to use**: 
- Google Antigravity: Page generation, components, forms
- Kiro IDE: API integration

**Tasks**:
- [ ] Dashboard page (cards, charts, trends)
- [ ] Vulnerabilities search page + detail page
- [ ] Watchlist management (CRUD)
- [ ] Alerts page + acknowledge modal
- [ ] Settings pages (profile, API keys, notifications)
- [ ] Reusable components (VulnTable, SeverityBadge, etc.)
- [ ] Composables for data fetching (TanStack Query)

**Testing**:
```bash
# Run frontend in dev
pnpm dev

# Navigate to http://localhost:3000
# Test GitHub OAuth login
# Create a watchlist
# Verify alerts appear on dashboard
```

---

### **Weeks 13-16: Polish & Launch**
**Deliverable**: Production-ready, first paying customers

**Agents to use**: 
- Codex: Sarvam integration, performance optimization, deployment
- Antigravity: UX polish, loading states

**Tasks**:
- [ ] Sarvam AI translation (Hindi, Malayalam)
- [ ] Sarvam AI speech generation (TTS)
- [ ] Redis caching for search results
- [ ] Database query optimization (indexes, EXPLAIN ANALYZE)
- [ ] Performance monitoring setup (Vercel Analytics, Sentry)
- [ ] Stripe payment integration
- [ ] Deployment to Vercel (GitHub Actions CI/CD)
- [ ] Landing page + documentation
- [ ] Beta testing with 5-10 users

**Pre-Launch Checklist**:
```bash
# Build & test
pnpm build

# Run tests
pnpm test

# Security audit
npm audit

# Performance check
pnpm nuxi analyze

# Deploy to staging (Vercel preview)
git push # Auto-deploys via GitHub Actions

# Verify feeds ingesting
curl https://YOUR_DOMAIN/api/health  # Check lastIngest timestamp

# Create stripe test products & prices

# Go live!
# vercel deploy --prod
```

---

## 🎯 Key Milestones

| Week | Milestone | Status |
|------|-----------|--------|
| 2 | DB schema finalized, 300k CVEs seeded | 🎯 Start here |
| 4 | Risk scorer working, ingest pipeline live | 🚀 Core logic |
| 8 | All API endpoints returning data | ✅ API done |
| 12 | Dashboard + search UI complete | 🎨 Frontend done |
| 14 | Sarvam integration + caching | 🔧 Features |
| 16 | Deployed to Vercel, first paying users | 🎉 Live |

---

## 💡 Vibe Coding Workflow

### Daily Routine
```
Morning (09:00):
1. Open PVIP_QUICK_REFERENCE.md (keep pinned)
2. Pick one agent task from current week
3. Copy relevant PROMPT from PVIP_AGENT_PROMPTS.md
4. Feed to agent with context
5. Review generated code in 30 mins

Midday (12:00):
6. Run tests locally
7. Fix issues iteratively with agent
8. Commit to GitHub

Afternoon (15:00):
9. Deploy preview to Vercel (auto via git push)
10. Manual testing in browser
11. Adjust/refine with agent

Evening (18:00):
12. Wrap up, commit final code
13. Update project status in README
14. Plan next day
```

### AI Agent Best Practices
1. **Feed context, not assumptions**: Always include relevant SECTION numbers from MASTER_PROMPT
2. **Verify before committing**: Run tests, check for TypeScript errors
3. **Iterate quickly**: If code doesn't work, ask agent to fix specific issue
4. **Use Quick Reference**: Point agent to QUICK_REFERENCE.md for patterns
5. **Batch similar tasks**: Give one agent 3-4 related files at once

### Example Agent Conversation

**You**:
```
Kiro, we're on Week 3. Generate the NVD feed parser.

Requirements:
- Parse CPE from NVD JSON
- Extract vendor, product, version
- Handle wildcards (1.24.*)
- Return deduplicated list

Reference: PVIP_MASTER_PROMPT.md SECTION 4 + QUICK_REFERENCE.md SECTION 4

Output: server/lib/nvd-parser.ts with unit tests
```

**Kiro generates** (`server/lib/nvd-parser.ts`):
```typescript
export function parseNVDFeed(data: any): Vulnerability[] {
  // ... implementation
}

export function extractAffectedProducts(configs: any[]): Product[] {
  // ... implementation
}
```

**You test**:
```bash
pnpm test tests/unit/nvd-parser.test.ts
# All tests pass ✅
git add server/lib/nvd-parser.ts
git commit -m "[WEEK3] Add NVD feed parser"
git push
```

---

## 📊 Project Success Metrics

By week 16, you should have:

| Metric | Target | Evidence |
|--------|--------|----------|
| **MVP Feature Completion** | 100% of SECTION 8 roadmap | Dashboard, watchlists, alerts all live |
| **API Response Time (p95)** | <500ms | Vercel Analytics dashboard |
| **Database Size** | 300k+ CVEs | `SELECT COUNT(*) FROM "Vulnerability"` |
| **Test Coverage** | >80% on core logic | `pnpm test --coverage` |
| **Uptime** | 99.5% | Vercel status page |
| **User Onboarding** | <2 min from signup to first alert | Measure locally |
| **Security Audit** | 0 critical vulns | `npm audit` clean |
| **Documentation** | Complete API docs + deployment guide | docs/ folder |
| **First Paid Users** | 5-10 beta customers | Stripe dashboard |

---

## 🛠️ Tech Stack Quick Reference

| Layer | Technology | Why |
|-------|-----------|-----|
| **Frontend** | Nuxt 4 + Vue 3 | SSR + Composition API, type-safe |
| **Backend** | H3 (Nuxt server routes) | Minimal, built-in, serverless-ready |
| **Database** | PostgreSQL + Prisma | Authoritative, type-safe ORM, auto migrations |
| **Cache** | Redis (Vercel KV) | Sub-ms caching, serverless-compatible |
| **Auth** | GitHub OAuth + JWT | Dev-friendly, no password management |
| **Hosting** | Vercel (frontend + backend) | Zero-config deployment, edge functions, cron |
| **Fallback** | HuggingFace Spaces | If Vercel cron too restrictive |
| **AI** | Sarvam (translation + TTS) | Your 1k credits, cheap, multi-language |
| **Payments** | Stripe | Industry standard, subscriptions |
| **Monitoring** | Vercel Analytics + Sentry | Built-in + error tracking |
| **CI/CD** | GitHub Actions | Free, integrated |

---

## 📚 Document Index

```
PVIP_MASTER_PROMPT.md
├── SECTION 1: Vision & Positioning
├── SECTION 2: Technical Architecture
├── SECTION 3: Data Models & Database Schema
├── SECTION 4: Threat Intelligence Ingestion
├── SECTION 5: Risk Scoring Engine
├── SECTION 6: API Endpoints (REST v1)
├── SECTION 7: Frontend Components & Pages
├── SECTION 8: Implementation Roadmap (16 weeks)
├── SECTION 9: Deployment Architecture
├── SECTION 10: Usage Examples & Flows
├── SECTION 11: Monetization Strategy
├── SECTION 12: Sarvam AI Integration
├── SECTION 13: Environment Variables
├── SECTION 14: Testing Strategy
├── SECTION 15: CI/CD Pipeline
├── SECTION 16: Key Metrics & Monitoring
└── SECTION 17: Go-to-Market Strategy

PVIP_QUICK_REFERENCE.md
├── SECTION 1: Database Schema at a Glance
├── SECTION 2: API Route Structure
├── SECTION 3: Risk Scoring Formula
├── SECTION 4: NVD Feed Ingestion Walkthrough
├── SECTION 5: Watchlist Product Matching
├── SECTION 6: Sarvam AI Integration Checklist
├── SECTION 7: Frontend Component Tree
├── SECTION 8: Deployment Checklist (Vercel + HF)
├── SECTION 9: Common Implementation Patterns
├── SECTION 10: Testing Quick Start
├── SECTION 11: Key Files to Create (Priority)
├── SECTION 12: Debugging Tips
├── SECTION 13: Sarvam AI Quickstart
├── SECTION 14: Stripe Payment Integration
└── SECTION 15: Monitoring & Observability

PVIP_AGENT_PROMPTS.md
├── PROMPT 1: Kiro IDE (Database & Backend)
├── PROMPT 2: Kiro IDE (Feed Ingestion & Risk)
├── PROMPT 3: Google Antigravity (Frontend)
├── PROMPT 4: Codex (Advanced & Optimization)
├── PROMPT 5: General Coding Guidelines (All)
└── Usage Instructions + Workflow Examples
```

---

## 🎬 Next Actions

### **RIGHT NOW**:
1. ✅ Read this START_HERE.md document (you are here!)
2. ✅ Skim PVIP_MASTER_PROMPT.md SECTIONS 1-3 (vision + architecture)
3. ✅ Bookmark PVIP_QUICK_REFERENCE.md (you'll use it daily)

### **TODAY (Day 1)**:
4. Set up GitHub repo
5. Initialize Nuxt project
6. Copy PROMPT 1 from PVIP_AGENT_PROMPTS.md
7. Give Kiro IDE: "Generate the Prisma schema from PVIP_MASTER_PROMPT.md SECTION 3"

### **This Week (Week 1)**:
8. Database schema finalized + deployed
9. First 100k CVEs seeded
10. Verify database structure with SQL queries

### **Next Week (Week 2-3)**:
11. Feed parser + ingest worker
12. Risk scoring engine
13. Unit tests passing

---

## ❓ FAQ

**Q: Should I use HuggingFace Spaces or Vercel for backend?**  
A: Use Vercel first. It's simpler. Only move to HF Spaces if Vercel's cron job time limit becomes restrictive (15 min max).

**Q: How do I handle the 300k CVE initial load?**  
A: Download NVD historical dump (JSON), run seed script once. Subsequent ingests only fetch new/updated CVEs (hourly, incremental).

**Q: Can I modify the architecture?**  
A: Yes! These are suggestions based on industry best practices. If you have a better idea, go for it. Just update the docs.

**Q: What if an AI agent generates bad code?**  
A: Review, point out the issue, ask it to fix. Example: "The risk engine isn't boosting KEV vulns. Fix the KEVBoost multiplier."

**Q: How much will deployment cost?**  
A: ~$20-50/month total (Vercel: $20 hobby plan, PostgreSQL: $15-30/mo, Redis: $5/mo, domain: $12/yr). Stripe is free until you charge customers.

**Q: When should I launch to public?**  
A: After Week 16 MVP checklist passes. Get 5-10 beta users first, gather feedback, iterate.

---

## 🤝 Support & References

- **Nuxt docs**: https://nuxt.com
- **Prisma docs**: https://www.prisma.io/docs
- **PostgreSQL docs**: https://www.postgresql.org/docs
- **NVD API docs**: https://nvd.nist.gov/developers/vulnerabilities
- **CVSS standard**: https://www.first.org/cvss/v3.1/specification-document
- **Sarvam API docs**: https://sarvam.ai/docs

---

## 🎉 Ready?

You have everything you need to build a production-grade vulnerability intelligence platform in 16 weeks.

**Your competitive advantages**:
- ✅ Complete technical specification (no guessing)
- ✅ AI-assisted development (faster iteration)
- ✅ Cybersecurity expertise (from your background)
- ✅ Market validation (real user pain point)
- ✅ Monetization ready (Stripe integrated from day 1)

**Success looks like**: By Week 16, you have a live SaaS platform with:
- 5+ paying Pro tier customers
- 50+ free tier users
- 300k CVE corpus with hourly updates
- Risk scoring that actually helps teams prioritize
- Multilingual support (English + Hindi)

---

**Let's build this. 🚀**

Start with Week 1. Feed PROMPT 1 to Kiro IDE. Push to GitHub. Let's go.

