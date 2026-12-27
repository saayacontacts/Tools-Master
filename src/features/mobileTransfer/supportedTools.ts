/**
 * Exact registry of live Tools Master tools whose workspace renders PdfDropzone
 * with MobileUploadButton enabled. Update this list only when wiring QR upload
 * into additional tool components.
 */
export const QR_SUPPORTED_TOOL_SLUGS: ReadonlySet<string> = new Set([
  // PDF Tools (10)
  'merge-pdf',
  'split-pdf',
  'compress-pdf',
  'pdf-to-jpg',
  'jpg-to-pdf',
  'rotate-pdf',
  'extract-pdf-pages',
  'add-page-numbers-to-pdf',
  'remove-pdf-pages',
  'pdf-metadata-viewer',
  'scan-edit-print',

  // Image Tools (9 — excludes base64-to-image, which accepts pasted text only)
  'image-compressor',
  'image-resizer',
  'image-cropper',
  'jpg-to-png-converter',
  'png-to-jpg-converter',
  'webp-to-jpg-converter',
  'image-to-base64',
  'passport-photo-maker',
  'image-dimension-checker',
]);

export function supportsQrUpload(slug: string): boolean {
  return QR_SUPPORTED_TOOL_SLUGS.has(slug);
}

export const QR_FEATURED_TOOL_LINKS = [
  { label: 'Scan, Edit & Print', to: '/tools/scan-edit-print/', slug: 'scan-edit-print' },
  { label: 'Merge PDF', to: '/tools/merge-pdf/', slug: 'merge-pdf' },
  { label: 'Compress PDF', to: '/tools/compress-pdf/', slug: 'compress-pdf' },
  { label: 'JPG to PDF', to: '/tools/jpg-to-pdf/', slug: 'jpg-to-pdf' },
  { label: 'Image Compressor', to: '/tools/image-compressor/', slug: 'image-compressor' },
] as const;

export interface QrFaqItem {
  question: string;
  answer: string;
}

export const QR_UPLOAD_FAQS: QrFaqItem[] = [
  {
    question: 'What is Tools Master QR Upload?',
    answer:
      'Tools Master QR Upload is a built-in QR Code File Upload feature that lets you send PDFs or images straight from your smartphone to the active supported desktop tool you have open—without USB cables, email attachments, or installing a mobile app.',
  },
  {
    question: 'How do I upload a file from my mobile to my computer?',
    answer:
      'Open any supported PDF or image tool on your computer, click "Upload from Mobile" to generate a one-time session QR code, scan that QR code with your phone camera, select your file on mobile, and tap "Upload to Desktop." The file appears directly inside your open desktop tool.',
  },
  {
    question: 'Does it require a USB cable?',
    answer:
      'No. Your phone and computer connect wirelessly over the internet using a direct browser-to-browser WebRTC DataChannel. No USB cable, Bluetooth pairing, or desktop driver is needed.',
  },
  {
    question: 'Does it work on Android?',
    answer:
      'Yes. On Android phones, scan the QR code using your default Camera app or Google Lens, then open the link in Chrome or another modern WebRTC-compatible browser.',
  },
  {
    question: 'Does it work on iPhone?',
    answer:
      'Yes. On iPhone and iPad, scan the QR code with the built-in Camera app and open it in Safari (or another modern iOS browser with WebRTC support). No app download is required.',
  },
  {
    question: 'Does the file reach the same open desktop tool?',
    answer:
      'Yes. Each QR code encodes a unique one-time session ID and secret token tied strictly to the desktop browser tab that opened the QR modal. Verified files are handed directly to that active tool’s upload input.',
  },
  {
    question: 'Which file formats are supported?',
    answer:
      'QR Upload supports PDF (.pdf), JPG/JPEG (.jpg, .jpeg), PNG (.png), and WEBP (.webp). Each tool automatically filters allowed formats to match what that tool accepts, and both devices check file signatures before accepting a transfer.',
  },
  {
    question: 'What is the maximum file size?',
    answer:
      'You can transfer up to 20 MB per file. Tools that accept multiple files (such as Merge PDF, JPG to PDF, or batch image converters) allow up to 10 files per QR transfer session.',
  },
  {
    question: 'Does the QR session expire?',
    answer:
      'Yes. Every QR session stays active while you interact on the website and closes automatically after 5 minutes of inactivity, after a successful transfer batch, or when you close the QR dialog or leave the page. Closed or used QR codes cannot be reused.',
  },
  {
    question: 'How is my uploaded file handled?',
    answer:
      'Your file travels directly between your phone browser and your desktop browser over a DTLS-encrypted WebRTC DataChannel, verified by SHA-256 checksum and file magic bytes. A temporary signaling channel (Supabase Realtime) is used only to exchange connection handshake metadata—your files are never written to a database or cloud storage. Note that because free STUN servers are used without a paid relay server, strict corporate firewalls or certain cellular networks may occasionally block direct peer-to-peer transfers.',
  },
];
