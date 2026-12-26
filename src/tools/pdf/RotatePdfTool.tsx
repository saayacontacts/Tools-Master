import { Download, RotateCcw, RotateCw } from 'lucide-react';
import { degrees } from 'pdf-lib';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import {
  downloadBytes,
  formatBytes,
  loadPdfDocument,
  readFileAsBytes,
  renderPdfThumbnails,
  safeBaseName,
  type RenderedThumbnail,
} from './pdfUtils';

export default function RotatePdfTool() {
  const [source, setSource] = useState<{ name: string; size: number; bytes: Uint8Array } | null>(null);
  const [thumbnails, setThumbnails] = useState<RenderedThumbnail[]>([]);
  const [rotations, setRotations] = useState<Record<number, number>>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string } | null>(null);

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
      const thumbs = await renderPdfThumbnails(bytes, 180, (current, total) => {
        setProgress({ current, total, label: `Rendering preview ${current} of ${total}…` });
      });
      setSource({ name: file.name, size: file.size, bytes });
      setThumbnails(thumbs);
      setRotations({});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load PDF.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const rotatePage = (pageNum: number, delta: number) => {
    setResult(null);
    setRotations((prev) => ({
      ...prev,
      [pageNum]: ((prev[pageNum] || 0) + delta + 360) % 360,
    }));
  };

  const rotateAll = (delta: number) => {
    setResult(null);
    setRotations((prev) => {
      const next: Record<number, number> = {};
      for (const thumb of thumbnails) {
        next[thumb.pageNumber] = ((prev[thumb.pageNumber] || 0) + delta + 360) % 360;
      }
      return next;
    });
  };

  const handleSave = async () => {
    if (!source) return;
    setError('');
    setLoading(true);
    try {
      const doc = await loadPdfDocument(source.bytes);
      const pages = doc.getPages();
      pages.forEach((page, index) => {
        const added = rotations[index + 1] || 0;
        if (added !== 0) {
          const currentAngle = page.getRotation().angle;
          page.setRotation(degrees((currentAngle + added) % 360));
        }
      });
      const bytes = await doc.save({ useObjectStreams: true });
      setResult({
        bytes,
        filename: `${safeBaseName(source.name)}-rotated.pdf`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save rotated PDF.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSource(null);
    setThumbnails([]);
    setRotations({});
    setResult(null);
    setError('');
  };

  const modifiedCount = Object.values(rotations).filter((angle) => angle % 360 !== 0).length;

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          label="Drop a PDF file to rotate"
          hint="Preview pages and rotate individual pages or the whole document permanently by 90°, 180°, or 270°."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {thumbnails.length} pages · {formatBytes(source.size)} · {modifiedCount} rotated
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

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => rotateAll(-90)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Rotate All Left 90°
            </button>
            <button
              type="button"
              onClick={() => rotateAll(90)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Rotate All Right 90°
            </button>
            <button
              type="button"
              onClick={() => rotateAll(180)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              Flip All 180°
            </button>
            <button
              type="button"
              onClick={() => {
                setRotations({});
                setResult(null);
              }}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400"
            >
              Reset Angles
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {thumbnails.map((thumb) => {
              const angle = rotations[thumb.pageNumber] || 0;
              return (
                <div
                  key={thumb.pageNumber}
                  className={`rounded-xl border p-2.5 transition-colors ${
                    angle !== 0
                      ? 'border-accent-blue bg-blue-50/40 dark:border-blue-500 dark:bg-blue-950/20'
                      : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                    <img
                      src={thumb.dataUrl}
                      alt={`Page ${thumb.pageNumber}`}
                      className="max-h-full max-w-full rounded object-contain transition-transform duration-200"
                      style={{ transform: `rotate(${angle}deg)` }}
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                      p.{thumb.pageNumber} {angle !== 0 ? `(${angle}°)` : ''}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => rotatePage(thumb.pageNumber, -90)}
                        aria-label={`Rotate page ${thumb.pageNumber} left`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => rotatePage(thumb.pageNumber, 90)}
                        aria-label={`Rotate page ${thumb.pageNumber} right`}
                        className="flex h-7 w-7 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <RotateCw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Saving…' : 'Apply Rotation & Save PDF'}
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Rotated PDF ready
            </p>
            <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {result.filename} · {formatBytes(result.bytes.byteLength)}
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
