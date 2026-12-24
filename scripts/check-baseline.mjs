// Called by the authenticated, isolated Node smoke test.
import assert from 'node:assert/strict';

export async function checkBaseline(origin, cookie) {
  async function get(path) {
    const response = await fetch(origin + path, {
      headers: { cookie },
      redirect: 'error',
      signal: AbortSignal.timeout(30_000),
    });
    assert.equal(response.status, 200, path);
    console.log(response.status, path);
    return response;
  }

  async function api(path) {
    return (await get('/api/' + path)).json();
  }

  const health = await api('health');
  assert.equal(health.database, 'connected');
  assert.equal(health.vulnerabilityCorpusCount, 5);
  const { data: lists } = await api('watchlists');
  assert.equal(lists.length, 1);
  const list = await api('watchlists/' + lists[0].id);
  assert.equal(list.name, 'Production Core Stack');
  assert.equal(list.products.length, 4);
  const cve = 'CVE-2024-3094';
  assert.equal((await api('vulnerabilities')).pagination.total, 5);
  assert.equal((await api('vulnerabilities/' + cve)).cveId, cve);

  const { summary } = await api('dashboard');
  const alerts = await api('alerts');
  assert.equal(summary.watchlistsCount, 1);
  assert.equal(
    alerts.pagination.total,
    summary.criticalCount + summary.highCount + summary.mediumCount + summary.lowCount
  );
  assert.ok(alerts.data.some((alert) => alert.vulnerability.cveId === 'CVE-2024-6387'));
  assert.equal((await api('alerts?acknowledged=true')).pagination.total, 0);
  assert.ok(!alerts.data.some((alert) => alert.vulnerability.cveId === cve), 'Unrelated XZ alert');
  assert.ok(alerts.data.every((alert) => alert.evidence?.algorithm === 'venn-3.0'));
  console.log('Seeded dashboard', summary);

  const pages = [
    ['/', 'Vulnerability Security Posture'],
    ['/watchlists', list.name],
    ['/watchlists/create', 'Create Technology Watchlist'],
    ['/watchlists/' + list.id, 'Edit Technology Watchlist'],
    ['/vulnerabilities', 'Vulnerability Corpus'],
    ['/vulnerabilities/' + cve, cve],
    ['/alerts', 'Security Alerts Hub'],
  ];

  for (const [path, text] of pages) {
    const html = await (await get(path)).text();
    const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<[^>]*>/g, '');
    assert.ok(visible.includes(text), `${path} missing ${text}`);
  }
}
