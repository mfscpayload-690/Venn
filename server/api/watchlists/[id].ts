import { requireOwner } from '../../lib/owner';
import type { Watchlist } from '../../../shared/watchlist';
import { watchlistInput } from '../../lib/watchlist-input';
import { prisma } from '../../lib/prisma';
import { runRiskRecalculation } from '../../workers/risk-scorer';

export default defineEventHandler(async (event) => {
  const user = await requireOwner(event);
  const method = getMethod(event);
  const idParam = getRouterParam(event, 'id');
  const watchlistId = Number(idParam);

  if (!Number.isSafeInteger(watchlistId) || watchlistId < 1 || !/^\d+$/.test(idParam ?? '')) {
    throw createError({ statusCode: 400, message: 'Invalid watchlist ID' });
  }

  if (method === 'GET') {
    try {
      const watchlist = await prisma.watchlist.findUnique({
        where: { id: watchlistId, userId: user.id, archivedAt: null },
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
      } satisfies Watchlist & { createdAt: Date; updatedAt: Date };
    } catch (error) {
      if (error instanceof Error && 'statusCode' in error && error.statusCode) throw error;
      console.error(`[API] GET /api/watchlists/${watchlistId} error:`, error);
      throw createError({ statusCode: 500, message: 'Failed to fetch watchlist' });
    }
  }

  if (method === 'PUT') {
    const input = watchlistInput(await readBody(event), true);

    try {
      const updated = await prisma.watchlist.update({
        where: { id: watchlistId, userId: user.id, archivedAt: null },
        data: input,
      });

      runRiskRecalculation(user.id).catch((err) =>
        console.error('[API] Async risk recalculation failed:', err)
      );

      return {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        products: JSON.parse(updated.products),
        minCvssScore: updated.minCvssScore,
        updatedAt: updated.updatedAt,
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2002') {
        throw createError({ statusCode: 409, message: 'A watchlist with this name already exists.' });
      }
      if (error instanceof Error && 'code' in error && error.code === 'P2025')
        throw createError({ statusCode: 404, message: 'Watchlist not found' });
      console.error(`[API] PUT /api/watchlists/${watchlistId} error:`, error);
      throw createError({ statusCode: 500, message: 'Failed to update watchlist' });
    }
  }

  if (method === 'DELETE') {
    try {
      await prisma.watchlist.update({
        data: { archivedAt: new Date() },
        where: { id: watchlistId, userId: user.id, archivedAt: null },
      });

      return { message: 'Watchlist archived successfully' };
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2025')
        throw createError({ statusCode: 404, message: 'Watchlist not found' });
      console.error(`[API] DELETE /api/watchlists/${watchlistId} error:`, error);
      throw createError({ statusCode: 500, message: 'Failed to archive watchlist' });
    }
  }

  throw createError({ statusCode: 405, message: 'Method Not Allowed' });
});
