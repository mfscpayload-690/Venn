import { auth } from '../../lib/auth';
import { checkOrigin } from '../../lib/owner';

export default defineEventHandler(async (event) => {
  setHeader(event, 'Cache-Control', 'private, no-store');
  const path = getRequestURL(event).pathname;
  const method = getMethod(event);
  if (method === 'GET' && path === '/api/auth/callback/github') return auth().handler(toWebRequest(event));
  if (
    method !== 'POST' ||
    !['/api/auth/sign-in/social', '/api/auth/sign-out', '/api/auth/revoke-sessions'].includes(path)
  )
    throw createError({ statusCode: 404, message: 'Unknown auth endpoint' });
  const service = auth();
  checkOrigin(event);
  const request = toWebRequest(event);
  // Keep callback destinations and provider fixed on the server.
  const headers = new Headers(request.headers);
  headers.delete('content-length');
  headers.set('content-type', 'application/json');
  const body = path.endsWith('/social')
    ? { provider: 'github', callbackURL: '/', errorCallbackURL: '/login?error=oauth', disableRedirect: true }
    : {};
  return service.handler(new Request(request.url, { method: 'POST', headers, body: JSON.stringify(body) }));
});
