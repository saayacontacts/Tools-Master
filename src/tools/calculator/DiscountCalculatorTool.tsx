import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { formatMoney } from './calcUtils';
import { CopySummaryButton, CurrencySelect, StatTile } from './CalcWidgets';

export default function DiscountCalculatorTool() {
  const [price, setPrice] = useState('2499');
  const [discountType, setDiscountType] = useState<'pct' | 'flat'>('pct');
  const [discountValue, setDiscountValue] = useState('20');
  const [extraPct, setExtraPct] = useState('0');
  const [taxPct, setTaxPct] = useState('0');
  const [currency, setCurrency] = useState('INR');

  const orig = Math.max(0, Number(price) || 0);
  const dVal = Math.max(0, Number(discountValue) || 0);
  const afterFirst =
    discountType === 'pct'
      ? Math.max(0, orig * (1 - Math.min(100, dVal) / 100))
      : Math.max(0, orig - dVal);
  const afterExtra = Math.max(0, afterFirst * (1 - Math.min(100, Math.max(0, Number(extraPct) || 0)) / 100));
  const totalSaved = orig - afterExtra;
  const effectivePct = orig > 0 ? (totalSaved / orig) * 100 : 0;
  const taxRate = Math.max(0, Number(taxPct) || 0);
  const taxAmount = (afterExtra * taxRate) / 100;
  const finalPrice = afterExtra + taxAmount;

  const summary = `Discount Calculation\nOriginal Price: ${formatMoney(orig, currency)}\nTotal Savings: ${formatMoney(totalSaved, currency)} (${effectivePct.toFixed(1)}% off)\nTaxable Price: ${formatMoney(afterExtra, currency)}\nTax (${taxRate}%): ${formatMoney(taxAmount, currency)}\nFinal Price: ${formatMoney(finalPrice, currency)}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setDiscountType('pct')}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
              discountType === 'pct'
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Percentage Off (%)
          </button>
          <button
            type="button"
            onClick={() => setDiscountType('flat')}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium ${
              discountType === 'flat'
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Flat Amount Off
          </button>
        </div>
        <CurrencySelect value={currency} onChange={setCurrency} id="disc-currency" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="disc-orig" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Original Price
          </label>
          <input
            id="disc-orig"
            type="number"
            min={0}
            step="any"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="disc-val" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            {discountType === 'pct' ? 'Primary Discount (%)' : 'Flat Discount Amount'}
          </label>
          <input
            id="disc-val"
            type="number"
            min={0}
            step="any"
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="disc-extra" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Extra Stacked Discount (%)
          </label>
          <input
            id="disc-extra"
            type="number"
            min={0}
            max={100}
            step="any"
            value={extraPct}
            onChange={(e) => setExtraPct(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="disc-tax" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Optional Sales Tax (%)
          </label>
          <input
            id="disc-tax"
            type="number"
            min={0}
            max={100}
            step="any"
            value={taxPct}
            onChange={(e) => setTaxPct(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatTile label="Total Savings" value={formatMoney(totalSaved, currency)} sublabel={`${effectivePct.toFixed(1)}% effective discount`} />
        <StatTile label="Discounted Price (Pre-Tax)" value={formatMoney(afterExtra, currency)} sublabel={taxRate > 0 ? `Tax added: ${formatMoney(taxAmount, currency)}` : 'No tax added'} />
        <StatTile highlight label="Final Checkout Price" value={formatMoney(finalPrice, currency)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <CopySummaryButton text={summary} />
        <button
          type="button"
          onClick={() => {
            setPrice('2499');
            setDiscountType('pct');
            setDiscountValue('20');
            setExtraPct('0');
            setTaxPct('0');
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
