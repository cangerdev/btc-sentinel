import { useQuery, getMetricSnapshots } from 'wasp/client/operations';
import { Link } from 'react-router-dom';
import {
  LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceArea, ReferenceLine,
} from 'recharts';

const CHART_HEIGHT = 350;

export function DashboardPage() {
  const { data: mvrvZData, isLoading: loadingZ } = useQuery(getMetricSnapshots, { metric: 'mvrv_zscore' });
  const { data: nuplData, isLoading: loadingN } = useQuery(getMetricSnapshots, { metric: 'nupl' });
  const { data: mvrvData, isLoading: loadingM } = useQuery(getMetricSnapshots, { metric: 'mvrv' });
  const { data: soprData, isLoading: loadingS } = useQuery(getMetricSnapshots, { metric: 'sopr' });
  const isLoading = loadingZ || loadingN || loadingM || loadingS;

  const latestValue = (data: any[] | undefined) => {
    if (!data || data.length === 0) return '—';
    return data[data.length - 1].value.toFixed(3);
  };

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
          <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            <MetricCard label="MVRV Z-Score" value={latestValue(mvrvZData)} />
            <MetricCard label="NUPL" value={latestValue(nuplData)} />
            <MetricCard label="MVRV" value={latestValue(mvrvData)} />
            <MetricCard label="SOPR" value={latestValue(soprData)} />
          </div>

          {/* MVRV Z-Score Chart */}
          <ChartSection title="MVRV Z-Score">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <AreaChart data={mvrvZData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(mvrvZData)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis />
                <Tooltip labelFormatter={(d) => d} />
                <ReferenceArea y1={7} y2={10} fill="#ef4444" fillOpacity={0.1} label="Extreme" />
                <ReferenceArea y1={5} y2={7} fill="#f97316" fillOpacity={0.1} label="Elevated" />
                <ReferenceArea y1={-1} y2={0} fill="#22c55e" fillOpacity={0.1} label="Undervalued" />
                <Area type="monotone" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} dot={false} name="Z-Score" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* NUPL Chart */}
          <ChartSection title="NUPL (Net Unrealized Profit/Loss)">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <AreaChart data={nuplData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(nuplData)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis />
                <Tooltip labelFormatter={(d) => d} />
                <ReferenceArea y1={0.75} y2={1} fill="#ef4444" fillOpacity={0.15} label="Euphoria" />
                <ReferenceArea y1={0.5} y2={0.75} fill="#f97316" fillOpacity={0.1} label="Belief" />
                <ReferenceArea y1={0.25} y2={0.5} fill="#eab308" fillOpacity={0.1} label="Optimism" />
                <ReferenceArea y1={0} y2={0.25} fill="#84cc16" fillOpacity={0.1} label="Hope" />
                <ReferenceArea y1={-0.5} y2={0} fill="#22c55e" fillOpacity={0.15} label="Capitulation" />
                <Area type="monotone" dataKey="value" stroke="#06b6d4" fill="#06b6d4" fillOpacity={0.3} dot={false} name="NUPL" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* MVRV Chart */}
          <ChartSection title="MVRV Ratio">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <AreaChart data={mvrvData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(mvrvData)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis />
                <Tooltip labelFormatter={(d) => d} />
                <ReferenceLine y={3.5} stroke="#ef4444" strokeDasharray="5 5" label="Overvalued" />
                <ReferenceLine y={1} stroke="#22c55e" strokeDasharray="5 5" label="Underwater" />
                <Area type="monotone" dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.3} dot={false} name="MVRV" />
              </AreaChart>
            </ResponsiveContainer>
          </ChartSection>

          {/* SOPR Chart */}
          <ChartSection title="SOPR (Spent Output Profit Ratio)">
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <LineChart data={soprData || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tickFormatter={shortDate} interval={getTickInterval(soprData)} angle={-45} textAnchor="end" height={50} fontSize={11} />
                <YAxis domain={['auto', 'auto']} />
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

function getTickInterval(data: any[] | undefined): number {
  if (!data) return 0;
  const len = data.length;
  if (len <= 30) return 0;
  // Show ~10-12 ticks regardless of data size
  return Math.floor(len / 10);
}
