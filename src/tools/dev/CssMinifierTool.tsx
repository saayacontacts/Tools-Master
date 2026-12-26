import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from '../text/TextWidgets';
import { minifyCss } from './devUtils';

const SAMPLE_CSS = `/* Primary button styling */
.btn-primary {
  background-color: #0f172a;
  color: #ffffff;
  padding: 12px 20px;
  border-radius: 8px;
}

.btn-primary:hover {
  background-color: #1e293b;
}`;

export default function CssMinifierTool() {
  const [input, setInput] = useState(SAMPLE_CSS);
  const [removeComments, setRemoveComments] = useState(true);
  const [removeTrailingSemicolon, setRemoveTrailingSemicolon] = useState(true);

  const output = useMemo(
    () => minifyCss(input, { removeComments, removeTrailingSemicolon }),
    [input, removeComments, removeTrailingSemicolon]
  );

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

      <div className="flex flex-wrap gap-5 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={removeComments} onChange={(e) => setRemoveComments(e.target.checked)} className="rounded border-slate-300" />
          Strip CSS comments
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={removeTrailingSemicolon} onChange={(e) => setRemoveTrailingSemicolon(e.target.checked)} className="rounded border-slate-300" />
          Remove trailing semicolon before &#125;
        </label>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="css-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Source CSS
            </label>
            <ClearTextButton onClick={() => setInput('')} disabled={!input} />
          </div>
          <textarea
            id="css-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="Paste CSS rules here..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label htmlFor="css-output" className="text-sm font-medium text-navy-900 dark:text-slate-200">
              Minified CSS
            </label>
            <div className="flex gap-2">
              <CopyTextButton text={output} />
              <DownloadTextButton text={output} filename="styles.min.css" mimeType="text/css;charset=utf-8" />
            </div>
          </div>
          <textarea
            id="css-output"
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
