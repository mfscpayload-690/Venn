import type { ProductItem, VersionBounds } from '../../shared/watchlist';
import { versionVerdict, type Verdict } from './version-match';
export type { ProductItem } from '../../shared/watchlist';
export { matchVersion } from './version-match';

export interface ParsedCPE {
  part: string;
  vendor: string;
  product: string;
  version: string;
  update?: string;
  edition?: string;
  language?: string;
  restricted: boolean;
}

// Keep punctuation in unknown identifiers so distinct packages cannot collapse into one.
const vendors = new Map(
  Object.entries({
    postgres: 'postgresql',
    pg: 'postgresql',
    msft: 'microsoft',
    canonical: 'ubuntu',
    ngx: 'nginx',
    node: 'nodejs',
    'node.js': 'nodejs',
  })
);
const products = new Map(
  Object.entries({
    postgres: 'postgresql',
    pg: 'postgresql',
    linux_kernel: 'linux',
    kernel: 'linux',
    ngx: 'nginx',
    sshd: 'openssh',
    httpd: 'http_server',
    'http-server': 'http_server',
    nodejs: 'node.js',
    node_js: 'node.js',
  })
);
export function normalizeVendor(value: string) {
  const key = value.trim().toLowerCase();
  return vendors.get(key) ?? key;
}
export function normalizeProduct(value: string) {
  const key = value.trim().toLowerCase();
  return products.get(key) ?? key;
}

export function parseCPE23(value: string): ParsedCPE | null {
  if (typeof value !== 'string' || !value.startsWith('cpe:2.3:')) return null;
  const parts: string[] = [];
  let field = '',
    escaped = false,
    literalWildcard = false;
  for (const char of value.slice(8)) {
    if (escaped) {
      if (char === '*' || char === '?') literalWildcard = true;
      field += char;
      escaped = false;
    } else if (char === '\\') escaped = true;
    else if (char === ':') {
      parts.push(field);
      field = '';
    } else field += char;
  }
  parts.push(field);
  const [part, vendor, product, version, update, edition, language] = parts;
  if (
    escaped ||
    parts.length !== 11 ||
    parts.some((v) => !v) ||
    !part ||
    !['a', 'o', 'h'].includes(part) ||
    !vendor ||
    !product ||
    !version
  )
    return null;
  return {
    part,
    vendor: normalizeVendor(vendor),
    product: normalizeProduct(product),
    version,
    update,
    edition,
    language,
    restricted: literalWildcard || parts.slice(4).some((v) => v !== '*'),
  };
}

export interface Criterion extends VersionBounds {
  criteria: string;
  vulnerable?: boolean;
}
export interface Configuration {
  operator?: string;
  negate?: boolean;
  nodes?: Configuration[];
  children?: Configuration[];
  cpeMatch?: Criterion[];
}

export function criterionProduct(match: Criterion): ProductItem | null {
  const parsed = parseCPE23(match.criteria);
  if (!parsed) return null;
  const { vendor, product, version, part: type, restricted } = parsed;
  return {
    vendor,
    product,
    version,
    type,
    restricted,
    versionStartIncluding: match.versionStartIncluding,
    versionStartExcluding: match.versionStartExcluding,
    versionEndIncluding: match.versionEndIncluding,
    versionEndExcluding: match.versionEndExcluding,
  };
}

export function deduplicateProducts(items: ProductItem[]) {
  const unique = new Map<string, ProductItem>();
  for (const product of items) {
    const item = {
      ...product,
      vendor: normalizeVendor(product.vendor),
      product: normalizeProduct(product.product),
    };
    unique.set(JSON.stringify(item), item);
  }
  return [...unique.values()];
}

export function flattenProducts(configs: Configuration[]): ProductItem[] {
  const result: ProductItem[] = [];
  function visit(node: Configuration) {
    if (node.negate) return;
    for (const match of node.cpeMatch ?? []) {
      const product = criterionProduct(match);
      if (product && match.vulnerable === true) result.push(product);
    }
    node.nodes?.forEach(visit);
    node.children?.forEach(visit);
  }
  configs.forEach(visit);
  return deduplicateProducts(result);
}

