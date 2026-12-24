import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { severityFor } from '../../shared/severity';
import { watchlistInput } from '../../server/lib/watchlist-input';
import { scheduledJob } from '../../server/lib/cron';

const db = vi.hoisted(() => ({
  vulnerability: { count: vi.fn(), findMany: vi.fn() },
  user: { findMany: vi.fn() },
  watchlist: { update: vi.fn() },
  alert: { updateMany: vi.fn(), findUnique: vi.fn(), upsert: vi.fn() },
  riskSnapshot: { findMany: vi.fn(), upsert: vi.fn() },
  feedMetadata: { findMany: vi.fn() },
}));
vi.mock('../../server/lib/prisma', () => ({ prisma: db }));

// Supply Nitro's auto-imports without loading a server or connecting to a database.
beforeAll(() => {
  vi.stubGlobal('defineEventHandler', (handler: unknown) => handler);
  vi.stubGlobal('createError', (props: object) => Object.assign(new Error(), props));
  vi.stubGlobal('getMethod', (event: { method: string }) => event.method);
  vi.stubGlobal('getHeader', (event: { authorization?: string }) => event.authorization);
  vi.stubGlobal('getQuery', (event: object) => event);
  vi.stubGlobal('setHeader', vi.fn());
  vi.stubGlobal('setResponseStatus', vi.fn());
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('watchlist writes', () => {
  const component = { vendor: ' nginx ', product: 'nginx', versions: ['1.24.*, 1.25', '1.25'] };
  const valid = { name: ' Stack ', products: [component], minCvssScore: 0 };

  it('normalizes legacy lists, preserves zero and round trips through an edit', () => {
    const created = watchlistInput(valid);
    expect(created).toMatchObject({ name: 'Stack', minCvssScore: 0 });
    const products = JSON.parse(created.products!);
    expect(products[0]).toMatchObject({ vendor: 'nginx', versions: ['1.24.*', '1.25'] });
    expect(watchlistInput({ products }, true).products).toBe(created.products);
    expect(watchlistInput({ requirePoC: false }, true).products).toBeUndefined();
  });

  it.each([
    { name: '  ' },
    { products: [] },
    { products: [null] },
    { products: [{ ...component, vendor: '' }] },
    { products: [{ ...component, product: ' ' }] },
    { products: [{ ...component, versions: ['1,,2'] }] },
    { products: [{ ...component, versions: ['1*2'] }] },
    { products: [{ ...component, versions: [] }] },
    { minCvssScore: -1 },
    { minCvssScore: 11 },
    { minCvssScore: '0' },
    { minCvssScore: NaN },
    { alertOnKevOnly: 'false' },
    { requirePoC: 1 },
  ])('rejects invalid fields on both routes %j', (fields) => {
    expect(() => watchlistInput({ ...valid, ...fields })).toThrow(
      expect.objectContaining({ statusCode: 400 })
    );
    expect(() => watchlistInput(fields, true)).toThrow(expect.objectContaining({ statusCode: 400 }));
  });
});

describe('corpus severity', () => {
  it.each([
    [0, 'low'],
    [3.9, 'low'],
    [4, 'medium'],
    [6.9, 'medium'],
    [7, 'high'],
    [8.9, 'high'],
    [9, 'critical'],
    [10, 'critical'],
  ] as const)('classifies %s', (score, severity) => expect(severityFor(score)).toBe(severity));

  it('applies the same intersected filters to results and totals', async () => {
    const { default: list } = await import('../../server/api/vulnerabilities/index');
    db.vulnerability.findMany.mockResolvedValue([]);
    await list({ severity: 'High', cvssMin: '8', search: 'abc', isKnownExploited: 'true' } as never);
    const where = db.vulnerability.count.mock.calls.at(-1)![0].where;
    expect(where).toMatchObject({
      AND: [{ OR: [{ cvssScore: { gte: 7, lt: 9 } }] }],
      cvssScore: { gte: 8 },
      isKnownExploited: true,
      OR: expect.any(Array),
    });
    expect(db.vulnerability.findMany).toHaveBeenCalledWith(expect.objectContaining({ where }));
    await expect(list({ severity: 'unrecognized' } as never)).rejects.toMatchObject({ statusCode: 400 });
  });
});

describe('cron guard', () => {
  beforeEach(() => {
    vi.stubEnv('CRON_SECRET', 'sample');
  });

  it('denies non-POST, absent or incorrect credentials and disabled jobs', async () => {
    const run = vi.fn();
    const handler = scheduledJob(run);
    await expect(handler({ method: 'GET' } as never)).rejects.toMatchObject({ statusCode: 405 });
    for (const authorization of [undefined, 'Bearer wrong!', 'sample']) {
      await expect(handler({ method: 'POST', authorization } as never)).rejects.toMatchObject({
        statusCode: 401,
      });
    }
    vi.stubEnv('CRON_SECRET', ' ');
    await expect(handler({ method: 'POST' } as never)).rejects.toMatchObject({ statusCode: 503 });
    expect(run).not.toHaveBeenCalled();
  });

  it('runs authorized work and suppresses worker exception details', async () => {
    const event = { method: 'POST', authorization: 'Bearer sample' } as never;
    const handler = scheduledJob(
      vi.fn().mockResolvedValueOnce({ added: 1 }).mockRejectedValue(new Error('private'))
    );
    await expect(handler(event)).resolves.toMatchObject({ success: true, added: 1 });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await expect(handler(event)).rejects.toMatchObject({
        statusCode: 500,
        message: 'Scheduled job failed',
      });
    } finally {
      log.mockRestore();
    }
  });
});

it('reports missing, stale, recent and failed feeds independently and hides DB errors', async () => {
  const { default: health } = await import('../../server/api/health');
  const read = () => health({} as never);
  db.feedMetadata.findMany.mockResolvedValueOnce([]);
  expect(await read()).toMatchObject({
    lastSyncStatus: 'none',
    feeds: [{ status: 'unknown' }, { status: 'unknown' }],
  });
  expect(db.feedMetadata.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { feedSource: { in: ['nvd', 'cisa_kev'] } },
    })
  );
  const recent = { feedSource: 'nvd', lastSyncStatus: 'success', lastSyncTime: new Date() };
  db.feedMetadata.findMany.mockResolvedValueOnce([
    recent,
    { ...recent, feedSource: 'cisa_kev', lastSyncTime: new Date(1) },
  ]);
  expect(await read()).toMatchObject({ feeds: [{ status: 'recent' }, { status: 'stale' }] });
  db.feedMetadata.findMany.mockResolvedValueOnce([{ ...recent, lastSyncStatus: 'failed' }]);
  expect(await read()).toMatchObject({ feeds: [{ status: 'failed' }, { status: 'unknown' }] });
  db.vulnerability.count.mockRejectedValueOnce(new Error('private'));
  expect(await read()).toEqual({ status: 'unhealthy', error: 'Database unavailable' });
});

it('keeps a zero threshold in the risk worker', async () => {
  const { runRiskRecalculation } = await import('../../server/workers/risk-scorer');
  const product = { vendor: 'nginx', product: 'nginx', version: '1.24' };
  db.user.findMany.mockResolvedValue([
    {
      id: 'test',
      watchlists: [
        { id: 1, products: [product], minCvssScore: 0 },
        { id: 2, products: [product], minCvssScore: 7 },
      ],
    },
  ]);
  db.vulnerability.findMany.mockResolvedValue([
    {
      id: 1,
      cvssScore: 2,
      publishedDate: new Date(),
      affectedProducts: [product],
    },
  ]);
  db.riskSnapshot.findMany.mockResolvedValue([]);
  expect(await runRiskRecalculation()).toMatchObject({ alertsProcessed: 1 });
  expect(db.alert.upsert).toHaveBeenCalledWith(
    expect.objectContaining({
      create: expect.objectContaining({ watchlistId: 1 }),
    })
  );
});
