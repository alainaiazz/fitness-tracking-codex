import { useMemo, useState } from 'react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useAppContext } from '../../contexts/AppContext';
import { useFileUpload } from '../../hooks/useFileUpload';
import { parseWorkoutCSV } from '../../utils/csvParser';
import { Card } from '../shared/Card';
import { UploadZone } from '../shared/UploadZone';

const schedule = [
  {
    day: 'Monday',
    title: 'Upper Body Forza',
    duration: 55,
    focus: 'Petto/Schiena/Spalle',
    exercises: ['Panca piana 4x5', 'Rematore 4x5', 'Military press 3x6', 'Trazioni 3x6-8', 'Cable flies 3x12', 'Bicep curl 2x12'],
  },
  {
    day: 'Tuesday',
    title: 'Boxing Tecnico',
    duration: 60,
    focus: 'Combinations/Shadow/Footwork',
    exercises: ['Warm-up 10min', 'Shadow 4x3min', 'Combo drills 6x2min', 'Footwork 3x3min'],
  },
  { day: 'Wednesday', title: 'Lower Body', duration: 60, focus: 'Strength + hinge', exercises: ['Squat 5x5', 'Romanian deadlift 4x6', 'Lunges 3x10', 'Calves 3x15'] },
  { day: 'Thursday', title: 'Active Recovery', duration: 40, focus: 'Mobility + zone2', exercises: ['Bike 20min', 'Mobility flow 20min'] },
  { day: 'Friday', title: 'Upper Hypertrophy', duration: 55, focus: 'Volume', exercises: ['Incline press 4x8', 'Lat pulldown 4x8', 'Lateral raise 4x12', 'Arms superset 3x12'] },
  { day: 'Saturday', title: 'Conditioning', duration: 45, focus: 'Intervals', exercises: ['Row 10x1min', 'Core circuit 4 rounds'] },
  { day: 'Sunday', title: 'Rest', duration: 0, focus: 'Recovery', exercises: ['Walk + stretch'] },
];

export default function TrainingTab() {
  const { workouts, setWorkouts } = useAppContext();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [exercise, setExercise] = useState('Panca piana');
  const upload = useFileUpload({ parser: parseWorkoutCSV, accept: '.csv' });

  const sessionsThisWeek = workouts.filter((w) => w.completed && +new Date(w.date) > Date.now() - 7 * 86400000).length;
  const streak = useMemo(() => {
    const dates = new Set(workouts.filter((w) => w.completed).map((w) => w.date));
    let count = 0;
    for (let i = 0; i < 30; i += 1) {
      const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      if (dates.has(date)) count += 1;
      else break;
    }
    return count;
  }, [workouts]);

  const progression = workouts
    .filter((w) => w.exercise === exercise && typeof w.weight === 'number')
    .map((w) => ({ date: w.date, load: w.weight ?? 0 }));

  return (
    <div className="space-y-4">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {schedule.map((day) => {
          const date = new Date();
          const dayIndex = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].indexOf(day.day);
          const diff = (dayIndex - date.getDay() + 7) % 7;
          const dateStr = new Date(Date.now() + diff * 86400000).toISOString().slice(0, 10);
          const done = workouts.some((w) => w.date === dateStr && w.type === day.title && w.completed);
          return (
            <Card key={day.day} title={`${day.day} - ${day.title} (${day.duration}min)`}>
              <p className="text-sm">Focus: {day.focus}</p>
              <button
                className="focus-ring mt-2 rounded bg-neon-green/80 px-3 py-2 text-black"
                onClick={() => {
                  const entry = workouts.find((w) => w.date === dateStr && w.type === day.title);
                  if (entry) setWorkouts(workouts.map((w) => (w === entry ? { ...w, completed: !w.completed } : w)));
                  else setWorkouts([...workouts, { date: dateStr, type: day.title, completed: true, duration: day.duration }]);
                }}
              >
                {done ? 'Mark Incomplete' : 'Mark Complete'}
              </button>
              <textarea
                className="focus-ring mt-2 w-full rounded bg-white/10 p-2 text-xs"
                rows={2}
                placeholder="Add notes"
                value={notes[day.day] ?? ''}
                onChange={(e) => setNotes({ ...notes, [day.day]: e.target.value })}
              />
              <details className="mt-2 text-xs text-slate-200">
                <summary className="cursor-pointer">Exercise list</summary>
                <ul className="mt-2 list-disc pl-4">
                  {day.exercises.map((ex) => (
                    <li key={ex}>{ex}</li>
                  ))}
                </ul>
              </details>
            </Card>
          );
        })}
      </section>

      <Card title="Hevy Upload">
        <UploadZone
          title="Hevy CSV"
          description="Format: date,exercise,sets,reps,weight"
          isDragging={upload.isDragging}
          isParsing={upload.isParsing}
          fileName={upload.fileName}
          inputProps={upload.inputProps}
          dropProps={upload.dropProps}
        />
        {!!upload.result?.data?.length && (
          <button className="focus-ring mt-3 rounded bg-neon-cyan px-3 py-2 text-black" onClick={() => setWorkouts([...workouts, ...upload.result!.data!])}>
            Import {upload.result.data.length} workouts
          </button>
        )}
      </Card>

      <Card title="Tracker">
        <div className="grid gap-3 sm:grid-cols-3">
          <p>Sessions completed: <strong>{sessionsThisWeek}/6</strong></p>
          <p>Streak: <strong>{streak} days</strong></p>
          <p>Total sessions: <strong>{workouts.filter((w) => w.completed).length}</strong></p>
        </div>
      </Card>

      <Card title="Progression Chart">
        <div className="mb-3">
          <select className="focus-ring rounded bg-white/10 p-2" value={exercise} onChange={(e) => setExercise(e.target.value)}>
            {Array.from(new Set(workouts.map((w) => w.exercise).filter(Boolean) as string[])).map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={progression}>
              <CartesianGrid stroke="#ffffff1a" strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line dataKey="load" stroke="#00ff87" strokeWidth={2.5} dot />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
