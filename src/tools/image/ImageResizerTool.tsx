import { Download, Lock, RotateCcw, Unlock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { downloadBlob, formatBytes, safeBaseName } from '../pdf/pdfUtils';
import { canvasToBlob, extensionForMime, loadImageFromFile, type LoadedImageInfo } from './imageUtils';

export default function ImageResizerTool() {
  const [source, setSource] = useState<LoadedImageInfo | null>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [scalePct, setScalePct] = useState(100);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(0.9);
  const [result, setResult] = useState<{ blob: Blob; url: string; width: number; height: number } | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
      if (result) URL.revokeObjectURL(result.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = async (incoming: File[]) => {
    setError('');
    const file = incoming[0];
    if (!file) return;
    if (source) URL.revokeObjectURL(source.url);
    if (result) URL.revokeObjectURL(result.url);
    setResult(null);

    try {
      const info = await loadImageFromFile(file);
      setSource(info);
      setWidth(info.width);
      setHeight(info.height);
      setScalePct(100);
      if (file.type === 'image/png') setFormat('image/png');
      else if (file.type === 'image/webp') setFormat('image/webp');
      else setFormat('image/jpeg');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleWidthChange = (nextW: number) => {
    const clean = Math.max(1, Math.min(10000, Math.round(nextW) || 1));
    setWidth(clean);
    if (source) {
      setScalePct(Math.round((clean / source.width) * 100));
      if (lockRatio) {
        setHeight(Math.max(1, Math.round((clean * source.height) / source.width)));
      }
    }
    setResult(null);
  };

  const handleHeightChange = (nextH: number) => {
    const clean = Math.max(1, Math.min(10000, Math.round(nextH) || 1));
    setHeight(clean);
    if (source) {
      setScalePct(Math.round((clean / source.height) * 100));
      if (lockRatio) {
        setWidth(Math.max(1, Math.round((clean * source.width) / source.height)));
      }
    }
    setResult(null);
  };

  const handleScaleChange = (pct: number) => {
    setScalePct(pct);
    if (source) {
      setWidth(Math.max(1, Math.round((source.width * pct) / 100)));
      setHeight(Math.max(1, Math.round((source.height * pct) / 100)));
    }
    setResult(null);
  };

  const handleResize = async () => {
    if (!source) return;
    setError('');
    setLoading(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(source.img, 0, 0, width, height);

      const blob = await canvasToBlob(canvas, format, format === 'image/png' ? undefined : quality);
      if (result) URL.revokeObjectURL(result.url);
      setResult({ blob, url: URL.createObjectURL(blob), width, height });
      canvas.width = 0;
      canvas.height = 0;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resize image.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (source) URL.revokeObjectURL(source.url);
    if (result) URL.revokeObjectURL(result.url);
    setSource(null);
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          label="Drop an image to resize"
          hint="Resize to exact pixel dimensions or percentage scales with optional aspect ratio lock."
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Original: {source.width} × {source.height} px · {formatBytes(source.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Change Image
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label htmlFor="res-w" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Width (px)
                  </label>
                  <input
                    id="res-w"
                    type="number"
                    min={1}
                    max={10000}
                    value={width}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setLockRatio((l) => !l)}
                  aria-label={lockRatio ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
                  title={lockRatio ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                  className="mb-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {lockRatio ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                </button>
                <div className="flex-1">
                  <label htmlFor="res-h" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Height (px)
                  </label>
                  <input
                    id="res-h"
                    type="number"
                    min={1}
                    max={10000}
                    value={height}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="res-scale">Scale Percentage</label>
                  <span className="font-mono tabular-nums">{scalePct}%</span>
                </div>
                <input
                  id="res-scale"
                  type="range"
                  min={10}
                  max={200}
                  step={5}
                  value={Math.min(200, Math.max(10, scalePct))}
                  onChange={(e) => handleScaleChange(Number(e.target.value))}
                  className="mt-2 w-full accent-navy-900 dark:accent-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="res-fmt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Format
                  </label>
                  <select
                    id="res-fmt"
                    value={format}
                    onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    <option value="image/jpeg">JPG</option>
                    <option value="image/png">PNG</option>
                    <option value="image/webp">WebP</option>
                  </select>
                </div>
                {format !== 'image/png' && (
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <label htmlFor="res-q">Quality</label>
                      <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
                    </div>
                    <input
                      id="res-q"
                      type="range"
                      min={0.5}
                      max={0.98}
                      step={0.02}
                      value={quality}
                      onChange={(e) => setQuality(Number(e.target.value))}
                      className="mt-3 w-full accent-navy-900 dark:accent-blue-500"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleResize}
                disabled={loading}
                className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600"
              >
                {loading ? 'Resizing…' : `Resize to ${width} × ${height} px`}
              </button>
            </div>

            <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
              <img
                src={result ? result.url : source.url}
                alt="Preview"
                className="max-h-72 max-w-full rounded object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}

      {source && result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Resized image ready
            </p>
            <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {result.width} × {result.height} px · {formatBytes(result.blob.size)}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                result.blob,
                `${safeBaseName(source.name)}-${result.width}x${result.height}.${extensionForMime(format)}`
              )
            }
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
          >
            <Download className="h-4 w-4" />
            Download Image
          </button>
        </div>
      )}
    </div>
  );
}
