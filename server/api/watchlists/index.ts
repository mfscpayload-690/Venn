import { PrismaClient } from '@prisma/client';
import { runRiskRecalculation } from '../../workers/risk-scorer';

const prisma = new PrismaClient();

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
        where: { userId: user.id },
        include: {
          alerts: {
            where: { acknowledged: false },
            select: { severity: true },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      const watchlists = rawWatchlists.map((w: any) => {
        const products = JSON.parse(w.products || '[]');
        const criticalCount = w.alerts.filter((a: any) => a.severity === 'critical').length;
        const highCount = w.alerts.filter((a: any) => a.severity === 'high').length;
        const alertCount = w.alerts.length;

        return {
          id: w.id,
          name: w.name,
          description: w.description,
          products,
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
    } catch (error: any) {
      console.error('[API] GET /api/watchlists error:', error);
      throw createError({ statusCode: 500, message: 'Failed to fetch watchlists' });
    }
  }

  if (method === 'POST') {
    const body = await readBody(event);

    if (!body || !body.name || !Array.isArray(body.products)) {
      throw createError({
        statusCode: 400,
        message: 'Watchlist name and products array are required',
      });
    }

    try {
      const watchlist = await prisma.watchlist.create({
        data: {
          userId: user.id,
          name: body.name.trim(),
          description: body.description ? body.description.trim() : null,
          minCvssScore: typeof body.minCvssScore === 'number' ? body.minCvssScore : 7.0,
          alertOnKevOnly: Boolean(body.alertOnKevOnly),
          requirePoC: Boolean(body.requirePoC),
          products: JSON.stringify(body.products),
        },
      });

      // Async trigger risk recalculation to update alerts for this new watchlist
      runRiskRecalculation().catch((err) =>
        console.error('[API] Async risk recalculation failed:', err)
      );

      return {
        id: watchlist.id,
        name: watchlist.name,
        description: watchlist.description,
        products: JSON.parse(watchlist.products),
        minCvssScore: watchlist.minCvssScore,
        createdAt: watchlist.createdAt,
      };
    } catch (error: any) {
      console.error('[API] POST /api/watchlists error:', error);
      throw createError({ statusCode: 500, message: 'Failed to create watchlist' });
    }
  }

  throw createError({ statusCode: 405, message: 'Method Not Allowed' });
});
