import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { sendSlackAlert, dispatchAlertNotifications } from '../../server/lib/notifications';

describe('Alert Notification Service', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('skips dispatch if webhookUrl is empty', async () => {
    const result = await sendSlackAlert('', {
      cveId: 'CVE-2024-6387',
      riskScore: 9.5,
      severity: 'critical',
      watchlistName: 'Core Stack',
      description: 'OpenSSH vulnerability',
    });

    expect(result).toBe(false);
  });

  it('formats and posts Slack payload on critical alert', async () => {
    let capturedBody: any = null;
    globalThis.fetch = vi.fn().mockImplementation(async (url: string, opts: any) => {
      capturedBody = JSON.parse(opts.body);
      return { ok: true, status: 200 } as any;
    });

    const result = await sendSlackAlert('https://hooks.slack.com/services/test', {
      cveId: 'CVE-2024-6387',
      riskScore: 10.0,
      severity: 'critical',
      watchlistName: 'Production Stack',
      description: 'RegreSSHion remote code execution',
      isKnownExploited: true,
    });

    expect(result).toBe(true);
    expect(capturedBody).not.toBeNull();
    expect(capturedBody.text).toContain('CVE-2024-6387');
    expect(capturedBody.text).toContain('CRITICAL');
  });

  it('dispatches notifications based on user configuration', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({ ok: true, status: 200 } as any);

    const user = {
      email: 'dev@example.com',
      slackWebhookUrl: 'https://hooks.slack.com/services/sample',
      emailNotification: true,
    };
    const watchlist = { name: 'DB Servers' };
    const vuln = { cveId: 'CVE-2024-1234', description: 'Postgres buffer overflow' };

    const status = await dispatchAlertNotifications({
      user,
      watchlist,
      vuln,
      riskScore: 8.5,
      severity: 'high',
    });

    expect(status.slackSent).toBe(true);
  });
});
