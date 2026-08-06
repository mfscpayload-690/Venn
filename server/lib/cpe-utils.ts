export interface ParsedCPE {
  part: 'a' | 'o' | 'h' | string; // a=app, o=os, h=hardware
  vendor: string;
  product: string;
  version: string;
  update?: string;
  edition?: string;
  language?: string;
}

export interface ProductItem {
  vendor: string;
  product: string;
  version?: string;
  versions?: string[];
  type?: string;
}

/**
 * Normalizes vendor name aliases (e.g. postgresql <-> postgres)
 */
export function normalizeVendor(vendor: string): string {
  const clean = vendor.toLowerCase().trim().replace(/[\s_\-]/g, '');
  const aliases: Record<string, string[]> = {
    postgresql: ['postgres', 'pg', 'postgresql'],
    microsoft: ['msft', 'ms', 'microsoft'],
    apache: ['httpd', 'apache'],
    nginx: ['nginx', 'ngx'],
    debian: ['debian'],
    ubuntu: ['ubuntu', 'canonical'],
    openssh: ['ssh', 'sshd', 'openssh'],
    nodejs: ['node', 'nodejs'],
    docker: ['docker', 'moby'],
  };

  for (const [canonical, aliasList] of Object.entries(aliases)) {
    if (aliasList.includes(clean)) {
      return canonical;
    }
  }

  return clean;
}

/**
 * Normalizes product name aliases
 */
export function normalizeProduct(product: string): string {
  const clean = product.toLowerCase().trim().replace(/[\s_\-]/g, '');
  const aliases: Record<string, string[]> = {
    postgresql: ['postgres', 'pg', 'postgresql'],
    linux: ['kernel', 'linuxkernel', 'linux'],
    nginx: ['ngx', 'nginx'],
    openssh: ['ssh', 'sshd', 'openssh'],
    http_server: ['httpd', 'apache', 'httpserver'],
  };

  for (const [canonical, aliasList] of Object.entries(aliases)) {
    if (aliasList.includes(clean)) {
      return canonical;
    }
  }

  return clean;
}

/**
 * Parse a CPE 2.3 criteria string (cpe:2.3:a:vendor:product:version:*:*:*:*:*:*:*)
 */
export function parseCPE23(cpeString: string): ParsedCPE | null {
  if (!cpeString || !cpeString.startsWith('cpe:2.3:')) {
    return null;
  }

  const parts = cpeString.split(':');
  if (parts.length < 6) {
    return null;
  }

  return {
    part: parts[2] || 'a',
    vendor: normalizeVendor(parts[3] || ''),
    product: normalizeProduct(parts[4] || ''),
    version: parts[5] || '*',
    update: parts[6],
    edition: parts[7],
    language: parts[8],
  };
}

/**
 * Check if a vulnerability version matches a watchlist version pattern (e.g., "1.24.*", "*", "14.1")
 */
export function matchVersion(vulnVersion: string, watchVersion: string): boolean {
  if (!watchVersion || watchVersion === '*' || vulnVersion === '*') {
    return true;
  }

  const cleanVuln = vulnVersion.trim();
  const cleanWatch = watchVersion.trim();

  // Wildcard prefix / suffix matching (e.g. 1.24.* matches 1.24.0, 1.24.1)
  if (cleanWatch.endsWith('.*')) {
    const prefix = cleanWatch.slice(0, -2);
    return cleanVuln.startsWith(prefix);
  }

  if (cleanWatch.endsWith('*')) {
    const prefix = cleanWatch.slice(0, -1);
    return cleanVuln.startsWith(prefix);
  }

  return cleanVuln === cleanWatch;
}

/**
 * Check if vulnerability affected products match any product in a user watchlist
 */
export function productMatches(
  vulnProducts: ProductItem[],
  watchlistProducts: ProductItem[]
): { isMatch: boolean; isVersionMatch: boolean } {
  let isProductMatch = false;
  let isVersionMatch = false;

  for (const vulnProd of vulnProducts) {
    const normVulnVendor = normalizeVendor(vulnProd.vendor);
    const normVulnProduct = normalizeProduct(vulnProd.product);
    const vulnVer = vulnProd.version || '*';

    for (const watchProd of watchlistProducts) {
      const normWatchVendor = normalizeVendor(watchProd.vendor);
      const normWatchProduct = normalizeProduct(watchProd.product);

      if (normVulnVendor === normWatchVendor && normVulnProduct === normWatchProduct) {
        isProductMatch = true;

        const watchVersions = watchProd.versions || (watchProd.version ? [watchProd.version] : ['*']);
        for (const wVer of watchVersions) {
          if (matchVersion(vulnVer, wVer)) {
            isVersionMatch = true;
            return { isMatch: true, isVersionMatch: true };
          }
        }
      }
    }
  }

  return { isMatch: isProductMatch, isVersionMatch: isProductMatch && isVersionMatch };
}

/**
 * Deduplicate product lists
 */
export function deduplicateProducts(products: ProductItem[]): ProductItem[] {
  const seen = new Set<string>();
  const result: ProductItem[] = [];

  for (const p of products) {
    const key = `${normalizeVendor(p.vendor)}:${normalizeProduct(p.product)}:${p.version || '*'}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push({
        vendor: normalizeVendor(p.vendor),
        product: normalizeProduct(p.product),
        version: p.version || '*',
        type: p.type || 'a',
      });
    }
  }

  return result;
}
