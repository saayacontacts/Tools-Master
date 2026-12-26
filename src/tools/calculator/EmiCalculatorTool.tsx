import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeEmi, formatMoney } from './calcUtils';
import { CopySummaryButton, CurrencySelect, RatioBar, StatTile } from './CalcWidgets';

export default function EmiCalculatorTool() {
  const [principal, setPrincipal] = useState('1000000');
  const [rate, setRate] = useState('8.75');
  const [tenure, setTenure] = useState('10');
  const [tenureUnit, setTenureUnit] = useState<'years' | 'months'>('years');
  const [currency, setCurrency] = useState('INR');
  const [showSchedule, setShowSchedule] = useState(true);

  const months = useMemo(() => {
    const val = Math.max(1, Number(tenure) || 1);
    return Math.min(600, Math.round(tenureUnit === 'years' ? val * 12 : val));
  }, [tenure, tenureUnit]);

  const result = useMemo(
    () => computeEmi(Math.max(0, Number(principal) || 0), Math.max(0, Number(rate) || 0), months),
    [principal, rate, months]
  );

  const summary = `Loan EMI Summary\nPrincipal: ${formatMoney(Number(principal) || 0, currency)}\nInterest Rate: ${rate}% p.a.\nTenure: ${months} months\nMonthly EMI: ${formatMoney(result.emi, currency)}\nTotal Interest: ${formatMoney(result.totalInterest, currency)}\nTotal Payment: ${formatMoney(result.totalPayment, currency)}`;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <CurrencySelect value={currency} onChange={setCurrency} id="emi-currency" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="emi-p" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Loan Principal
          </label>
          <input
            id="emi-p"
            type="number"
            min={0}
            step="any"
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="emi-r" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Annual Interest Rate (%)
          </label>
          <input
            id="emi-r"
            type="number"
            min={0}
            max={100}
            step="0.05"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="emi-t" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Tenure
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="emi-t"
              type="number"
              min={1}
              max={tenureUnit === 'years' ? 50 : 600}
              value={tenure}
              onChange={(e) => setTenure(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <select
              aria-label="Tenure unit"
              value={tenureUnit}
              onChange={(e) => setTenureUnit(e.target.value as 'years' | 'months')}
              className="rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="years">Yrs</option>
              <option value="months">Mo</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile highlight label="Monthly EMI" value={formatMoney(result.emi, currency)} sublabel={`${months} monthly installments`} />
        <StatTile label="Total Interest Payable" value={formatMoney(result.totalInterest, currency)} />
        <StatTile label="Total Payment" value={formatMoney(result.totalPayment, currency)} />
      </div>

      <RatioBar
        primaryLabel="Principal"
        primaryValue={Math.max(0, Number(principal) || 0)}
        secondaryLabel="Total Interest"
        secondaryValue={result.totalInterest}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <CopySummaryButton text={summary} />
          <button
            type="button"
            onClick={() => {
              setPrincipal('1000000');
              setRate('8.75');
              setTenure('10');
              setTenureUnit('years');
            }}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
        <button
          type="button"
          onClick={() => setShowSchedule((s) => !s)}
          className="text-xs font-medium text-accent-blue hover:underline dark:text-blue-400"
        >
          {showSchedule ? 'Hide Yearly Schedule' : 'Show Yearly Schedule'}
        </button>
      </div>

      {showSchedule && result.schedule.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="sticky top-0 bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Year</th>
                <th className="px-4 py-2.5 text-right font-semibold">Principal Paid</th>
                <th className="px-4 py-2.5 text-right font-semibold">Interest Paid</th>
                <th className="px-4 py-2.5 text-right font-semibold">Ending Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {result.schedule.map((row) => (
                <tr key={row.year}>
                  <td className="px-4 py-2 font-medium text-navy-900 dark:text-slate-200">Year {row.year}</td>
                  <td className="px-4 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                    {formatMoney(row.principalPaid, currency)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                    {formatMoney(row.interestPaid, currency)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                    {formatMoney(row.balance, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
