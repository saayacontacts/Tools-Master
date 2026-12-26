import { useMemo, useState } from 'react';
import { ClearTextButton, CopyTextButton } from '../text/TextWidgets';
import { tryParseUrl } from './devUtils';

export default function UrlEncoderTool() {
  const [input, setInput] = useState('https://example.com/search?q=free pdf tools & guides&lang=en#top');
  const [mode, setMode] = useState<'component' | 'uri'>('component');

  const output = useMemo(() => {
    if (!input) return '';
    return mode === 'component' ? encodeURIComponent(input) : encodeURI(input);
  }, [input, mode]);

  const parsed = useMemo(() => tryParseUrl(input), [input]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <button
          type="button"
          onClick={() => setMode('component')}
          className={`rounded-lg px-3 py-1.5 font-medium ${
            mode === 'component'
              ? 'bg-navy-900 text-white dark:bg-blue-600'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          encodeURIComponent (Params &amp; Values)
        </button>
        <button
          type="button"
          onClick={() => setMode('uri')}
          className={`rounded-lg px-3 py-1.5 font-medium ${
            mode === 'uri'
              ? 'bg-navy-900 text-white dark:bg-blue-600'
              : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
          }`}
        >
          encodeURI (Full URL)
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="urle-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Plain Text or URL
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="urle-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder="Paste URL or query parameter value..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="urle-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Percent-Encoded Output
            </label>
            <CopyTextButton text={output} />
          </div>
          <textarea
            id="urle-output"
            value={output}
            readOnly
            rows={7}
            spellCheck={false}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed break-all text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>

      {parsed && parsed.params.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111B2E]">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Detected Query Parameters
          </h3>
          <dl className="mt-2.5 divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {parsed.params.map(([k, v], i) => (
              <div key={`${k}-${i}`} className="flex flex-wrap justify-between gap-2 py-2 font-mono">
                <dt className="font-semibold text-navy-900 dark:text-blue-300">{k}</dt>
                <dd className="break-all text-slate-600 dark:text-slate-300">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </div>
  );
}
