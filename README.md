# Venn

Venn monitors software watchlists for applicable vulnerabilities. GitHub sign-in
is required for personal data. Keep local fixtures on localhost.

## GitHub sign-in

Register a [GitHub OAuth App](https://github.com/settings/applications/new).
For Node use `http://localhost:3000` as the homepage and
`http://localhost:3000/api/auth/callback/github` as the authorization callback.
Copy `.env.example` to `.env` if absent. Set GITHUB_CLIENT_ID and
GITHUB_CLIENT_SECRET and generate BETTER_AUTH_SECRET once with
`openssl rand -hex 32`. BETTER_AUTH_URL must be the exact origin without
a trailing slash. Restart the server after changing these values.

Use separate OAuth apps and secrets for other environments. For local
Wrangler use `.dev.vars`, the exact Wrangler origin (typically
`http://localhost:8787`) and its corresponding callback. Deployed Workers
require HTTPS and server-side secrets. Keep credentials out of Git.
[Phase 5](docs/roadmap/phases/PHASE_05.md) covers account ownership,
recovery and the live verification checklist.

## Local SQLite setup

Use Node from `.nvmrc` and pnpm from `package.json`. For a fresh checkout,
copy `.env.example` to `.env` if absent. Confirm `DATABASE_URL="file:./dev.db"`
points to the intended file under `prisma/`. Stop writers before migrating.

```sh
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm db:migrate
```

For optional sample CVEs on a **new, empty** database, run `pnpm db:seed` then `pnpm workers:run`. The seeded watchlist belongs to an unlinked fixture. Create a new watchlist after signing in.
Scoring can trigger configured notifications. Run `pnpm dev` to open
[localhost:3000](http://localhost:3000).

Existing Phase 3 databases get a verified backup before migration. Earlier
versions must first follow the [Phase 3 upgrade](docs/roadmap/phases/PHASE_03.md)
using that version of the code. Use versioned migrations going forward.
The startup check rejects stale schemas. Avoid Prisma reset and db push.

## Local Cloudflare development

Run these commands after SQLite setup. The first import requires an empty
local D1 database. Skip the import on subsequent starts.

```sh
pnpm d1:migrate
pnpm d1:import
pnpm d1:dev
```

The Worker uses the DB binding in `wrangler.jsonc`. Its ID is a local placeholder.
Wrangler persists a separate copy under `.wrangler/`. SQLite and D1 diverge
after import. The CLI scorer still runs against SQLite. Both build targets
write to `.output`, so run `pnpm build` before using `pnpm preview` for Node.

## Verification

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:coverage
pnpm build
pnpm auth:check
pnpm d1:build
pnpm db:check
```

The OAuth check uses a local provider fixture on port 34311. The database check uses a loopback Worker on port 34305. Both run without live credentials.
See [database operations and capacity](docs/roadmap/phases/PHASE_04.md)
and [development progress](docs/roadmap/PROGRESS.md).
