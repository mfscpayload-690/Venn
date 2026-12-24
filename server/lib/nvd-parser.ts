import { flattenProducts, type Configuration, type ProductItem } from './cpe-utils';

export interface ParsedCVEItem {
  cveId: string;
  description: string;
  cvssScore: number | null;
  cvssVector: string | null;
  publishedDate: Date | null;
  lastModifiedDate: Date | null;
  configurations: Configuration[];
  vulnStatus: string | null;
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
        'cvssMetricV40' | 'cvssMetricV31' | 'cvssMetricV30' | 'cvssMetricV2',
        { cvssData?: { baseScore: number; vectorString?: string } }[]
      >
    >;
    configurations?: Configuration[];
    vulnStatus?: string;
    references?: { url: string; tags?: string[] }[];
  };
}

function parseDate(value?: string) {
  if (!value) return null;
  const date = new Date(value.includes('T') && !/(Z|[+-]\d\d:\d\d)$/i.test(value) ? value + 'Z' : value);
  return Number.isFinite(date.getTime()) ? date : null;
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

  const metrics = cve.metrics;
  const selected = [
    metrics?.cvssMetricV31,
    metrics?.cvssMetricV30,
    metrics?.cvssMetricV40,
    metrics?.cvssMetricV2,
  ]
    .flatMap((group) => group ?? [])
    .map((m) => m.cvssData)
    .find((m) => m && Number.isFinite(m.baseScore) && m.baseScore >= 0 && m.baseScore <= 10);
  const cvssScore = selected?.baseScore ?? null;
  const cvssVector = selected?.vectorString ?? null;
  const configurations = cve.configurations ?? [];
  const publishedDate = parseDate(cve.published);
  const lastModifiedDate = parseDate(cve.lastModified);

  // Extract references
  const references = (cve.references || []).flatMap((ref) => {
    const tags = ref.tags || [];
    const types: string[] = [];
    if (tags.includes('Patch')) types.push('patch');
    if (tags.includes('Exploit')) types.push('exploit');
    if (!types.length) types.push('reference');
    return types.map((type) => ({ url: ref.url, type }));
  });

  return {
    cveId,
    description,
    cvssScore,
    cvssVector,
    publishedDate,
    lastModifiedDate,
    affectedProducts: flattenProducts(configurations),
    configurations,
    vulnStatus: cve.vulnStatus ?? null,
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
