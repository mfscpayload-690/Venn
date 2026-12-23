import type { ProductItem } from './cpe-utils';
import { parseCPE23, deduplicateProducts } from './cpe-utils';

export interface ParsedCVEItem {
  cveId: string;
  description: string;
  cvssScore: number;
  cvssVector: string | null;
  publishedDate: Date;
  lastModifiedDate: Date;
  affectedProducts: ProductItem[];
  references: Array<{ url: string; type: string }>;
}

interface NvdRecord {
  cve?: {
    id: string;
    published?: string;
    lastModified?: string;
    descriptions?: { lang: string; value: string }[];
    metrics?: Partial<
      Record<
        'cvssMetricV31' | 'cvssMetricV30' | 'cvssMetricV2',
        { cvssData?: { baseScore: number; vectorString?: string } }[]
      >
    >;
    configurations?: {
      nodes?: { negate?: boolean; cpeMatch?: { vulnerable?: boolean; criteria: string }[] }[];
    }[];
    references?: { url: string; tags?: string[] }[];
  };
}

export function parseNVDItem(item: NvdRecord): ParsedCVEItem | null {
  if (!item || !item.cve || !item.cve.id) {
    return null;
  }

  const cve = item.cve;
  const cveId = cve.id;
  const description =
    cve.descriptions?.find((d) => d.lang === 'en')?.value ||
    cve.descriptions?.[0]?.value ||
    'No description available';

  // CVSS metric extraction (prefer v31, fallback to v30, v2)
  const metrics = cve.metrics || {};
  const cvssV31 = metrics.cvssMetricV31?.[0]?.cvssData;
  const cvssV30 = metrics.cvssMetricV30?.[0]?.cvssData;
  const cvssV2 = metrics.cvssMetricV2?.[0]?.cvssData;

  const cvssScore = cvssV31?.baseScore ?? cvssV30?.baseScore ?? cvssV2?.baseScore ?? 0.0;
  const cvssVector = cvssV31?.vectorString ?? cvssV30?.vectorString ?? cvssV2?.vectorString ?? null;

  const publishedDate = new Date(cve.published || Date.now());
  const lastModifiedDate = new Date(cve.lastModified || Date.now());

  // Extract affected products from CPE configurations
  const rawProducts: ProductItem[] = [];
  const configs = cve.configurations || [];

  for (const config of configs) {
    const nodes = config.nodes || [];
    for (const node of nodes) {
      if (node.negate) continue;
      const cpeMatches = node.cpeMatch || [];
      for (const match of cpeMatches) {
        if (match.vulnerable === false) continue;
        const parsed = parseCPE23(match.criteria);
        if (parsed) {
          rawProducts.push({
            vendor: parsed.vendor,
            product: parsed.product,
            version: parsed.version,
            type: parsed.part,
          });
        }
      }
    }
  }

  // Extract references
  const references: Array<{ url: string; type: string }> = (cve.references || []).map((ref) => {
    const tags = ref.tags || [];
    let type = 'reference';
    if (tags.includes('Patch') || tags.includes('Vendor Advisory')) {
      type = 'vendor_fix';
    } else if (tags.includes('Exploit')) {
      type = 'exploit';
    }
    return {
      url: ref.url,
      type,
    };
  });

  return {
    cveId,
    description,
    cvssScore,
    cvssVector,
    publishedDate,
    lastModifiedDate,
    affectedProducts: deduplicateProducts(rawProducts),
    references,
  };
}

export function parseNVDFeedResponse(jsonResponse: { vulnerabilities?: NvdRecord[] }): ParsedCVEItem[] {
  const vulnerabilities = jsonResponse?.vulnerabilities || [];
  const results: ParsedCVEItem[] = [];

  for (const item of vulnerabilities) {
    const parsed = parseNVDItem(item);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}
