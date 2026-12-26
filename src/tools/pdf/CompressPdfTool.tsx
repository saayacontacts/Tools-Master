import { Download, RotateCcw } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import {
  downloadBytes,
  formatBytes,
  getPdfJs,
  loadPdfDocument,
  readFileAsBytes,
  safeBaseName,
} from './pdfUtils';

type CompressMode = 'structural' | 'raster';

export default function CompressPdfTool() {
  const [source, setSource] = useState<{ name: string; size: number; pageCount: number; bytes: Uint8Array } | null>(null);
  const [mode, setMode] = useState<CompressMode>('structural');
  const [jpegQuality, setJpegQuality] = useState(0.65);
  const [renderScale, setRenderScale] = useState(1.25);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string; modeUsed: CompressMode } | null>(null);

  const handleFile = async (incoming: File[]) => {
    setError('');
    setResult(null);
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
      setSource({ name: file.name, size: file.size, pageCount: doc.getPageCount(), bytes });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    } finally {
      setLoading(false);
    }
  };

  const handleCompress = async () => {
    if (!source) return;
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const baseName = safeBaseName(source.name);

      if (mode === 'structural') {
        setProgress({ current: 1, total: 2, label: 'Optimizing PDF object streams…' });
        const doc = await loadPdfDocument(source.bytes);
        doc.setTitle(doc.getTitle() || '');
        const optimized = await doc.save({ useObjectStreams: true, addDefaultPage: false });
        setProgress({ current: 2, total: 2, label: 'Done' });
        setResult({
          bytes: optimized,
          filename: `${baseName}-optimized.pdf`,
          modeUsed: 'structural',
        });
      } else {
        const pdfjs = getPdfJs();
        const loadingTask = pdfjs.getDocument({ data: source.bytes.slice() });
        const pdf = await loadingTask.promise;
        const outDoc = await PDFDocument.create();

        try {
          for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
            setProgress({
              current: pageNum,
              total: pdf.numPages,
              label: `Compressing page ${pageNum} of ${pdf.numPages}…`,
            });
            const page = await pdf.getPage(pageNum);
            const origViewport = page.getViewport({ scale: 1 });
            const renderViewport = page.getViewport({ scale: renderScale });

            const canvas = document.createElement('canvas');
            canvas.width = Math.max(1, Math.round(renderViewport.width));
            canvas.height = Math.max(1, Math.round(renderViewport.height));
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Canvas context unavailable.');

            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

            const jpgDataUrl = canvas.toDataURL('image/jpeg', jpegQuality);
            const jpgBytes = await fetch(jpgDataUrl).then((r) => r.arrayBuffer());
            const embedded = await outDoc.embedJpg(jpgBytes);
            const newPage = outDoc.addPage([origViewport.width, origViewport.height]);
            newPage.drawImage(embedded, {
              x: 0,
              y: 0,
              width: origViewport.width,
              height: origViewport.height,
            });

            canvas.width = 0;
            canvas.height = 0;
          }
        } finally {
          await loadingTask.destroy();
        }

        const compressedBytes = await outDoc.save({ useObjectStreams: true });
        setResult({
          bytes: compressedBytes,
          filename: `${baseName}-compressed.pdf`,
          modeUsed: 'raster',
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF compression failed.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSource(null);
    setResult(null);
    setError('');
    setProgress(null);
  };

  const savedPercent =
    source && result ? Math.round(((source.size - result.bytes.byteLength) / source.size) * 100) : 0;

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          label="Drop a PDF file to compress"
          hint="Choose lossless structural optimization or image-based compression directly inside your browser."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {source.pageCount} {source.pageCount === 1 ? 'page' : 'pages'} · Original size:{' '}
                {formatBytes(source.size)}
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setMode('structural');
                setResult(null);
              }}
              className={`rounded-xl border p-4 text-left transition-colors ${
                mode === 'structural'
                  ? 'border-navy-900 bg-navy-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <p className="font-display text-sm font-semibold text-navy-900 dark:text-white">
                Lossless Structural Optimize
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Repacks object streams while keeping selectable text and links intact. Best for text PDFs.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('raster');
                setResult(null);
              }}
              className={`rounded-xl border p-4 text-left transition-colors ${
                mode === 'raster'
                  ? 'border-navy-900 bg-navy-50/70 dark:border-blue-500 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900'
              }`}
            >
              <p className="font-display text-sm font-semibold text-navy-900 dark:text-white">
                Strong Image Compression
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Re-renders pages as compressed JPEG images inside PDF. Best for scans; text becomes non-selectable.
              </p>
            </button>
          </div>

          {mode === 'raster' && (
            <div className="grid grid-cols-1 gap-5 rounded-xl border border-slate-200 p-4 sm:grid-cols-2 dark:border-slate-800">
              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="compress-quality">Image Quality</label>
                  <span className="font-mono tabular-nums">{Math.round(jpegQuality * 100)}%</span>
                </div>
                <input
                  id="compress-quality"
                  type="range"
                  min={0.3}
                  max={0.9}
                  step={0.05}
                  value={jpegQuality}
                  onChange={(e) => setJpegQuality(Number(e.target.value))}
                  className="mt-2 w-full accent-navy-900 dark:accent-blue-500"
                />
              </div>

              <div>
                <label
                  htmlFor="compress-scale"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Page Resolution Scale
                </label>
                <select
                  id="compress-scale"
                  value={renderScale}
                  onChange={(e) => setRenderScale(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <option value={1}>Compact (1.0x — smallest file)</option>
                  <option value={1.25}>Balanced (1.25x — recommended)</option>
                  <option value={1.5}>Sharp (1.5x — higher clarity)</option>
                </select>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleCompress}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Compressing…' : 'Compress PDF'}
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {source && result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              {savedPercent > 0
                ? `Reduced file size by ${savedPercent}%`
                : 'Optimization complete (file was already compact)'}
            </p>
            <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {formatBytes(source.size)} → {formatBytes(result.bytes.byteLength)}
              {result.modeUsed === 'structural' ? ' · Text & links preserved' : ' · Rasterized JPEG pages'}
            </p>
            {savedPercent <= 0 && result.modeUsed === 'structural' && (
              <p className="mt-1 text-xs text-emerald-800/90 dark:text-emerald-300/90">
                Try Strong Image Compression if you need a smaller scanned PDF.
              </p>
            )}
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
