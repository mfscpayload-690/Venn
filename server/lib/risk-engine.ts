import type { ProductItem, Configuration } from './cpe-utils';
import { applicability } from './cpe-utils';
import { scoreFromFactors, type RiskEvidence } from '../../shared/risk';

interface Reference {
  url: string;
  type: string;
}
export interface VulnerabilityInput {
  cvssScore: number | null;
  isKnownExploited?: boolean;
  exploitMaturity?: string | null;
  pocUrl?: string | null;
  publishedDate: Date | string | null;
  affectedProducts: ProductItem[] | string;
  configurations?: Configuration[] | string | null;
  vulnStatus?: string | null;
  feedSourceId?: string | null;
  references?: Reference[] | string;
}

export interface WatchlistInput {
  products: ProductItem[] | string;
  minCvssScore?: number;
  alertOnKevOnly?: boolean;
  requirePoC?: boolean;
}

export type RiskScoreResult =
  | { status: 'excluded' | 'review'; reason: string; score: null; severity: null }
  | {
      status: 'eligible';
      score: number;
      severity: 'critical' | 'high' | 'medium' | 'low';
      evidence: RiskEvidence;
    };

function skip(reason: string, status: 'excluded' | 'review' = 'excluded'): RiskScoreResult {
  return { status, reason, score: null, severity: null };
}

function array<T>(input: T[] | string | null | undefined): T[] {
  if (typeof input !== 'string') return input ?? [];
  const parsed: unknown = JSON.parse(input);
  if (!Array.isArray(parsed)) throw new TypeError('Expected a stored array');
  return parsed;
}

function recency(date: Date | null, now: Date) {
  if (!date || date > now) return 1;
  const days = (now.getTime() - date.getTime()) / 86400000;
  return days <= 7 ? 1.2 : days <= 30 ? 1.1 : days > 180 ? 0.9 : 1;
}

export function calculateRiskScore(
  vuln: VulnerabilityInput,
  watchlist: WatchlistInput,
  now = new Date()
): RiskScoreResult {
  if (/^reject(ed)?$/i.test(vuln.vulnStatus ?? '')) return skip('Rejected vulnerability');
  if (watchlist.alertOnKevOnly && !vuln.isKnownExploited) return skip('No KEV evidence');
  const baseScore = vuln.cvssScore;
  const minimum = watchlist.minCvssScore ?? 7;
  if (baseScore !== null && baseScore >= 0 && baseScore < minimum) return skip('Below minimum base CVSS');

  const items = array<ProductItem>(vuln.affectedProducts);
  const configs = array<Configuration>(vuln.configurations);
  const result = applicability(items, array<ProductItem>(watchlist.products), configs);
  if (result.verdict === 'mismatch') return skip('No applicable product or version');
  if (!result.target || (vuln.feedSourceId === 'nvd' && !configs.length)) {
    return skip('Product, version or environment could not be confirmed', 'review');
  }
  if (baseScore === null || !Number.isFinite(baseScore) || baseScore < 0 || baseScore > 10)
    return skip('Missing or invalid CVSS', 'review');

  const refs = array<Reference>(vuln.references);
  const maturity = vuln.exploitMaturity?.toUpperCase();
  // Earlier imports assigned ACTIVE_EXPLOITATION to every KEV entry.
  // Count independent PoC evidence separately, never infer it from KEV.
  const poc = vuln.pocUrl?.trim() || refs.find((r) => r.type === 'exploit')?.url;
  let pocBoost = 1;
  if (maturity === 'FUNCTIONAL') pocBoost = 1.3;
  else if (maturity === 'PROOF_OF_CONCEPT') pocBoost = 1.1;
  else if (maturity === 'POC_AVAILABLE' || poc) pocBoost = 1.15;
  else if (maturity === 'ACTIVE_EXPLOITATION' && !vuln.isKnownExploited) pocBoost = 1.5;
  if (
    watchlist.requirePoC &&
    !poc &&
    !['FUNCTIONAL', 'POC_AVAILABLE', 'PROOF_OF_CONCEPT'].includes(maturity ?? '')
  )
    return skip('No proof of concept');

  const date = vuln.publishedDate ? new Date(vuln.publishedDate) : null;
  const published = date && Number.isFinite(date.getTime()) ? date : null;
  // Old NVD vendor_fix records conflated patches with ordinary advisories.
  const patch =
    refs.find((r) => r.type === 'patch' || (r.type === 'vendor_fix' && vuln.feedSourceId !== 'nvd'))?.url ??
    null;
  const factors = {
    baseScore,
    kevBoost: vuln.isKnownExploited ? 1.3 : 1,
    pocBoost,
    recencyBoost: recency(published, now),
    patchReduction: patch ? 0.85 : 1,
  };
  const score = scoreFromFactors(factors);
  return {
    status: 'eligible',
    score,
    severity: score >= 9 ? 'critical' : score >= 7 ? 'high' : score >= 4 ? 'medium' : 'low',
    evidence: {
      algorithm: 'venn-3.0',
      matchedProduct: result.target,
      evaluatedAt: now.toISOString(),
      publishedDate: published?.toISOString() ?? null,
      exploitation: poc || maturity || 'none',
      patch,
      factors,
    },
  };
}
