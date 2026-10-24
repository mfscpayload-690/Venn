# Agent Work Guide: Venn

> **Target Audience**: Future AI coding agents and human engineers contributing to the Venn codebase.  
> **Source Repository**: `mfscpayload-690/Venn`  
> **Standard**: Zero guesswork, reproducible execution, defensive modifications, strict context awareness.

---

## 1. How to Start Investigating a Task

When given a new task or issue in Venn, follow this sequence:

1. **Check Git Status First**:
   ```bash
   git status
   ```
   Verify that your working tree is clean and note the current branch.
2. **Review Context Files**:
   - Inspect `.ai/context/PROJECT_CONTEXT.md` for overall architecture and domain concepts.
   - Consult `.ai/context/FILE_MAP.md` to identify files relevant to the target feature or bug.
3. **Verify the Testing Baseline**:
   Run the test suite before writing any code:
   ```bash
   pnpm test
   ```
   Confirm all 8 tests in `tests/unit/` pass before touching source files.
4. **Locate Target Files**:
   - If the task relates to **UI/Pages**: Look under `app/pages/`, `app/components/`, or `app/layouts/`.
   - If the task relates to **API Routes**: Look under `server/api/`.
   - If the task relates to **Matching / Scoring Logic**: Inspect `server/lib/risk-engine.ts` and `server/lib/cpe-utils.ts`.
   - If the task relates to **Data Ingestion or Processing**: Inspect `server/workers/`.
   - If the task relates to **Data Models**: Inspect `prisma/schema.prisma`.

---

## 2. Which Files to Inspect First

| Task Category | Primary Files to Inspect | Secondary / Reference Files |
| :--- | :--- | :--- |
| **Vulnerability Scoring** | `server/lib/risk-engine.ts` | `tests/unit/risk-engine.test.ts`, `docs/VENN_QUICK_REFERENCE.md#L123-L144` |
| **CPE / Vendor Matching** | `server/lib/cpe-utils.ts` | `tests/unit/cpe-utils.test.ts`, `server/lib/nvd-parser.ts` |
| **Dashboard Metrics** | `app/pages/index.vue`, `server/api/dashboard.ts` | `app/components/DashboardSummary.vue`, `app/components/SeverityBadge.vue` |
| **Security Alerts & Ack** | `app/pages/alerts/index.vue`, `server/api/alerts/index.ts` | `server/api/alerts/[id]/ack.ts`, `prisma/schema.prisma` |
| **Watchlist Management** | `app/pages/watchlists/index.vue`, `app/pages/watchlists/create.vue` | `server/api/watchlists/index.ts`, `server/api/watchlists/[id].ts` |
| **Feed Ingestion Pipeline** | `server/workers/ingest-feed.ts` | `server/lib/nvd-parser.ts`, `server/lib/cisa-kev-parser.ts` |
| **Database Schema Change** | `prisma/schema.prisma` | `prisma/seed.ts`, `server/api/*` |

---

## 3. Commands to Run Before and After Changes

### Before Starting Changes
```bash
# 1. Verify working tree
git status

# 2. Run unit tests to establish a clean baseline
pnpm test
```

### During Development
```bash
# 1. Run unit tests in watch mode (if developing interactively)
pnpm test

# 2. Re-seed local SQLite database if testing sample records
pnpm db:seed

# 3. Trigger risk recalculation worker to refresh alerts and snapshots
pnpm workers:run
```

### After Completing Changes
```bash
# 1. Execute full test suite
pnpm test

# 2. Verify git diff to ensure no unintended files or secrets were modified
git status
git diff --stat
```

> [!WARNING]
> Do **NOT** run `npx nuxi typecheck` in non-interactive agent sessions. Nuxt typecheck will pause with an interactive prompt asking to select a type checker (`vue-tsc` vs `Golar`), which can hang headless tasks.

---

## 4. Expected Coding Conventions

### Vue 3 Components (`app/`)
- Use `<template>`, `<script setup>`, and pure Tailwind CSS.
- Component and page script tags should strictly use `<script setup>` (Composition API).
- Import Lucide icons with explicit alias:
  ```vue
  <script setup>
  import { ShieldAlert as ShieldAlertIcon } from 'lucide-vue-next';
  </script>
  ```
- Use Nuxt navigation components: `<NuxtLink to="...">` instead of raw `<a>` tags.
- Data fetching in pages: Use `await useFetch('/api/...')` with reactive refs or query parameters.

