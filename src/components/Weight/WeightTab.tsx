import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../../contexts/AppContext';
import { useFileUpload } from '../../hooks/useFileUpload';
import type { WeightEntry } from '../../types';
import {
  calculateLinearTrendKgWeek,
  calculateWeeklyDelta,
  estimateDaysToGoal,
  getLastNDays,
  sortByDateAsc,
} from '../../utils/calculations';
import { parseWeightCSV } from '../../utils/csvParser';
import { Card } from '../shared/Card';
import { UploadZone } from '../shared/UploadZone';

type SortKey = 'date' | 'weight' | 'bodyFat';

type Range = '7' | '30' | '90' | 'all';

function toShortDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getDelta(data: WeightEntry[], date: string, offsetDays: number): number | null {
  const target = +new Date(date) - offsetDays * 24 * 60 * 60 * 1000;
  let nearest: WeightEntry | null = null;
  for (const item of data) {
    if (!nearest) nearest = item;
    if (Math.abs(+new Date(item.date) - target) < Math.abs(+new Date(nearest.date) - target)) nearest = item;
  }
  if (!nearest) return null;
  const current = data.find((item) => item.date === date);
  if (!current) return null;
  return Number((current.weight - nearest.weight).toFixed(2));
}

function exportChartPng(containerId: string) {
  const node = document.getElementById(containerId)?.querySelector('svg');
  if (!node) return;
  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(node);
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'weight-chart.svg';
  a.click();
  URL.revokeObjectURL(url);
}

