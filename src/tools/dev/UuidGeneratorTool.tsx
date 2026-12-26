import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { generateUuidBatch } from './devUtils';

export default function UuidGeneratorTool() {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [noHyphens, setNoHyphens] = useState(false);
  const [braces, setBraces] = useState(false);
  const [prefix, setPrefix] = useState('');
  const [uuids, setUuids] = useState<string[]>([]);

  const regenerate = useCallback(() => {
    setUuids(generateUuidBatch(count, { uppercase, noHyphens, braces, prefix }));
  }, [count, uppercase, noHyphens, braces, prefix]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const output = uuids.join('\n');

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-900/50">
        <div>
          <label htmlFor="uuid-count" className="block text-xs font-medium text-navy-900 dark:text-slate-200">
            Quantity (1–500)
          </label>
          <input
            id="uuid-count"
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="uuid-prefix" className="block text-xs font-medium text-navy-900 dark:text-slate-200">
            Optional Prefix
          </label>
          <input
            id="uuid-prefix"
            type="text"
            value={prefix}
            onChange={(e) => setPrefix(e.target.value)}
            placeholder="e.g. usr_"
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div className="flex flex-col justify-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} className="rounded border-slate-300" />
            UPPERCASE
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={noHyphens} onChange={(e) => setNoHyphens(e.target.checked)} className="rounded border-slate-300" />
            Remove hyphens
          </label>
        </div>
        <div className="flex flex-col justify-center gap-2 text-xs text-slate-700 dark:text-slate-300">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={braces} onChange={(e) => setBraces(e.target.checked)} className="rounded border-slate-300" />
            Wrap in &#123;braces&#125;
          </label>
          <button
            type="button"
            onClick={regenerate}
            className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Generate New UUIDs
          </button>
        </div>
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
            Generated {uuids.length.toLocaleString()} RFC 4122 UUID v4 value{uuids.length === 1 ? '' : 's'} via Web Crypto API
          </span>
          <div className="flex gap-2">
            <CopyTextButton text={output} label="Copy All" />
            <DownloadTextButton text={output} filename="uuids-v4.txt" />
          </div>
        </div>
        <textarea
          readOnly
          value={output}
          rows={Math.min(14, Math.max(5, uuids.length + 1))}
          aria-label="Generated UUID v4 list"
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs leading-relaxed text-navy-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-blue-200"
        />
      </div>
    </div>
  );
}
