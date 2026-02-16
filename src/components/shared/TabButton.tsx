import type { TabKey } from '../../types';

export function TabButton({
  id,
  label,
  active,
  onClick,
}: {
  id: TabKey;
  label: string;
  active: boolean;
  onClick: (id: TabKey) => void;
}) {
  return (
    <button
      type="button"
      className={`focus-ring rounded-full px-4 py-2 text-sm transition ${
        active ? 'bg-neon-cyan text-dark-bg font-semibold' : 'bg-white/10 text-slate-200 hover:bg-white/20'
      }`}
      onClick={() => onClick(id)}
      aria-pressed={active}
    >
      {label}
    </button>
  );
}
