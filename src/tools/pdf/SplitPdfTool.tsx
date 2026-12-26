import JSZip from 'jszip';
import { Download, RotateCcw } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import {
  downloadBlob,
  downloadBytes,
  formatBytes,
  loadPdfDocument,
  parseSplitGroups,
  readFileAsBytes,
  safeBaseName,
} from './pdfUtils';

type SplitMode = 'single' | 'ranges' | 'fixed';

interface SplitOutput {
  filename: string;
  bytes: Uint8Array;
  pageCount: number;
}

export default function SplitPdfTool() {
  const [source, setSource] = useState<{ name: string; size: number; pageCount: number; bytes: Uint8Array } | null>(null);
  const [mode, setMode] = useState<SplitMode>('single');
  const [rangesInput, setRangesInput] = useState('1-2, 3-4');
  const [chunkSize, setChunkSize] = useState(2);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [outputs, setOutputs] = useState<SplitOutput[]>([]);

  const handleFile = async (incoming: File[]) => {
    setError('');
    setOutputs([]);
    const file = incoming[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }

    setLoading(true);
    try {
      const bytes = await readFileAsBytes(file);
      const doc = await loadPdfDocument(bytes);
      const pageCount = doc.getPageCount();
      setSource({ name: file.name, size: file.size, pageCount, bytes });
      setRangesInput(pageCount > 2 ? `1-${Math.ceil(pageCount / 2)}, ${Math.ceil(pageCount / 2) + 1}-${pageCount}` : '1');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    } finally {
      setLoading(false);
    }
  };

  const handleSplit = async () => {
    if (!source) return;
    setError('');
    setOutputs([]);

    let groups: { label: string; indices: number[] }[] = [];
    if (mode === 'single') {
      for (let i = 0; i < source.pageCount; i++) {
        groups.push({ label: `page-${i + 1}`, indices: [i] });
      }
    } else if (mode === 'fixed') {
      const size = Math.max(1, Math.floor(chunkSize));
      if (!Number.isFinite(size) || size < 1) {
        setError('Pages per file must be at least 1.');
        return;
      }
      for (let i = 0; i < source.pageCount; i += size) {
        const end = Math.min(source.pageCount, i + size);
        const indices: number[] = [];
        for (let p = i; p < end; p++) indices.push(p);
        groups.push({ label: `pages-${i + 1}-${end}`, indices });
      }
    } else {
      const parsed = parseSplitGroups(rangesInput, source.pageCount);
      if (parsed.error) {
        setError(parsed.error);
        return;
      }
      groups = parsed.groups;
    }

    setLoading(true);
    try {
      const baseDoc = await loadPdfDocument(source.bytes);
      const baseName = safeBaseName(source.name);
      const generated: SplitOutput[] = [];

      for (let i = 0; i < groups.length; i++) {
        const group = groups[i];
        setProgress({ current: i + 1, total: groups.length, label: `Creating ${group.label}.pdf…` });
        const partDoc = await PDFDocument.create();
        const pages = await partDoc.copyPages(baseDoc, group.indices);
        pages.forEach((p) => partDoc.addPage(p));
        const partBytes = await partDoc.save({ useObjectStreams: true });
        generated.push({
          filename: `${baseName}-${group.label}.pdf`,
          bytes: partBytes,
          pageCount: group.indices.length,
        });
      }

      setOutputs(generated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to split PDF.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const handleDownloadZip = async () => {
    if (outputs.length === 0) return;
    setLoading(true);
    try {
      const zip = new JSZip();
      for (const item of outputs) {
        zip.file(item.filename, item.bytes);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const baseName = source ? safeBaseName(source.name) : 'split-pdf';
      downloadBlob(zipBlob, `${baseName}-split.zip`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSource(null);
    setOutputs([]);
    setError('');
    setProgress(null);
  };

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          label="Drop a PDF file to split"
          hint="Split by individual pages, custom page ranges, or fixed page chunks using local processing."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {source.pageCount} {source.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(source.size)}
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

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'single', label: 'Every Page Separately' },
                { id: 'ranges', label: 'Custom Page Ranges' },
                { id: 'fixed', label: 'Fixed Pages per File' },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => {
                  setMode(option.id);
                  setOutputs([]);
                  setError('');
                }}
                className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                  mode === option.id
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          {mode === 'ranges' && (
            <div>
              <label
                htmlFor="split-ranges"
                className="block text-sm font-medium text-navy-900 dark:text-slate-200"
              >
                Page Ranges (comma-separated, 1–{source.pageCount})
              </label>
              <input
                id="split-ranges"
                type="text"
                value={rangesInput}
                onChange={(e) => setRangesInput(e.target.value)}
                placeholder="e.g., 1-2, 3-5, 6"
                className="mt-1.5 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          {mode === 'fixed' && (
            <div>
              <label
                htmlFor="split-chunk"
                className="block text-sm font-medium text-navy-900 dark:text-slate-200"
              >
                Pages per Output File
              </label>
              <input
                id="split-chunk"
                type="number"
                min={1}
                max={source.pageCount}
                value={chunkSize}
                onChange={(e) => setChunkSize(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 w-32 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm tabular-nums text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleSplit}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Splitting…' : 'Split PDF'}
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {outputs.length > 0 && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Created {outputs.length} PDF {outputs.length === 1 ? 'file' : 'files'}
            </p>
            {outputs.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadZip}
                disabled={loading}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
              >
                <Download className="h-3.5 w-3.5" />
                Download All as ZIP
              </button>
            )}
          </div>

          <ul className="max-h-64 divide-y divide-emerald-200/70 overflow-y-auto rounded-lg border border-emerald-200/70 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {outputs.map((item) => (
              <li key={item.filename} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                  {item.filename}
                </span>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-slate-500 tabular-nums dark:text-slate-400">
                    {item.pageCount}p · {formatBytes(item.bytes.byteLength)}
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadBytes(item.bytes, item.filename)}
                    className="font-medium text-accent-blue hover:underline dark:text-blue-400"
                  >
                    Download
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
