import type { HabitsEntry, RecoveryEntry, WeightEntry } from '../types';

const dayMs = 24 * 60 * 60 * 1000;

export function sortByDateAsc<T extends { date: string }>(data: T[]): T[] {
  return [...data].sort((a, b) => +new Date(a.date) - +new Date(b.date));
}

export function getLastNDays<T extends { date: string }>(data: T[], n: number): T[] {
  const sorted = sortByDateAsc(data);
  return sorted.slice(Math.max(sorted.length - n, 0));
}

export function calculateWeeklyDelta(data: WeightEntry[]): number {
  const sorted = sortByDateAsc(data);
  if (sorted.length < 2) return 0;
  const latest = sorted[sorted.length - 1];
  const targetDate = +new Date(latest.date) - 7 * dayMs;
  let closest = sorted[0];
  for (const entry of sorted) {
    if (Math.abs(+new Date(entry.date) - targetDate) < Math.abs(+new Date(closest.date) - targetDate)) {
      closest = entry;
    }
  }
  return Number((latest.weight - closest.weight).toFixed(2));
}

export function calculateMovingAverage(data: number[], window: number): number[] {
  if (window <= 1) return [...data];
  return data.map((_, idx) => {
    const start = Math.max(0, idx - window + 1);
    const slice = data.slice(start, idx + 1);
    const avg = slice.reduce((sum, value) => sum + value, 0) / slice.length;
    return Number(avg.toFixed(2));
  });
}

export function calculateStreak(habits: HabitsEntry[]): number {
  if (!habits.length) return 0;
  const sorted = sortByDateAsc(habits).reverse();
  let streak = 0;
  let expected = new Date(sorted[0].date);

  for (const day of sorted) {
    const current = new Date(day.date);
    if (current.toDateString() !== expected.toDateString()) break;
    const completed = Object.entries(day)
      .filter(([k]) => k !== 'date')
      .every(([, v]) => Boolean(v));
    if (!completed) break;
    streak += 1;
    expected = new Date(expected.getTime() - dayMs);
  }

  return streak;
}

export function generateInsights(recovery: RecoveryEntry[]): string[] {
  if (!recovery.length) return ['No recovery data yet. Upload Whoop CSV to unlock insights.'];
  const sorted = sortByDateAsc(recovery);
  const last7 = sorted.slice(-7);
  const lowStreak = sorted
    .slice(-5)
    .every((entry) => entry.recovery < 50);
  const avgSleep = last7.reduce((sum, entry) => sum + entry.sleep, 0) / Math.max(last7.length, 1);
  const avgRecovery = last7.reduce((sum, entry) => sum + entry.recovery, 0) / Math.max(last7.length, 1);
  const avgStrain = last7.reduce((sum, entry) => sum + entry.strain, 0) / Math.max(last7.length, 1);

  const insights: string[] = [];
  if (lowStreak) insights.push('Recovery has been below 50% for 5 consecutive days. Consider a deload day.');
  if (avgSleep < 7.5) insights.push(`Sleep averaging ${avgSleep.toFixed(1)}h, need ${(7.5 - avgSleep).toFixed(1)}h more.`);
  if (avgRecovery >= 70) insights.push('Recovery trend is strong this week. Good window for higher intensity.');
  if (avgStrain > 15 && avgRecovery < 60) insights.push('High strain + low recovery detected. Reduce strain by 10-15% tomorrow.');
  if (!insights.length) insights.push(`Balanced week: avg recovery ${avgRecovery.toFixed(0)}%, sleep ${avgSleep.toFixed(1)}h.`);

  return insights;
}

export function calculateLinearTrendKgWeek(weights: WeightEntry[]): number {
  const sorted = sortByDateAsc(weights);
  if (sorted.length < 2) return 0;
  const firstTime = +new Date(sorted[0].date);
  const points = sorted.map((w) => ({
    x: (+new Date(w.date) - firstTime) / dayMs,
    y: w.weight,
  }));
  const n = points.length;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
  const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);
  const denom = n * sumXX - sumX * sumX;
  if (!denom) return 0;
  const slopePerDay = (n * sumXY - sumX * sumY) / denom;
  return Number((slopePerDay * 7).toFixed(2));
}

export function estimateDaysToGoal(currentWeight: number, goalWeight: number, trendKgWeek: number): number | null {
  if (trendKgWeek >= 0) return null;
  const remaining = currentWeight - goalWeight;
  if (remaining <= 0) return 0;
  const weeks = remaining / Math.abs(trendKgWeek);
  return Math.ceil(weeks * 7);
}
