import { Download, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { downloadBlob, formatBytes } from '../pdf/pdfUtils';
import { estimateBase64Bytes, extensionForMime } from './imageUtils';

export default function Base64ToImageTool() {
  const [input, setInput] = useState('');
  const [fallbackMime, setFallbackMime] = useState('image/png');
  const [decoded, setDecoded] = useState<{ src: string; mime: string; width: number; height: number; bytes: number } | null>(null);
  const [error, setError] = useState('');

  const handleDecode = () => {
    setError('');
    setDecoded(null);

    const trimmed = input.trim();
    if (!trimmed) {
      setError('Paste a Base64 string or image Data URI first.');
      return;
    }

    let mime = fallbackMime;
    let src = trimmed;
    let body = trimmed;

    if (trimmed.startsWith('data:')) {
      const match = trimmed.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([\s\S]+)$/);
      if (!match) {
        setError('Invalid image Data URI format. Expected "data:image/...;base64,..."');
        return;
      }
      mime = match[1];
      body = match[2];
    } else {
      body = trimmed.replace(/\s+/g, '');
      if (!/^[A-Za-z0-9+/=_-]+$/.test(body)) {
        setError('Input contains invalid Base64 characters.');
        return;
      }
      src = `data:${fallbackMime};base64,${body}`;
    }

    const img = new Image();
    img.onload = () => {
      setDecoded({
        src,
        mime,
        width: img.naturalWidth,
        height: img.naturalHeight,
        bytes: estimateBase64Bytes(body),
      });
    };
    img.onerror = () => {
      setError('Could not decode this Base64 string into a valid image. Verify the data and MIME type.');
    };
    img.src = src;
  };

  const handleDownload = async () => {
    if (!decoded) return;
    const response = await fetch(decoded.src);
    const blob = await response.blob();
    downloadBlob(blob, `tools-master-decoded.${extensionForMime(decoded.mime)}`);
  };

  const handleReset = () => {
    setInput('');
    setDecoded(null);
    setError('');
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="b64-img-input" className="block text-sm font-medium text-navy-900 dark:text-slate-200">
            Paste Image Data URI or Raw Base64
          </label>
          <select
            aria-label="Fallback MIME type for raw Base64"
            value={fallbackMime}
            onChange={(e) => setFallbackMime(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="image/png">Raw fallback: PNG</option>
            <option value="image/jpeg">Raw fallback: JPG</option>
            <option value="image/webp">Raw fallback: WebP</option>
            <option value="image/gif">Raw fallback: GIF</option>
            <option value="image/svg+xml">Raw fallback: SVG</option>
          </select>
        </div>
        <textarea
          id="b64-img-input"
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="data:image/png;base64,iVBORw0KGgoAAAANSUhEUg..."
          className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs text-slate-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleDecode}
          className="inline-flex min-h-[42px] items-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white hover:bg-navy-800 dark:bg-blue-600"
        >
          Decode Image
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      {error && <PdfErrorAlert message={error} />}

      {decoded && (
        <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-emerald-900 tabular-nums dark:text-emerald-200">
              {decoded.mime} · {decoded.width} × {decoded.height} px · ~{formatBytes(decoded.bytes)}
            </p>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg bg-emerald-700 px-4 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
            >
              <Download className="h-3.5 w-3.5" />
              Download Image
            </button>
          </div>
          <div className="flex justify-center rounded-lg border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
            <img src={decoded.src} alt="Decoded output" className="max-h-72 max-w-full object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
