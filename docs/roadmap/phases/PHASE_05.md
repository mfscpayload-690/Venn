# Phase 05 — GitHub identity and owner isolation

[Setup](../../../README.md) · [Progress](../PROGRESS.md) · [Issue register](../ISSUE_REGISTER.md)

## Sign-in and data access

Better Auth uses the Prisma adapter on Node and local Workers. The sign-in
endpoint fixes GitHub as the provider and sends users back to Venn. It asks
for profile and email access. No repository permissions are needed. The
callback must use the configured origin plus `/api/auth/callback/github`.
See [GitHub provider setup](https://better-auth.com/docs/authentication/github)
and [session management](https://better-auth.com/docs/concepts/session-management).

Venn requires a verified email and a GitHub account ID. The application
profile links to a unique auth identity. A first sign-in creates a personal
profile with an empty dashboard. Duplicate email or GitHub ID conflicts fail
closed. Existing development records are preserved without automatic claims.
Never transfer a shared fixture to a new account based on email, avatar or name.

The server issues HTTP-only, SameSite=Lax cookies with Secure on HTTPS.
Sessions expire after seven days with no sliding extension. Each private
request checks the database. Sign out ends the current session. Open the
GitHub handle in the header to end all sessions in Account settings.
Only authentication metadata is needed after login. The account creation
hook discards provider access, refresh and ID tokens.

The dashboard, watchlists, alert lists, counts and acknowledgements use
the signed-in owner. An anonymous request receives 401. A missing or
foreign object returns 404. Personal writes require the configured Origin.
Watchlist changes only trigger scoring for the current owner. Scheduled jobs
retain their separate bearer secret. Health and CVE intelligence remain
public APIs. Private pages redirect to login. Missing configuration disables
sign-in, including when a legacy DEV_MOCK_AUTH flag is present.

## Upgrade and recovery

Stop writers and protect backups outside the repository. Generate Prisma
and run `pnpm db:migrate` for native SQLite. Run `pnpm d1:migrate` for local
Workers. Use `pnpm d1:import` only for initial transfer into empty D1. It
copies identities and provider links, omitting sessions and pending OAuth
verifications. The migration adds tables and a nullable profile link without
rebuilding the existing User table. Validate prior IDs, owners, watchlists
and alerts after upgrading.

A combined D1 dump can insert User rows before the referenced auth_user
table exists. Stop writes and export schema and data separately into a
private directory. Keep the files together.

```sh
pnpm exec wrangler d1 export DB --local --no-data --output /private/schema.sql
pnpm exec wrangler d1 export DB --local --no-schema --output /private/data.sql
```

For recovery, create the schema first in a fresh isolated database. Load data
in one transaction with foreign keys deferred. Run integrity and foreign key
checks, reconcile the User to auth_user links and compare alert history.
Invalidate restored sessions and pending verifications before reopening.
Test these steps with `pnpm db:check`. For native rollback restore the
pre-migration SQLite backup with its matching revision. Keep the previous
shared-identity version offline. Preserve any later writes for reconciliation.

## Evidence and remaining checks

- SEC-01 through SEC-04, SEC-06 and UI-03 passed locally. All 122 unit tests
  passed. Migration tests exercised the pre-auth schema, identity links,
  recovery and a signed D1 session with logout.
- After `pnpm build`, `pnpm auth:check` starts the Node build with an isolated
  database and a test-only GitHub fetch fixture. It exercises authorization
  state and PKCE, the callback, repeat login, unverified email, legacy
  conflicts, cookie flags, expiry, revocation, cross-origin rejection,
  foreign reads and writes, counts and the authenticated seeded baseline.
  CI runs this before the Worker build overwrites the Node output.
- Chromium followed the local provider fixture through onboarding and
  verified both logout actions. The fixture is never loaded by normal builds.
- Live consent remains unverified. Before release use two real GitHub
  accounts in separate browsers, check the consent scopes and callback,
  create independent watchlists, verify owner isolation and confirm that
  revocation in one account leaves the other signed in. Verify Secure cookies
  and callback configuration on the HTTPS Worker. Additional settings and
  onboarding polish remain under UI-09. Google sign-in remains deferred.
