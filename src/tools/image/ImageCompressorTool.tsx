import JSZip from 'jszip';
import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from '../pdf/PdfProgressBar';
import { downloadBlob, formatBytes, safeBaseName } from '../pdf/pdfUtils';
import { canvasToBlob, extensionForMime, loadImageFromFile } from './imageUtils';

type OutputFormat = 'original' | 'image/jpeg' | 'image/webp' | 'image/png';

interface CompressedResult {
  id: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  origWidth: number;
  origHeight: number;
  outWidth: number;
  outHeight: number;
  blob: Blob;
  previewUrl: string;
}

export default function ImageCompressorTool() {
  const [files, setFiles] = useState<File[]>([]);
  const [quality, setQuality] = useState(0.75);
  const [maxWidth, setMaxWidth] = useState<number>(0);
  const [outputFormat, setOutputFormat] = useState<OutputFormat>('image/jpeg');
  const [results, setResults] = useState<CompressedResult[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const urlsRef = useRef<string[]>([]);

  const revokeUrls = () => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  };

  useEffect(() => {
    return () => revokeUrls();
  }, []);

  const runCompression = async (
    targetFiles: File[],
    targetQuality: number,
    targetMaxWidth: number,
    targetFormat: OutputFormat
  ) => {
    if (targetFiles.length === 0) return;
    setError('');
    setLoading(true);
    revokeUrls();
    setResults([]);

    const out: CompressedResult[] = [];
    const errors: string[] = [];

    for (let i = 0; i < targetFiles.length; i++) {
      const file = targetFiles[i];
      setProgress({ current: i + 1, total: targetFiles.length, label: `Compressing ${file.name}…` });
      try {
        const info = await loadImageFromFile(file);
        try {
          let outW = info.width;
          let outH = info.height;
          if (targetMaxWidth > 0 && info.width > targetMaxWidth) {
            const ratio = targetMaxWidth / info.width;
            outW = Math.round(info.width * ratio);
            outH = Math.round(info.height * ratio);
          }

          const mime =
            targetFormat === 'original'
              ? file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/jpeg'
                ? file.type
                : 'image/jpeg'
              : targetFormat;

          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, outW);
          canvas.height = Math.max(1, outH);
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas context unavailable.');

          if (mime === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(info.img, 0, 0, canvas.width, canvas.height);

          const blob = await canvasToBlob(canvas, mime, mime === 'image/png' ? undefined : targetQuality);
          const previewUrl = URL.createObjectURL(blob);
          urlsRef.current.push(previewUrl);
          canvas.width = 0;
          canvas.height = 0;

          out.push({
            id: `${file.name}-${Date.now()}-${i}`,
            originalName: file.name,
            outputName: `${safeBaseName(file.name)}-compressed.${extensionForMime(mime)}`,
            originalSize: file.size,
            outputSize: blob.size,
            origWidth: info.width,
            origHeight: info.height,
            outWidth: outW,
            outHeight: outH,
            blob,
            previewUrl,
          });
        } finally {
          URL.revokeObjectURL(info.url);
        }
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to compress ${file.name}.`);
      }
    }

    setResults(out);
    if (errors.length > 0) setError(errors.join(' '));
    setProgress(null);
    setLoading(false);
  };

  const handleFilesSelected = async (incoming: File[]) => {
    const valid = incoming.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name));
    if (valid.length === 0) {
      setError('Please select JPG, PNG, or WebP image files.');
      return;
    }
    const next = [...files, ...valid];
    setFiles(next);
    await runCompression(next, quality, maxWidth, outputFormat);
  };

  const handleDownloadZip = async () => {
    if (results.length === 0) return;
    setLoading(true);
    try {
      const zip = new JSZip();
      results.forEach((item, idx) => {
        const name = results.filter((r) => r.outputName === item.outputName).length > 1
          ? `${safeBaseName(item.originalName)}-${idx + 1}.${extensionForMime(item.blob.type)}`
          : item.outputName;
        zip.file(name, item.blob);
      });
      downloadBlob(await zip.generateAsync({ type: 'blob' }), 'tools-master-compressed-images.zip');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    revokeUrls();
    setFiles([]);
    setResults([]);
    setError('');
    setProgress(null);
  };

  const totalOrig = results.reduce((s, r) => s + r.originalSize, 0);
  const totalOut = results.reduce((s, r) => s + r.outputSize, 0);
  const totalSaved = totalOrig > 0 ? Math.round(((totalOrig - totalOut) / totalOrig) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900/50">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
            <label htmlFor="img-comp-q">Quality</label>
            <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
          </div>
          <input
            id="img-comp-q"
            type="range"
            min={0.15}
            max={0.95}
            step={0.05}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="mt-2.5 w-full accent-navy-900 dark:accent-blue-500"
          />
        </div>

        <div>
          <label htmlFor="img-comp-fmt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Output Format
          </label>
          <select
            id="img-comp-fmt"
            value={outputFormat}
            onChange={(e) => setOutputFormat(e.target.value as OutputFormat)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="image/jpeg">JPG (smallest for photos)</option>
            <option value="image/webp">WebP (modern web format)</option>
            <option value="original">Keep Original Format</option>
            <option value="image/png">PNG (lossless; best with max width)</option>
          </select>
        </div>

        <div>
          <label htmlFor="img-comp-maxw" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Max Width (Optional)
          </label>
          <select
            id="img-comp-maxw"
            value={maxWidth}
            onChange={(e) => setMaxWidth(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value={0}>Keep original dimensions</option>
            <option value={1920}>Max 1920 px (Full HD)</option>
            <option value={1280}>Max 1280 px (Web standard)</option>
            <option value={800}>Max 800 px (Email / Blog)</option>
          </select>
        </div>

        {files.length > 0 && (
          <div className="sm:col-span-3">
            <button
              type="button"
              onClick={() => runCompression(files, quality, maxWidth, outputFormat)}
              disabled={loading}
              className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-medium text-white hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600"
            >
              Apply Compression Settings
            </button>
          </div>
        )}
      </div>

      <PdfDropzone
        accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        label={files.length > 0 ? 'Add more images' : 'Drop JPG, PNG, or WebP images to compress'}
        hint="Reduce file size locally via HTML5 Canvas with quality, format, and max-width controls."
        disabled={loading}
        onFilesSelected={handleFilesSelected}
      />

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 dark:border-emerald-900/60 dark:bg-emerald-950/30">
            <p className="text-xs font-medium text-emerald-900 tabular-nums dark:text-emerald-200">
              {totalSaved > 0 ? `Saved ${totalSaved}% overall` : 'Compression complete'} ·{' '}
              {formatBytes(totalOrig)} → {formatBytes(totalOut)}
            </p>
            <div className="flex items-center gap-2">
              {results.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download ZIP
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {results.map((item) => {
              const pct = item.originalSize > 0
                ? Math.round(((item.originalSize - item.outputSize) / item.originalSize) * 100)
                : 0;
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <img
                      src={item.previewUrl}
                      alt={item.outputName}
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-navy-900 dark:text-slate-100">
                        {item.outputName}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {item.outWidth}×{item.outHeight} px · {formatBytes(item.originalSize)} →{' '}
                        {formatBytes(item.outputSize)} ({pct > 0 ? `-${pct}%` : `+${Math.abs(pct)}%`})
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.blob, item.outputName)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-navy-800 dark:bg-blue-600"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
