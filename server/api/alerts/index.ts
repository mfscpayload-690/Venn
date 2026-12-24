import { requireOwner } from '../../lib/owner';
import type { RiskEvidence } from '../../../shared/risk';
import type { ProductItem } from '../../../shared/watchlist';
import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma';

export default defineEventHandler(async (event) => {
  const user = await requireOwner(event);
  const query = getQuery(event);

  const acknowledgedParam = query.acknowledged;
  const severityParam = typeof query.severity === 'string' ? query.severity.trim() : '';
  const watchlistIdParam = parseInt(typeof query.watchlistId === 'string' ? query.watchlistId : '0', 10);

  const page = Math.max(1, parseInt(typeof query.page === 'string' ? query.page : '1', 10));
  const limit = Math.min(
    100,
    Math.max(1, parseInt(typeof query.limit === 'string' ? query.limit : '50', 10))
  );
  const skip = (page - 1) * limit;

  const whereCondition: Prisma.AlertWhereInput = { userId: user.id, watchlist: { userId: user.id } };

  if (acknowledgedParam !== undefined) {
    whereCondition.acknowledged = acknowledgedParam === 'true';
  } else {
    // Default to unacknowledged alerts
    whereCondition.acknowledged = false;
  }

  if (!whereCondition.acknowledged) {
    whereCondition.eligible = true;
    whereCondition.watchlist = { userId: user.id, archivedAt: null };
  }

  if (severityParam) {
    const severities = severityParam.split(',').map((s) => s.trim().toLowerCase());
    whereCondition.severity = { in: severities };
  }

  if (watchlistIdParam > 0) {
    whereCondition.watchlistId = watchlistIdParam;
  }

  try {
    const [rawAlerts, total] = await Promise.all([
      prisma.alert.findMany({
        where: whereCondition,
        include: {
          vulnerability: true,
          watchlist: true,
        },
        orderBy: [{ riskScore: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.alert.count({ where: whereCondition }),
    ]);

    const alerts = rawAlerts.map((a) => ({
      id: a.id,
      riskScore: a.riskScore,
      evidence: a.riskEvidence ? (JSON.parse(a.riskEvidence) as RiskEvidence) : null,
      severity: a.severity,
      acknowledged: a.acknowledged,
      acknowledgedAt: a.acknowledgedAt,
      comment: a.comment,
      createdAt: a.createdAt,
      watchlist: {
        id: a.watchlist.id,
        name: a.watchlist.name,
      },
      vulnerability: {
        id: a.vulnerability.id,
        cveId: a.vulnerability.cveId,
        description: a.vulnerability.description,
        cvssScore: a.vulnerability.cvssScore,
        cvssVector: a.vulnerability.cvssVector,
        publishedDate: a.vulnerability.publishedDate,
        isKnownExploited: a.vulnerability.isKnownExploited,
        exploitMaturity: a.vulnerability.exploitMaturity,
        pocUrl: a.vulnerability.pocUrl,
        affectedProducts: JSON.parse(a.vulnerability.affectedProducts || '[]') as ProductItem[],
        references: JSON.parse(a.vulnerability.references || '[]') as { url: string; type: string }[],
        remediationGuidance: a.vulnerability.remediationGuidance,
      },
    }));

    return {
      data: alerts,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error('[API] GET /api/alerts error:', error);
    throw createError({ statusCode: 500, message: 'Failed to fetch alerts' });
  }
});
