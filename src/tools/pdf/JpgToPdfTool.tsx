import { ArrowDown, ArrowUp, Download, RotateCcw, Trash2 } from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { useEffect, useRef, useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from './PdfProgressBar';
import { downloadBytes, formatBytes } from './pdfUtils';

type PageSizeOption = 'a4' | 'letter' | 'fit';
type OrientationOption = 'auto' | 'portrait' | 'landscape';
type MarginOption = 'none' | 'small' | 'medium';

interface QueuedImage {
  id: string;
  name: string;
  size: number;
  type: string;
  previewUrl: string;
  file: File;
}

const PAGE_DIMS: Record<'a4' | 'letter', [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

const MARGINS: Record<MarginOption, number> = {
  none: 0,
  small: 24,
  medium: 48,
};

async function imageFileToJpegOrPngBytes(file: File): Promise<{ bytes: Uint8Array; isPng: boolean }> {
  const mime = file.type.toLowerCase();
  if (mime === 'image/png') {
    return { bytes: new Uint8Array(await file.arrayBuffer()), isPng: true };
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return { bytes: new Uint8Array(await file.arrayBuffer()), isPng: false };
  }

  // Fallback: decode WebP or other browser-supported formats via Canvas into JPEG
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not decode image: ${file.name}`));
      el.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    const buf = await fetch(dataUrl).then((r) => r.arrayBuffer());
    return { bytes: new Uint8Array(buf), isPng: false };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function JpgToPdfTool() {
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [pageSize, setPageSize] = useState<PageSizeOption>('a4');
  const [orientation, setOrientation] = useState<OrientationOption>('auto');
  const [margin, setMargin] = useState<MarginOption>('small');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string; pageCount: number } | null>(null);
  const urlsRef = useRef<string[]>([]);

  useEffect(() => {
    return () => {
      urlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      urlsRef.current = [];
    };
  }, []);

  const handleFilesSelected = (incoming: File[]) => {
    setError('');
    setResult(null);
    const valid = incoming.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name));
    if (valid.length === 0) {
      setError('Please select JPG, JPEG, PNG, or WebP image files.');
      return;
    }
    const added: QueuedImage[] = valid.map((file, i) => {
      const previewUrl = URL.createObjectURL(file);
      urlsRef.current.push(previewUrl);
      return {
        id: `${file.name}-${Date.now()}-${i}`,
        name: file.name,
        size: file.size,
        type: file.type,
        previewUrl,
        file,
      };
    });
    setImages((prev) => [...prev, ...added]);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    setResult(null);
    setImages((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setResult(null);
    setImages((prev) => {
      const found = prev.find((x) => x.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((x) => x.id !== id);
    });
  };

  const handleConvert = async () => {
    if (images.length === 0) {
      setError('Add at least one image first.');
      return;
    }
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const pdfDoc = await PDFDocument.create();
      const pad = MARGINS[margin];

      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        setProgress({ current: i + 1, total: images.length, label: `Embedding ${item.name}…` });
        const { bytes, isPng } = await imageFileToJpegOrPngBytes(item.file);
        const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

        let pageWidth: number;
        let pageHeight: number;

        if (pageSize === 'fit') {
          pageWidth = embedded.width + pad * 2;
          pageHeight = embedded.height + pad * 2;
        } else {
          const [baseW, baseH] = PAGE_DIMS[pageSize];
          const isImgLandscape = embedded.width > embedded.height;
          const useLandscape =
            orientation === 'landscape' || (orientation === 'auto' && isImgLandscape);
          pageWidth = useLandscape ? baseH : baseW;
          pageHeight = useLandscape ? baseW : baseH;
        }

        const page = pdfDoc.addPage([pageWidth, pageHeight]);
        const availW = Math.max(10, pageWidth - pad * 2);
        const availH = Math.max(10, pageHeight - pad * 2);
        const scaleFactor = Math.min(availW / embedded.width, availH / embedded.height);
        const drawW = embedded.width * scaleFactor;
        const drawH = embedded.height * scaleFactor;
        const x = (pageWidth - drawW) / 2;
        const y = (pageHeight - drawH) / 2;

        page.drawImage(embedded, { x, y, width: drawW, height: drawH });
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      setResult({
        bytes: pdfBytes,
        filename: 'tools-master-images.pdf',
        pageCount: images.length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to build PDF from images.');
    } finally {
      setProgress(null);
      setLoading(false);
    }
  };

  const handleReset = () => {
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    urlsRef.current = [];
    setImages([]);
    setResult(null);
    setError('');
    setProgress(null);
  };

  return (
    <div className="space-y-6">
      <PdfDropzone
        accept="image/jpeg,image/jpg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        label={images.length > 0 ? 'Add more images' : 'Drop JPG, PNG, or WebP images'}
        hint="Combine multiple photos into one ordered PDF document with page size, orientation, and margin controls."
        disabled={loading}
        onFilesSelected={handleFilesSelected}
      />

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {images.length > 0 && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="jpg2pdf-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Page Size
              </label>
              <select
                id="jpg2pdf-size"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as PageSizeOption)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit">Fit to Image Size</option>
              </select>
            </div>

            <div>
              <label htmlFor="jpg2pdf-orient" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Orientation
              </label>
              <select
                id="jpg2pdf-orient"
                value={orientation}
                disabled={pageSize === 'fit'}
                onChange={(e) => setOrientation(e.target.value as OrientationOption)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="auto">Auto (match each image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div>
              <label htmlFor="jpg2pdf-margin" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Page Margin
              </label>
              <select
                id="jpg2pdf-margin"
                value={margin}
                onChange={(e) => setMargin(e.target.value as MarginOption)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="none">No Margin (Full Bleed)</option>
                <option value="small">Small (24 pt)</option>
                <option value="medium">Medium (48 pt)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums">
              {images.length} {images.length === 1 ? 'image' : 'images'} queued
            </span>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 font-medium hover:text-navy-900 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset All
            </button>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {images.map((item, idx) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <img
                  src={item.previewUrl}
                  alt={item.name}
                  className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-cover dark:border-slate-700"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-navy-900 dark:text-slate-100">
                    {idx + 1}. {item.name}
                  </p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {formatBytes(item.size)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0 || loading}
                    aria-label={`Move ${item.name} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === images.length - 1 || loading}
                    aria-label={`Move ${item.name} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    disabled={loading}
                    aria-label={`Remove ${item.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={handleConvert}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Creating PDF…' : `Create PDF (${images.length} ${images.length === 1 ? 'Page' : 'Pages'})`}
          </button>
        </div>
      )}

      {result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              PDF document ready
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
