# Venn

Venn monitors software watchlists for applicable vulnerabilities. Development
still uses a shared identity. Keep both servers on localhost until Phase 5.

## Local SQLite setup

Use Node from `.nvmrc` and pnpm from `package.json`. For a fresh checkout,
copy `.env.example` to `.env` if absent. Confirm `DATABASE_URL="file:./dev.db"`
points to the intended file under `prisma/`. Stop writers before migrating.

```sh
pnpm install --frozen-lockfile
pnpm exec prisma generate
pnpm db:migrate
```

Only for a **new, empty** database, run `pnpm db:seed` then `pnpm workers:run`.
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
pnpm d1:build
pnpm db:check
```

The final check uses temporary fixtures and a loopback Worker on port 34305.
See [database operations and capacity](docs/roadmap/phases/PHASE_04.md)
and [development progress](docs/roadmap/PROGRESS.md).
