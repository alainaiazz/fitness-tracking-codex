import { Suspense, lazy, useMemo, useState } from 'react';
import { AppProvider } from './contexts/AppContext';
import { TabButton } from './components/shared/TabButton';
import type { TabKey } from './types';

const DashboardTab = lazy(() => import('./components/Dashboard/DashboardTab'));
const WeightTab = lazy(() => import('./components/Weight/WeightTab'));
const RecoveryTab = lazy(() => import('./components/Recovery/RecoveryTab'));
const NutritionTab = lazy(() => import('./components/Nutrition/NutritionTab'));
const TrainingTab = lazy(() => import('./components/Training/TrainingTab'));
const HabitsTab = lazy(() => import('./components/Habits/HabitsTab'));
const UploadTab = lazy(() => import('./components/Upload/UploadTab'));

const tabs: Array<{ id: TabKey; label: string }> = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'weight', label: 'Weight' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'nutrition', label: 'Nutrition' },
  { id: 'training', label: 'Training' },
  { id: 'habits', label: 'Habits' },
  { id: 'upload', label: 'Upload Data' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');

  const content = useMemo(() => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardTab />;
      case 'weight':
        return <WeightTab />;
      case 'recovery':
        return <RecoveryTab />;
      case 'nutrition':
        return <NutritionTab />;
      case 'training':
        return <TrainingTab />;
      case 'habits':
        return <HabitsTab />;
      case 'upload':
        return <UploadTab />;
      default:
        return <DashboardTab />;
    }
  }, [activeTab]);

  return (
    <AppProvider>
      <main className="mx-auto min-h-screen max-w-7xl p-4 md:p-6">
        <header className="glass-card mb-4 p-4">
          <h1 className="text-2xl font-black tracking-tight text-neon-green">Fitness Transformation Tracker</h1>
          <p className="mt-1 text-sm text-slate-300">Full-stack style local tracker with upload workflows and analytics.</p>
          <nav className="mt-4 flex flex-wrap gap-2" aria-label="Main tabs">
            {tabs.map((tab) => (
              <TabButton key={tab.id} id={tab.id} label={tab.label} active={activeTab === tab.id} onClick={setActiveTab} />
            ))}
          </nav>
        </header>

        <Suspense fallback={<section className="glass-card p-6">Loading tab...</section>}>
          {content}
        </Suspense>
      </main>
    </AppProvider>
  );
}
