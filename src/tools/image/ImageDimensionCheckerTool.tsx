import { Check, Copy, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { PdfDropzone } from '../pdf/PdfDropzone';
import { PdfErrorAlert } from '../pdf/PdfProgressBar';
import { formatBytes } from '../pdf/pdfUtils';
import { loadImageFromFile, simplifyAspectRatio } from './imageUtils';

interface ImageDimRow {
  id: string;
  name: string;
  width: number;
  height: number;
  aspectRatio: string;
  megapixels: string;
  orientation: 'Landscape' | 'Portrait' | 'Square';
  size: number;
  type: string;
  previewUrl: string;
}

export default function ImageDimensionCheckerTool() {
  const [rows, setRows] = useState<ImageDimRow[]>([]);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const urlsRef = useRef<string[]>([]);

  const revokeAll = () => {
    urlsRef.current.forEach((u) => URL.revokeObjectURL(u));
    urlsRef.current = [];
  };

  useEffect(() => {
    return () => revokeAll();
  }, []);

  const handleFiles = async (incoming: File[]) => {
    setError('');
    const valid = incoming.filter((f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp|gif|svg)$/i.test(f.name));
    if (valid.length === 0) {
      setError('Please select valid image files.');
      return;
    }

    const nextRows: ImageDimRow[] = [];
    const errors: string[] = [];

    for (let i = 0; i < valid.length; i++) {
      const file = valid[i];
      try {
        const info = await loadImageFromFile(file);
        urlsRef.current.push(info.url);
        const mp = ((info.width * info.height) / 1_000_000).toFixed(2);
        const orientation =
          info.width > info.height ? 'Landscape' : info.height > info.width ? 'Portrait' : 'Square';

        nextRows.push({
          id: `${file.name}-${Date.now()}-${i}`,
          name: file.name,
          width: info.width,
          height: info.height,
          aspectRatio: simplifyAspectRatio(info.width, info.height),
          megapixels: `${mp} MP`,
          orientation,
          size: info.size,
          type: info.type,
          previewUrl: info.url,
        });
      } catch (err) {
        errors.push(err instanceof Error ? err.message : `Failed to inspect ${file.name}.`);
      }
    }

    if (nextRows.length > 0) setRows((prev) => [...prev, ...nextRows]);
    if (errors.length > 0) setError(errors.join(' '));
  };

  const handleCopyCsv = async () => {
    if (rows.length === 0) return;
    const header = 'Filename,Width (px),Height (px),Aspect Ratio,Megapixels,Orientation,File Size,MIME Type';
    const lines = rows.map(
      (r) => `"${r.name.replace(/"/g, '""')}",${r.width},${r.height},${r.aspectRatio},${r.megapixels},${r.orientation},"${formatBytes(r.size)}",${r.type}`
    );
    try {
      await navigator.clipboard.writeText([header, ...lines].join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleReset = () => {
    revokeAll();
    setRows([]);
    setError('');
  };

  return (
    <div className="space-y-6">
      <PdfDropzone
        accept="image/*,.jpg,.jpeg,.png,.webp,.gif,.svg"
        multiple
        label={rows.length > 0 ? 'Add more images to inspect' : 'Drop images to check dimensions'}
        hint="Inspect exact natural pixel width, height, aspect ratio, megapixels, orientation, and file size locally."
        onFilesSelected={handleFiles}
      />

      {error && <PdfErrorAlert message={error} />}

      {rows.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
              Inspected {rows.length} {rows.length === 1 ? 'image' : 'images'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied CSV' : 'Copy CSV Summary'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs tabular-nums">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">Image</th>
                  <th className="px-4 py-3 font-semibold">Dimensions</th>
                  <th className="px-4 py-3 font-semibold">Aspect Ratio</th>
                  <th className="px-4 py-3 font-semibold">Megapixels</th>
                  <th className="px-4 py-3 font-semibold">Orientation</th>
                  <th className="px-4 py-3 font-semibold">Size</th>
                  <th className="px-4 py-3 font-semibold">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={row.previewUrl}
                          alt={row.name}
                          className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover dark:border-slate-700"
                        />
                        <span className="max-w-[180px] truncate font-medium text-navy-900 dark:text-slate-100">
                          {row.name}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-700 dark:text-slate-200">
                      {row.width} × {row.height} px
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">
                      {row.aspectRatio}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {row.megapixels}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {row.orientation}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600 dark:text-slate-300">
                      {formatBytes(row.size)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 font-mono text-slate-500 dark:text-slate-400">
                      {row.type}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
