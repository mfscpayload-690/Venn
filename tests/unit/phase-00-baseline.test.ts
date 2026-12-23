import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseCISAKEVFeed } from '../../server/lib/cisa-kev-parser';
import { parseNVDFeedResponse } from '../../server/lib/nvd-parser';
import { calculateRiskScore } from '../../server/lib/risk-engine';

// Reduced seed-derived examples, not a live advisory or evidence of a successful sync.
const cveId = 'CVE-2024-3094';
const nvdPage = {
  startIndex: 0,
  resultsPerPage: 1,
  totalResults: 2,
  vulnerabilities: [
    {
      cve: {
        id: cveId,
        published: '2024-03-29T00:00:00Z',
        lastModified: '2024-04-02T00:00:00Z',
        descriptions: [{ lang: 'en', value: 'XZ fixture' }],
        metrics: { cvssMetricV31: [{ cvssData: { baseScore: 10 } }] },
        configurations: [
          {
            nodes: [
              {
                cpeMatch: ['5.6.0', '5.6.1'].map((version) => ({
                  vulnerable: true,
                  criteria: `cpe:2.3:a:tukaani:xz:${version}:*:*:*:*:*:*:*`,
                })),
              },
            ],
          },
        ],
        references: [{ url: 'https://example.org/fix', tags: ['Patch'] }],
      },
    },
  ],
};

const kevCatalog = {
  vulnerabilities: [
    {
      cveID: cveId,
      vendorProject: 'Tukaani',
      product: 'XZ',
      dateAdded: '2024-04-03',
      dueDate: '2024-04-24',
      requiredAction: 'Review the vendor guidance',
    },
  ],
};

describe('Phase 0 offline fixtures', () => {
  afterEach(() => vi.useRealTimers());

  it('parses one NVD page and keeps the affected versions and patch reference', () => {
    const records = parseNVDFeedResponse(nvdPage);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      cveId,
      cvssScore: 10,
      affectedProducts: [
        { vendor: 'tukaani', product: 'xz', version: '5.6.0' },
        { vendor: 'tukaani', product: 'xz', version: '5.6.1' },
      ],
      references: [{ url: 'https://example.org/fix', type: 'vendor_fix' }],
    });
  });

  it('maps the KEV identifier and dates independently of NVD', () => {
    expect(parseCISAKEVFeed(kevCatalog)).toMatchObject([
      {
        cveId,
        dateAdded: new Date('2024-04-03T00:00:00Z'),
        dueDate: new Date('2024-04-24T00:00:00Z'),
        requiredAction: 'Review the vendor guidance',
      },
    ]);
  });

  it('characterizes RISK-01 until Phase 3 excludes unrelated products', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-23T00:00:00Z'));
    const [record] = parseNVDFeedResponse(nvdPage);
    if (!record) throw new Error('Missing NVD fixture');
    const result = calculateRiskScore(
      {
        ...record,
        isKnownExploited: true,
        exploitMaturity: 'ACTIVE_EXPLOITATION',
      },
      {
        products: [{ vendor: 'postgresql', product: 'postgresql', versions: ['14.*'] }],
      }
    );

    // Observed false positive. Replace with an exclusion assertion when RISK-01 ships.
    expect(result.factors.relevanceMultiplier).toBe(0.5);
    expect(result.score).toBe(7.46);
  });
});
