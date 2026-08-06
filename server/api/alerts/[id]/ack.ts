import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default defineEventHandler(async (event) => {
  const method = getMethod(event);
  const idParam = getRouterParam(event, 'id');
  const alertId = parseInt(idParam || '0', 10);

  if (method !== 'POST') {
    throw createError({ statusCode: 405, message: 'Method Not Allowed' });
  }

  if (!alertId) {
    throw createError({ statusCode: 400, message: 'Invalid alert ID' });
  }

  const body = await readBody(event).catch(() => ({}));
  const comment = body?.comment ? String(body.comment).trim() : null;

  try {
    const alert = await prisma.alert.update({
      where: { id: alertId },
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
  } catch (error: any) {
    console.error(`[API] POST /api/alerts/${alertId}/ack error:`, error);
    throw createError({ statusCode: 500, message: 'Failed to acknowledge alert' });
  }
});
