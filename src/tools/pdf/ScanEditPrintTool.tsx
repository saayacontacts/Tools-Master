import {
  ArrowDown,
  ArrowUp,
  Camera,
  Copy,
  Download,
  FilePlus2,
  FlipHorizontal2,
  FlipVertical2,
  Loader2,
  Printer,
  RotateCcw,
  RotateCw,
  Sliders,
  Trash2,
  Type,
  X,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PdfDropzone } from './PdfDropzone';
import {
  downloadBlob,
  downloadBytes,
  formatBytes,
  getPdfJs,
  readFileAsBytes,
  safeBaseName,
} from './pdfUtils';

type FilterPreset = 'original' | 'scan-bw' | 'grayscale' | 'high-contrast';
type PaperSize = 'A4' | 'Letter' | 'Legal';
type OrientationMode = 'auto' | 'portrait' | 'landscape';
type MarginMode = 'none' | 'small' | 'normal';
type PagesPerSheet = 1 | 2 | 4;

interface PageEdits {
  rotation: 0 | 90 | 180 | 270;
  flipX: boolean;
  flipY: boolean;
  filter: FilterPreset;
  brightness: number; // 50..180
  contrast: number; // 50..200
  saturation: number; // 0..200
  cropTop: number; // 0..40 %
  cropRight: number; // 0..40 %
  cropBottom: number; // 0..40 %
  cropLeft: number; // 0..40 %
  textOverlay: string;
  textColor: string;
  textSize: number; // 18..96 (scaled to render width)
  textX: number; // 5..95 %
  textY: number; // 5..95 %
}

interface StudioPage {
  id: string;
  label: string;
  sourceName: string;
  sourceKind: 'image' | 'pdf';
  sourceUrl: string;
  naturalWidth: number;
  naturalHeight: number;
  edits: PageEdits;
}

const DEFAULT_EDITS: PageEdits = {
  rotation: 0,
  flipX: false,
  flipY: false,
  filter: 'original',
  brightness: 100,
  contrast: 100,
  saturation: 100,
  cropTop: 0,
  cropRight: 0,
  cropBottom: 0,
  cropLeft: 0,
  textOverlay: '',
  textColor: '#101B3D',
  textSize: 38,
  textX: 50,
  textY: 88,
};

const PAPER_PT: Record<PaperSize, { width: number; height: number; css: string }> = {
  A4: { width: 595.28, height: 841.89, css: 'A4' },
  Letter: { width: 612, height: 792, css: 'letter' },
  Legal: { width: 612, height: 1008, css: 'legal' },
};

const MARGIN_PT: Record<MarginMode, number> = {
  none: 0,
  small: 18,
  normal: 36,
};

const ACCEPT_ATTR =
  'application/pdf,.pdf,image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp';