### Server Handlers (`server/api/`)
- Every route handler must use `defineEventHandler(async (event) => { ... })`.
- Parse inputs using native H3 helpers:
  - Query parameters: `getQuery(event)`
  - Route params: `getRouterParam(event, 'paramName')`
  - Request body: `await readBody(event)`
- Return structured errors using H3's `createError`:
  ```typescript
  throw createError({ statusCode: 400, message: 'Invalid payload' });
  ```
- Wrap database and external calls in `try / catch` blocks and prefix console logs with bracketed domain tags:
  ```typescript
  console.error('[API] GET /api/alerts error:', error);
  ```

### Database & SQLite JSON Fields
- **Important**: In the current SQLite Prisma schema, JSON array columns (`affectedProducts`, `references`, `products`) are defined as `String`.
- When querying from Prisma, always deserialize string fields before returning to client:
  ```typescript
  affectedProducts: JSON.parse(v.affectedProducts || '[]')
  ```
- When saving to Prisma, serialize objects with `JSON.stringify()`:
  ```typescript
  products: JSON.stringify(body.products)
  ```

---

## 5. Testing Expectations

1. **Every business logic change must have an accompanying test**:
   - Changes to `server/lib/risk-engine.ts` must update or add test cases in `tests/unit/risk-engine.test.ts`.
   - Changes to `server/lib/cpe-utils.ts` (new vendor aliases, version matching rules) must be covered in `tests/unit/cpe-utils.test.ts`.
2. **Never break existing tests**:
   - `tests/unit/risk-engine.test.ts`
   - `tests/unit/cpe-utils.test.ts`
3. **Keep tests fast and deterministic**:
   - Unit tests must not make real network calls to NIST NVD or CISA.
   - Mock external API responses or use static JSON fixtures.

---

## 6. Common Pitfalls & Gotchas

1. **Nuxt 4 Directory Structure**:
   - Nuxt 4 places frontend files in `app/` (`app/pages/`, `app/components/`, `app/layouts/`), **NOT** at the repository root. Do not create a top-level `pages/` or `components/` directory.
2. **Mock Dev User in Endpoints**:
   - Several API endpoints (`server/api/dashboard.ts`, `server/api/watchlists/index.ts`) call `getOrCreateDevUser()`, which checks for `dev@example.com` or creates it.
   - If writing new API endpoints that require a user context, reuse this pattern until full OAuth middleware is wired up.
3. **Prisma Client Instantiation**:
   - When importing Prisma in server routes, instantiate `const prisma = new PrismaClient();` at the module top level, or preferably reuse an existing instance. Avoid creating new `new PrismaClient()` calls inside high-frequency loop iterations.
4. **Interactive Prompts in CLI**:
   - Do not propose interactive commands (such as interactive CLI wizards). Always supply non-interactive flags or use defined scripts (`pnpm db:seed`, `pnpm test`).

---

## 7. Handling Environment Variables and Secrets

1. **Read-Only Inspection**:
   - Never output the contents of `.env` or any file containing actual secret values.
   - If checking environment configuration, only list keys (`cut -d= -f1 .env`) and redact all values.
2. **Secret Management**:
   - Never commit `.env`, API keys, private tokens, or database passwords to Git.
   - Always update `.env.example` with placeholder names if adding new environment variables.
   - Use `process.env.VARIABLE_NAME` for accessing configuration in server code.

---

## 8. When to Ask the User for Clarification

Ask the user before taking action when:
1. **Database Migration to PostgreSQL**: Moving from local SQLite (`dev.db`) to PostgreSQL requires changing Prisma provider, updating connection strings, and migrating schema types from `String` to native `Json`. Confirm deployment target before changing `prisma/schema.prisma`.
2. **Authentication Flow Implementation**: Before replacing `getOrCreateDevUser()` with real GitHub OAuth or external SSO, verify GitHub OAuth client IDs, callback URLs, and session strategies.
3. **Third-Party AI Integrations**: When integrating LLM summarization (Sarvam AI or Gemini API), clarify API keys, model selections, and prompt formats.
4. **Destructive Operations**: Any task requiring database resetting (`prisma migrate reset`), deleting watchlist data, or purging existing alerts.

---

## 9. Keeping Changes Scoped

- Focus exclusively on the requested feature, bug fix, or test.
- Do not refactor unrelated pages or rewrite working algorithms while implementing a new feature.
- Follow the atomic Conventional Commits style already present in the repository (`feat(...)`, `ui(...)`, `api(...)`, `test(...)`, `fix(...)`).
