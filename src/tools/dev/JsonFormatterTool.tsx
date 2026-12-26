import { useMemo, useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { formatJson } from './devUtils';

const SAMPLE_JSON = `{"project":"Tools Master","version":1,"privacy":{"uploads":false,"browserOnly":true},"categories":["PDF","Image","Calculator","Text","Developer"]}`;

export default function JsonFormatterTool() {
  const [input, setInput] = useState(SAMPLE_JSON);
  const [indent, setIndent] = useState<number | '\t'>(2);
  const [sortKeys, setSortKeys] = useState(false);

  const result = useMemo(() => formatJson(input, indent, sortKeys), [input, indent, sortKeys]);

  const errorText = result.error
    ? `JSON Error${result.error.line ? ` (line ${result.error.line}, column ${result.error.column ?? 1})` : ''}: ${result.error.message}`
    : '';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <span>Indent:</span>
          <select
            value={indent === '\t' ? 'tab' : String(indent)}
            onChange={(e) => {
              const v = e.target.value;
              setIndent(v === 'tab' ? '\t' : Number(v));
            }}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="2">2 spaces</option>
            <option value="4">4 spaces</option>
            <option value="tab">Tabs</option>
            <option value="0">Minify (0 spaces)</option>
          </select>
        </div>

        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={sortKeys}
            onChange={(e) => setSortKeys(e.target.checked)}
            className="rounded border-slate-300"
          />
          Sort object keys A–Z
        </label>

        {result.stats && (
          <span className="ml-auto text-slate-600 tabular-nums dark:text-slate-400">
            {result.stats.rootType} · {result.stats.keys} keys · depth {result.stats.maxDepth} · {result.stats.bytes.toLocaleString()} B
          </span>
        )}
      </div>

      {errorText && <PdfErrorAlert message={errorText} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="jf-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Input JSON
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setInput(SAMPLE_JSON)}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Load Sample
              </button>
              <ClearTextButton onClick={() => setInput('')} disabled={!input} />
            </div>
          </div>
          <textarea
            id="jf-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={13}
            spellCheck={false}
            placeholder='{"key": "value"}'
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="jf-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Formatted Output
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={result.output} />
              <DownloadTextButton
                text={result.output}
                filename="formatted.json"
                mimeType="application/json;charset=utf-8"
              />
            </div>
          </div>
          <textarea
            id="jf-output"
            value={result.output}
            readOnly
            rows={13}
            spellCheck={false}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
