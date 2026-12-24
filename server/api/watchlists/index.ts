import type { WatchlistSummary } from '../../../shared/watchlist';
import { watchlistInput } from '../../lib/watchlist-input';
import { prisma } from '../../lib/prisma';
import { runRiskRecalculation } from '../../workers/risk-scorer';

// Helper to get or create default user in dev/mock mode
async function getOrCreateDevUser() {
  let user = await prisma.user.findFirst({
    where: { email: 'dev@example.com' },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: 'dev@example.com',
        name: 'Venn Dev User',
        githubId: 'dev-user-001',
        githubLogin: 'venndev',
        tier: 'pro',
      },
    });
  }

  return user;
}

export default defineEventHandler(async (event) => {
  const method = getMethod(event);
  const user = await getOrCreateDevUser();

  if (method === 'GET') {
    try {
      const rawWatchlists = await prisma.watchlist.findMany({
        where: { userId: user.id, archivedAt: null },
        include: {
          alerts: {
            where: { acknowledged: false, eligible: true },
            select: { severity: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const watchlists: WatchlistSummary[] = rawWatchlists.map((w) => {
        const products = JSON.parse(w.products || '[]');
        const criticalCount = w.alerts.filter((a) => a.severity === 'critical').length;
        const highCount = w.alerts.filter((a) => a.severity === 'high').length;
        const alertCount = w.alerts.length;

        return {
          id: w.id,
          name: w.name,
          description: w.description,
          products,
          reviewItems: JSON.parse(w.reviewItems),
          productCount: products.length,
          minCvssScore: w.minCvssScore,
          alertOnKevOnly: w.alertOnKevOnly,
          requirePoC: w.requirePoC,
          alertCount,
          criticalCount,
          highCount,
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
        };
      });

      return { data: watchlists };
    } catch (error) {
      console.error('[API] GET /api/watchlists error:', error);
      throw createError({ statusCode: 500, message: 'Failed to fetch watchlists' });
    }
  }

  if (method === 'POST') {
    const input = watchlistInput(await readBody(event));

    try {
      const watchlist = await prisma.watchlist.create({
        data: { ...input, userId: user.id, name: input.name!, products: input.products! },
      });

      // Async trigger risk recalculation to update alerts for this new watchlist
      runRiskRecalculation().catch((err) => console.error('[API] Async risk recalculation failed:', err));

      return {
        id: watchlist.id,
        name: watchlist.name,
        description: watchlist.description,
        products: JSON.parse(watchlist.products),
        minCvssScore: watchlist.minCvssScore,
        createdAt: watchlist.createdAt,
      };
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2002') {
        throw createError({ statusCode: 409, message: 'A watchlist with this name already exists.' });
      }
      console.error('[API] POST /api/watchlists error:', error);
      throw createError({ statusCode: 500, message: 'Failed to create watchlist' });
    }
  }

  throw createError({ statusCode: 405, message: 'Method Not Allowed' });
});
