import { scheduledJob } from '../../lib/cron';
import { runFeedIngestion } from '../../workers/ingest-feed';

export default scheduledJob(runFeedIngestion);
