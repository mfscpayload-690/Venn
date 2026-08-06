import { describe, it, expect } from 'vitest';
import { calculateRiskScore } from '../../server/lib/risk-engine';

describe('Contextual Risk Scoring Engine', () => {
  it('calculates baseline CVSS score for unmatched stack', () => {
    const vuln = {
      cvssScore: 7.5,
      isKnownExploited: false,
      exploitMaturity: 'UNPROVEN',
      publishedDate: new Date().toISOString(),
      affectedProducts: [{ vendor: 'apache', product: 'httpd', version: '2.4' }],
    };
    const watchlist = {
      products: [],
    };

    const result = calculateRiskScore(vuln, watchlist);
    // Unmonitored product gets 0.5 relevance multiplier
    expect(result.score).toBeLessThanOrEqual(7.5);
    expect(result.severity).toBe('medium');
  });

  it('applies CISA KEV boost and active exploitation boost', () => {
    const vuln = {
      cvssScore: 7.0,
      isKnownExploited: true, // 1.3 boost
      exploitMaturity: 'ACTIVE_EXPLOITATION', // 1.5 boost
      publishedDate: new Date().toISOString(), // 1.2 recency boost (<7d)
      affectedProducts: [{ vendor: 'postgresql', product: 'postgresql', version: '14.1' }],
    };
    const watchlist = {
      products: [{ vendor: 'postgresql', product: 'postgresql', versions: ['14.*'] }], // 1.0 relevance
    };

    const result = calculateRiskScore(vuln, watchlist);
    // 7.0 * 1.3 * 1.5 * 1.2 * 1.0 * 1.0 = 16.38 -> capped at 10.0 (critical)
    expect(result.score).toBe(10.0);
    expect(result.severity).toBe('critical');
  });

  it('applies vendor patch reduction when fix is available', () => {
    const vuln = {
      cvssScore: 8.0,
      isKnownExploited: false,
      publishedDate: '2024-01-01',
      affectedProducts: [{ vendor: 'nginx', product: 'nginx', version: '1.24.0' }],
      references: [{ url: 'https://nginx.org/patch/123', type: 'vendor_fix' }], // 0.85 reduction
    };
    const watchlist = {
      products: [{ vendor: 'nginx', product: 'nginx', versions: ['1.24.0'] }],
    };

    const result = calculateRiskScore(vuln, watchlist);
    expect(result.factors.patchReduction).toBe(0.85);
  });
});
