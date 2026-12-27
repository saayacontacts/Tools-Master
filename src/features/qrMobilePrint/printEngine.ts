import { exportTextToPdfBytes, isLegacyDocFile, parseDocxFile } from '../qrTray/docxUtils';
import { getPdfJs } from '../../tools/pdf/pdfUtils';
import {
  PAPER_SIZES_MM,
  type PrintDocKind,
  type PrintDocumentItem,
  type PrintDocumentPage,
  type PrintSettings,
} from './types';

export function detectLocalPrintKind(file: File): PrintDocKind | null {
  const lower = file.name.toLowerCase();
  if (file.type === 'application/pdf' || lower.endsWith('.pdf')) return 'pdf';
  if (
    file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lower.endsWith('.docx')
  ) {
    return 'docx';
  }
  if (file.type === 'application/msword' || (lower.endsWith('.doc') && !lower.endsWith('.docx'))) {
    return 'doc';
  }
  if (
    file.type === 'image/jpeg' ||
    file.type === 'image/jpg' ||
    file.type === 'image/png' ||
    file.type === 'image/webp' ||
    /\.(jpe?g|png|webp)$/i.test(lower)
  ) {
    return 'image';
  }
  return null;
}

/**
 * Parses 1-indexed page ranges like "1-3, 5, 7-8".
 * Returns sorted unique valid page numbers within [1, totalPages].
 */
export function parsePageRange(raw: string, totalPages: number): number[] {
  if (totalPages <= 0) return [];
  const trimmed = raw.trim();
  if (!trimmed) return Array.from({ length: totalPages }, (_, i) => i + 1);

  const selected = new Set<number>();
  const parts = trimmed.split(',');
  for (const part of parts) {
    const token = part.trim();
    if (!token) continue;
    const rangeMatch = token.match(/^(\d+)\s*-\s*(\d+)$/);
    if (rangeMatch) {
      let start = Number(rangeMatch[1]);
      let end = Number(rangeMatch[2]);
      if (start > end) [start, end] = [end, start];
      for (let p = Math.max(1, start); p <= Math.min(totalPages, end); p++) {
        selected.add(p);
      }
      continue;
    }
    const singleMatch = token.match(/^(\d+)$/);
    if (singleMatch) {
      const p = Number(singleMatch[1]);
      if (p >= 1 && p <= totalPages) selected.add(p);
    }
  }
  return Array.from(selected).sort((a, b) => a - b);
}

export function getSelectedPages(
  doc: PrintDocumentItem,
  settings: PrintSettings,
  currentPageNumber: number
): PrintDocumentPage[] {
  if (doc.pages.length === 0) return [];
  if (settings.rangeMode === 'current') {
    const match = doc.pages.find((p) => p.pageNumber === currentPageNumber) ?? doc.pages[0];
    return match ? [match] : [];
  }
  if (settings.rangeMode === 'custom') {
    const nums = parsePageRange(settings.customRange, doc.pages.length);
    if (nums.length === 0) return doc.pages;
    return doc.pages.filter((p) => nums.includes(p.pageNumber));
  }
  return doc.pages;
}

export function getMarginMm(settings: PrintSettings): number {
  if (settings.marginsMode === 'narrow') return 5;
  if (settings.marginsMode === 'custom') {
    return Math.max(0, Math.min(35, Number(settings.customMarginMm) || 0));
  }
  return 12;
}

export function getPaperSizeMm(settings: PrintSettings): { width: number; height: number } {
  const base = PAPER_SIZES_MM[settings.paperSize];
  if (settings.orientation === 'landscape') {
    return { width: base.height, height: base.width };
  }
  return { width: base.width, height: base.height };
}

/**
 * Renders PDF pages at crisp print-ready quality using PDF.js.
 */
async function renderPdfPages(file: File): Promise<PrintDocumentPage[]> {
  const buffer = await file.arrayBuffer();
  const pdfjs = getPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(buffer).slice() });
  const pdf = await task.promise;
  const pages: PrintDocumentPage[] = [];

  try {
    // Cap crisp canvas scaling safely for large multi-page PDFs to avoid OOM in mobile/desktop browsers
    const maxPages = Math.min(pdf.numPages, 60);
    const scale = maxPages > 20 ? 1.35 : 1.75;

    for (let p = 1; p <= maxPages; p++) {
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) continue;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      pages.push({
        pageNumber: p,
        dataUrl: canvas.toDataURL('image/jpeg', 0.88),
        naturalWidth: canvas.width,
        naturalHeight: canvas.height,
      });
      canvas.width = 0;
      canvas.height = 0;
    }
  } finally {
    await task.destroy().catch(() => {});
  }

  return pages;
}

/**
 * Loads an image via object URL and reads natural dimensions.
 */
function loadImagePage(previewUrl: string): Promise<PrintDocumentPage> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      resolve({
        pageNumber: 1,
        dataUrl: previewUrl,
        naturalWidth: img.naturalWidth || 1000,
        naturalHeight: img.naturalHeight || 1000,
      });
    };
    img.onerror = () => reject(new Error('Unable to decode this image file.'));
    img.src = previewUrl;
  });
}

