export interface Profile {
  startWeight: number;
  currentWeight: number;
  targetWeight: number;
  startDate: string;
  targetDate: string;
  age: number;
  height: number;
}

export interface WeightEntry {
  date: string;
  weight: number;
  bodyFat?: number;
}

export interface RecoveryEntry {
  date: string;
  recovery: number;
  sleep: number;
  strain: number;
  rhr: number;
  hrv: number;
}

export interface NutritionEntry {
  date: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface WorkoutEntry {
  date: string;
  type: string;
  completed: boolean;
  duration: number;
  notes?: string;
  exercise?: string;
  sets?: number;
  reps?: number;
  weight?: number;
}

export interface HabitsEntry {
  date: string;
  whoopCheck: boolean;
  mealPrep: boolean;
  training: boolean;
  protein: boolean;
  water: boolean;
  sleep: boolean;
}

export type TabKey =
  | 'dashboard'
  | 'weight'
  | 'recovery'
  | 'nutrition'
  | 'training'
  | 'habits'
  | 'upload';

export interface ParseResult<T> {
  success: boolean;
  data?: T[];
  errors?: string[];
}