interface Evaluation {
  verdict: Verdict;
  target?: ProductItem;
  candidate?: ProductItem;
}

function sameProduct(item: ProductItem, watch: ProductItem) {
  const product = normalizeProduct(item.product);
  if (product !== normalizeProduct(watch.product)) return false;
  const vendor = normalizeVendor(item.vendor);
  const watchedVendor = normalizeVendor(watch.vendor);
  // Scope vendor aliases to individual products, not every product from that vendor.
  if (product === 'openssh' && [vendor, watchedVendor].every((v) => v === 'openssh' || v === 'openbsd'))
    return true;
  return vendor === watchedVendor;
}

function evaluateProduct(item: ProductItem, stack: ProductItem[], vulnerable: boolean): Evaluation {
  let result: Evaluation = { verdict: 'mismatch' };
  let present = false;
  for (const watch of stack) {
    if (!sameProduct(item, watch)) continue;
    if (['a', 'o', 'h'].includes(watch.type ?? '') && item.type && watch.type !== item.type) continue;
    present = true;
    const versions = watch.versions?.length ? watch.versions : [watch.version ?? ''];
    for (const pattern of versions.flatMap((v) => v.split(',').map((s) => s.trim()))) {
      const verdict = versionVerdict(item, pattern);
      if (verdict === 'match' && !item.restricted) return { verdict, target: vulnerable ? item : undefined };
      if (verdict !== 'mismatch') result = { verdict: 'uncertain', candidate: vulnerable ? item : undefined };
    }
  }
  // A watchlist is not an exhaustive inventory of the deployment environment.
  if (!vulnerable && !present) return { verdict: 'uncertain' };
  return result;
}

function combine(children: Evaluation[], operator: string): Evaluation {
  const target = children.find((c) => c.target)?.target;
  const candidate = target ?? children.find((c) => c.candidate)?.candidate;
  if (!children.length) return { verdict: 'uncertain' };
  if (operator === 'AND') {
    if (children.some((c) => c.verdict === 'mismatch')) return { verdict: 'mismatch' };
    if (children.every((c) => c.verdict === 'match')) return { verdict: 'match', target, candidate };
  } else if (operator === 'OR') {
    if (children.some((c) => c.verdict === 'match')) return { verdict: 'match', target, candidate };
    if (children.every((c) => c.verdict === 'mismatch')) return { verdict: 'mismatch' };
  }
  return { verdict: 'uncertain', candidate };
}

export function applicability(
  items: ProductItem[],
  stack: ProductItem[],
  configs?: Configuration[]
): Evaluation {
  function evaluate(node: Configuration): Evaluation {
    const children = [...(node.nodes ?? []), ...(node.children ?? [])].map(evaluate);
    for (const criterion of node.cpeMatch ?? []) {
      const product = criterionProduct(criterion);
      children.push(
        product && typeof criterion.vulnerable === 'boolean'
          ? evaluateProduct(product, stack, criterion.vulnerable)
          : { verdict: 'uncertain' }
      );
    }
    const result = combine(children, node.operator ?? 'OR');
    if (!node.negate) return result;
    // Absence cannot prove a negative in a partial inventory.
    return { verdict: result.verdict === 'match' ? 'mismatch' : 'uncertain' };
  }
  if (!stack.length) return { verdict: 'mismatch' };
  const result = combine(
    configs?.length ? configs.map(evaluate) : items.map((item) => evaluateProduct(item, stack, true)),
    'OR'
  );
  if (result.target) return result;
  return {
    verdict: result.candidate || !items.length ? 'uncertain' : 'mismatch',
    candidate: result.candidate,
  };
}

export function productMatches(items: ProductItem[], stack: ProductItem[]) {
  const result = applicability(items, stack);
  return {
    isMatch: items.some((item) => stack.some((w) => sameProduct(item, w))),
    isVersionMatch: result.verdict === 'match',
  };
}
