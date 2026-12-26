import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from './calcUtils';
import { CopySummaryButton, CurrencySelect, RatioBar, StatTile } from './CalcWidgets';

export default function SimpleInterestCalculatorTool() {
  const [principal, setPrincipal] = useState('50000');
  const [rate, setRate] = useState('7.5');
  const [time, setTime] = useState('3');
  const [unit, setUnit] = useState<'years' | 'months' | 'days'>('years');
  const [currency, setCurrency] = useState('INR');

  const p = Math.max(0, Number(principal) || 0);
  const r = Math.max(0, Number(rate) || 0);
  const tRaw = Math.max(0, Number(time) || 0);
  const years = unit === 'years' ? tRaw : unit === 'months' ? tRaw / 12 : tRaw / 365;
  const interest = (p * r * years) / 100;
  const total = p + interest;

  const summary = `Simple Interest\nPrincipal: ${formatMoney(p, currency)}\nRate: ${r}% p.a.\nTime: ${tRaw} ${unit}\nInterest Earned: ${formatMoney(interest, currency)}\nTotal Value: ${formatMoney(total, currency)}`;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <CurrencySelect value={currency} onChange={setCurrency} id="si-currency" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="si-p" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Principal Amount
          </label>
          <input
            id="si-p"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="si-r" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Annual Rate (%)
          </label>
          <input
            id="si-r"
            type="number"
            min={0}
            step="0.1"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="si-t" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Time Period
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="si-t"
              type="number"
              min={0}
              step="any"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              aria-label="Time unit"
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'years' | 'months' | 'days')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="years">Years</option>
              <option value="months">Months</option>
              <option value="days">Days</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Principal" value={formatMoney(p, currency)} />
        <StatTile label="Simple Interest" value={formatMoney(interest, currency)} sublabel="SI = (P × R × T) / 100" />
        <StatTile highlight label="Final Maturity Value" value={formatMoney(total, currency)} />
      </div>

      <RatioBar
        primaryLabel="Principal"
        primaryValue={p}
        secondaryLabel="Interest"
        secondaryValue={interest}
      />

      <div className="flex flex-wrap gap-3">
        <CopySummaryButton text={summary} />
        <button
          type="button"
          onClick={() => {
            setPrincipal('50000');
            setRate('7.5');
            setTime('3');
            setUnit('years');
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
