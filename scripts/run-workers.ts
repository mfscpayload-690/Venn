/// <reference types="node" />
import process from 'node:process';
import { runRiskRecalculation } from '../server/workers/risk-scorer';

async function main() {
  console.log('[WORKER-RUNNER] Triggering initial risk recalculation worker...');
  const result = await runRiskRecalculation();
  console.log('[WORKER-RUNNER] Risk recalculation result:', result);
}

main().catch((err) => {
  console.error('[WORKER-RUNNER] Worker failed:', err);
  process.exit(1);
});
