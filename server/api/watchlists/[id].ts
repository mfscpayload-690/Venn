import { prisma } from '../../lib/prisma';
import { runRiskRecalculation } from '../../workers/risk-scorer';

export default defineEventHandler(async (event) => {
  const method = getMethod(event);
  const idParam = getRouterParam(event, 'id');
  const watchlistId = parseInt(idParam || '0', 10);

  if (!watchlistId) {
    throw createError({ statusCode: 400, message: 'Invalid watchlist ID' });
  }

  if (method === 'GET') {
    try {
      const watchlist = await prisma.watchlist.findUnique({
        where: { id: watchlistId },
      });

      if (!watchlist) {
        throw createError({ statusCode: 404, message: 'Watchlist not found' });
      }

      return {
        id: watchlist.id,
        name: watchlist.name,
        description: watchlist.description,
        products: JSON.parse(watchlist.products || '[]'),
        minCvssScore: watchlist.minCvssScore,
        alertOnKevOnly: watchlist.alertOnKevOnly,
        requirePoC: watchlist.requirePoC,
        createdAt: watchlist.createdAt,
        updatedAt: watchlist.updatedAt,
      };
    } catch (error: any) {
      if (error.statusCode) throw error;
      console.error(`[API] GET /api/watchlists/${watchlistId} error:`, error);
      throw createError({ statusCode: 500, message: 'Failed to fetch watchlist' });
    }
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