function makeId(): string {
  return `pg_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function cloneEdits(edits: PageEdits): PageEdits {
  return { ...edits };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file in browser.'));
    img.src = src;
  });
}

function applyScanThreshold(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  for (let i = 0; i < data.length; i += 4) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    // Adaptive soft document threshold keeps text razor crisp while brightening paper background.
    let out: number;
    if (lum > 185) out = 255;
    else if (lum < 110) out = Math.max(0, Math.round(lum * 0.45));
    else out = Math.round(((lum - 110) / 75) * 255);
    data[i] = out;
    data[i + 1] = out;
    data[i + 2] = out;
  }
  ctx.putImageData(imageData, 0, 0);
}

async function renderEditedCanvas(
  page: StudioPage,
  maxDimension = 1600
): Promise<HTMLCanvasElement> {
  const img = await loadImageElement(page.sourceUrl);
  const e = page.edits;

  const sx = Math.round((e.cropLeft / 100) * img.naturalWidth);
  const sy = Math.round((e.cropTop / 100) * img.naturalHeight);
  const sw = Math.max(10, Math.round(((100 - e.cropLeft - e.cropRight) / 100) * img.naturalWidth));
  const sh = Math.max(10, Math.round(((100 - e.cropTop - e.cropBottom) / 100) * img.naturalHeight));

  const quarterTurn = e.rotation === 90 || e.rotation === 270;
  const rawW = quarterTurn ? sh : sw;
  const rawH = quarterTurn ? sw : sh;

  const scale = Math.min(1, maxDimension / Math.max(rawW, rawH, 1));
  const outW = Math.max(1, Math.round(rawW * scale));
  const outH = Math.max(1, Math.round(rawH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, outW, outH);

  let filterStr = `brightness(${e.brightness}%) contrast(${e.contrast}%) saturate(${e.saturation}%)`;
  if (e.filter === 'grayscale') {
    filterStr = `grayscale(100%) brightness(${e.brightness}%) contrast(${e.contrast}%)`;
  } else if (e.filter === 'high-contrast') {
    filterStr = `brightness(${Math.min(180, e.brightness + 8)}%) contrast(${Math.min(200, e.contrast + 45)}%) saturate(${e.saturation}%)`;
  } else if (e.filter === 'scan-bw') {
    filterStr = `grayscale(100%) brightness(${e.brightness}%) contrast(${Math.min(200, e.contrast + 25)}%)`;
  }

  ctx.save();
  ctx.filter = filterStr;
  ctx.translate(outW / 2, outH / 2);
  ctx.rotate((e.rotation * Math.PI) / 180);
  ctx.scale(e.flipX ? -1 : 1, e.flipY ? -1 : 1);

  const drawW = sw * scale;
  const drawH = sh * scale;
  ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  if (e.filter === 'scan-bw') {
    applyScanThreshold(ctx, outW, outH);
  }

  const trimmedText = e.textOverlay.trim();
  if (trimmedText) {
    const fontPx = Math.max(12, Math.round((e.textSize / 1000) * Math.max(outW, outH)));
    ctx.save();
    ctx.font = `700 ${fontPx}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const x = (e.textX / 100) * outW;
    const y = (e.textY / 100) * outH;
    const lines = trimmedText.split('\n');
    const lineHeight = fontPx * 1.25;
    const startY = y - ((lines.length - 1) * lineHeight) / 2;

    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      ctx.lineWidth = Math.max(2, fontPx * 0.1);
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.strokeText(line, x, ly);
      ctx.fillStyle = e.textColor;
      ctx.fillText(line, x, ly);
    });
    ctx.restore();
  }

  return canvas;
}

function getEffectiveAspect(page: StudioPage): { w: number; h: number } {
  const e = page.edits;
  const sw = Math.max(1, ((100 - e.cropLeft - e.cropRight) / 100) * page.naturalWidth);
  const sh = Math.max(1, ((100 - e.cropTop - e.cropBottom) / 100) * page.naturalHeight);
  const quarter = e.rotation === 90 || e.rotation === 270;
  return quarter ? { w: sh, h: sw } : { w: sw, h: sh };
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    out.push(items.slice(i, i + size));
  }
  return out;
}

