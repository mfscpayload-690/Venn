# Venn V1

[Phase 0 evidence](phases/PHASE_00.md) · [Progress](PROGRESS.md) · [Issue register](ISSUE_REGISTER.md)

Build a free public app for individual developers. A user signs in with
GitHub, enters products and versions, sees applicable vulnerabilities,
understands their priority, receives selected alerts and can acknowledge
or revisit them. Earlier implementation prompts describe broader ambitions.
This scope governs V1.

## Release contract

- GitHub identity, revocable sessions, owner isolation, first-use guidance,
  preferences, personal data export and deletion.
- Searchable CVE details, coverage dates, source status and authoritative
  remediation references. Include CVEs published **or modified** during the
  last 90 days and the complete CISA KEV catalog. Keep older evidence for
  historical alerts when records age out or watchlists are archived.
- Confirm product and version applicability before alerting. Separate uncertain
  cases for review. Apply minimum base CVSS and enabled KEV/PoC rules before
  contextual scoring. Explain the evidence behind each score.
- Track open, acknowledged, resolved and reopened alerts. Reconcile snapshots
  with personal dashboard counts. Clearly label global intelligence.
- In-app alerts, Slack and email with opt-in preferences, deduplication,
  delivery history and retries. Verify real delivery before V1.
- Responsive, keyboard-accessible journeys. Require automated checks, staged
  releases, tested rollback, monitoring, backups and an isolated restore.

## Cloudflare deployment plan

Host the Nuxt and Nitro app on Cloudflare Workers with static assets. Keep
spending at **$0 per month**. Local development supports Prisma with SQLite and an isolated Wrangler D1 copy.
No hosted environment is provisioned.

### Phase 04 — Prove database feasibility before migration

[Local evaluation](phases/PHASE_04.md) selected D1 for continued development.
For each runtime change, test Prisma compatibility in the Workers runtime, including
bindings, transactions, migrations and the queries used by scoring. Check
Better Auth schema requirements before finalizing user IDs and relations.
Measure database and index size, daily rows read and written, and CPU per
invocation for initial load and incremental updates. Include 90 days of new
or changed CVEs, every KEV, retained alerts, evidence and session growth.
Record headroom against current free quotas and reproduce an isolated restore.

Prove migrations on empty and populated databases. Reconcile IDs, ownership,
alert history and foreign keys. A stale schema must produce actionable
upgrade instructions before serving traffic. Require a tested rollback.
If D1 cannot meet these requirements, evaluate free PostgreSQL with Workers
and document the failing constraint before switching. Never silently reduce
coverage or enable billing.

### Phase 05 — Identity and sessions

Use Better Auth in Workers with database-backed sessions. Launch with GitHub
OAuth. Test callback handling, session expiry, logout, revocation and isolation
between two accounts. Keep Google optional after launch. No separate Supabase
deployment is planned.

### Phases 06 and 07 — Imports and notifications

Use Cron Triggers to enqueue bounded work in Cloudflare Queues. Start with
two-hour NVD and six-hour KEV intervals, subject to measured capacity.
Stage the initial import across quota windows, reserve capacity for daily changes
and keep coverage visibly incomplete until reconciliation. Checkpoint imports
and rescore indexed candidates affected by data or
watchlist changes. Test duplicate events, interrupted batches and retries
without duplicate alerts. Verify opt-in Slack and email delivery. Assume no
sender domain and validate a free single-sender provider before launch.

### Phases 13 and 14 — Delivery and operations

Use GitHub Actions and Wrangler to deploy isolated previews, staging and
production on Workers. Separate secrets, OAuth callbacks, databases and
queues by environment. Require migration checks, smoke tests and rollback
rehearsal before promotion. Monitor feed freshness, failed jobs and quota
usage with Workers Observability. Verify backup restoration independently.
Evaluate R2 for archives, KV for disposable cache data and Turnstile for abuse
prevention only if needed.

Defer AI, translations, reports, dependency scanning, additional feeds,
team workspaces, SIEM integrations and billing. No paid upgrade, external
publication or destructive migration follows from this document.
