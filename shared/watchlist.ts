export interface ProductItem {
  vendor: string;
  product: string;
  version?: string;
  versions?: string[];
  type?: string;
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
  productCount: number;
  alertCount: number;
  criticalCount: number;
  highCount: number;
}

export interface ComponentInput extends Pick<ProductItem, 'vendor' | 'product'> {
  versionInput: string;
  type: string;
}
