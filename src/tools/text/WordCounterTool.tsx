import { useMemo, useState } from 'react';
import { StatTile } from '../calculator/CalcWidgets';
import { analyzeText, formatDuration } from './textUtils';
import { ClearTextButton, CopyTextButton, DownloadTextButton } from './TextWidgets';

export default function WordCounterTool() {
  const [text, setText] = useState(
    'Tools Master processes every word directly in your browser. Paste an article, essay, email draft, or script to measure exact word counts, reading time, speaking time, and top repeated keywords.'
  );

  const stats = useMemo(() => analyzeText(text), [text]);

  const summary = `Words: ${stats.words} | Characters: ${stats.characters} (${stats.charactersNoSpaces} without spaces) | Sentences: ${stats.sentences} | Paragraphs: ${stats.paragraphs} | Reading time: ${formatDuration(stats.readingSeconds)} | Speaking time: ${formatDuration(stats.speakingSeconds)}`;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile label="Words" value={stats.words.toLocaleString()} highlight />
        <StatTile label="Characters" value={stats.characters.toLocaleString()} sublabel={`${stats.charactersNoSpaces.toLocaleString()} no spaces`} />
        <StatTile label="Sentences" value={stats.sentences.toLocaleString()} sublabel={`${stats.paragraphs} paragraph${stats.paragraphs === 1 ? '' : 's'}`} />
        <StatTile label="Reading Time" value={formatDuration(stats.readingSeconds)} sublabel={`Speak: ${formatDuration(stats.speakingSeconds)}`} />
      </div>

      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="wc-input" className="text-sm font-medium text-navy-900 dark:text-slate-200">
            Your Text
          </label>
          <div className="flex flex-wrap gap-2">
            <CopyTextButton text={summary} label="Copy Stats" />
            <DownloadTextButton text={text} filename="tools-master-text.txt" />
            <ClearTextButton onClick={() => setText('')} disabled={!text} />
          </div>
        </div>
        <textarea
          id="wc-input"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={10}
          placeholder="Start typing or paste your text here..."
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Document Metrics
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Lines</dt>
              <dd className="font-semibold text-navy-900 tabular-nums dark:text-white">{stats.lines.toLocaleString()}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">UTF-8 Size</dt>
              <dd className="font-semibold text-navy-900 tabular-nums dark:text-white">{stats.bytes.toLocaleString()} bytes</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600 dark:text-slate-400">Average Word Length</dt>
              <dd className="font-semibold text-navy-900 tabular-nums dark:text-white">{stats.avgWordLength.toFixed(1)} chars</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-600 dark:text-slate-400">Longest Word</dt>
              <dd className="truncate font-semibold text-navy-900 dark:text-white">{stats.longestWord || '—'}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Top Keywords (Stop Words Excluded)
          </h3>
          {stats.topKeywords.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Enter text to inspect keyword density.</p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs">
              {stats.topKeywords.map((kw) => (
                <li key={kw.word} className="flex items-center justify-between gap-3">
                  <span className="truncate font-medium text-navy-900 dark:text-slate-200">{kw.word}</span>
                  <span className="shrink-0 text-slate-500 tabular-nums dark:text-slate-400">
                    {kw.count}× · {kw.density.toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
