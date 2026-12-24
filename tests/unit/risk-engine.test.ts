import { describe, expect, it } from 'vitest';
import {
  calculateRiskScore,
  type VulnerabilityInput,
  type WatchlistInput,
} from '../../server/lib/risk-engine';
import { scoreFromFactors } from '../../shared/risk';
import { parseNVDItem } from '../../server/lib/nvd-parser';
import { parseCPE23, type Configuration, type Criterion } from '../../server/lib/cpe-utils';

const now = new Date('2026-06-30T00:00:00Z');
const pg = { vendor: 'postgresql', product: 'postgresql', version: '14.8' };
const base = { affectedProducts: [pg], cvssScore: 8, publishedDate: null };
const score = (v: Partial<VulnerabilityInput> = {}, w: Partial<WatchlistInput> = {}) =>
  calculateRiskScore({ ...base, ...v }, { products: [pg], ...w }, now);
const target = { criteria: 'cpe:2.3:a:postgresql:postgresql:*:*:*:*:*:*:*:*', vulnerable: true };
const platform = { criteria: 'cpe:2.3:o:canonical:ubuntu_linux:22.04:*:*:*:*:*:*:*', vulnerable: false };
const os = { vendor: 'canonical', product: 'ubuntu_linux', version: '22.04' };
function fromFeed(configurations: Configuration[], watch = [pg]) {
  const parsed = parseNVDItem({
    cve: { id: 'CVE-TEST', configurations, metrics: { cvssMetricV31: [{ cvssData: { baseScore: 8 } }] } },
  });
  if (!parsed) throw new Error('Fixture was dropped');
  return score(
    {
      ...parsed,
      configurations: JSON.stringify(parsed.configurations),
      affectedProducts: JSON.stringify(parsed.affectedProducts),
    },
    { products: watch }
  );
}
function range(bounds: Partial<Criterion>, version = '14.8') {
  return fromFeed(
    [{ nodes: [{ operator: 'OR', cpeMatch: [{ ...target, ...bounds }] }] }],
    [{ ...pg, version }]
  ).status;
}

describe('applicability', () => {
  it.each([
    ['empty watchlist', [], 'excluded'],
    ['different product', [{ ...pg, product: 'other' }], 'excluded'],
    ['different vendor', [{ ...pg, vendor: 'other' }], 'excluded'],
    ['wrong version', [{ ...pg, version: '14.9' }], 'excluded'],
    ['no version', [{ vendor: 'postgres', product: 'postgres' }], 'review'],
    ['alias', [{ ...pg, vendor: 'pg' }], 'eligible'],
    ['all versions', [{ ...pg, version: '*' }], 'eligible'],
    ['series', [{ ...pg, version: '14.*' }], 'eligible'],
    ['multiple versions', [{ ...pg, versions: ['15', '14.8'] }], 'eligible'],
    ['explicit foreign part', [{ ...pg, type: 'o' }], 'excluded'],
  ] as [string, WatchlistInput['products'], string][])('%s at zero minimum', (_, products, status) => {
    expect(score({ affectedProducts: [{ ...pg, type: 'a' }] }, { products, minCvssScore: 0 }).status).toBe(
      status
    );
  });
  it('does not mistake 140 for 14', () => {
    expect(
      score({ affectedProducts: [{ ...pg, version: '140.1' }] }, { products: [{ ...pg, version: '14.*' }] })
        .status
    ).toBe('excluded');
  });
  it('preserves escaped separators and backslashes', () => {
    expect(parseCPE23(String.raw`cpe:2.3:a:a\:b:c\\d:1.2:*:*:*:*:*:*:*`)).toMatchObject({
      vendor: 'a:b',
      product: 'c\\d',
      version: '1.2',
    });
  });
  it('rejects truncated names', () => expect(parseCPE23('cpe:2.3:a:v:p:1')).toBeNull());
  it.each([
    [{ versionStartIncluding: '14.8' }, 'eligible'],
    [{ versionEndIncluding: '14.8' }, 'eligible'],
    [{ versionStartExcluding: '14.8' }, 'excluded'],
    [{ versionEndExcluding: '14.8' }, 'excluded'],
    [{ versionEndExcluding: '14.10' }, 'eligible'],
    [{ versionStartIncluding: '14.10' }, 'excluded'],
    [{ versionStartIncluding: '14.1', versionEndExcluding: '15' }, 'eligible'],
    [{ versionStartIncluding: '15', versionEndExcluding: '14' }, 'review'],
    [{ versionEndIncluding: '14.8-beta' }, 'review'],
  ] as [Partial<Criterion>, string][])('checks %j', (bounds, status) => expect(range(bounds)).toBe(status));
  it('intersects watched series with release ranges', () => {
    expect(range({ versionStartIncluding: '15' }, '14.*')).toBe('excluded');
    expect(range({ versionEndExcluding: '14' }, '14.*')).toBe('excluded');
    expect(range({ versionStartIncluding: '14.9' }, '14.*')).toBe('eligible');
  });
  const compound: Configuration = {
    operator: 'AND',
    nodes: [{ cpeMatch: [target] }, { cpeMatch: [platform] }],
  };
  it('requires platform evidence', () => expect(fromFeed([compound]).status).toBe('review'));
  it('accepts confirmed platform evidence', () =>
    expect(fromFeed([compound], [pg, os]).status).toBe('eligible'));
  it('does not alert on platform alone', () => expect(fromFeed([compound], [os]).status).toBe('excluded'));
  it('keeps nested alternatives independent', () => {
    expect(fromFeed([{ children: [compound, { cpeMatch: [target] }] }]).status).toBe('eligible');
  });
  it('does not treat a negated platform as positive evidence', () => {
    const config = {
      operator: 'AND',
      nodes: [{ cpeMatch: [target] }, { negate: true, cpeMatch: [platform] }],
    };
    expect(fromFeed([config], [pg, os]).status).toBe('excluded');
    expect(fromFeed([config]).status).toBe('review');
  });
  it('requires review for an untracked edition', () => {
    expect(range({ criteria: 'cpe:2.3:a:postgresql:postgresql:*:*:custom:*:*:*:*:*' })).toBe('review');
  });
  it('preserves disjoint ranges', () => {
    const configurations = [
      {
        cpeMatch: [
          { ...target, versionEndIncluding: '14.5' },
          { ...target, versionStartIncluding: '14.9' },
        ],
      },
    ];
    expect(fromFeed(configurations).status).toBe('excluded');
    expect(parseNVDItem({ cve: { id: 'test', configurations } })?.affectedProducts).toHaveLength(2);
  });
});

