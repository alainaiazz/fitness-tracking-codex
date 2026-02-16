import { useState } from 'react';
import { useAppContext } from '../../contexts/AppContext';
import { useFileUpload } from '../../hooks/useFileUpload';
import type { NutritionEntry, RecoveryEntry, WeightEntry, WorkoutEntry } from '../../types';
import { parseNutritionCSV, parseRecoveryCSV, parseWeightCSV, parseWorkoutCSV } from '../../utils/csvParser';
import { Card } from '../shared/Card';
import { UploadZone } from '../shared/UploadZone';

function downloadJson(name: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function UploadTab() {
  const { weights, setWeights, recovery, setRecovery, nutrition, setNutrition, workouts, setWorkouts, habits, clearAll, loadDemoData } = useAppContext();
  const [message, setMessage] = useState('');

  const apple = useFileUpload<WeightEntry>({ parser: parseWeightCSV, accept: '.csv,.xml' });
  const whoop = useFileUpload<RecoveryEntry>({ parser: parseRecoveryCSV, accept: '.csv' });
  const mfp = useFileUpload<NutritionEntry>({ parser: parseNutritionCSV, accept: '.csv' });
  const hevy = useFileUpload<WorkoutEntry>({ parser: parseWorkoutCSV, accept: '.csv' });

  const [manualWeight, setManualWeight] = useState<WeightEntry>({ date: new Date().toISOString().slice(0, 10), weight: 0 });
  const [manualRecovery, setManualRecovery] = useState<RecoveryEntry>({ date: new Date().toISOString().slice(0, 10), recovery: 60, sleep: 7, strain: 12, rhr: 58, hrv: 60 });
  const [manualNutrition, setManualNutrition] = useState<NutritionEntry>({ date: new Date().toISOString().slice(0, 10), calories: 1700, protein: 185, carbs: 105, fat: 60 });
  const [manualWorkout, setManualWorkout] = useState<WorkoutEntry>({ date: new Date().toISOString().slice(0, 10), type: 'Workout', completed: true, duration: 60 });

  const importRows = <T,>(rows: T[] | undefined, setter: (next: T[]) => void, existing: T[]) => {
    if (!rows?.length) return;
    setter([...existing, ...rows]);
    setMessage(`Imported ${rows.length} rows successfully.`);
  };

  return (
    <div className="space-y-4">
      <section className="grid gap-4 lg:grid-cols-2">
        <Card title="Apple Health">
          <UploadZone
            title="Apple Health Upload"
            description="Formats: .csv, .xml. Extract weight/body fat/steps from CSV rows."
            isDragging={apple.isDragging}
            isParsing={apple.isParsing}
            fileName={apple.fileName}
            inputProps={apple.inputProps}
            dropProps={apple.dropProps}
          />
          {!!apple.result?.data?.length && (
            <div className="mt-3 space-y-2 text-xs">
              {apple.result.data.slice(0, 5).map((r, idx) => <p key={`${r.date}-${idx}`}>{r.date} - {r.weight}kg</p>)}
              <button className="focus-ring rounded bg-neon-green/80 px-3 py-2 text-black" onClick={() => importRows(apple.result?.data, setWeights, weights)}>Import</button>
            </div>
          )}
        </Card>

        <Card title="Whoop">
          <UploadZone
            title="physiological_cycles.csv"
            description="Parse recovery, sleep, strain, rhr, hrv"
            isDragging={whoop.isDragging}
            isParsing={whoop.isParsing}
            fileName={whoop.fileName}
            inputProps={whoop.inputProps}
            dropProps={whoop.dropProps}
          />
          {!!whoop.result?.data?.length && <button className="focus-ring mt-3 rounded bg-neon-green/80 px-3 py-2 text-black" onClick={() => importRows(whoop.result?.data, setRecovery, recovery)}>Import</button>}
        </Card>

        <Card title="MyFitnessPal">
          <UploadZone
            title="nutrition-summary.csv"
            description="Map and validate date + macro columns"
            isDragging={mfp.isDragging}
            isParsing={mfp.isParsing}
            fileName={mfp.fileName}
            inputProps={mfp.inputProps}
            dropProps={mfp.dropProps}
          />
          {!!mfp.result?.data?.length && <button className="focus-ring mt-3 rounded bg-neon-green/80 px-3 py-2 text-black" onClick={() => importRows(mfp.result?.data, setNutrition, nutrition)}>Import</button>}
        </Card>

        <Card title="Hevy">
          <UploadZone
            title="workout_export.csv"
            description="Parse exercises and group by date"
            isDragging={hevy.isDragging}
            isParsing={hevy.isParsing}
            fileName={hevy.fileName}
            inputProps={hevy.inputProps}
            dropProps={hevy.dropProps}
          />
          {!!hevy.result?.data?.length && <button className="focus-ring mt-3 rounded bg-neon-green/80 px-3 py-2 text-black" onClick={() => importRows(hevy.result?.data, setWorkouts, workouts)}>Import</button>}
        </Card>
      </section>

      <Card title="Manual Entry">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded bg-black/20 p-3">
            <p className="mb-2 text-sm font-semibold">Weight</p>
            <div className="grid gap-2 sm:grid-cols-3">
              <input className="focus-ring rounded bg-white/10 p-2" type="date" value={manualWeight.date} onChange={(e) => setManualWeight({ ...manualWeight, date: e.target.value })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Weight" onChange={(e) => setManualWeight({ ...manualWeight, weight: Number(e.target.value) })} />
              <button className="focus-ring rounded bg-neon-cyan px-2 py-1 text-black" onClick={() => setWeights([...weights, manualWeight])}>Save</button>
            </div>
          </div>

          <div className="rounded bg-black/20 p-3">
            <p className="mb-2 text-sm font-semibold">Recovery</p>
            <div className="grid gap-2 sm:grid-cols-4">
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Recovery" onChange={(e) => setManualRecovery({ ...manualRecovery, recovery: Number(e.target.value) })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Sleep" onChange={(e) => setManualRecovery({ ...manualRecovery, sleep: Number(e.target.value) })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Strain" onChange={(e) => setManualRecovery({ ...manualRecovery, strain: Number(e.target.value) })} />
              <button className="focus-ring rounded bg-neon-cyan px-2 py-1 text-black" onClick={() => setRecovery([...recovery, manualRecovery])}>Save</button>
            </div>
          </div>

          <div className="rounded bg-black/20 p-3">
            <p className="mb-2 text-sm font-semibold">Nutrition</p>
            <div className="grid gap-2 sm:grid-cols-5">
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Calories" onChange={(e) => setManualNutrition({ ...manualNutrition, calories: Number(e.target.value) })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Protein" onChange={(e) => setManualNutrition({ ...manualNutrition, protein: Number(e.target.value) })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Carbs" onChange={(e) => setManualNutrition({ ...manualNutrition, carbs: Number(e.target.value) })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Fat" onChange={(e) => setManualNutrition({ ...manualNutrition, fat: Number(e.target.value) })} />
              <button className="focus-ring rounded bg-neon-cyan px-2 py-1 text-black" onClick={() => setNutrition([...nutrition, manualNutrition])}>Save</button>
            </div>
          </div>

          <div className="rounded bg-black/20 p-3">
            <p className="mb-2 text-sm font-semibold">Workout</p>
            <div className="grid gap-2 sm:grid-cols-3">
              <input className="focus-ring rounded bg-white/10 p-2" type="text" placeholder="Type" onChange={(e) => setManualWorkout({ ...manualWorkout, type: e.target.value })} />
              <input className="focus-ring rounded bg-white/10 p-2" type="number" placeholder="Duration" onChange={(e) => setManualWorkout({ ...manualWorkout, duration: Number(e.target.value) })} />
              <button className="focus-ring rounded bg-neon-cyan px-2 py-1 text-black" onClick={() => setWorkouts([...workouts, manualWorkout])}>Save</button>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Data Management">
        <div className="flex flex-wrap gap-2">
          <button
            className="focus-ring rounded bg-white/10 px-3 py-2"
            onClick={() =>
              downloadJson('fitness-data.json', {
                weights,
                recovery,
                nutrition,
                workouts,
                habits,
              })
            }
          >
            Export All Data
          </button>
          <button
            className="focus-ring rounded bg-red-400/80 px-3 py-2 text-black"
            onClick={() => {
              if (window.confirm('Clear all saved data?')) {
                clearAll();
                setMessage('All data cleared.');
              }
            }}
          >
            Clear All
          </button>
          <button
            className="focus-ring rounded bg-neon-green/80 px-3 py-2 text-black"
            onClick={() => {
              loadDemoData();
              setMessage('Loaded 30-day demo dataset.');
            }}
          >
            Load Demo Data
          </button>
        </div>
        {message && <p className="mt-2 text-sm text-neon-cyan" role="status">{message}</p>}
      </Card>
    </div>
  );
}
