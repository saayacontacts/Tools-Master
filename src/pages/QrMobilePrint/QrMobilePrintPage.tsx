import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Image as ImageIcon,
  Layers,
  Loader2,
  Printer,
  QrCode,
  RefreshCw,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  UploadCloud,
  Wifi,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { FAQAccordion } from '../../components/FAQ/FAQAccordion';
import { SEOHead } from '../../components/SEO/SEOHead';
import { SocialShareBar } from '../../components/SocialShare/SocialShareBar';
import { getCanonicalUrl, siteConfig } from '../../config/site';
import {
  applyDynamicPrintPageRule,
  buildDownloadablePdfForDoc,
  detectLocalPrintKind,
  getMarginMm,
  getPaperSizeMm,
  getSelectedPages,
  preparePrintDocument,
} from '../../features/qrMobilePrint/printEngine';
import {
  formatPrintCountdown,
  PRINT_ACCEPTED_FORMATS,
  PRINT_MAX_FILE_BYTES,
} from '../../features/qrMobilePrint/printProtocol';
import {
  DEFAULT_PRINT_SETTINGS,
  PAPER_SIZES_MM,
  QR_PRINT_FAQS,
  type PaperSize,
  type PrintColorMode,
  type PrintDocumentItem,
  type PrintDocumentPage,
  type PrintDuplexMode,
  type PrintLayout,
  type PrintMarginsMode,
  type PrintOrientation,
  type PrintRangeMode,
  type PrintScaling,
  type PrintSettings,
} from '../../features/qrMobilePrint/types';
import { useDesktopPrintSession } from '../../features/qrMobilePrint/useDesktopPrintSession';
import { downloadBlob, downloadBytes, formatBytes } from '../../tools/pdf/pdfUtils';

const FEATURES = [
  { icon: Smartphone, title: 'No App Installation', desc: 'Works straight in Android & iOS mobile browsers.' },
  { icon: ShieldCheck, title: 'No User Registration', desc: 'Zero accounts, logins, or personal profiles needed.' },
  { icon: FileText, title: 'PDF, DOCX & Images', desc: 'Supports PDF, Word (.docx), JPG, PNG & WEBP.' },
  { icon: Layers, title: 'Multiple File Upload', desc: 'Send batches or upload more files anytime.' },
  { icon: SlidersHorizontal, title: 'Advanced Print Settings', desc: 'Paper size, orientation, range, layout, B&W & copies.' },
  { icon: Sparkles, title: 'Secure Temporary Upload', desc: 'Encrypted WebRTC session that clears automatically.' },
  { icon: Zap, title: 'Fast Printing Workflow', desc: 'Go from phone scan to print dialog in seconds.' },
] as const;

const HOW_IT_WORKS = [
  { num: '01', title: 'Open QR Mobile Print', desc: 'Open this page on your desktop or laptop connected to a printer.' },
  { num: '02', title: 'Generate Unique QR Code', desc: 'Click "Start Printing" to create an encrypted one-time session QR.' },
  { num: '03', title: 'Scan With Your Phone', desc: 'Point your iPhone or Android camera at the large QR code on screen.' },
  { num: '04', title: 'Upload Documents', desc: 'Select PDFs, DOCX, images, or snap a photo from your phone camera.' },
  { num: '05', title: 'Configure Print Settings', desc: 'Pick paper size, orientation, page range, copies, color & layout.' },
  { num: '06', title: 'Start Printing', desc: 'Click Print Document and select your printer in the system dialog.' },
] as const;

function chunkPages<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    out.push(arr.slice(i, i + size));
  }
  return out;
}