function isPdfFile(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

export default function ScanEditPrintTool() {
  const [pages, setPages] = useState<StudioPage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'adjust' | 'crop' | 'text' | 'print'>('adjust');
  const [loadingText, setLoadingText] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [exporting, setExporting] = useState<boolean>(false);

  // Print & Export settings
  const [paperSize, setPaperSize] = useState<PaperSize>('A4');
  const [orientation, setOrientation] = useState<OrientationMode>('auto');
  const [marginMode, setMarginMode] = useState<MarginMode>('small');
  const [pagesPerSheet, setPagesPerSheet] = useState<PagesPerSheet>(1);
  const [printUrls, setPrintUrls] = useState<string[]>([]);
  const [printing, setPrinting] = useState<boolean>(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cameraInputId = useId();
  const addMoreInputId = useId();
  const createdUrlsRef = useRef<Set<string>>(new Set());

  const selectedPage = useMemo(
    () => pages.find((p) => p.id === selectedId) ?? pages[0] ?? null,
    [pages, selectedId]
  );

  // Cleanup any object URLs on unmount
  useEffect(() => {
    const urls = createdUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Re-render live editor preview canvas when active page or edits change
  useEffect(() => {
    if (!selectedPage || !previewCanvasRef.current) return;
    let cancelled = false;

    const run = async () => {
      try {
        const rendered = await renderEditedCanvas(selectedPage, 1000);
        if (cancelled || !previewCanvasRef.current) return;
        const target = previewCanvasRef.current;
        target.width = rendered.width;
        target.height = rendered.height;
        const ctx = target.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, target.width, target.height);
          ctx.drawImage(rendered, 0, 0);
        }
        rendered.width = 0;
        rendered.height = 0;
      } catch (err) {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : 'Preview rendering failed.');
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [selectedPage]);

  const handleIncomingFiles = useCallback(async (files: File[]) => {
    if (!files || files.length === 0) return;
    setErrorMsg('');
    setLoadingText('Loading files into studio…');

    const added: StudioPage[] = [];
    const errors: string[] = [];

    try {
      for (const file of files) {
        if (isPdfFile(file)) {
          try {
            setLoadingText(`Rendering pages from ${file.name}…`);
            const bytes = await readFileAsBytes(file);
            const pdfjs = getPdfJs();
            const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
            const pdf = await loadingTask.promise;

            try {
              const maxPagesToImport = Math.min(pdf.numPages, 30);
              if (pdf.numPages > 30) {
                errors.push(`${file.name}: Imported first 30 of ${pdf.numPages} pages to keep browser memory smooth.`);
              }
              for (let pageNum = 1; pageNum <= maxPagesToImport; pageNum++) {
                setLoadingText(`Rendering ${file.name} (page ${pageNum}/${maxPagesToImport})…`);
                const pdfPage = await pdf.getPage(pageNum);
                const baseVp = pdfPage.getViewport({ scale: 1 });
                const targetLongEdge = 1750;
                const scale = Math.min(
                  2.5,
                  Math.max(1, targetLongEdge / Math.max(baseVp.width, baseVp.height, 1))
                );
                const vp = pdfPage.getViewport({ scale });
                const canvas = document.createElement('canvas');
                canvas.width = Math.max(1, Math.round(vp.width));
                canvas.height = Math.max(1, Math.round(vp.height));
                const ctx = canvas.getContext('2d');
                if (!ctx) throw new Error('Canvas unavailable.');
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                await pdfPage.render({ canvasContext: ctx, viewport: vp, canvas }).promise;

                const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
                const w = canvas.width;
                const h = canvas.height;
                canvas.width = 0;
                canvas.height = 0;

                added.push({
                  id: makeId(),
                  label: `${safeBaseName(file.name)} – p.${pageNum}`,
                  sourceName: file.name,
                  sourceKind: 'pdf',
                  sourceUrl: dataUrl,
                  naturalWidth: w,
                  naturalHeight: h,
                  edits: cloneEdits(DEFAULT_EDITS),
                });
              }
            } finally {
              await loadingTask.destroy();
            }
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unable to read PDF.';
            errors.push(`${file.name}: ${msg}`);
          }
        } else if (
          file.type.startsWith('image/') ||
          /\.(jpe?g|png|webp)$/i.test(file.name)
        ) {
          try {
            const objUrl = URL.createObjectURL(file);
            createdUrlsRef.current.add(objUrl);
            const img = await loadImageElement(objUrl);
            added.push({
              id: makeId(),
              label: safeBaseName(file.name),
              sourceName: file.name,
              sourceKind: 'image',
              sourceUrl: objUrl,
              naturalWidth: img.naturalWidth,
              naturalHeight: img.naturalHeight,
              edits: cloneEdits(DEFAULT_EDITS),
            });
          } catch {
            errors.push(`${file.name}: Unsupported or corrupted image file.`);
          }
        } else {
          errors.push(`${file.name}: Unsupported format. Please use PDF, JPG, PNG, or WEBP.`);
        }
      }

      if (added.length > 0) {
        setPages((prev) => {
          const next = [...prev, ...added];
          return next;
        });
        setSelectedId((prev) => prev ?? added[0].id);
      }

      if (errors.length > 0) {
        setErrorMsg(errors.join(' '));
      }
    } finally {
      setLoadingText('');
    }
  }, []);

  const updateSelectedEdits = (patch: Partial<PageEdits>) => {
    if (!selectedPage) return;
    setPages((prev) =>
      prev.map((p) => (p.id === selectedPage.id ? { ...p, edits: { ...p.edits, ...patch } } : p))
    );
  };

  const resetSelectedEdits = () => {
    if (!selectedPage) return;
    updateSelectedEdits(cloneEdits(DEFAULT_EDITS));
  };

  const movePage = (index: number, delta: -1 | 1) => {
    setPages((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const duplicatePage = (index: number) => {
    setPages((prev) => {
      const source = prev[index];
      if (!source) return prev;
      const clone: StudioPage = {
        ...source,
        id: makeId(),
        label: `${source.label} (copy)`,
        edits: cloneEdits(source.edits),
      };
      const copy = [...prev];
      copy.splice(index + 1, 0, clone);
      setSelectedId(clone.id);
      return copy;
    });
  };

  const deletePage = (id: string) => {
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id ?? null);
      }
      return next;
    });
  };

  const clearAll = () => {
    createdUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    createdUrlsRef.current.clear();
    setPages([]);
    setSelectedId(null);
    setErrorMsg('');
    setPrintUrls([]);
  };

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeTab !== 'text' || !selectedPage?.edits.textOverlay.trim()) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
    updateSelectedEdits({
      textX: Math.min(95, Math.max(5, x)),
      textY: Math.min(95, Math.max(5, y)),
    });
  };

  const handleDownloadCurrentImage = async (format: 'png' | 'jpeg') => {
    if (!selectedPage) return;
    setExporting(true);
    setErrorMsg('');
    try {
      const canvas = await renderEditedCanvas(selectedPage, 2200);
      const mime = format === 'png' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mime, format === 'jpeg' ? 0.92 : undefined)
      );
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) throw new Error('Unable to export image.');
      downloadBlob(blob, `${safeBaseName(selectedPage.label)}-edited.${format === 'jpeg' ? 'jpg' : 'png'}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image download failed.');
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (pages.length === 0) return;
    setExporting(true);
    setErrorMsg('');
    try {
      const pdfDoc = await PDFDocument.create();
      const basePaper = PAPER_PT[paperSize];
      const margin = MARGIN_PT[marginMode];
      const groups = chunkArray(pages, pagesPerSheet);

      for (const group of groups) {
        const firstAspect = getEffectiveAspect(group[0]);
        let isLandscape = false;
        if (orientation === 'landscape') isLandscape = true;
        else if (orientation === 'portrait') isLandscape = false;
        else if (pagesPerSheet === 2) isLandscape = true;
        else isLandscape = firstAspect.w > firstAspect.h;

        const sheetW = isLandscape ? basePaper.height : basePaper.width;
        const sheetH = isLandscape ? basePaper.width : basePaper.height;
        const pdfPage = pdfDoc.addPage([sheetW, sheetH]);

        const cols = pagesPerSheet === 1 ? 1 : 2;
        const rows = pagesPerSheet === 4 ? 2 : 1;
        const gap = pagesPerSheet === 1 ? 0 : 12;
        const availW = Math.max(10, sheetW - margin * 2 - gap * (cols - 1));
        const availH = Math.max(10, sheetH - margin * 2 - gap * (rows - 1));
        const cellW = availW / cols;
        const cellH = availH / rows;

        for (let idx = 0; idx < group.length; idx++) {
          const item = group[idx];
          const canvas = await renderEditedCanvas(item, 1800);
          const jpgDataUrl = canvas.toDataURL('image/jpeg', 0.9);
          canvas.width = 0;
          canvas.height = 0;

          const base64 = jpgDataUrl.split(',')[1];
          const bin = atob(base64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

          const embedded = await pdfDoc.embedJpg(bytes);
          const imgScale = Math.min(cellW / embedded.width, cellH / embedded.height);
          const drawW = embedded.width * imgScale;
          const drawH = embedded.height * imgScale;

          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const cellX = margin + col * (cellW + gap);
          const cellYTop = sheetH - margin - row * (cellH + gap);
          const drawX = cellX + (cellW - drawW) / 2;
          const drawY = cellYTop - cellH + (cellH - drawH) / 2;

          pdfPage.drawImage(embedded, { x: drawX, y: drawY, width: drawW, height: drawH });
        }
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
      downloadBytes(pdfBytes, `tools-master-scan-print-${Date.now()}.pdf`, 'application/pdf');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrintNow = async () => {
    if (pages.length === 0) return;
    setPrinting(true);
    setErrorMsg('');
    try {
      const renderedUrls: string[] = [];
      for (const page of pages) {
        const canvas = await renderEditedCanvas(page, 1800);
        renderedUrls.push(canvas.toDataURL('image/jpeg', 0.92));
        canvas.width = 0;
        canvas.height = 0;
      }
      setPrintUrls(renderedUrls);

      // Give React one frame to mount the print portal images before invoking browser print dialog.
      window.setTimeout(() => {
        const cleanup = () => {
          window.removeEventListener('afterprint', cleanup);
          setPrinting(false);
        };
        window.addEventListener('afterprint', cleanup);
        window.print();
        // Fallback cleanup in browsers that skip afterprint event
        window.setTimeout(cleanup, 1500);
      }, 150);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not prepare print sheets.');
      setPrinting(false);
    }
  };

  const printSheets = useMemo(() => chunkArray(printUrls, pagesPerSheet), [printUrls, pagesPerSheet]);
  const effectiveOrientationCss =
    orientation === 'landscape' || (orientation === 'auto' && pagesPerSheet === 2)
      ? 'landscape'
      : 'portrait';

  const totalPreviewSizeNote = useMemo(() => {
    if (!selectedPage) return '';
    const { w, h } = getEffectiveAspect(selectedPage);
    return `${Math.round(w)} × ${Math.round(h)} px`;
  }, [selectedPage]);

  return (
    <div className="space-y-6">
      {/* Empty State: Dropzone + QR Upload + Camera */}
      {pages.length === 0 && (
        <div className="space-y-4">
          <PdfDropzone
            accept={ACCEPT_ATTR}
            multiple
            enableMobileUpload
            mobileToolLabel="Scan, Edit & Print Studio"
            label="Add documents or images to edit & print"
            hint="Drop PDFs, JPG, PNG, or WEBP files—or scan the QR code below to send them straight from your phone. 100% browser-side editing."
            disabled={Boolean(loadingText)}
            onFilesSelected={(files) => void handleIncomingFiles(files)}
          />

          <div className="flex flex-wrap items-center justify-center gap-3">
            <input
              id={cameraInputId}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => {
                if (e.target.files) void handleIncomingFiles(Array.from(e.target.files));
                e.target.value = '';
              }}
              className="sr-only"
            />
            <label
              htmlFor={cameraInputId}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-xs transition-colors hover:border-accent-blue/60 hover:bg-blue-50/60 hover:text-accent-blue sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-accent-cyan/60 dark:hover:bg-slate-800"
            >
              <Camera className="h-4 w-4 text-accent-blue dark:text-accent-cyan" />
              Take Photo / Scan Document
            </label>
          </div>
        </div>
      )}

      {/* Loading Status */}
      {loadingText && (
        <div className="flex items-center justify-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm font-medium text-navy-900 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-blue-200">
          <Loader2 className="h-4 w-4 animate-spin text-accent-blue dark:text-accent-cyan" />
          <span>{loadingText}</span>
        </div>
      )}

      {/* Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs leading-relaxed text-rose-800 sm:text-sm dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            aria-label="Dismiss error"
            className="shrink-0 rounded p-0.5 hover:bg-rose-100 dark:hover:bg-rose-900/40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Active Studio Workspace */}
      {pages.length > 0 && selectedPage && (
        <div className="space-y-5">
          {/* Top Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex flex-wrap items-center gap-2">
              <input
                id={addMoreInputId}
                type="file"
                accept={ACCEPT_ATTR}
                multiple
                onChange={(e) => {
                  if (e.target.files) void handleIncomingFiles(Array.from(e.target.files));
                  e.target.value = '';
                }}
                className="sr-only"
              />
              <label
                htmlFor={addMoreInputId}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-accent-blue/60 hover:text-accent-blue dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <FilePlus2 className="h-4 w-4" />
                Add Files
              </label>

              <button
                type="button"
                onClick={clearAll}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-900 dark:text-rose-400 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear All
              </button>

              <span className="ml-1 text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                {pages.length} {pages.length === 1 ? 'page' : 'pages'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDownloadPdf()}
                disabled={exporting || printing}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-accent-blue/60 hover:text-accent-blue disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                Save PDF
              </button>
              <button
                type="button"
                onClick={() => void handlePrintNow()}
                disabled={printing || exporting}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-colors hover:bg-navy-600 disabled:opacity-50 dark:hover:bg-blue-500"
              >
                {printing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Printer className="h-3.5 w-3.5" />}
                Print Now
              </button>
            </div>
          </div>

          {/* Add More via QR button */}
          <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50/40 px-4 py-2 dark:border-blue-900/50 dark:bg-blue-950/20">
            <PdfDropzone
              accept={ACCEPT_ATTR}
              multiple
              enableMobileUpload
              mobileToolLabel="Scan, Edit & Print Studio"
              label="Add more pages or send another file via QR"
              hint="Drag files here or click Upload from Mobile to scan QR and append straight into this workspace."
              disabled={Boolean(loadingText)}
              onFilesSelected={(files) => void handleIncomingFiles(files)}
            />
          </div>

          {/* Editor Grid: Live Canvas Preview + Editing Panel */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            {/* Live Preview */}
            <div className="xl:col-span-7">
              <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100/80 p-3 sm:p-5 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="mb-3 flex w-full items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span className="truncate font-semibold text-navy-900 dark:text-slate-200">
                    {selectedPage.label}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums">{totalPreviewSizeNote}</span>
                </div>

                <div className="flex max-h-[520px] w-full items-center justify-center overflow-auto rounded-lg bg-slate-200/70 p-2 dark:bg-slate-900/80">
                  <canvas
                    ref={previewCanvasRef}
                    onClick={handleCanvasClick}
                    className={`max-h-[480px] w-auto max-w-full rounded bg-white shadow-md ${
                      activeTab === 'text' && selectedPage.edits.textOverlay.trim()
                        ? 'cursor-crosshair'
                        : ''
                    }`}
                  />
                </div>

                {/* Quick Transform Bar */}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedEdits({
                        rotation: (((selectedPage.edits.rotation + 270) % 360) as 0 | 90 | 180 | 270),
                      })
                    }
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    title="Rotate left 90 degrees"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Left
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedEdits({
                        rotation: (((selectedPage.edits.rotation + 90) % 360) as 0 | 90 | 180 | 270),
                      })
                    }
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    title="Rotate right 90 degrees"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    Right
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedEdits({ flipX: !selectedPage.edits.flipX })}
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      selectedPage.edits.flipX
                        ? 'border-accent-blue bg-blue-50 text-accent-blue dark:bg-blue-950/40 dark:text-cyan-300'
                        : 'border-slate-300 bg-white text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                    title="Flip horizontal"
                  >
                    <FlipHorizontal2 className="h-3.5 w-3.5" />
                    Flip H
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedEdits({ flipY: !selectedPage.edits.flipY })}
                    className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                      selectedPage.edits.flipY
                        ? 'border-accent-blue bg-blue-50 text-accent-blue dark:bg-blue-950/40 dark:text-cyan-300'
                        : 'border-slate-300 bg-white text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100'
                    }`}
                    title="Flip vertical"
                  >
                    <FlipVertical2 className="h-3.5 w-3.5" />
                    Flip V
                  </button>
                  <button
                    type="button"
                    onClick={resetSelectedEdits}
                    className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                  >
                    Reset Page
                  </button>
                </div>
              </div>
            </div>

            {/* Right Controls Panel */}
            <div className="xl:col-span-5">
              <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1526]">
                {/* Tabs */}
                <div className="grid grid-cols-4 border-b border-slate-200 text-xs font-semibold dark:border-slate-800">
                  {(
                    [
                      { id: 'adjust', label: 'Adjust', icon: Sliders },
                      { id: 'crop', label: 'Crop', icon: RotateCw },
                      { id: 'text', label: 'Text', icon: Type },
                      { id: 'print', label: 'Print', icon: Printer },
                    ] as const
                  ).map((tab) => {
                    const TabIcon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex min-h-[42px] items-center justify-center gap-1.5 border-b-2 px-2 transition-colors ${
                          active
                            ? 'border-accent-blue text-accent-blue dark:border-accent-cyan dark:text-cyan-300'
                            : 'border-transparent text-slate-500 hover:text-navy-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        <TabIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-4 p-4">
                  {activeTab === 'adjust' && (
                    <>
                      <div>
                        <p className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                          Scan &amp; Filter Mode
                        </p>
                        <div className="mt-2 grid grid-cols-2 gap-2">
                          {(
                            [
                              { id: 'original', label: 'Original' },
                              { id: 'scan-bw', label: 'Clean Scan (B&W)' },
                              { id: 'grayscale', label: 'Grayscale' },
                              { id: 'high-contrast', label: 'High Contrast' },
                            ] as const
                          ).map((preset) => (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => updateSelectedEdits({ filter: preset.id })}
                              className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                                selectedPage.edits.filter === preset.id
                                  ? 'border-accent-blue bg-blue-50 text-accent-blue dark:border-accent-cyan dark:bg-blue-950/40 dark:text-cyan-300'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <label className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>Brightness</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits.brightness}%</span>
                          </span>
                          <input
                            type="range"
                            min={50}
                            max={180}
                            value={selectedPage.edits.brightness}
                            onChange={(e) => updateSelectedEdits({ brightness: Number(e.target.value) })}
                            className="mt-1.5 w-full accent-accent-blue"
                          />
                        </label>

                        <label className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>Contrast</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits.contrast}%</span>
                          </span>
                          <input
                            type="range"
                            min={50}
                            max={200}
                            value={selectedPage.edits.contrast}
                            onChange={(e) => updateSelectedEdits({ contrast: Number(e.target.value) })}
                            className="mt-1.5 w-full accent-accent-blue"
                          />
                        </label>

                        <label className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>Saturation</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits.saturation}%</span>
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={200}
                            value={selectedPage.edits.saturation}
                            onChange={(e) => updateSelectedEdits({ saturation: Number(e.target.value) })}
                            className="mt-1.5 w-full accent-accent-blue"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => void handleDownloadCurrentImage('png')}
                          disabled={exporting}
                          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Page PNG
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadCurrentImage('jpeg')}
                          disabled={exporting}
                          className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Page JPG
                        </button>
                      </div>
                    </>
                  )}

                  {activeTab === 'crop' && (
                    <div className="space-y-3">
                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                        Trim unwanted edges or dark table borders from scanned photos by adjusting edge insets.
                      </p>
                      {(
                        [
                          { key: 'cropTop', label: 'Top Margin' },
                          { key: 'cropRight', label: 'Right Margin' },
                          { key: 'cropBottom', label: 'Bottom Margin' },
                          { key: 'cropLeft', label: 'Left Margin' },
                        ] as const
                      ).map(({ key, label }) => (
                        <label key={key} className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>{label}</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits[key]}%</span>
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={40}
                            value={selectedPage.edits[key]}
                            onChange={(e) => updateSelectedEdits({ [key]: Number(e.target.value) })}
                            className="mt-1.5 w-full accent-accent-blue"
                          />
                        </label>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedEdits({
                            cropTop: 0,
                            cropRight: 0,
                            cropBottom: 0,
                            cropLeft: 0,
                          })
                        }
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        Reset Crop
                      </button>
                    </div>
                  )}

                  {activeTab === 'text' && (
                    <div className="space-y-3">
                      <label className="block">
                        <span className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                          Text / Stamp Overlay
                        </span>
                        <textarea
                          rows={2}
                          value={selectedPage.edits.textOverlay}
                          onChange={(e) => updateSelectedEdits({ textOverlay: e.target.value })}
                          placeholder="e.g., Signed, COPY, Date, or Name"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </label>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Tip: Click directly on the preview image to place your text stamp, or fine-tune with the sliders below.
                      </p>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            Text Color
                          </span>
                          <input
                            type="color"
                            value={selectedPage.edits.textColor}
                            onChange={(e) => updateSelectedEdits({ textColor: e.target.value })}
                            className="mt-1.5 h-9 w-full cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-900"
                          />
                        </label>
                        <label className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>Size</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits.textSize}</span>
                          </span>
                          <input
                            type="range"
                            min={18}
                            max={96}
                            value={selectedPage.edits.textSize}
                            onChange={(e) => updateSelectedEdits({ textSize: Number(e.target.value) })}
                            className="mt-3 w-full accent-accent-blue"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>Horizontal</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits.textX}%</span>
                          </span>
                          <input
                            type="range"
                            min={5}
                            max={95}
                            value={selectedPage.edits.textX}
                            onChange={(e) => updateSelectedEdits({ textX: Number(e.target.value) })}
                            className="mt-1.5 w-full accent-accent-blue"
                          />
                        </label>
                        <label className="block">
                          <span className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                            <span>Vertical</span>
                            <span className="font-mono tabular-nums">{selectedPage.edits.textY}%</span>
                          </span>
                          <input
                            type="range"
                            min={5}
                            max={95}
                            value={selectedPage.edits.textY}
                            onChange={(e) => updateSelectedEdits({ textY: Number(e.target.value) })}
                            className="mt-1.5 w-full accent-accent-blue"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {activeTab === 'print' && (
                    <div className="space-y-3.5">
                      <label className="block">
                        <span className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                          Paper Size
                        </span>
                        <select
                          value={paperSize}
                          onChange={(e) => setPaperSize(e.target.value as PaperSize)}
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          <option value="A4">A4 (210 × 297 mm)</option>
                          <option value="Letter">US Letter (8.5 × 11 in)</option>
                          <option value="Legal">Legal (8.5 × 14 in)</option>
                        </select>
                      </label>

                      <div className="grid grid-cols-2 gap-3">
                        <label className="block">
                          <span className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                            Orientation
                          </span>
                          <select
                            value={orientation}
                            onChange={(e) => setOrientation(e.target.value as OrientationMode)}
                            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          >
                            <option value="auto">Auto</option>
                            <option value="portrait">Portrait</option>
                            <option value="landscape">Landscape</option>
                          </select>
                        </label>

                        <label className="block">
                          <span className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                            Margins
                          </span>
                          <select
                            value={marginMode}
                            onChange={(e) => setMarginMode(e.target.value as MarginMode)}
                            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          >
                            <option value="none">None (Full Bleed)</option>
                            <option value="small">Small</option>
                            <option value="normal">Normal</option>
                          </select>
                        </label>
                      </div>

                      <div>
                        <p className="text-xs font-semibold text-navy-900 dark:text-slate-200">
                          Pages per Printed Sheet
                        </p>
                        <div className="mt-2 grid grid-cols-3 gap-2">
                          {([1, 2, 4] as const).map((count) => (
                            <button
                              key={count}
                              type="button"
                              onClick={() => setPagesPerSheet(count)}
                              className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                                pagesPerSheet === count
                                  ? 'border-accent-blue bg-blue-50 text-accent-blue dark:border-accent-cyan dark:bg-blue-950/40 dark:text-cyan-300'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                              }`}
                            >
                              {count} / Sheet
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => void handlePrintNow()}
                          disabled={printing || exporting}
                          className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-accent-blue px-4 py-2.5 text-sm font-bold text-white shadow-xs transition-colors hover:bg-navy-600 disabled:opacity-50"
                        >
                          {printing ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Printer className="h-4 w-4" />
                          )}
                          Print All {pages.length} {pages.length === 1 ? 'Page' : 'Pages'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadPdf()}
                          disabled={exporting || printing}
                          className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          {exporting ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Download className="h-4 w-4" />
                          )}
                          Download Print-Ready PDF
                        </button>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        Prints directly through your browser print dialog (supports USB/Wi-Fi printers, AirPrint on iPhone, Android Print, and Save as PDF).
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Page Queue / Reorder Strip */}
          <div>
            <p className="mb-2.5 text-xs font-semibold text-navy-900 dark:text-slate-200">
              Pages in Studio ({pages.length}) — click to edit or reorder
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {pages.map((page, index) => {
                const isSelected = page.id === selectedPage.id;
                return (
                  <div
                    key={page.id}
                    className={`group overflow-hidden rounded-xl border transition-colors ${
                      isSelected
                        ? 'border-accent-blue bg-blue-50/40 ring-2 ring-accent-blue/25 dark:border-accent-cyan dark:bg-blue-950/25'
                        : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-[#0D1526]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(page.id)}
                      className="block w-full p-2 text-left"
                    >
                      <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
                        <img
                          src={page.sourceUrl}
                          alt={page.label}
                          style={{
                            transform: `rotate(${page.edits.rotation}deg) scaleX(${page.edits.flipX ? -1 : 1}) scaleY(${page.edits.flipY ? -1 : 1})`,
                            filter:
                              page.edits.filter === 'scan-bw' || page.edits.filter === 'grayscale'
                                ? 'grayscale(100%) contrast(125%)'
                                : undefined,
                          }}
                          className="max-h-full max-w-full object-contain transition-transform"
                        />
                      </div>
                      <p className="mt-2 truncate text-xs font-semibold text-navy-900 dark:text-slate-100">
                        {index + 1}. {page.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {page.sourceKind.toUpperCase()} · {formatBytes(page.naturalWidth * page.naturalHeight * 0.25).replace(/\.\d+/, '')} est.
                      </p>
                    </button>
                    <div className="flex items-center justify-between border-t border-slate-200/80 px-2 py-1.5 dark:border-slate-800">
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => movePage(index, -1)}
                          disabled={index === 0}
                          aria-label="Move page earlier"
                          className="flex h-7 w-7 items-center justify-center rounded text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePage(index, 1)}
                          disabled={index === pages.length - 1}
                          aria-label="Move page later"
                          className="flex h-7 w-7 items-center justify-center rounded text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => duplicatePage(index)}
                          aria-label="Duplicate page"
                          className="flex h-7 w-7 items-center justify-center rounded text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deletePage(page.id)}
                          aria-label="Delete page"
                          className="flex h-7 w-7 items-center justify-center rounded text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print Portal (rendered directly under document.body, shown ONLY during @media print) */}
      {typeof document !== 'undefined' &&
        printSheets.length > 0 &&
        createPortal(
          <div className="scan-print-portal">
            <style>{`@page { size: ${PAPER_PT[paperSize].css} ${effectiveOrientationCss}; margin: ${
              marginMode === 'none' ? '0mm' : marginMode === 'small' ? '6mm' : '12mm'
            }; }`}</style>
            {printSheets.map((sheetUrls, sheetIdx) => {
              const gridClass =
                pagesPerSheet === 1
                  ? 'scan-print-grid-1'
                  : pagesPerSheet === 2
                    ? 'scan-print-grid-2'
                    : 'scan-print-grid-4';
              return (
                <div key={sheetIdx} className={`scan-print-sheet ${gridClass}`}>
                  {sheetUrls.map((url, cellIdx) => (
                    <div key={`${sheetIdx}-${cellIdx}`} className="scan-print-cell">
                      <img src={url} alt={`Print page ${sheetIdx * pagesPerSheet + cellIdx + 1}`} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </div>
  );
}
