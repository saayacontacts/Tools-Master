import { PDFDocument } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

let workerConfigured = false;

export function getPdfJs() {
  if (!workerConfigured && typeof window !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;
    workerConfigured = true;
  }
  return pdfjsLib;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  return `${value >= 100 || exp === 0 ? value.toFixed(0) : value.toFixed(exp === 1 ? 1 : 2)} ${units[exp]}`;
}

export function safeBaseName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-_ ]+/g, '').trim() || 'document';
}

export function toBlob(bytes: Uint8Array, mimeType: string): Blob {
  // Copy into a standard ArrayBuffer to satisfy strict DOM BlobPart typing in TypeScript 7.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new Blob([copy.buffer], { type: mimeType });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function downloadBytes(bytes: Uint8Array, filename: string, mimeType = 'application/pdf'): void {
  downloadBlob(toBlob(bytes, mimeType), filename);
}

export async function readFileAsBytes(file: File): Promise<Uint8Array> {
  const buffer = await file.arrayBuffer();
  return new Uint8Array(buffer);
}

export async function loadPdfDocument(bytes: Uint8Array): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(bytes, { ignoreEncryption: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    if (/encrypt|password/i.test(message)) {
      throw new Error(
        'This PDF appears to be password-protected. Please unlock it first before processing in the browser.'
      );
    }
    throw new Error(
      'Unable to read this PDF file. Please verify it is a valid, uncorrupted PDF document.'
    );
  }
}

export interface RenderedThumbnail {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export async function renderPdfThumbnails(
  bytes: Uint8Array,
  targetWidth = 220,
  onProgress?: (current: number, total: number) => void
): Promise<RenderedThumbnail[]> {
  const pdfjs = getPdfJs();
  const loadingTask = pdfjs.getDocument({ data: bytes.slice() });
  const pdf = await loadingTask.promise;
  const thumbnails: RenderedThumbnail[] = [];

  try {
    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
      const page = await pdf.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const scale = Math.min(2, Math.max(0.25, targetWidth / Math.max(1, baseViewport.width)));
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        throw new Error('Browser canvas context is unavailable for thumbnail rendering.');
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      thumbnails.push({
        pageNumber: pageNum,
        dataUrl: canvas.toDataURL('image/jpeg', 0.78),
        width: baseViewport.width,
        height: baseViewport.height,
      });

      canvas.width = 0;
      canvas.height = 0;
      onProgress?.(pageNum, pdf.numPages);
    }
  } finally {
    await loadingTask.destroy();
  }

  return thumbnails;
}

/**
 * Parses a range string like "1-3, 5, 8-10" into sorted unique 0-based page indices.
 */
export function parsePageSelection(input: string, maxPages: number): {
  indices: number[];
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { indices: [], error: 'Enter at least one page number or range (for example: 1-3, 5).' };
  }

  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  const selected = new Set<number>();

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > maxPages) {
        return { indices: [], error: `Page ${page} is out of range (1–${maxPages}).` };
      }
      selected.add(page - 1);
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        return { indices: [], error: `Range "${part}" is out of bounds (1–${maxPages}).` };
      }
      const low = Math.min(start, end);
      const high = Math.max(start, end);
      for (let p = low; p <= high; p++) {
        selected.add(p - 1);
      }
    } else {
      return {
        indices: [],
        error: `Invalid range syntax: "${part}". Use numbers and hyphens separated by commas (e.g., 1-3, 5).`,
      };
    }
  }

  return { indices: Array.from(selected).sort((a, b) => a - b) };
}

/**
 * Parses comma-separated split groups like "1-2, 3-5, 6" into separate output PDF page groups.
 */
export function parseSplitGroups(input: string, maxPages: number): {
  groups: { label: string; indices: number[] }[];
  error?: string;
} {
  const trimmed = input.trim();
  if (!trimmed) {
    return { groups: [], error: 'Enter one or more page ranges separated by commas (e.g., 1-2, 3-4).' };
  }

  const parts = trimmed.split(',').map((p) => p.trim()).filter(Boolean);
  const groups: { label: string; indices: number[] }[] = [];

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > maxPages) {
        return { groups: [], error: `Page ${page} is out of range (1–${maxPages}).` };
      }
      groups.push({ label: `page-${page}`, indices: [page - 1] });
    } else if (/^\d+\s*-\s*\d+$/.test(part)) {
      const [startStr, endStr] = part.split('-').map((s) => s.trim());
      const start = Number(startStr);
      const end = Number(endStr);
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        return { groups: [], error: `Range "${part}" is out of bounds (1–${maxPages}).` };
      }
      if (start > end) {
        return { groups: [], error: `Range "${part}" must go from lower to higher page number.` };
      }
      const indices: number[] = [];
      for (let p = start; p <= end; p++) indices.push(p - 1);
      groups.push({ label: `pages-${start}-${end}`, indices });
    } else {
      return {
        groups: [],
        error: `Invalid range "${part}". Use comma-separated values like 1-3, 4-6, 7.`,
      };
    }
  }

  return { groups };
}

export function indicesToRangeText(indices: number[]): string {
  if (indices.length === 0) return '';
  const sorted = Array.from(new Set(indices)).sort((a, b) => a - b).map((i) => i + 1);
  const ranges: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`);
  return ranges.join(', ');
}
