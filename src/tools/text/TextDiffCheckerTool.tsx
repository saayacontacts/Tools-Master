import { ArrowLeftRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { computeLineDiff } from './textUtils';
import { ClearTextButton } from './TextWidgets';

export default function TextDiffCheckerTool() {
  const [original, setOriginal] = useState(
    'Tools Master runs locally in your browser.\nFiles stay private on your device.\nNo sign-up is required.\nExport results cleanly.'
  );
  const [modified, setModified] = useState(
    'Tools Master runs 100% locally in your browser.\nFiles stay private on your device.\nNo account or subscription is required.\nExport results cleanly.\nSupports dark and light themes.'
  );
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);

  const entries = useMemo(
    () => computeLineDiff(original, modified, { ignoreWhitespace, ignoreCase }),
    [original, modified, ignoreWhitespace, ignoreCase]
  );

  const added = entries.filter((e) => e.type === 'added').length;
  const removed = entries.filter((e) => e.type === 'removed').length;
  const unchanged = entries.filter((e) => e.type === 'same').length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Added Lines" value={`+${added}`} />
        <StatTile label="Removed Lines" value={`-${removed}`} />
        <StatTile label="Unchanged" value={unchanged.toString()} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={ignoreWhitespace} onChange={(e) => setIgnoreWhitespace(e.target.checked)} className="rounded border-slate-300" />
            Ignore extra whitespace
          </label>
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={ignoreCase} onChange={(e) => setIgnoreCase(e.target.checked)} className="rounded border-slate-300" />
            Ignore case
          </label>
        </div>
        <button
          type="button"
          onClick={() => { setOriginal(modified); setModified(original); }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeftRight className="h-3.5 w-3.5" />
          Swap Texts
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="diff-a" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Original Version
            </label>
            <ClearTextButton onClick={() => setOriginal('')} disabled={!original} />
          </div>
          <textarea
            id="diff-a"
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            rows={7}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="diff-b" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Modified Version
            </label>
            <ClearTextButton onClick={() => setModified('')} disabled={!modified} />
          </div>
          <textarea
            id="diff-b"
            value={modified}
            onChange={(e) => setModified(e.target.value)}
            rows={7}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Unified Line Diff
        </div>
        <div className="max-h-96 overflow-auto bg-white font-mono text-xs dark:bg-[#0D1526]">
          {entries.length === 0 ? (
            <p className="p-4 text-slate-500">Enter text above to compare lines.</p>
          ) : (
            entries.map((entry, idx) => (
              <div
                key={idx}
                className={`flex gap-3 border-b border-slate-100 px-3 py-1.5 last:border-b-0 dark:border-slate-800/70 ${
                  entry.type === 'added'
                    ? 'bg-emerald-50/90 text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : entry.type === 'removed'
                    ? 'bg-rose-50/90 text-rose-950 dark:bg-rose-950/40 dark:text-rose-200'
                    : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="w-7 shrink-0 select-none text-right text-slate-400 tabular-nums">
                  {entry.leftLine ?? ''}
                </span>
                <span className="w-7 shrink-0 select-none text-right text-slate-400 tabular-nums">
                  {entry.rightLine ?? ''}
                </span>
                <span className="w-4 shrink-0 select-none font-bold">
                  {entry.type === 'added' ? '+' : entry.type === 'removed' ? '−' : ' '}
                </span>
                <span className="whitespace-pre-wrap break-all">{entry.text || ' '}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
