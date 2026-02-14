import { prisma } from 'wasp/server';
import { fetchLatestMetricValue, ALL_METRICS } from '../server/bgeometrics.js';

export const fetchMetricsJob = async () => {
  console.log('[fetchMetrics] Fetching latest metrics...');

  for (const metric of ALL_METRICS) {
    try {
      const latest = await fetchLatestMetricValue(metric);
      if (!latest) {
        console.warn(`[fetchMetrics] No data for ${metric}`);
        continue;
      }

      await prisma.metricSnapshot.upsert({
        where: {
          metric_date: { metric, date: latest.date },
        },
        update: { value: latest.value, fetchedAt: new Date() },
        create: {
          metric,
          value: latest.value,
          date: latest.date,
        },
      });

      console.log(`[fetchMetrics] ${metric}: ${latest.value} (${latest.date})`);
    } catch (e) {
      console.error(`[fetchMetrics] Error fetching ${metric}:`, e);
    }
  }

  console.log('[fetchMetrics] Done.');
};
