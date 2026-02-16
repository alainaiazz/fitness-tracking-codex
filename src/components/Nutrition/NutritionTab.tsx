import { useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ComposedChart,
} from 'recharts';
import { useAppContext } from '../../contexts/AppContext';
import { useFileUpload } from '../../hooks/useFileUpload';
import type { NutritionEntry } from '../../types';
import { getLastNDays, sortByDateAsc } from '../../utils/calculations';
import { parseNutritionCSV } from '../../utils/csvParser';
import { Card } from '../shared/Card';
import { ProgressBar } from '../shared/ProgressBar';
import { UploadZone } from '../shared/UploadZone';

const mealTemplates = [
  {
    title: 'LUNCH (13:00) - 900 kcal, 80g protein',
    items: ['Pasta al tonno', 'Risotto con pollo', 'Carbonara light', 'Pollo con riso'],
  },
  {
    title: 'DINNER (20:00) - 700 kcal, 75g protein',
    items: ['Tagliata + patate', 'Salmone + riso', 'Pollo + verdure'],
  },
  {
    title: 'SNACK - 100 kcal, 30g protein',
    items: ['Whey shake', 'Yogurt greco', 'Prosciutto'],
  },
];

function getTarget(date: string) {
  const day = new Date(date).getDay();
  const weekend = day === 0 || day === 6;
  return weekend
    ? { calories: 2300, protein: 185, carbs: 170, fat: 70 }
    : { calories: 1700, protein: 185, carbs: 105, fat: 60 };
}

