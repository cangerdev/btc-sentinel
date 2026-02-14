import axios from 'axios';

const BASE_URL = 'https://bitcoin-data.com/api/v1';

interface MetricDataPoint {
  d: string;
  [key: string]: string;
}

const METRIC_ENDPOINTS: Record<string, { endpoint: string; field: string }> = {
  mvrv: { endpoint: '/mvrv', field: 'mvrv' },
  mvrv_zscore: { endpoint: '/mvrv-zscore', field: 'mvrvZscore' },
  nupl: { endpoint: '/nupl', field: 'nupl' },
  sopr: { endpoint: '/sopr', field: 'sopr' },
  puell: { endpoint: '/puell-multiple', field: 'puellMultiple' },
};

export async function fetchMetricData(metric: string): Promise<{ date: string; value: number }[]> {
  const config = METRIC_ENDPOINTS[metric];
  if (!config) throw new Error(`Unknown metric: ${metric}`);

  const { data } = await axios.get<MetricDataPoint[]>(`${BASE_URL}${config.endpoint}`);

  return data.map((d) => ({
    date: d.d,
    value: parseFloat(d[config.field]),
  })).filter((d) => !isNaN(d.value));
}

export async function fetchLatestMetricValue(metric: string): Promise<{ date: string; value: number } | null> {
  const data = await fetchMetricData(metric);
  if (data.length === 0) return null;
  return data[data.length - 1];
}

export const ALL_METRICS = Object.keys(METRIC_ENDPOINTS);
