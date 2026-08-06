import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export default defineEventHandler(async (event) => {
  const query = getQuery(event);

  const search = typeof query.search === 'string' ? query.search.trim() : '';
  const severityParam = typeof query.severity === 'string' ? query.severity.trim() : '';
  const cvssMin = parseFloat(typeof query.cvssMin === 'string' ? query.cvssMin : '0');
  const isKnownExploited = query.isKnownExploited === 'true';

  const page = Math.max(1, parseInt(typeof query.page === 'string' ? query.page : '1', 10));
  const limit = Math.min(100, Math.max(1, parseInt(typeof query.limit === 'string' ? query.limit : '20', 10)));
  const skip = (page - 1) * limit;

  // Build Prisma query condition
  const whereCondition: any = {};

  if (search) {
    whereCondition.OR = [
      { cveId: { contains: search } },
      { description: { contains: search } },
      { summaryEn: { contains: search } },
    ];
  }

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
    const items = rawItems.map((v: any) => ({
      ...v,
      affectedProducts: JSON.parse(v.affectedProducts || '[]'),
      references: JSON.parse(v.references || '[]'),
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
  } catch (error: any) {
    console.error('[API] GET /api/vulnerabilities error:', error);
    throw createError({
      statusCode: 500,
      message: 'Failed to fetch vulnerabilities',
    });
  }
});
