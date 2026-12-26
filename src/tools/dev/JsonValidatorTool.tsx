import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { ClearTextButton } from '../text/TextWidgets';
import { validateJson } from './devUtils';

export default function JsonValidatorTool() {
  const [input, setInput] = useState(
    '{\n  "name": "Tools Master",\n  "free": true,\n  "toolsCount": 100\n}'
  );

  const result = useMemo(() => validateJson(input), [input]);

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label htmlFor="jv-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
            JSON Payload to Validate (RFC 8259)
          </label>
          <ClearTextButton onClick={() => setInput('')} disabled={!input} />
        </div>
        <textarea
          id="jv-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={11}
          spellCheck={false}
          placeholder="Paste JSON here to check syntax strictly..."
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      {!result.empty && result.valid && result.stats && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/40 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="font-semibold">Valid JSON</p>
              <p className="mt-0.5 text-xs opacity-90">
                Syntax complies with RFC 8259. Root value type is <span className="font-mono font-semibold">{result.stats.rootType}</span>.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Object Keys" value={result.stats.keys.toLocaleString()} />
            <StatTile label="Objects / Arrays" value={`${result.stats.objects} / ${result.stats.arrays}`} />
            <StatTile label="Max Depth" value={result.stats.maxDepth.toString()} />
            <StatTile label="UTF-8 Size" value={`${result.stats.bytes.toLocaleString()} B`} />
          </div>
        </div>
      )}

      {!result.empty && !result.valid && result.error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-sm text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
          <div>
            <p className="font-semibold">Invalid JSON</p>
            <p className="mt-1 font-mono text-xs">{result.error.message}</p>
            {(result.error.line || result.error.position !== undefined) && (
              <p className="mt-1 text-xs opacity-90 tabular-nums">
                {result.error.line ? `Line ${result.error.line}, Column ${result.error.column ?? 1}` : ''}
                {result.error.position !== undefined ? ` (character offset ${result.error.position})` : ''}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
