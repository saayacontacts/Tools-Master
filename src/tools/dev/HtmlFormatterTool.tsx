import { useMemo, useState } from 'react';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { formatHtml, minifyHtml } from './devUtils';

const SAMPLE_HTML = `<div class="card"><h2>Tools Master</h2><p>Fast <strong>browser-side</strong> utilities.</p><ul><li>Private</li><li>Free</li></ul></div>`;

export default function HtmlFormatterTool() {
  const [input, setInput] = useState(SAMPLE_HTML);
  const [mode, setMode] = useState<'beautify' | 'minify'>('beautify');
  const [indentSize, setIndentSize] = useState(2);

  const output = useMemo(
    () => (mode === 'beautify' ? formatHtml(input, indentSize) : minifyHtml(input)),
    [input, mode, indentSize]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('beautify')}
            className={`rounded-lg px-3 py-1.5 font-medium ${
              mode === 'beautify'
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Beautify HTML
          </button>
          <button
            type="button"
            onClick={() => setMode('minify')}
            className={`rounded-lg px-3 py-1.5 font-medium ${
              mode === 'minify'
                ? 'bg-navy-900 text-white dark:bg-blue-600'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Minify HTML
          </button>
        </div>

        {mode === 'beautify' && (
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <span>Indent:</span>
            <select
              value={indentSize}
              onChange={(e) => setIndentSize(Number(e.target.value))}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
              <option value={0}>Tabs</option>
            </select>
          </label>
        )}

        <span className="ml-auto text-slate-500 tabular-nums dark:text-slate-400">
          {input.length.toLocaleString()} → {output.length.toLocaleString()} chars
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="hf-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Raw HTML
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="hf-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={13}
            spellCheck={false}
            placeholder="Paste HTML markup here..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="hf-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              {mode === 'beautify' ? 'Formatted HTML' : 'Minified HTML'}
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={output} />
              <DownloadTextButton text={output} filename={mode === 'beautify' ? 'formatted.html' : 'minified.html'} mimeType="text/html;charset=utf-8" />
            </div>
          </div>
          <textarea
            id="hf-output"
            value={output}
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
