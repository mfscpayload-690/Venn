import process from 'node:process';
import { runFeedIngestion } from '../../workers/ingest-feed';

export default defineEventHandler(async (event) => {
  const method = getMethod(event);
  if (method !== 'POST' && method !== 'GET') {
    throw createError({ statusCode: 405, message: 'Method Not Allowed' });
  }

  // Security authorization check for cron execution
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    const authHeader = getHeader(event, 'authorization');
    if (authHeader !== `Bearer ${cronSecret}`) {
      throw createError({ statusCode: 401, message: 'Unauthorized cron invocation' });
    }
  }

  try {
    console.log('[CRON] Triggered threat feed ingestion job');
    const result = await runFeedIngestion();
    return {
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    };
  } catch (error: any) {
    console.error('[CRON] Ingestion cron job failed:', error);
    throw createError({
      statusCode: 500,
      message: error?.message || 'Ingestion cron job failed',
    });
  }
});
