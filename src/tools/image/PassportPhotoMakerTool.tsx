import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { downloadBlob, safeBaseName } from '../pdf/pdfUtils';
import { canvasToBlob, loadImageFromFile, type LoadedImageInfo } from './imageUtils';

interface PassportPreset {
  id: string;
  label: string;
  widthPx: number;
  heightPx: number;
  sizeNote: string;
}

const DPI = 300;
const mmToPx = (mm: number) => Math.round((mm / 25.4) * DPI);

const PRESETS: PassportPreset[] = [
  { id: 'in-eu-uk', label: '35 × 45 mm (India / EU / UK)', widthPx: mmToPx(35), heightPx: mmToPx(45), sizeNote: `${mmToPx(35)}×${mmToPx(45)} px @ 300 DPI` },
  { id: 'us', label: '2 × 2 in (US Passport / Visa)', widthPx: 600, heightPx: 600, sizeNote: '600×600 px @ 300 DPI' },
  { id: 'square-35', label: '35 × 35 mm (Visa Square)', widthPx: mmToPx(35), heightPx: mmToPx(35), sizeNote: `${mmToPx(35)}×${mmToPx(35)} px @ 300 DPI` },
  { id: 'cn', label: '33 × 48 mm (China Visa)', widthPx: mmToPx(33), heightPx: mmToPx(48), sizeNote: `${mmToPx(33)}×${mmToPx(48)} px @ 300 DPI` },
];

