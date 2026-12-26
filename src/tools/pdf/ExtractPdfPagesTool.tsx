import { Check, Download, RotateCcw } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import {
  downloadBytes,
  formatBytes,
  indicesToRangeText,
  loadPdfDocument,
  parsePageSelection,
  readFileAsBytes,
  renderPdfThumbnails,
  safeBaseName,
  type RenderedThumbnail,
} from './pdfUtils';

export default function ExtractPdfPagesTool() {
  const [source, setSource] = useState<{ name: string; size: number; bytes: Uint8Array } | null>(null);
  const [thumbnails, setThumbnails] = useState<RenderedThumbnail[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [rangeInput, setRangeInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string; pageCount: number } | null>(null);

  const handleFile = async (incoming: File[]) => {
    setError('');
    setResult(null);
    setThumbnails([]);
    const file = incoming[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }

    setLoading(true);
    try {
      const bytes = await readFileAsBytes(file);
      const thumbs = await renderPdfThumbnails(bytes, 160, (current, total) => {
        setProgress({ current, total, label: `Loading page ${current} of ${total}…` });
      });
      setSource({ name: file.name, size: file.size, bytes });
      setThumbnails(thumbs);
      const initial = new Set<number>([0]);
      setSelected(initial);
      setRangeInput('1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const toggleIndex = (idx: number) => {
    setResult(null);
    setError('');
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      setRangeInput(indicesToRangeText(Array.from(next)));
      return next;
    });
  };

  const applyRangeText = (value: string) => {
    setRangeInput(value);
    setResult(null);
    if (!value.trim() || thumbnails.length === 0) {
      setSelected(new Set());
      return;
    }
    const parsed = parsePageSelection(value, thumbnails.length);
    if (!parsed.error) {
      setError('');
      setSelected(new Set(parsed.indices));
    }
  };

  const handleExtract = async () => {
    if (!source) return;
    const parsed = parsePageSelection(rangeInput, thumbnails.length);
    if (parsed.error || parsed.indices.length === 0) {
      setError(parsed.error || 'Select at least one page to extract.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      const baseDoc = await loadPdfDocument(source.bytes);
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(baseDoc, parsed.indices);
      copied.forEach((p) => outDoc.addPage(p));
      const outBytes = await outDoc.save({ useObjectStreams: true });
      setResult({
        bytes: outBytes,
        filename: `${safeBaseName(source.name)}-extracted.pdf`,
        pageCount: parsed.indices.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract pages.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSource(null);
    setThumbnails([]);
    setSelected(new Set());
    setRangeInput('');
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          label="Drop a PDF to extract pages"
          hint="Click page thumbnails or enter ranges like 1-3, 5, 8 to build a standalone PDF."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {thumbnails.length} total pages · {formatBytes(source.size)} · {selected.size} selected
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Change File
            </button>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label htmlFor="extract-range" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Pages to Extract (e.g., 1-3, 5)
              </label>
              <input
                id="extract-range"
                type="text"
                value={rangeInput}
                onChange={(e) => applyRangeText(e.target.value)}
                placeholder="1-3, 5"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  const all = thumbnails.map((_, i) => i);
                  setSelected(new Set(all));
                  setRangeInput(indicesToRangeText(all));
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                All
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelected(new Set());
                  setRangeInput('');
                }}
                className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                None
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {thumbnails.map((thumb, idx) => {
              const isSelected = selected.has(idx);
              return (
                <button
                  key={thumb.pageNumber}
                  type="button"
                  onClick={() => toggleIndex(idx)}
                  className={`relative rounded-lg border p-1.5 transition-colors ${
                    isSelected
                      ? 'border-accent-blue bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white opacity-70 hover:opacity-100 dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div className="relative aspect-[3/4] overflow-hidden rounded bg-white">
                    <img src={thumb.dataUrl} alt={`Page ${thumb.pageNumber}`} className="h-full w-full object-contain" />
                    {isSelected && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent-blue text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <span className="mt-1 block text-center text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                    Page {thumb.pageNumber}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleExtract}
            disabled={loading || selected.size === 0}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Extracting…' : `Extract ${selected.size} ${selected.size === 1 ? 'Page' : 'Pages'}`}
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Extracted PDF ready
            </p>
            <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {result.filename} · {result.pageCount} {result.pageCount === 1 ? 'page' : 'pages'} ·{' '}
              {formatBytes(result.bytes.byteLength)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, result.filename)}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
