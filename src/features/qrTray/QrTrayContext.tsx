import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LIVE_TOOLS, type ToolDefinition } from '../../config/tools';
import { downloadBytes, getPdfJs } from '../../tools/pdf/pdfUtils';
import { QR_SUPPORTED_TOOL_SLUGS } from '../mobileTransfer/supportedTools';
import { exportTextToPdfBytes, isLegacyDocFile, parseDocxFile } from './docxUtils';

/** Explicit upload source identifier — NEVER inferred from filename, type, or timing. */
export type UploadSource = 'direct' | 'qr';

export type HubFileKind = 'pdf' | 'image' | 'docx' | 'doc';

export interface QrTrayItem {
  id: string;
  file: File;
  kind: HubFileKind;
  uploadSource: UploadSource;
  previewUrl: string | null; // blob: URL for images (and lazily created PDF viewer URL)
  thumbnailDataUrl: string | null; // lightweight JPEG data URL for PDF page 1 in RAM
  addedAt: number;
  signature: string;
}

export type HubModalStep = 'upload' | 'select-tool';

export type DocModalAction =
  | { kind: 'tool'; slug: string; label: string; subtitle: string; icon: string; badge?: string }
  | {
      kind: 'doc-action';
      action: 'preview' | 'edit' | 'to-pdf' | 'print';
      label: string;
      subtitle: string;
      icon: string;
      disabled?: boolean;
      disabledReason?: string;
    };

export interface UploadProgressEntry {
  id: string;
  name: string;
  size: number;
  percent: number;
  status: 'reading' | 'done' | 'error';
  message?: string;
}

export interface AddFilesResult {
  added: QrTrayItem[];
  skippedDuplicates: string[];
  rejected: { name: string; reason: string }[];
}

interface PendingHandoff {
  slug: string;
  files: File[];
}

export const DIRECT_UPLOAD_ACCEPT =
  'application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx,application/msword,.doc,image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp';

export const DIRECT_UPLOAD_MAX_BYTES = 20 * 1024 * 1024; // 20 MB per file
export const DIRECT_UPLOAD_MAX_FILES = 20;

const MULTI_FILE_TOOL_SLUGS = new Set([
  'merge-pdf',
  'jpg-to-pdf',
  'scan-edit-print',
  'image-compressor',
  'jpg-to-png-converter',
  'png-to-jpg-converter',
  'webp-to-jpg-converter',
  'image-dimension-checker',
]);

const PDF_ONLY_SLUGS = new Set([
  'merge-pdf',
  'split-pdf',
  'compress-pdf',
  'pdf-to-jpg',
  'rotate-pdf',
  'extract-pdf-pages',
  'add-page-numbers-to-pdf',
  'remove-pdf-pages',
  'pdf-metadata-viewer',
]);

interface QrTrayContextValue {
  items: QrTrayItem[];
  selectedItemId: string | null;
  selectedItem: QrTrayItem | null;
  selectItem: (id: string, options?: { syncCurrentTool?: boolean }) => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  hubModalOpen: boolean;
  hubStep: HubModalStep;
  setHubStep: (step: HubModalStep) => void;
  openHubModal: (step?: HubModalStep) => void;
  closeHubModal: () => void;
  previewState: { itemId: string; mode: 'preview' | 'edit' | 'print' } | null;
  openPreview: (itemId: string, mode?: 'preview' | 'edit' | 'print') => void;
  closePreview: () => void;
  addFiles: (
    files: File[],
    uploadSource: UploadSource,
    options?: {
      openToolPicker?: boolean;
      openSidebar?: boolean;
      onProgress?: (entries: UploadProgressEntry[]) => void;
    }
  ) => Promise<AddFilesResult>;
  replaceItemFile: (id: string, nextFile: File) => void;
  removeItem: (id: string) => void;
  clearAll: () => void;
  getCompatibleTools: (targetItems?: QrTrayItem[]) => ToolDefinition[];
  getActionCardsForItems: (targetItems?: QrTrayItem[]) => DocModalAction[];
  openToolWithItems: (toolSlug: string, targetItems?: QrTrayItem[]) => void;
  runDocAction: (
    action: 'preview' | 'edit' | 'to-pdf' | 'print',
    targetItem?: QrTrayItem | null
  ) => Promise<void>;
  injectFilesIntoCurrentTool: (targetItems?: QrTrayItem[]) => boolean;
  handoffNotice: string;
  clearHandoffNotice: () => void;
  sessionNote: string;
}

