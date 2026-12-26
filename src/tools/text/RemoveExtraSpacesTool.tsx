import { useMemo, useState } from 'react';
import { cleanSpaces, type CleanSpaceOptions } from './textUtils';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from './TextWidgets';

export default function RemoveExtraSpacesTool() {
  const [input, setInput] = useState(
    '   Tools Master   makes    pasted    text   clean.\t\t  \n\n\n\n   Extra    spaces   and   blank  lines   are stripped   immediately.   '
  );
  const [opts, setOpts] = useState<CleanSpaceOptions>({
    tabsToSpaces: true,
    collapseSpaces: true,
    trimLines: true,
    removeBlankLines: false,
    collapseBlankLines: true,
    trimDocument: true,
  });

  const output = useMemo(() => cleanSpaces(input, opts), [input, opts]);
  const savedChars = Math.max(0, input.length - output.length);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-x-5 gap-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        {(
          [
            ['collapseSpaces', 'Collapse multiple spaces'],
            ['tabsToSpaces', 'Convert tabs to spaces'],
            ['trimLines', 'Trim line edges'],
            ['collapseBlankLines', 'Collapse extra blank lines'],
            ['removeBlankLines', 'Remove all blank lines'],
            ['trimDocument', 'Trim start & end'],
          ] as Array<[keyof CleanSpaceOptions, string]>
        ).map(([key, label]) => (
          <label key={key} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={opts[key]}
              onChange={(e) => setOpts({ ...opts, [key]: e.target.checked })}
              className="rounded border-slate-300"
            />
            {label}
          </label>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="res-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Messy Text <span className="text-xs font-normal text-slate-500 tabular-nums">({input.length} chars)</span>
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="res-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            placeholder="Paste text with redundant spaces, tabs, or blank lines..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="res-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Cleaned Text <span className="text-xs font-normal text-slate-500 tabular-nums">({output.length} chars · {savedChars} removed)</span>
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={output} />
              <DownloadTextButton text={output} filename="cleaned-text.txt" />
            </div>
          </div>
          <textarea
            id="res-output"
            value={output}
            readOnly
            rows={10}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
