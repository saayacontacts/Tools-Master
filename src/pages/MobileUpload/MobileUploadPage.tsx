import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Wifi,
} from 'lucide-react';
import { useEffect, useId, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SEOHead } from '../../components/SEO/SEOHead';
import { MAX_BATCH_FILES } from '../../features/mobileTransfer/config';
import {
  buildAcceptAttribute,
  buildFormatsSummary,
  formatCountdown,
  validateTransferFileMetadata,
} from '../../features/mobileTransfer/protocol';
import { useMobileTransferSession } from '../../features/mobileTransfer/useMobileTransferSession';
import { formatBytes } from '../../tools/pdf/pdfUtils';

export function MobileUploadPage() {
  const location = useLocation();
  const inputId = useId();
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [validationError, setValidationError] = useState<string>('');

  const {
    params,
    status,
    errorMessage,
    remainingMs,
    progress,
    uploadedNames,
    uploadFiles,
    retryConnection,
  } = useMobileTransferSession(location.hash);

  // Clear local file references when the transfer completes or session terminates.
  useEffect(() => {
    if (status === 'success' || status === 'expired' || status === 'rejected') {
      setSelectedFiles([]);
    }
  }, [status]);

  const acceptAttr = useMemo(
    () => (params ? buildAcceptAttribute(params.acceptedKinds) : ''),
    [params]
  );
  const formatsSummary = useMemo(
    () => (params ? buildFormatsSummary(params.acceptedKinds) : 'PDF, JPG, JPEG, PNG, WEBP'),
    [params]
  );

  const handleFileSelection = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !params) return;
    setValidationError('');

    const incoming = Array.from(fileList);
    const validFiles: File[] = [];
    const errors: string[] = [];

    for (const file of incoming) {
      const check = validateTransferFileMetadata(file, params.acceptedKinds);
      if (!check.valid) {
        errors.push(check.error ?? `Unsupported file: ${file.name}`);
      } else {
        validFiles.push(file);
      }
    }

    if (errors.length > 0) {
      setValidationError(errors.join(' '));
    }

    if (validFiles.length > 0) {
      if (params.multiple) {
        setSelectedFiles((prev) => [...prev, ...validFiles].slice(0, MAX_BATCH_FILES));
      } else {
        setSelectedFiles([validFiles[0]]);
      }
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, idx) => idx !== index));
    setValidationError('');
  };

  const handleUpload = async () => {
    setValidationError('');
    await uploadFiles(selectedFiles);
  };

  return (
    <>
      <SEOHead
        title="Mobile Document Upload | Tools Master"
        description="Send documents securely from your mobile phone directly to your paired desktop browser session via encrypted WebRTC."
        path="/mobile-upload/"
        noindex
      />

      <div className="mx-auto max-w-lg px-4 py-8 sm:py-12">
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111B2E]">
          <div className="border-b border-slate-200 px-5 py-4 dark:border-slate-800">
            <h1 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Send File to Computer
            </h1>
            {params && (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                Paired tool: <strong className="font-semibold text-navy-900 dark:text-slate-200">{params.toolLabel}</strong>
              </p>
            )}
          </div>

          <div className="px-5 py-5">
            {status === 'validating' && (
              <div className="flex flex-col items-center py-10 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-accent-blue dark:text-accent-cyan" />
                <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">
                  Verifying temporary session token…
                </p>
              </div>
            )}

            {status === 'unconfigured' && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Mobile transfer service not configured</p>
                  <p className="mt-1">{errorMessage}</p>
                </div>
              </div>
            )}

            {(status === 'invalid' || status === 'expired' || status === 'rejected') && (
              <div className="space-y-4 py-4 text-center">
                <AlertCircle className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
                <div>
                  <p className="font-display text-base font-bold text-navy-900 dark:text-white">
                    {status === 'expired'
                      ? 'Session Expired'
                      : status === 'rejected'
                        ? 'Connection Rejected'
                        : 'Invalid Session Link'}
                  </p>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {errorMessage}
                  </p>
                </div>
              </div>
            )}

            {status === 'connecting' && params && (
              <div className="flex flex-col items-center py-8 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-accent-blue dark:text-accent-cyan" />
                <p className="mt-3 text-sm font-semibold text-navy-900 dark:text-white">
                  Connecting directly to your desktop browser…
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Verifying one-time session and negotiating encrypted WebRTC link.
                </p>
                <span className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-accent-blue dark:text-accent-cyan" />
                  {formatCountdown(remainingMs)} remaining
                </span>
              </div>
            )}

            {status === 'error' && (
              <div className="space-y-4 py-4 text-center">
                <AlertCircle className="mx-auto h-10 w-10 text-rose-600 dark:text-rose-400" />
                <div>
                  <p className="font-display text-base font-bold text-navy-900 dark:text-white">
                    Direct Connection Failed
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {errorMessage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={retryConnection}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent-blue px-4 py-3 text-sm font-semibold text-white hover:bg-navy-600 dark:hover:bg-blue-500"
                >
                  <RefreshCw className="h-4 w-4" />
                  Retry Connection
                </button>
              </div>
            )}

            {(status === 'connected' || status === 'uploading') && params && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                    <Wifi className="h-4 w-4" />
                    Connected to Desktop
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                    <Clock className="h-3.5 w-3.5 text-accent-blue dark:text-accent-cyan" />
                    {formatCountdown(remainingMs)}
                  </span>
                </div>

                <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
                  <input
                    id={inputId}
                    type="file"
                    accept={acceptAttr}
                    multiple={params.multiple}
                    disabled={status === 'uploading'}
                    onChange={(e) => {
                      handleFileSelection(e.target.files);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                  <FileText className="mx-auto h-8 w-8 text-accent-blue dark:text-accent-cyan" />
                  <p className="mt-2 font-display text-sm font-semibold text-navy-900 dark:text-white">
                    Choose {params.multiple ? 'files' : 'a file'} from your phone
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {formatsSummary} · Max 20 MB per file
                  </p>
                  <label
                    htmlFor={inputId}
                    className={`mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-navy-800 dark:bg-accent-blue dark:hover:bg-blue-500 ${
                      status === 'uploading' ? 'pointer-events-none opacity-50' : ''
                    }`}
                  >
                    Select {params.multiple ? 'Files' : 'File'}
                  </label>
                </div>

                {(validationError || errorMessage) && (
                  <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{validationError || errorMessage}</span>
                  </div>
                )}

                {selectedFiles.length > 0 && (
                  <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">
                    {selectedFiles.map((file, idx) => (
                      <li
                        key={`${file.name}-${file.size}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-navy-900 dark:text-slate-100">
                            {file.name}
                          </p>
                          <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                        {status !== 'uploading' && (
                          <button
                            type="button"
                            onClick={() => removeFile(idx)}
                            aria-label={`Remove ${file.name}`}
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {status === 'uploading' && progress && (
                  <div className="space-y-1.5 rounded-xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-900/60 dark:bg-blue-950/30">
                    <div className="flex items-center justify-between text-xs font-medium text-navy-900 dark:text-white">
                      <span className="truncate pr-2">
                        Sending ({progress.fileIndex}/{progress.fileCount}): {progress.fileName}
                      </span>
                      <span className="tabular-nums">{progress.percent}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-accent-blue transition-all duration-150 dark:bg-accent-cyan"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-600 tabular-nums dark:text-slate-400">
                      {formatBytes(progress.sentBytes)} / {formatBytes(progress.totalBytes)} transferred directly
                    </p>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => void handleUpload()}
                  disabled={selectedFiles.length === 0 || status === 'uploading'}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-accent-blue px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-navy-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-blue-500"
                >
                  {status === 'uploading' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Directly to Desktop…
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      Upload {selectedFiles.length > 0 ? `(${selectedFiles.length})` : ''} to Desktop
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
                    Transfer Complete
                  </p>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                    Your {uploadedNames.length === 1 ? 'file was' : 'files were'} verified and
                    delivered directly to your desktop browser. You can safely close this page.
                  </p>
                </div>
                {uploadedNames.length > 0 && (
                  <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 text-left text-xs dark:divide-slate-800 dark:border-slate-700">
                    {uploadedNames.map((name, i) => (
                      <li key={`${name}-${i}`} className="truncate px-3 py-2 font-medium text-navy-900 dark:text-slate-100">
                        {name}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Direct encrypted peer-to-peer transfer. No account, no app install, and no cloud
              file storage.
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
