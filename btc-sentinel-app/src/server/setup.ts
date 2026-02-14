import { fetchMetricsJob } from '../jobs/fetchMetrics.js';
import { checkAlertsJob } from '../jobs/checkAlerts.js';
import { checkSystemInfo } from './researchBitcoin.js';

const ONE_HOUR = 60 * 60 * 1000;

export const serverSetup = async () => {
  console.log('[BTC Sentinel] Server starting, scheduling metric fetch & alert check every hour');

  // Run once on startup after a short delay
  setTimeout(async () => {
    try {
      const apiOk = await checkSystemInfo();
      if (!apiOk) {
        console.warn('[BTC Sentinel] Research Bitcoin API not reachable, skipping initial fetch');
        return;
      }
      await fetchMetricsJob();
      await checkAlertsJob();
    } catch (e) {
      console.error('[BTC Sentinel] Initial fetch error:', e);
    }
  }, 5000);

  // Then every hour (API rate limit: 60/min, 1000/hour — we make 4 per run)
  setInterval(async () => {
    try {
      const apiOk = await checkSystemInfo();
      if (!apiOk) {
        console.warn('[BTC Sentinel] Research Bitcoin API not reachable, skipping scheduled fetch');
        return;
      }
      await fetchMetricsJob();
      await checkAlertsJob();
    } catch (e) {
      console.error('[BTC Sentinel] Scheduled job error:', e);
    }
  }, ONE_HOUR);
};
