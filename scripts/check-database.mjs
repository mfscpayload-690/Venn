import { randomBytes } from 'node:crypto';
import { makeSignature } from 'better-auth/crypto';
import { getPlatformProxy } from 'wrangler';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as wait } from 'node:timers/promises';
import { copy, migrate, migrations, verify } from './database.mjs';

const dir = mkdtempSync(join(tmpdir(), 'venn-ci-'));
const file = join(dir, 'fixture.db');
const state = join(dir, '.wrangler', 'state');
const env = { ...process.env, DATABASE_URL: 'file:' + file, WRANGLER_SEND_METRICS: 'false' };
function run(cmd, ...args) {
  execFileSync(cmd, args, { env, stdio: 'inherit' });
}
const snapshot = (db) => db.prepare('SELECT * FROM Alert ORDER BY id').all();
let worker;
try {
  const fresh = join(dir, 'empty.db');
  await migrate(fresh);
  await migrate(fresh, true);
  const empty = new DatabaseSync(fresh);
  empty.exec('DROP TABLE _venn');
  empty.close();
  run(
    'prisma',
    'migrate',
    'diff',
    '--from-url',
    'file:' + fresh,
    '--to-schema-datamodel',
    'prisma/schema.prisma',
    '--exit-code'
  );
  const original = new DatabaseSync(file);
  original.exec(migrations[0].sql);
  original.exec(`
    INSERT INTO User(id,email,name,githubId,githubLogin,updatedAt) VALUES('ci','dev@example.com','Test','ci','ci',1700000000000);
    INSERT INTO Watchlist(id,userId,name,products,updatedAt) VALUES(1,'ci','Keep','[]',1700000000000);
    INSERT INTO Vulnerability(id,cveId,description,affectedProducts,"references",publishedDate) VALUES(1,'CVE-TEST-1','fixture','[]','[]',1700000000000),(2,'CVE-TEST-2','fixture','[]','[]',NULL);
    INSERT INTO Alert(userId,watchlistId,vulnerabilityId,riskScore,severity,eligible,acknowledged,acknowledgedAt,comment,riskEvidence)
    VALUES('ci',1,1,9,'critical',1,1,1700000000000,'preserve','{}'),('ci',1,2,8,'high',1,0,NULL,NULL,NULL);
  `);
  const alerts = snapshot(original);
  const backup = join(dir, 'backup.db');
  await copy(original, backup);
  original.close();
  await assert.rejects(migrate(file, true), /needs migration/);
  await migrate(file);
  await migrate(file);
  const updated = new DatabaseSync(file);
  verify(updated);
  assert.deepEqual(snapshot(updated), alerts);
  assert.throws(() => updated.exec('DELETE FROM Watchlist WHERE id=1'), /FOREIGN KEY/);
  assert.throws(() => updated.exec('DELETE FROM Vulnerability WHERE id=1'), /FOREIGN KEY/);
  assert.equal(updated.prepare('SELECT authUserId FROM User').get().authUserId, null);
  updated.exec(`
    INSERT INTO auth_user(id,name,email,emailVerified,githubLogin,createdAt,updatedAt) VALUES ('account','Fixture','dev@example.com',1,'fixture',1700000000000,1700000000000);
    INSERT INTO auth_account(id,providerId,accountId,userId,createdAt,updatedAt) VALUES ('gh','github','123','account',1700000000000,1700000000000);
    UPDATE User SET authUserId='account',githubId='123' WHERE id='ci';
  `);
  updated.close();
  const saved = new DatabaseSync(backup, { readOnly: true });
  const rollback = join(dir, 'restore.db');
  await copy(saved, rollback);
  saved.close();
  const restored = new DatabaseSync(rollback);
  assert.deepEqual(snapshot(restored), alerts);
  assert.throws(() => restored.prepare('SELECT archivedAt FROM Watchlist'));
  restored.close();
  await migrate(rollback);
  const migrated = new DatabaseSync(rollback);
  migrated.exec("UPDATE _venn SET digest='drift'");
  migrated.close();
  await assert.rejects(migrate(rollback), /edited/);
  run('wrangler', 'd1', 'migrations', 'apply', 'DB', '--local', '--persist-to', state);
  run('node', 'scripts/d1-import.mjs', join(state, 'v3'));
  const dump = join(dir, 'd1.sql');
  const config = join(dir, 'wrangler.jsonc');
  copyFileSync('wrangler.jsonc', config);
  const schema = join(dir, 'schema.sql');
  run('wrangler', 'd1', 'export', 'DB', '--local', '--config', config, '--no-data', '--output', schema);
  run('wrangler', 'd1', 'export', 'DB', '--local', '--config', config, '--no-schema', '--output', dump);
  const recovered = new DatabaseSync(':memory:');
  recovered.exec(readFileSync(schema, 'utf8'));
  recovered.exec('BEGIN; PRAGMA defer_foreign_keys=ON;');
  recovered.exec(readFileSync(dump, 'utf8'));
  recovered.exec('COMMIT');
  assert.equal(
    recovered.prepare('SELECT count(*) n FROM User JOIN auth_user ON User.authUserId=auth_user.id').get().n,
    1
  );
  verify(recovered);
  const recoveredAlerts = snapshot(recovered);
  assert.equal(recoveredAlerts.length, alerts.length);
  for (const [i, row] of alerts.entries()) {
    assert.equal(recoveredAlerts[i].id, row.id);
    assert.equal(recoveredAlerts[i].comment, row.comment);
    assert.equal(recoveredAlerts[i].acknowledged, row.acknowledged);
    if (row.acknowledgedAt) assert.equal(Date.parse(recoveredAlerts[i].acknowledgedAt), row.acknowledgedAt);
  }
  recovered.close();
  const port = 34305;
  const origin = 'http://127.0.0.1:' + port;
  const secret = randomBytes(32).toString('hex');
  const token = randomBytes(32).toString('hex');
  const cookie =
    'venn.session_token=' + encodeURIComponent(token + '.' + (await makeSignature(token, secret)));
  const proxy = await getPlatformProxy({
    configPath: 'wrangler.jsonc',
    remoteBindings: false,
    persist: { path: join(state, 'v3') },
  });
  try {
    await proxy.env.DB.prepare(
      "INSERT INTO auth_session(id,token,userId,createdAt,updatedAt,expiresAt) VALUES ('fixture',?,'account',?,?,?)"
    )
      .bind(
        token,
        new Date().toISOString(),
        new Date().toISOString(),
        new Date(Date.now() + 3600000).toISOString()
      )
      .run();
  } finally {
    await proxy.dispose();
  }
  worker = spawn(
    'wrangler',
    [
      'dev',
      '--var',
      'GITHUB_CLIENT_ID:venn-ci-local',
      '--var',
      'GITHUB_CLIENT_SECRET:fixture',
      '--var',
      'BETTER_AUTH_SECRET:' + secret,
      '--var',
      'BETTER_AUTH_URL:' + origin,
      '--local',
      '--ip',
      '127.0.0.1',
      '--port',
      String(port),
      '--persist-to',
      state,
    ],
    { env, stdio: 'inherit' }
  );
  const base = 'http://127.0.0.1:' + port + '/api/';
  async function api(path, method = 'GET', status = 200) {
    const response = await fetch(base + path, {
      method,
      headers: { cookie, origin },
      signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, status, path);
    return response.json();
  }
  for (let retry = 0; retry < 60; retry++) {
    assert.equal(worker.exitCode, null);
    if (await fetch(base + 'health').catch(() => null)) break;
    await wait(500);
  }
  assert.equal((await fetch(base + 'dashboard')).status, 401);
  const start = await api('auth/sign-in/social', 'POST');
  assert.equal(new URL(start.url).origin, 'https://github.com');
  assert.equal((await api('me')).user.login, 'fixture');
  assert.equal((await api('health')).vulnerabilityCorpusCount, 2);
  assert.equal((await api('dashboard')).summary.watchlistsCount, 1);
  assert.equal((await api('watchlists')).data.length, 1);
  assert.equal((await api('watchlists/1')).name, 'Keep');
  assert.equal((await api('alerts')).data[0].vulnerability.cveId, 'CVE-TEST-2');
  assert.equal((await api('alerts')).data.length, 1);
  assert.equal((await api('vulnerabilities')).data.length, 2);
  await api('watchlists/1', 'DELETE');
  assert.equal((await api('watchlists')).data.length, 0);
  assert.equal((await api('alerts')).data.length, 0);
  assert.equal((await api('dashboard')).summary.watchlistsCount, 0);
  await api('watchlists/1', 'GET', 404);
  await api('watchlists/1', 'DELETE', 404);
  assert.equal((await api('alerts?acknowledged=true')).data.length, 1);
  await api('auth/sign-out', 'POST');
  await api('dashboard', 'GET', 401);
  console.log('Verified schema, upgrade, rollback, local D1 import and Worker archive behavior');
} finally {
  if (worker && worker.exitCode === null) {
    const closed = new Promise((resolve) => worker.once('exit', resolve));
    worker.kill();
    await closed;
  }
  rmSync(dir, { recursive: true, force: true });
}
