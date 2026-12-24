import type { ProductItem } from '../../shared/watchlist';

export type Verdict = 'match' | 'mismatch' | 'uncertain';

// Only compare numeric release segments. Vendor suffixes need ecosystem-specific ordering.
function compare(a: string, b: string) {
  if (a === b) return 0;
  if (![a, b].every((s) => /^\d+(\.\d+)*$/.test(s))) return null;
  const left = a.split('.'),
    right = b.split('.');
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const x = BigInt(left[i] ?? '0'),
      y = BigInt(right[i] ?? '0');
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

export function matchVersion(version: string, pattern: string): boolean {
  const v = version?.trim(),
    w = pattern?.trim();
  if (!v || !w || v === '-' || w === '-') return false;
  if (w === '*' || v === '*') return true;
  if (!w.endsWith('*')) return v === w;
  const prefix = w.slice(0, -1);
  if (!v.startsWith(prefix)) return false;
  // A wildcard following a number must not extend that number.
  return !/\d$/.test(prefix) || !/\d/.test(v.charAt(prefix.length));
}

export function versionVerdict(item: ProductItem, pattern: string): Verdict {
  const {
    version,
    versionStartIncluding: si,
    versionStartExcluding: se,
    versionEndIncluding: ei,
    versionEndExcluding: ee,
  } = item;
  if (!version || version === '-' || !pattern || pattern === '-' || (si && se) || (ei && ee))
    return 'uncertain';
  const lower = si ?? se,
    upper = ei ?? ee;
  if (lower !== undefined && upper !== undefined) {
    const order = compare(lower, upper);
    if (order === null || order > 0 || (order === 0 && (se || ee))) return 'uncertain';
  }
  if (version !== '*' && /[*?]/.test(version)) return 'uncertain';
  if (!matchVersion(version, pattern)) return 'mismatch';
  if (lower === undefined && upper === undefined) return 'match';

  // A numeric series such as 14.* denotes releases in [14,15).
  const value = version === '*' ? pattern : version;
  if (value === '*') return 'match';
  if (value.endsWith('*') && !value.endsWith('.*')) return 'uncertain';
  const series = value.endsWith('.*');
  const start = series ? value.slice(0, -2) : value;
  if (series && !/^\d+(\.\d+)*$/.test(start)) return 'uncertain';
  const end = series ? start.replace(/\d+$/, (n) => String(BigInt(n) + BigInt(1))) : start;
  const lo = lower === undefined ? 1 : compare(end, lower);
  const hi = upper === undefined ? -1 : compare(start, upper);
  if (lo === null || hi === null) return 'uncertain';
  return lo < 0 || (lo === 0 && (series || se)) || hi > 0 || (hi === 0 && ee) ? 'mismatch' : 'match';
}