export default function WeightTab() {
  const { weights, setWeights, profile, setProfile } = useAppContext();
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [asc, setAsc] = useState(false);
  const [range, setRange] = useState<Range>('30');
  const [editing, setEditing] = useState<{ idx: number; key: keyof WeightEntry } | null>(null);
  const [newEntry, setNewEntry] = useState<WeightEntry>({ date: new Date().toISOString().slice(0, 10), weight: 0 });

  const upload = useFileUpload<WeightEntry>({ parser: parseWeightCSV, accept: '.csv' });
  const sorted = useMemo(() => sortByDateAsc(weights), [weights]);

  const tableData = useMemo(() => {
    const arr = [...weights].sort((a, b) => {
      const factor = asc ? 1 : -1;
      if (sortKey === 'date') return (+new Date(a.date) - +new Date(b.date)) * factor;
      return ((a[sortKey] ?? 0) as number - ((b[sortKey] ?? 0) as number)) * factor;
    });
    return arr;
  }, [weights, sortKey, asc]);

  const rangedData = useMemo(() => {
    if (range === 'all') return sorted;
    return getLastNDays(sorted, Number(range));
  }, [range, sorted]);

  const chartData = rangedData.map((entry) => ({
    ...entry,
    dateLabel: toShortDate(entry.date),
  }));

  const latest = sorted[sorted.length - 1]?.weight ?? profile.currentWeight;
  const weekDelta = calculateWeeklyDelta(sorted);
  const sevenAvg = sorted.length ? getLastNDays(sorted, 7).reduce((s, x) => s + x.weight, 0) / Math.min(7, sorted.length) : 0;
  const trend = calculateLinearTrendKgWeek(sorted);
  const daysToGoal = estimateDaysToGoal(latest, profile.targetWeight, trend);

  const onSavePreview = () => {
    if (!upload.result?.data) return;
    const merged = [...weights, ...upload.result.data]
      .sort((a, b) => +new Date(a.date) - +new Date(b.date))
      .filter((entry, idx, arr) => idx === arr.findIndex((i) => i.date === entry.date));
    setWeights(merged);
    const currentWeight = merged[merged.length - 1]?.weight ?? profile.currentWeight;
    setProfile({ ...profile, currentWeight });
    upload.setResult(null);
  };

  const saveManual = () => {
    if (!newEntry.date || newEntry.weight <= 0) return;
    setWeights(
      [...weights, { ...newEntry }]
        .sort((a, b) => +new Date(a.date) - +new Date(b.date))
        .filter((entry, idx, arr) => idx === arr.findIndex((x) => x.date === entry.date)),
    );
    setNewEntry({ date: new Date().toISOString().slice(0, 10), weight: 0 });
  };

  return (
    <div className="space-y-4">
      <Card title="Upload Weight CSV">
        <UploadZone
          title="Weight Upload"
          description="Expected format: date,weight,bodyFat"
          isDragging={upload.isDragging}
          isParsing={upload.isParsing}
          fileName={upload.fileName}
          inputProps={upload.inputProps}
          dropProps={upload.dropProps}
        />
        {upload.result?.errors && <p className="mt-2 text-sm text-red-300">{upload.result.errors.join(' | ')}</p>}
        {!!upload.result?.data?.length && (
          <div className="mt-3">
            <p className="text-sm text-slate-300">Preview rows: {upload.result.data.length}</p>
            <div className="mt-2 max-h-44 overflow-auto rounded bg-black/20 p-2 text-xs">
              {upload.result.data.slice(0, 8).map((row, idx) => (
                <p key={`${row.date}-${idx}`}>{row.date} | {row.weight} kg | {row.bodyFat ?? '-'}%</p>
              ))}
            </div>
            <button className="focus-ring mt-3 rounded bg-neon-green/80 px-3 py-2 text-black" onClick={onSavePreview}>
              Save Import
            </button>
          </div>
        )}
      </Card>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card title="Weight Chart" className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {(['7', '30', '90', 'all'] as Range[]).map((r) => (
              <button
                key={r}
                className={`focus-ring rounded px-3 py-1 text-xs ${range === r ? 'bg-neon-cyan text-black' : 'bg-white/10'}`}
                onClick={() => setRange(r)}
              >
                {r === 'all' ? 'All' : `${r}d`}
              </button>
            ))}
            <button className="focus-ring ml-auto rounded bg-white/10 px-3 py-1 text-xs" onClick={() => exportChartPng('weight-chart')}>
              Download chart
            </button>
          </div>
          <div id="weight-chart" className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid stroke="#ffffff1a" strokeDasharray="3 3" />
                <XAxis dataKey="dateLabel" tick={{ fill: '#d6e9ff', fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fill: '#d6e9ff', fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fill: '#d6e9ff', fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line yAxisId="left" dataKey="weight" stroke="#00ff87" strokeWidth={2.5} dot={false} />
                <Line yAxisId="right" dataKey="bodyFat" stroke="#60efff" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Stats Panel">
          <p>Total loss: {(profile.startWeight - latest).toFixed(1)} kg</p>
          <p className="mt-2">This week: {weekDelta > 0 ? '+' : ''}{weekDelta.toFixed(2)} kg</p>
          <p className="mt-2">7-day average: {sevenAvg.toFixed(1)} kg</p>
          <p className="mt-2">Linear trend: {trend > 0 ? '+' : ''}{trend.toFixed(2)} kg/week</p>
          <p className="mt-2">Days to goal: {daysToGoal ?? 'N/A'}</p>
        </Card>
      </section>

      <Card title="Add Manual Entry">
        <div className="grid gap-2 sm:grid-cols-4">
          <input
            aria-label="Weight date"
            type="date"
            className="focus-ring rounded bg-white/10 p-2"
            value={newEntry.date}
            onChange={(e) => setNewEntry({ ...newEntry, date: e.target.value })}
          />
          <input
            aria-label="Weight"
            type="number"
            className="focus-ring rounded bg-white/10 p-2"
            placeholder="Weight"
            value={newEntry.weight || ''}
            onChange={(e) => setNewEntry({ ...newEntry, weight: Number(e.target.value) })}
          />
          <input
            aria-label="Body fat"
            type="number"
            className="focus-ring rounded bg-white/10 p-2"
            placeholder="Body Fat"
            value={newEntry.bodyFat || ''}
            onChange={(e) => setNewEntry({ ...newEntry, bodyFat: Number(e.target.value) })}
          />
          <button className="focus-ring rounded bg-neon-cyan px-3 py-2 font-semibold text-black" onClick={saveManual}>Add</button>
        </div>
      </Card>

      <Card title="Weight Data Table">
        <div className="mb-2 flex gap-2 text-xs">
          {(['date', 'weight', 'bodyFat'] as SortKey[]).map((key) => (
            <button
              key={key}
              className="focus-ring rounded bg-white/10 px-2 py-1"
              onClick={() => {
                if (sortKey === key) setAsc(!asc);
                else {
                  setSortKey(key);
                  setAsc(true);
                }
              }}
            >
              Sort {key}
            </button>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-neon-cyan">
                <th>Date</th>
                <th>Weight</th>
                <th>Δ Yesterday</th>
                <th>Δ Week</th>
                <th>Body Fat%</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, idx) => (
                <tr key={`${row.date}-${idx}`} className="border-t border-white/10">
                  <td>{row.date}</td>
                  <td onClick={() => setEditing({ idx, key: 'weight' })}>
                    {editing?.idx === idx && editing.key === 'weight' ? (
                      <input
                        type="number"
                        autoFocus
                        className="w-20 rounded bg-white/10 p-1"
                        defaultValue={row.weight}
                        onBlur={(e) => {
                          const next = [...tableData];
                          next[idx].weight = Number(e.target.value);
                          setWeights(next);
                          setEditing(null);
                        }}
                      />
                    ) : (
                      row.weight
                    )}
                  </td>
                  <td>{getDelta(sorted, row.date, 1)?.toFixed(2) ?? '-'}</td>
                  <td>{getDelta(sorted, row.date, 7)?.toFixed(2) ?? '-'}</td>
                  <td onClick={() => setEditing({ idx, key: 'bodyFat' })}>
                    {editing?.idx === idx && editing.key === 'bodyFat' ? (
                      <input
                        type="number"
                        autoFocus
                        className="w-20 rounded bg-white/10 p-1"
                        defaultValue={row.bodyFat}
                        onBlur={(e) => {
                          const next = [...tableData];
                          next[idx].bodyFat = Number(e.target.value);
                          setWeights(next);
                          setEditing(null);
                        }}
                      />
                    ) : (
                      row.bodyFat ?? '-'
                    )}
                  </td>
                  <td>
                    <button
                      className="focus-ring rounded bg-red-400/80 px-2 py-1 text-xs text-black"
                      onClick={() => setWeights(tableData.filter((_, i) => i !== idx))}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
