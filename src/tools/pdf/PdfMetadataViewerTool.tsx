import { Check, Copy, Download, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { PdfDropzone } from './PdfDropzone';
import { PdfErrorAlert } from './PdfProgressBar';
import {
  downloadBlob,
  formatBytes,
  loadPdfDocument,
  readFileAsBytes,
  safeBaseName,
} from './pdfUtils';

interface PageDimRow {
  page: number;
  widthPt: number;
  heightPt: number;
  widthMm: number;
  heightMm: number;
  rotation: number;
}

interface MetadataReport {
  filename: string;
  fileSizeBytes: number;
  pageCount: number;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  creationDate: string;
  modificationDate: string;
  pages: PageDimRow[];
}

export default function PdfMetadataViewerTool() {
  const [report, setReport] = useState<MetadataReport | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleFile = async (incoming: File[]) => {
    setError('');
    setReport(null);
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
      const pages = doc.getPages().map((page, index) => {
        const { width, height } = page.getSize();
        return {
          page: index + 1,
          widthPt: Number(width.toFixed(1)),
          heightPt: Number(height.toFixed(1)),
          widthMm: Number((width * 0.352778).toFixed(1)),
          heightMm: Number((height * 0.352778).toFixed(1)),
          rotation: page.getRotation().angle,
        };
      });

      setReport({
        filename: file.name,
        fileSizeBytes: file.size,
        pageCount: doc.getPageCount(),
        title: doc.getTitle() || '—',
        author: doc.getAuthor() || '—',
        subject: doc.getSubject() || '—',
        keywords: doc.getKeywords() || '—',
        creator: doc.getCreator() || '—',
        producer: doc.getProducer() || '—',
        creationDate: doc.getCreationDate()?.toISOString() || '—',
        modificationDate: doc.getModificationDate()?.toISOString() || '—',
        pages,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect PDF metadata.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyJson = async () => {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDownloadJson = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `${safeBaseName(report.filename)}-metadata.json`);
  };

  return (
    <div className="space-y-6">
      {!report ? (
        <PdfDropzone
          label="Drop a PDF to inspect metadata"
          hint="Read title, author, subject, keywords, creator software, timestamps, and per-page dimensions locally."
          disabled={loading}
          onFilesSelected={handleFile}
        />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">{report.filename}</p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {report.pageCount} {report.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(report.fileSizeBytes)}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied JSON' : 'Copy JSON'}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Download className="h-3.5 w-3.5" />
                Download JSON
              </button>
              <button
                type="button"
                onClick={() => {
                  setReport(null);
                  setError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                <tr>
                  <th className="w-44 px-4 py-3 font-semibold">Property</th>
                  <th className="px-4 py-3 font-semibold">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {[
                  ['Title', report.title],
                  ['Author', report.author],
                  ['Subject', report.subject],
                  ['Keywords', report.keywords],
                  ['Creator Application', report.creator],
                  ['PDF Producer', report.producer],
                  ['Created Date (UTC)', report.creationDate],
                  ['Modified Date (UTC)', report.modificationDate],
                  ['Total Pages', String(report.pageCount)],
                  ['File Size', `${formatBytes(report.fileSizeBytes)} (${report.fileSizeBytes.toLocaleString()} bytes)`],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td className="px-4 py-2.5 font-medium text-navy-900 dark:text-slate-200">{label}</td>
                    <td className="break-all px-4 py-2.5 font-mono text-slate-600 dark:text-slate-300">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 dark:text-white">
              Page Dimensions ({report.pages.length})
            </h3>
            <div className="mt-3 max-h-64 overflow-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-xs tabular-nums">
                <thead className="sticky top-0 bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5 font-semibold">Page</th>
                    <th className="px-4 py-2.5 font-semibold">Size (pt)</th>
                    <th className="px-4 py-2.5 font-semibold">Size (mm)</th>
                    <th className="px-4 py-2.5 font-semibold">Rotation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {report.pages.map((p) => (
                    <tr key={p.page}>
                      <td className="px-4 py-2 font-medium text-navy-900 dark:text-slate-200">{p.page}</td>
                      <td className="px-4 py-2 font-mono text-slate-600 dark:text-slate-300">
                        {p.widthPt} × {p.heightPt}
                      </td>
                      <td className="px-4 py-2 font-mono text-slate-600 dark:text-slate-300">
                        {p.widthMm} × {p.heightMm}
                      </td>
                      <td className="px-4 py-2 text-slate-600 dark:text-slate-300">{p.rotation}°</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {error && <PdfErrorAlert message={error} />}
    </div>
  );
}
