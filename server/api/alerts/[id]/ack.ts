import { requireOwner } from '../../../lib/owner';
import { prisma } from '../../../lib/prisma';

export default defineEventHandler(async (event) => {
  const user = await requireOwner(event);
  const method = getMethod(event);
  const idParam = getRouterParam(event, 'id');
  const alertId = Number(idParam);

  if (method !== 'POST') {
    throw createError({ statusCode: 405, message: 'Method Not Allowed' });
  }

  if (!Number.isSafeInteger(alertId) || alertId < 1 || !/^\d+$/.test(idParam ?? '')) {
    throw createError({ statusCode: 400, message: 'Invalid alert ID' });
  }

  const body = await readBody(event).catch(() => ({}));
  const comment = body?.comment ? String(body.comment).trim() : null;

  try {
    const alert = await prisma.alert.update({
      where: { id: alertId, userId: user.id, watchlist: { userId: user.id } },
      data: {
        acknowledged: true,
        acknowledgedAt: new Date(),
        comment,
      },
    });

    return {
      id: alert.id,
      acknowledged: alert.acknowledged,
      acknowledgedAt: alert.acknowledgedAt,
      comment: alert.comment,
    };
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'P2025')
      throw createError({ statusCode: 404, message: 'Alert not found' });
    console.error(`[API] POST /api/alerts/${alertId}/ack error:`, error);
    throw createError({ statusCode: 500, message: 'Failed to acknowledge alert' });
  }
});
