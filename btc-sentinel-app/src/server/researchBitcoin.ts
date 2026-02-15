import axios from 'axios';

const BASE_URL = 'https://api.researchbitcoin.net';
const API_TOKEN = process.env.RESEARCH_BITCOIN_API_TOKEN;

interface ApiResponse {
  status: string;
  data: Record<string, any>[];
  meta?: any;
}

const METRIC_ENDPOINTS: Record<string, string> = {
  mvrv: '/v2/market_value_to_realized_value/mvrv',
  mvrv_zscore: '/v2/market_value_to_realized_value/mvrv_z',
  nupl: '/v2/net_unrealized_profit_loss/net_unrealized_profit_loss',
  sopr: '/v2/spent_output_profit_ratio/sopr',
};

export const ALL_METRICS = Object.keys(METRIC_ENDPOINTS);

function getHeaders() {
  if (!API_TOKEN) {
    throw new Error('RESEARCH_BITCOIN_API_TOKEN not set in .env.server');
  }
  return { 'X-API-Token': API_TOKEN };
}

export async function checkSystemInfo(): Promise<boolean> {
  try {
    const { data } = await axios.get(`${BASE_URL}/v2/info/system_info`, {
      headers: getHeaders(),
    });
    console.log('[ResearchBitcoin] System info:', data.status ?? 'ok');
    return true;
  } catch (e: any) {
    console.error('[ResearchBitcoin] System info check failed:', e.message);
    return false;
  }
}

export async function fetchMetricData(metric: string): Promise<{ date: string; value: number }[]> {
  const endpoint = METRIC_ENDPOINTS[metric];
  if (!endpoint) throw new Error(`Unknown metric: ${metric}`);

  // Request ~1 year of daily data (free tier allows last 365 days)
  const toDate = new Date();
  const fromDate = new Date();
  fromDate.setDate(fromDate.getDate() - 364);

  const { data: response } = await axios.get<ApiResponse>(`${BASE_URL}${endpoint}`, {
    headers: getHeaders(),
    params: {
      resolution: 'd1',
      output_format: 'json',
      from_time: fromDate.toISOString().slice(0, 10),
      to_time: toDate.toISOString().slice(0, 10),
    },
  });

  const items = response.data;
  if (!items || items.length === 0) return [];

  // Log first item once to confirm field names
  console.log(`[ResearchBitcoin] ${metric} sample item:`, JSON.stringify(items[0]));

  // Adaptively find the date and value fields
  const first = items[0];
  const dateKey = findKey(first, ['date', 'time', 'timestamp', 't', 'd']);
  const valueKey = findKey(first, [metric, 'value', 'v']) ?? findNumericKey(first, dateKey);

  if (!dateKey || !valueKey) {
    console.error(`[ResearchBitcoin] Could not identify fields for ${metric}. Keys:`, Object.keys(first));
    return [];
  }

  return items
    .map((item) => {
      const rawDate = String(item[dateKey]);
      const date = rawDate.length === 10 ? rawDate : rawDate.slice(0, 10); // YYYY-MM-DD
      const value = parseFloat(String(item[valueKey]));
      return { date, value };
    })
    .filter((d) => !isNaN(d.value));
}

function findKey(obj: Record<string, any>, candidates: string[]): string | undefined {
  for (const key of candidates) {
    if (key in obj) return key;
  }
  return undefined;
}

function findNumericKey(obj: Record<string, any>, excludeKey?: string): string | undefined {
  for (const [key, val] of Object.entries(obj)) {
    if (key === excludeKey) continue;
    if (typeof val === 'number' || (typeof val === 'string' && !isNaN(parseFloat(val)))) {
      return key;
    }
  }
  return undefined;
}

async function fetchPriceFromCoinGecko(): Promise<{ date: string; value: number }[]> {
  const url = 'https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=365&interval=daily';
  const { data } = await axios.get<{ prices: [number, number][] }>(url);

  if (!data.prices || data.prices.length === 0) return [];

  console.log(`[ResearchBitcoin] price: ${data.prices.length} daily points from CoinGecko`);

  return data.prices.map(([ts, price]) => ({
    date: new Date(ts).toISOString().slice(0, 10),
    value: Math.round(price * 100) / 100,
  }));
}
