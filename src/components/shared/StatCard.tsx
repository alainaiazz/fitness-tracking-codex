interface StatCardProps {
  label: string;
  value: string;
  subValue?: string;
  trend?: 'up' | 'down' | 'neutral';
}

export function StatCard({ label, value, subValue, trend = 'neutral' }: StatCardProps) {
  const trendColor = trend === 'up' ? 'text-red-300' : trend === 'down' ? 'text-neon-green' : 'text-slate-300';
  const trendArrow = trend === 'up' ? '↑' : trend === 'down' ? '↓' : '→';
  return (
    <article className="glass-card p-4">
      <p className="text-sm text-slate-300">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      <p className={`mt-1 text-sm ${trendColor}`}>{trendArrow} {subValue || 'Stable'}</p>
    </article>
  );
}
