import type { ProductItem } from './cpe-utils';
import { productMatches } from './cpe-utils';

export interface VulnerabilityInput {
  cvssScore: number;
  isKnownExploited?: boolean;
  exploitMaturity?: string | null;
  publishedDate: Date | string;
  affectedProducts: ProductItem[] | string;
  references?: Array<{ url: string; type: string }> | string;
}

export interface WatchlistInput {
  products: ProductItem[] | string;
  minCvssScore?: number;
  alertOnKevOnly?: boolean;
  requirePoC?: boolean;
}

export interface RiskScoreResult {
  score: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  factors: {
    baseScore: number;
    kevBoost: number;
    pocBoost: number;
    recencyBoost: number;
    relevanceMultiplier: number;
    patchReduction: number;
  };
}

export function calculateRiskScore(vuln: VulnerabilityInput, watchlist: WatchlistInput): RiskScoreResult {
  // Parsing JSON inputs if provided as stringified JSON (from SQLite)
  const vulnProducts: ProductItem[] =
    typeof vuln.affectedProducts === 'string'
      ? JSON.parse(vuln.affectedProducts || '[]')
      : vuln.affectedProducts || [];

  const watchProducts: ProductItem[] =
    typeof watchlist.products === 'string'
      ? JSON.parse(watchlist.products || '[]')
      : watchlist.products || [];

  const references: Array<{ url: string; type: string }> =
    typeof vuln.references === 'string' ? JSON.parse(vuln.references || '[]') : vuln.references || [];

  // ===== 1. Base Score =====
  const baseScore = Math.max(0, Math.min(10, vuln.cvssScore || 0));

  // ===== 2. KEV Boost =====
  const kevBoost = vuln.isKnownExploited ? 1.3 : 1.0;

  // ===== 3. PoC / Exploit Maturity Boost =====
  let pocBoost: number;
  switch (vuln.exploitMaturity?.toUpperCase()) {
    case 'ACTIVE_EXPLOITATION':
      pocBoost = 1.5;
      break;
    case 'FUNCTIONAL':
      pocBoost = 1.3;
      break;
    case 'POC_AVAILABLE':
      pocBoost = 1.15;
      break;
    case 'PROOF_OF_CONCEPT':
      pocBoost = 1.1;
      break;
    default:
      pocBoost = 1.0;
  }

  // ===== 4. Recency Boost =====
  const pubDate = new Date(vuln.publishedDate).getTime();
  const daysOld = Math.max(0, (Date.now() - pubDate) / (1000 * 60 * 60 * 24));
  let recencyBoost = 1.0;

  if (daysOld <= 7) {
    recencyBoost = 1.2;
  } else if (daysOld <= 30) {
    recencyBoost = 1.1;
  } else if (daysOld > 180) {
    recencyBoost = 0.9;
  }

  // ===== 5. Relevance Multiplier =====
  let relevanceMultiplier = 0.5; // Default for unmonitored / unknown stack
  if (watchProducts.length > 0) {
    const matchResult = productMatches(vulnProducts, watchProducts);
    if (matchResult.isVersionMatch) {
      relevanceMultiplier = 1.0;
    } else if (matchResult.isMatch) {
      relevanceMultiplier = 0.3; // Product matches, but version doesn't
    } else {
      relevanceMultiplier = 0.5;
    }
  }

  // ===== 6. Patch Reduction =====
  const hasPatch = references.some(
    (ref) => ref.type === 'vendor_fix' || ref.type === 'patch' || ref.url?.includes('patch')
  );
  const patchReduction = hasPatch ? 0.85 : 1.0;

  // ===== Final Score Calculation =====
  let finalScore = baseScore * kevBoost * pocBoost * recencyBoost * relevanceMultiplier * patchReduction;

  finalScore = Math.min(10.0, Math.round(finalScore * 100) / 100);

  // ===== Severity Classification =====
  let severity: 'critical' | 'high' | 'medium' | 'low';
  if (finalScore >= 9.0) severity = 'critical';
  else if (finalScore >= 7.0) severity = 'high';
  else if (finalScore >= 4.0) severity = 'medium';
  else severity = 'low';

  return {
    score: finalScore,
    severity,
    factors: {
      baseScore,
      kevBoost,
      pocBoost,
      recencyBoost,
      relevanceMultiplier,
      patchReduction,
    },
  };
}
