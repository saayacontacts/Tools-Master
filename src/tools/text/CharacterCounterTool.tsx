import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { analyzeText } from './textUtils';
import { ClearTextButton, CopyTextButton } from './TextWidgets';

const PLATFORM_LIMITS = [
  { name: 'SEO Meta Title', limit: 60 },
  { name: 'YouTube Title', limit: 100 },
  { name: 'SMS Segment (GSM)', limit: 160 },
  { name: 'SEO Meta Description', limit: 160 },
  { name: 'X / Twitter Post', limit: 280 },
  { name: 'Pinterest Description', limit: 500 },
  { name: 'Instagram Caption', limit: 2200 },
  { name: 'LinkedIn Post', limit: 3000 },
];

export default function CharacterCounterTool() {
  const [text, setText] = useState(
    'Free browser-side character counter to measure exact length, spaces, UTF-8 bytes, and social or SEO character limits.'
  );

  const stats = useMemo(() => analyzeText(text), [text]);
  const spacesCount = stats.characters - stats.charactersNoSpaces;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Characters" value={stats.characters.toLocaleString()} highlight />
        <StatTile label="No Spaces" value={stats.charactersNoSpaces.toLocaleString()} />
        <StatTile label="Spaces & Breaks" value={spacesCount.toLocaleString()} />
        <StatTile label="UTF-8 Bytes" value={stats.bytes.toLocaleString()} sublabel={`${stats.words} words`} />
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="cc-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
            Text to Measure
          </label>
          <div className="flex gap-2">
            <CopyTextButton text={text} label="Copy Text" />
            <ClearTextButton onClick={() => setText('')} disabled={!text} />
          </div>
        </div>
        <textarea
          id="cc-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={7}
          placeholder="Type or paste text to track character limits..."
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111B2E]">
        <h3 className="text-sm font-semibold text-navy-900 dark:text-white">Common Platform Limits</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PLATFORM_LIMITS.map((p) => {
            const pct = Math.min(100, (stats.characters / p.limit) * 100);
            const over = stats.characters > p.limit;
            const remaining = p.limit - stats.characters;
            return (
              <div key={p.name} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{p.name}</span>
                  <span
                    className={`tabular-nums font-semibold ${
                      over ? 'text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {stats.characters.toLocaleString()} / {p.limit.toLocaleString()} ({over ? `${Math.abs(remaining)} over` : `${remaining} left`})
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all ${
                      over
                        ? 'bg-rose-500'
                        : pct > 85
                        ? 'bg-amber-500'
                        : 'bg-navy-900 dark:bg-blue-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
