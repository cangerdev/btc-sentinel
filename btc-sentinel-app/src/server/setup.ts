import { fetchMetricsJob } from '../jobs/fetchMetrics.js';
import { checkAlertsJob } from '../jobs/checkAlerts.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export const serverSetup = async () => {
  console.log('[BTC Sentinel] Server starting, scheduling metric fetch & alert check every 15 min');

  // Run once on startup after a short delay
  setTimeout(async () => {
    try {
      await fetchMetricsJob();
      await checkAlertsJob();
    } catch (e) {
      console.error('[BTC Sentinel] Initial fetch error:', e);
    }
  }, 5000);

  // Then every 15 minutes
  setInterval(async () => {
    try {
      await fetchMetricsJob();
      await checkAlertsJob();
    } catch (e) {
      console.error('[BTC Sentinel] Scheduled job error:', e);
    }
  }, FIFTEEN_MINUTES);
};
