# Development progress

[Scope](MASTER_PLAN.md) · [65 baseline issues](ISSUE_REGISTER.md)

A checked phase requires recorded verification. For each future phase, link its
evidence, affected issue IDs, tests, residual risks and rollback steps here.
Keep issues open until their acceptance checks pass.

| Phase | Status | Exit evidence required |
| --- | --- | --- |
| 00 | Verified | [Fresh checkout, fixtures and route smoke checks](phases/PHASE_00.md) |
| 01 | Verified | [Critical fixes and remaining scope](phases/PHASE_01.md) |
| 02 | Verified locally | [Engineering checks and CI foundation](phases/PHASE_02.md) |
| 03 | Verified locally | [Risk matching, score replay and SQLite upgrade](phases/PHASE_03.md) |
| 04 | Verified locally | [SQLite upgrade, D1 capacity, Worker tests and recovery](phases/PHASE_04.md) |
| 05 | Verified locally | [GitHub OAuth fixture, owner checks and session revocation](phases/PHASE_05.md). Live GitHub consent pending |
| 06 | Pending | Resumable Cron and Queue processing, indexed rescoring and measured 90-day plus KEV capacity |
| 07 | Pending | Alert lifecycle and real Slack and email delivery. Private beta |
| 08 | Pending | Consistent metrics, onboarding, settings and score explanations |
| 09 | Pending | Accessible cross-browser mobile and desktop journeys |
| 10 | Pending | Access controls, privacy, export and deletion |
| 11 | Pending | Representative latency, storage and compute measurements |
| 12 | Pending | Critical regression, integration, recovery and browser suites |
| 13 | Pending | GitHub Actions and Wrangler deployment to Workers, isolated previews and rollback |
| 14 | Pending | Workers Observability, freshness alarms and isolated backup restoration. Public beta |
| 15 | Pending | Contributor setup, operating procedures and release checklist |
| 16 | Pending | Verified production release, smoke checks and first-week review |

## Next up

Phase 03 covers product applicability, version matching and risk scoring.
RISK-07, SEC-07 and FEED-09 remain open for their later phases. Keep the
recorded false positive visible until Phase 03 changes matching semantics.
