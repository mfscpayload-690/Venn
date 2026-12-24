import { prisma } from '../lib/prisma';
import { calculateRiskScore } from '../lib/risk-engine';
import { dispatchAlertNotifications } from '../lib/notifications';

export async function runRiskRecalculation(
  ownerId?: string
): Promise<{ alertsProcessed: number; snapshotsCreated: number }> {
  console.log('[WORKER-RISK] Starting risk recalculation job...');
  let alertsProcessed = 0;
  let snapshotsCreated = 0;

  try {
    const users = await prisma.user.findMany({
      where: ownerId ? { id: ownerId } : undefined,
      include: { watchlists: { where: { archivedAt: null } } },
    });

    const vulnerabilities = await prisma.vulnerability.findMany();

    for (const user of users) {
      let criticalCount = 0;
      let highCount = 0;
      let mediumCount = 0;
      let lowCount = 0;
      let activeExploitCount = 0;

      for (const watchlist of user.watchlists) {
        const review: { cveId: string; reason: string }[] = [];
        const eligibleIds: number[] = [];
        for (const vuln of vulnerabilities) {
          const riskResult = calculateRiskScore(vuln, watchlist);

          if (riskResult.status === 'review') review.push({ cveId: vuln.cveId, reason: riskResult.reason });
          if (riskResult.status === 'eligible') {
            eligibleIds.push(vuln.id);
            const scoring = {
              eligible: true,
              riskEvidence: JSON.stringify(riskResult.evidence),
              riskScore: riskResult.score,
              severity: riskResult.severity,
            };
            // Count severity levels for active unacknowledged posture
            if (riskResult.severity === 'critical') criticalCount++;
            else if (riskResult.severity === 'high') highCount++;
            else if (riskResult.severity === 'medium') mediumCount++;
            else lowCount++;

            if (vuln.isKnownExploited) activeExploitCount++;

            const existingAlert = await prisma.alert.findUnique({
              where: {
                userId_vulnerabilityId_watchlistId: {
                  userId: user.id,
                  vulnerabilityId: vuln.id,
                  watchlistId: watchlist.id,
                },
              },
            });

            await prisma.alert.upsert({
              where: {
                userId_vulnerabilityId_watchlistId: {
                  userId: user.id,
                  vulnerabilityId: vuln.id,
                  watchlistId: watchlist.id,
                },
              },
              update: scoring,
              create: {
                userId: user.id,
                vulnerabilityId: vuln.id,
                watchlistId: watchlist.id,
                ...scoring,
              },
            });

            // If new high or critical alert, dispatch notification
            if (!existingAlert && (riskResult.severity === 'critical' || riskResult.severity === 'high')) {
              await dispatchAlertNotifications({
                user,
                watchlist,
                vuln,
                riskScore: riskResult.score,
                severity: riskResult.severity,
              }).catch((err) => console.error('[WORKER-RISK] Notification dispatch error:', err));
            }

            alertsProcessed++;
          }
        }
        // Preserve historical alerts and acknowledgements when a match ceases to qualify.
        await prisma.alert.updateMany({
          where: {
            userId: user.id,
            watchlistId: watchlist.id,
            eligible: true,
            vulnerabilityId: { notIn: eligibleIds },
          },
          data: { eligible: false },
        });
        const reviewItems = JSON.stringify(review);
        if (reviewItems !== watchlist.reviewItems) {
          await prisma.watchlist.update({
            where: { id: watchlist.id },
            data: { reviewItems, updatedAt: watchlist.updatedAt },
          });
        }
      }

      // Generate daily RiskSnapshot
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      // Compute 7-day slope trend
      const recentSnapshots = await prisma.riskSnapshot.findMany({
        where: {
          userId: user.id,
          snapshotDate: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
        orderBy: { snapshotDate: 'asc' },
      });

      let trend7d = 0;
      if (recentSnapshots.length >= 2 && recentSnapshots[0]) {
        const first = (recentSnapshots[0].criticalCount ?? 0) + (recentSnapshots[0].highCount ?? 0);
        const current = criticalCount + highCount;
        trend7d = (current - first) / recentSnapshots.length;
      }

      await prisma.riskSnapshot.upsert({
        where: {
          userId_snapshotDate: {
            userId: user.id,
            snapshotDate: today,
          },
        },
        update: {
          criticalCount,
          highCount,
          mediumCount,
          lowCount,
          activeExploitCount,
          trend7d,
        },
        create: {
          userId: user.id,
          snapshotDate: today,
          criticalCount,
          highCount,
          mediumCount,
          lowCount,
          activeExploitCount,
          trend7d,
        },
      });

      snapshotsCreated++;
    }

    console.log(
      `[WORKER-RISK] Risk recalculation complete! Alerts: ${alertsProcessed}, Snapshots: ${snapshotsCreated}`
    );
    return { alertsProcessed, snapshotsCreated };
  } catch (error) {
    console.error('[WORKER-RISK] Risk recalculation failed:', error);
    throw error;
  }
}
