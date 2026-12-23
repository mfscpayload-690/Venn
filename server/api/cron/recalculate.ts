import { scheduledJob } from '../../lib/cron';
import { runRiskRecalculation } from '../../workers/risk-scorer';

export default scheduledJob(runRiskRecalculation);
