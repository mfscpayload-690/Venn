import { timingSafeEqual } from 'node:crypto';

export function scheduledJob<T>(run: () => Promise<T>) {
  return defineEventHandler(async (event) => {
    if (getMethod(event) !== 'POST') {
      setHeader(event, 'Allow', 'POST');
      throw createError({ statusCode: 405, message: 'Method Not Allowed' });
    }
    const secret = process.env.CRON_SECRET?.trim();
    if (!secret) throw createError({ statusCode: 503, message: 'Scheduled jobs unavailable' });
    const actual = Buffer.from(getHeader(event, 'authorization') ?? '');
    const expected = Buffer.from(`Bearer ${secret}`);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw createError({ statusCode: 401, message: 'Unauthorized cron invocation' });
    }
    try {
      const result = await run();
      return { success: true, timestamp: new Date().toISOString(), ...result };
    } catch (error) {
      console.error('[CRON] Scheduled job failed', error);
      throw createError({ statusCode: 500, message: 'Scheduled job failed' });
    }
  });
}
