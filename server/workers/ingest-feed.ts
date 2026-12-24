import process from 'node:process';
import { prisma } from '../lib/prisma';
import { parseNVDFeedResponse } from '../lib/nvd-parser';
import { parseCISAKEVFeed } from '../lib/cisa-kev-parser';

export async function runFeedIngestion(): Promise<{ added: number; updated: number }> {
  console.log('[WORKER-INGEST] Starting feed ingestion pipeline...');
  let added = 0;
  let updated = 0;
  const kevIds = new Set<string>();

  try {
    const nvdUrl = process.env.NVD_API_URL || 'https://services.nvd.nist.gov/rest/json/cves/2.0';
    const cisaUrl =
      process.env.CISA_KEV_URL ||
      'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';

    // 1. Fetch CISA KEV Feed
    console.log('[WORKER-INGEST] Fetching CISA Known Exploited Vulnerabilities...');
    const cisaRes = await fetch(cisaUrl);
    if (cisaRes.ok) {
      const cisaJson = await cisaRes.json();
      const kevList = parseCISAKEVFeed(cisaJson);

      console.log(`[WORKER-INGEST] Parsed ${kevList.length} CISA KEV entries`);

      for (const kev of kevList) {
        kevIds.add(kev.cveId);
        const existing = await prisma.vulnerability.findUnique({
          where: { cveId: kev.cveId },
        });

        if (existing) {
          await prisma.vulnerability.update({
            where: { cveId: kev.cveId },
            data: {
              isKnownExploited: true,
            },
          });
        }
      }
    }

    // 2. Fetch NVD Incremental Feed
    const lastSyncMeta = await prisma.feedMetadata.findUnique({
      where: { feedSource: 'nvd' },
    });

    const lastSync = lastSyncMeta?.lastSyncTime;
    let fetchUrl = nvdUrl;
    if (lastSync) {
      const isoDate = lastSync.toISOString();
      fetchUrl += `?lastModStartDate=${encodeURIComponent(isoDate)}`;
    }

    const nvdHeaders: Record<string, string> = {};
    if (process.env.NVD_API_KEY) {
      nvdHeaders['apiKey'] = process.env.NVD_API_KEY;
    }

    console.log(`[WORKER-INGEST] Fetching NVD CVE data from: ${fetchUrl}`);
    const nvdRes = await fetch(fetchUrl, { headers: nvdHeaders });

    if (nvdRes.ok) {
      const nvdJson = await nvdRes.json();
      const parsedItems = parseNVDFeedResponse(nvdJson);

      console.log(`[WORKER-INGEST] Parsed ${parsedItems.length} CVE items from NVD response`);

      for (const item of parsedItems) {
        const existing = await prisma.vulnerability.findUnique({
          where: { cveId: item.cveId },
        });

        const vulnData = {
          description: item.description,
          configurations: JSON.stringify(item.configurations),
          vulnStatus: item.vulnStatus,
          isKnownExploited: kevIds.has(item.cveId) ? true : undefined,
          feedSourceId: 'nvd',
          cvssScore: item.cvssScore,
          cvssVector: item.cvssVector,
          publishedDate: item.publishedDate,
          lastModifiedDate: item.lastModifiedDate,
          affectedProducts: JSON.stringify(item.affectedProducts),
          references: JSON.stringify(item.references),
        };

        if (existing) {
          await prisma.vulnerability.update({
            where: { cveId: item.cveId },
            data: vulnData,
          });
          updated++;
        } else {
          await prisma.vulnerability.create({
            data: {
              ...vulnData,
              cveId: item.cveId,
            },
          });
          added++;
        }
      }

      await prisma.feedMetadata.upsert({
        where: { feedSource: 'nvd' },
        update: {
          lastSyncTime: new Date(),
          lastSyncStatus: 'success',
          entriesAdded: added,
          entriesUpdated: updated,
          errorMessage: null,
        },
        create: {
          feedSource: 'nvd',
          lastSyncTime: new Date(),
          lastSyncStatus: 'success',
          entriesAdded: added,
          entriesUpdated: updated,
        },
      });
    }

    console.log(`[WORKER-INGEST] Ingestion completed successfully! Added: ${added}, Updated: ${updated}`);
    return { added, updated };
  } catch (error) {
    console.error('[WORKER-INGEST] Ingestion failed:', error);
    await prisma.feedMetadata.upsert({
      where: { feedSource: 'nvd' },
      update: {
        lastSyncStatus: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown ingestion error',
      },
      create: {
        feedSource: 'nvd',
        lastSyncTime: new Date(0),
        lastSyncStatus: 'failed',
        errorMessage: error instanceof Error ? error.message : 'Unknown ingestion error',
      },
    });
    throw error;
  }
}
