import { useQuery, getMetricSnapshots } from 'wasp/client/operations';
import { Link } from 'react-router-dom';
import {
  ComposedChart, LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceArea, ReferenceLine,
} from 'recharts';

const CHART_HEIGHT = 350;

interface DataPoint {
  date: string;
  value: number;
}

interface MergedPoint {
  date: string;
  value?: number;
  price?: number;
}

function mergeWithPrice(metricData: DataPoint[] | undefined, priceData: DataPoint[] | undefined): MergedPoint[] {
  const map = new Map<string, MergedPoint>();

  if (priceData) {
    for (const p of priceData) {
      map.set(p.date, { date: p.date, price: p.value });
    }
  }
  if (metricData) {
    for (const m of metricData) {
      const existing = map.get(m.date);
      if (existing) {
        existing.value = m.value;
      } else {
        map.set(m.date, { date: m.date, value: m.value });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
}

function formatPrice(val: number): string {
  if (val >= 1000) return `$${Math.round(val / 1000)}k`;
  return `$${val}`;
}

function formatPriceFull(val: number): string {
  return `$${val.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export function DashboardPage() {
  const { data: mvrvZData, isLoading: loadingZ } = useQuery(getMetricSnapshots, { metric: 'mvrv_zscore' });
  const { data: nuplData, isLoading: loadingN } = useQuery(getMetricSnapshots, { metric: 'nupl' });
  const { data: mvrvData, isLoading: loadingM } = useQuery(getMetricSnapshots, { metric: 'mvrv' });
  const { data: soprData, isLoading: loadingS } = useQuery(getMetricSnapshots, { metric: 'sopr' });
  const { data: priceData, isLoading: loadingP } = useQuery(getMetricSnapshots, { metric: 'price' });
  const isLoading = loadingZ || loadingN || loadingM || loadingS || loadingP;

  const latestValue = (data: DataPoint[] | undefined) => {
    if (!data || data.length === 0) return '—';
    return data[data.length - 1].value.toFixed(3);
  };

  const latestPrice = (data: DataPoint[] | undefined) => {
    if (!data || data.length === 0) return '—';
    return formatPriceFull(data[data.length - 1].value);
  };

  const mvrvZMerged = mergeWithPrice(mvrvZData, priceData);
  const nuplMerged = mergeWithPrice(nuplData, priceData);
  const mvrvMerged = mergeWithPrice(mvrvData, priceData);
  const soprMerged = mergeWithPrice(soprData, priceData);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-neutral-900">₿ BTC Sentinel Dashboard</h1>
        <Link to="/alerts" className="rounded-lg bg-orange-500 px-4 py-2 text-white hover:bg-orange-600">
          ⚡ Manage Alerts
        </Link>
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center">
          <p className="text-lg text-neutral-500">Loading metrics...</p>
        </div>
      ) : (
        <>
          {/* Metric Cards */}
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-5">
            <MetricCard label="BTC Price" value={latestPrice(priceData)} />
            <MetricCard label="MVRV Z-Score" value={latestValue(mvrvZData)} />
            <MetricCard label="NUPL" value={latestValue(nuplData)} />
            <MetricCard label="MVRV" value={latestValue(mvrvData)} />
            <MetricCard label="SOPR" value={latestValue(soprData)} />
          </div>

          {/* MVRV Z-Score Chart */}
          <ChartSection title="MVRV Z-Score">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <ComposedChart data={mvrvZMerged}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(mvrvZMerged)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis yAxisId="left" scale="log" domain={['auto', 'auto']} tickFormatter={formatPrice} orientation="left" stroke="#9ca3af" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#8b5cf6" fontSize={11} />
                <Tooltip labelFormatter={(d) => d} formatter={(val: number, name: string) => [name === 'BTC Price' ? formatPriceFull(val) : val.toFixed(3), name]} />
                <ReferenceArea yAxisId="right" y1={7} y2={10} fill="#ef4444" fillOpacity={0.1} label="Extreme" />
                <ReferenceArea yAxisId="right" y1={5} y2={7} fill="#f97316" fillOpacity={0.1} label="Elevated" />
                <ReferenceArea yAxisId="right" y1={-1} y2={0} fill="#22c55e" fillOpacity={0.1} label="Undervalued" />
                <Line yAxisId="left" type="monotone" dataKey="price" stroke="#9ca3af" dot={false} name="BTC Price" strokeWidth={1.5} />
                <Area yAxisId="right" type="monotone" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} dot={false} name="Z-Score" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* NUPL Chart */}
          <ChartSection title="NUPL (Net Unrealized Profit/Loss)">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <ComposedChart data={nuplMerged}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(nuplMerged)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis yAxisId="left" scale="log" domain={['auto', 'auto']} tickFormatter={formatPrice} orientation="left" stroke="#9ca3af" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#06b6d4" fontSize={11} />
                <Tooltip labelFormatter={(d) => d} formatter={(val: number, name: string) => [name === 'BTC Price' ? formatPriceFull(val) : val.toFixed(3), name]} />
                <ReferenceArea yAxisId="right" y1={0.75} y2={1} fill="#ef4444" fillOpacity={0.15} label="Euphoria" />
                <ReferenceArea yAxisId="right" y1={0.5} y2={0.75} fill="#f97316" fillOpacity={0.1} label="Belief" />
                <ReferenceArea yAxisId="right" y1={0.25} y2={0.5} fill="#eab308" fillOpacity={0.1} label="Optimism" />
                <ReferenceArea yAxisId="right" y1={0} y2={0.25} fill="#84cc16" fillOpacity={0.1} label="Hope" />
                <ReferenceArea yAxisId="right" y1={-0.5} y2={0} fill="#22c55e" fillOpacity={0.15} label="Capitulation" />
                <Line yAxisId="left" type="monotone" dataKey="price" stroke="#9ca3af" dot={false} name="BTC Price" strokeWidth={1.5} />
                <Area yAxisId="right" type="monotone" dataKey="value" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.3} dot={false} name="NUPL" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* MVRV Chart */}
          <ChartSection title="MVRV Ratio">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <ComposedChart data={mvrvMerged}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(mvrvMerged)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis yAxisId="left" scale="log" domain={['auto', 'auto']} tickFormatter={formatPrice} orientation="left" stroke="#9ca3af" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={11} />
                <Tooltip labelFormatter={(d) => d} formatter={(val: number, name: string) => [name === 'BTC Price' ? formatPriceFull(val) : val.toFixed(3), name]} />
                <ReferenceLine yAxisId="right" y={3.5} stroke="#ef4444" strokeDasharray="5 5" label="Overvalued" />
                <ReferenceLine yAxisId="right" y={1} stroke="#22c55e" strokeDasharray="5 5" label="Underwater" />
                <Line yAxisId="left" type="monotone" dataKey="price" stroke="#9ca3af" dot={false} name="BTC Price" strokeWidth={1.5} />
                <Area yAxisId="right" type="monotone" dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} dot={false} name="MVRV" />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* SOPR Chart — stacked layout */}
          <ChartSection title="SOPR (Spent Output Profit Ratio)">
            {/* Top: BTC Price */}
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={soprMerged}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={false} height={5} />
                <YAxis scale="log" domain={['auto', 'auto']} tickFormatter={formatPrice} stroke="#9ca3af" fontSize={11} />
                <Tooltip labelFormatter={(d) => d} formatter={(val: number) => [formatPriceFull(val), 'BTC Price']} />
                <Line type="monotone" dataKey="price" stroke="#9ca3af" dot={false} name="BTC Price" strokeWidth={1.5} />
              </LineChart>
            </ResponsiveContainer>
            {/* Bottom: SOPR */}
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={soprMerged}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(soprMerged)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis domain={['auto', 'auto']} stroke="#10b981" fontSize={11} />
                <Tooltip labelFormatter={(d) => d} />
                <ReferenceLine y={1} stroke="#ef4444" strokeDasharray="5 5" label="Break-even" />
                <Line type="monotone" dataKey="value" stroke="#10b981" dot={false} name="SOPR" />
              </LineChart>
            </ResponsiveContainer>
          </ChartSection>

        </>
      )}
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-white p-4 shadow-sm">
      <p className="text-sm text-neutral-500">{label}</p>
      <p className="text-2xl font-bold text-neutral-900">{value}</p>
    </div>
  );
}

function ChartSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
      <h2 className="mb-4 text-xl font-semibold text-neutral-800">{title}</h2>
      {children}
    </div>
  );
}

function shortDate(d: string) {
  if (!d) return '';
  return d.slice(0, 7); // YYYY-MM
}

function getTickInterval(data: unknown[] | undefined): number {
  if (!data) return 0;
  const len = data.length;
  if (len <= 30) return 0;
  return Math.floor(len / 10);
}
