import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { minifyJs } from './devUtils';

const SAMPLE_JS = `// Calculate discounted total price
function getFinalPrice(price, discountPct) {
  /* Guard against invalid percentages */
  const safeDiscount = Math.min(100, Math.max(0, discountPct));
  return Number((price * (1 - safeDiscount / 100)).toFixed(2));
}

console.log("Final:", getFinalPrice(1200, 15));`;

export default function JsMinifierTool() {
  const [input, setInput] = useState(SAMPLE_JS);
  const [preserveNewlines, setPreserveNewlines] = useState(false);

  const output = useMemo(() => minifyJs(input, { preserveNewlines }), [input, preserveNewlines]);

  const origBytes = new TextEncoder().encode(input).length;
  const minBytes = new TextEncoder().encode(output).length;
  const savedPct = origBytes > 0 ? Math.max(0, ((origBytes - minBytes) / origBytes) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Original Size" value={`${origBytes.toLocaleString()} B`} />
        <StatTile label="Minified Size" value={`${minBytes.toLocaleString()} B`} highlight />
        <StatTile label="Size Saved" value={`${savedPct.toFixed(1)}%`} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={preserveNewlines}
            onChange={(e) => setPreserveNewlines(e.target.checked)}
            className="rounded border-slate-300"
          />
          Preserve line breaks (safer for code without semicolons)
        </label>
        <span className="text-slate-500 dark:text-slate-400">
          Strings &amp; template literals are preserved verbatim.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="js-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Source JavaScript
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="js-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste JavaScript code here..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="js-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Minified JavaScript
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={output} />
              <DownloadTextButton text={output} filename="script.min.js" mimeType="application/javascript;charset=utf-8" />
            </div>
          </div>
          <textarea
            id="js-output"
            value={output}
            readOnly
            rows={12}
            spellCheck={false}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100"
          />
        </div>
      </div>
    </div>
  );
}
