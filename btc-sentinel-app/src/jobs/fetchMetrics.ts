import { prisma } from 'wasp/server';
import { fetchMetricData, ALL_METRICS } from '../server/researchBitcoin.js';

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const BATCH_SIZE = 500;

export const fetchMetricsJob = async () => {
  console.log('[fetchMetrics] Fetching all historical metrics...');

  for (let i = 0; i < ALL_METRICS.length; i++) {
    const metric = ALL_METRICS[i];

    // Space out API calls to avoid burst rate limits
    if (i > 0) await delay(1000);

    try {
      const dataPoints = await fetchMetricData(metric);
      if (dataPoints.length === 0) {
        console.warn(`[fetchMetrics] No data for ${metric}`);
        continue;
      }

      // Use createMany with skipDuplicates for fast bulk insert
      // Then update the latest value separately
      let created = 0;
      for (let b = 0; b < dataPoints.length; b += BATCH_SIZE) {
        const batch = dataPoints.slice(b, b + BATCH_SIZE);
        const result = await prisma.metricSnapshot.createMany({
          data: batch.map((p) => ({
            metric,
            value: p.value,
            date: p.date,
          })),
          skipDuplicates: true,
        });
        created += result.count;
      }

      // Update the latest value in case it changed
      const latest = dataPoints[dataPoints.length - 1];
      await prisma.metricSnapshot.upsert({
        where: { metric_date: { metric, date: latest.date } },
        update: { value: latest.value, fetchedAt: new Date() },
        create: { metric, value: latest.value, date: latest.date },
      });

      console.log(`[fetchMetrics] ${metric}: ${created} new rows added, ${dataPoints.length} total from API (${dataPoints[0].date} to ${latest.date})`);
    } catch (e) {
      console.error(`[fetchMetrics] Error fetching ${metric}:`, e);
    }
  }

  console.log('[fetchMetrics] Done.');
};
