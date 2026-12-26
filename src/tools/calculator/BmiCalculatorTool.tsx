import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { CopySummaryButton, StatTile } from './CalcWidgets';

function getWhoCategory(bmi: number): { label: string; range: string; tone: string } {
  if (bmi < 18.5) return { label: 'Underweight', range: '< 18.5', tone: 'text-sky-700 dark:text-sky-300' };
  if (bmi < 25) return { label: 'Normal weight', range: '18.5 – 24.9', tone: 'text-emerald-700 dark:text-emerald-300' };
  if (bmi < 30) return { label: 'Overweight', range: '25.0 – 29.9', tone: 'text-amber-700 dark:text-amber-300' };
  return { label: 'Obesity', range: '≥ 30.0', tone: 'text-rose-700 dark:text-rose-300' };
}

export default function BmiCalculatorTool() {
  const [unit, setUnit] = useState<'metric' | 'imperial'>('metric');
  const [weightKg, setWeightKg] = useState('70');
  const [heightCm, setHeightCm] = useState('175');
  const [weightLb, setWeightLb] = useState('154');
  const [heightFt, setHeightFt] = useState('5');
  const [heightIn, setHeightIn] = useState('9');

  const computed = (() => {
    let meters = 0;
    let kg = 0;

    if (unit === 'metric') {
      kg = Number(weightKg);
      meters = Number(heightCm) / 100;
    } else {
      kg = Number(weightLb) * 0.45359237;
      const totalInches = Number(heightFt) * 12 + Number(heightIn);
      meters = totalInches * 0.0254;
    }

    if (!Number.isFinite(kg) || !Number.isFinite(meters) || kg <= 0 || meters <= 0.3) {
      return { error: 'Enter valid positive height and weight values.' };
    }

    const bmi = kg / (meters * meters);
    const minKg = 18.5 * meters * meters;
    const maxKg = 24.9 * meters * meters;
    const rangeLabel =
      unit === 'metric'
        ? `${minKg.toFixed(1)} – ${maxKg.toFixed(1)} kg`
        : `${(minKg * 2.20462).toFixed(1)} – ${(maxKg * 2.20462).toFixed(1)} lb`;

    return { bmi, category: getWhoCategory(bmi), rangeLabel };
  })();

  const summary =
    'bmi' in computed && computed.bmi !== undefined && computed.category
      ? `BMI: ${computed.bmi.toFixed(1)} (${computed.category.label}). Healthy reference weight range: ${computed.rangeLabel}.`
      : '';

  return (
    <div className="space-y-6">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setUnit('metric')}
          className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
            unit === 'metric'
              ? 'bg-navy-900 text-white dark:bg-blue-600'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Metric (kg / cm)
        </button>
        <button
          type="button"
          onClick={() => setUnit('imperial')}
          className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
            unit === 'imperial'
              ? 'bg-navy-900 text-white dark:bg-blue-600'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          Imperial (lb / ft-in)
        </button>
      </div>

      {unit === 'metric' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="bmi-kg" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
              Weight (kg)
            </label>
            <input
              id="bmi-kg"
              type="number"
              min={1}
              step="0.1"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bmi-cm" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
              Height (cm)
            </label>
            <input
              id="bmi-cm"
              type="number"
              min={30}
              step="0.5"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="bmi-lb" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
              Weight (lb)
            </label>
            <input
              id="bmi-lb"
              type="number"
              min={1}
              step="0.5"
              value={weightLb}
              onChange={(e) => setWeightLb(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bmi-ft" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
              Height (feet)
            </label>
            <input
              id="bmi-ft"
              type="number"
              min={1}
              max={9}
              value={heightFt}
              onChange={(e) => setHeightFt(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="bmi-in" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
              Height (inches)
            </label>
            <input
              id="bmi-in"
              type="number"
              min={0}
              max={11}
              value={heightIn}
              onChange={(e) => setHeightIn(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
        </div>
      )}

      {'error' in computed ? (
        <PdfErrorAlert message={computed.error!} />
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatTile highlight label="Your BMI" value={computed.bmi.toFixed(1)} sublabel="kg / m²" />
            <StatTile
              label="WHO Adult Category"
              value={computed.category.label}
              sublabel={`Range: ${computed.category.range}`}
            />
            <StatTile label="Reference Normal Weight" value={computed.rangeLabel} sublabel="BMI 18.5 – 24.9" />
          </div>

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Note: BMI is a general screening ratio and does not account for muscle mass, bone
            density, age, or body composition. It is not a medical diagnosis.
          </p>

          <div className="flex flex-wrap gap-3">
            <CopySummaryButton text={summary} />
            <button
              type="button"
              onClick={() => {
                setWeightKg('70');
                setHeightCm('175');
                setWeightLb('154');
                setHeightFt('5');
                setHeightIn('9');
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
