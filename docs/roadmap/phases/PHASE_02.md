# Phase 2 engineering checks

Baseline `760e4e4`. See [contributor setup](../../../CONTRIBUTING.md) and
[CI](../../../.github/workflows/ci.yml).

- P2-T01 through T04. Node 24.24.0 and pnpm 12.30.1 are pinned for CI.
  Nuxt ESLint treats warnings as failures. Prettier checks source and workflow
  formatting. Type checks cover Vue templates, Nuxt projects, scripts, seed,
  tests and Vitest configuration.
- P2-T05 through T07. Vue scripts use TypeScript. Watchlist DTOs and product
  types are shared. Prisma filters, feed shapes and error narrowing replace
  loose types. The single icon dependency is now @lucide/vue. All 13 icon
  imports resolved. No matching or scoring policy change was intended.
- P2-T08. Vitest V8 covers server and shared TypeScript, including unexecuted
  modules. HTML and summary reports are written under ignored coverage/.
  Initial floors are rounded down from the measured results below. Raise
  these as suites expand in later phases.
- P2-T09 and T10. Verify Venn runs for PRs targeting main, pushes to main and
  manual dispatch. It needs read-only repository access and no app secrets.
  Contributor instructions, bug and feature templates and a PR checklist
  are included.

## Evidence

A fresh Linux copy without existing dependencies, build outputs or .env passed
the frozen install, Prisma validation and generation, lint, formatting,
type checks, 42 tests and Nuxt production build on the pinned toolchain.
The local install used an explicit pnpm store path. Package installation
reported four transitive deprecations. No hosted CI result is claimed.

| Server and shared coverage | Measured | Minimum |
| --- | ---: | ---: |
| Lines | 55.74% | 55% |
| Statements | 54.23% | 54% |
| Functions | 54.09% | 54% |
| Branches | 51.70% | 51% |

Additional local checks used a disposable SQLite database. Seven SSR pages
and eight GET checks passed. Headless Chromium verified hydration and Lucide
rendering on all seven pages, exact severity filtering and duplicate-name
feedback. Browser checks are separate from the unit coverage figures and CI.

ENG-01 remains open for hosted enforcement and deployment. ENG-03 remains
open for integration and browser suites. For rollback revert the phase
as a group, restore the matching manifest and lockfile, reinstall and
regenerate Nuxt and Prisma artifacts. No data migration is involved.
