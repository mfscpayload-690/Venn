# Venn V1

[Phase 0 evidence](phases/PHASE_00.md) · [Progress](PROGRESS.md) · [Issue register](ISSUE_REGISTER.md)

Build a free public app for individual developers. A user signs in with
GitHub, enters products and versions, sees applicable vulnerabilities,
understands their priority, receives selected alerts and can acknowledge
or revisit them. Earlier implementation prompts describe broader ambitions.
This scope governs V1.

## Release contract

- GitHub identity, revocable sessions, owner isolation, first-use guidance,
  preferences, personal data export and deletion.
- Searchable CVE details, coverage dates, source status and authoritative
  remediation references. Include CVEs published **or modified** during the
  last 90 days and the complete CISA KEV catalog. Keep older evidence for
  historical alerts when records age out or watchlists are archived.
- Confirm product and version applicability before alerting. Separate uncertain
  cases for review. Apply minimum base CVSS and enabled KEV/PoC rules before
  contextual scoring. Explain the evidence behind each score.
- Track open, acknowledged, resolved and reopened alerts. Reconcile snapshots
  with personal dashboard counts. Clearly label global intelligence.
- In-app alerts, Slack and email with opt-in preferences, deduplication,
  delivery history and retries. Verify real delivery before V1.
- Responsive, keyboard-accessible journeys. Require automated checks, staged
  releases, tested rollback, monitoring, backups and an isolated restore.

## Constraints and proposals

Keep Nuxt, Nitro and Prisma. Budget is **$0 per month**. PostgreSQL is the
target. Vercel Hobby, Neon Free, Cloudflare scheduling and Brevo are candidates,
not provisioned services. Assume no sender domain. Verify provider eligibility,
delivery and actual corpus size before opening registration. Pause expansion
if quotas cannot support the release contract. Do not silently reduce coverage
or enable billing. Proposed cadence is two hours for NVD and six for KEV,
subject to measured capacity.

Defer AI, translations, reports, dependency scanning, additional feeds,
team workspaces, SIEM integrations and billing. No paid upgrade, external
publication or destructive migration follows from this document.
