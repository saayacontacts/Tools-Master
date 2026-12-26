import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { CURRENCIES } from './calcUtils';

export function StatTile({
  label,
  value,
  sublabel,
  highlight = false,
}: {
  label: string;
  value: string;
  sublabel?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight
          ? 'border-navy-200 bg-navy-50/70 dark:border-blue-800/70 dark:bg-blue-950/30'
          : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-900/50'
      }`}
    >
      <p className="text-xs font-medium text-slate-600 dark:text-slate-400">{label}</p>
      <p
        className={`mt-1 font-display text-xl font-bold tabular-nums sm:text-2xl ${
          highlight ? 'text-navy-900 dark:text-blue-200' : 'text-navy-900 dark:text-white'
        }`}
      >
        {value}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
          {sublabel}
        </p>
      )}
    </div>
  );
}

export function RatioBar({
  primaryLabel,
  primaryValue,
  secondaryLabel,
  secondaryValue,
}: {
  primaryLabel: string;
  primaryValue: number;
  secondaryLabel: string;
  secondaryValue: number;
}) {
  const total = Math.max(0.0001, primaryValue + secondaryValue);
  const pct = Math.min(100, Math.max(0, (primaryValue / total) * 100));

  return (
    <div className="space-y-2">
      <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div className="h-full bg-navy-900 dark:bg-blue-500" style={{ width: `${pct}%` }} />
        <div className="h-full bg-indigo-500 dark:bg-purple-500" style={{ width: `${100 - pct}%` }} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
        <span>
          <strong className="font-semibold text-navy-900 dark:text-blue-300">{primaryLabel}:</strong>{' '}
          {pct.toFixed(1)}%
        </span>
        <span>
          <strong className="font-semibold text-indigo-700 dark:text-purple-300">{secondaryLabel}:</strong>{' '}
          {(100 - pct).toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

export function CopySummaryButton({ text, label = 'Copy Summary' }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

export function CurrencySelect({
  value,
  onChange,
  id = 'calc-currency',
}: {
  value: string;
  onChange: (code: string) => void;
  id?: string;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Currency"
      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      {CURRENCIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.label}
        </option>
      ))}
    </select>
  );
}