export function QrMobilePrintPage() {
  const dashboardRef = useRef<HTMLElement | null>(null);
  const localInputId = useId();

  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [docs, setDocs] = useState<PrintDocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [settings, setSettings] = useState<PrintSettings>(DEFAULT_PRINT_SETTINGS);
  const [localError, setLocalError] = useState('');
  const [isPrinting, setIsPrinting] = useState(false);
  const [printToast, setPrintToast] = useState('');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());

  const revokeUrls = useCallback(() => {
    objectUrlsRef.current.forEach((url) => {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore already revoked URLs.
      }
    });
    objectUrlsRef.current.clear();
  }, []);

  useEffect(() => {
    const cleanup = () => revokeUrls();
    window.addEventListener('beforeunload', cleanup);
    window.addEventListener('pagehide', cleanup);
    return () => {
      window.removeEventListener('beforeunload', cleanup);
      window.removeEventListener('pagehide', cleanup);
      cleanup();
    };
  }, [revokeUrls]);

  const ingestFiles = useCallback(async (files: File[], source: 'qr' | 'desktop') => {
    setLocalError('');
    for (const file of files) {
      const kind = detectLocalPrintKind(file);
      if (!kind) {
        setLocalError(`${file.name} is unsupported. Use PDF, DOCX, DOC, JPG, JPEG, PNG, or WEBP.`);
        continue;
      }
      if (file.size <= 0) {
        setLocalError(`${file.name} is empty (0 bytes).`);
        continue;
      }
      if (file.size > PRINT_MAX_FILE_BYTES) {
        setLocalError(`${file.name} exceeds the 20 MB per-file limit.`);
        continue;
      }

      const id = `qmp_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`;
      const placeholder: PrintDocumentItem = {
        id,
        file,
        kind,
        name: file.name,
        size: file.size,
        source,
        rotationDeg: 0,
        pageCount: 0,
        pages: [],
        previewUrl: null,
        loading: true,
        addedAt: Date.now(),
      };

      setDocs((prev) => [...prev, placeholder]);
      setSelectedDocId((prev) => prev ?? id);

      try {
        const prepared = await preparePrintDocument(file, source, id);
        if (prepared.previewUrl) {
          objectUrlsRef.current.add(prepared.previewUrl);
        }
        setDocs((prev) =>
          prev.map((d) => (d.id === id ? { ...prepared, loading: false } : d))
        );
      } catch (err) {
        setDocs((prev) =>
          prev.map((d) =>
            d.id === id
              ? {
                  ...d,
                  loading: false,
                  warning:
                    err instanceof Error ? err.message : 'Unable to prepare this file for printing.',
                }
              : d
          )
        );
      }
    }
  }, []);

  const handleQrFiles = useCallback(
    (files: File[]) => {
      void ingestFiles(files, 'qr');
      setPrintToast(
        `Received ${files.length} ${files.length === 1 ? 'document' : 'documents'} from your phone.`
      );
      window.setTimeout(() => setPrintToast(''), 4000);
    },
    [ingestFiles]
  );

  const {
    status,
    qrDataUrl,
    remainingMs,
    errorMessage,
    progress,
    totalReceivedCount,
    startSession,
    stopSession,
  } = useDesktopPrintSession(handleQrFiles);

  const selectedDoc = useMemo(
    () => docs.find((d) => d.id === selectedDocId) ?? docs[0] ?? null,
    [docs, selectedDocId]
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDoc?.id]);

  const handleStartPrinting = () => {
    setDashboardOpen(true);
    if (status === 'idle' || status === 'expired' || status === 'error') {
      void startSession();
    }
    window.setTimeout(() => {
      dashboardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleRemoveDoc = (id: string) => {
    setDocs((prev) => {
      const target = prev.find((d) => d.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        objectUrlsRef.current.delete(target.previewUrl);
      }
      const next = prev.filter((d) => d.id !== id);
      setSelectedDocId((curr) => (curr === id ? (next[0]?.id ?? null) : curr));
      return next;
    });
  };

  const handleClearAll = () => {
    revokeUrls();
    setDocs([]);
    setSelectedDocId(null);
    setLocalError('');
    setPrintToast('Cleared all temporary documents from browser memory.');
    window.setTimeout(() => setPrintToast(''), 3000);
  };

  const handleRotateDoc = (id: string) => {
    setDocs((prev) =>
      prev.map((d) =>
        d.id === id
          ? { ...d, rotationDeg: ((d.rotationDeg + 90) % 360) as 0 | 90 | 180 | 270 }
          : d
      )
    );
  };

  const handleDownloadDoc = async (doc: PrintDocumentItem) => {
    setDownloadingId(doc.id);
    try {
      if (doc.kind === 'docx') {
        const pdfBytes = await buildDownloadablePdfForDoc(doc);
        if (pdfBytes) {
          downloadBytes(pdfBytes, doc.name.replace(/\.docx?$/i, '') + '.pdf', 'application/pdf');
          return;
        }
      }
      downloadBlob(doc.file, doc.name);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Unable to download document.');
    } finally {
      setDownloadingId(null);
    }
  };

  const activePages = useMemo<PrintDocumentPage[]>(() => {
    if (!selectedDoc) return [];
    return getSelectedPages(selectedDoc, settings, currentPage);
  }, [selectedDoc, settings, currentPage]);

  // Expand sheets by layout (1/2/4-up) and copies (for real browser print output)
  const previewSheets = useMemo(() => chunkPages(activePages, settings.layout), [activePages, settings.layout]);
  const printSheets = useMemo(() => {
    const copies = Math.max(1, Math.min(20, settings.copies || 1));
    const expanded: PrintDocumentPage[][] = [];
    for (let c = 0; c < copies; c++) {
      for (const sheet of previewSheets) {
        expanded.push(sheet);
      }
    }
    return expanded;
  }, [previewSheets, settings.copies]);

  const paperMm = getPaperSizeMm(settings);
  const marginMm = getMarginMm(settings);
  const canPrint = Boolean(selectedDoc && !selectedDoc.loading && activePages.length > 0 && selectedDoc.kind !== 'doc');

  const handleExecutePrint = () => {
    if (!canPrint) return;
    setIsPrinting(true);
    const removePageRule = applyDynamicPrintPageRule(settings);

    const cleanupAfterPrint = () => {
      removePageRule();
      setIsPrinting(false);
      window.removeEventListener('afterprint', cleanupAfterPrint);
    };
    window.addEventListener('afterprint', cleanupAfterPrint);

    // Wait briefly so portal images mount cleanly before system print dialog opens
    window.setTimeout(() => {
      window.print();
      // Fallback cleanup in case a browser omits afterprint
      window.setTimeout(cleanupAfterPrint, 1800);
    }, 180);
  };

  const printPortal =
    isPrinting && selectedDoc
      ? createPortal(
          <div className="qmp-print-portal">
            {printSheets.map((sheetPages, sheetIdx) => (
              <div
                key={`qmp-sheet-${sheetIdx}`}
                className={`qmp-print-sheet qmp-grid-${settings.layout}`}
                style={{
                  padding: `${marginMm}mm`,
                  width: `${paperMm.width}mm`,
                  height: `${paperMm.height}mm`,
                }}
              >
                {sheetPages.map((pg, cellIdx) => (
                  <div key={`pg-${pg.pageNumber}-${cellIdx}`} className="qmp-print-cell">
                    <img
                      src={pg.dataUrl}
                      alt={`${selectedDoc.name} page ${pg.pageNumber}`}
                      style={{
                        filter: settings.colorMode === 'bw' ? 'grayscale(100%) contrast(1.08)' : 'none',
                        transform: selectedDoc.rotationDeg
                          ? `rotate(${selectedDoc.rotationDeg}deg)`
                          : undefined,
                        objectFit: settings.scaling === 'actual' ? 'none' : 'contain',
                        maxWidth: settings.scaling === 'actual' ? 'none' : '100%',
                        maxHeight: settings.scaling === 'actual' ? 'none' : '100%',
                      }}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>,
          document.body
        )
      : null;

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'QR Mobile Print – Tools Master',
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      url: getCanonicalUrl('/qr-mobile-print/'),
      description:
        'Scan a QR code, upload PDF, DOCX, or images from your mobile phone, configure print settings, and print directly from your computer browser with no app install.',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: QR_PRINT_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'QR Mobile Print', item: getCanonicalUrl('/qr-mobile-print/') },
      ],
    },
  ];

  const aspectRatioCss = `${paperMm.width} / ${paperMm.height}`;

  return (
    <>
      <SEOHead
        title="QR Mobile Print – Scan, Upload, Setup & Print from Phone | Tools Master"
        description="Print PDF, DOCX, and images directly from your phone. Scan a one-time QR code, upload documents without any app, configure paper size, layout & color, and print."
        path="/qr-mobile-print/"
        ogImage={siteConfig.ogImagePath}
        ogImageAlt="QR Mobile Print – Print Documents Directly From Your Phone | Tools Master"
        structuredData={structuredData}
      />

      {/* Hero Section */}
      <section className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0B1120]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED] dark:text-violet-300">
                <Printer aria-hidden="true" className="h-4 w-4" />
                <span>QR Mobile Print · Scan. Upload. Setup. Print.</span>
              </p>

              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-5xl sm:leading-[1.1] dark:text-white">
                Print Documents Directly{' '}
                <span className="bg-gradient-to-r from-[#2563EB] to-[#7C3AED] bg-clip-text text-transparent">
                  From Your Phone
                </span>
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Scan a QR Code, Upload Your Documents, Configure Print Settings and Print Without
                Installing Any App.
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleStartPrinting}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-6 py-3 text-sm font-bold text-white shadow-md transition-opacity hover:opacity-95 sm:w-auto"
                >
                  <QrCode aria-hidden="true" className="h-4 w-4" />
                  Start Printing
                </button>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-navy-900 transition-colors hover:border-blue-400 hover:text-accent-blue sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  How It Works
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-2 shadow-lg shadow-blue-900/5 dark:border-slate-800 dark:bg-white">
                <div className="relative w-full overflow-hidden rounded-xl">
                  <img
                    src="/assets/qr-mobile-print-illustration.jpg"
                    alt="Illustration showing Mobile Phone to QR Code to Document Upload (PDF, DOCX, Image) to Wireless Printer"
                    width={960}
                    height={720}
                    className="h-auto w-full object-contain"
                  />

                  {/* Live flow & printing animation overlay */}
                  <svg
                    viewBox="0 0 960 720"
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <defs>
                      <linearGradient id="qmp-flow-1" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#06B6D4" />
                        <stop offset="100%" stopColor="#2563EB" />
                      </linearGradient>
                      <linearGradient id="qmp-flow-2" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#2563EB" />
                        <stop offset="100%" stopColor="#7C3AED" />
                      </linearGradient>
                      <linearGradient id="qmp-scan-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#06B6D4" stopOpacity="0" />
                        <stop offset="50%" stopColor="#06B6D4" stopOpacity="1" />
                        <stop offset="100%" stopColor="#7C3AED" stopOpacity="0" />
                      </linearGradient>
                      <filter id="qmp-glow" x="-40%" y="-40%" width="180%" height="180%">
                        <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#2563EB" floodOpacity="0.65" />
                      </filter>
                      <filter id="qmp-sheet-shadow" x="-30%" y="-30%" width="160%" height="160%">
                        <feDropShadow dx="-2" dy="4" stdDeviation="5" floodColor="#0F172A" floodOpacity="0.18" />
                      </filter>
                    </defs>

                    {/* Flow segment 1: Phone -> QR Code */}
                    <path
                      d="M 244 366 L 304 366"
                      fill="none"
                      stroke="url(#qmp-flow-1)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="6 12"
                      className="qmp-flow-line"
                    />
                    <circle r="5" fill="#06B6D4" filter="url(#qmp-glow)">
                      <animateMotion dur="1.4s" repeatCount="indefinite" path="M 240 366 L 308 366" />
                      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur="1.4s" repeatCount="indefinite" />
                    </circle>

                    {/* Live QR scanner sweep beam */}
                    <g transform="rotate(-18 362 362)">
                      <rect
                        x="330"
                        y="324"
                        width="64"
                        height="4.5"
                        rx="2.25"
                        fill="url(#qmp-scan-grad)"
                        className="qmp-scan-beam"
                      />
                    </g>

                    {/* Flow segment 2: QR Code -> PDF / DOCX / Image */}
                    <path
                      d="M 412 366 L 468 366"
                      fill="none"
                      stroke="url(#qmp-flow-2)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="6 12"
                      className="qmp-flow-line"
                    />
                    <circle r="5" fill="#7C3AED" filter="url(#qmp-glow)">
                      <animateMotion dur="1.4s" begin="0.45s" repeatCount="indefinite" path="M 408 366 L 472 366" />
                      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur="1.4s" begin="0.45s" repeatCount="indefinite" />
                    </circle>

                    {/* Flow segment 3: Documents -> Printer */}
                    <path
                      d="M 622 366 L 674 366"
                      fill="none"
                      stroke="url(#qmp-flow-2)"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray="6 12"
                      className="qmp-flow-line"
                    />
                    <circle r="5" fill="#2563EB" filter="url(#qmp-glow)">
                      <animateMotion dur="1.4s" begin="0.9s" repeatCount="indefinite" path="M 618 366 L 678 366" />
                      <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.15;0.85;1" dur="1.4s" begin="0.9s" repeatCount="indefinite" />
                    </circle>

                    {/* Live printing status LED */}
                    <circle cx="792" cy="402" r="5" fill="#10B981" className="qmp-led-dot" />
                    <circle cx="792" cy="402" r="10" fill="none" stroke="#10B981" strokeWidth="2" className="qrd-pulse-ring" />

                    {/* Animated printed sheet gliding out of the printer */}
                    <g className="qmp-eject-sheet" filter="url(#qmp-sheet-shadow)">
                      <polygon
                        points="706,396 762,424 702,462 646,434"
                        fill="#FFFFFF"
                        stroke="#94A3B8"
                        strokeWidth="1.5"
                      />
                      <line x1="696" y1="416" x2="730" y2="433" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="684" y1="423" x2="720" y2="441" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
                      <line x1="672" y1="430" x2="700" y2="444" stroke="#E2E8F0" strokeWidth="2.5" strokeLinecap="round" />
                      <g className="qmp-eject-check">
                        <circle cx="702" cy="442" r="8.5" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.6" />
                        <path d="M 698 442 L 701 445 L 706.5 439" fill="none" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </g>
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
            Built for Fast, Private Mobile Printing
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Zero accounts, zero cables, and temporary encrypted transfers straight to your desktop print setup.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-[#111B2E]"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-50 to-violet-50 text-[#2563EB] dark:from-blue-950/60 dark:to-violet-950/60 dark:text-violet-300">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 font-display text-sm font-bold text-navy-900 dark:text-white">
                  {feat.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {feat.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Interactive Desktop Print Dashboard */}
      {dashboardOpen && (
        <section
          ref={dashboardRef}
          id="print-dashboard"
          className="scroll-mt-20 border-y border-blue-200/80 bg-slate-50 py-10 sm:py-12 dark:border-slate-800 dark:bg-[#0D1526]"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900 sm:text-2xl dark:text-white">
                  QR Mobile Print Dashboard
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                  Scan this QR Code using your mobile phone to upload documents, then configure print settings.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {docs.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearAll}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900/50 dark:bg-slate-900 dark:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear All Documents
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void startSession()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  New QR Session
                </button>
                <button
                  type="button"
                  onClick={() => stopSession()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  End Session
                </button>
              </div>
            </div>

            {printToast && (
              <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{printToast}</span>
              </div>
            )}

            {(localError || errorMessage) && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{localError || errorMessage}</span>
              </div>
            )}

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* LEFT: QR Pairing + Uploaded Docs */}
              <div className="space-y-5 lg:col-span-3">
                {/* QR Card */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 text-center shadow-xs dark:border-slate-700 dark:bg-[#111B2E]">
                  <p className="text-xs font-bold text-navy-900 dark:text-white">
                    Scan this QR Code using your mobile phone to upload documents.
                  </p>

                  <div className="mt-3 flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    {status === 'initializing' && (
                      <div className="flex flex-col items-center py-10">
                        <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
                        <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                          Creating secure session…
                        </p>
                      </div>
                    )}

                    {qrDataUrl && (status === 'waiting' || status === 'connecting' || status === 'connected' || status === 'receiving') && (
                      <div className="rounded-lg bg-white p-2 shadow-xs">
                        <img
                          src={qrDataUrl}
                          alt="Scan QR code to upload documents for printing"
                          className="h-48 w-48 object-contain"
                        />
                      </div>
                    )}

                    {(status === 'idle' || status === 'expired' || status === 'error' || status === 'unconfigured') && (
                      <div className="space-y-2 py-8">
                        <QrCode className="mx-auto h-9 w-9 text-slate-400" />
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                          {status === 'expired'
                            ? 'Closed after inactivity'
                            : status === 'unconfigured'
                              ? 'Signaling unavailable'
                              : status === 'error'
                                ? 'Connection interrupted'
                                : 'No active QR session'}
                        </p>
                        <button
                          type="button"
                          onClick={() => void startSession()}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          Generate QR
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Status + Countdown */}
                  {(status === 'waiting' || status === 'connecting' || status === 'connected' || status === 'receiving') && (
                    <div className="mt-3 space-y-2 text-xs">
                      <div className="flex items-center justify-center gap-2">
                        <span
                          title="Stays active while you interact on the website. Closes after 5 minutes of inactivity."
                          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                          {formatPrintCountdown(remainingMs)}
                        </span>
                        {status === 'connected' || status === 'receiving' ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <Wifi className="h-3.5 w-3.5" />
                            Mobile Connected
                          </span>
                        ) : status === 'connecting' ? (
                          <span className="font-medium text-[#7C3AED]">Connecting…</span>
                        ) : (
                          <span className="font-medium text-slate-600 dark:text-slate-300">
                            Waiting for phone…
                          </span>
                        )}
                      </div>
                      {totalReceivedCount > 0 && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                          {totalReceivedCount} file(s) received in this session
                        </p>
                      )}
                    </div>
                  )}

                  {status === 'receiving' && progress && (
                    <div className="mt-3 space-y-1 text-left">
                      <p className="truncate text-[11px] font-semibold text-navy-900 dark:text-white">
                        Receiving ({progress.fileIndex}/{progress.fileCount}): {progress.fileName}
                      </p>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED]"
                          style={{ width: `${progress.percent}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        {formatBytes(progress.receivedBytes)} / {formatBytes(progress.totalBytes)} ({progress.percent}%)
                      </p>
                    </div>
                  )}

                  {/* Computer Fallback Upload */}
                  <div className="mt-4 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <input
                      id={localInputId}
                      type="file"
                      accept={PRINT_ACCEPTED_FORMATS}
                      multiple
                      onChange={(e) => {
                        if (e.target.files?.length) {
                          void ingestFiles(Array.from(e.target.files), 'desktop');
                        }
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                    <label
                      htmlFor={localInputId}
                      className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <UploadCloud className="h-3.5 w-3.5 text-[#2563EB]" />
                      Add from Computer
                    </label>
                  </div>
                </div>

                {/* Uploaded Documents List */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-[#111B2E]">
                  <h3 className="font-display text-sm font-bold text-navy-900 dark:text-white">
                    Uploaded Documents ({docs.length})
                  </h3>

                  {docs.length === 0 ? (
                    <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      No documents uploaded yet. Scan the QR code above or add PDF, DOCX, or image files from your computer.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2">
                      {docs.map((doc) => {
                        const isSelected = doc.id === selectedDoc?.id;
                        return (
                          <li
                            key={doc.id}
                            onClick={() => setSelectedDocId(doc.id)}
                            className={`cursor-pointer rounded-xl border p-2.5 transition-colors ${
                              isSelected
                                ? 'border-[#2563EB] bg-blue-50/70 ring-1 ring-[#2563EB]/25 dark:border-violet-400 dark:bg-blue-950/35'
                                : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900/40'
                            }`}
                          >
                            <div className="flex items-start gap-2.5">
                              {doc.pages[0] ? (
                                <img
                                  src={doc.pages[0].dataUrl}
                                  alt={doc.name}
                                  className="h-11 w-9 shrink-0 rounded border border-slate-200 bg-white object-cover"
                                />
                              ) : (
                                <span className="flex h-11 w-9 shrink-0 items-center justify-center rounded border border-slate-200 bg-white text-[#7C3AED]">
                                  {doc.loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : doc.kind === 'image' ? (
                                    <ImageIcon className="h-4 w-4" />
                                  ) : (
                                    <FileText className="h-4 w-4" />
                                  )}
                                </span>
                              )}

                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-semibold text-navy-900 dark:text-slate-100">
                                  {doc.name}
                                </p>
                                <p className="mt-0.5 text-[10px] text-slate-500 tabular-nums dark:text-slate-400">
                                  {doc.kind.toUpperCase()} · {formatBytes(doc.size)}
                                  {doc.pageCount > 0 ? ` · ${doc.pageCount}p` : ''}
                                </p>
                                <div
                                  className="mt-1.5 flex items-center gap-1"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <button
                                    type="button"
                                    onClick={() => handleRotateDoc(doc.id)}
                                    title="Rotate 90°"
                                    aria-label={`Rotate ${doc.name}`}
                                    className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  >
                                    <RotateCw className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => void handleDownloadDoc(doc)}
                                    disabled={downloadingId === doc.id}
                                    title={doc.kind === 'docx' ? 'Download as PDF' : 'Download'}
                                    aria-label={`Download ${doc.name}`}
                                    className="rounded border border-slate-200 bg-white p-1 text-slate-600 hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  >
                                    <Download className="h-3 w-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDoc(doc.id)}
                                    title="Remove document"
                                    aria-label={`Remove ${doc.name}`}
                                    className="rounded border border-slate-200 bg-white p-1 text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:text-rose-400"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {/* CENTER: Live Print Preview */}
              <div className="lg:col-span-6">
                <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-700 dark:bg-[#111B2E]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-sm font-bold text-navy-900 dark:text-white">
                        {selectedDoc ? `Print Preview · ${selectedDoc.name}` : 'Print Preview'}
                      </h3>
                      <p className="text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                        {settings.paperSize} · {settings.orientation} · {settings.layout}-up ·{' '}
                        {settings.colorMode === 'bw' ? 'Black & White' : 'Color'} · {settings.copies}{' '}
                        {settings.copies === 1 ? 'copy' : 'copies'}
                      </p>
                    </div>

                    {selectedDoc && selectedDoc.pageCount > 1 && settings.rangeMode === 'current' && (
                      <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">
                        <button
                          type="button"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage <= 1}
                          aria-label="Previous page"
                          className="rounded p-0.5 disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="px-1.5 font-medium tabular-nums">
                          {currentPage} / {selectedDoc.pageCount}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCurrentPage((p) => Math.min(selectedDoc.pageCount, p + 1))
                          }
                          disabled={currentPage >= selectedDoc.pageCount}
                          aria-label="Next page"
                          className="rounded p-0.5 disabled:opacity-40"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {selectedDoc?.warning && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{selectedDoc.warning}</span>
                    </div>
                  )}

                  <div className="mt-4 flex-1 overflow-y-auto rounded-xl bg-slate-100 p-4 sm:p-6 dark:bg-slate-900/70">
                    {!selectedDoc ? (
                      <div className="flex h-full min-h-[340px] flex-col items-center justify-center text-center">
                        <Printer className="h-10 w-10 text-slate-300 dark:text-slate-600" />
                        <p className="mt-3 font-display text-sm font-bold text-slate-700 dark:text-slate-200">
                          Ready for Your Documents
                        </p>
                        <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                          Scan the QR code with your phone (or upload from this computer) to see an exact live print sheet preview.
                        </p>
                      </div>
                    ) : selectedDoc.loading ? (
                      <div className="flex min-h-[340px] flex-col items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-[#2563EB]" />
                        <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                          Rendering pages locally for print preview…
                        </p>
                      </div>
                    ) : previewSheets.length === 0 ? (
                      <div className="flex min-h-[320px] flex-col items-center justify-center text-center">
                        <AlertCircle className="h-8 w-8 text-amber-500" />
                        <p className="mt-2 text-xs font-semibold text-navy-900 dark:text-white">
                          No printable preview pages available
                        </p>
                        <p className="mt-1 max-w-xs text-[11px] text-slate-500 dark:text-slate-400">
                          {selectedDoc.kind === 'doc'
                            ? 'Legacy binary .doc files cannot be rendered in the browser. Save as .docx or .pdf first.'
                            : 'Check your custom page range or re-upload the document.'}
                        </p>
                      </div>
                    ) : (
                      <div className="mx-auto max-w-md space-y-5">
                        {previewSheets.slice(0, 6).map((sheetPages, sheetIdx) => (
                          <div key={`prev-sheet-${sheetIdx}`} className="space-y-1">
                            <p className="text-center text-[10px] font-semibold uppercase tracking-wider text-slate-500 tabular-nums">
                              Sheet {sheetIdx + 1} of {previewSheets.length}
                            </p>
                            <div
                              className={`grid overflow-hidden rounded-md border border-slate-300 bg-white shadow-md ${
                                settings.layout === 1
                                  ? 'grid-cols-1 grid-rows-1'
                                  : settings.layout === 2
                                    ? 'grid-cols-2 grid-rows-1 gap-2'
                                    : 'grid-cols-2 grid-rows-2 gap-2'
                              }`}
                              style={{
                                aspectRatio: aspectRatioCss,
                                padding: `${Math.min(10, Math.round(marginMm / 2.2))}%`,
                              }}
                            >
                              {sheetPages.map((pg, idx) => (
                                <div
                                  key={`prev-pg-${pg.pageNumber}-${idx}`}
                                  className="flex min-h-0 min-w-0 items-center justify-center overflow-hidden"
                                >
                                  <img
                                    src={pg.dataUrl}
                                    alt={`Page ${pg.pageNumber}`}
                                    className="max-h-full max-w-full"
                                    style={{
                                      filter:
                                        settings.colorMode === 'bw'
                                          ? 'grayscale(100%) contrast(1.08)'
                                          : 'none',
                                      transform: selectedDoc.rotationDeg
                                        ? `rotate(${selectedDoc.rotationDeg}deg)`
                                        : undefined,
                                      objectFit: settings.scaling === 'actual' ? 'none' : 'contain',
                                    }}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                        {previewSheets.length > 6 && (
                          <p className="text-center text-xs text-slate-500">
                            Showing first 6 of {previewSheets.length} sheets — all sheets will print.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* RIGHT: Print Settings Panel */}
              <div className="lg:col-span-3">
                <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700 dark:bg-[#111B2E]">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy-900 dark:text-white">
                    <SlidersHorizontal className="h-4 w-4 text-[#7C3AED]" />
                    Print Settings
                  </h3>

                  <div className="space-y-3 text-xs">
                    <label className="block">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Paper Size
                      </span>
                      <select
                        value={settings.paperSize}
                        onChange={(e) =>
                          setSettings((s) => ({ ...s, paperSize: e.target.value as PaperSize }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        {(Object.keys(PAPER_SIZES_MM) as PaperSize[]).map((key) => (
                          <option key={key} value={key}>
                            {PAPER_SIZES_MM[key].label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Orientation
                      </span>
                      <div className="mt-1 grid grid-cols-2 gap-1.5">
                        {(['portrait', 'landscape'] as PrintOrientation[]).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, orientation: val }))}
                            className={`rounded-lg border px-2 py-1.5 text-xs font-semibold capitalize transition-colors ${
                              settings.orientation === val
                                ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:bg-blue-950/40 dark:text-blue-300'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {val}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Print Range
                      </span>
                      <select
                        value={settings.rangeMode}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            rangeMode: e.target.value as PrintRangeMode,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-navy-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        <option value="all">All Pages</option>
                        <option value="current">Current Page</option>
                        <option value="custom">Custom Page Range</option>
                      </select>
                      {settings.rangeMode === 'custom' && (
                        <input
                          type="text"
                          value={settings.customRange}
                          onChange={(e) =>
                            setSettings((s) => ({ ...s, customRange: e.target.value }))
                          }
                          placeholder="e.g. 1-3, 5"
                          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Copies
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={settings.copies}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              copies: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </label>

                      <label className="block">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Color
                        </span>
                        <select
                          value={settings.colorMode}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              colorMode: e.target.value as PrintColorMode,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <option value="color">Color</option>
                          <option value="bw">Black &amp; White</option>
                        </select>
                      </label>
                    </div>

                    <div>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Page Layout
                      </span>
                      <div className="mt-1 grid grid-cols-3 gap-1.5">
                        {([1, 2, 4] as PrintLayout[]).map((val) => (
                          <button
                            key={val}
                            type="button"
                            onClick={() => setSettings((s) => ({ ...s, layout: val }))}
                            className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold tabular-nums transition-colors ${
                              settings.layout === val
                                ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] dark:bg-blue-950/40 dark:text-blue-300'
                                : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {val}/sheet
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <label className="block">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Margins
                        </span>
                        <select
                          value={settings.marginsMode}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              marginsMode: e.target.value as PrintMarginsMode,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <option value="default">Default (12 mm)</option>
                          <option value="narrow">Narrow (5 mm)</option>
                          <option value="custom">Custom (mm)</option>
                        </select>
                      </label>

                      <label className="block">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Scaling
                        </span>
                        <select
                          value={settings.scaling}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              scaling: e.target.value as PrintScaling,
                            }))
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <option value="fit">Fit to Page</option>
                          <option value="actual">Actual Size</option>
                        </select>
                      </label>
                    </div>

                    {settings.marginsMode === 'custom' && (
                      <label className="block">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                          Custom Margin (mm): {settings.customMarginMm} mm
                        </span>
                        <input
                          type="range"
                          min={0}
                          max={35}
                          value={settings.customMarginMm}
                          onChange={(e) =>
                            setSettings((s) => ({
                              ...s,
                              customMarginMm: Number(e.target.value),
                            }))
                          }
                          className="mt-1 w-full accent-[#2563EB]"
                        />
                      </label>
                    )}

                    <label className="block">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        Duplex (Double-Sided)
                      </span>
                      <select
                        value={settings.duplex}
                        onChange={(e) =>
                          setSettings((s) => ({
                            ...s,
                            duplex: e.target.value as PrintDuplexMode,
                          }))
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      >
                        <option value="single">Single-Sided</option>
                        <option value="duplex">Double-Sided (printer dialog)</option>
                      </select>
                    </label>

                    {settings.duplex === 'duplex' && (
                      <p className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-2 text-[11px] leading-snug text-violet-900 dark:border-violet-900/50 dark:bg-violet-950/30 dark:text-violet-200">
                        Enable <strong>Two-Sided / Duplex</strong> in your browser&apos;s system print dialog if supported by your printer.
                      </p>
                    )}
                  </div>

                  <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                    <button
                      type="button"
                      disabled={!canPrint}
                      onClick={handleExecutePrint}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Printer className="h-4 w-4" />
                      Print Document ({printSheets.length}{' '}
                      {printSheets.length === 1 ? 'sheet' : 'sheets'})
                    </button>

                    {selectedDoc && (
                      <button
                        type="button"
                        onClick={() => void handleDownloadDoc(selectedDoc)}
                        disabled={downloadingId === selectedDoc.id}
                        className="inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      >
                        <Download className="h-3.5 w-3.5" />
                        {selectedDoc.kind === 'docx' ? 'Download as PDF' : 'Download Document'}
                      </button>
                    )}

                    <p className="text-[10px] leading-relaxed text-slate-500 dark:text-slate-400">
                      Browsers open the system print dialog so you can select your printer. Websites cannot silently print without user confirmation.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* How It Works */}
      <section
        id="how-it-works"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
            How QR Mobile Print Works
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Six simple steps from phone screen to physical printout.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS.map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111B2E]"
            >
              <span className="font-mono text-xs font-bold text-[#7C3AED] dark:text-violet-300">
                STEP {step.num}
              </span>
              <h3 className="mt-1.5 font-display text-base font-bold text-navy-900 dark:text-white">
                {step.title}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <button
            type="button"
            onClick={handleStartPrinting}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-navy-900 px-6 py-2.5 text-sm font-bold text-white hover:bg-navy-800 dark:bg-[#2563EB] dark:hover:bg-blue-500"
          >
            <QrCode className="h-4 w-4" />
            Launch Print Dashboard
          </button>
        </div>

        <SocialShareBar
          variant="bar"
          url={getCanonicalUrl('/qr-mobile-print/')}
          title="QR Mobile Print – Print Documents Directly From Your Phone | Tools Master"
          description="Scan a QR code, upload PDFs, DOCX, or images from your phone, configure print settings, and print cleanly with zero app install."
          heading="Share QR Mobile Print"
          className="mt-10"
        />
      </section>

      {/* Temporary Data Policy & FAQs */}
      <section className="border-t border-slate-200 bg-slate-50/70 py-12 sm:py-16 dark:border-slate-800 dark:bg-[#0D1526]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-4 w-4" />
                <span>Temporary Data Policy</span>
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-navy-900 dark:text-white">
                Privacy &amp; Frequently Asked Questions
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Uploaded documents transfer directly from your mobile browser to your desktop browser via encrypted WebRTC and stay strictly in temporary memory for your active session. Nothing is stored permanently in Supabase Storage or any database.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Note: While closing, reloading, or clicking Clear All removes all app references and revokes temporary object URLs, web apps cannot claim physical erasure of browser or OS caches.
              </p>
            </div>
            <div className="lg:col-span-8">
              <FAQAccordion items={QR_PRINT_FAQS} />
            </div>
          </div>
        </div>
      </section>

      {printPortal}
    </>
  );
}
