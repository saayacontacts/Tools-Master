import { RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';
import { computeCompoundInterest, formatMoney } from './calcUtils';
import { CopySummaryButton, CurrencySelect, RatioBar, StatTile } from './CalcWidgets';

export default function CompoundInterestCalculatorTool() {
  const [principal, setPrincipal] = useState('100000');
  const [monthly, setMonthly] = useState('5000');
  const [rate, setRate] = useState('10');
  const [years, setYears] = useState('10');
  const [freq, setFreq] = useState(12);
  const [currency, setCurrency] = useState('INR');

  const result = useMemo(
    () =>
      computeCompoundInterest(
        Math.max(0, Number(principal) || 0),
        Math.max(0, Number(rate) || 0),
        Math.min(60, Math.max(1, Number(years) || 1)),
        freq,
        Math.max(0, Number(monthly) || 0)
      ),
    [principal, monthly, rate, years, freq]
  );

  const summary = `Compound Interest Growth\nInitial Principal: ${formatMoney(Number(principal) || 0, currency)}\nMonthly Contribution: ${formatMoney(Number(monthly) || 0, currency)}\nAnnual Rate: ${rate}% · ${years} years\nTotal Contributed: ${formatMoney(result.totalContributed, currency)}\nInterest Earned: ${formatMoney(result.totalInterest, currency)}\nFinal Balance: ${formatMoney(result.finalBalance, currency)}`;

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <CurrencySelect value={currency} onChange={setCurrency} id="ci-currency" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="ci-p" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Starting Principal
          </label>
          <input
            id="ci-p"
            type="number"
            min={0}
            value={principal}
            onChange={(e) => setPrincipal(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="ci-m" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Monthly Deposit
          </label>
          <input
            id="ci-m"
            type="number"
            min={0}
            value={monthly}
            onChange={(e) => setMonthly(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="ci-r" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Annual Rate (%)
          </label>
          <input
            id="ci-r"
            type="number"
            min={0}
            step="0.1"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="ci-y" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Years
          </label>
          <input
            id="ci-y"
            type="number"
            min={1}
            max={60}
            value={years}
            onChange={(e) => setYears(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="ci-f" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Compounding
          </label>
          <select
            id="ci-f"
            value={freq}
            onChange={(e) => setFreq(Number(e.target.value))}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value={1}>Annual</option>
            <option value={2}>Half-Yearly</option>
            <option value={4}>Quarterly</option>
            <option value={12}>Monthly</option>
            <option value={365}>Daily</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Total Contributed" value={formatMoney(result.totalContributed, currency)} />
        <StatTile label="Compound Interest Earned" value={formatMoney(result.totalInterest, currency)} />
        <StatTile highlight label="Final Projected Balance" value={formatMoney(result.finalBalance, currency)} />
      </div>

      <RatioBar
        primaryLabel="Total Contributed"
        primaryValue={result.totalContributed}
        secondaryLabel="Interest Earned"
        secondaryValue={result.totalInterest}
      />

      <div className="flex flex-wrap gap-3">
        <CopySummaryButton text={summary} />
        <button
          type="button"
          onClick={() => {
            setPrincipal('100000');
            setMonthly('5000');
            setRate('10');
            setYears('10');
            setFreq(12);
          }}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {result.rows.length > 0 && (
        <div className="max-h-72 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-left text-xs tabular-nums">
            <thead className="sticky top-0 bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
              <tr>
                <th className="px-4 py-2.5 font-semibold">Year</th>
                <th className="px-4 py-2.5 text-right font-semibold">Contributed</th>
                <th className="px-4 py-2.5 text-right font-semibold">Interest Earned</th>
                <th className="px-4 py-2.5 text-right font-semibold">Ending Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {result.rows.map((row) => (
                <tr key={row.year}>
                  <td className="px-4 py-2 font-medium text-navy-900 dark:text-slate-200">Year {row.year}</td>
                  <td className="px-4 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                    {formatMoney(row.contributed, currency)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-slate-700 dark:text-slate-300">
                    {formatMoney(row.interest, currency)}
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