export default function NutritionTab() {
  const { nutrition, setNutrition } = useAppContext();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [manual, setManual] = useState<NutritionEntry>({ date: selectedDate, calories: 0, protein: 0, carbs: 0, fat: 0 });
  const upload = useFileUpload<NutritionEntry>({ parser: parseNutritionCSV, accept: '.csv' });

  const sorted = useMemo(() => sortByDateAsc(nutrition), [nutrition]);
  const last30 = getLastNDays(sorted, 30);
  const target = getTarget(selectedDate);
  const dayEntry = sorted.find((n) => n.date === selectedDate);

  const calendar7 = getLastNDays(sorted, 7);

  const addTemplate = (template: (typeof mealTemplates)[number]) => {
    const base = dayEntry ?? { date: selectedDate, calories: 0, protein: 0, carbs: 0, fat: 0 };
    const addByTitle = template.title.startsWith('LUNCH')
      ? { calories: 900, protein: 80, carbs: 80, fat: 20 }
      : template.title.startsWith('DINNER')
        ? { calories: 700, protein: 75, carbs: 60, fat: 25 }
        : { calories: 100, protein: 30, carbs: 2, fat: 1 };
    const next: NutritionEntry = {
      date: selectedDate,
      calories: base.calories + addByTitle.calories,
      protein: base.protein + addByTitle.protein,
      carbs: base.carbs + addByTitle.carbs,
      fat: base.fat + addByTitle.fat,
    };
    setNutrition([...nutrition.filter((n) => n.date !== selectedDate), next].sort((a, b) => +new Date(a.date) - +new Date(b.date)));
  };

  const addManual = () => {
    if (!manual.date) return;
    setNutrition([...nutrition.filter((n) => n.date !== manual.date), manual].sort((a, b) => +new Date(a.date) - +new Date(b.date)));
  };

  return (
    <div className="space-y-4">
      <Card title="Upload Nutrition CSV">
        <UploadZone
          title="Nutrition Upload"
          description="Format: date,calories,protein,carbs,fat"
          isDragging={upload.isDragging}
          isParsing={upload.isParsing}
          fileName={upload.fileName}
          inputProps={upload.inputProps}
          dropProps={upload.dropProps}
        />
        {!!upload.result?.data?.length && (
          <button className="focus-ring mt-3 rounded bg-neon-green/80 px-3 py-2 text-black" onClick={() => setNutrition([...nutrition, ...upload.result!.data!])}>
            Import {upload.result.data.length} rows
          </button>
        )}
      </Card>

      <Card title="Targets">
        <div className="grid gap-2 sm:grid-cols-2">
          <p>Mon-Fri: 1700 kcal, 185g protein, 105g carbs, 60g fat</p>
          <p>Sat-Sun: 2200-2400 kcal, 185g protein</p>
        </div>
      </Card>

      <section className="grid gap-4 lg:grid-cols-3">
        {mealTemplates.map((tpl) => (
          <Card key={tpl.title} title={tpl.title}>
            <ul className="list-disc pl-5 text-sm">
              {tpl.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <button className="focus-ring mt-3 rounded bg-neon-cyan px-3 py-2 text-black" onClick={() => addTemplate(tpl)}>Add to today</button>
          </Card>
        ))}
      </section>

      <Card title="Daily Tracker">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input type="date" className="focus-ring rounded bg-white/10 p-2" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} />
        </div>
        <div className="space-y-3">
          <Metric label="Calories" value={dayEntry?.calories ?? 0} target={target.calories} />
          <Metric label="Protein" value={dayEntry?.protein ?? 0} target={target.protein} />
          <Metric label="Carbs" value={dayEntry?.carbs ?? 0} target={target.carbs} />
          <Metric label="Fat" value={dayEntry?.fat ?? 0} target={target.fat} />
        </div>
        <div className="mt-4 grid gap-2 md:grid-cols-5">
          <input type="date" className="focus-ring rounded bg-white/10 p-2" value={manual.date} onChange={(e) => setManual({ ...manual, date: e.target.value })} />
          <input type="number" className="focus-ring rounded bg-white/10 p-2" placeholder="Calories" onChange={(e) => setManual({ ...manual, calories: Number(e.target.value) })} />
          <input type="number" className="focus-ring rounded bg-white/10 p-2" placeholder="Protein" onChange={(e) => setManual({ ...manual, protein: Number(e.target.value) })} />
          <input type="number" className="focus-ring rounded bg-white/10 p-2" placeholder="Carbs" onChange={(e) => setManual({ ...manual, carbs: Number(e.target.value) })} />
          <input type="number" className="focus-ring rounded bg-white/10 p-2" placeholder="Fat" onChange={(e) => setManual({ ...manual, fat: Number(e.target.value) })} />
        </div>
        <button className="focus-ring mt-3 rounded bg-neon-green/80 px-3 py-2 text-black" onClick={addManual}>Save day</button>
      </Card>

      <Card title="7-Day Calendar">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {calendar7.map((day) => {
            const t = getTarget(day.date).calories;
            const diff = Math.abs(day.calories - t);
            const color = diff <= 100 ? 'bg-green-500/40' : diff <= 200 ? 'bg-yellow-500/40' : 'bg-red-500/40';
            return (
              <button key={day.date} className={`focus-ring rounded p-2 text-left ${color}`} onClick={() => setSelectedDate(day.date)}>
                <p className="text-xs">{new Date(day.date).toLocaleDateString(undefined, { weekday: 'short' })}</p>
                <p className="text-sm font-semibold">{day.calories} kcal</p>
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Calories Chart (30d)">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={last30.map((d) => ({ ...d, target: getTarget(d.date).calories }))}>
              <CartesianGrid stroke="#ffffff1a" strokeDasharray="3 3" />
              <XAxis dataKey="date" hide />
              <YAxis />
              <Tooltip />
              <Bar dataKey="calories" fill="#60efff" />
              <Line dataKey="target" stroke="#00ff87" dot={false} strokeWidth={2} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

function Metric({ label, value, target }: { label: string; value: number; target: number }) {
  const diff = Math.abs(value - target);
  const color = diff <= 100 && label === 'Calories' ? 'bg-green-500' : 'bg-neon-cyan';
  return (
    <div>
      <p className="mb-1 text-sm">{label}: {value} / {target}</p>
      <ProgressBar value={value} max={target} color={color} />
    </div>
  );
}