describe('evidence and scoring', () => {
  it.each([
    [{ vulnStatus: 'Rejected' }, {}, 'excluded'],
    [{ affectedProducts: [] }, {}, 'review'],
    [{ cvssScore: null }, {}, 'review'],
    [{ cvssScore: 0 }, { minCvssScore: 0 }, 'eligible'],
    [{ cvssScore: 6.9, isKnownExploited: true }, { minCvssScore: 7 }, 'excluded'],
    [{ cvssScore: 7, publishedDate: '2020-01-01' }, { minCvssScore: 7 }, 'eligible'],
    [{}, { alertOnKevOnly: true }, 'excluded'],
    [{ isKnownExploited: true }, { alertOnKevOnly: true }, 'eligible'],
    [{}, { requirePoC: true }, 'excluded'],
    [{ exploitMaturity: 'POC_AVAILABLE' }, { requirePoC: true }, 'eligible'],
    [{ pocUrl: 'https://example.org/poc' }, { requirePoC: true }, 'eligible'],
    [{ references: [{ type: 'exploit', url: 'https://example.org' }] }, { requirePoC: true }, 'eligible'],
    [
      { isKnownExploited: true, exploitMaturity: 'ACTIVE_EXPLOITATION' },
      { alertOnKevOnly: true, requirePoC: true },
      'excluded',
    ],
    [{ exploitMaturity: 'FUNCTIONAL' }, { alertOnKevOnly: true, requirePoC: true }, 'excluded'],
    [
      { isKnownExploited: true, exploitMaturity: 'FUNCTIONAL' },
      { alertOnKevOnly: true, requirePoC: true },
      'eligible',
    ],
  ] as [Partial<VulnerabilityInput>, Partial<WatchlistInput>, string][])('%j with %j', (v, w, status) => {
    expect(score(v, w).status).toBe(status);
  });
  it('does not invent metrics or dates', () => {
    expect(parseNVDItem({ cve: { id: 'test', published: 'bad' } })).toMatchObject({
      cvssScore: null,
      publishedDate: null,
      lastModifiedDate: null,
    });
  });
  it('does not count KEV-derived maturity twice', () => {
    expect(
      score({ cvssScore: 7, isKnownExploited: true, exploitMaturity: 'ACTIVE_EXPLOITATION' })
    ).toMatchObject({ score: 9.1, evidence: { factors: { kevBoost: 1.3, pocBoost: 1 } } });
  });
  it('distinguishes a vendor advisory from a verified fix', () => {
    const parsed = parseNVDItem({
      cve: { id: 'test', references: [{ url: 'https://example.org/patch', tags: ['Vendor Advisory'] }] },
    });
    expect(score({ references: parsed?.references }).score).toBe(8);
    expect(score({ references: [{ url: 'https://example.org/fix', type: 'patch' }] }).score).toBe(6.8);
  });
  it.each([
    [0, 1.2],
    [7, 1.2],
    [8, 1.1],
    [30, 1.1],
    [31, 1],
    [180, 1],
    [181, 0.9],
    [-1, 1],
  ])('age %d days', (days, boost) => {
    expect(score({ publishedDate: new Date(now.getTime() - days * 86400000) })).toMatchObject({
      evidence: { factors: { recencyBoost: boost } },
    });
  });
  it('replays a capped score from serialized evidence', () => {
    const result = score({ isKnownExploited: true, exploitMaturity: 'FUNCTIONAL', publishedDate: now });
    if (result.status !== 'eligible') throw new Error('Missing eligible result');
    const saved = JSON.parse(JSON.stringify(result.evidence));
    expect(saved.algorithm).toBe('venn-3.0');
    expect(scoreFromFactors(saved.factors)).toBe(result.score);
    expect(result.score).toBe(10);
    expect(result.severity).toBe('critical');
  });
});

