import { Download, RotateCcw } from 'lucide-react';
import { StandardFonts, rgb } from 'pdf-lib';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert } from './PdfProgressBar';
import {
  downloadBytes,
  formatBytes,
  loadPdfDocument,
  readFileAsBytes,
  safeBaseName,
} from './pdfUtils';

type Position =
  | 'bottom-center'
  | 'bottom-right'
  | 'bottom-left'
  | 'top-center'
  | 'top-right'
  | 'top-left';

type NumberFormat = 'number' | 'page-x' | 'x-slash-n' | 'page-x-of-n';

function formatLabel(format: NumberFormat, current: number, total: number): string {
  switch (format) {
    case 'number':
      return `${current}`;
    case 'page-x':
      return `Page ${current}`;
    case 'x-slash-n':
      return `${current} / ${total}`;
    case 'page-x-of-n':
      return `Page ${current} of ${total}`;
  }
}

export default function AddPageNumbersTool() {
  const [source, setSource] = useState<{ name: string; size: number; pageCount: number; bytes: Uint8Array } | null>(null);
  const [position, setPosition] = useState<Position>('bottom-center');
  const [format, setFormat] = useState<NumberFormat>('page-x-of-n');
  const [fontSize, setFontSize] = useState(11);
  const [margin, setMargin] = useState(24);
  const [startNumber, setStartNumber] = useState(1);
  const [skipFirstPage, setSkipFirstPage] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ bytes: Uint8Array; filename: string } | null>(null);

  const handleFile = async (incoming: File[]) => {
    setError('');
    setResult(null);
    const file = incoming[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid PDF file.');
      return;
    }

    setLoading(true);
    try {
      const bytes = await readFileAsBytes(file);
      const doc = await loadPdfDocument(bytes);
      setSource({ name: file.name, size: file.size, pageCount: doc.getPageCount(), bytes });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to read PDF.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async () => {
    if (!source) return;
    setError('');
    setLoading(true);
    try {
      const doc = await loadPdfDocument(source.bytes);
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const pages = doc.getPages();
      const numberedTotal = skipFirstPage ? Math.max(0, pages.length - 1) : pages.length;

      pages.forEach((page, index) => {
        if (skipFirstPage && index === 0) return;

        const displayNum = startNumber + (skipFirstPage ? index - 1 : index);
        const totalDisplay = startNumber - 1 + numberedTotal;
        const text = formatLabel(format, displayNum, totalDisplay);
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        const { width, height } = page.getSize();

        let x = (width - textWidth) / 2;
        if (position.endsWith('left')) x = margin;
        if (position.endsWith('right')) x = Math.max(margin, width - textWidth - margin);

        const y = position.startsWith('top') ? Math.max(margin, height - margin - fontSize) : margin;

        page.drawText(text, {
          x,
          y,
          size: fontSize,
          font,
          color: rgb(0.2, 0.25, 0.33),
        });
      });

      const outBytes = await doc.save({ useObjectStreams: true });
      setResult({
        bytes: outBytes,
        filename: `${safeBaseName(source.name)}-numbered.pdf`,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add page numbers.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setSource(null);
    setResult(null);
    setError('');
  };

  return (
    <div className="space-y-6">
      {!source ? (
        <PdfDropzone
          label="Drop a PDF to add page numbers"
          hint="Stamp clean header or footer page numbers with custom formatting, font size, margins, and cover-page skipping."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{source.name}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {source.pageCount} {source.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(source.size)}
              </p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Change File
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="pn-position" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Position
              </label>
              <select
                id="pn-position"
                value={position}
                onChange={(e) => setPosition(e.target.value as Position)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="bottom-center">Bottom Center</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="top-center">Top Center</option>
                <option value="top-right">Top Right</option>
                <option value="top-left">Top Left</option>
              </select>
            </div>

            <div>
              <label htmlFor="pn-format" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Number Format
              </label>
              <select
                id="pn-format"
                value={format}
                onChange={(e) => setFormat(e.target.value as NumberFormat)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="page-x-of-n">Page 1 of {source.pageCount}</option>
                <option value="x-slash-n">1 / {source.pageCount}</option>
                <option value="page-x">Page 1</option>
                <option value="number">1</option>
              </select>
            </div>

            <div>
              <label htmlFor="pn-start" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Starting Number
              </label>
              <input
                id="pn-start"
                type="number"
                min={1}
                value={startNumber}
                onChange={(e) => setStartNumber(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="pn-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Font Size ({fontSize} pt)
              </label>
              <input
                id="pn-size"
                type="range"
                min={8}
                max={20}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="mt-2.5 w-full accent-navy-900 dark:accent-blue-500"
              />
            </div>

            <div>
              <label htmlFor="pn-margin" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Edge Margin ({margin} pt)
              </label>
              <input
                id="pn-margin"
                type="range"
                min={12}
                max={64}
                value={margin}
                onChange={(e) => setMargin(Number(e.target.value))}
                className="mt-2.5 w-full accent-navy-900 dark:accent-blue-500"
              />
            </div>

            <div className="flex items-end pb-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={skipFirstPage}
                  onChange={(e) => setSkipFirstPage(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-navy-900 dark:accent-blue-500"
                />
                Skip cover page (page 1)
              </label>
            </div>
          </div>

          <button
            type="button"
            onClick={handleApply}
            disabled={loading}
            className="inline-flex min-h-[42px] items-center justify-center rounded-lg bg-navy-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-800 disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            {loading ? 'Adding Page Numbers…' : 'Add Page Numbers'}
          </button>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}

      {result && (
        <div className="flex flex-col gap-4 rounded-xl border border-emerald-200 bg-emerald-50/70 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div>
            <p className="font-display text-sm font-semibold text-emerald-900 dark:text-emerald-200">
              Numbered PDF ready
            </p>
            <p className="mt-0.5 text-xs text-emerald-800 tabular-nums dark:text-emerald-300">
              {result.filename} · {formatBytes(result.bytes.byteLength)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => downloadBytes(result.bytes, result.filename)}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-800 dark:bg-emerald-600"
          >
            <Download className="h-4 w-4" />
            Download PDF
          </button>
        </div>
      )}
    </div>
  );
}
