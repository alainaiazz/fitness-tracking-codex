import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from 'recharts';
import { useAppContext } from '../../contexts/AppContext';
import { useFileUpload } from '../../hooks/useFileUpload';
import type { RecoveryEntry } from '../../types';
import { generateInsights, getLastNDays, sortByDateAsc } from '../../utils/calculations';
import { parseRecoveryCSV } from '../../utils/csvParser';
import { Card } from '../shared/Card';
import { UploadZone } from '../shared/UploadZone';

function status(recovery: number) {
  if (recovery >= 80) return { label: 'Excellent', color: 'text-green-400' };
  if (recovery >= 65) return { label: 'Good', color: 'text-lime-300' };
  if (recovery >= 50) return { label: 'Moderate', color: 'text-yellow-300' };
  return { label: 'Low', color: 'text-red-400' };
}

export default function RecoveryTab() {
  const { recovery, setRecovery } = useAppContext();
  const [selected, setSelected] = useState<RecoveryEntry | null>(null);
  const upload = useFileUpload<RecoveryEntry>({ parser: parseRecoveryCSV, accept: '.csv' });

  const sorted = useMemo(() => sortByDateAsc(recovery), [recovery]);
  const latest = sorted[sorted.length - 1];
  const last30 = getLastNDays(sorted, 30);
  const insights = generateInsights(sorted);
  const stat = status(latest?.recovery ?? 0);

  return (
    <div className="space-y-4">
      <Card title="Upload Whoop CSV">
        <UploadZone
          title="Whoop Recovery"
          description="Expected format: date,recovery,sleep,strain,rhr,hrv"
          isDragging={upload.isDragging}
          isParsing={upload.isParsing}
          fileName={upload.fileName}
          inputProps={upload.inputProps}
          dropProps={upload.dropProps}
        />
        {upload.result?.errors && <p className="mt-2 text-sm text-red-300">{upload.result.errors.join(' | ')}</p>}
        {!!upload.result?.data?.length && (
          <div className="mt-2 flex items-center justify-between">
            <p className="text-xs text-slate-300">Import summary: {upload.result.data.length} rows ready</p>
            <button
              className="focus-ring rounded bg-neon-green/80 px-3 py-2 text-black"
              onClick={() => {
                setRecovery([...recovery, ...upload.result!.data!]);
                upload.setResult(null);
              }}
            >
              Confirm import
            </button>
          </div>
        )}
      </Card>

      <Card title="Current Recovery" className="p-6">
        <p className="text-5xl font-black text-neon-green">{latest?.recovery ?? '--'}%</p>
        <p className={`mt-2 text-lg font-semibold ${stat.color}`}>{stat.label}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-5 text-sm">
          <p>Sleep: <strong>{latest?.sleep?.toFixed(1) ?? '--'}h</strong> (vs 7.5h)</p>
          <p>Sleep quality: <strong>{latest?.recovery ?? '--'}%</strong></p>
          <p>Strain: <strong>{latest?.strain ?? '--'}</strong></p>
          <p>RHR: <strong>{latest?.rhr ?? '--'} bpm</strong></p>
          <p>HRV: <strong>{latest?.hrv ?? '--'} ms</strong></p>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card title="Recovery Trend">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={last30}>
                <CartesianGrid stroke="#ffffff1a" strokeDasharray="3 3" />
                <XAxis dataKey="date" hide />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Line type="monotone" dataKey="recovery" stroke="#00ff87" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Sleep Hours">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last30.slice(-14)}>
                <CartesianGrid stroke="#ffffff1a" strokeDasharray="3 3" />
                <XAxis dataKey="date" hide />
                <YAxis />
                <Tooltip />
                <Bar dataKey="sleep" fill="#60efff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Strain vs Recovery">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid stroke="#ffffff1a" />
                <XAxis dataKey="strain" name="Strain" />
                <YAxis dataKey="recovery" name="Recovery" domain={[0, 100]} />
                <Tooltip />
                <Scatter data={last30} fill="#00ff87" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <Card title="Last 30 Days">
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neon-cyan">
                <th>Date</th><th>Recovery</th><th>Sleep</th><th>Strain</th><th>RHR</th><th>HRV</th>
              </tr>
            </thead>
            <tbody>
              {last30.slice().reverse().map((row) => (
                <tr
                  key={row.date}
                  className={`cursor-pointer border-t border-white/10 ${row.recovery < 50 ? 'bg-red-500/10' : ''}`}
                  onClick={() => setSelected(row)}
                >
                  <td>{row.date}</td>
                  <td>{row.recovery}%</td>
                  <td>{row.sleep}h</td>
                  <td>{row.strain}</td>
                  <td>{row.rhr}</td>
                  <td>{row.hrv}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selected && <p className="mt-2 text-xs text-slate-300">Selected: {selected.date} | Recovery {selected.recovery}% | Sleep {selected.sleep}h</p>}
      </Card>

      <Card title="Insights">
        <ul className="list-disc pl-5 text-sm text-slate-100">
          {insights.map((insight) => (
            <li key={insight}>{insight}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
