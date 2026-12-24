# Phase 04 — Database foundation

[Progress](../PROGRESS.md) · [Local setup](../../../README.md) · [Issue register](../ISSUE_REGISTER.md)

## Decision

Continue with Cloudflare D1 for local Workers development. Keep native SQLite
for the development server and Node scripts. Prisma 5.22 with driver adapters
and its WASM engine ran on the Nitro cloudflare-module build. Wrangler uses a
local placeholder binding. No paid resources, remote database or deployment
were created. Public launch still depends on Phase 6 incremental ingestion and
hosted measurements. If D1 fails those tests, compare [Neon Free](https://neon.com/pricing)
using the [Workers integration](https://developers.cloudflare.com/workers/databases/third-party-integrations/neon/)
against the same data, including compute, connection and storage limits.
Changing engines requires new SQL, a reconciled import and a rollback rehearsal.

## Capacity test on 24 December 2026

Download the [NVD 2.0 annual and modified feeds](https://nvd.nist.gov/vuln/data-feeds)
into a temporary directory. Name annual files 2002.gz through 2026.gz, retain
nvdcve-2.0-modified.json.gz and add the [CISA KEV JSON](https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json)
as known_exploited_vulnerabilities.json. Run from the project root.

```sh
pnpm db:capacity /path/to/feeds 2026-12-24T15:00:00Z --d1
```

The script streams official formatted JSON, checks annual record counts,
deduplicates by CVE ID, and uses Venn's parser and migrations. It selects
publication **or** modification in the preceding 90 days plus all KEVs.
The optional D1 replay uses ephemeral local storage. It never changes the
development database. Feed files change over time. The observed timestamps
ranged from October 21 to December 24 at 08:00 UTC. The final seven hours
of the reference day may be incomplete. Reconcile against the API in Phase 6.

| Measurement | Local result |
| --- | ---: |
| Input records including duplicates | 464,776 |
| Recent distinct CVEs | 112,524 |
| Catalog 2026.12.23, all matched to NVD | 1,867 |
| Union | 114,056 |
| Largest serialized field set | 497,639 bytes |
| D1 initial size with indexes | 261,029,888 bytes |
| Initial rows read / written | 342,167 / 798,392 |
| Incremental updates by CVE ID | 1,154 |
| Incremental rows read / written | 1,154 / 2,308 |

The incremental replay changed timestamps and rewrote descriptions for
records modified in the last 24 hours. It excludes new inserts, scoring,
authentication and delivery. A separate local workerd probe averaged 1.68 ms
CPU for inserts and 1.62 ms for updates across 200 requests each, with 16
synthetic 2.1 KB records per request and one secondary index. This measured
Linux workerd thread CPU including the emulator. Real feed parsing and
scoring require separate hosted profiling. The capacity command also reports
Node client CPU per 64-row batch. The 95th percentiles were 76.2 ms for inserts
and 59.6 ms for updates, including local proxy overhead. These timings cannot
predict hosted Worker CPU usage.

[Free D1 limits](https://developers.cloudflare.com/d1/platform/limits/) and
[pricing](https://developers.cloudflare.com/d1/platform/pricing/) allow 500 MB
per database, five million daily reads and 100,000 daily writes. The initial
import takes at least eight daily allowances. Plan ten days at 80,000 writes
per day, reserving 20,000 for changes. Recheck actual usage and checkpoint
before each quota boundary. Never report full coverage until reconciled.
A single full scan at each two-hour interval consumes about 1.37 million
row reads a day. Replace full scans with indexed candidates before launch.
The corpus exceeds the [Workers memory limit](https://developers.cloudflare.com/workers/platform/limits/).
Keep the Node scorer off the full Worker corpus. Bound work by bytes and
CPU as well as row count, and verify the free 10 ms CPU budget on staging.

## Phase 5 identity requirements

Better Auth 1.7.32 generated and applied its [core schema](https://www.better-auth.com/docs/concepts/database)
in an isolated SQLite fixture. Use separate auth_user, auth_session,
auth_account and auth_verification models. Venn's existing User requires
GitHub fields, allows a missing name and lacks emailVerified. Use an explicit
unique identity link after verified GitHub ownership. Never claim existing
data by email alone. Preserve the current owner keys and reject duplicate
provider identities. Index account and session user IDs and verification
identifiers, enforce unique session tokens and test expiry and revocation.

A synthetic fixture of 1,000 users, each with one provider account, session,
watchlist, 1 KB alert explanation and 90 daily snapshots, added 16,814,080
bytes. That leaves about 222 MB using a conservative 500 million byte ceiling.
Growth depends on alert volume and historical CVE retention. Repeat with
real distributions before opening registration. No login was enabled.

## Migration and recovery

- Stop writers. Run `pnpm db:migrate`. SQLite checks structural compatibility
  before adopting the Phase 3 baseline. It creates a verified timestamped
  backup alongside a populated database, checks migration digests and applies
  pending SQL in a transaction. Never edit applied files.
- Run `pnpm d1:migrate` and then `pnpm d1:import` into empty local storage.
  Native epoch dates become ISO UTC for the D1 adapter. The importer checks
  ownership, foreign keys, counts and each field. A failed transfer can leave
  partial batches. Preserve the source and retry in a fresh isolated directory.
  Prisma 5's D1 adapter cannot guarantee interactive transaction rollback.
  Use D1 batch for dependent writes. A duplicate-key test rolled back both
  statements locally.
- To restore SQLite, run `pnpm db:copy prisma/BACKUP.db prisma/restored.db`
  with real filenames. Select the restored copy through DATABASE_URL and use
  the matching code revision. A pre-upgrade backup requires the Phase 3 code.
  Preserve later writes separately before any cutover.
- For the Phase 4 schema only, stop writes and use `pnpm exec wrangler d1 export DB --local --output /private/backup.sql`.
  For databases with identity tables, use the [Phase 5 recovery steps](PHASE_05.md) instead.
  Protect this private dump outside Git. Restore into a fresh isolated local
  state using `pnpm exec wrangler d1 execute DB --local --persist-to /private/restore --file /private/backup.sql`.
  Verify integrity, counts, ownership and alert actions before switching.
  Revert to the preserved original state if any checks fail.

## Verification

ENG-04 and ALT-04 passed locally. The CI job builds Node and Workers, runs
the existing tests, compares SQL with Prisma and exercises fresh migration,
populated upgrade, replay, drift rejection, backup, rollback, D1 import and
export recovery. A Worker fixture verifies archive behavior and acknowledged
history. The database rejects deletion of referenced watchlists and CVEs.
Archived names remain reserved. Lifecycle and history browsing continue in
Phase 7. FEED-10 remains open for live reconciliation and retention.

The local upgrade preserved all original fields in eight tables, including
nine alerts and two watchlists. Chromium rendered the dashboard and archive
control against both runtimes. Dashboard summaries and API list IDs agreed.
