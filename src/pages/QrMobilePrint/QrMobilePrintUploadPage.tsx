import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Wifi,
} from 'lucide-react';
import { useId, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SEOHead } from '../../components/SEO/SEOHead';
import {
  formatPrintCountdown,
  PRINT_ACCEPTED_FORMATS,
  PRINT_MAX_BATCH_FILES,
  validatePrintFileMetadata,
} from '../../features/qrMobilePrint/printProtocol';
import { useMobilePrintSession } from '../../features/qrMobilePrint/useMobilePrintSession';
import { formatBytes } from '../../tools/pdf/pdfUtils';

export function QrMobilePrintUploadPage() {
  const location = useLocation();
  const fileInputId = useId();
  const cameraInputId = useId();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [validationError, setValidationError] = useState('');

  const {
    status,
    errorMessage,
    remainingMs,
    progress,
    uploadedNames,
    uploadFiles,
    uploadMore,
    retryConnection,
  } = useMobilePrintSession(location.hash);

  const handleSelect = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setValidationError('');
    const incoming = Array.from(fileList);
    const valid: File[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      const check = validatePrintFileMetadata(file);
      if (!check.valid) {
        errors.push(check.error ?? `Unsupported file: ${file.name}`);
      } else {
        valid.push(file);
      }
    }

    if (errors.length > 0) setValidationError(errors.join(' '));
    if (valid.length > 0) {
      setSelectedFiles((prev) => [...prev, ...valid].slice(0, PRINT_MAX_BATCH_FILES));
    }
  };

  const handleSend = async () => {
    setValidationError('');
    const toSend = [...selectedFiles];
    await uploadFiles(toSend);
    setSelectedFiles([]);
  };

  return (
    <>
      <SEOHead
        title="Upload Documents for Printing | QR Mobile Print"
        description="Send PDF, DOCX, DOC, and image files securely from your phone to your paired desktop QR Mobile Print session."
        path="/qr-mobile-print/upload/"
        noindex
      />

      <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111B2E]">
          <div className="border-b border-slate-200 bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-5 py-4 text-white dark:border-slate-800">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-100">
              QR Mobile Print · Scan. Upload. Setup. Print.
            </p>
            <h1 className="mt-0.5 font-display text-xl font-bold text-white">
              Upload Documents to Print
            </h1>
          </div>

          <div className="px-5 py-5">
            {status === 'validating' && (
              <div className="flex flex-col items-center py-10 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
                <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">
                  Verifying secure session link…
                </p>
              </div>
            )}

            {(status === 'unconfigured' || status === 'invalid' || status === 'expired' || status === 'rejected') && (
              <div className="space-y-3 py-6 text-center">
                <AlertCircle className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
                <p className="font-display text-base font-bold text-navy-900 dark:text-white">
                  {status === 'expired'
                    ? 'Print Session Expired'
                    : status === 'rejected'
                      ? 'Connection Rejected'
                      : status === 'unconfigured'
                        ? 'Service Not Configured'
                        : 'Invalid Session Link'}
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {errorMessage}
                </p>
              </div>
            )}

            {status === 'connecting' && (
              <div className="flex flex-col items-center py-10 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
                <p className="mt-3 text-sm font-semibold text-navy-900 dark:text-white">
                  Connecting to your desktop printer session…
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                  {formatPrintCountdown(remainingMs)} remaining
                </span>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-4 py-6 text-center">
                <AlertCircle className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
                <p className="font-display text-base font-bold text-navy-900 dark:text-white">
                  Connection Failed
                </p>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {errorMessage}
                </p>
                <button
                  type="button"
                  onClick={retryConnection}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Connection
                </button>
              </div>
            )}

            {(status === 'connected' || status === 'uploading') && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <Wifi className="h-4 w-4" />
                    Connected to Desktop
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
                    <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                    {formatPrintCountdown(remainingMs)}
                  </span>
                </div>

                {/* Pick Files / Camera */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    id={fileInputId}
                    type="file"
                    accept={PRINT_ACCEPTED_FORMATS}
                    multiple
                    disabled={status === 'uploading'}
                    onChange={(e) => {
                      handleSelect(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  <label
                    htmlFor={fileInputId}
                    className={`flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-blue-300 bg-blue-50/50 px-3 py-3 text-center text-xs font-semibold text-navy-900 transition-colors hover:border-[#2563EB] dark:border-blue-800 dark:bg-blue-950/25 dark:text-white ${
                      status === 'uploading' ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    <FileText className="h-5 w-5 text-[#2563EB]" />
                    <span>Select PDF, DOCX or Images</span>
                  </label>

                  <input
                    id={cameraInputId}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    disabled={status === 'uploading'}
                    onChange={(e) => {
                      handleSelect(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  <label
                    htmlFor={cameraInputId}
                    className={`flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-violet-300 bg-violet-50/50 px-3 py-3 text-center text-xs font-semibold text-navy-900 transition-colors hover:border-[#7C3AED] dark:border-violet-800 dark:bg-violet-950/25 dark:text-white ${
                      status === 'uploading' ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    <Camera className="h-5 w-5 text-[#7C3AED]" />
                    <span>Capture With Camera</span>
                  </label>
                </div>

                <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                  PDF, DOCX, DOC, JPG, JPEG, PNG, WEBP · Up to {PRINT_MAX_BATCH_FILES} files per batch · Max 20 MB each
                </p>

                {(validationError || errorMessage) && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{validationError || errorMessage}</span>
                  </div>
                )}

                {selectedFiles.length > 0 && (
                  <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                    {selectedFiles.map((file, idx) => (
                      <li key={`${file.name}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-navy-900 dark:text-slate-100">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                        {status !== 'uploading' && (
                          <button
                            type="button"
                            onClick={() => setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))}
                            aria-label={`Remove ${file.name}`}
                            className="rounded p-1.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {status === 'uploading' && progress && (
                  <div className="space-y-1.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 dark:border-blue-900/50 dark:bg-blue-950/30">
                    <div className="flex items-center justify-between text-xs font-medium text-navy-900 dark:text-white">
                      <span className="truncate pr-2">
                        Sending ({progress.fileIndex}/{progress.fileCount}): {progress.fileName}
                      </span>
                      <span className="tabular-nums">{progress.percent}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED]"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
                      {formatBytes(progress.sentBytes)} / {formatBytes(progress.totalBytes)}
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleSend()}
                  disabled={selectedFiles.length === 0 || status === 'uploading'}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-5 py-3 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {status === 'uploading' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending to Desktop…
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Send {selectedFiles.length > 0 ? `(${selectedFiles.length})` : ''} to Print Dashboard
                    </>
                  )}
                </button>
              </div>
            )}

            {status === 'success' && (
              <div className="space-y-4 py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <p className="font-display text-lg font-bold text-navy-900 dark:text-white">
                    Documents Sent!
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    Your files are now visible on the desktop Print Dashboard. Configure your print settings there, or upload more documents below.
                  </p>
                </div>
                {uploadedNames.length > 0 && (
                  <ul className="max-h-36 divide-y divide-slate-200 overflow-y-auto rounded-lg border border-slate-200 text-left text-xs dark:divide-slate-800 dark:border-slate-700">
                    {uploadedNames.map((name, i) => (
                      <li key={`${name}-${i}`} className="truncate px-3 py-2 font-medium text-navy-900 dark:text-slate-100">
                        {name}
                      </li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  onClick={uploadMore}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-5 py-2.5 text-sm font-bold text-white hover:opacity-95"
                >
                  <Plus className="h-4 w-4" />
                  Upload More Documents
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Direct encrypted transfer. Temporary session only · no account or cloud file storage.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