/**
 * Renders parsed DOCX text onto crisp A4 canvas pages so DOCX previews, layout (1/2/4-up),
 * B&W filtering, rotation, and direct browser printing all work identically to PDFs.
 */
function renderTextToCanvasPages(title: string, text: string): PrintDocumentPage[] {
  const width = 1240; // ~150 DPI A4
  const height = 1754;
  const marginX = 96;
  const marginY = 96;
  const maxWidth = width - marginX * 2;
  const fontSize = 26;
  const lineHeight = 40;

  const lines: string[] = [];
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  if (!tempCtx) return [];
  tempCtx.font = `${fontSize}px "DM Sans", Arial, sans-serif`;

  const wrapLine = (raw: string): string[] => {
    if (!raw.trim()) return [''];
    const words = raw.split(/\s+/);
    const out: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (tempCtx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        if (current) out.push(current);
        current = word;
      }
    }
    if (current) out.push(current);
    return out;
  };

  for (const para of text.split(/\r?\n/)) {
    lines.push(...wrapLine(para));
  }

  const linesPerPage = Math.max(10, Math.floor((height - marginY * 2 - 70) / lineHeight));
  const totalPages = Math.max(1, Math.ceil(lines.length / linesPerPage));
  const pages: PrintDocumentPage[] = [];

  for (let p = 0; p < totalPages; p++) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    let y = marginY;
    if (p === 0) {
      ctx.fillStyle = '#101B3D';
      ctx.font = 'bold 34px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(title.replace(/\.[^.]+$/, ''), marginX, y + 30, maxWidth);
      y += 56;
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(marginX, y);
      ctx.lineTo(width - marginX, y);
      ctx.stroke();
      y += 38;
    }

    ctx.fillStyle = '#1E293B';
    ctx.font = `${fontSize}px "DM Sans", Arial, sans-serif`;
    const slice = lines.slice(p * linesPerPage, (p + 1) * linesPerPage);
    for (const line of slice) {
      if (line) ctx.fillText(line, marginX, y + fontSize);
      y += lineHeight;
    }

    pages.push({
      pageNumber: p + 1,
      dataUrl: canvas.toDataURL('image/jpeg', 0.88),
      naturalWidth: width,
      naturalHeight: height,
    });
    canvas.width = 0;
    canvas.height = 0;
  }

  return pages;
}

export async function preparePrintDocument(
  file: File,
  source: 'qr' | 'desktop',
  id: string
): Promise<Omit<PrintDocumentItem, 'loading'>> {
  const kind = detectLocalPrintKind(file) ?? 'pdf';
  let previewUrl: string | null = null;
  let pages: PrintDocumentPage[] = [];
  let docxText: string | undefined;
  let warning: string | undefined;

  if (kind === 'pdf') {
    previewUrl = URL.createObjectURL(file);
    pages = await renderPdfPages(file);
    if (pages.length === 0) {
      warning = 'Unable to render pages from this PDF. It may be password-protected or corrupted.';
    }
  } else if (kind === 'image') {
    previewUrl = URL.createObjectURL(file);
    pages = [await loadImagePage(previewUrl)];
  } else if (kind === 'docx') {
    const parsed = await parseDocxFile(file);
    docxText = parsed.plainText;
    pages = renderTextToCanvasPages(file.name, parsed.plainText || '(Empty document)');
    warning =
      'DOCX preview renders extracted text cleanly for browser printing. Complex Word tables or embedded objects may simplify—use Download PDF to inspect.';
  } else if (isLegacyDocFile(file)) {
    warning =
      'Legacy binary .doc files (Word 97–2003) cannot be rendered or printed directly by browsers. Please save as .docx or .pdf on your device first.';
  }

  return {
    id,
    file,
    kind,
    name: file.name,
    size: file.size,
    source,
    rotationDeg: 0,
    pageCount: pages.length,
    pages,
    previewUrl,
    docxText,
    warning,
    addedAt: Date.now(),
  };
}

export async function buildDownloadablePdfForDoc(doc: PrintDocumentItem): Promise<Uint8Array | null> {
  if (doc.kind === 'docx') {
    const text = doc.docxText ?? (await parseDocxFile(doc.file)).plainText;
    return exportTextToPdfBytes(doc.name, text);
  }
  return null;
}

/**
 * Injects an exact dynamic @page size/orientation rule immediately before window.print()
 * so Chrome/Edge/Safari/Firefox honor the user's selected paper size and orientation.
 */
export function applyDynamicPrintPageRule(settings: PrintSettings): () => void {
  const paper = PAPER_SIZES_MM[settings.paperSize];
  const style = document.createElement('style');
  style.id = 'qmp-dynamic-page-style';
  style.textContent = `@media print { @page { size: ${paper.cssSize} ${settings.orientation}; margin: 0; } }`;
  document.head.appendChild(style);
  return () => {
    style.remove();
  };
}
