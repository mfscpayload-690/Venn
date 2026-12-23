# Phase 0 verification record

2026-12-23 · Linux x64 · baseline `817c06a` · [V1 scope](../MASTER_PLAN.md)

## Inventory

- [x] P0-T01 — At baseline, 55 tracked files. Four context documents, four
  original specs, 11 app files, 19 server files, two Prisma files, two scripts,
  two public assets, three tests and eight root files. Use `git ls-tree -r --name-only 817c06a`
  for the immutable list. No tracked migration directory or workflow files.
- [x] P0-T02 — Reproduced with Node 26.15.1 and pnpm 12.29.0, lockfile format
  9.0. These versions describe the tested environment. Enforced LTS and
  package-manager pins belong to Phase 02.
- [x] P0-T03 — Frozen install, client generation, SQLite push, seed, worker,
  unit suite, production build and development server verified below.
- [x] P0-T04 — Seven SSR pages and eight GET responses checked against fresh seed.
- [x] P0-T05 — [Offline fixtures](../../../tests/unit/phase-00-baseline.test.ts)
  exercise reduced NVD and KEV payloads and a fixed-clock risk calculation.
- [x] P0-T06 — [Issue register](../ISSUE_REGISTER.md) and [phase tracker](../PROGRESS.md).
- [x] P0-T07 — [Release scope and deferrals](../MASTER_PLAN.md).

Nuxt 4.5.2, Vue 3.5.41, Vue Router, Tailwind, two Lucide packages,
Prisma CLI/client 5.22.0, tsx and Vitest 4.1.10. The full direct dependency
list including Tailwind plugins and Node types is in [package.json](../../../package.json).
Use the [lockfile](../../../pnpm-lock.yaml) for resolved dependencies.
Nuxt pages call Nitro handlers backed by the shared Prisma client. SQLite
holds users, vulnerabilities, watchlists, alerts, snapshots, reports,
audit logs and feed metadata. The worker runner recalculates risk only.

## Reproduce in an isolated shell

Use a Phase 0 commit containing the smoke script. To reproduce the original
application after later changes, first check out the Phase 0 revision in a
separate clone. Run from its repository root using Bash and the versions above.
The archive includes tracked files only. Never copy a real environment file or
database into it. Reserve port 34107 for this run.

```bash
set -euo pipefail
sandbox=$(mktemp -d)
git archive HEAD | tar -x -C "$sandbox"
cd "$sandbox"
export DATABASE_URL="file:$PWD/prisma/baseline.db"
export NUXT_TELEMETRY_DISABLED=1
unset SLACK_WEBHOOK_URL NVD_API_KEY CRON_SECRET
pnpm install --frozen-lockfile --store-dir "$HOME/.local/share/pnpm/store"
touch prisma/baseline.db
node_modules/.bin/prisma generate
node_modules/.bin/prisma db push --skip-generate
node_modules/.bin/tsx prisma/seed.ts
node_modules/.bin/tsx scripts/run-workers.ts
node_modules/.bin/vitest run
node_modules/.bin/nuxt build
echo "Run the smoke check in $sandbox"
node_modules/.bin/nuxt dev --host 127.0.0.1 --port 34107
```

From that temporary directory in a second terminal, run
`node scripts/check-baseline.mjs` once Nuxt is ready. Stop the disposable server
with Ctrl+C and discard only the temporary directory. The script makes GET
requests only. Some application reads can create a dev user on an empty DB.

The initial offline attempt lacked cached packages. The online frozen install
completed and ran Nuxt prepare. On this machine a missing database file produced
a generic Prisma schema engine error. Creating the empty file first allowed
the push to finish. This workaround applies only to the disposable environment.

## Observed results

The verification used an archive of 817c06a with the new test and smoke
script copied into it. The original three suites passed 11 tests (five CPE,
three risk, three notifications). The four suites passed 14 tests after adding
the fixtures. This is test inventory, not line or branch coverage. The build
completed with the Node server preset. Fresh seeding plus one worker pass
produced five CVEs, one watchlist, four open alerts and one snapshot.

| Page returning 200 | SSR marker |
| --- | --- |
| / | Vulnerability Security Posture |
| /watchlists | Production Core Stack |
| /watchlists/create | Create Technology Watchlist |
| /watchlists/1 | Edit Technology Watchlist |
| /vulnerabilities | Vulnerability Corpus |
| /vulnerabilities/CVE-2024-3094 | CVE-2024-3094 |
| /alerts | Security Alerts Hub |

| GET path under /api, all 200 | Representative response fields |
| --- | --- |
| /health | healthy, connected, vulnerabilityCorpusCount 5, lastSyncStatus success from seed |
| /dashboard | summary counts critical 2, high 2, medium 0, low 0, active exploits 3, watchlists 1, trend 0 |
| /watchlists | data contains one list |
| /watchlists/1 | Production Core Stack with four products |
| /vulnerabilities | pagination total 5, page 1, limit 20 |
| /vulnerabilities/CVE-2024-3094 | cveId CVE-2024-3094 |
| /alerts | pagination total 4, page 1, limit 50 |
| /alerts?acknowledged=true | pagination total 0 |

Ten API handler files include the seven distinct read paths above plus
`/api/alerts/:id/ack`, `/api/cron/ingest` and `/api/cron/recalculate`.
No mutation endpoints were exercised. Fresh open alerts differ from the
previously observed development DB where all four were acknowledged.

The observed XZ score of 7.46 on an unrelated stack is a known false positive
(RISK-01). Change that characterization when fixing eligibility. The checks
do not establish browser hydration, live synchronization, provider delivery,
multi-user access control or production deployment. No existing DB was used.
Rollback consists of reverting the Phase 0 documentation and checks only.
