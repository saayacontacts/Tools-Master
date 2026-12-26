import { ArrowDown, ArrowUp, Download, RotateCcw, Trash2 } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import {
  downloadBytes,
  formatBytes,
  loadPdfDocument,
  readFileAsBytes,
} from './pdfUtils';

interface QueuedPdf {
  id: string;
  name: string;
  size: number;
  pageCount: number;
  bytes: Uint8Array;
}

export default function MergePdfTool() {
  const [files, setFiles] = useState<QueuedPdf[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; pageCount: number; filename: string } | null>(null);

  const handleFilesSelected = async (incoming: File[]) => {
    setError('');
    setResult(null);
    const pdfOnly = incoming.filter((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'));
    if (pdfOnly.length === 0) {
      setError('Please select valid PDF files (.pdf).');
      return;
    }

    setLoading(true);
    const loaded: QueuedPdf[] = [];
    const errors: string[] = [];

    for (let i = 0; i < pdfOnly.length; i++) {
      const file = pdfOnly[i];
      setProgress({ current: i + 1, total: pdfOnly.length, label: `Inspecting ${file.name}…` });
      try {
        const bytes = await readFileAsBytes(file);
        const doc = await loadPdfDocument(bytes);
        loaded.push({
          id: `${file.name}-${file.size}-${Date.now()}-${i}`,
          name: file.name,
          size: file.size,
          pageCount: doc.getPageCount(),
          bytes,
        });
      } catch (err) {
        errors.push(`${file.name}: ${err instanceof Error ? err.message : 'Could not read PDF.'}`);
      }
    }

    if (loaded.length > 0) {
      setFiles((prev) => [...prev, ...loaded]);
    }
    if (errors.length > 0) {
      setError(errors.join(' '));
    }
    setProgress(null);
    setLoading(false);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    setResult(null);
    setFiles((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setResult(null);
    setFiles((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setError('Add at least two PDF files to merge.');
      return;
    }
    setError('');
    setLoading(true);
    setResult(null);

    try {
      const mergedPdf = await PDFDocument.create();
      let totalPages = 0;

      for (let i = 0; i < files.length; i++) {
        const item = files[i];
        setProgress({ current: i + 1, total: files.length, label: `Merging ${item.name}…` });
        const sourceDoc = await loadPdfDocument(item.bytes);
        const copiedPages = await mergedPdf.copyPages(sourceDoc, sourceDoc.getPageIndices());
        for (const page of copiedPages) {
          mergedPdf.addPage(page);
          totalPages++;
        }
      }

      const mergedBytes = await mergedPdf.save({ useObjectStreams: true });
      setResult({
        bytes: mergedBytes,
        pageCount: totalPages,
        filename: 'tools-master-merged.pdf',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to merge PDF files.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setError('');
    setResult(null);
    setProgress(null);
  };

  const totalPages = files.reduce((sum, f) => sum + f.pageCount, 0);
  const totalSize = files.reduce((sum, f) => sum + f.size, 0);

  return (
    <div className="space-y-6">
      <PdfDropzone
        multiple
        label={files.length > 0 ? 'Add more PDF files' : 'Drop PDF files to merge'}
        hint="Select two or more PDF documents. Reorder them before combining locally with PDF-lib."
        disabled={loading}
        onFilesSelected={handleFilesSelected}
      />

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums">
              {files.length} {files.length === 1 ? 'file' : 'files'} · {totalPages} total pages ·{' '}
              {formatBytes(totalSize)}
            </span>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All
            </button>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {files.map((item, idx) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-navy-900 dark:text-slate-100">
                    {idx + 1}. {item.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(item.size)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0 || loading}
                    aria-label={`Move ${item.name} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === files.length - 1 || loading}
                    aria-label={`Move ${item.name} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={loading}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 disabled:opacity-40 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleMerge}
              disabled={files.length < 2 || loading}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              {loading ? 'Merging…' : `Merge ${files.length} PDFs`}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Merged PDF ready
            </p>
            <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {result.filename} · {result.pageCount} pages · {formatBytes(result.bytes.byteLength)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, result.filename)}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
