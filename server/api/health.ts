import { prisma } from '../lib/prisma';

const freshnessHours = { nvd: 6, cisa_kev: 12 };

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'no-store');
  try {
    const [vulnerabilityCorpusCount, records] = await Promise.all([
      prisma.vulnerability.count(),
      prisma.feedMetadata.findMany({
        where: { feedSource: { in: Object.keys(freshnessHours) } },
        select: { feedSource: true, lastSyncStatus: true, lastSyncTime: true },
        orderBy: { lastSyncTime: 'desc' },
      }),
    ]);
    const now = Date.now();
    const feeds = Object.entries(freshnessHours).map(([source, hours]) => {
      const record = records.find((row) => row.feedSource === source);
      const time = record?.lastSyncTime.getTime() ?? 0;
      let status = 'unknown';
      if (record?.lastSyncStatus === 'failed') status = 'failed';
      else if (record?.lastSyncStatus === 'success' && time > 0 && time <= now) {
        status = now - time > hours * 3600000 ? 'stale' : 'recent';
      }
      return { source, status, lastSyncTime: time > 0 ? record?.lastSyncTime : null };
    });
    return {
      status: 'healthy',
      timestamp: new Date(now).toISOString(),
      database: 'connected',
      vulnerabilityCorpusCount,
      lastIngestSync: records[0]?.lastSyncTime.getTime() ? records[0].lastSyncTime : null,
      lastSyncStatus: records[0]?.lastSyncStatus ?? 'none',
      feeds,
    };
  } catch {
    setResponseStatus(event, 503);
    return { status: 'unhealthy', error: 'Database unavailable' };
  }
});
