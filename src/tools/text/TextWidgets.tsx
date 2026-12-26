import { Check, Copy, Download, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { downloadBlob } from '../pdf/pdfUtils';

export function CopyTextButton({
  text,
  label = 'Copy',
  disabled = false,
}: {
  text: string;
  label?: string;
  disabled?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      disabled={disabled || !text}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

export function DownloadTextButton({
  text,
  filename,
  mimeType = 'text/plain;charset=utf-8',
  label = 'Download',
  disabled = false,
}: {
  text: string;
  filename: string;
  mimeType?: string;
  label?: string;
  disabled?: boolean;
}) {
  const handleDownload = () => {
    if (!text) return;
    const blob = new Blob([text], { type: mimeType });
    downloadBlob(blob, filename);
  };

  return (
    <button
      type="button"
      onClick={handleDownload}
      disabled={disabled || !text}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
    >
      <Download className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

export function ClearTextButton({
  onClick,
  disabled = false,
  label = 'Clear',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-rose-400"
    >
      <Trash2 className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
