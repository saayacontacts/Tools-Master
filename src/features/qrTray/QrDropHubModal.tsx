import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  Clock,
  Crop,
  Eye,
  FileDown,
  FileImage,
  FileMinus2,
  FilePenLine,
  FilePlus2,
  FileText,
  Image as ImageIcon,
  ImagePlus,
  Layers,
  Loader2,
  Minimize2,
  Printer,
  QrCode,
  RefreshCw,
  RotateCw,
  Scaling,
  Scissors,
  ShieldCheck,
  Shrink,
  Sliders,
  Trash2,
  Type,
  UploadCloud,
  UserSquare2,
  Wifi,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { formatBytes } from '../../tools/pdf/pdfUtils';
import { ALL_TRANSFER_KINDS } from '../mobileTransfer/config';
import { formatCountdown } from '../mobileTransfer/protocol';
import { useDesktopTransferSession } from '../mobileTransfer/useDesktopTransferSession';
import {
  DIRECT_UPLOAD_ACCEPT,
  useQrTray,
  type DocModalAction,
  type HubFileKind,
  type UploadProgressEntry,
} from './QrTrayContext';

const ACTION_ICONS = {
  ArrowLeftRight,
  Crop,
  Eye,
  FileDown,
  FileImage,
  FileMinus2,
  FilePenLine,
  FilePlus2,
  ImagePlus,
  Layers,
  Minimize2,
  Printer,
  RotateCw,
  Scaling,
  Scissors,
  Shrink,
  Sliders,
  Type,
  UserSquare2,
} as const;

function getKindColor(kind: HubFileKind): { surface: string; iconBg: string; iconText: string } {
  if (kind === 'pdf') {
    return {
      surface:
        'border-red-200/80 bg-red-50/55 hover:border-red-300 hover:bg-red-50 dark:border-red-900/45 dark:bg-red-950/20 dark:hover:border-red-700/70',
      iconBg: 'bg-red-100/85 dark:bg-red-950/60',
      iconText: 'text-red-600 dark:text-red-400',
    };
  }
  if (kind === 'image') {
    return {
      surface:
        'border-blue-200/80 bg-blue-50/55 hover:border-blue-300 hover:bg-blue-50 dark:border-blue-900/45 dark:bg-blue-950/20 dark:hover:border-blue-700/70',
      iconBg: 'bg-blue-100/85 dark:bg-blue-950/60',
      iconText: 'text-blue-600 dark:text-blue-400',
    };
  }
  return {
    surface:
      'border-indigo-200/80 bg-indigo-50/55 hover:border-indigo-300 hover:bg-indigo-50 dark:border-indigo-900/45 dark:bg-indigo-950/20 dark:hover:border-indigo-700/70',
    iconBg: 'bg-indigo-100/85 dark:bg-indigo-950/60',
    iconText: 'text-indigo-600 dark:text-indigo-400',
  };
}

/**
 * 2-step Document Upload Hub modal (triggered from the QR Drop landing CTA or Uploaded Documents panel).
 * - Direct computer uploads explicitly pass uploadSource = "direct" → show Step 2 "Choose What You Want to Do".
 * - Optional QR tab inside this hub explicitly passes uploadSource = "qr" → adds files to the
 *   temporary tray without forcing the direct-upload tool picker.
 * - Specific tool pages' own "Upload from Mobile" QR button is completely independent and untouched.
 */
