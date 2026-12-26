import { useMemo, useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { decodeBase64Utf8 } from './devUtils';

export default function Base64DecoderTool() {
  const [input, setInput] = useState(
    'VG9vbFNhdGhpIOKAlCAxMDAlIGJyb3dzZXItc2lkZSBVVEYtOCBCYXNlNjQgZGVjb2Rpbmch'
  );

  const result = useMemo(() => decodeBase64Utf8(input), [input]);

  return (
    <div className="space-y-5">
      {result.error && <PdfErrorAlert message={result.error} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="b64d-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Base64 String (Standard or URL-safe)
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="b64d-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={9}
            spellCheck={false}
            placeholder="Paste Base64 encoded string here..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed break-all text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="b64d-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Decoded UTF-8 Text{' '}
              {result.bytes > 0 && (
                <span className="text-xs font-normal text-slate-500 tabular-nums">({result.bytes.toLocaleString()} bytes)</span>
              )}
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={result.output} />
              <DownloadTextButton text={result.output} filename="decoded-text.txt" />
            </div>
          </div>
          <textarea
            id="b64d-output"
            value={result.output}
            readOnly
            rows={9}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
