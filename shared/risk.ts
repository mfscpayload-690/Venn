import type { ProductItem } from './watchlist';

export interface RiskEvidence {
  algorithm: 'venn-3.0';
  matchedProduct: ProductItem;
  evaluatedAt: string;
  publishedDate: string | null;
  exploitation: string;
  patch: string | null;
  factors: {
    baseScore: number;
    kevBoost: number;
    pocBoost: number;
    recencyBoost: number;
    patchReduction: number;
  };
}

export function scoreFromFactors({
  baseScore,
  kevBoost,
  pocBoost,
  recencyBoost,
  patchReduction,
}: RiskEvidence['factors']) {
  const raw = baseScore * kevBoost * pocBoost * recencyBoost * patchReduction;
  return Math.min(10, Math.round(raw * 100) / 100);
}