describe('uncertainty and evidence boundaries', () => {
  it('handles OpenSSH vendor aliases without merging all OpenBSD products', () => {
    const products = [{ vendor: 'openssh', product: 'openssh', version: '9.7p1' }];
    expect(score({ affectedProducts: [{ ...products[0]!, vendor: 'openbsd' }] }, { products }).status).toBe(
      'eligible'
    );
    expect(
      score(
        { affectedProducts: [{ ...pg, vendor: 'openbsd' }] },
        { products: [{ ...pg, vendor: 'openssh' }] }
      ).status
    ).toBe('excluded');
  });
  it('does not silently merge package punctuation or compare different editions', () => {
    expect(score({ affectedProducts: [{ ...pg, product: 'postgre_sql' }] }).status).toBe('excluded');
    expect(score({ affectedProducts: [{ ...pg, restricted: true }] }).status).toBe('review');
  });
  it('requires reingestion for legacy NVD records without their original conditions', () => {
    expect(score({ feedSourceId: 'nvd' }).status).toBe('review');
  });
  it('distinguishes a CVSS 4 result from a missing rating', () => {
    const record = parseNVDItem({
      cve: { id: 'test', metrics: { cvssMetricV40: [{ cvssData: { baseScore: 0 } }] } },
    });
    expect(record?.cvssScore).toBe(0);
  });
  it('keeps a valid UTC feed timestamp and both patch and exploit tags', () => {
    const parsed = parseNVDItem({
      cve: {
        id: 'test',
        published: '2026-06-29T00:00:00.000',
        references: [{ url: 'https://example.org/fix', tags: ['Patch', 'Exploit'] }],
      },
    });
    expect(parsed?.publishedDate?.toISOString()).toBe('2026-06-29T00:00:00.000Z');
    expect(score({ references: parsed?.references }, { requirePoC: true })).toMatchObject({
      evidence: { factors: { patchReduction: 0.85, pocBoost: 1.15 } },
    });
  });
  it('uses a separate PoC multiplier only for independently supported PoC evidence', () => {
    expect(score({ exploitMaturity: 'PROOF_OF_CONCEPT', isKnownExploited: true })).toMatchObject({
      evidence: { factors: { pocBoost: 1.1 } },
    });
    expect(score({ exploitMaturity: 'ACTIVE_EXPLOITATION' })).toMatchObject({
      evidence: { factors: { pocBoost: 1.5 } },
    });
  });
  it.each([
    { versionStartIncluding: '14', versionStartExcluding: '13' },
    { versionEndExcluding: '15', versionEndIncluding: '16' },
    { versionEndExcluding: '14', versionStartIncluding: '14' },
    { versionStartIncluding: 'beta' },
    { criteria: 'malformed' },
  ])('cannot confirm %j', (bounds) => expect(range(bounds)).toBe('review'));
  it('tracks all releases only with an explicit wildcard', () => {
    expect(range({ versionStartIncluding: '16' }, '*')).toBe('eligible');
    expect(range({ versionStartIncluding: '16' }, 'custom.*')).toBe('review');
    expect(range({ versionStartIncluding: '16' }, '14*')).toBe('review');
  });
});

it('does not promote a partial application match when only an environmental alternative is satisfied', () => {
  const node = { operator: 'OR', cpeMatch: [platform, { ...target, versionStartIncluding: '16' }] };
  expect(fromFeed([node], [pg, os]).status).toBe('excluded');
});
it('leaves unknown operators and ambiguous CPE patterns for review', () => {
  expect(fromFeed([{ operator: 'XOR', cpeMatch: [target] }]).status).toBe('review');
  expect(range({ criteria: 'cpe:2.3:a:postgresql:postgresql:14?:*:*:*:*:*:*:*' })).toBe('review');
});

it('excludes known platform mismatches from compound configurations', () => {
  expect(
    fromFeed(
      [{ operator: 'AND', nodes: [{ cpeMatch: [target] }, { cpeMatch: [platform] }] }],
      [pg, { ...os, version: '20.04' }]
    ).status
  ).toBe('excluded');
});

it('requires an explicit vulnerable flag before treating a feed criterion as a target', () => {
  expect(fromFeed([{ cpeMatch: [{ criteria: target.criteria }] }]).status).toBe('review');
});
