export interface AlertNotificationPayload {
  cveId: string;
  riskScore: number;
  severity: string;
  watchlistName: string;
  description: string;
  isKnownExploited?: boolean;
}

/**
 * Dispatches an alert message to a configured Slack Incoming Webhook URL
 */
export async function sendSlackAlert(
  webhookUrl: string,
  payload: AlertNotificationPayload
): Promise<boolean> {
  if (!webhookUrl) return false;

  const severityEmoji =
    payload.severity === 'critical' ? '🚨' : payload.severity === 'high' ? '⚠️' : 'ℹ️';

  const body = {
    text: `${severityEmoji} *[Venn Alert]* ${payload.cveId} (${payload.severity.toUpperCase()} - ${payload.riskScore.toFixed(1)}) affecting ${payload.watchlistName}`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: `${severityEmoji} Venn Vulnerability Alert: ${payload.cveId}`,
          emoji: true,
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Severity / Risk Score:*\n\`${payload.severity.toUpperCase()}\` (${payload.riskScore.toFixed(1)})`,
          },
          {
            type: 'mrkdwn',
            text: `*Monitored Stack:*\n${payload.watchlistName}`,
          },
          {
            type: 'mrkdwn',
            text: `*CISA KEV Status:*\n${payload.isKnownExploited ? '🔥 Known Exploited in Wild' : 'No active KEV campaign'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Status:*\nUnacknowledged Action Required`,
          },
        ],
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Summary:*\n${payload.description.slice(0, 300)}${payload.description.length > 300 ? '...' : ''}`,
        },
      },
    ],
  };

  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      console.warn(`[NOTIFY] Slack webhook returned status ${res.status}`);
      return false;
    }

    console.log(`[NOTIFY] Successfully dispatched Slack alert for ${payload.cveId}`);
    return true;
  } catch (error) {
    console.error(`[NOTIFY] Failed to dispatch Slack notification for ${payload.cveId}:`, error);
    return false;
  }
}

/**
 * Central notification dispatcher for newly triggered security alerts
 */
export async function dispatchAlertNotifications(opts: {
  user: { email: string; slackWebhookUrl?: string | null; emailNotification?: boolean };
  watchlist: { name: string; notifySlack?: boolean; notifyEmail?: boolean };
  vuln: { cveId: string; description: string; isKnownExploited?: boolean };
  riskScore: number;
  severity: string;
}): Promise<{ slackSent: boolean; emailSent: boolean }> {
  let slackSent = false;
  const emailSent = false;

  const payload: AlertNotificationPayload = {
    cveId: opts.vuln.cveId,
    riskScore: opts.riskScore,
    severity: opts.severity,
    watchlistName: opts.watchlist.name,
    description: opts.vuln.description,
    isKnownExploited: opts.vuln.isKnownExploited,
  };

  // 1. Dispatch Slack webhook if configured on user or watchlist
  if (opts.user.slackWebhookUrl) {
    slackSent = await sendSlackAlert(opts.user.slackWebhookUrl, payload);
  }

  // 2. Email notification placeholder (e.g. Resend / Postmark integration)
  if (opts.user.emailNotification && opts.user.email) {
    console.log(`[NOTIFY] Email alert queued for ${opts.user.email} regarding ${opts.vuln.cveId}`);
  }

  return { slackSent, emailSent };
}
