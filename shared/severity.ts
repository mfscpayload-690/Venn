export const severityBands = {
  critical: { gte: 9, lt: 11 },
  high: { gte: 7, lt: 9 },
  medium: { gte: 4, lt: 7 },
  low: { gte: 0, lt: 4 },
};

export function severityFor(score: number | null) {
  if (score === null) return 'unscored';
  return (
    Object.entries(severityBands).find(([, band]) => score >= band.gte && score < band.lt)?.[0] ?? 'unknown'
  );
}
