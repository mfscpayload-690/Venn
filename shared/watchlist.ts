export interface VersionBounds {
  versionStartIncluding?: string;
  versionStartExcluding?: string;
  versionEndIncluding?: string;
  versionEndExcluding?: string;
}

export interface ProductItem extends VersionBounds {
  vendor: string;
  product: string;
  version?: string;
  versions?: string[];
  type?: string;
  restricted?: boolean;
}

export interface Watchlist {
  id: number;
  name: string;
  description: string | null;
  products: ProductItem[];
  minCvssScore: number;
  alertOnKevOnly: boolean;
  requirePoC: boolean;
}

export interface WatchlistSummary extends Watchlist {
  reviewItems: { cveId: string; reason: string }[];
  productCount: number;
  alertCount: number;
  criticalCount: number;
  highCount: number;
}

export interface ComponentInput extends Pick<ProductItem, 'vendor' | 'product'> {
  versionInput: string;
  type: string;
}

export function versionLabel(product: ProductItem) {
  const ranges = [
    product.versionStartIncluding && '≥ ' + product.versionStartIncluding,
    product.versionStartExcluding && '> ' + product.versionStartExcluding,
    product.versionEndIncluding && '≤ ' + product.versionEndIncluding,
    product.versionEndExcluding && '< ' + product.versionEndExcluding,
  ].filter(Boolean);
  if (product.version && product.version !== '*') ranges.unshift(product.version);
  return ranges.join(' and ') || (product.version === '*' ? 'All versions' : 'Unknown');
}
