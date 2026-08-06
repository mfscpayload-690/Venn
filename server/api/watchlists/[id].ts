import { PrismaClient } from '@prisma/client';
import { runRiskRecalculation } from '../../workers/risk-scorer';

const prisma = new PrismaClient();

export default defineEventHandler(async (event) => {
  const method = getMethod(event);
  const idParam = getRouterParam(event, 'id');
  const watchlistId = parseInt(idParam || '0', 10);

  if (!watchlistId) {
    throw createError({ statusCode: 400, message: 'Invalid watchlist ID' });
  }

  if (method === 'PUT') {
    const body = await readBody(event);

    try {
      const updated = await prisma.watchlist.update({
        where: { id: watchlistId },
        data: {
          name: body.name ? body.name.trim() : undefined,
          description: body.description !== undefined ? body.description : undefined,
          minCvssScore: typeof body.minCvssScore === 'number' ? body.minCvssScore : undefined,
          alertOnKevOnly: typeof body.alertOnKevOnly === 'boolean' ? body.alertOnKevOnly : undefined,
          products: Array.isArray(body.products) ? JSON.stringify(body.products) : undefined,
        },
      });

      runRiskRecalculation().catch((err) => console.error('[API] Async risk recalculation failed:', err));

      return {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        products: JSON.parse(updated.products),
        minCvssScore: updated.minCvssScore,
        updatedAt: updated.updatedAt,
      };
    } catch (error: any) {
      console.error(`[API] PUT /api/watchlists/${watchlistId} error:`, error);
      throw createError({ statusCode: 500, message: 'Failed to update watchlist' });
    }
  }

  if (method === 'DELETE') {
    try {
      await prisma.watchlist.delete({
        where: { id: watchlistId },
      });

      return { message: 'Watchlist deleted successfully' };
    } catch (error: any) {
      console.error(`[API] DELETE /api/watchlists/${watchlistId} error:`, error);
      throw createError({ statusCode: 500, message: 'Failed to delete watchlist' });
    }
  }

  throw createError({ statusCode: 405, message: 'Method Not Allowed' });
});
