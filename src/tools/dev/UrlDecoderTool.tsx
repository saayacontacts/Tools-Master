import { useMemo, useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { ClearTextButton, CopyTextButton } from '../text/TextWidgets';
import { tryParseUrl } from './devUtils';

export default function UrlDecoderTool() {
  const [input, setInput] = useState(
    'https%3A%2F%2Fexample.com%2Fsearch%3Fq%3Dfree%20pdf%20tools%26lang%3Den%23top'
  );
  const [plusAsSpace, setPlusAsSpace] = useState(true);

  const result = useMemo(() => {
    if (!input) return { output: '' };
    try {
      const prepared = plusAsSpace ? input.replace(/\+/g, '%20') : input;
      return { output: decodeURIComponent(prepared) };
    } catch {
      return { output: '', error: 'Malformed percent-encoding sequence (for example an incomplete %2 or stray % symbol).' };
    }
  }, [input, plusAsSpace]);

  const parsed = useMemo(() => (result.output ? tryParseUrl(result.output) : null), [result.output]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={plusAsSpace}
            onChange={(e) => setPlusAsSpace(e.target.checked)}
            className="rounded border-slate-300"
          />
          Decode <code className="font-mono">+</code> as space (application/x-www-form-urlencoded)
        </label>
      </div>

      {result.error && <PdfErrorAlert message={result.error} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="urld-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Encoded URL / String
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="urld-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={7}
            spellCheck={false}
            placeholder="Paste percent-encoded URL or query string..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed break-all text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="urld-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Decoded Output
            </label>
            <CopyTextButton text={result.output} />
          </div>
          <textarea
            id="urld-output"
            value={result.output}
            readOnly
            rows={7}
            spellCheck={false}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed break-all text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>

      {parsed && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111B2E]">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Decoded URL Breakdown
          </h3>
          <dl className="mt-2.5 grid grid-cols-1 gap-2 text-xs font-mono sm:grid-cols-2">
            <div><dt className="font-sans text-slate-500">Protocol</dt><dd className="text-navy-900 dark:text-slate-100">{parsed.protocol}</dd></div>
            <div><dt className="font-sans text-slate-500">Host</dt><dd className="text-navy-900 dark:text-slate-100">{parsed.host}</dd></div>
            <div><dt className="font-sans text-slate-500">Path</dt><dd className="break-all text-navy-900 dark:text-slate-100">{parsed.pathname}</dd></div>
            <div><dt className="font-sans text-slate-500">Hash</dt><dd className="break-all text-navy-900 dark:text-slate-100">{parsed.hash || '—'}</dd></div>
          </dl>
          {parsed.params.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <p className="mb-1.5 text-[11px] font-medium text-slate-500">Query Parameters</p>
              <dl className="space-y-1 text-xs font-mono">
                {parsed.params.map(([k, v], i) => (
                  <div key={`${k}-${i}`} className="flex flex-wrap gap-2">
                    <dt className="font-semibold text-navy-900 dark:text-blue-300">{k}:</dt>
                    <dd className="break-all text-slate-700 dark:text-slate-300">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
