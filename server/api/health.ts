import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default defineEventHandler(async (event) => {
  try {
    const vulnCount = await prisma.vulnerability.count();
    const lastIngest = await prisma.feedMetadata.findFirst({
      orderBy: { lastSyncTime: 'desc' },
    });

    return {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: 'connected',
      vulnerabilityCorpusCount: vulnCount,
      lastIngestSync: lastIngest?.lastSyncTime || null,
      lastSyncStatus: lastIngest?.lastSyncStatus || 'none',
    };
  } catch (error: any) {
    setResponseStatus(event, 500);
    return {
      status: 'unhealthy',
      error: error?.message || 'Database connection error',
    };
  }
});
