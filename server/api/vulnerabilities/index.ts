import type { ProductItem } from '../../../shared/watchlist';
import type { Prisma } from '@prisma/client';
import { severityBands } from '../../../shared/severity';
import { prisma } from '../../lib/prisma';

export default defineEventHandler(async (event) => {
  const query = getQuery(event);

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const severity = query.severity ?? '';
  const rawMin = query.cvssMin ?? '0';
  if (
    typeof severity !== 'string' ||
    typeof rawMin !== 'string' ||
    !rawMin.trim() ||
    !Number.isFinite(Number(rawMin)) ||
    Number(rawMin) < 0 ||
    Number(rawMin) > 10
  ) {
    throw createError({ statusCode: 400, message: 'Invalid severity or minimum CVSS.' });
  }
  const cvssMin = Number(rawMin);
  const bands = severity
    ? severity.split(',').map((value) => {
        const key = value.trim().toLowerCase();
        if (!Object.hasOwn(severityBands, key)) {
          throw createError({ statusCode: 400, message: 'Invalid severity.' });
        }
        return { cvssScore: severityBands[key as keyof typeof severityBands] };
      })
    : [];
  const isKnownExploited = query.isKnownExploited === 'true';

  const page = Math.max(1, parseInt(typeof query.page === 'string' ? query.page : '1', 10));
  const limit = Math.min(
    100,
    Math.max(1, parseInt(typeof query.limit === 'string' ? query.limit : '20', 10))
  );
  const skip = (page - 1) * limit;

  // Build Prisma query condition
  const whereCondition: Prisma.VulnerabilityWhereInput = {};

  if (search) {
    whereCondition.OR = [
      { cveId: { contains: search } },
      { description: { contains: search } },
      { summaryEn: { contains: search } },
    ];
  }

  if (bands.length) whereCondition.AND = [{ OR: bands }];

  if (cvssMin > 0) {
    whereCondition.cvssScore = { gte: cvssMin };
  }

  if (isKnownExploited) {
    whereCondition.isKnownExploited = true;
  }

  try {
    const [rawItems, total] = await Promise.all([
      prisma.vulnerability.findMany({
        where: whereCondition,
        orderBy: [{ isKnownExploited: 'desc' }, { cvssScore: 'desc' }, { publishedDate: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.vulnerability.count({ where: whereCondition }),
    ]);

    // Parse JSON string fields for client consumption
    const items = rawItems.map((v) => ({
      ...v,
      affectedProducts: JSON.parse(v.affectedProducts || '[]') as ProductItem[],
      references: JSON.parse(v.references || '[]') as { url: string; type: string }[],
    }));

    return {
      data: items,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    console.error('[API] GET /api/vulnerabilities error:', error);
    throw createError({
      statusCode: 500,
      message: 'Failed to fetch vulnerabilities',
    });
  }
});
