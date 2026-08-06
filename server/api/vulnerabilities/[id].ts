import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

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
      affectedProducts: JSON.parse(vuln.affectedProducts || '[]'),
      references: JSON.parse(vuln.references || '[]'),
    };
  } catch (error: any) {
    if (error.statusCode) throw error;
    console.error(`[API] GET /api/vulnerabilities/${cveId} error:`, error);
    throw createError({ statusCode: 500, message: 'Failed to retrieve vulnerability detail' });
  }
});
