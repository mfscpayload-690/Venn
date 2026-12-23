# Contributing to Venn

Start with [V1 scope](docs/roadmap/MASTER_PLAN.md) and the
[issue register](docs/roadmap/ISSUE_REGISTER.md). Keep each PR focused on
one change or a defined phase. Branch from current main.

## Local checks

Use Node 24.24.0 (see `.nvmrc`) and pnpm 12.30.1 (see `packageManager`).
For a clean checkout, run the checks below in a shell with a disposable
SQLite URL. This does not seed or migrate your database.

```sh
export DATABASE_URL=file:./ci.db
pnpm install --frozen-lockfile
pnpm exec prisma validate
pnpm exec prisma generate
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:coverage
pnpm build
```

Installation prepares Nuxt types and ESLint configuration. If the generated
files are stale, run `pnpm exec nuxt prepare`. Use `pnpm test` for a quick
unit run. Use `pnpm format` to apply formatting and review the diff.
The [isolated baseline procedure](docs/roadmap/phases/PHASE_00.md) explains
how to run the app with sample data. Use the tool versions above for current
work and keep real credentials and databases out of tests.

## Review checklist

- Add deterministic regression tests for fixes. Mock external services.
- Use shared types at client and API boundaries. Keep feed data validation
  separate from static TypeScript declarations.
- Commit **one file per commit**, including generated lockfile changes.
  Stage a specific path, inspect `git diff --cached --name-only` and use a
  concise Conventional Commit subject.
- Include the problem, test evidence, limitations and rollout notes in the PR.
  Update roadmap evidence when closing an issue.
- Never attach secrets, personal watchlists or private logs to a public issue.
