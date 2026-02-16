import Papa from 'papaparse';
import type { NutritionEntry, ParseResult, RecoveryEntry, WeightEntry, WorkoutEntry } from '../types';

function isValidDate(value: string): boolean {
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

function parseFile<T>(
  file: File,
  mapper: (row: Record<string, string>, line: number) => T | string,
): Promise<ParseResult<T>> {
  return new Promise((resolve) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (result) => {
        const errors: string[] = [];
        const data: T[] = [];
        result.data.forEach((row, idx) => {
          const mapped = mapper(row, idx + 2);
          if (typeof mapped === 'string') {
            errors.push(mapped);
          } else {
            data.push(mapped);
          }
        });

        resolve({
          success: errors.length === 0,
          data: errors.length ? undefined : data,
          errors: errors.length ? errors : undefined,
        });
      },
      error: (error) => resolve({ success: false, errors: [error.message] }),
    });
  });
}

export function parseWeightCSV(file: File): Promise<ParseResult<WeightEntry>> {
  return parseFile(file, (row, line) => {
    const date = row.date?.trim();
    const weight = Number(row.weight);
    const hasBodyFat = row.bodyFat !== undefined && row.bodyFat !== '';
    const bodyFat = hasBodyFat ? Number(row.bodyFat) : undefined;
    if (!date || !isValidDate(date)) return `Line ${line}: invalid date`;
    if (!Number.isFinite(weight) || weight <= 0) return `Line ${line}: weight must be > 0`;
    if (hasBodyFat && (bodyFat === undefined || !Number.isFinite(bodyFat) || bodyFat < 0)) {
      return `Line ${line}: invalid bodyFat`;
    }
    return { date: new Date(date).toISOString().slice(0, 10), weight, bodyFat };
  });
}

export function parseRecoveryCSV(file: File): Promise<ParseResult<RecoveryEntry>> {
  return parseFile(file, (row, line) => {
    const date = row.date?.trim();
    const recovery = Number(row.recovery);
    const sleep = Number(row.sleep);
    const strain = Number(row.strain);
    const rhr = Number(row.rhr);
    const hrv = Number(row.hrv);
    if (!date || !isValidDate(date)) return `Line ${line}: invalid date`;
    if (recovery < 0 || recovery > 100) return `Line ${line}: recovery must be 0-100`;
    if ([sleep, strain, rhr, hrv].some((value) => !Number.isFinite(value))) return `Line ${line}: invalid numeric value`;
    return { date: new Date(date).toISOString().slice(0, 10), recovery, sleep, strain, rhr, hrv };
  });
}

export function parseNutritionCSV(file: File): Promise<ParseResult<NutritionEntry>> {
  return parseFile(file, (row, line) => {
    const date = row.date?.trim();
    const calories = Number(row.calories);
    const protein = Number(row.protein);
    const carbs = Number(row.carbs);
    const fat = Number(row.fat);
    if (!date || !isValidDate(date)) return `Line ${line}: invalid date`;
    if ([calories, protein, carbs, fat].some((value) => !Number.isFinite(value) || value < 0)) {
      return `Line ${line}: macros must be non-negative numbers`;
    }
    return { date: new Date(date).toISOString().slice(0, 10), calories, protein, carbs, fat };
  });
}

export function parseWorkoutCSV(file: File): Promise<ParseResult<WorkoutEntry>> {
  return parseFile(file, (row, line) => {
    const date = row.date?.trim();
    if (!date || !isValidDate(date)) return `Line ${line}: invalid date`;
    const entry: WorkoutEntry = {
      date: new Date(date).toISOString().slice(0, 10),
      type: row.type || row.exercise || 'Workout',
      completed: row.completed ? row.completed.toLowerCase() === 'true' : true,
      duration: Number(row.duration || 60),
      exercise: row.exercise,
      sets: row.sets ? Number(row.sets) : undefined,
      reps: row.reps ? Number(row.reps) : undefined,
      weight: row.weight ? Number(row.weight) : undefined,
    };
    return entry;
  });
}
