import { useMemo, useState } from 'react';
import { toSlug, type SlugOptions } from './textUtils';
import { CopyTextButton } from './TextWidgets';

export default function TextToSlugTool() {
  const [input, setInput] = useState('10 Best Free Online PDF & Image Tools for 2026 — No Upload Required!');
  const [opts, setOpts] = useState<SlugOptions>({
    separator: '-',
    lowercase: true,
    removeStopWords: false,
    stripNumbers: false,
    maxLength: 75,
  });

  const slug = useMemo(() => toSlug(input, opts), [input, opts]);

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="slug-input" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
          Title or Headline
        </label>
        <input
          id="slug-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Enter a blog title, product name, or heading..."
          className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <span>Separator:</span>
          <select
            value={opts.separator}
            onChange={(e) => setOpts({ ...opts, separator: e.target.value as '-' | '_' })}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="-">Hyphen (-)</option>
            <option value="_">Underscore (_)</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={opts.lowercase} onChange={(e) => setOpts({ ...opts, lowercase: e.target.checked })} className="rounded border-slate-300" />
          Lowercase
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={opts.removeStopWords} onChange={(e) => setOpts({ ...opts, removeStopWords: e.target.checked })} className="rounded border-slate-300" />
          Remove stop words
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <input type="checkbox" checked={opts.stripNumbers} onChange={(e) => setOpts({ ...opts, stripNumbers: e.target.checked })} className="rounded border-slate-300" />
          Remove numbers
        </label>
        <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
          <span>Max length:</span>
          <input
            type="number"
            min={0}
            max={200}
            value={opts.maxLength}
            onChange={(e) => setOpts({ ...opts, maxLength: Number(e.target.value) || 0 })}
            className="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
      </div>

      <div className="rounded-xl border border-navy-200 bg-navy-50/60 p-5 dark:border-blue-800/70 dark:bg-blue-950/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Generated URL Slug ({slug.length} characters)
          </span>
          <CopyTextButton text={slug} label="Copy Slug" />
        </div>
        <p className="mt-2 break-all font-mono text-base font-semibold text-navy-900 sm:text-lg dark:text-blue-200">
          {slug || 'your-clean-url-slug'}
        </p>
        <p className="mt-2 break-all text-xs text-slate-500 dark:text-slate-400">
          Preview URL: <span className="font-mono">https://example.com/blog/{slug || 'your-clean-url-slug'}/</span>
        </p>
      </div>
    </div>
  );
}
