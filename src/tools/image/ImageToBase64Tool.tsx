import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { downloadBlob, formatBytes, safeBaseName } from '../pdf/pdfUtils';
import { loadImageFromFile } from './imageUtils';

type OutputMode = 'data-uri' | 'raw' | 'html' | 'css';

export default function ImageToBase64Tool() {
  const [dataUri, setDataUri] = useState('');
  const [meta, setMeta] = useState<{ name: string; size: number; type: string; width: number; height: number } | null>(null);
  const [mode, setMode] = useState<OutputMode>('data-uri');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (incoming: File[]) => {
    setError('');
    setDataUri('');
    setMeta(null);
    const file = incoming[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && !/\.(jpe?g|png|webp|gif|svg)$/i.test(file.name)) {
      setError('Please select a valid image file (JPG, PNG, WebP, GIF, or SVG).');
      return;
    }

    try {
      const encoded = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      let width = 0;
      let height = 0;
      try {
        const info = await loadImageFromFile(file);
        width = info.width;
        height = info.height;
        URL.revokeObjectURL(info.url);
      } catch {
        // Non-raster or restricted SVG still encodes validly as Base64
      }

      setDataUri(encoded);
      setMeta({ name: file.name, size: file.size, type: file.type || 'image/unknown', width, height });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to encode image.');
    }
  };

  const rawBase64 = dataUri.includes(',') ? dataUri.split(',')[1] : dataUri;

  const formattedOutput = (() => {
    if (!dataUri) return '';
    switch (mode) {
      case 'data-uri':
        return dataUri;
      case 'raw':
        return rawBase64;
      case 'html':
        return `<img src="${dataUri}" alt="${meta?.name || 'Image'}" />`;
      case 'css':
        return `background-image: url("${dataUri}");`;
    }
  })();

  const handleCopy = async () => {
    if (!formattedOutput) return;
    try {
      await navigator.clipboard.writeText(formattedOutput);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadTxt = () => {
    if (!formattedOutput) return;
    downloadBlob(
      new Blob([formattedOutput], { type: 'text/plain;charset=utf-8' }),
      `${safeBaseName(meta?.name || 'image')}-base64.txt`
    );
  };

  return (
    <div className="space-y-6">
      {!dataUri ? (
        <PdfDropzone
          accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg"
          label="Drop an image to encode as Base64"
          hint="Generate copy-ready Data URIs, raw Base64 strings, HTML <img> tags, or CSS background snippets."
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          {meta && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={dataUri}
                  alt={meta.name}
                  className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-white object-contain"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{meta.name}</p>
                  <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    {meta.width > 0 ? `${meta.width}×${meta.height} px · ` : ''}
                    {formatBytes(meta.size)} → {formattedOutput.length.toLocaleString()} chars
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDataUri('');
                  setMeta(null);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Change Image
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'data-uri', label: 'Data URI' },
                { id: 'raw', label: 'Raw Base64' },
                { id: 'html', label: 'HTML <img>' },
                { id: 'css', label: 'CSS Background' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMode(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  mode === opt.id
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div>
            <label htmlFor="img-b64-out" className="sr-only">
              Encoded Base64 output
            </label>
            <textarea
              id="img-b64-out"
              readOnly
              rows={8}
              value={formattedOutput}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white hover:bg-navy-800 dark:bg-blue-600"
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied!' : 'Copy Output'}
            </button>
            <button
              type="button"
              onClick={handleDownloadTxt}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Download className="h-4 w-4" />
              Download .txt
            </button>
          </div>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
    </div>
  );
}
