import type { ProductItem } from '../../../shared/watchlist';
import { prisma } from '../../lib/prisma';

export default defineEventHandler(async (event) => {
  const cveId = getRouterParam(event, 'id');

  if (!cveId) {
    throw createError({ statusCode: 400, message: 'CVE ID parameter is required' });
  }

  try {
    const vuln = await prisma.vulnerability.findUnique({
      where: { cveId },
    });

    if (!vuln) {
      throw createError({ statusCode: 404, message: `Vulnerability ${cveId} not found` });
    }

    return {
      ...vuln,
      affectedProducts: JSON.parse(vuln.affectedProducts || '[]') as ProductItem[],
      references: JSON.parse(vuln.references || '[]') as { url: string; type: string }[],
    };
  } catch (error) {
    if (error instanceof Error && 'statusCode' in error && error.statusCode) throw error;
    console.error(`[API] GET /api/vulnerabilities/${cveId} error:`, error);
    throw createError({ statusCode: 500, message: 'Failed to retrieve vulnerability detail' });
  }
});
