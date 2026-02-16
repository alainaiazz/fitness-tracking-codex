import { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAppContext } from '../../contexts/AppContext';
import type { HabitsEntry } from '../../types';
import { calculateMovingAverage, calculateStreak, sortByDateAsc } from '../../utils/calculations';
import { Card } from '../shared/Card';
import { ProgressBar } from '../shared/ProgressBar';

const fields: Array<{ key: keyof Omit<HabitsEntry, 'date'>; label: string }> = [
  { key: 'whoopCheck', label: 'Morning Whoop Check' },
  { key: 'mealPrep', label: 'Meals Logged in Yazio' },
  { key: 'training', label: 'Workout Completed' },
  { key: 'protein', label: 'Protein Target (185g)' },
  { key: 'water', label: 'Hydration (3L)' },
  { key: 'sleep', label: 'Sleep Setup (23:00)' },
];

function completion(entry?: HabitsEntry) {
  if (!entry) return 0;
  const done = fields.filter((f) => entry[f.key]).length;
  return Math.round((done / fields.length) * 100);
}

export default function HabitsTab() {
  const { habits, setHabits } = useAppContext();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const sorted = useMemo(() => sortByDateAsc(habits), [habits]);
  const current = sorted.find((h) => h.date === date) ?? {
    date,
    whoopCheck: false,
    mealPrep: false,
    training: false,
    protein: false,
    water: false,
    sleep: false,
  };

  const updateHabit = (key: keyof Omit<HabitsEntry, 'date'>) => {
    const updated = { ...current, [key]: !current[key] };
    setHabits([...habits.filter((h) => h.date !== date), updated].sort((a, b) => +new Date(a.date) - +new Date(b.date)));
  };

  const streak = calculateStreak(sorted);
  const best = useMemo(() => {
    let bestStreak = 0;
    let run = 0;
    for (const entry of sorted) {
      const done = fields.every((f) => entry[f.key]);
      if (done) {
        run += 1;
        bestStreak = Math.max(bestStreak, run);
      } else {
        run = 0;
      }
    }
    return bestStreak;
  }, [sorted]);

  const heat = sorted.slice(-90);
  const chart = heat.map((h) => ({ date: h.date, pct: completion(h) }));
  const moving = calculateMovingAverage(chart.map((x) => x.pct), 7);

  return (
    <div className="space-y-4">
      <Card title="Daily Checklist">
        <input type="date" className="focus-ring mb-3 rounded bg-white/10 p-2" value={date} onChange={(e) => setDate(e.target.value)} />
        <div className="space-y-2">
          {fields.map((field) => (
            <label key={field.key} className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={current[field.key]}
                onChange={() => updateHabit(field.key)}
                aria-label={field.label}
                className="h-4 w-4"
              />
              <span>{field.label}</span>
            </label>
          ))}
        </div>
        <p className="mt-3">Progress: {fields.filter((f) => current[f.key]).length}/{fields.length} ({completion(current)}%)</p>
        <ProgressBar value={completion(current)} max={100} color="bg-neon-green" />
      </Card>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Streak Display">
          <p className="text-5xl font-black text-neon-green">{streak} DAYS</p>
          <p className="mt-2">Current streak</p>
          <p>Best: {best} days</p>
        </Card>

        <Card title="90-Day Heatmap">
          <div className="grid grid-cols-9 gap-1 sm:grid-cols-15">
            {heat.map((h) => {
              const pct = completion(h);
              const color = pct >= 100 ? 'bg-green-700' : pct >= 67 ? 'bg-green-500' : pct >= 34 ? 'bg-green-300' : 'bg-slate-500';
              return <div key={h.date} className={`h-4 w-4 rounded ${color}`} title={`${h.date}: ${pct}%`} />;
            })}
          </div>
        </Card>
      </section>

      <Card title="Completion Trend">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chart.map((x, i) => ({ ...x, ma7: moving[i], target: 80 }))}>
              <CartesianGrid stroke="#ffffff1a" strokeDasharray="3 3" />
              <XAxis dataKey="date" hide />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Line dataKey="pct" stroke="#60efff" dot={false} />
              <Line dataKey="ma7" stroke="#00ff87" dot={false} strokeWidth={2.5} />
              <Line dataKey="target" stroke="#f59e0b" dot={false} strokeDasharray="4 4" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
