# Phase 03 — Risk engine and matching accuracy

[Progress](../PROGRESS.md) · [RISK-01 through RISK-11](../ISSUE_REGISTER.md)

## Decisions

- Preserve the NVD configuration tree alongside the product list. Match vendor, product, CPE part when specified, and version. Respect escaped separators, exact values, segment wildcards and inclusive or exclusive numeric bounds. For example, 14.* covers 14.8 and excludes 140.1.
- Require a positive vulnerable target. Evaluate nested AND and OR groups with environmental constraints. A watchlist represents one stack. Split unrelated deployments into separate watchlists because the engine cannot confirm co-location. Missing environment evidence cannot establish a negation.
- Exclude mismatches, rejected records and failed filters. Route uncertain applicability and missing scores to **Needs review** on the watchlist. Neither outcome generates an alert or sends a notification. Unsupported version comparisons can require manual review.
- Apply the minimum to base CVSS, preserving zero. KEV and proof-of-concept requirements are independent. KEV alone cannot satisfy both. A vendor advisory alone gives no patch discount.
- Store the matched product, timestamps, evidence and factors with the current alert. In **Why this score?**, multiply base CVSS by the KEV, exploit, recency and patch factors. Round to two decimals and cap at 10. Algorithm `venn-3.0` uses 1.3 for KEV, 0.85 for a patch and neutral recency for unknown or future dates. See `server/lib/risk-engine.ts` for all weights. Scores are prioritization estimates.
- Recalculation refreshes current evidence and retires stale matches while retaining the alert and user actions. Historical score revisions and full lifecycle handling remain outside this phase.

## Local verification

Use Node 24, generate the Prisma client and run Prisma validation, lint, format checks, typecheck, test coverage and the production build. All 122 tests passed. The offline suite includes range boundaries, compound configurations, missing fields, filter combinations, notification suppression and the former XZ false positive scored at 7.46.

On a fresh disposable SQLite database run `pnpm exec prisma db push`, `pnpm db:seed` and `pnpm workers:run`. Serve the build on port 34107 and run `node scripts/check-baseline.mjs`. All eight API checks and seven pages passed. Four seeded alerts qualified and XZ was excluded. In Chromium, replaying the four persisted scores reproduced each value. A synthetic unscored record appeared under review with its version bound. Saving and reopening both filters preserved them.

On an upgraded SQLite copy, the schema change preserved existing columns across eight tables. With notifications disabled, two recalculations each left six eligible and three inactive alerts. All eight original alert IDs retained their acknowledgement, dismissal and comment fields. Foreign key checks passed.

## Upgrade and rollback

Stop the app and workers, back up SQLite and confirm the selected DATABASE_URL. Run `pnpm exec prisma generate`, `pnpm exec prisma db push` and `pnpm workers:run` before reopening the app. Existing alerts default to inactive until recalculation. New high or critical matches can trigger configured notifications. Never seed an existing database. To roll back, stop writes, restore the backup and previous code together, then regenerate the client.

Older flattened NVD records need re-ingestion to recover configuration evidence. Previously substituted zeros and dates cannot reliably be distinguished from genuine values. Live feed coverage, real delivery and broader dashboard consistency remain for phases 06–08.
