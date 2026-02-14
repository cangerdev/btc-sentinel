import { useState } from 'react';
import { useQuery, getAlerts, createAlert, updateAlert, deleteAlert } from 'wasp/client/operations';
import { Link } from 'react-router-dom';

const METRICS = [
  { value: 'mvrv', label: 'MVRV Ratio' },
  { value: 'mvrv_zscore', label: 'MVRV Z-Score' },
  { value: 'nupl', label: 'NUPL' },
  { value: 'sopr', label: 'SOPR' },
  { value: 'puell', label: 'Puell Multiple' },
];

const CONDITIONS = [
  { value: 'greater_than', label: '>' },
  { value: 'less_than', label: '<' },
  { value: 'crosses_above', label: 'Crosses Above' },
  { value: 'crosses_below', label: 'Crosses Below' },
];

export function AlertsPage() {
  const { data: alerts, isLoading } = useQuery(getAlerts);
  const [metric, setMetric] = useState('mvrv_zscore');
  const [condition, setCondition] = useState('greater_than');
  const [threshold, setThreshold] = useState('7');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createAlert({
      metric,
      condition,
      threshold: parseFloat(threshold),
    });
    setThreshold('');
  };

  const handleToggle = async (id: string, enabled: boolean) => {
    await updateAlert({ id, enabled: !enabled });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this alert?')) {
      await deleteAlert({ id });
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-3xl font-bold text-neutral-900">⚡ Alert Manager</h1>
        <Link to="/" className="rounded-lg bg-neutral-200 px-4 py-2 text-neutral-700 hover:bg-neutral-300">
          ← Dashboard
        </Link>
      </div>

      {/* Create Alert Form */}
      <form onSubmit={handleCreate} className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Create New Alert</h2>
        <div className="flex flex-wrap gap-4">
          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value)}
            className="rounded-lg border px-3 py-2"
          >
            {METRICS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>

          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="rounded-lg border px-3 py-2"
          >
            {CONDITIONS.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>

          <input
            type="number"
            step="any"
            value={threshold}
            onChange={(e) => setThreshold(e.target.value)}
            placeholder="Threshold"
            className="w-32 rounded-lg border px-3 py-2"
            required
          />

          <button
            type="submit"
            className="rounded-lg bg-orange-500 px-6 py-2 text-white hover:bg-orange-600"
          >
            Create Alert
          </button>
        </div>
      </form>

      {/* Preset Templates */}
      <div className="mb-8 rounded-xl border bg-neutral-50 p-6">
        <h2 className="mb-3 text-lg font-semibold">Quick Presets</h2>
        <div className="flex flex-wrap gap-2">
          <PresetButton
            label="🔴 Cycle Top Warning"
            onClick={() => { setMetric('mvrv_zscore'); setCondition('greater_than'); setThreshold('7'); }}
          />
          <PresetButton
            label="🟢 Accumulation Zone"
            onClick={() => { setMetric('mvrv_zscore'); setCondition('less_than'); setThreshold('0'); }}
          />
          <PresetButton
            label="📈 NUPL Euphoria"
            onClick={() => { setMetric('nupl'); setCondition('greater_than'); setThreshold('0.75'); }}
          />
          <PresetButton
            label="📉 SOPR Bear"
            onClick={() => { setMetric('sopr'); setCondition('less_than'); setThreshold('1'); }}
          />
          <PresetButton
            label="⛏️ Miner Capitulation"
            onClick={() => { setMetric('puell'); setCondition('less_than'); setThreshold('0.5'); }}
          />
        </div>
      </div>

      {/* Alert List */}
      <div className="rounded-xl border bg-white shadow-sm">
        <h2 className="border-b px-6 py-4 text-lg font-semibold">Your Alerts</h2>
        {isLoading ? (
          <p className="p-6 text-neutral-500">Loading...</p>
        ) : !alerts || alerts.length === 0 ? (
          <p className="p-6 text-neutral-500">No alerts yet. Create one above!</p>
        ) : (
          <div className="divide-y">
            {alerts.map((alert: any) => (
              <div key={alert.id} className="flex items-center justify-between px-6 py-4">
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => handleToggle(alert.id, alert.enabled)}
                    className={`h-4 w-4 rounded-full ${alert.enabled ? 'bg-green-500' : 'bg-neutral-300'}`}
                    title={alert.enabled ? 'Enabled' : 'Disabled'}
                  />
                  <div>
                    <span className="font-medium">
                      {METRICS.find((m) => m.value === alert.metric)?.label || alert.metric}
                    </span>
                    <span className="mx-2 text-neutral-400">
                      {CONDITIONS.find((c) => c.value === alert.condition)?.label || alert.condition}
                    </span>
                    <span className="font-mono font-bold">{alert.threshold}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {alert.lastTriggered && (
                    <span className="text-xs text-neutral-400">
                      Last: {new Date(alert.lastTriggered).toLocaleDateString()}
                    </span>
                  )}
                  <button
                    onClick={() => handleDelete(alert.id)}
                    className="text-red-400 hover:text-red-600"
                  >
                    ✕
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PresetButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg border bg-white px-3 py-2 text-sm hover:bg-neutral-100"
    >
      {label}
    </button>
  );
}