const QrTrayContext = createContext<QrTrayContextValue | null>(null);

export function detectDocumentKind(file: File): HubFileKind | null {
  const lower = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  if (mime === 'application/pdf' || lower.endsWith('.pdf')) {
    return 'pdf';
  }
  if (
    mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    lower.endsWith('.docx')
  ) {
    return 'docx';
  }
  if (mime === 'application/msword' || (lower.endsWith('.doc') && !lower.endsWith('.docx'))) {
    return 'doc';
  }
  if (
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/png' ||
    mime === 'image/webp' ||
    /\.(jpe?g|png|webp)$/i.test(lower)
  ) {
    return 'image';
  }
  return null;
}

export function getFileSignature(file: File): string {
  return `${file.name}::${file.size}::${file.lastModified}`;
}

function makeTrayId(): string {
  return `doc_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
}

function isFileCompatibleWithAccept(file: File, accept: string): boolean {
  const trimmed = accept.trim().toLowerCase();
  if (!trimmed) return true;
  const kind = detectDocumentKind(file);
  const name = file.name.toLowerCase();
  const mime = file.type.toLowerCase();

  const tokens = trimmed
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  return tokens.some((token) => {
    if (token === '*/*') return true;
    if (token === 'image/*' && kind === 'image') return true;
    if (token.startsWith('.')) return name.endsWith(token);
    if (token === mime) return true;
    if (token === 'application/pdf' && kind === 'pdf') return true;
    if (
      (token === 'image/jpeg' || token === 'image/jpg') &&
      (mime === 'image/jpeg' || /\.jpe?g$/.test(name))
    ) {
      return true;
    }
    if (token === 'image/png' && (mime === 'image/png' || name.endsWith('.png'))) return true;
    if (token === 'image/webp' && (mime === 'image/webp' || name.endsWith('.webp'))) return true;
    return false;
  });
}

function assignFilesToInput(input: HTMLInputElement, files: File[]): boolean {
  try {
    const dt = new DataTransfer();
    const list = input.multiple ? files : files.slice(0, 1);
    for (const f of list) dt.items.add(f);

    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'files');
    if (descriptor?.set) {
      descriptor.set.call(input, dt.files);
    } else {
      input.files = dt.files;
    }

    input.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  } catch {
    return false;
  }
}

function readFileWithProgress(file: File, onPercent: (pct: number) => void): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        onPercent(Math.min(92, Math.round((ev.loaded / ev.total) * 90)));
      }
    };
    reader.onload = () => {
      onPercent(95);
      resolve(reader.result as ArrayBuffer);
    };
    reader.onerror = () => {
      reject(new Error('Failed to read file from device memory.'));
    };
    reader.readAsArrayBuffer(file);
  });
}

async function generatePdfFirstPageThumb(buffer: ArrayBuffer): Promise<string | null> {
  let loadingTask: ReturnType<ReturnType<typeof getPdfJs>['getDocument']> | null = null;
  try {
    const pdfjs = getPdfJs();
    loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer).slice() });
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.min(1.5, Math.max(0.2, 128 / Math.max(1, baseViewport.width)));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    canvas.width = 0;
    canvas.height = 0;
    return dataUrl;
  } catch {
    return null;
  } finally {
    if (loadingTask) {
      await loadingTask.destroy().catch(() => {});
    }
  }
}

export function QrTrayProvider({ children }: { children: ReactNode }) {
  // Pure in-memory React state ONLY (never localStorage/sessionStorage/IndexedDB/Supabase Storage).
  // Closing or refreshing the browser tab removes all uploaded documents automatically.
  const [items, setItems] = useState<QrTrayItem[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [hubModalOpen, setHubModalOpen] = useState(false);
  const [hubStep, setHubStep] = useState<HubModalStep>('upload');
  const [previewState, setPreviewState] = useState<{
    itemId: string;
    mode: 'preview' | 'edit' | 'print';
  } | null>(null);
  const [handoffNotice, setHandoffNotice] = useState('');

  const itemsRef = useRef<QrTrayItem[]>([]);
  itemsRef.current = items;
  const pendingHandoffRef = useRef<PendingHandoff | null>(null);
  const objectUrlsRef = useRef<Set<string>>(new Set());
  const noticeTimerRef = useRef<number | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const showNotice = useCallback((msg: string, durationMs = 3200) => {
    setHandoffNotice(msg);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setHandoffNotice('');
      noticeTimerRef.current = null;
    }, durationMs);
  }, []);

  const revokeAllObjectUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already revoked URLs
      }
    });
    objectUrlsRef.current.clear();
  }, []);

  // Revoke all temporary Blob/Object URLs and clear refs on page exit/reload.
  // Note: browsers do not guarantee exit events on abrupt OS kills or crashes,
  // so no file content is ever written to persistent storage.
  useEffect(() => {
    const handleExitCleanup = () => {
      revokeAllObjectUrls();
      pendingHandoffRef.current = null;
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
    };
    window.addEventListener('beforeunload', handleExitCleanup);
    window.addEventListener('pagehide', handleExitCleanup);
    return () => {
      window.removeEventListener('beforeunload', handleExitCleanup);
      window.removeEventListener('pagehide', handleExitCleanup);
      handleExitCleanup();
    };
  }, [revokeAllObjectUrls]);

  const clearHandoffNotice = useCallback(() => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
    setHandoffNotice('');
  }, []);

  const openHubModal = useCallback((step: HubModalStep = 'upload') => {
    if (step === 'select-tool') {
      // Only allow jumping to tool picker when there are items available
      setHubStep(itemsRef.current.length > 0 ? 'select-tool' : 'upload');
    } else {
      setHubStep(step);
    }
    setHubModalOpen(true);
  }, []);

  const closeHubModal = useCallback(() => {
    setHubModalOpen(false);
  }, []);

  const openPreview = useCallback(
    (itemId: string, mode: 'preview' | 'edit' | 'print' = 'preview') => {
      setSelectedItemId(itemId);
      setPreviewState({ itemId, mode });
    },
    []
  );

  const closePreview = useCallback(() => {
    setPreviewState(null);
  }, []);

  const tryInjectIntoDom = useCallback((files: File[]): 'ok' | 'missing' | 'incompatible' => {
    const input = document.querySelector<HTMLInputElement>(
      'section[aria-label$="workspace"] input[type="file"]:not([capture])'
    );
    if (!input) return 'missing';

    const compatible = files.filter((f) => isFileCompatibleWithAccept(f, input.accept || ''));
    if (compatible.length === 0) return 'incompatible';

    const ok = assignFilesToInput(input, compatible);
    return ok ? 'ok' : 'missing';
  }, []);

  const injectFilesIntoCurrentTool = useCallback(
    (targetItems?: QrTrayItem[]): boolean => {
      const source = targetItems ?? itemsRef.current;
      if (source.length === 0) return false;
      const result = tryInjectIntoDom(source.map((i) => i.file));
      if (result === 'ok') {
        showNotice(
          `Loaded ${source.length === 1 ? source[0].file.name : `${source.length} files`} into the workspace.`
        );
        return true;
      }
      if (result === 'incompatible') {
        showNotice('Selected file format is not compatible with this tool.', 3600);
      }
      return false;
    },
    [tryInjectIntoDom, showNotice]
  );

  const selectItem = useCallback(
    (id: string, options?: { syncCurrentTool?: boolean }) => {
      const found = itemsRef.current.find((it) => it.id === id);
      if (!found) return;
      setSelectedItemId(id);

      if (options?.syncCurrentTool && /^\/tools\/[^/]+\/?$/.test(location.pathname)) {
        if (found.kind === 'pdf' || found.kind === 'image') {
          const res = tryInjectIntoDom([found.file]);
          if (res === 'ok') {
            showNotice(`Switched workspace to ${found.file.name}`);
          }
        } else {
          setPreviewState({ itemId: found.id, mode: 'preview' });
        }
      }
    },
    [location.pathname, tryInjectIntoDom, showNotice]
  );

  const addFiles = useCallback(
    async (
      incoming: File[],
      uploadSource: UploadSource,
      options?: {
        openToolPicker?: boolean;
        openSidebar?: boolean;
        onProgress?: (entries: UploadProgressEntry[]) => void;
      }
    ): Promise<AddFilesResult> => {
      const result: AddFilesResult = { added: [], skippedDuplicates: [], rejected: [] };
      if (incoming.length === 0) return result;

      const existingSigs = new Set(itemsRef.current.map((it) => it.signature));
      const remainingSlots = Math.max(0, DIRECT_UPLOAD_MAX_FILES - itemsRef.current.length);

      const progressEntries: UploadProgressEntry[] = incoming.map((file, idx) => ({
        id: `prog_${idx}_${file.name}`,
        name: file.name,
        size: file.size,
        percent: 0,
        status: 'reading',
      }));
      const emitProgress = () => options?.onProgress?.(progressEntries.map((e) => ({ ...e })));
      emitProgress();

      for (let i = 0; i < incoming.length; i++) {
        const file = incoming[i];
        const kind = detectDocumentKind(file);
        if (!kind) {
          progressEntries[i].status = 'error';
          progressEntries[i].message = 'Unsupported format (use PDF, DOC, DOCX, JPG, PNG, or WEBP)';
          result.rejected.push({ name: file.name, reason: progressEntries[i].message! });
          emitProgress();
          continue;
        }
        if (file.size <= 0) {
          progressEntries[i].status = 'error';
          progressEntries[i].message = 'File is empty';
          result.rejected.push({ name: file.name, reason: progressEntries[i].message! });
          emitProgress();
          continue;
        }
        if (file.size > DIRECT_UPLOAD_MAX_BYTES) {
          progressEntries[i].status = 'error';
          progressEntries[i].message = 'Exceeds 20 MB per-file limit';
          result.rejected.push({ name: file.name, reason: progressEntries[i].message! });
          emitProgress();
          continue;
        }
        const signature = getFileSignature(file);
        if (existingSigs.has(signature)) {
          progressEntries[i].percent = 100;
          progressEntries[i].status = 'done';
          progressEntries[i].message = 'Already uploaded (skipped duplicate)';
          result.skippedDuplicates.push(file.name);
          const existingMatch = itemsRef.current.find((it) => it.signature === signature);
          if (existingMatch) setSelectedItemId(existingMatch.id);
          emitProgress();
          continue;
        }
        if (result.added.length >= remainingSlots) {
          progressEntries[i].status = 'error';
          progressEntries[i].message = `Session limit reached (${DIRECT_UPLOAD_MAX_FILES} files max)`;
          result.rejected.push({ name: file.name, reason: progressEntries[i].message! });
          emitProgress();
          continue;
        }

        try {
          const buffer = await readFileWithProgress(file, (pct) => {
            progressEntries[i].percent = pct;
            emitProgress();
          });

          let previewUrl: string | null = null;
          let thumbnailDataUrl: string | null = null;

          if (kind === 'image') {
            previewUrl = URL.createObjectURL(file);
            objectUrlsRef.current.add(previewUrl);
          } else if (kind === 'pdf') {
            previewUrl = URL.createObjectURL(file);
            objectUrlsRef.current.add(previewUrl);
            thumbnailDataUrl = await generatePdfFirstPageThumb(buffer);
          }

          const newItem: QrTrayItem = {
            id: makeTrayId(),
            file,
            kind,
            uploadSource,
            previewUrl,
            thumbnailDataUrl,
            addedAt: Date.now(),
            signature,
          };

          existingSigs.add(signature);
          result.added.push(newItem);
          progressEntries[i].percent = 100;
          progressEntries[i].status = 'done';
          emitProgress();
        } catch (err) {
          progressEntries[i].status = 'error';
          progressEntries[i].message =
            err instanceof Error ? err.message : 'Unable to load file into browser memory.';
          result.rejected.push({ name: file.name, reason: progressEntries[i].message! });
          emitProgress();
        }
      }

      if (result.added.length > 0) {
        setItems((prev) => [...prev, ...result.added]);
        setSelectedItemId(result.added[0].id);

        // CRITICAL: Enforce explicit uploadSource === 'direct' gate.
        // QR uploads NEVER auto-trigger the "Choose What You Want to Do" editing tools screen.
        if (uploadSource === 'direct' && options?.openToolPicker) {
          setHubStep('select-tool');
          setHubModalOpen(true);
        }
        if (options?.openSidebar) {
          setPanelOpen(true);
        }
      }

      return result;
    },
    []
  );

  const replaceItemFile = useCallback((id: string, nextFile: File) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          file: nextFile,
          signature: getFileSignature(nextFile),
          addedAt: Date.now(),
        };
      })
    );
    showNotice(`Updated ${nextFile.name} in temporary memory.`);
  }, [showNotice]);

  const removeItem = useCallback((id: string) => {
    setPreviewState((prev) => (prev?.itemId === id ? null : prev));
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        objectUrlsRef.current.delete(target.previewUrl);
      }
      const next = prev.filter((item) => item.id !== id);
      setSelectedItemId((currentSelected) => {
        if (currentSelected !== id) return currentSelected;
        return next.length > 0 ? next[0].id : null;
      });
      if (next.length === 0) {
        setPanelOpen(false);
        setHubStep('upload');
      }
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    revokeAllObjectUrls();
    setItems([]);
    setSelectedItemId(null);
    setPanelOpen(false);
    setPreviewState(null);
    setHubStep('upload');
    clearHandoffNotice();
    pendingHandoffRef.current = null;
  }, [revokeAllObjectUrls, clearHandoffNotice]);

  const getCompatibleTools = useCallback(
    (targetItems?: QrTrayItem[]): ToolDefinition[] => {
      const source = targetItems ?? items;
      const supported = LIVE_TOOLS.filter((t) => QR_SUPPORTED_TOOL_SLUGS.has(t.slug));
      if (source.length === 0) return supported;

      const hasPdf = source.some((i) => i.kind === 'pdf');
      const hasImage = source.some((i) => i.kind === 'image');
      if (!hasPdf && !hasImage) return [];

      const filtered = supported.filter((tool) => {
        if (tool.slug === 'scan-edit-print') return true;
        if (hasPdf && hasImage) return true;
        if (hasPdf) return PDF_ONLY_SLUGS.has(tool.slug);
        if (hasImage) return !PDF_ONLY_SLUGS.has(tool.slug);
        return true;
      });

      return filtered.sort((a, b) => {
        if (a.slug === 'scan-edit-print') return -1;
        if (b.slug === 'scan-edit-print') return 1;
        if (a.isPopular && !b.isPopular) return -1;
        if (!a.isPopular && b.isPopular) return 1;
        return 0;
      });
    },
    [items]
  );

  const getActionCardsForItems = useCallback(
    (targetItems?: QrTrayItem[]): DocModalAction[] => {
      const source = targetItems ?? items;
      if (source.length === 0) return [];

      const hasPdf = source.some((i) => i.kind === 'pdf');
      const hasImage = source.some((i) => i.kind === 'image');
      const hasDocx = source.some((i) => i.kind === 'docx');
      const hasLegacyDoc = source.some((i) => i.kind === 'doc');

      const cards: DocModalAction[] = [];

      if (hasPdf) {
        cards.push(
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Edit PDF',
            subtitle: 'Enhance, crop, rotate & annotate pages',
            icon: 'FilePenLine',
            badge: 'All-in-One',
          },
          {
            kind: 'tool',
            slug: 'merge-pdf',
            label: 'Merge PDF',
            subtitle: 'Combine multiple PDFs into one file',
            icon: 'FilePlus2',
          },
          {
            kind: 'tool',
            slug: 'split-pdf',
            label: 'Split PDF',
            subtitle: 'Split by range or individual pages',
            icon: 'Scissors',
          },
          {
            kind: 'tool',
            slug: 'rotate-pdf',
            label: 'Rotate PDF',
            subtitle: 'Fix sideways or upside-down pages',
            icon: 'RotateCw',
          },
          {
            kind: 'tool',
            slug: 'remove-pdf-pages',
            label: 'Delete PDF Pages',
            subtitle: 'Remove unwanted or blank pages',
            icon: 'FileMinus2',
          },
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Rearrange Pages',
            subtitle: 'Reorder, duplicate & organize pages',
            icon: 'Layers',
          },
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Add Text',
            subtitle: 'Stamp labels, notes & text overlays',
            icon: 'Type',
          },
          {
            kind: 'tool',
            slug: 'compress-pdf',
            label: 'Compress PDF',
            subtitle: 'Reduce PDF file size locally',
            icon: 'Minimize2',
          },
          {
            kind: 'tool',
            slug: 'pdf-to-jpg',
            label: 'Convert PDF to Images',
            subtitle: 'Export PDF pages as JPG images',
            icon: 'FileImage',
          },
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Print PDF',
            subtitle: 'A4/Letter/Legal · 1, 2 or 4-up print',
            icon: 'Printer',
          }
        );
      }

      if (hasImage) {
        const hasJpg = source.some(
          (i) => i.kind === 'image' && /\.jpe?g$/i.test(i.file.name)
        );
        const hasPng = source.some(
          (i) => i.kind === 'image' && /\.png$/i.test(i.file.name)
        );
        const hasWebp = source.some(
          (i) => i.kind === 'image' && /\.webp$/i.test(i.file.name)
        );

        const converterSlug = hasPng
          ? 'png-to-jpg-converter'
          : hasWebp
            ? 'webp-to-jpg-converter'
            : 'jpg-to-png-converter';
        const converterSub = hasPng
          ? 'PNG to JPG (or switch format)'
          : hasWebp
            ? 'WebP to JPG converter'
            : hasJpg
              ? 'JPG to PNG converter'
              : 'Convert JPG, PNG & WebP';

        cards.push(
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Edit Image',
            subtitle: 'Filters, B&W scan, crop & brightness',
            icon: 'Sliders',
            badge: 'Studio',
          },
          {
            kind: 'tool',
            slug: 'image-cropper',
            label: 'Crop Image',
            subtitle: 'Freeform or 1:1, 4:3, 16:9 ratios',
            icon: 'Crop',
          },
          {
            kind: 'tool',
            slug: 'image-resizer',
            label: 'Resize Image',
            subtitle: 'Exact width/height with ratio lock',
            icon: 'Scaling',
          },
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Rotate Image',
            subtitle: 'Rotate 90°/180°/270° & flip',
            icon: 'RotateCw',
          },
          {
            kind: 'tool',
            slug: 'image-compressor',
            label: 'Compress Image',
            subtitle: 'Shrink JPG, PNG & WebP sizes',
            icon: 'Shrink',
          },
          {
            kind: 'tool',
            slug: converterSlug,
            label: 'Convert Image Format',
            subtitle: converterSub,
            icon: 'ArrowLeftRight',
          },
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Add Text',
            subtitle: 'Place custom text stamps on image',
            icon: 'Type',
          },
          {
            kind: 'tool',
            slug: 'scan-edit-print',
            label: 'Print Image',
            subtitle: 'Direct print layout or export PDF',
            icon: 'Printer',
          },
          {
            kind: 'tool',
            slug: 'jpg-to-pdf',
            label: 'Convert Image to PDF',
            subtitle: 'Pack one or more photos into PDF',
            icon: 'ImagePlus',
          },
          {
            kind: 'tool',
            slug: 'passport-photo-maker',
            label: 'Passport Photo Maker',
            subtitle: 'ID/visa sizes on printable sheet',
            icon: 'UserSquare2',
          }
        );
      }

      if (hasDocx || hasLegacyDoc) {
        const onlyLegacy = hasLegacyDoc && !hasDocx;
        const reason = 'Legacy binary .doc cannot be parsed in-browser. Save as .docx or .pdf first.';
        cards.push(
          {
            kind: 'doc-action',
            action: 'edit',
            label: 'Edit Document',
            subtitle: 'Edit text & save updated .docx locally',
            icon: 'FilePenLine',
            disabled: onlyLegacy,
            disabledReason: reason,
          },
          {
            kind: 'doc-action',
            action: 'preview',
            label: 'Preview Document',
            subtitle: 'Read extracted paragraphs in browser',
            icon: 'Eye',
            disabled: onlyLegacy,
            disabledReason: reason,
          },
          {
            kind: 'doc-action',
            action: 'to-pdf',
            label: 'Convert to PDF',
            subtitle: 'Export document as downloadable A4 PDF',
            icon: 'FileDown',
            disabled: onlyLegacy,
            disabledReason: reason,
          },
          {
            kind: 'doc-action',
            action: 'print',
            label: 'Print Document',
            subtitle: 'Open clean browser print preview',
            icon: 'Printer',
            disabled: onlyLegacy,
            disabledReason: reason,
          }
        );
      }

      return cards;
    },
    [items]
  );

  // Fulfill one-shot pending file handoff after navigating to a tool page (waits for React.lazy mount)
  useEffect(() => {
    const pending = pendingHandoffRef.current;
    if (!pending) return;

    const normalizedPath = location.pathname.replace(/\/+$/, '');
    const expectedPath = `/tools/${pending.slug}`;
    if (normalizedPath !== expectedPath) return;

    let attempts = 0;
    let cancelled = false;
    let timerId: number | null = null;

    const attempt = () => {
      if (cancelled) return;
      attempts += 1;
      const res = tryInjectIntoDom(pending.files);
      if (res === 'ok') {
        pendingHandoffRef.current = null;
        showNotice(
          `Loaded ${pending.files.length === 1 ? pending.files[0].name : `${pending.files.length} files`} automatically.`
        );
        return;
      }
      if (res === 'incompatible') {
        pendingHandoffRef.current = null;
        showNotice('No matching file format for this tool — pick another document from the panel.', 3600);
        return;
      }
      if (attempts < 45) {
        timerId = window.setTimeout(attempt, 100);
      } else {
        pendingHandoffRef.current = null;
      }
    };

    timerId = window.setTimeout(attempt, 80);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [location.pathname, tryInjectIntoDom, showNotice]);

  const openToolWithItems = useCallback(
    (toolSlug: string, targetItems?: QrTrayItem[]) => {
      const source = (targetItems ?? itemsRef.current).filter(
        (it) => it.kind === 'pdf' || it.kind === 'image'
      );
      if (source.length === 0) return;

      // Prioritize selected item first for single-file tools
      const ordered = [...source].sort((a, b) => {
        if (a.id === selectedItemId) return -1;
        if (b.id === selectedItemId) return 1;
        return 0;
      });

      const isPdfTool = PDF_ONLY_SLUGS.has(toolSlug);
      const isScanStudio = toolSlug === 'scan-edit-print';
      const matching = isScanStudio
        ? ordered
        : isPdfTool
          ? ordered.filter((it) => it.kind === 'pdf')
          : ordered.filter((it) => it.kind === 'image');

      const finalItems = matching.length > 0 ? matching : ordered;
      const files = MULTI_FILE_TOOL_SLUGS.has(toolSlug)
        ? finalItems.map((it) => it.file)
        : [finalItems[0].file];

      setHubModalOpen(false);
      setPanelOpen(true);
      setSelectedItemId(finalItems[0].id);

      const currentNormalized = location.pathname.replace(/\/+$/, '');
      if (currentNormalized === `/tools/${toolSlug}`) {
        const res = tryInjectIntoDom(files);
        if (res === 'ok') {
          showNotice(`Loaded ${files.length === 1 ? files[0].name : `${files.length} files`}.`);
        }
        return;
      }

      pendingHandoffRef.current = { slug: toolSlug, files };
      navigate(`/tools/${toolSlug}/`);
    },
    [location.pathname, navigate, selectedItemId, showNotice, tryInjectIntoDom]
  );

  const runDocAction = useCallback(
    async (action: 'preview' | 'edit' | 'to-pdf' | 'print', targetItem?: QrTrayItem | null) => {
      const docItem =
        targetItem ??
        itemsRef.current.find((it) => it.id === selectedItemId && (it.kind === 'docx' || it.kind === 'doc')) ??
        itemsRef.current.find((it) => it.kind === 'docx' || it.kind === 'doc');

      if (!docItem) return;

      if (isLegacyDocFile(docItem.file)) {
        setHubModalOpen(false);
        setPanelOpen(true);
        setPreviewState({ itemId: docItem.id, mode: 'preview' });
        return;
      }

      if (action === 'to-pdf') {
        try {
          const parsed = await parseDocxFile(docItem.file);
          const pdfBytes = await exportTextToPdfBytes(docItem.file.name, parsed.plainText);
          const outName = docItem.file.name.replace(/\.docx?$/i, '') + '.pdf';
          downloadBytes(pdfBytes, outName, 'application/pdf');
          showNotice(`Converted ${docItem.file.name} to PDF.`);
        } catch (err) {
          showNotice(
            err instanceof Error ? err.message : 'Unable to convert this DOCX file to PDF.',
            4000
          );
        }
        return;
      }

      setHubModalOpen(false);
      setPanelOpen(true);
      setSelectedItemId(docItem.id);
      setPreviewState({ itemId: docItem.id, mode: action });
    },
    [selectedItemId, showNotice]
  );

  const selectedItem = useMemo(
    () => items.find((it) => it.id === selectedItemId) ?? items[0] ?? null,
    [items, selectedItemId]
  );

  const sessionNote =
    'Temporary browser memory only — files are never saved to cloud storage or localStorage and clear automatically on reload or tab close.';

  const value = useMemo<QrTrayContextValue>(
    () => ({
      items,
      selectedItemId: selectedItem?.id ?? null,
      selectedItem,
      selectItem,
      panelOpen,
      setPanelOpen,
      hubModalOpen,
      hubStep,
      setHubStep,
      openHubModal,
      closeHubModal,
      previewState,
      openPreview,
      closePreview,
      addFiles,
      replaceItemFile,
      removeItem,
      clearAll,
      getCompatibleTools,
      getActionCardsForItems,
      openToolWithItems,
      runDocAction,
      injectFilesIntoCurrentTool,
      handoffNotice,
      clearHandoffNotice,
      sessionNote,
    }),
    [
      items,
      selectedItem,
      selectItem,
      panelOpen,
      hubModalOpen,
      hubStep,
      openHubModal,
      closeHubModal,
      previewState,
      openPreview,
      closePreview,
      addFiles,
      replaceItemFile,
      removeItem,
      clearAll,
      getCompatibleTools,
      getActionCardsForItems,
      openToolWithItems,
      runDocAction,
      injectFilesIntoCurrentTool,
      handoffNotice,
      clearHandoffNotice,
    ]
  );

  return <QrTrayContext.Provider value={value}>{children}</QrTrayContext.Provider>;
}

export function useQrTray(): QrTrayContextValue {
  const ctx = useContext(QrTrayContext);
  if (!ctx) {
    throw new Error('useQrTray must be used inside QrTrayProvider');
  }
  return ctx;
}
