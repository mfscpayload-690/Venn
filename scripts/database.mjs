import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { closeSync, existsSync, openSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';
import { backup, DatabaseSync } from 'node:sqlite';

export const migrations = readdirSync('database/migrations')
  .sort()
  .map((name) => {
    assert.match(name, /^\d{4}_\w+\.sql$/);
    const sql = readFileSync('database/migrations/' + name, 'utf8');
    return { name, sql, digest: createHash('sha256').update(sql).digest('hex') };
  });
export function localPath() {
  if (existsSync('.env')) process.loadEnvFile();
  const url = process.env.DATABASE_URL ?? '';
  assert.match(url, /^file:[^?#]+$/, 'Expected a local file: DATABASE_URL');
  return resolve('prisma', url.slice(5));
}
function schema(db) {
  const tables = db
    .prepare(
      "SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name!='_venn' ORDER BY name"
    )
    .all();
  return tables.map(({ name }) => {
    const lookup = (query) => db.prepare(query).all(name);
    return [
      name,
      lookup('SELECT name,type,"notnull",dflt_value,pk FROM pragma_table_info(?) ORDER BY name'),
      lookup(
        'SELECT "table","from","to",on_update,on_delete FROM pragma_foreign_key_list(?) ORDER BY "from"'
      ),
      lookup(
        'SELECT i.name,i."unique",x.name AS column_name FROM pragma_index_list(?) i JOIN pragma_index_info(i.name) x ORDER BY i.name,x.seqno'
      ),
    ];
  });
}
export function verify(db) {
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  assert.equal(
    db
      .prepare(
        'SELECT count(*) n FROM Alert a JOIN Watchlist w ON w.id=a.watchlistId WHERE a.userId<>w.userId'
      )
      .get().n,
    0,
    'Alert owner mismatch'
  );
}
export async function copy(source, target) {
  closeSync(openSync(target, 'wx', 0o600));
  await backup(source, target);
  const check = new DatabaseSync(target, { readOnly: true });
  try {
    verify(check);
  } finally {
    check.close();
  }
}
export async function migrate(file, check = false) {
  const db = new DatabaseSync(file, { readOnly: check });
  const expected = new DatabaseSync(':memory:');
  try {
    const current = schema(db);
    const tracked = db.prepare("SELECT 1 FROM sqlite_schema WHERE name='_venn'").get();
    const applied = tracked ? db.prepare('SELECT name,digest FROM _venn ORDER BY name').all() : [];
    assert(applied.length <= migrations.length);
    for (const [i, row] of applied.entries()) {
      assert.equal(row.name, migrations[i].name);
      assert.equal(row.digest, migrations[i].digest, 'Applied migration was edited');
      expected.exec(migrations[i].sql);
    }
    // Only adopt a database whose structure matches the Phase 3 baseline exactly.
    const adopt = !tracked && current.length > 0;
    if (adopt) expected.exec(migrations[0].sql);
    assert.deepEqual(
      current,
      schema(expected),
      'Unexpected SQLite schema. Restore the correct backup or follow the Phase 3 upgrade guide.'
    );
    if (check || applied.length === migrations.length) {
      assert.equal(
        applied.length,
        migrations.length,
        'Database needs migration. Stop writers and run pnpm db:migrate'
      );
      return;
    }
    if (current.length) {
      const path = file + '.' + Date.now() + '.db';
      await copy(db, path);
      console.log('Verified backup', path);
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec('CREATE TABLE IF NOT EXISTS _venn(name TEXT PRIMARY KEY,digest TEXT NOT NULL)');
      for (const [i, m] of migrations.entries()) {
        if (i < applied.length) continue;
        if (!(adopt && i === 0)) {
          db.exec(m.sql);
          expected.exec(m.sql);
        }
        db.prepare('INSERT INTO _venn VALUES (?,?)').run(m.name, m.digest);
      }
      assert.deepEqual(schema(db), schema(expected));
      verify(db);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  } finally {
    expected.close();
    db.close();
  }
}
if (import.meta.main) {
  const [, , action, source, target] = process.argv;
  if (action === 'copy') {
    const db = new DatabaseSync(source, { readOnly: true });
    try {
      await copy(db, target);
    } finally {
      db.close();
    }
  } else {
    assert(['check', 'migrate'].includes(action));
    if (action === 'check' && !existsSync(localPath()))
      throw Error('Missing database. Run pnpm db:migrate then pnpm db:seed for a fresh installation.');
    await migrate(localPath(), action === 'check');
  }
}
