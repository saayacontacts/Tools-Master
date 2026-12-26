import { useMemo, useState } from 'react';
import { generateLorem } from './textUtils';
import { CopyTextButton, DownloadTextButton } from './TextWidgets';

export default function LoremIpsumGeneratorTool() {
  const [mode, setMode] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);
  const [startClassic, setStartClassic] = useState(true);

  const output = useMemo(() => generateLorem(mode, count, startClassic), [mode, count, startClassic]);
  const wordCount = output.trim() ? output.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900/50">
        <div>
          <label htmlFor="li-mode" className="block text-xs font-medium text-navy-900 dark:text-slate-200">
            Output Type
          </label>
          <select
            id="li-mode"
            value={mode}
            onChange={(e) => {
              const next = e.target.value as 'paragraphs' | 'sentences' | 'words';
              setMode(next);
              setCount(next === 'words' ? 60 : next === 'sentences' ? 5 : 3);
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="paragraphs">Paragraphs</option>
            <option value="sentences">Sentences</option>
            <option value="words">Words</option>
          </select>
        </div>

        <div>
          <label htmlFor="li-count" className="block text-xs font-medium text-navy-900 dark:text-slate-200">
            Count (1–200)
          </label>
          <input
            id="li-count"
            type="number"
            min={1}
            max={200}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(200, Number(e.target.value) || 1)))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="flex items-end pb-1.5">
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={startClassic}
              onChange={(e) => setStartClassic(e.target.checked)}
              className="rounded border-slate-300"
            />
            Start with "Lorem ipsum dolor sit amet…"
          </label>
        </div>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
            {wordCount.toLocaleString()} words · {output.length.toLocaleString()} characters
          </span>
          <div className="flex gap-2">
            <CopyTextButton text={output} label="Copy Placeholder Text" />
            <DownloadTextButton text={output} filename="lorem-ipsum.txt" />
          </div>
        </div>
        <textarea
          readOnly
          value={output}
          rows={11}
          aria-label="Generated Lorem Ipsum text"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
        />
      </div>
    </div>
  );
}
