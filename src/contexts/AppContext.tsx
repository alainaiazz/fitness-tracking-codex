import { createContext, useContext, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage';
import type { HabitsEntry, NutritionEntry, Profile, RecoveryEntry, WeightEntry, WorkoutEntry } from '../types';

interface AppState {
  profile: Profile;
  weights: WeightEntry[];
  recovery: RecoveryEntry[];
  nutrition: NutritionEntry[];
  workouts: WorkoutEntry[];
  habits: HabitsEntry[];
  setProfile: (profile: Profile) => void;
  setWeights: (entries: WeightEntry[]) => void;
  setRecovery: (entries: RecoveryEntry[]) => void;
  setNutrition: (entries: NutritionEntry[]) => void;
  setWorkouts: (entries: WorkoutEntry[]) => void;
  setHabits: (entries: HabitsEntry[]) => void;
  clearAll: () => void;
  loadDemoData: () => void;
}

function dateOffset(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function buildDemoData() {
  const weights: WeightEntry[] = Array.from({ length: 30 }, (_, i) => {
    const progress = i / 29;
    const base = 139.7 - progress * 4.7;
    return {
      date: dateOffset(29 - i),
      weight: Number((base + (Math.random() - 0.5) * 0.5).toFixed(1)),
      bodyFat: Number((22 - progress * 1.8 + (Math.random() - 0.5) * 0.4).toFixed(1)),
    };
  });

  const recovery: RecoveryEntry[] = Array.from({ length: 30 }, (_, i) => ({
    date: dateOffset(29 - i),
    recovery: Math.round(50 + Math.random() * 25),
    sleep: Number((6.2 + Math.random() * 2.1).toFixed(1)),
    strain: Number((10 + Math.random() * 8).toFixed(1)),
    rhr: Math.round(52 + Math.random() * 8),
    hrv: Math.round(45 + Math.random() * 30),
  }));

  const nutrition: NutritionEntry[] = Array.from({ length: 30 }, (_, i) => ({
    date: dateOffset(29 - i),
    calories: Math.round(1600 + Math.random() * 300),
    protein: Math.round(165 + Math.random() * 35),
    carbs: Math.round(90 + Math.random() * 50),
    fat: Math.round(45 + Math.random() * 25),
  }));

  const workouts: WorkoutEntry[] = Array.from({ length: 20 }, (_, i) => ({
    date: dateOffset(29 - Math.floor(i * 1.4)),
    type: ['Upper Body Forza', 'Boxing Tecnico', 'Lower Body', 'Mobility', 'Conditioning', 'Rest'][i % 6],
    completed: i % 5 !== 0,
    duration: 45 + (i % 4) * 10,
    exercise: ['Panca piana', 'Rematore', 'Military press', 'Squat', 'Deadlift', 'Pull up'][i % 6],
    sets: 3 + (i % 2),
    reps: 5 + (i % 8),
    weight: 40 + i,
  }));

  const habits: HabitsEntry[] = Array.from({ length: 90 }, (_, i) => {
    const completion = Math.random();
    return {
      date: dateOffset(89 - i),
      whoopCheck: completion > 0.15,
      mealPrep: completion > 0.2,
      training: completion > 0.28,
      protein: completion > 0.22,
      water: completion > 0.26,
      sleep: completion > 0.19,
    };
  });

  return { weights, recovery, nutrition, workouts, habits };
}

const demo = buildDemoData();
const defaultProfile: Profile = {
  startWeight: 139.7,
  currentWeight: demo.weights[demo.weights.length - 1]?.weight ?? 139.7,
  targetWeight: 118,
  startDate: dateOffset(120),
  targetDate: dateOffset(-120),
  age: 31,
  height: 185,
};

const AppContext = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useLocalStorage<Profile>('fit.profile', defaultProfile);
  const [weights, setWeights] = useLocalStorage<WeightEntry[]>('fit.weights', demo.weights);
  const [recovery, setRecovery] = useLocalStorage<RecoveryEntry[]>('fit.recovery', demo.recovery);
  const [nutrition, setNutrition] = useLocalStorage<NutritionEntry[]>('fit.nutrition', demo.nutrition);
  const [workouts, setWorkouts] = useLocalStorage<WorkoutEntry[]>('fit.workouts', demo.workouts);
  const [habits, setHabits] = useLocalStorage<HabitsEntry[]>('fit.habits', demo.habits);

  const value = useMemo<AppState>(
    () => ({
      profile,
      weights,
      recovery,
      nutrition,
      workouts,
      habits,
      setProfile,
      setWeights,
      setRecovery,
      setNutrition,
      setWorkouts,
      setHabits,
      clearAll: () => {
        setWeights([]);
        setRecovery([]);
        setNutrition([]);
        setWorkouts([]);
        setHabits([]);
      },
      loadDemoData: () => {
        const refreshed = buildDemoData();
        setWeights(refreshed.weights);
        setRecovery(refreshed.recovery);
        setNutrition(refreshed.nutrition);
        setWorkouts(refreshed.workouts);
        setHabits(refreshed.habits);
      },
    }),
    [
      profile,
      weights,
      recovery,
      nutrition,
      workouts,
      habits,
      setProfile,
      setWeights,
      setRecovery,
      setNutrition,
      setWorkouts,
      setHabits,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used in AppProvider');
  return ctx;
}
