# Development progress

[Scope](MASTER_PLAN.md) · [65 baseline issues](ISSUE_REGISTER.md)

A checked phase requires recorded verification. For each future phase, link its
evidence, affected issue IDs, tests, residual risks and rollback steps here.
Keep issues open until their acceptance checks pass.

| Phase | Status | Exit evidence required |
| --- | --- | --- |
| 00 | Verified | [Fresh checkout, fixtures and route smoke checks](phases/PHASE_00.md) |
| 01 | Pending | Version round trips, input validation, severity, freshness, errors and cron authorization |
| 02 | Pending | Pinned toolchain and clean lint, type, build and CI checks |
| 03 | Pending | Reviewed applicability and score fixtures including XZ exclusion. Functional MVP |
| 04 | Pending | PostgreSQL migration reconciliation and restore |
| 05 | Pending | Two-user isolation and session revocation |
| 06 | Pending | Resumable source synchronization and measured 90-day plus KEV capacity |
| 07 | Pending | Alert lifecycle and real Slack and email delivery. Private beta |
| 08 | Pending | Consistent metrics, onboarding, settings and score explanations |
| 09 | Pending | Accessible cross-browser mobile and desktop journeys |
| 10 | Pending | Access controls, privacy, export and deletion |
| 11 | Pending | Representative latency, storage and compute measurements |
| 12 | Pending | Critical regression, integration, recovery and browser suites |
| 13 | Pending | Staging promotion, isolated previews and rollback |
| 14 | Pending | Freshness alarms and isolated backup restoration. Public beta |
| 15 | Pending | Contributor setup, operating procedures and release checklist |
| 16 | Pending | Verified production release, smoke checks and first-week review |

## Next up

Phase 01 owns UI-02, UI-04, UI-05, UI-06, SEC-05 and SEC-09 plus
the input and threshold portions of SEC-07 and RISK-07. Coordinate
FEED-09 with Phase 06. Keep the recorded false positive visible until
Phase 03 changes matching semantics.