export function QrDropHubModal() {
  const {
    items,
    selectedItemId,
    selectItem,
    hubModalOpen,
    hubStep,
    setHubStep,
    closeHubModal,
    addFiles,
    removeItem,
    getActionCardsForItems,
    openToolWithItems,
    runDocAction,
    setPanelOpen,
  } = useQrTray();

  const fileInputId = useId();
  const [uploadTab, setUploadTab] = useState<'direct' | 'qr'>('direct');
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progressEntries, setProgressEntries] = useState<UploadProgressEntry[]>([]);
  const [uploadFeedback, setUploadFeedback] = useState<{
    kind: 'error' | 'info' | 'success';
    text: string;
  } | null>(null);
  const [qrReceivedNotice, setQrReceivedNotice] = useState('');
  const startedForOpenRef = useRef(false);

  const handleReceivedFromQr = useCallback(
    (files: File[]) => {
      // Explicit uploadSource === 'qr': NEVER auto-open "Choose What You Want to Do"
      void addFiles(files, 'qr', { openToolPicker: false, openSidebar: true }).then((res) => {
        if (res.added.length > 0) {
          setQrReceivedNotice(
            `Received ${res.added.length} ${res.added.length === 1 ? 'file' : 'files'} from mobile. Open them from the Uploaded Documents side panel.`
          );
        }
      });
    },
    [addFiles]
  );

  const {
    status,
    qrDataUrl,
    remainingMs,
    errorMessage,
    progress,
    startSession,
    stopSession,
  } = useDesktopTransferSession({
    acceptedKinds: ALL_TRANSFER_KINDS,
    multiple: true,
    toolLabel: 'QR Drop Hub',
    onFilesReceived: handleReceivedFromQr,
  });

  // Start a QR session ONLY when modal is open, on Step 1, and user selects the QR tab.
  useEffect(() => {
    const shouldRunQr = hubModalOpen && hubStep === 'upload' && uploadTab === 'qr';
    if (shouldRunQr) {
      if (!startedForOpenRef.current) {
        startedForOpenRef.current = true;
        setQrReceivedNotice('');
        void startSession();
      }
    } else if (startedForOpenRef.current) {
      startedForOpenRef.current = false;
      stopSession();
    }
  }, [hubModalOpen, hubStep, uploadTab, startSession, stopSession]);

  useEffect(() => {
    if (!hubModalOpen) {
      setProgressEntries([]);
      setUploadFeedback(null);
      setQrReceivedNotice('');
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        stopSession();
        closeHubModal();
        if (items.length > 0) setPanelOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hubModalOpen, stopSession, closeHubModal, items.length, setPanelOpen]);

  if (!hubModalOpen) return null;

  const handleClose = () => {
    stopSession();
    closeHubModal();
    if (items.length > 0) {
      setPanelOpen(true);
    }
  };

  const handleDirectFiles = async (fileList: FileList | File[] | null) => {
    const files = fileList ? Array.from(fileList) : [];
    if (files.length === 0) return;

    setUploading(true);
    setUploadFeedback(null);
    setProgressEntries([]);

    // Explicit uploadSource === 'direct' → validates, shows real progress, then opens Step 2
    const res = await addFiles(files, 'direct', {
      openToolPicker: true,
      openSidebar: false,
      onProgress: (entries) => setProgressEntries(entries),
    });

    setUploading(false);

    if (res.rejected.length > 0 && res.added.length === 0) {
      setUploadFeedback({
        kind: 'error',
        text: `${res.rejected[0].name}: ${res.rejected[0].reason}`,
      });
    } else if (res.skippedDuplicates.length > 0 && res.added.length === 0) {
      setUploadFeedback({
        kind: 'info',
        text: `${res.skippedDuplicates.length === 1 ? res.skippedDuplicates[0] : `${res.skippedDuplicates.length} files`} already uploaded in this session.`,
      });
      setHubStep('select-tool');
    } else if (res.rejected.length > 0) {
      setUploadFeedback({
        kind: 'info',
        text: `Loaded ${res.added.length} file(s). Skipped ${res.rejected.length} unsupported or oversized file(s).`,
      });
    }
  };

  // Focus compatible tools on the currently selected document when picking tools for a specific file,
  // or show tools for all uploaded files if none is singled out.
  const activeFilterItems = selectedItemId
    ? items.filter((it) => it.id === selectedItemId)
    : items;
  const actionCards = getActionCardsForItems(
    activeFilterItems.length > 0 ? activeFilterItems : items
  );

  const primaryKind: HubFileKind =
    (activeFilterItems[0]?.kind ?? items[0]?.kind ?? 'pdf');

  const handleActionClick = (card: DocModalAction) => {
    if (card.kind === 'tool') {
      openToolWithItems(card.slug, items);
    } else if (!card.disabled) {
      void runDocAction(card.action, activeFilterItems[0] ?? null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/65 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-hub-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111B2E]">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-accent-blue dark:text-cyan-300">
              <span>
                {hubStep === 'upload'
                  ? 'Step 1 of 2 · Upload Document'
                  : 'Step 2 of 2 · Choose Editing Tool'}
              </span>
            </div>
            <h2
              id="qr-hub-modal-title"
              className="mt-0.5 font-display text-lg font-bold text-navy-900 sm:text-xl dark:text-white"
            >
              {hubStep === 'upload'
                ? 'Upload Documents or Images'
                : 'Choose What You Want to Do'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close document upload hub"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {hubStep === 'upload' ? (
            <div className="space-y-4">
              {/* Source Switcher Tabs */}
              <div className="flex rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-900">
                <button
                  type="button"
                  onClick={() => setUploadTab('direct')}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    uploadTab === 'direct'
                      ? 'bg-white text-navy-900 shadow-xs dark:bg-[#111B2E] dark:text-white'
                      : 'text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <UploadCloud className="h-4 w-4 text-accent-blue dark:text-cyan-300" />
                  <span>Upload from Computer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadTab('qr')}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                    uploadTab === 'qr'
                      ? 'bg-white text-navy-900 shadow-xs dark:bg-[#111B2E] dark:text-white'
                      : 'text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white'
                  }`}
                >
                  <QrCode className="h-4 w-4 text-accent-blue dark:text-cyan-300" />
                  <span>Scan QR from Phone</span>
                </button>
              </div>

              {uploadTab === 'direct' ? (
                <div className="space-y-4">
                  {/* Direct Computer Drag-and-Drop Zone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!uploading) setDragging(true);
                    }}
                    onDragLeave={(e) => {
                      e.preventDefault();
                      setDragging(false);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      if (!uploading) void handleDirectFiles(e.dataTransfer.files);
                    }}
                    className={`rounded-2xl border-2 border-dashed px-5 py-9 text-center transition-colors ${
                      dragging
                        ? 'border-accent-blue bg-blue-50/75 dark:border-cyan-400 dark:bg-blue-950/30'
                        : 'border-slate-300 bg-slate-50/70 hover:border-navy-400 dark:border-slate-700 dark:bg-slate-900/40 dark:hover:border-slate-500'
                    }`}
                  >
                    <input
                      id={fileInputId}
                      type="file"
                      accept={DIRECT_UPLOAD_ACCEPT}
                      multiple
                      disabled={uploading}
                      onChange={(e) => {
                        void handleDirectFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue dark:bg-cyan-400/15 dark:text-cyan-300">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <p className="mt-3 font-display text-base font-bold text-navy-900 dark:text-white">
                      Drag &amp; drop your documents here
                    </p>
                    <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Supports PDF, DOCX, DOC, JPG, JPEG, PNG &amp; WEBP · Multiple files allowed · Max 20 MB per file. Next step: choose what you want to do.
                    </p>
                    <div className="mt-5">
                      <label
                        htmlFor={fileInputId}
                        className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                      >
                        <UploadCloud className="h-4 w-4" />
                        Select Files from Computer
                      </label>
                    </div>
                  </div>

                  {/* Real Upload Progress List */}
                  {progressEntries.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                      {progressEntries.map((entry) => (
                        <div key={entry.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="truncate font-medium text-navy-900 dark:text-slate-100">
                              {entry.name}
                            </span>
                            <span className="shrink-0 tabular-nums text-slate-500 dark:text-slate-400">
                              {entry.status === 'error'
                                ? 'Skipped'
                                : entry.status === 'done'
                                  ? '100%'
                                  : `${entry.percent}%`}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all duration-150 ${
                                entry.status === 'error'
                                  ? 'bg-rose-500'
                                  : entry.status === 'done'
                                    ? 'bg-emerald-500'
                                    : 'bg-accent-blue dark:bg-cyan-400'
                              }`}
                              style={{
                                width: `${entry.status === 'error' ? 100 : entry.percent}%`,
                              }}
                            />
                          </div>
                          {entry.message && (
                            <p
                              className={`text-[11px] ${
                                entry.status === 'error'
                                  ? 'text-rose-600 dark:text-rose-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {entry.message}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {uploadFeedback && (
                    <div
                      className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                        uploadFeedback.kind === 'error'
                          ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200'
                          : 'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200'
                      }`}
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{uploadFeedback.text}</span>
                    </div>
                  )}

                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setHubStep('select-tool')}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-sm font-bold text-navy-950 transition-colors hover:bg-cyan-300"
                    >
                      Continue to Editing Tools ({items.length}{' '}
                      {items.length === 1 ? 'file' : 'files'})
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:items-center">
                  {/* Live QR Box */}
                  <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-900/40">
                    {status === 'unconfigured' && (
                      <div className="space-y-2 py-4 text-xs leading-relaxed text-amber-900 dark:text-amber-200">
                        <AlertCircle className="mx-auto h-7 w-7 text-amber-600 dark:text-amber-400" />
                        <p className="font-semibold">QR signaling not configured</p>
                        <p>Switch to the &ldquo;Upload from Computer&rdquo; tab to upload files directly.</p>
                      </div>
                    )}

                    {status === 'initializing' && (
                      <div className="flex flex-col items-center py-10">
                        <Loader2 className="h-8 w-8 animate-spin text-accent-blue dark:text-cyan-300" />
                        <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">
                          Generating live QR session…
                        </p>
                      </div>
                    )}

                    {(status === 'waiting' || status === 'connecting' || status === 'connected') && (
                      <>
                        {qrDataUrl && (
                          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
                            <img
                              src={qrDataUrl}
                              alt="Scan this QR code with your phone to send files"
                              className="h-48 w-48 object-contain"
                            />
                          </div>
                        )}
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
                          <span
                            title="Stays active while you interact on the website. Closes after 5 minutes of inactivity."
                            className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 font-medium text-slate-700 shadow-xs tabular-nums dark:bg-slate-800 dark:text-slate-200"
                          >
                            <Clock className="h-3.5 w-3.5 text-accent-blue dark:text-cyan-300" />
                            {formatCountdown(remainingMs)}
                          </span>
                          {status === 'waiting' && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-blue dark:text-cyan-300" />
                              Waiting for phone…
                            </span>
                          )}
                          {status === 'connecting' && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-accent-blue dark:text-cyan-300">
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Connecting…
                            </span>
                          )}
                          {status === 'connected' && (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                              <Wifi className="h-3.5 w-3.5" />
                              Connected · Pick file on phone
                            </span>
                          )}
                        </div>
                      </>
                    )}

                    {status === 'receiving' && progress && (
                      <div className="w-full space-y-3 py-6">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent-blue dark:text-cyan-300" />
                        <p className="text-sm font-semibold text-navy-900 dark:text-white">
                          Receiving ({progress.fileIndex}/{progress.fileCount})
                        </p>
                        <p className="truncate text-xs text-slate-600 dark:text-slate-300">
                          {progress.fileName}
                        </p>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="h-full rounded-full bg-accent-blue transition-all dark:bg-cyan-400"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {formatBytes(progress.receivedBytes)} / {formatBytes(progress.totalBytes)} ({progress.percent}%)
                        </p>
                      </div>
                    )}

                    {(status === 'expired' || status === 'error') && (
                      <div className="space-y-3 py-6">
                        <AlertCircle className="mx-auto h-9 w-9 text-rose-600 dark:text-rose-400" />
                        <p className="text-sm font-bold text-navy-900 dark:text-white">
                          {status === 'expired' ? 'QR Session Expired' : 'Connection Error'}
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                          {errorMessage}
                        </p>
                        <button
                          type="button"
                          onClick={() => void startSession()}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-2 text-xs font-semibold text-white hover:bg-navy-600"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Generate New QR
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Instructions */}
                  <div className="space-y-3">
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-900 dark:text-white">
                      <QrCode className="h-4 w-4 text-accent-blue dark:text-cyan-300" />
                      Send files directly from your phone
                    </p>
                    <ol className="space-y-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      <li>1. Open your Android or iPhone camera and scan the QR code.</li>
                      <li>2. Select up to 10 PDF, JPG, PNG, or WEBP files (max 20 MB each).</li>
                      <li>3. Files transfer directly via encrypted WebRTC into your session panel.</li>
                    </ol>
                    <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
                      Tip: For the direct QR-to-tool workflow without any tool selector screen, open any supported PDF or Image tool directly and click &ldquo;Upload from Mobile.&rdquo;
                    </p>
                    {qrReceivedNotice && (
                      <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>{qrReceivedNotice}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Uploaded Temporary Files Strip */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-navy-900 dark:text-white">
                    Uploaded Documents ({items.length}) · Select one to filter tools
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setUploadTab('direct');
                      setHubStep('upload');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent-blue hover:underline dark:text-cyan-300"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Add more documents
                  </button>
                </div>

                <div className="mt-2.5 flex flex-wrap gap-2">
                  {items.map((item) => {
                    const isSelected = item.id === selectedItemId;
                    const thumbSrc =
                      item.kind === 'image' ? item.previewUrl : item.thumbnailDataUrl;
                    return (
                      <div
                        key={item.id}
                        className={`flex max-w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-xs transition-colors ${
                          isSelected
                            ? 'border-accent-blue bg-blue-50 ring-1 ring-accent-blue/30 dark:border-cyan-400 dark:bg-blue-950/40'
                            : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-[#111B2E]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => selectItem(item.id)}
                          className="flex min-w-0 items-center gap-2 text-left"
                        >
                          {thumbSrc ? (
                            <img
                              src={thumbSrc}
                              alt={item.file.name}
                              className="h-7 w-7 shrink-0 rounded border border-slate-200 bg-white object-cover dark:border-slate-700"
                            />
                          ) : item.kind === 'pdf' ? (
                            <FileText className="h-4 w-4 shrink-0 text-red-500" />
                          ) : item.kind === 'image' ? (
                            <ImageIcon className="h-4 w-4 shrink-0 text-blue-500" />
                          ) : (
                            <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                          )}
                          <span className="max-w-[140px] truncate font-medium text-navy-900 dark:text-slate-100">
                            {item.file.name}
                          </span>
                          <span className="shrink-0 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {item.kind}
                          </span>
                          <span className="shrink-0 text-[10px] text-slate-500 tabular-nums">
                            {formatBytes(item.file.size)}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.file.name}`}
                          className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Compatible Editing Tools Grid */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-navy-900 dark:text-white">
                      Compatible tools for your {primaryKind.toUpperCase()}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Your selected document loads automatically—no re-uploading required.
                    </p>
                  </div>
                </div>

                {uploadFeedback && (
                  <div className="mt-3 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{uploadFeedback.text}</span>
                  </div>
                )}

                <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {actionCards.map((card, index) => {
                    const Icon =
                      ACTION_ICONS[card.icon as keyof typeof ACTION_ICONS] ?? FileText;
                    const theme = getKindColor(primaryKind);
                    const disabled = card.kind === 'doc-action' && Boolean(card.disabled);

                    return (
                      <button
                        key={`${card.kind}-${card.label}-${index}`}
                        type="button"
                        disabled={disabled}
                        title={disabled && card.kind === 'doc-action' ? card.disabledReason : undefined}
                        onClick={() => handleActionClick(card)}
                        className={`group flex min-w-0 flex-col rounded-xl border p-3 text-left transition-colors ${
                          disabled
                            ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-60 dark:border-slate-800 dark:bg-slate-900/40'
                            : theme.surface
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${theme.iconBg} ${theme.iconText}`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          {'badge' in card && card.badge ? (
                            <span className="rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-navy-900 shadow-2xs dark:bg-slate-900 dark:text-cyan-300">
                              {card.badge}
                            </span>
                          ) : (
                            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-accent-blue dark:group-hover:text-cyan-300" />
                          )}
                        </div>
                        <p className="mt-2 font-display text-xs font-bold leading-snug text-navy-900 sm:text-sm dark:text-white">
                          {card.label}
                        </p>
                        <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-600 dark:text-slate-400">
                          {disabled && card.kind === 'doc-action'
                            ? 'Requires .docx format'
                            : card.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Temporary Memory Notice */}
        <div className="flex items-start gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          <span>
            Temporary browser memory only — files are never saved to cloud storage or localStorage and clear automatically on reload or tab close.
          </span>
        </div>
      </div>
    </div>
  );
}