export default function PassportPhotoMakerTool() {
  const [source, setSource] = useState<LoadedImageInfo | null>(null);
  const [presetId, setPresetId] = useState('in-eu-uk');
  const [zoom, setZoom] = useState(1.1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [error, setError] = useState('');
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
    };
  }, [source]);

  const drawPassportPhoto = (canvas: HTMLCanvasElement, imgInfo: LoadedImageInfo) => {
    canvas.width = preset.widthPx;
    canvas.height = preset.heightPx;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const coverScale = Math.max(canvas.width / imgInfo.width, canvas.height / imgInfo.height);
    const drawW = imgInfo.width * coverScale * zoom;
    const drawH = imgInfo.height * coverScale * zoom;
    const x = (canvas.width - drawW) / 2 + (offsetX / 100) * canvas.width;
    const y = (canvas.height - drawH) / 2 + (offsetY / 100) * canvas.height;

    ctx.drawImage(imgInfo.img, x, y, drawW, drawH);
  };

  useEffect(() => {
    if (source && previewCanvasRef.current) {
      drawPassportPhoto(previewCanvasRef.current, source);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source, preset, zoom, offsetX, offsetY, bgColor]);

  const handleFile = async (incoming: File[]) => {
    setError('');
    const file = incoming[0];
    if (!file) return;
    if (source) URL.revokeObjectURL(source.url);
    try {
      const info = await loadImageFromFile(file);
      setSource(info);
      setZoom(1.1);
      setOffsetX(0);
      setOffsetY(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read photo.');
    }
  };

  const handleDownloadSingle = async () => {
    if (!source) return;
    const canvas = document.createElement('canvas');
    drawPassportPhoto(canvas, source);
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.95);
    downloadBlob(blob, `${safeBaseName(source.name)}-passport-${preset.id}.jpg`);
  };

  const handleDownloadSheet = async (sheetType: '4x6' | 'a4') => {
    if (!source) return;
    const singleCanvas = document.createElement('canvas');
    drawPassportPhoto(singleCanvas, source);

    const sheetW = sheetType === '4x6' ? 1800 : 2480; // 6x4 in landscape or A4 @ 300 DPI
    const sheetH = sheetType === '4x6' ? 1200 : 3508;
    const gap = 36;
    const pad = 60;

    const cols = Math.max(1, Math.floor((sheetW - pad * 2 + gap) / (preset.widthPx + gap)));
    const rows = Math.max(1, Math.floor((sheetH - pad * 2 + gap) / (preset.heightPx + gap)));

    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = sheetW;
    sheetCanvas.height = sheetH;
    const ctx = sheetCanvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, sheetW, sheetH);

    const gridW = cols * preset.widthPx + (cols - 1) * gap;
    const gridH = rows * preset.heightPx + (rows - 1) * gap;
    const startX = Math.round((sheetW - gridW) / 2);
    const startY = Math.round((sheetH - gridH) / 2);

    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 2;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * (preset.widthPx + gap);
        const y = startY + r * (preset.heightPx + gap);
        ctx.drawImage(singleCanvas, x, y);
        ctx.strokeRect(x, y, preset.widthPx, preset.heightPx);
      }
    }

    const blob = await canvasToBlob(sheetCanvas, 'image/jpeg', 0.95);
    downloadBlob(blob, `${safeBaseName(source.name)}-passport-sheet-${sheetType}.jpg`);
  };

  const handleReset = () => {
    if (source) URL.revokeObjectURL(source.url);
    setSource(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          label="Drop a front-facing portrait photo"
          hint="Frame your photo locally to standard passport/visa dimensions and export a single copy or tiled print sheet."
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Preset: {preset.sizeNote}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Change Photo
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
            <div className="space-y-4 md:col-span-7">
              <div>
                <label htmlFor="pp-preset" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Passport / Visa Size Standard
                </label>
                <select
                  id="pp-preset"
                  value={presetId}
                  onChange={(e) => setPresetId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  {PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="pp-zoom">Zoom</label>
                  <span className="font-mono tabular-nums">{zoom.toFixed(2)}×</span>
                </div>
                <input
                  id="pp-zoom"
                  type="range"
                  min={0.6}
                  max={2.6}
                  step={0.05}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="mt-2 w-full accent-navy-900 dark:accent-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="pp-x">Horizontal Pan</label>
                    <span className="font-mono tabular-nums">{offsetX}%</span>
                  </div>
                  <input
                    id="pp-x"
                    type="range"
                    min={-40}
                    max={40}
                    value={offsetX}
                    onChange={(e) => setOffsetX(Number(e.target.value))}
                    className="mt-2 w-full accent-navy-900 dark:accent-blue-500"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="pp-y">Vertical Pan</label>
                    <span className="font-mono tabular-nums">{offsetY}%</span>
                  </div>
                  <input
                    id="pp-y"
                    type="range"
                    min={-40}
                    max={40}
                    value={offsetY}
                    onChange={(e) => setOffsetY(Number(e.target.value))}
                    className="mt-2 w-full accent-navy-900 dark:accent-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
                <label htmlFor="pp-bg" className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Canvas Backdrop Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="pp-bg"
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                  />
                  <span className="font-mono text-xs text-slate-600 dark:text-slate-400">{bgColor.toUpperCase()}</span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadSingle}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 dark:bg-blue-600"
                >
                  <Download className="h-4 w-4" />
                  Single Photo
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSheet('4x6')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <Download className="h-4 w-4" />
                  4×6 in Print Sheet
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadSheet('a4')}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  <Download className="h-4 w-4" />
                  A4 Print Sheet
                </button>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-5 md:col-span-5 dark:border-slate-800 dark:bg-slate-950">
              <div className="relative inline-block overflow-hidden rounded border border-slate-300 bg-white shadow-sm">
                <canvas
                  ref={previewCanvasRef}
                  className="block max-h-72 w-auto max-w-full"
                />
                {/* Subtle alignment guide overlay (not included in export) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-[20%] top-[12%] h-[62%] rounded-full border border-dashed border-sky-500/80"
                />
              </div>
              <p className="mt-2.5 text-center text-[11px] text-slate-500 dark:text-slate-400">
                Dashed oval shows framing guide only and is not printed on the downloaded JPG.
              </p>
            </div>
          </div>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
    </div>
  );
}
