// Stream the pretty-printed NVD 2.0 annual feeds without holding a year in memory.
import { createReadStream, readFileSync, readdirSync } from 'node:fs';
import { createGunzip } from 'node:zlib';
import { createInterface } from 'node:readline';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import process from 'node:process';
import assert from 'node:assert/strict';
import { parseNVDItem } from '../server/lib/nvd-parser.ts';

const [, , dir, asOf] = process.argv;
const end = Date.parse(asOf);
assert(Number.isFinite(end), 'Supply a feed directory and ISO UTC snapshot time');
const cutoff = end - 90 * 86400000;
const catalog = JSON.parse(readFileSync(join(dir, 'known_exploited_vulnerabilities.json'), 'utf8'));
const kev = new Set(catalog.vulnerabilities.map((v) => v.cveID));
assert.equal(kev.size, catalog.count);
const db = new DatabaseSync(':memory:');
for (const name of readdirSync('database/migrations').sort())
  db.exec(readFileSync(join('database/migrations', name), 'utf8'));
const insert =
  db.prepare(`INSERT INTO Vulnerability(cveId,description,cvssScore,cvssVector,publishedDate,lastModifiedDate,
configurations,vulnStatus,affectedProducts,"references",isKnownExploited,feedSourceId)
VALUES(?,?,?,?,?,?,?,?,?,?,?,'nvd') ON CONFLICT(cveId) DO UPDATE SET description=excluded.description,
cvssScore=excluded.cvssScore,cvssVector=excluded.cvssVector,publishedDate=excluded.publishedDate,
lastModifiedDate=excluded.lastModifiedDate,configurations=excluded.configurations,vulnStatus=excluded.vulnStatus,
affectedProducts=excluded.affectedProducts,"references"=excluded."references"
WHERE excluded.lastModifiedDate >= Vulnerability.lastModifiedDate`);
let scanned = 0,
  maxRow = 0;
const cpu = [];
const sources = [];
db.exec('BEGIN');
async function annual(year) {
  const file = join(dir, year + '.gz');
  const lines = createInterface({ input: createReadStream(file).pipe(createGunzip()), crlfDelay: Infinity });
  let raw = '',
    reading = false,
    expected,
    actual = 0;
  for await (const line of lines) {
    if (!reading) {
      if (line.includes('"totalResults"')) expected = Number(line.match(/\d+/)[0]);
      if (line.includes('"timestamp"')) sources.push(line.split('"')[3]);
      if (line.includes('"vulnerabilities"')) reading = true;
      continue;
    }
    if (line !== '  }, {' && line !== '  } ]') {
      raw += line;
      continue;
    }
    const item = JSON.parse('{' + raw + '}');
    raw = '';
    actual++;
    scanned++;
    const c = item.cve;
    const recent = [c.published, c.lastModified].some((s) => {
      const t = Date.parse(s.endsWith('Z') ? s : s + 'Z');
      return t >= cutoff && t <= end;
    });
    if (!recent && !kev.has(c.id)) continue;
    const start = process.cpuUsage();
    const v = parseNVDItem(item);
    const values = [
      v.cveId,
      v.description,
      v.cvssScore,
      v.cvssVector,
      v.publishedDate?.toISOString() ?? null,
      v.lastModifiedDate?.toISOString() ?? null,
      JSON.stringify(v.configurations),
      v.vulnStatus,
      JSON.stringify(v.affectedProducts),
      JSON.stringify(v.references),
      Number(kev.has(v.cveId)),
    ];
    insert.run(...values);
    const elapsed = process.cpuUsage(start);
    cpu.push(elapsed.user + elapsed.system);
    maxRow = Math.max(
      maxRow,
      values.reduce((sum, x) => sum + Buffer.byteLength(String(x)), 0)
    );
  }
  assert.equal(actual, expected, String(year));
}
for (let year = new Date(end).getUTCFullYear(); year >= 2002; year--) await annual(year);
await annual('nvdcve-2.0-modified.json');
const missing = catalog.vulnerabilities.filter(
  (v) => !db.prepare('SELECT 1 FROM Vulnerability WHERE cveId=?').get(v.cveID)
);
for (const v of missing)
  db.prepare(
    `INSERT INTO Vulnerability(cveId,description,affectedProducts,"references",isKnownExploited,feedSourceId) VALUES (?,?,'[]','[]',1,'cisa_kev')`
  ).run(v.cveID, v.shortDescription);
