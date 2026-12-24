import { afterEach, expect, it, vi } from 'vitest';
import { runFeedIngestion } from '../../server/workers/ingest-feed';
import { runRiskRecalculation } from '../../server/workers/risk-scorer';
import { scoreFromFactors } from '../../shared/risk';

const { db, dispatch } = vi.hoisted(() => ({
  db: {
    user: { findMany: vi.fn() },
    feedMetadata: { findUnique: vi.fn(), upsert: vi.fn() },
    vulnerability: { findUnique: vi.fn(), create: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    alert: { findUnique: vi.fn(), upsert: vi.fn(), updateMany: vi.fn() },
    watchlist: { update: vi.fn() },
    riskSnapshot: { findMany: vi.fn().mockResolvedValue([]), upsert: vi.fn() },
  },
  dispatch: vi.fn().mockResolvedValue({}),
}));
vi.mock('../../server/lib/prisma', () => ({ prisma: db }));
vi.mock('../../server/lib/notifications', () => ({ dispatchAlertNotifications: dispatch }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const watchlist = {
  id: 1,
  products: JSON.stringify([{ vendor: 'postgresql', product: 'postgresql', versions: ['14.8'] }]),
  minCvssScore: 0,
  reviewItems: '[]',
};
const target = { criteria: 'cpe:2.3:a:postgresql:postgresql:*:*:*:*:*:*:*:*', vulnerable: true };
const metrics = { cvssMetricV31: [{ cvssData: { baseScore: 7 } }] };

it('carries NVD applicability and KEV through storage, scoring, review and dispatch', async () => {
  const records = [
    { id: 'inside', metrics, configurations: [{ cpeMatch: [{ ...target, versionEndIncluding: '14.8' }] }] },
    { id: 'outside', metrics, configurations: [{ cpeMatch: [{ ...target, versionEndExcluding: '14.8' }] }] },
    { id: 'unscored', configurations: [{ cpeMatch: [target] }] },
    { id: 'rejected', metrics, vulnStatus: 'Rejected', configurations: [{ cpeMatch: [target] }] },
    {
      id: 'xz',
      metrics,
      configurations: [
        { cpeMatch: [{ criteria: 'cpe:2.3:a:tukaani:xz:5.6.0:*:*:*:*:*:*:*', vulnerable: true }] },
      ],
    },
  ];
  const fetchFixture = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ vulnerabilities: records.map((c) => ({ cveID: c.id })) }))
    .mockResolvedValueOnce(Response.json({ vulnerabilities: records.map((cve) => ({ cve })) }));
  vi.stubGlobal('fetch', fetchFixture);
  await runFeedIngestion();
  expect(fetchFixture).toHaveBeenCalledTimes(2);
  const stored = db.vulnerability.create.mock.calls.map(([row], index) => ({ ...row.data, id: index + 1 }));
  expect(stored).toHaveLength(5);
  expect(stored[2]).toMatchObject({ cvssScore: null, publishedDate: null, lastModifiedDate: null });
  db.vulnerability.findMany.mockResolvedValue(stored);
  db.user.findMany.mockResolvedValue([{ id: 'user', watchlists: [watchlist] }]);
  expect(await runRiskRecalculation()).toEqual({ alertsProcessed: 1, snapshotsCreated: 1 });
  expect(dispatch).toHaveBeenCalledTimes(1);
  expect(dispatch.mock.calls[0]?.[0].vuln.cveId).toBe('inside');
  const write = db.alert.upsert.mock.calls[0]?.[0];
  expect(write.create).toMatchObject({
    eligible: true,
    vulnerabilityId: 1,
    riskScore: 9.1,
    severity: 'critical',
  });
  expect(write.update.riskEvidence).toBe(write.create.riskEvidence);
  const evidence = JSON.parse(write.create.riskEvidence);
  expect(evidence.matchedProduct.versionEndIncluding).toBe('14.8');
  expect(scoreFromFactors(evidence.factors)).toBe(write.create.riskScore);
  const review = JSON.parse(db.watchlist.update.mock.calls[0]?.[0].data.reviewItems);
  expect(review).toEqual([{ cveId: 'unscored', reason: 'Missing or invalid CVSS' }]);
  expect(db.riskSnapshot.upsert.mock.calls[0]?.[0].create).toMatchObject({
    criticalCount: 1,
    highCount: 0,
    activeExploitCount: 1,
  });
  expect(db.alert.updateMany.mock.calls[0]?.[0]).toMatchObject({
    where: { userId: 'user', watchlistId: 1, vulnerabilityId: { notIn: [1] } },
    data: { eligible: false },
  });
});

it('does not emit alerts or notifications when preferences rule out the last eligible CVE', async () => {
  db.user.findMany.mockResolvedValue([
    { id: 'user', watchlists: [{ ...watchlist, requirePoC: true, alertOnKevOnly: true }] },
  ]);
  db.vulnerability.findMany.mockResolvedValue([
    {
      id: 1,
      isKnownExploited: true,
      cvssScore: 10,
      exploitMaturity: 'ACTIVE_EXPLOITATION',
      affectedProducts: [{ vendor: 'postgresql', product: 'postgresql', version: '14.8' }],
    },
  ]);
  expect(await runRiskRecalculation()).toMatchObject({ alertsProcessed: 0 });
  expect(db.alert.upsert).not.toHaveBeenCalled();
  expect(dispatch).not.toHaveBeenCalled();
  expect(db.alert.updateMany.mock.calls[0]?.[0].where.vulnerabilityId.notIn).toEqual([]);
});
