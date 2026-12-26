import { useMemo, useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { findAndReplace } from './textUtils';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from './TextWidgets';

export default function FindAndReplaceTool() {
  const [input, setInput] = useState(
    'Draft v1 is ready for review. Please update Draft v1 notes before sharing Draft v1 with the team.'
  );
  const [find, setFind] = useState('Draft v1');
  const [replace, setReplace] = useState('Final v2');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);

  const result = useMemo(
    () => findAndReplace(input, find, replace, { caseSensitive, wholeWord, useRegex }),
    [input, find, replace, caseSensitive, wholeWord, useRegex]
  );

  const applyToInput = () => {
    if (!result.error && result.count > 0) {
      setInput(result.output);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="far-find" className="block text-xs font-medium text-navy-900 dark:text-slate-200">
            Find
          </label>
          <input
            id="far-find"
            type="text"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder={useRegex ? 'e.g. \\b\\d{4}\\b' : 'Text to search for...'}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="far-replace" className="block text-xs font-medium text-navy-900 dark:text-slate-200">
            Replace With
          </label>
          <input
            id="far-replace"
            type="text"
            value={replace}
            onChange={(e) => setReplace(e.target.value)}
            placeholder={useRegex ? 'Supports $1, $2, $&' : 'Replacement text...'}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-xs text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={caseSensitive} onChange={(e) => setCaseSensitive(e.target.checked)} className="rounded border-slate-300" />
            Case sensitive
          </label>
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={wholeWord} onChange={(e) => setWholeWord(e.target.checked)} className="rounded border-slate-300" />
            Whole word only
          </label>
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={useRegex} onChange={(e) => setUseRegex(e.target.checked)} className="rounded border-slate-300" />
            Regular expression (Regex)
          </label>
        </div>
        <span className="font-semibold text-navy-900 tabular-nums dark:text-blue-300">
          {result.count.toLocaleString()} {result.count === 1 ? 'match' : 'matches'} found
        </span>
      </div>

      {result.error && <PdfErrorAlert message={`Invalid pattern: ${result.error}`} />}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="far-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Source Text
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="far-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="far-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Preview Result
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={applyToInput}
                disabled={Boolean(result.error) || result.count === 0}
                className="min-h-[38px] rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Apply to Source
              </button>
              <CopyTextButton text={result.output} />
              <DownloadTextButton text={result.output} filename="replaced-text.txt" />
            </div>
          </div>
          <textarea
            id="far-output"
            value={result.output}
            readOnly
            rows={10}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
