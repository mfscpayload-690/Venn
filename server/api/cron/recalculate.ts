import process from 'node:process';
import { runRiskRecalculation } from '../../workers/risk-scorer';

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
    console.log('[CRON] Triggered risk recalculation job');
    const result = await runRiskRecalculation();
    return {
      success: true,
      timestamp: new Date().toISOString(),
      ...result,
    };
  } catch (error: any) {
    console.error('[CRON] Risk recalculation cron job failed:', error);
    throw createError({
      statusCode: 500,
      message: error?.message || 'Risk recalculation cron job failed',
    });
  }
});
