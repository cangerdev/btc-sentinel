import { prisma } from 'wasp/server';
import { emailSender } from 'wasp/server/email';

export const checkAlertsJob = async () => {
  console.log('[checkAlerts] Checking alerts...');

  const alerts = await prisma.alert.findMany({
    where: { enabled: true },
    include: { user: true },
  });

  for (const alert of alerts) {
    try {
      // Check cooldown
      if (alert.lastTriggered) {
        const cooldownMs = alert.cooldownHours * 60 * 60 * 1000;
        if (Date.now() - alert.lastTriggered.getTime() < cooldownMs) continue;
      }

      // Get latest two snapshots for this metric to detect crossings
      const snapshots = await prisma.metricSnapshot.findMany({
        where: { metric: alert.metric },
        orderBy: { date: 'desc' },
        take: 2,
      });

      if (snapshots.length === 0) continue;

      const current = snapshots[0].value;
      const previous = snapshots.length > 1 ? snapshots[1].value : null;

      let triggered = false;

      switch (alert.condition) {
        case 'greater_than':
          triggered = current > alert.threshold;
          break;
        case 'less_than':
          triggered = current < alert.threshold;
          break;
        case 'crosses_above':
          if (previous !== null) {
            triggered = previous <= alert.threshold && current > alert.threshold;
          }
          break;
        case 'crosses_below':
          if (previous !== null) {
            triggered = previous >= alert.threshold && current < alert.threshold;
          }
          break;
      }

      if (triggered) {
        console.log(`[checkAlerts] Alert triggered: ${alert.metric} ${alert.condition} ${alert.threshold} (current: ${current})`);

        // Get user email from auth identities
        const authUser = await prisma.auth.findFirst({
          where: { userId: alert.userId },
          include: { identities: true },
        });

        const emailIdentity = authUser?.identities?.find(
          (i: any) => i.providerName === 'email'
        );

        if (emailIdentity) {
          const providerData = JSON.parse(emailIdentity.providerData);
          const userEmail = providerData.email || emailIdentity.providerUserId;

          await emailSender.send({
            to: userEmail,
            subject: `🚨 BTC Sentinel Alert: ${alert.metric}`,
            text: `Your alert has been triggered!\n\nMetric: ${alert.metric}\nCondition: ${alert.condition}\nThreshold: ${alert.threshold}\nCurrent value: ${current}\nDate: ${snapshots[0].date}`,
            html: `<h2>🚨 BTC Sentinel Alert</h2>
              <p>Your alert has been triggered!</p>
              <ul>
                <li><strong>Metric:</strong> ${alert.metric}</li>
                <li><strong>Condition:</strong> ${alert.condition.replace('_', ' ')}</li>
                <li><strong>Threshold:</strong> ${alert.threshold}</li>
                <li><strong>Current value:</strong> ${current}</li>
                <li><strong>Date:</strong> ${snapshots[0].date}</li>
              </ul>`,
          });
        }

        await prisma.alert.update({
          where: { id: alert.id },
          data: { lastTriggered: new Date() },
        });
      }
    } catch (e) {
      console.error(`[checkAlerts] Error processing alert ${alert.id}:`, e);
    }
  }

  console.log('[checkAlerts] Done.');
};
