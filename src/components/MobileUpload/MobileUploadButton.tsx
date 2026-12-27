import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Wifi,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useDesktopTransferSession } from '../../features/mobileTransfer/useDesktopTransferSession';
import {
  buildFormatsSummary,
  formatCountdown,
  parseAcceptedKinds,
} from '../../features/mobileTransfer/protocol';
import { formatBytes } from '../../tools/pdf/pdfUtils';

interface MobileUploadButtonProps {
  accept?: string;
  multiple?: boolean;
  toolLabel?: string;
  disabled?: boolean;
  onFilesReceived: (files: File[]) => void;
}

export function MobileUploadButton({
  accept,
  multiple = false,
  toolLabel = 'Tools Master',
  disabled = false,
  onFilesReceived,
}: MobileUploadButtonProps) {
  const [open, setOpen] = useState(false);

  const acceptedKinds = useMemo(() => parseAcceptedKinds(accept), [accept]);
  const formatsLabel = useMemo(() => buildFormatsSummary(acceptedKinds), [acceptedKinds]);

  const {
    status,
    qrDataUrl,
    remainingMs,
    errorMessage,
    receivedFileNames,
    progress,
    startSession,
    stopSession,
  } = useDesktopTransferSession({
    acceptedKinds,
    multiple,
    toolLabel,
    onFilesReceived,
  });

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        stopSession();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, stopSession]);

  const autoOpenedRef = useRef(false);

  useEffect(() => {
    if (autoOpenedRef.current || disabled || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('openQr') === '1') {
      autoOpenedRef.current = true;
      params.delete('openQr');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
      setOpen(true);
      void startSession();
    }
  }, [disabled, startSession]);

  const handleOpen = () => {
    setOpen(true);
    void startSession();
  };

  const handleClose = () => {
    setOpen(false);
    stopSession();
  };

  return (
    <>
      <div className="mt-3 flex flex-col items-center justify-center gap-1.5 sm:flex-row sm:gap-3">
        <button
          type="button"
          data-qr-upload-trigger="true"
          onClick={handleOpen}
          disabled={disabled}
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-xs transition-colors hover:border-accent-blue/60 hover:bg-blue-50/60 hover:text-accent-blue disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-accent-cyan/60 dark:hover:bg-slate-800 dark:hover:text-accent-cyan"
        >
          <Smartphone className="h-4 w-4 text-accent-blue dark:text-accent-cyan" />
          Upload from Mobile
        </button>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          Direct QR transfer · Zero cloud storage
        </span>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-upload-dialog-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) handleClose();
          }}
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111B2E]">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2
                  id="mobile-upload-dialog-title"
                  className="font-display text-lg font-bold text-navy-900 dark:text-white"
                >
                  Upload from Mobile
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Scan this QR code with your phone to send {formatsLabel} directly to this browser tab.
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Close mobile upload modal"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-5 py-5">
              {status === 'unconfigured' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>
                      <p className="font-semibold">Supabase Realtime signaling not configured</p>
                      <p className="mt-1">
                        Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                        <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your hosting
                        environment to enable live peer-to-peer QR transfers.
                      </p>
                      <p className="mt-1">
                        Files are transferred strictly over encrypted WebRTC DataChannel—never
                        uploaded to Supabase Storage or any database.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-800 dark:bg-accent-blue dark:hover:bg-blue-500"
                  >
                    Close
                  </button>
                </div>
              )}

              {status === 'initializing' && (
                <div className="flex flex-col items-center py-10 text-center">
                  <Loader2 className="h-8 w-8 animate-spin text-accent-blue dark:text-accent-cyan" />
                  <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">
                    Generating secure one-time QR session…
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Creating ephemeral signaling channel and encryption proof.
                  </p>
                </div>
              )}

              {(status === 'waiting' || status === 'connecting' || status === 'connected') && (
                <div className="flex flex-col items-center text-center">
                  {qrDataUrl && (
                    <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
                      <img
                        src={qrDataUrl}
                        alt="QR code for secure mobile file upload"
                        className="h-56 w-56 object-contain"
                      />
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-xs">
                    <span
                      title="Stays active while you interact on the website. Closes after 5 minutes of inactivity."
                      className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Clock className="h-3.5 w-3.5 text-accent-blue dark:text-accent-cyan" />
                      Idle close in {formatCountdown(remainingMs)}
                    </span>

                    {status === 'waiting' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-blue dark:text-accent-cyan" />
                        Waiting for phone…
                      </span>
                    )}

                    {status === 'connecting' && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-accent-blue dark:text-accent-cyan">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Establishing direct link…
                      </span>
                    )}

                    {status === 'connected' && (
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                        <Wifi className="h-3.5 w-3.5" />
                        Phone connected · Select file on phone
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                    Allowed: {formatsLabel} · Max 20 MB per file{multiple ? ' · Multiple allowed' : ' · Single file'}
                  </p>
                </div>
              )}

              {status === 'receiving' && progress && (
                <div className="space-y-4 py-6 text-center">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-accent-blue dark:text-accent-cyan" />
                  <div>
                    <p className="font-display text-sm font-semibold text-navy-900 dark:text-white">
                      Receiving file directly from mobile ({progress.fileIndex}/{progress.fileCount})
                    </p>
                    <p className="mt-1 truncate text-xs text-slate-600 dark:text-slate-300">
                      {progress.fileName}
                    </p>
                  </div>
                  <div className="space-y-1.5 text-left">
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-accent-blue transition-all duration-150 dark:bg-accent-cyan"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                      <span>{formatBytes(progress.receivedBytes)} / {formatBytes(progress.totalBytes)}</span>
                      <span className="font-semibold text-navy-900 dark:text-white">{progress.percent}%</span>
                    </div>
                  </div>
                </div>
              )}

              {status === 'success' && (
                <div className="space-y-4 py-4 text-center">
                  <CheckCircle2 className="mx-auto h-11 w-11 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="font-display text-base font-bold text-navy-900 dark:text-white">
                      File received &amp; verified
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Added directly into the tool in your browser. The temporary QR session is now closed.
                    </p>
                  </div>
                  {receivedFileNames.length > 0 && (
                    <ul className="max-h-32 divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200 text-left text-xs dark:divide-slate-800 dark:border-slate-700">
                      {receivedFileNames.map((name, i) => (
                        <li key={`${name}-${i}`} className="truncate px-3 py-2 font-medium text-navy-900 dark:text-slate-100">
                          {name}
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    type="button"
                    onClick={handleClose}
                    className="w-full rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500"
                  >
                    Continue with Tool
                  </button>
                </div>
              )}

              {(status === 'expired' || status === 'error') && (
                <div className="space-y-4 py-3 text-center">
                  <AlertCircle className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
                  <div>
                    <p className="font-display text-base font-bold text-navy-900 dark:text-white">
                      {status === 'expired' ? 'QR Session Expired' : 'Connection Error'}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {errorMessage}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <button
                      type="button"
                      onClick={() => void startSession()}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-accent-blue px-4 py-2.5 text-sm font-medium text-white hover:bg-navy-600 dark:hover:bg-blue-500"
                    >
                      <RefreshCw className="h-4 w-4" />
                      Generate New QR
                    </button>
                    <button
                      type="button"
                      onClick={handleClose}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Close
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                End-to-end encrypted WebRTC transfer directly to this session only. One-time token ·
                No cloud file storage.
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
