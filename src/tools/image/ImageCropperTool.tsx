import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { downloadBlob, formatBytes, safeBaseName } from '../pdf/pdfUtils';
import { canvasToBlob, extensionForMime, loadImageFromFile, type LoadedImageInfo } from './imageUtils';

interface CropPreset {
  id: string;
  label: string;
  ratio: number | null;
}

const PRESETS: CropPreset[] = [
  { id: 'free', label: 'Freeform', ratio: null },
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '4:5', label: '4:5 Portrait', ratio: 4 / 5 },
  { id: '9:16', label: '9:16 Story', ratio: 9 / 16 },
];

export default function ImageCropperTool() {
  const [source, setSource] = useState<LoadedImageInfo | null>(null);
  const [presetId, setPresetId] = useState('free');
  const [cropX, setCropX] = useState(0);
  const [cropY, setCropY] = useState(0);
  const [cropW, setCropW] = useState(100);
  const [cropH, setCropH] = useState(100);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [result, setResult] = useState<{ blob: Blob; url: string; width: number; height: number } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
      if (result) URL.revokeObjectURL(result.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyRatio = (imgW: number, imgH: number, ratio: number | null) => {
    if (!ratio) {
      setCropX(Math.round(imgW * 0.1));
      setCropY(Math.round(imgH * 0.1));
      setCropW(Math.round(imgW * 0.8));
      setCropH(Math.round(imgH * 0.8));
      return;
    }
    let w = imgW;
    let h = Math.round(w / ratio);
    if (h > imgH) {
      h = imgH;
      w = Math.round(h * ratio);
    }
    setCropW(Math.max(1, w));
    setCropH(Math.max(1, h));
    setCropX(Math.round((imgW - w) / 2));
    setCropY(Math.round((imgH - h) / 2));
  };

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
      setPresetId('free');
      applyRatio(info.width, info.height, null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handlePreset = (preset: CropPreset) => {
    setPresetId(preset.id);
    setResult(null);
    if (source) applyRatio(source.width, source.height, preset.ratio);
  };

  const handleCrop = async () => {
    if (!source) return;
    const x = Math.max(0, Math.min(source.width - 1, Math.round(cropX)));
    const y = Math.max(0, Math.min(source.height - 1, Math.round(cropY)));
    const w = Math.max(1, Math.min(source.width - x, Math.round(cropW)));
    const h = Math.max(1, Math.min(source.height - y, Math.round(cropH)));

    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable.');
      if (format === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      }
      ctx.drawImage(source.img, x, y, w, h, 0, 0, w, h);
      const blob = await canvasToBlob(canvas, format, format === 'image/png' ? undefined : 0.92);
      if (result) URL.revokeObjectURL(result.url);
      setResult({ blob, url: URL.createObjectURL(blob), width: w, height: h });
      canvas.width = 0;
      canvas.height = 0;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to crop image.');
    }
  };

  const handleReset = () => {
    if (source) URL.revokeObjectURL(source.url);
    if (result) URL.revokeObjectURL(result.url);
    setSource(null);
    setResult(null);
    setError('');
  };

  const leftPct = source ? (cropX / source.width) * 100 : 0;
  const topPct = source ? (cropY / source.height) * 100 : 0;
  const widthPct = source ? (cropW / source.width) * 100 : 100;
  const heightPct = source ? (cropH / source.height) * 100 : 100;

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          label="Drop an image to crop"
          hint="Use aspect-ratio presets or exact pixel bounds to frame your image and export locally."
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Natural size: {source.width} × {source.height} px · Selection: {cropW} × {cropH} px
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

          <div className="flex flex-wrap gap-2">
            {PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handlePreset(preset)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  presetId === preset.id
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex justify-center rounded-xl border border-slate-200 bg-slate-100 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div className="relative inline-block overflow-hidden rounded">
              <img
                src={source.url}
                alt="Crop canvas source"
                className="block max-h-[380px] max-w-full select-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute border-2 border-white shadow-[0_0_0_9999px_rgba(15,23,42,0.55)]"
                style={{
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  width: `${widthPct}%`,
                  height: `${heightPct}%`,
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div>
              <label htmlFor="crop-x" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                X Offset (px)
              </label>
              <input
                id="crop-x"
                type="number"
                min={0}
                max={Math.max(0, source.width - cropW)}
                value={cropX}
                onChange={(e) => {
                  setCropX(Math.max(0, Math.min(source.width - cropW, Number(e.target.value) || 0)));
                  setResult(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="crop-y" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Y Offset (px)
              </label>
              <input
                id="crop-y"
                type="number"
                min={0}
                max={Math.max(0, source.height - cropH)}
                value={cropY}
                onChange={(e) => {
                  setCropY(Math.max(0, Math.min(source.height - cropH, Number(e.target.value) || 0)));
                  setResult(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="crop-w" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Width (px)
              </label>
              <input
                id="crop-w"
                type="number"
                min={1}
                max={source.width - cropX}
                value={cropW}
                onChange={(e) => {
                  setCropW(Math.max(1, Math.min(source.width - cropX, Number(e.target.value) || 1)));
                  setPresetId('free');
                  setResult(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="crop-h" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Height (px)
              </label>
              <input
                id="crop-h"
                type="number"
                min={1}
                max={source.height - cropY}
                value={cropH}
                onChange={(e) => {
                  setCropH(Math.max(1, Math.min(source.height - cropY, Number(e.target.value) || 1)));
                  setPresetId('free');
                  setResult(null);
                }}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label htmlFor="crop-fmt" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Format
              </label>
              <select
                id="crop-fmt"
                value={format}
                onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
                <option value="image/webp">WebP</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCrop}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white hover:bg-navy-800 dark:bg-blue-600"
          >
            Crop Image ({cropW} × {cropH} px)
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}

      {source && result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-center gap-4">
            <img
              src={result.url}
              alt="Cropped preview"
              className="h-14 w-14 rounded-lg border border-emerald-300 bg-white object-contain"
            />
            <div>
              <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Cropped image ready
              </p>
              <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
                {result.width} × {result.height} px · {formatBytes(result.blob.size)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                result.blob,
                `${safeBaseName(source.name)}-cropped.${extensionForMime(format)}`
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
