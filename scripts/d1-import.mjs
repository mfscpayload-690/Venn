// Local-only transfer for existing development databases. Never send user data to a remote binding.
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import process from 'node:process';
import { getPlatformProxy } from 'wrangler';
import { localPath, migrate, verify, migrations } from './database.mjs';

const file = localPath();
await migrate(file, true);
const source = new DatabaseSync(file, { readOnly: true });
const proxy = await getPlatformProxy({
  configPath: 'wrangler.jsonc',
  remoteBindings: false,
  persist: { path: process.argv[2] ?? '.wrangler/state/v3' },
});
const db = proxy.env.DB;
const tables = [
  'auth_user',
  'auth_account',
  'User',
  'Vulnerability',
  'Watchlist',
  'Alert',
  'RiskSnapshot',
  'Report',
  'AuditLog',
  'FeedMetadata',
];
try {
  source.exec('BEGIN');
  verify(source);
  const applied = (await db.prepare('SELECT name FROM d1_migrations ORDER BY id').all()).results;
  assert.deepEqual(
    applied.map((m) => m.name),
    migrations.map((m) => m.name),
    'Apply local D1 migrations first'
  );
  for (const table of tables) {
    assert.equal(
      await db.prepare('SELECT count(*) AS n FROM ' + table).first('n'),
      0,
      'Import requires an empty local D1 database'
    );
  }
  for (const table of tables) {
    const info = source.prepare('SELECT name,type FROM pragma_table_info(?) ORDER BY cid').all(table);
    const columns = info.map((row) => row.name);
    const names = columns.map((c) => '"' + c + '"').join(',');
    const insert = db.prepare(
      'INSERT INTO ' + table + ' (' + names + ') VALUES (' + columns.map(() => '?').join(',') + ')'
    );
    const select = 'SELECT ' + names + ' FROM ' + table + ' ORDER BY id LIMIT 32 OFFSET ?';
    let offset = 0;
    while (true) {
      const rows = source.prepare(select).all(offset);
      if (!rows.length) break;
      // Native Prisma uses epoch milliseconds. The D1 adapter reads ISO timestamps.
      for (const row of rows)
        for (const { name, type } of info) {
          if (type === 'DATETIME' && row[name] !== null) {
            const value = row[name];
            row[name] = new Date(
              typeof value === 'string' && !/(Z|[+-]\d\d:\d\d)$/.test(value)
                ? value.replace(' ', 'T') + 'Z'
                : value
            ).toISOString();
          }
        }
      await db.batch(rows.map((row) => insert.bind(...columns.map((c) => row[c]))));
      const actual = (await db.prepare(select).bind(offset).all()).results;
      assert.equal(actual.length, rows.length);
      for (const [i, row] of rows.entries())
        for (const key of columns) assert(actual[i][key] === row[key], table + ' mismatch in ' + key);
      offset += rows.length;
    }
    assert.equal(await db.prepare('SELECT count(*) AS n FROM ' + table).first('n'), offset);
    console.log(table, offset, 'rows verified');
  }
  assert.equal((await db.prepare('PRAGMA foreign_key_check').all()).results.length, 0);
} finally {
  source.close();
  await proxy.dispose();
}
