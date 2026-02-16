import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppContext } from '../../contexts/AppContext';
import { calculateMovingAverage, calculateStreak, getLastNDays, sortByDateAsc } from '../../utils/calculations';
import { Card } from '../shared/Card';
import { ProgressBar } from '../shared/ProgressBar';
import { StatCard } from '../shared/StatCard';

function dateShort(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export default function DashboardTab() {
  const { profile, weights, recovery, nutrition, workouts, habits } = useAppContext();

  const sortedWeights = useMemo(() => sortByDateAsc(weights), [weights]);
  const latestWeight = sortedWeights[sortedWeights.length - 1]?.weight ?? profile.currentWeight;
  const prevWeight = sortedWeights[sortedWeights.length - 2]?.weight ?? latestWeight;
  const weightTrend = latestWeight > prevWeight ? 'up' : latestWeight < prevWeight ? 'down' : 'neutral';

  const recovery7 = useMemo(() => getLastNDays(recovery, 7), [recovery]);
  const avgRecovery = recovery7.length
    ? recovery7.reduce((sum, item) => sum + item.recovery, 0) / recovery7.length
    : 0;

  const nutrition7 = useMemo(() => getLastNDays(nutrition, 7), [nutrition]);
  const avgCalories = nutrition7.length
    ? nutrition7.reduce((sum, item) => sum + item.calories, 0) / nutrition7.length
    : 0;

  const remaining = Math.max(0, latestWeight - profile.targetWeight);
  const total = Math.max(1, profile.startWeight - profile.targetWeight);

  const weight30 = useMemo(() => {
    const last30 = getLastNDays(sortedWeights, 30);
    return last30.map((entry, idx) => {
      const target = profile.startWeight - ((profile.startWeight - profile.targetWeight) / Math.max(last30.length - 1, 1)) * idx;
      return { date: dateShort(entry.date), weight: entry.weight, target: Number(target.toFixed(1)) };
    });
  }, [sortedWeights, profile.startWeight, profile.targetWeight]);

  const recoveryChart = useMemo(
    () => recovery7.map((entry) => ({ date: dateShort(entry.date), recovery: entry.recovery })),
    [recovery7],
  );

  const workoutsThisWeek = workouts.filter((w) => {
    const d = new Date(w.date).getTime();
    return d >= Date.now() - 7 * 24 * 60 * 60 * 1000 && w.completed;
  }).length;
  const onTrackDays = nutrition7.filter((n) => Math.abs(n.calories - 1700) <= 100).length;
  const avgSleep = recovery7.length
    ? recovery7.reduce((sum, item) => sum + item.sleep, 0) / recovery7.length
    : 0;
  const habitStreak = calculateStreak(habits);

  const recoveryColor = avgRecovery > 70 ? 'bg-green-500' : avgRecovery >= 50 ? 'bg-yellow-500' : 'bg-red-500';
  const movingCalories = calculateMovingAverage(nutrition7.map((n) => n.calories), 3);
  const calorieSub = movingCalories.length
    ? `3-day avg ${Math.round(movingCalories[movingCalories.length - 1])} kcal`
    : 'No recent data';

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Current Weight" value={`${latestWeight.toFixed(1)} kg`} subValue={`vs prev ${prevWeight.toFixed(1)} kg`} trend={weightTrend} />
        <div className="glass-card p-4">
          <p className="text-sm text-slate-300">Avg Recovery (7d)</p>
          <p className="mt-1 text-2xl font-bold">{avgRecovery.toFixed(0)}%</p>
          <span className={`mt-2 inline-block rounded px-2 py-1 text-xs text-black ${recoveryColor}`}>Whoop readiness</span>
        </div>
        <div className="glass-card p-4">
          <p className="text-sm text-slate-300">Remaining Loss</p>
          <p className="mt-1 text-2xl font-bold">{remaining.toFixed(1)} kg</p>
          <div className="mt-2">
            <ProgressBar value={total - remaining} max={total} color="bg-neon-cyan" />
          </div>
        </div>
        <StatCard label="Avg Calories (7d)" value={`${Math.round(avgCalories)} kcal`} subValue={calorieSub} trend={avgCalories > 1800 ? 'up' : 'down'} />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Weight Progress (30d)">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weight30}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff22" />
                <XAxis dataKey="date" tick={{ fill: '#b4c7e7', fontSize: 12 }} />
                <YAxis tick={{ fill: '#b4c7e7', fontSize: 12 }} domain={['auto', 'auto']} />
                <Tooltip />
                <Line type="monotone" dataKey="weight" stroke="#00ff87" strokeWidth={2.5} dot={false} />
                <Line type="monotone" dataKey="target" stroke="#60efff" strokeDasharray="6 6" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Weekly Recovery">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recoveryChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff22" />
                <XAxis dataKey="date" tick={{ fill: '#b4c7e7', fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#b4c7e7', fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="recovery" fill="#22c55e" radius={[4, 4, 0, 0]}>
                  {recoveryChart.map((entry, idx) => (
                    <Cell key={`${entry.date}-${idx}`} fill={getRecoveryColor(entry.recovery)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </section>

      <Card title="Quick Stats">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <p>Workouts completed: <strong>{workoutsThisWeek}/6</strong></p>
          <p>Nutrition on-track: <strong>{onTrackDays}/7</strong></p>
          <p>Average sleep: <strong>{avgSleep.toFixed(1)}h</strong></p>
          <p>Habit streak: <strong>{habitStreak} days</strong></p>
        </div>
      </Card>
    </div>
  );
}

function getRecoveryColor(value: number) {
  if (value < 50) return '#ef4444';
  if (value < 70) return '#f59e0b';
  return '#22c55e';
}
