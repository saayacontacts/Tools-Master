import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatNumber } from './calcUtils';
import { CopySummaryButton, StatTile } from './CalcWidgets';

type PctMode = 'of' | 'isWhatPct' | 'change' | 'adjust';

export default function PercentageCalculatorTool() {
  const [mode, setMode] = useState<PctMode>('of');
  const [a, setA] = useState('18');
  const [b, setB] = useState('2500');
  const [adjustDir, setAdjustDir] = useState<'increase' | 'decrease'>('increase');

  const x = Number(a);
  const y = Number(b);
  const valid = Number.isFinite(x) && Number.isFinite(y);

  const computed = (() => {
    if (!valid) return { value: '—', formula: 'Enter valid numeric values.', summary: '' };
    switch (mode) {
      case 'of': {
        const res = (x / 100) * y;
        return {
          label: `${x}% of ${y}`,
          value: formatNumber(res, 4),
          formula: `(${x} / 100) × ${y} = ${formatNumber(res, 4)}`,
          summary: `${x}% of ${y} = ${formatNumber(res, 4)}`,
        };
      }
      case 'isWhatPct': {
        if (y === 0) return { label: 'Percentage', value: 'Cannot divide by 0', formula: '', summary: '' };
        const res = (x / y) * 100;
        return {
          label: `${x} as % of ${y}`,
          value: `${formatNumber(res, 2)}%`,
          formula: `(${x} / ${y}) × 100 = ${formatNumber(res, 2)}%`,
          summary: `${x} is ${formatNumber(res, 2)}% of ${y}`,
        };
      }
      case 'change': {
        if (x === 0) return { label: 'Change', value: 'Base cannot be 0', formula: '', summary: '' };
        const diff = y - x;
        const pct = (diff / Math.abs(x)) * 100;
        const sign = pct > 0 ? '+' : '';
        return {
          label: `Change from ${x} to ${y}`,
          value: `${sign}${formatNumber(pct, 2)}%`,
          formula: `((${y} − ${x}) / |${x}|) × 100 = ${sign}${formatNumber(pct, 2)}% (diff: ${sign}${formatNumber(diff, 2)})`,
          summary: `Change from ${x} to ${y}: ${sign}${formatNumber(pct, 2)}%`,
        };
      }
      case 'adjust': {
        const factor = adjustDir === 'increase' ? 1 + y / 100 : 1 - y / 100;
        const res = x * factor;
        const delta = res - x;
        return {
          label: `${x} ${adjustDir === 'increase' ? '+' : '−'} ${y}%`,
          value: formatNumber(res, 4),
          formula: `${x} × (1 ${adjustDir === 'increase' ? '+' : '−'} ${y}/100) = ${formatNumber(res, 4)} (delta: ${formatNumber(delta, 4)})`,
          summary: `${x} ${adjustDir === 'increase' ? 'increased' : 'decreased'} by ${y}% = ${formatNumber(res, 4)}`,
        };
      }
    }
  })();

  const labels: Record<PctMode, [string, string]> = {
    of: ['Percentage (%)', 'Of Value'],
    isWhatPct: ['Part Value', 'Whole Value'],
    change: ['Original Value', 'New Value'],
    adjust: ['Base Value', 'Percentage (%)'],
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'of', label: 'X% of Y' },
            { id: 'isWhatPct', label: 'X is what % of Y?' },
            { id: 'change', label: '% Increase / Decrease' },
            { id: 'adjust', label: 'Add / Subtract %' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMode(tab.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              mode === tab.id
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pct-a" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            {labels[mode][0]}
          </label>
          <input
            id="pct-a"
            type="number"
            step="any"
            value={a}
            onChange={(e) => setA(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="pct-b" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            {labels[mode][1]}
          </label>
          <input
            id="pct-b"
            type="number"
            step="any"
            value={b}
            onChange={(e) => setB(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      {mode === 'adjust' && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setAdjustDir('increase')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              adjustDir === 'increase'
                ? 'bg-emerald-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Increase (+)
          </button>
          <button
            type="button"
            onClick={() => setAdjustDir('decrease')}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
              adjustDir === 'decrease'
                ? 'bg-rose-700 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Decrease (−)
          </button>
        </div>
      )}

      <StatTile
        highlight
        label={computed.label || 'Result'}
        value={computed.value}
        sublabel={computed.formula || undefined}
      />

      <div className="flex flex-wrap items-center gap-3">
        {computed.summary && <CopySummaryButton text={computed.summary} label="Copy Result" />}
        <button
          type="button"
          onClick={() => {
            setA('18');
            setB('2500');
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>
    </div>
  );
}
