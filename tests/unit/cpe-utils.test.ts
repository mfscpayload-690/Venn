import { describe, it, expect } from 'vitest';
import {
  normalizeVendor,
  normalizeProduct,
  parseCPE23,
  matchVersion,
  productMatches,
} from '../../server/lib/cpe-utils';

describe('CPE Utilities', () => {
  it('normalizes vendor aliases', () => {
    expect(normalizeVendor('postgres')).toBe('postgresql');
    expect(normalizeVendor('PG')).toBe('postgresql');
    expect(normalizeVendor('MSFT')).toBe('microsoft');
    expect(normalizeVendor('Canonical')).toBe('ubuntu');
  });

  it('normalizes product aliases', () => {
    expect(normalizeProduct('postgres')).toBe('postgresql');
    expect(normalizeProduct('kernel')).toBe('linux');
    expect(normalizeProduct('sshd')).toBe('openssh');
  });

  it('parses CPE 2.3 criteria strings', () => {
    const cpe = 'cpe:2.3:a:postgresql:postgresql:14.2:*:*:*:*:*:*:*';
    const parsed = parseCPE23(cpe);

    expect(parsed).not.toBeNull();
    expect(parsed?.vendor).toBe('postgresql');
    expect(parsed?.product).toBe('postgresql');
    expect(parsed?.version).toBe('14.2');
    expect(parsed?.part).toBe('a');
  });

  it('matches versions correctly with wildcards', () => {
    expect(matchVersion('14.2', '*')).toBe(true);
    expect(matchVersion('1.24.1', '1.24.*')).toBe(true);
    expect(matchVersion('1.25.0', '1.24.*')).toBe(false);
    expect(matchVersion('22.04', '22.04')).toBe(true);
  });

  it('evaluates watchlist product matching', () => {
    const vulnProducts = [
      { vendor: 'postgres', product: 'postgres', version: '14.2' },
    ];
    const watchlist = [
      { vendor: 'postgresql', product: 'postgresql', versions: ['14.*'] },
    ];

    const match = productMatches(vulnProducts, watchlist);
    expect(match.isMatch).toBe(true);
    expect(match.isVersionMatch).toBe(true);
  });
});
