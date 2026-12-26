import { useState } from 'react';
import { convertCase, type CaseMode } from './textUtils';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from './TextWidgets';

const CASE_BUTTONS: Array<{ mode: CaseMode; label: string; sample: string }> = [
  { mode: 'upper', label: 'UPPERCASE', sample: 'HELLO WORLD' },
  { mode: 'lower', label: 'lowercase', sample: 'hello world' },
  { mode: 'title', label: 'Title Case', sample: 'Hello World' },
  { mode: 'sentence', label: 'Sentence case', sample: 'Hello world.' },
  { mode: 'camel', label: 'camelCase', sample: 'helloWorld' },
  { mode: 'pascal', label: 'PascalCase', sample: 'HelloWorld' },
  { mode: 'snake', label: 'snake_case', sample: 'hello_world' },
  { mode: 'kebab', label: 'kebab-case', sample: 'hello-world' },
  { mode: 'constant', label: 'CONSTANT_CASE', sample: 'HELLO_WORLD' },
  { mode: 'alternating', label: 'aLtErNaTiNg', sample: 'hElLo WoRlD' },
  { mode: 'inverse', label: 'iNVERSE cASE', sample: 'hELLO wORLD' },
];

export default function CaseConverterTool() {
  const [text, setText] = useState(
    'build clean online tools with Tools Master. convert any headline or variable name in one click!'
  );
  const [lastMode, setLastMode] = useState<CaseMode | null>(null);

  const applyMode = (mode: CaseMode) => {
    setText((prev) => convertCase(prev, mode));
    setLastMode(mode);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="case-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
            Input / Converted Text
          </label>
          <div className="flex flex-wrap gap-2">
            <CopyTextButton text={text} />
            <DownloadTextButton text={text} filename="converted-text.txt" />
            <ClearTextButton onClick={() => { setText(''); setLastMode(null); }} disabled={!text} />
          </div>
        </div>
        <textarea
          id="case-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="Paste or type text here, then click any case format below..."
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
        <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
          {text.length.toLocaleString()} characters · {text.trim() ? text.trim().split(/\s+/).length.toLocaleString() : 0} words
          {lastMode ? ` · Last applied: ${CASE_BUTTONS.find((b) => b.mode === lastMode)?.label}` : ''}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
        {CASE_BUTTONS.map((btn) => (
          <button
            key={btn.mode}
            type="button"
            onClick={() => applyMode(btn.mode)}
            className={`rounded-xl border px-3 py-2.5 text-left transition-colors ${
              lastMode === btn.mode
                ? 'border-navy-900 bg-navy-900 text-white dark:border-blue-500 dark:bg-blue-600'
                : 'border-slate-200 bg-white text-navy-900 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="block text-xs font-semibold">{btn.label}</span>
            <span
              className={`mt-0.5 block text-[11px] font-mono ${
                lastMode === btn.mode ? 'text-slate-200' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {btn.sample}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
