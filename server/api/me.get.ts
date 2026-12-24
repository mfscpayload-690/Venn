import { authConfig } from '../lib/auth';
import { currentOwner } from '../lib/owner';

export default defineEventHandler(async (event) => ({
  configured: !!authConfig(),
  user: await currentOwner(event),
}));
