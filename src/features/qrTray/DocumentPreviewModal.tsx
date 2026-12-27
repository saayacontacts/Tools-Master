import {
  AlertCircle,
  Download,
  FileDown,
  FilePenLine,
  FileText,
  Loader2,
  Printer,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { downloadBlob, downloadBytes, formatBytes } from '../../tools/pdf/pdfUtils';
import {
  exportTextToPdfBytes,
  isLegacyDocFile,
  parseDocxFile,
  saveTextToDocxFile,
} from './docxUtils';
import { useQrTray } from './QrTrayContext';

/**
 * Real in-app Preview / Edit / Print modal for temporary documents in RAM.
 * - Images: full object-URL preview + clean direct print via .scan-print-portal
 * - PDFs: native browser PDF preview + download + quick jump to Scan, Edit & Print Studio
 * - DOCX: real jszip extraction, in-memory text editing, save updated .docx, export PDF (pdf-lib), & clean print
 * - Legacy .doc: honest notice (binary Word 97-2003 cannot be parsed client-side)
 */
export function DocumentPreviewModal() {
  const { items, previewState, closePreview, replaceItemFile, openToolWithItems } = useQrTray();

  const item = previewState ? items.find((it) => it.id === previewState.itemId) ?? null : null;
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [docText, setDocText] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const [busyAction, setBusyAction] = useState<'save' | 'pdf' | null>(null);
  const [printReady, setPrintReady] = useState(false);

  useEffect(() => {
    if (!previewState || !item) return;
    setMode(previewState.mode === 'edit' ? 'edit' : 'preview');
    setError('');
    setSavedNotice('');
    setDocText('');

    if (item.kind === 'docx') {
      let cancelled = false;
      setLoading(true);
      parseDocxFile(item.file)
        .then((parsed) => {
          if (cancelled) return;
          setDocText(parsed.plainText);
          if (previewState.mode === 'print') {
            setPrintReady(true);
            window.setTimeout(() => {
              if (!cancelled) window.print();
            }, 180);
          }
        })
        .catch((err) => {
          if (cancelled) return;
          setError(err instanceof Error ? err.message : 'Unable to parse this .docx file.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }

    if (item.kind === 'doc' && isLegacyDocFile(item.file)) {
      setError(
        'Legacy binary .doc files (Word 97–2003) cannot be previewed or edited directly in the browser. Please re-save this file as .docx or .pdf and upload it again.'
      );
    }

    if (item.kind === 'image' && previewState.mode === 'print') {
      setPrintReady(true);
      const t = window.setTimeout(() => window.print(), 180);
      return () => window.clearTimeout(t);
    }
  }, [previewState, item]);

  useEffect(() => {
    if (!previewState) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') closePreview();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewState, closePreview]);

  useEffect(() => {
    if (!printReady) return;
    const onAfterPrint = () => setPrintReady(false);
    window.addEventListener('afterprint', onAfterPrint);
    return () => window.removeEventListener('afterprint', onAfterPrint);
  }, [printReady]);

  if (!previewState || !item) return null;

  const handleSaveDocx = async () => {
    if (item.kind !== 'docx') return;
    setBusyAction('save');
    setError('');
    try {
      const updated = await saveTextToDocxFile(item.file, docText);
      replaceItemFile(item.id, updated);
      setSavedNotice('Saved changes in temporary session memory.');
      window.setTimeout(() => setSavedNotice(''), 2800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save updated .docx file.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDownloadDocx = async () => {
    if (item.kind !== 'docx') return;
    try {
      const updated = await saveTextToDocxFile(item.file, docText);
      downloadBlob(updated, item.file.name);
    } catch {
      downloadBlob(item.file, item.file.name);
    }
  };

  const handleExportPdf = async () => {
    if (item.kind !== 'docx') return;
    setBusyAction('pdf');
    setError('');
    try {
      const pdfBytes = await exportTextToPdfBytes(item.file.name, docText);
      const outName = item.file.name.replace(/\.docx?$/i, '') + '.pdf';
      downloadBytes(pdfBytes, outName, 'application/pdf');
      setSavedNotice(`Exported ${outName}.`);
      window.setTimeout(() => setSavedNotice(''), 2800);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to export PDF.');
    } finally {
      setBusyAction(null);
    }
  };

  const handlePrint = () => {
    setPrintReady(true);
    window.setTimeout(() => window.print(), 120);
  };

  const wordCount = docText.trim() ? docText.trim().split(/\s+/).length : 0;

  const printPortal =
    printReady && (item.kind === 'docx' || item.kind === 'image')
      ? createPortal(
          <div className="scan-print-portal">
            <div className="scan-print-sheet scan-print-grid-1" style={{ padding: '16mm' }}>
              {item.kind === 'image' && item.previewUrl ? (
                <div className="scan-print-cell">
                  <img src={item.previewUrl} alt={item.file.name} />
                </div>
              ) : (
                <div style={{ fontFamily: 'sans-serif', color: '#111827', width: '100%' }}>
                  <h1
                    style={{
                      fontSize: '18pt',
                      fontWeight: 700,
                      marginBottom: '10pt',
                      borderBottom: '1px solid #d1d5db',
                      paddingBottom: '6pt',
                    }}
                  >
                    {item.file.name.replace(/\.[^.]+$/, '')}
                  </h1>
                  {docText.split(/\r?\n/).map((line, idx) => (
                    <p
                      key={idx}
                      style={{
                        fontSize: '11pt',
                        lineHeight: 1.55,
                        margin: '0 0 8pt 0',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {line || '\u00A0'}
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/70 p-3 backdrop-blur-xs sm:p-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="doc-preview-modal-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) closePreview();
        }}
      >
        <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#111B2E]">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-accent-blue dark:text-cyan-300">
                <span className="uppercase">{item.kind}</span>
                <span className="text-slate-400">·</span>
                <span className="text-slate-500 tabular-nums dark:text-slate-400">
                  {formatBytes(item.file.size)}
                </span>
                {item.kind === 'docx' && !loading && !error && (
                  <>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500 tabular-nums dark:text-slate-400">
                      {wordCount} words
                    </span>
                  </>
                )}
              </div>
              <h2
                id="doc-preview-modal-title"
                className="mt-0.5 truncate font-display text-base font-bold text-navy-900 sm:text-lg dark:text-white"
              >
                {item.file.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={closePreview}
              aria-label="Close document preview"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* DOCX Toolbar */}
          {item.kind === 'docx' && !loading && !error && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/50">
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setMode('preview')}
                  className={`rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    mode === 'preview'
                      ? 'bg-accent-blue text-white'
                      : 'text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                    mode === 'edit'
                      ? 'bg-accent-blue text-white'
                      : 'text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
                  }`}
                >
                  <FilePenLine className="h-3.5 w-3.5" />
                  Edit Text
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {mode === 'edit' && (
                  <button
                    type="button"
                    onClick={() => void handleSaveDocx()}
                    disabled={busyAction !== null}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {busyAction === 'save' ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    Save in Session
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleDownloadDocx()}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download .docx
                </button>
                <button
                  type="button"
                  onClick={() => void handleExportPdf()}
                  disabled={busyAction !== null}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-accent-blue px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-600 disabled:opacity-60"
                >
                  {busyAction === 'pdf' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <FileDown className="h-3.5 w-3.5" />
                  )}
                  Convert to PDF
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </button>
              </div>
            </div>
          )}

          {/* Body */}
          <div className="flex-1 overflow-y-auto bg-slate-100/70 p-4 sm:p-5 dark:bg-slate-950/40">
            {savedNotice && (
              <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                {savedNotice}
              </div>
            )}

            {loading && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Loader2 className="h-8 w-8 animate-spin text-accent-blue dark:text-cyan-300" />
                <p className="mt-3 text-sm font-medium text-navy-900 dark:text-white">
                  Reading document locally in browser memory…
                </p>
              </div>
            )}

            {!loading && error && (
              <div className="mx-auto max-w-lg rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <p className="font-semibold">Unable to process this document</p>
                    <p className="mt-1 text-xs leading-relaxed">{error}</p>
                    <button
                      type="button"
                      onClick={() => downloadBlob(item.file, item.file.name)}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Original File
                    </button>
                  </div>
                </div>
              </div>
            )}

            {!loading && !error && item.kind === 'image' && item.previewUrl && (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={item.previewUrl}
                  alt={item.file.name}
                  className="max-h-[62vh] w-auto rounded-lg border border-slate-200 bg-white object-contain shadow-sm dark:border-slate-700"
                />
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      closePreview();
                      openToolWithItems('scan-edit-print', [item]);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-2 text-xs font-semibold text-white hover:bg-navy-600"
                  >
                    <FilePenLine className="h-3.5 w-3.5" />
                    Edit in Studio
                  </button>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print Image
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.file, item.file.name)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download
                  </button>
                </div>
              </div>
            )}

            {!loading && !error && item.kind === 'pdf' && item.previewUrl && (
              <div className="flex flex-col gap-3">
                <iframe
                  title={`Preview of ${item.file.name}`}
                  src={item.previewUrl}
                  className="h-[62vh] w-full rounded-lg border border-slate-200 bg-white dark:border-slate-700"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      closePreview();
                      openToolWithItems('scan-edit-print', [item]);
                    }}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-accent-blue px-4 py-2 text-xs font-semibold text-white hover:bg-navy-600"
                  >
                    <FilePenLine className="h-3.5 w-3.5" />
                    Open in Edit &amp; Print Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadBlob(item.file, item.file.name)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </button>
                </div>
              </div>
            )}

            {!loading && !error && item.kind === 'docx' && (
              <div className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7 dark:border-slate-700 dark:bg-[#0D1526]">
                {mode === 'edit' ? (
                  <div className="space-y-2">
                    <label
                      htmlFor="docx-editor-textarea"
                      className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                    >
                      Document Text Editor (changes stay in temporary browser memory until downloaded)
                    </label>
                    <textarea
                      id="docx-editor-textarea"
                      value={docText}
                      onChange={(e) => setDocText(e.target.value)}
                      rows={18}
                      className="w-full rounded-lg border border-slate-300 bg-white p-3.5 font-sans text-sm leading-relaxed text-navy-900 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Note: Saving edits rebuilds paragraph text cleanly inside the .docx file; complex tables, images, or custom XML styling may simplify.
                    </p>
                  </div>
                ) : docText.trim() ? (
                  <article className="space-y-3 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                    {docText.split(/\n{2,}/).map((para, idx) => (
                      <p key={idx} className="whitespace-pre-wrap">
                        {para}
                      </p>
                    ))}
                  </article>
                ) : (
                  <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                    <FileText className="mx-auto mb-2 h-8 w-8 opacity-50" />
                    No extractable text found in this document.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer Privacy Note */}
          <div className="flex items-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>
              Processed locally in browser memory only. Closing or reloading removes all temporary document data.
            </span>
          </div>
        </div>
      </div>
      {printPortal}
    </>
  );
}
