export type PrintDocKind = 'pdf' | 'image' | 'docx' | 'doc';

export type PaperSize = 'A4' | 'A3' | 'A5' | 'Letter' | 'Legal';
export type PrintOrientation = 'portrait' | 'landscape';
export type PrintRangeMode = 'all' | 'current' | 'custom';
export type PrintColorMode = 'color' | 'bw';
export type PrintLayout = 1 | 2 | 4;
export type PrintMarginsMode = 'default' | 'narrow' | 'custom';
export type PrintScaling = 'fit' | 'actual';
export type PrintDuplexMode = 'single' | 'duplex';

export interface PrintSettings {
  paperSize: PaperSize;
  orientation: PrintOrientation;
  rangeMode: PrintRangeMode;
  customRange: string;
  copies: number;
  colorMode: PrintColorMode;
  layout: PrintLayout;
  marginsMode: PrintMarginsMode;
  customMarginMm: number;
  scaling: PrintScaling;
  duplex: PrintDuplexMode;
}

export const DEFAULT_PRINT_SETTINGS: PrintSettings = {
  paperSize: 'A4',
  orientation: 'portrait',
  rangeMode: 'all',
  customRange: '',
  copies: 1,
  colorMode: 'color',
  layout: 1,
  marginsMode: 'default',
  customMarginMm: 10,
  scaling: 'fit',
  duplex: 'single',
};

export interface PaperDimensionsMm {
  width: number;
  height: number;
  label: string;
  cssSize: string;
}

export const PAPER_SIZES_MM: Record<PaperSize, PaperDimensionsMm> = {
  A4: { width: 210, height: 297, label: 'A4 (210 × 297 mm)', cssSize: 'A4' },
  A3: { width: 297, height: 420, label: 'A3 (297 × 420 mm)', cssSize: 'A3' },
  A5: { width: 148, height: 210, label: 'A5 (148 × 210 mm)', cssSize: 'A5' },
  Letter: { width: 215.9, height: 279.4, label: 'US Letter (8.5 × 11 in)', cssSize: 'letter' },
  Legal: { width: 215.9, height: 355.6, label: 'Legal (8.5 × 14 in)', cssSize: 'legal' },
};

export interface PrintDocumentPage {
  pageNumber: number;
  dataUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface PrintDocumentItem {
  id: string;
  file: File;
  kind: PrintDocKind;
  name: string;
  size: number;
  source: 'qr' | 'desktop';
  rotationDeg: 0 | 90 | 180 | 270;
  pageCount: number;
  pages: PrintDocumentPage[];
  previewUrl: string | null;
  docxText?: string;
  warning?: string;
  loading: boolean;
  addedAt: number;
}

export interface PrintFaqItem {
  question: string;
  answer: string;
}

export const QR_PRINT_FAQS: PrintFaqItem[] = [
  {
    question: 'Do I need to install an app or create an account to use QR Mobile Print?',
    answer:
      'No. QR Mobile Print works entirely inside your phone and computer web browsers. Just scan the QR code with your Android or iPhone camera, upload your files, configure print settings, and print.',
  },
  {
    question: 'Which file formats are supported for mobile printing?',
    answer:
      'You can upload and print PDF (.pdf), Word (.docx), and image files (.jpg, .jpeg, .png, .webp) up to 20 MB per file. Legacy binary .doc files can be uploaded and downloaded, but browsers cannot reliably render or print .doc files directly—saving them as .docx or .pdf first is recommended.',
  },
  {
    question: 'Can my website print silently without the browser print dialog?',
    answer:
      'No. For security reasons, web browsers never allow websites to silently send jobs to a physical printer. When you click Print, Tools Master prepares a clean print-only layout with your paper size, orientation, margins, color, layout, and page selection, then opens your browser’s system print dialog so you can choose your printer and confirm.',
  },
  {
    question: 'How does double-sided (duplex) printing work?',
    answer:
      'Browsers do not expose a direct JavaScript API to force hardware duplex mode. When you select Double-Sided (Duplex), QR Mobile Print adds an even-page alignment hint and displays a reminder to enable Two-Sided / Duplex printing inside your system print dialog if your printer supports it.',
  },
  {
    question: 'Are my documents stored permanently in the cloud?',
    answer:
      'No. Files travel directly between your phone and desktop browser via an encrypted WebRTC DataChannel using temporary Supabase Realtime signaling solely to establish the pairing. Uploaded files stay strictly in temporary browser memory and are cleared when you click Clear All Documents, end the session, or close/reload the tab.',
  },
  {
    question: 'Can another computer access my QR print session?',
    answer:
      'No. Each desktop tab generates a unique session UUID, a 256-bit random token kept inside the QR URL fragment (never sent to HTTP logs), and cryptographic SHA-256 proofs that pair only one mobile device at a time. Sessions stay active while you interact on the website and close automatically after 5 minutes of inactivity or when you leave the page.',
  },
  {
    question: 'Does uploading multiple files at once work?',
    answer:
      'Yes. You can select up to 10 files per batch or tap "Upload More Documents" on your phone while the session remains active to send additional files into the same desktop print queue.',
  },
];
