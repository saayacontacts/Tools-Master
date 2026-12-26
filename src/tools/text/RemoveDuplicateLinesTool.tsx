import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { deduplicateLines, type DedupeOptions } from './textUtils';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from './TextWidgets';

export default function RemoveDuplicateLinesTool() {
  const [input, setInput] = useState(
    'apple@example.com\nbanana@example.com\nApple@example.com\ncherry@example.com\n  banana@example.com  \n\ndate@example.com\ncherry@example.com'
  );
  const [opts, setOpts] = useState<DedupeOptions>({
    caseSensitive: false,
    trimLines: true,
    removeEmpty: true,
    sortMode: 'none',
  });

  const result = useMemo(() => deduplicateLines(input, opts), [input, opts]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Original Lines" value={result.originalCount.toLocaleString()} />
        <StatTile label="Unique Kept" value={result.uniqueCount.toLocaleString()} highlight />
        <StatTile label="Removed" value={result.removedCount.toLocaleString()} />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={opts.caseSensitive}
            onChange={(e) => setOpts({ ...opts, caseSensitive: e.target.checked })}
            className="rounded border-slate-300"
          />
          Case sensitive
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={opts.trimLines}
            onChange={(e) => setOpts({ ...opts, trimLines: e.target.checked })}
            className="rounded border-slate-300"
          />
          Trim spaces
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={opts.removeEmpty}
            onChange={(e) => setOpts({ ...opts, removeEmpty: e.target.checked })}
            className="rounded border-slate-300"
          />
          Remove empty lines
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <span>Sort:</span>
          <select
            value={opts.sortMode}
            onChange={(e) => setOpts({ ...opts, sortMode: e.target.value as DedupeOptions['sortMode'] })}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="none">Keep original order</option>
            <option value="asc">A → Z</option>
            <option value="desc">Z → A</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="rdl-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Original List
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="rdl-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            placeholder="Paste one item per line..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="rdl-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Unique Output
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={result.output} />
              <DownloadTextButton text={result.output} filename="unique-lines.txt" />
            </div>
          </div>
          <textarea
            id="rdl-output"
            value={result.output}
            readOnly
            rows={10}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