db.exec('COMMIT');
const stats = db
  .prepare(
    'SELECT count(*) records,sum(isKnownExploited) kev,sum(lastModifiedDate>=? OR publishedDate>=?) recent,sum(lastModifiedDate>=?) changedDay FROM Vulnerability'
  )
  .get(
    new Date(cutoff).toISOString(),
    new Date(cutoff).toISOString(),
    new Date(end - 86400000).toISOString()
  );
assert.equal(stats.kev, kev.size);
const bytes = db
  .prepare('SELECT page_count*page_size bytes FROM pragma_page_count,pragma_page_size')
  .get().bytes;

cpu.sort((a, b) => a - b);
console.log({
  asOf,
  oldestFeed: sources.sort()[0],
  newestFeed: sources.at(-1),
  catalog: catalog.catalogVersion,
  scanned,
  ...stats,
  kevOnlyStubs: missing.length,
  bytes,
  maxRow,

  p95LocalCpuMicroseconds: cpu[Math.floor(cpu.length * 0.95)],
});
if (process.argv.includes('--d1')) {
  const { getPlatformProxy } = await import('wrangler');
  const { migrations } = await import('./database.mjs');
  const proxy = await getPlatformProxy({
    configPath: 'wrangler.jsonc',
    persist: false,
    remoteBindings: false,
  });
  const d1 = proxy.env.DB;
  try {
    for (const migration of migrations) {
      const statements = migration.sql
        .replace(/^--.*$/gm, '')
        .split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      await d1.batch(statements.map((s) => d1.prepare(s)));
    }
    const keys = db
      .prepare("SELECT name FROM pragma_table_info('Vulnerability')")
      .all()
      .map((col) => col.name);
    const add = d1.prepare(
      'INSERT INTO Vulnerability (' +
        keys.map((k) => '"' + k + '"').join(',') +
        ') VALUES (' +
        keys.map(() => '?').join(',') +
        ')'
    );
    const update = d1.prepare(
      'UPDATE Vulnerability SET description=?,lastModifiedDate=?,lastIngested=? WHERE cveId=?'
    );
    for (const mode of ['initial', 'incremental']) {
      const rows = db.prepare(
        'SELECT * FROM Vulnerability WHERE id>? AND lastModifiedDate>=? ORDER BY id LIMIT 64'
      );
      const all = db.prepare('SELECT * FROM Vulnerability WHERE id>? ORDER BY id LIMIT 64');
      let id = 0,
        reads = 0,
        writes = 0,
        size = 0,
        n = 0;
      const samples = [];
      const since = new Date(end - 86400000).toISOString();
      while (true) {
        const page = mode === 'initial' ? all.all(id) : rows.all(id, since);
        if (!page.length) break;
        const before = process.cpuUsage();
        const result = await d1.batch(
          page.map((row) =>
            mode === 'initial'
              ? add.bind(...keys.map((k) => row[k]))
              : update.bind(
                  row.description,
                  new Date(end).toISOString(),
                  new Date(end).toISOString(),
                  row.cveId
                )
          )
        );
        const elapsed = process.cpuUsage(before);
        samples.push(elapsed.user + elapsed.system);
        for (const { meta } of result) {
          reads += meta.rows_read;
          writes += meta.rows_written;
          size = meta.size_after;
          n++;
        }
        id = page.at(-1).id;
      }
      samples.sort((a, b) => a - b);
      console.log({
        mode,
        n,
        reads,
        writes,
        size,
        p95BatchClientCpuUs: samples[Math.floor(samples.length * 0.95)],
      });
    }
    assert.equal(await d1.prepare('SELECT count(*) n FROM Vulnerability').first('n'), stats.records);
  } finally {
    await proxy.dispose();
  }
}
db.close();
