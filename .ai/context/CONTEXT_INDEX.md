# Venn Context Index

This directory (`.ai/context/`) provides durable, evidence-based context for AI coding agents and human engineers working on the **Venn** repository (`mfscpayload-690/Venn`).

Use these documents to onboard immediately without repeatedly rediscovering the codebase architecture, conventions, or design patterns.

---

## Documentation Index

### 1. [`PROJECT_CONTEXT.md`](file:///home/mfscpayload-690/Desktop/Venn/.ai/context/PROJECT_CONTEXT.md)
**Comprehensive Project Architecture & Domain Reference**
- Project identity, purpose, and problem domain (Contextual Vulnerability Intelligence).
- Technology stack verification (Nuxt 4, Vue 3, Tailwind CSS, Prisma ORM, SQLite/PostgreSQL, Vitest).
- Repository structure and startup execution flow.
- Feature and domain inventory (Dashboard, Vulnerabilities, Watchlists, Alerts Hub, Risk Engine).
- Mathematical risk scoring formula and multiplier breakdown.
- Data and API contracts (Prisma schema models, REST endpoints).
- Coding conventions, known risks, and recommended roadmap steps.
- Explicit evidence tags for every major conclusion (`[Confirmed]`, `[Inferred]`, `[Unknown]`).

### 2. [`FILE_MAP.md`](file:///home/mfscpayload-690/Desktop/Venn/.ai/context/FILE_MAP.md)
**Navigable File & Component Directory**
- Top-level configuration files (`nuxt.config.ts`, `package.json`, `tsconfig.json`, `.env.example`).
- Frontend components and pages (`app/app.vue`, `app/layouts/`, `app/components/`, `app/pages/`).
- Server REST endpoints, libraries, and background workers (`server/api/`, `server/lib/`, `server/workers/`, `server/middleware/`).
- Database schema, seeder, runner scripts, and test suites (`prisma/`, `scripts/`, `tests/`).
- Responsibilities, exported symbols, related files, and safety ratings (**Safe** vs. **Risky**) for each key file.

### 3. [`AGENT_WORK_GUIDE.md`](file:///home/mfscpayload-690/Desktop/Venn/.ai/context/AGENT_WORK_GUIDE.md)
**Operational Guide for Future AI Coding Agents**
- Step-by-step task investigation playbook.
- Priority files to inspect for each task category.
- Commands to run before and after making changes.
- Coding conventions for Vue 3 Composition API and Nitro/H3 server endpoints.
- SQLite JSON stringification handling rules.
- Common pitfalls, testing requirements, and secret handling policies.
- Escalation triggers (when to ask the user for clarification).

---

## Core Project Quick Links

- **Application Root**: [`app/`](file:///home/mfscpayload-690/Desktop/Venn/app)
- **Server Engine Root**: [`server/`](file:///home/mfscpayload-690/Desktop/Venn/server)
- **Database Schema**: [`prisma/schema.prisma`](file:///home/mfscpayload-690/Desktop/Venn/prisma/schema.prisma)
- **Risk Scoring Formula**: [`server/lib/risk-engine.ts`](file:///home/mfscpayload-690/Desktop/Venn/server/lib/risk-engine.ts)
- **CPE Matcher**: [`server/lib/cpe-utils.ts`](file:///home/mfscpayload-690/Desktop/Venn/server/lib/cpe-utils.ts)
- **Unit Test Suites**: [`tests/unit/`](file:///home/mfscpayload-690/Desktop/Venn/tests/unit)
- **Original Specifications**: [`docs/`](file:///home/mfscpayload-690/Desktop/Venn/docs)
