import type { ProductItem } from '../../shared/watchlist';
import { prisma } from '../lib/prisma';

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

export default defineEventHandler(async () => {
  try {
    const user = await getOrCreateDevUser();

    // Fetch unacknowledged alerts for summary counts
    const unackAlerts = await prisma.alert.findMany({
      where: { userId: user.id, acknowledged: false, eligible: true, watchlist: { archivedAt: null } },
      include: {
        vulnerability: true,
        watchlist: { select: { name: true } },
      },
    });

    const criticalCount = unackAlerts.filter((a) => a.severity === 'critical').length;
    const highCount = unackAlerts.filter((a) => a.severity === 'high').length;
    const mediumCount = unackAlerts.filter((a) => a.severity === 'medium').length;
    const lowCount = unackAlerts.filter((a) => a.severity === 'low').length;
    const activeExploitCount = unackAlerts.filter((a) => a.vulnerability.isKnownExploited).length;

    // Fetch latest risk snapshot for 7d trend
    const latestSnapshot = await prisma.riskSnapshot.findFirst({
      where: { userId: user.id },
      orderBy: { snapshotDate: 'desc' },
    });

    const watchlistsCount = await prisma.watchlist.count({
      where: { userId: user.id, archivedAt: null },
    });

    // Recent top alerts
    const recentAlerts = unackAlerts
      .sort((a, b) => b.riskScore - a.riskScore)
      .slice(0, 5)
      .map((a) => ({
        id: a.id,
        cveId: a.vulnerability.cveId,
        riskScore: a.riskScore,
        severity: a.severity,
        isKnownExploited: a.vulnerability.isKnownExploited,
        watchlistName: a.watchlist.name,
        publishedDate: a.vulnerability.publishedDate,
        createdAt: a.createdAt,
      }));

    // Top critical vulnerabilities
    const topVulnerabilities = await prisma.vulnerability.findMany({
      where: {
        cvssScore: { gte: 7.0 },
      },
      orderBy: [{ isKnownExploited: 'desc' }, { cvssScore: 'desc' }],
      take: 5,
    });

    const formattedTopVulns = topVulnerabilities.map((v) => ({
      id: v.id,
      cveId: v.cveId,
      description: v.description,
      cvssScore: v.cvssScore,
      isKnownExploited: v.isKnownExploited,
      exploitMaturity: v.exploitMaturity,
      publishedDate: v.publishedDate,
      affectedProducts: JSON.parse(v.affectedProducts || '[]') as ProductItem[],
    }));

    return {
      summary: {
        criticalCount,
        highCount,
        mediumCount,
        lowCount,
        activeExploitCount,
        watchlistsCount,
        trend7d: latestSnapshot?.trend7d ?? 0.0,
      },
      recentAlerts,
      topVulnerabilities: formattedTopVulns,
    };
  } catch (error) {
    console.error('[API] GET /api/dashboard error:', error);
    throw createError({ statusCode: 500, message: 'Failed to load dashboard metrics' });
  }
});
