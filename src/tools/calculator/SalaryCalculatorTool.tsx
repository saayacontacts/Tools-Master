import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from './calcUtils';
import { CopySummaryButton, CurrencySelect, StatTile } from './CalcWidgets';

type SalaryFreq = 'annual' | 'monthly' | 'hourly';

export default function SalaryCalculatorTool() {
  const [amount, setAmount] = useState('1200000');
  const [freq, setFreq] = useState<SalaryFreq>('annual');
  const [hoursPerWeek, setHoursPerWeek] = useState('40');
  const [weeksPerYear, setWeeksPerYear] = useState('52');
  const [deductionPct, setDeductionPct] = useState('15');
  const [currency, setCurrency] = useState('INR');

  const val = Math.max(0, Number(amount) || 0);
  const hrs = Math.max(1, Number(hoursPerWeek) || 40);
  const wks = Math.max(1, Number(weeksPerYear) || 52);
  const ded = Math.min(100, Math.max(0, Number(deductionPct) || 0));

  const annualGross =
    freq === 'annual' ? val : freq === 'monthly' ? val * 12 : val * hrs * wks;
  const annualNet = annualGross * (1 - ded / 100);
  const annualDeduction = annualGross - annualNet;

  const rows = [
    { label: 'Annual', gross: annualGross, net: annualNet },
    { label: 'Monthly', gross: annualGross / 12, net: annualNet / 12 },
    { label: 'Bi-Weekly', gross: annualGross / (wks / 2), net: annualNet / (wks / 2) },
    { label: 'Weekly', gross: annualGross / wks, net: annualNet / wks },
    { label: 'Daily (5-day wk)', gross: annualGross / (wks * 5), net: annualNet / (wks * 5) },
    { label: 'Hourly', gross: annualGross / (wks * hrs), net: annualNet / (wks * hrs) },
  ];

  const summary = `Salary Breakdown (${ded}% deductions)\nAnnual Gross: ${formatMoney(annualGross, currency)} · Net: ${formatMoney(annualNet, currency)}\nMonthly Gross: ${formatMoney(annualGross / 12, currency)} · Net: ${formatMoney(annualNet / 12, currency)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(['annual', 'monthly', 'hourly'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFreq(f)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium capitalize ${
                freq === f
                  ? 'bg-navy-900 text-white dark:bg-blue-600'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {f} Input
            </button>
          ))}
        </div>
        <CurrencySelect value={currency} onChange={setCurrency} id="sal-currency" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="sal-amt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Gross {freq} Amount
          </label>
          <input
            id="sal-amt"
            type="number"
            min={0}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="sal-hrs" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Hours / Week
          </label>
          <input
            id="sal-hrs"
            type="number"
            min={1}
            max={168}
            value={hoursPerWeek}
            onChange={(e) => setHoursPerWeek(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="sal-wks" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Weeks / Year
          </label>
          <input
            id="sal-wks"
            type="number"
            min={1}
            max={53}
            value={weeksPerYear}
            onChange={(e) => setWeeksPerYear(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="sal-ded" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Est. Tax &amp; Deductions (%)
          </label>
          <input
            id="sal-ded"
            type="number"
            min={0}
            max={100}
            step="0.5"
            value={deductionPct}
            onChange={(e) => setDeductionPct(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Annual Gross" value={formatMoney(annualGross, currency)} />
        <StatTile label="Estimated Deductions" value={formatMoney(annualDeduction, currency)} sublabel={`${ded}% effective deduction`} />
        <StatTile highlight label="Monthly Take-Home (Net)" value={formatMoney(annualNet / 12, currency)} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full text-left text-xs tabular-nums">
          <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th className="px-4 py-3 font-semibold">Period</th>
              <th className="px-4 py-3 text-right font-semibold">Gross Pay</th>
              <th className="px-4 py-3 text-right font-semibold">Estimated Net</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="px-4 py-2.5 font-medium text-navy-900 dark:text-slate-200">{row.label}</td>
                <td className="px-4 py-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                  {formatMoney(row.gross, currency)}
                </td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold text-navy-900 dark:text-blue-300">
                  {formatMoney(row.net, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap gap-3">
        <CopySummaryButton text={summary} />
        <button
          type="button"
          onClick={() => {
            setAmount('1200000');
            setFreq('annual');
            setHoursPerWeek('40');
            setWeeksPerYear('52');
            setDeductionPct('15');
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
