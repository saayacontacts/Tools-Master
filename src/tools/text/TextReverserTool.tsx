import { useMemo, useState } from 'react';
import { reverseText, type ReverseMode } from './textUtils';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from './TextWidgets';

const MODES: Array<{ value: ReverseMode; label: string; desc: string }> = [
  { value: 'chars', label: 'Reverse Characters', desc: 'Mirror the entire string character by character.' },
  { value: 'words', label: 'Reverse Word Order', desc: 'Keep spelling intact, flip word order per line.' },
  { value: 'lines', label: 'Reverse Line Order', desc: 'Flip the sequence of lines from bottom to top.' },
  { value: 'each-line', label: 'Reverse Each Line', desc: 'Mirror characters inside each line independently.' },
];

export default function TextReverserTool() {
  const [input, setInput] = useState('First line of text\nSecond line of text\nThird line of text');
  const [mode, setMode] = useState<ReverseMode>('chars');

  const output = useMemo(() => reverseText(input, mode), [input, mode]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {MODES.map((m) => (
          <button
            key={m.value}
            type="button"
            onClick={() => setMode(m.value)}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
              mode === m.value
                ? 'border-navy-900 bg-navy-900 text-white dark:border-blue-500 dark:bg-blue-600'
                : 'border-slate-200 bg-white text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="block text-xs font-semibold">{m.label}</span>
            <span className={`mt-0.5 block text-[11px] ${mode === m.value ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>
              {m.desc}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="rev-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Original Text
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="rev-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={8}
            placeholder="Type or paste text to reverse..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="rev-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Reversed Output
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={output} />
              <DownloadTextButton text={output} filename="reversed-text.txt" />
            </div>
          </div>
          <textarea
            id="rev-output"
            value={output}
            readOnly
            rows={8}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
