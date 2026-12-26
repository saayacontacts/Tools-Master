import { useMemo, useState } from 'react';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { encodeBase64Utf8 } from './devUtils';

export default function Base64EncoderTool() {
  const [input, setInput] = useState('Tools Master — 100% browser-side UTF-8 Base64 encoding!');
  const [urlSafe, setUrlSafe] = useState(false);
  const [omitPadding, setOmitPadding] = useState(false);

  const output = useMemo(
    () => (input ? encodeBase64Utf8(input, { urlSafe, omitPadding }) : ''),
    [input, urlSafe, omitPadding]
  );

  const utf8Bytes = new TextEncoder().encode(input).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={urlSafe} onChange={(e) => setUrlSafe(e.target.checked)} className="rounded border-slate-300" />
          URL-safe Base64 (replace + / with - _)
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={omitPadding} onChange={(e) => setOmitPadding(e.target.checked)} className="rounded border-slate-300" />
          Omit trailing = padding
        </label>
        <span className="ml-auto text-slate-500 tabular-nums dark:text-slate-400">
          {utf8Bytes.toLocaleString()} B → {output.length.toLocaleString()} chars
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="b64e-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Plain Text (UTF-8)
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="b64e-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={9}
            placeholder="Enter plain text, JSON, or Unicode characters..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="b64e-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Base64 Output
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={output} />
              <DownloadTextButton text={output} filename="encoded-base64.txt" />
            </div>
          </div>
          <textarea
            id="b64e-output"
            value={output}
            readOnly
            rows={9}
            spellCheck={false}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed break-all text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
