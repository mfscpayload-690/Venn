import { checkBaseline } from './check-baseline.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as wait } from 'node:timers/promises';
import assert from 'node:assert/strict';
import { migrate } from './database.mjs';

const dir = mkdtempSync(join(tmpdir(), 'venn-auth-'));
const file = join(dir, 'test.db');
const origin = 'http://127.0.0.1:34311';
await migrate(file);
const db = new DatabaseSync(file);
const env = {
  ...process.env,
  DATABASE_URL: 'file:' + file,
  HOST: '127.0.0.1',
  PORT: '34311',
  BETTER_AUTH_URL: origin,
  BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
  GITHUB_CLIENT_ID: 'venn-ci-local',
  GITHUB_CLIENT_SECRET: 'local-fixture',
  DEV_MOCK_AUTH: 'true',
};
const server = spawn(
  process.execPath,
  ['--import', './tests/fixtures/github.mjs', '.output/server/index.mjs'],
  { env, stdio: 'inherit' }
);
async function request(path, cookie = '', method = 'GET', body, expected = 200, source = origin) {
  const response = await fetch(origin + path, {
    method,
    headers: { cookie, origin: source, 'content-type': 'application/json' },
    body: body && JSON.stringify(body),
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  });
  assert.equal(response.status, expected, method + ' ' + path.split('?')[0] + ' ' + response.status);
  return response;
}
async function login(code) {
  const start = await request('/api/auth/sign-in/social', '', 'POST', {});
  const redirect = new URL((await start.json()).url);
  assert.equal(redirect.origin, 'https://github.com');
  assert.equal(redirect.searchParams.get('redirect_uri'), origin + '/api/auth/callback/github');
  assert(redirect.searchParams.get('code_challenge'));
  const state = redirect.searchParams.get('state');
  const cookies = start.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ');
  const callback = await request(
    '/api/auth/callback/github?' + new URLSearchParams({ code, state }),
    cookies,
    'GET',
    undefined,
    302
  );
  const session = callback.headers.getSetCookie().find((c) => c.startsWith('venn.session_token='));
  assert(session, 'Session missing after OAuth callback');
  assert.match(session, /HttpOnly/i);
  assert.match(session, /SameSite=Lax/i);
  return session.split(';')[0];
}
try {
  for (let i = 0; i < 50; i++) {
    if (await fetch(origin + '/api/health').catch(() => null)) break;
    assert.equal(server.exitCode, null);
    await wait(200);
  }
  for (const path of ['/api/dashboard', '/api/watchlists', '/api/watchlists/1', '/api/alerts'])
    await request(path, '', 'GET', undefined, 401);
  await request('/api/auth/sign-in/social', '', 'POST', {}, 403, 'https://example.org');
  const invalid = await request(
    '/api/auth/callback/github?state=not-issued&code=111',
    '',
    'GET',
    undefined,
    302
  );
  assert(!invalid.headers.getSetCookie().some((c) => c.startsWith('venn.session_token=')));
  assert.equal(db.prepare('SELECT count(*) n FROM auth_session').get().n, 0);
  assert.equal(new URL(invalid.headers.get('location'), origin).pathname, '/login');
  const seeded = await login('555');
  await request('/api/me', seeded);
  for (const entry of ['prisma/seed.ts', 'scripts/run-workers.ts'])
    execFileSync(process.execPath, ['--import', 'tsx', entry], { env });
  await checkBaseline(origin, seeded);
  const a = await login('111');
  const b = await login('222');
  const me = async (cookie) => (await (await request('/api/me', cookie)).json()).user;
  const first = await me(a),
    second = await me(b);
  assert.match((await request('/api/dashboard', a)).headers.get('cache-control'), /no-store/);
  assert.equal((await request('/settings', a)).status, 200);
  assert.notEqual(first.id, second.id);
  assert.equal(first.login, 'developer111');
  assert.equal(db.prepare('SELECT count(*) n FROM auth_account WHERE accessToken IS NOT NULL').get().n, 0);
  assert((await (await request('/', a)).text()).includes('Create your first watchlist'));
  const list = await (
    await request('/api/watchlists', a, 'POST', {
      name: 'Private',
      userId: second.id,
      products: [{ vendor: 'test', product: 'test', version: '1' }],
    })
  ).json();
  const path = '/api/watchlists/' + list.id;
  assert.equal((await (await request('/api/watchlists', b)).json()).data.length, 0);
  await request(path, b, 'GET', undefined, 404);
  await request(path, b, 'PUT', { name: 'Wrong' }, 404);
  await request(path, b, 'DELETE', undefined, 404);
  await request(path, a, 'PUT', { name: 'Wrong' }, 403, 'https://example.org');
  assert.equal((await (await request(path, a)).json()).name, 'Private');
  db.exec(
    "INSERT INTO Vulnerability(id,cveId,description,affectedProducts,\"references\") VALUES(999,'CVE-TEST','fixture','[]','[]')"
  );
  db.prepare(
    "INSERT INTO Alert(id,userId,watchlistId,vulnerabilityId,eligible,riskScore,severity) VALUES (999,?,?,999,1,9,'critical')"
  ).run(first.id, list.id);
  assert.equal((await (await request('/api/alerts', a)).json()).pagination.total, 1);
  assert.equal((await (await request('/api/alerts?watchlistId=' + list.id, b)).json()).pagination.total, 0);
  assert.equal((await (await request('/api/dashboard', b)).json()).summary.criticalCount, 0);
  await request('/api/alerts/999/ack', b, 'POST', {}, 404);
  await request('/api/alerts/999/ack', a, 'POST', { comment: 'ok' });
  assert.equal((await (await request('/api/alerts?acknowledged=true', b)).json()).pagination.total, 0);
  await request('/api/auth/sign-out', a, 'POST', {});
  await request('/api/dashboard', a, 'GET', undefined, 401);
  db.prepare('UPDATE auth_session SET expiresAt=1').run();
  await request('/api/dashboard', b, 'GET', undefined, 401);
  const again = await login('111');
  assert.equal((await me(again)).id, first.id);
  assert.equal(db.prepare('SELECT count(*) n FROM auth_account WHERE accessToken IS NOT NULL').get().n, 0);
  const otherDevice = await login('111');
  const unaffected = await login('222');
  await request('/api/auth/revoke-sessions', again, 'POST', {});
  await request('/api/dashboard', otherDevice, 'GET', undefined, 401);
  assert.equal((await me(unaffected)).id, second.id);
  await request('/api/dashboard', again, 'GET', undefined, 401);
  await request('/api/me', await login('333'), 'GET', undefined, 403);
  db.exec(
    "INSERT INTO User(id,email,githubId,githubLogin,updatedAt) VALUES ('legacy','legacy@example.org','legacy','legacy',1)"
  );
  await request('/api/me', await login('444'), 'GET', undefined, 403);
  assert.equal(db.prepare("SELECT authUserId FROM User WHERE id='legacy'").get().authUserId, null);
  console.log(
    'OAuth, two-owner isolation, origin checks, logout, expiry, revocation and legacy isolation verified'
  );
} finally {
  db.close();
  if (server.exitCode === null) {
    const closed = new Promise((resolve) => server.once('exit', resolve));
    server.kill();
    await closed;
  }
  rmSync(dir, { recursive: true, force: true });
}
