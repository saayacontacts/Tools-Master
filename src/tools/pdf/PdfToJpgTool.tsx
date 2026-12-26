import JSZip from 'jszip';
import { Check, Download, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import {
  downloadBlob,
  formatBytes,
  getPdfJs,
  readFileAsBytes,
  renderPdfThumbnails,
  safeBaseName,
  type RenderedThumbnail,
} from './pdfUtils';

interface ConvertedImage {
  pageNumber: number;
  filename: string;
  blob: Blob;
  dataUrl: string;
}

export default function PdfToJpgTool() {
  const [source, setSource] = useState<{ name: string; size: number; bytes: Uint8Array } | null>(null);
  const [thumbnails, setThumbnails] = useState<RenderedThumbnail[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [scale, setScale] = useState(2);
  const [quality, setQuality] = useState(0.9);
  const [converted, setConverted] = useState<ConvertedImage[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);

  const handleFile = async (incoming: File[]) => {
    setError('');
    setConverted([]);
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
        setProgress({ current, total, label: `Loading preview ${current} of ${total}…` });
      });
      setSource({ name: file.name, size: file.size, bytes });
      setThumbnails(thumbs);
      setSelected(new Set(thumbs.map((t) => t.pageNumber)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF pages.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const togglePage = (pageNum: number) => {
    setConverted([]);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(pageNum)) next.delete(pageNum);
      else next.add(pageNum);
      return next;
    });
  };

  const handleConvert = async () => {
    if (!source || selected.size === 0) {
      setError('Select at least one page to convert.');
      return;
    }
    setError('');
    setConverted([]);
    setLoading(true);

    try {
      const pdfjs = getPdfJs();
      const loadingTask = pdfjs.getDocument({ data: source.bytes.slice() });
      const pdf = await loadingTask.promise;
      const pageList = Array.from(selected).sort((a, b) => a - b);
      const baseName = safeBaseName(source.name);
      const results: ConvertedImage[] = [];

      try {
        for (let i = 0; i < pageList.length; i++) {
          const pageNumber = pageList[i];
          setProgress({
            current: i + 1,
            total: pageList.length,
            label: `Rendering page ${pageNumber} to JPG…`,
          });
          const page = await pdf.getPage(pageNumber);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(viewport.width));
          canvas.height = Math.max(1, Math.round(viewport.height));
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas context unavailable.');

          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport, canvas }).promise;

          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (b) => (b ? resolve(b) : reject(new Error('Failed to encode JPG image.'))),
              'image/jpeg',
              quality
            );
          });

          results.push({
            pageNumber,
            filename: `${baseName}-page-${pageNumber}.jpg`,
            blob,
            dataUrl,
          });
          canvas.width = 0;
          canvas.height = 0;
        }
      } finally {
        await loadingTask.destroy();
      }

      setConverted(results);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF to JPG conversion failed.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const handleDownloadAllZip = async () => {
    if (converted.length === 0) return;
    setLoading(true);
    try {
      const zip = new JSZip();
      for (const item of converted) {
        zip.file(item.filename, item.blob);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const baseName = source ? safeBaseName(source.name) : 'pdf-images';
      downloadBlob(zipBlob, `${baseName}-jpg-images.zip`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSource(null);
    setThumbnails([]);
    setSelected(new Set());
    setConverted([]);
    setError('');
    setProgress(null);
  };

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          label="Drop a PDF to convert to JPG"
          hint="Preview pages, select specific ones, adjust resolution and quality, and download JPGs or a ZIP archive."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {thumbnails.length} pages · {formatBytes(source.size)} · {selected.size} selected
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pdf2jpg-scale"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Output Resolution
              </label>
              <select
                id="pdf2jpg-scale"
                value={scale}
                onChange={(e) => setScale(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value={1}>Standard (1x — fast web preview)</option>
                <option value={1.5}>Medium (1.5x)</option>
                <option value={2}>High (2x — recommended)</option>
                <option value={3}>Extra High (3x — print quality)</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <label htmlFor="pdf2jpg-quality">JPG Quality</label>
                <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
              </div>
              <input
                id="pdf2jpg-quality"
                type="range"
                min={0.6}
                max={0.98}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2.5 w-full accent-navy-900 dark:accent-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setSelected(new Set(thumbnails.map((t) => t.pageNumber)))}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Select All
            </button>
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Clear Selection
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
            {thumbnails.map((thumb) => {
              const isSelected = selected.has(thumb.pageNumber);
              return (
                <button
                  key={thumb.pageNumber}
                  type="button"
                  onClick={() => togglePage(thumb.pageNumber)}
                  className={`group relative overflow-hidden rounded-lg border p-1.5 text-left transition-colors ${
                    isSelected
                      ? 'border-accent-blue bg-blue-50/60 dark:border-blue-500 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-white opacity-70 hover:opacity-100 dark:border-slate-700 dark:bg-slate-900'
                  }`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden rounded bg-white">
                    <img
                      src={thumb.dataUrl}
                      alt={`Page ${thumb.pageNumber} preview`}
                      className="h-full w-full object-contain"
                    />
                    {isSelected && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-accent-blue text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-center text-xs font-medium text-slate-700 tabular-nums dark:text-slate-300">
                    Page {thumb.pageNumber}
                  </p>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleConvert}
            disabled={loading || selected.size === 0}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Converting…' : `Convert ${selected.size} ${selected.size === 1 ? 'Page' : 'Pages'} to JPG`}
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {converted.length > 0 && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              {converted.length} JPG {converted.length === 1 ? 'image' : 'images'} ready
            </p>
            {converted.length > 1 && (
              <button
                type="button"
                onClick={handleDownloadAllZip}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
              >
                <Download className="h-3.5 w-3.5" />
                Download All as ZIP
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {converted.map((item) => (
              <div
                key={item.filename}
                className="rounded-lg border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-slate-900"
              >
                <img
                  src={item.dataUrl}
                  alt={item.filename}
                  className="aspect-[3/4] w-full rounded bg-slate-50 object-contain"
                />
                <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                    p.{item.pageNumber} ({formatBytes(item.blob.size)})
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.blob, item.filename)}
                    className="shrink-0 font-medium text-accent-blue hover:underline dark:text-blue-400"
                  >
                    Save
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
