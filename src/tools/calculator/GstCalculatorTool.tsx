import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { computeGst, formatMoney } from './calcUtils';
import { CopySummaryButton, CurrencySelect, RatioBar, StatTile } from './CalcWidgets';

const STANDARD_SLABS = [5, 12, 18, 28];

export default function GstCalculatorTool() {
  const [amount, setAmount] = useState('10000');
  const [rate, setRate] = useState('18');
  const [inclusive, setInclusive] = useState(false);
  const [currency, setCurrency] = useState('INR');

  const numAmount = Math.max(0, Number(amount) || 0);
  const numRate = Math.max(0, Number(rate) || 0);
  const res = computeGst(numAmount, numRate, inclusive);

  const summary = `GST (${inclusive ? 'Inclusive' : 'Exclusive'} @ ${numRate}%)\nBase Amount: ${formatMoney(res.base, currency)}\nCGST (${numRate / 2}%): ${formatMoney(res.cgst, currency)}\nSGST (${numRate / 2}%): ${formatMoney(res.sgst, currency)}\nTotal GST: ${formatMoney(res.gst, currency)}\nGross Total: ${formatMoney(res.total, currency)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setInclusive(false)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              !inclusive
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            GST Exclusive (Add Tax)
          </button>
          <button
            type="button"
            onClick={() => setInclusive(true)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
              inclusive
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            GST Inclusive (Extract Tax)
          </button>
        </div>
        <CurrencySelect value={currency} onChange={setCurrency} id="gst-currency" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="gst-amt" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            {inclusive ? 'Total GST-Inclusive Amount' : 'Net Base Amount'}
          </label>
          <input
            id="gst-amt"
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="gst-rate" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            GST / Tax Rate (%)
          </label>
          <input
            id="gst-rate"
            type="number"
            min={0}
            max={100}
            step="any"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {STANDARD_SLABS.map((slab) => (
              <button
                key={slab}
                type="button"
                onClick={() => setRate(String(slab))}
                className={`rounded-md px-2.5 py-1 text-xs font-medium tabular-nums ${
                  Number(rate) === slab
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {slab}%
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Net Base Price" value={formatMoney(res.base, currency)} />
        <StatTile
          label={`Total GST (${numRate}%)`}
          value={formatMoney(res.gst, currency)}
          sublabel={`CGST: ${formatMoney(res.cgst, currency)} · SGST: ${formatMoney(res.sgst, currency)}`}
        />
        <StatTile highlight label="Gross Total" value={formatMoney(res.total, currency)} />
      </div>

      <RatioBar
        primaryLabel="Base Amount"
        primaryValue={res.base}
        secondaryLabel="GST Tax"
        secondaryValue={res.gst}
      />

      <div className="flex flex-wrap items-center gap-3">
        <CopySummaryButton text={summary} />
        <button
          type="button"
          onClick={() => {
            setAmount('10000');
            setRate('18');
            setInclusive(false);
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
