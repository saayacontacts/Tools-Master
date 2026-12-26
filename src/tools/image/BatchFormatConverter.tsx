import JSZip from 'jszip';
import { Download, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert, PdfProgressBar } from '../pdf/PdfProgressBar';
import { downloadBlob, formatBytes, safeBaseName } from '../pdf/pdfUtils';
import { canvasToBlob, loadImageFromFile } from './imageUtils';

interface BatchFormatConverterProps {
  accept: string;
  acceptedExtensions: string[];
  targetMime: 'image/png' | 'image/jpeg';
  targetExt: 'png' | 'jpg';
  dropzoneLabel: string;
  dropzoneHint: string;
  showBackgroundFill?: boolean;
  showQuality?: boolean;
  zipSuffix: string;
}

interface ConvertedItem {
  id: string;
  originalName: string;
  outputName: string;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
  blob: Blob;
  previewUrl: string;
}

export function BatchFormatConverter({
  accept,
  acceptedExtensions,
  targetMime,
  targetExt,
  dropzoneLabel,
  dropzoneHint,
  showBackgroundFill = false,
  showQuality = false,
  zipSuffix,
}: BatchFormatConverterProps) {
  const [quality, setQuality] = useState(0.9);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [files, setFiles] = useState<File[]>([]);
  const [results, setResults] = useState<ConvertedItem[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number; label: string } | null>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const revokePreviews = () => {
    previewUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    previewUrlsRef.current = [];
  };

  useEffect(() => {
    return () => revokePreviews();
  }, []);

  const convertBatch = async (incomingFiles: File[], targetBg: string, targetQ: number) => {
    setError('');
    setLoading(true);
    revokePreviews();
    setResults([]);

    const output: ConvertedItem[] = [];
    const errors: string[] = [];

    for (let i = 0; i < incomingFiles.length; i++) {
      const file = incomingFiles[i];
      setProgress({
        current: i + 1,
        total: incomingFiles.length,
        label: `Converting ${file.name}…`,
      });
      try {
        const info = await loadImageFromFile(file);
        try {
          const canvas = document.createElement('canvas');
          canvas.width = info.width;
          canvas.height = info.height;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('Canvas context unavailable.');

          if (targetMime === 'image/jpeg') {
            ctx.fillStyle = targetBg;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(info.img, 0, 0);

          const blob = await canvasToBlob(canvas, targetMime, showQuality ? targetQ : undefined);
          const previewUrl = URL.createObjectURL(blob);
          previewUrlsRef.current.push(previewUrl);
          canvas.width = 0;
          canvas.height = 0;

          output.push({
            id: `${file.name}-${Date.now()}-${i}`,
            originalName: file.name,
            outputName: `${safeBaseName(file.name)}.${targetExt}`,
            originalSize: file.size,
            outputSize: blob.size,
            width: info.width,
            height: info.height,
            blob,
            previewUrl,
          });
        } finally {
          URL.revokeObjectURL(info.url);
        }
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to convert ${file.name}.`);
      }
    }

    setResults(output);
    if (errors.length > 0) setError(errors.join(' '));
    setProgress(null);
    setLoading(false);
  };

  const handleFilesSelected = async (incoming: File[]) => {
    const extRegex = new RegExp(`\\.(${acceptedExtensions.join('|')})$`, 'i');
    const valid = incoming.filter((f) => extRegex.test(f.name) || f.type.startsWith('image/'));
    if (valid.length === 0) {
      setError(`Please select valid ${acceptedExtensions.join(', ').toUpperCase()} image files.`);
      return;
    }
    const nextFiles = [...files, ...valid];
    setFiles(nextFiles);
    await convertBatch(nextFiles, bgColor, quality);
  };

  const handleDownloadZip = async () => {
    if (results.length === 0) return;
    setLoading(true);
    try {
      const zip = new JSZip();
      results.forEach((item, idx) => {
        const name = results.filter((r) => r.outputName === item.outputName).length > 1
          ? `${safeBaseName(item.originalName)}-${idx + 1}.${targetExt}`
          : item.outputName;
        zip.file(name, item.blob);
      });
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `tools-master-${zipSuffix}.zip`);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    revokePreviews();
    setFiles([]);
    setResults([]);
    setError('');
    setProgress(null);
  };

  return (
    <div className="space-y-6">
      {(showBackgroundFill || showQuality) && (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/50">
          {showQuality && (
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <label htmlFor="conv-quality">JPG Quality</label>
                <span className="font-mono tabular-nums">{Math.round(quality * 100)}%</span>
              </div>
              <input
                id="conv-quality"
                type="range"
                min={0.5}
                max={0.98}
                step={0.02}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2 w-full accent-navy-900 dark:accent-blue-500"
              />
            </div>
          )}

          {showBackgroundFill && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <label htmlFor="conv-bg" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Transparency Fill Color
                </label>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Used wherever source pixels are transparent.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="conv-bg"
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5 dark:border-slate-700"
                />
                <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{bgColor.toUpperCase()}</span>
              </div>
            </div>
          )}

          {files.length > 0 && (
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => convertBatch(files, bgColor, quality)}
                disabled={loading}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-navy-900 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                Re-convert with Updated Settings
              </button>
            </div>
          )}
        </div>
      )}

      <PdfDropzone
        accept={accept}
        multiple
        label={dropzoneLabel}
        hint={dropzoneHint}
        disabled={loading}
        onFilesSelected={handleFilesSelected}
      />

      {error && <PdfErrorAlert message={error} />}
      {progress && <PdfProgressBar {...progress} />}

      {results.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
              Converted {results.length} {results.length === 1 ? 'image' : 'images'} locally
            </p>
            <div className="flex items-center gap-2">
              {results.length > 1 && (
                <button
                  type="button"
                  onClick={handleDownloadZip}
                  disabled={loading}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-navy-900 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-navy-800 dark:bg-blue-600"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download All as ZIP
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
            {results.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={item.previewUrl}
                    alt={item.outputName}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 bg-slate-100 object-cover dark:border-slate-700"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-navy-900 dark:text-slate-100">
                      {item.outputName}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {item.width}×{item.height} px · {formatBytes(item.originalSize)} → {formatBytes(item.outputSize)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => downloadBlob(item.blob, item.outputName)}
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {targetExt.toUpperCase()}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
