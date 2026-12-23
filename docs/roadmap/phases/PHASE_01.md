# Phase 1 verification record

Based on merged main `53f61f6`. See the [issue register](../ISSUE_REGISTER.md).

## Behavior and remaining scope

- UI-04, SEC-07 and RISK-07 input work. Create and edit split comma-separated
  versions, trim fields and reject empty components and invalid ranges for the
  threshold. Blank version input means all versions. Legacy comma-joined values
  normalize on save. The worker honors zero. Phase 3 still owns base CVSS
  eligibility and unrelated matches. A zero threshold can therefore still
  include unrelated records. Wider API validation remains in Phase 10.
- UI-06. Exact severity bands start at 0, 4, 7 and 9. The API accepts
  comma-separated severity names and intersects them with search, KEV and
  minimum CVSS filters before counting and paging. Unknown bands return 400.
- UI-02 and FEED-09. The header refreshes every five minutes. Health reports
  NVD and CISA KEV metadata independently. Recent means a recorded success
  within six or twelve hours respectively. Missing metadata is unknown.
  Seed rows do not count. Only NVD metadata is written by the current worker.
  Phase 6 owns source reconciliation and failed upstream HTTP handling.
- UI-05. Failed reads offer retry. Write errors appear inline and failed
  acknowledgement keeps the modal open.
- SEC-05 and SEC-09. Use POST with Authorization set to Bearer followed by
  the configured CRON_SECRET. Missing configuration disables both jobs (503).
  Missing or invalid credentials return 401. Wrong methods return 405.
  Health dependency failures return 503. Public errors omit internal details.

## Local verification

Follow the [isolated setup](PHASE_00.md) using this phase's revision. For
production smoke checks start the built Node server instead of Nuxt dev.
Use HOST=127.0.0.1 and PORT=34107, a disposable cron secret, and local
unreachable feed URLs for failure tests. Never point these tests at live data.

- Vitest passed 42 tests in five files, including 28 Phase 1 cases. Nuxt
  production build passed. The baseline script passed seven SSR pages and
  eight GET checks against fresh SQLite fixtures.
- Chromium with third-party requests blocked. Edit the first component to
  14.* and 15.1, set zero, save and inspect the API. Both values remained
  distinct. A duplicate create showed an inline conflict. Seed-only status
  showed both sources unknown.
- Critical returned one row, minimum 7 returned five and exact High returned
  four. An intercepted 500 displayed Retry and recovered. Simulated two-page
  metadata verified Next and Previous. No permanent browser dependency added.
- Both cron routes rejected GET and unauthorized POST. Authorized recalculation
  processed five rows at zero. Forced offline ingestion returned a generic 500.
  Disabled configuration and DB error redaction were tested with mocks.

No migration or dependency changes. To roll back, revert the affected commits
with their shared helpers and keep scheduled endpoints disabled if reverting
the guard. Live feed correctness and external delivery remain unverified.
