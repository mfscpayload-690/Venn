# V1 issue register

Baseline [817c06a](phases/PHASE_00.md). Each row is open until the owning
phase records verification in [progress](PROGRESS.md). The first number is
the phase, followed by priority. P0 blocks release, P1 is required for V1
and P2 improves quality. These are development findings and acceptance
checks, not evidence of production incidents.

## Eligibility and scoring

Inspect `server/lib/{risk-engine,cpe-utils,nvd-parser}.ts` and
`server/workers/{risk-scorer,ingest-feed}.ts`.

- [x] RISK-01 · 03 P0 · Exclude unrelated products. Replace the 7.46 XZ characterization with a no-alert test.
- [x] RISK-02 · 03 P0 · Reject version mismatches even at threshold zero.
- [x] RISK-03 · 03 P0 · Make 14.* include 14.8 and exclude 140.1.
- [x] RISK-04 · 03 P1 · Preserve escaped CPE fields without shifting components.
- [x] RISK-05 · 03 P0 · Retain inclusive/exclusive bounds and compound applicability. Flag uncertainty.
- [x] RISK-06 · 03 P0 · Enforce KEV-only and PoC requirements individually and together.
- [x] RISK-07 · 01/03 P0 · Preserve zero and compare minimum CVSS with base CVSS before scoring.
- [x] RISK-08 · 03 P1 · An advisory alone must not reduce the score as a patch.
- [x] RISK-09 · 03 P1 · Keep missing dates and scores unknown, without recency boosts.
- [x] RISK-10 · 03 P1 · Count a single KEV observation only once.
- [x] RISK-11 · 03/08 P1 · Reconstruct displayed scores from persisted factors and algorithm version.

## Alert history and dashboard

Inspect `server/workers/risk-scorer.ts`, `server/api/dashboard.ts`,
`prisma/schema.prisma` and `app/pages/alerts/index.vue`.

- [ ] ALT-01 · 07 P0 · Resolve stale matches after source or watchlist changes.
- [ ] ALT-02 · 08 P0 · Exclude acknowledged records consistently from active snapshots and dashboard counts.
- [ ] ALT-03 · 08 P1 · Compare defined seven-day endpoints and show missing history.
- [x] ALT-04 · 04/07 P0 · Archive watchlists without losing prior alerts through cascade deletion.
- [ ] ALT-05 · 07 P1 · Record acknowledgement, resolution and reopening events.
- [ ] ALT-06 · 07 P1 · Concurrent recalculations must create one logical notification per transition.
- [ ] ALT-07 · 07 P1 · Make the second page of alerts reachable.
- [ ] ALT-08 · 08 P1 · Label global intelligence separately from personal exposure.

## Feed processing

Inspect `server/workers/`, `server/lib/*-parser.ts`, `scripts/run-workers.ts`
and `server/api/health.ts`.

- [ ] FEED-01 · 06 P0 · Exhaust every page before advancing the source checkpoint.
- [ ] FEED-02 · 06 P0 · Supply paired start and end timestamps for bounded windows.
- [ ] FEED-03 · 06 P0 · A failed source HTTP request must not report success.
- [ ] FEED-04 · 06 P0 · Reconcile older KEVs and newly imported CVEs regardless of arrival order.
- [ ] FEED-05 · 06 P1 · Apply corrections and removals only from validated complete catalogs.
- [ ] FEED-06 · 06 P0 · Resume interrupted jobs with bounded retries and leases.
- [ ] FEED-07 · 06 P1 · Provide a resumable ingestion entry point alongside scoring.
- [ ] FEED-08 · 06 P0 · Match changed records against indexed candidates instead of rescanning all pairs.
- [ ] FEED-09 · 01/06 P1 · Report each source independently. Seed metadata cannot prove live freshness.
- [ ] FEED-10 · 04/06 P1 · Retain 90-day coverage, all KEVs and historical alert evidence.
- [ ] FEED-11 · 06 P1 · Test rejected, malformed, unscored and newer CVSS records.

## Identity and privacy

Inspect `server/api/`, `server/middleware/security-headers.ts` and
`server/lib/notifications.ts`. Verify access controls with two local fixture users.

- [ ] SEC-01 · 05 P0 · Remove the shared development identity from production routes.
- [ ] SEC-02 · 05 P0 · Scope watchlist reads, edits and deletes by owner.
- [ ] SEC-03 · 05 P0 · Scope alert lists and totals by owner.
- [ ] SEC-04 · 05 P0 · Restrict acknowledgement to the alert owner.
- [x] SEC-05 · 01 P0 · Require authenticated POST for both cron handlers and fail closed without configuration.
- [ ] SEC-06 · 05 P0 · Verify session expiry, logout and revocation.
- [ ] SEC-07 · 01/10 P1 · Validate bodies, IDs, thresholds and pagination consistently.
- [ ] SEC-08 · 10 P1 · Restrict production CSP and verify hydration.
- [x] SEC-09 · 01 P1 · Keep internal exceptions out of health and cron responses.
- [ ] SEC-10 · 07 P0 · Restrict webhook destinations before accepting user configuration.
- [ ] SEC-11 · 10 P1 · Bound login, query and notification rates.
- [ ] SEC-12 · 10 P1 · Verify personal export, deletion and retention.

## User journeys

Inspect `app/layouts/default.vue`, `app/pages/` and
`server/api/vulnerabilities/index.ts`.

- [ ] UI-01 · 09 P1 · Make primary navigation reachable below the desktop breakpoint.
- [x] UI-02 · 01 P0 · Replace fixed “Feeds Synced” text with verified source status.
- [ ] UI-03 · 05 P1 · Replace the fixed avatar, dev name and PRO badge.
- [x] UI-04 · 01 P0 · Preserve separate version entries through edit and save.
- [x] UI-05 · 01 P1 · Surface failed actions and allow safe retry.
- [x] UI-06 · 01 P1 · Apply the requested severity filter to rows and total.
- [ ] UI-07 · 09 P2 · Investigate duplicate search requests in browser traces before changing behavior.
- [ ] UI-08 · 08 P2 · Share form logic and validate preset identifiers against parser output.
- [ ] UI-09 · 05/08 P1 · Complete first login, first watchlist and settings.
- [ ] UI-10 · 09 P1 · Verify keyboard focus, dialogs and mobile layouts.
- [ ] UI-11 · 09 P1 · Validate external advisory destinations and safe link rendering.

## Delivery and engineering

Inspect `server/lib/notifications.ts`, `package.json`, `tests/`, `prisma/`
and repository configuration.

- [ ] NOT-01 · 07 P1 · Replace logged email intentions with verified test delivery.
- [ ] NOT-02 · 07 P1 · Persist Slack delivery attempts and bounded retries.
- [ ] NOT-03 · 07 P1 · Honor channel preferences and recipient verification.
- [ ] NOT-04 · 07 P1 · Queue notifications transactionally outside scoring execution.
- [ ] ENG-01 · 02/13 P0 · Require CI and verify staged release and rollback.
- [x] ENG-02 · 02 P1 · Establish lint, format and type checks.
- [ ] ENG-03 · 02/12 P1 · Expand beyond unit fixtures into database, API and browser journeys.
- [x] ENG-04 · 04 P0 · Prove migrations on empty and populated fixtures.
- [ ] ENG-05 · 15 P2 · Replace starter README and verify contributor setup.
- [ ] ENG-06 · 15 P2 · Refresh context test counts and shared Prisma guidance.
- [x] ENG-07 · 02 P2 · Verify icon import compatibility before consolidating packages.
- [ ] ENG-08 · 14 P0 · Verify outage detection, backup and isolated restore.
