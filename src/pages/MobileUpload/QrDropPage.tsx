import {
  ArrowRight,
  FileText,
  Image as ImageIcon,
  Lock,
  MailX,
  MonitorSmartphone,
  Printer,
  QrCode,
  ServerOff,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unplug,
  Upload,
  UserX,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { FAQAccordion } from '../../components/FAQ/FAQAccordion';
import { SEOHead } from '../../components/SEO/SEOHead';
import { SocialShareBar } from '../../components/SocialShare/SocialShareBar';
import { CATEGORY_MAP } from '../../config/categories';
import { getCanonicalUrl, siteConfig } from '../../config/site';
import { LIVE_TOOLS } from '../../config/tools';
import {
  QR_FEATURED_TOOL_LINKS,
  QR_SUPPORTED_TOOL_SLUGS,
  QR_UPLOAD_FAQS,
} from '../../features/mobileTransfer/supportedTools';
import { useQrTray } from '../../features/qrTray/QrTrayContext';
import { trackQrEvent } from '../../utils/analytics';
import { getToolIcon } from '../../utils/iconMap';

const STEPS = [
  {
    number: 'STEP 1',
    title: 'Open a Tool',
    description:
      'Open any supported PDF or image tool on your computer—such as Merge PDF, JPG to PDF, or Image Compressor.',
    icon: MonitorSmartphone,
  },
  {
    number: 'STEP 2',
    title: 'Scan QR Code',
    description:
      'Click "Upload from Mobile" to generate a live one-time session QR code, then scan it with your iPhone or Android camera.',
    icon: QrCode,
  },
  {
    number: 'STEP 3',
    title: 'Upload Your File',
    description:
      'Pick a supported PDF or image on your phone and send it straight into the same active desktop tool tab.',
    icon: Upload,
  },
] as const;

const HERO_HIGHLIGHTS = [
  {
    label: 'No USB Cable',
    icon: Unplug,
    iconBg: 'bg-blue-50 text-[#2563EB] dark:bg-blue-950/60 dark:text-blue-400',
    activeRing: 'border-blue-400 shadow-blue-500/20',
    pos: 'sm:top-6 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2',
    delay: '0s',
  },
  {
    label: 'No Email Attachment',
    icon: MailX,
    iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
    activeRing: 'border-amber-400 shadow-amber-500/20',
    pos: 'sm:top-[24%] sm:left-0 sm:-translate-x-2 sm:-translate-y-1/2',
    delay: '0.6s',
  },
  {
    label: 'No Complicated Steps',
    icon: Zap,
    iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
    activeRing: 'border-emerald-400 shadow-emerald-500/20',
    pos: 'sm:top-[24%] sm:right-0 sm:translate-x-2 sm:-translate-y-1/2',
    delay: '1.2s',
  },
  {
    label: 'Zero uploads or sign-up',
    icon: UserX,
    iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
    activeRing: 'border-rose-400 shadow-rose-500/20',
    pos: 'sm:top-[56%] sm:left-0 sm:-translate-x-2 sm:-translate-y-1/2',
    delay: '1.8s',
  },
  {
    label: 'Free for Everyone',
    icon: Sparkles,
    iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
    activeRing: 'border-sky-400 shadow-sky-500/20',
    pos: 'sm:top-[56%] sm:right-0 sm:translate-x-2 sm:-translate-y-1/2',
    delay: '2.4s',
  },
  {
    label: 'No Permanent Data Store',
    icon: ServerOff,
    iconBg: 'bg-violet-50 text-[#7C3AED] dark:bg-violet-950/60 dark:text-violet-300',
    activeRing: 'border-violet-400 shadow-violet-500/20',
    pos: 'sm:bottom-5 sm:left-1',
    delay: '3.0s',
  },
  {
    label: 'Safe and Secure',
    icon: ShieldCheck,
    iconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-950/60 dark:text-teal-400',
    activeRing: 'border-teal-400 shadow-teal-500/20',
    pos: 'sm:right-2 sm:bottom-5',
    delay: '3.6s',
  },
] as const;

export function QrDropPage() {
  const heroRef = useRef<HTMLElement | null>(null);
  const viewTrackedRef = useRef(false);
  const { openHubModal } = useQrTray();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  const handleStageMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: Math.round(nx * 14), y: Math.round(ny * 14) });
  };

  const handleStageMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
    setHoveredIdx(null);
  };

  useEffect(() => {
    if (viewTrackedRef.current) return;
    viewTrackedRef.current = true;
    trackQrEvent('qr_section_view', { source: 'qr_drop_landing_page' });
  }, []);

  const handleCtaClick = (source: string, toolSlug = 'merge-pdf') => {
    trackQrEvent('qr_upload_cta_click', {
      source,
      tool_slug: toolSlug,
    });
  };

  const pdfTools = LIVE_TOOLS.filter(
    (t) => t.category === 'pdf-tools' && QR_SUPPORTED_TOOL_SLUGS.has(t.slug)
  );
  const imageTools = LIVE_TOOLS.filter(
    (t) => t.category === 'image-tools' && QR_SUPPORTED_TOOL_SLUGS.has(t.slug)
  );

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'QR Drop – Upload Files from Phone to PC | Tools Master',
      description:
        'Use Tools Master QR Drop to upload PDFs and images from your phone straight to your desktop browser tool with one QR scan—no cable, app, or email needed.',
      url: getCanonicalUrl('/qr-drop/'),
      isPartOf: {
        '@type': 'WebSite',
        name: siteConfig.name,
        url: getCanonicalUrl('/'),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'QR Drop', item: getCanonicalUrl('/qr-drop/') },
      ],
    },
  ];

  return (
    <>
      <SEOHead
        title="QR Drop – Upload Files from Phone to PC | Tools Master"
        description="Send PDF, JPG, PNG, and WEBP files from your phone to your desktop tool in one QR scan with QR Drop. No USB cable, no app install, max 20 MB per file."
        path="/qr-drop/"
        ogImage="/assets/og/qr-drop-og.jpg"
        ogImageWidth={1200}
        ogImageHeight={630}
        ogImageAlt="QR Drop – Upload files from phone to PC in one QR scan | Tools Master"
        structuredData={structuredData}
      />

      {/* Hero Spotlight */}
      <section
        ref={heroRef}
        className="border-b border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0B1120]"
      >
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C3AED] dark:text-violet-300">
                <Smartphone aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>QR Drop · Mobile to Computer File Transfer</span>
              </p>

              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-5xl sm:leading-[1.1] dark:text-white">
                Your Phone. Your Computer.{' '}
                <span className="bg-gradient-to-r from-[#2563EB] to-[#7C3AED] bg-clip-text text-transparent">
                  One QR Scan.
                </span>
              </h1>

              <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
                Upload files from your mobile directly to the desktop tool you&apos;re using.
              </p>

              <p className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                <QrCode aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[#7C3AED] dark:text-violet-400" />
                <span>
                  Scan QR to upload{' '}
                  <span className="inline-flex items-center gap-1 align-middle font-medium text-rose-600 dark:text-rose-300">
                    <FileText aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    PDFs
                  </span>
                  ,{' '}
                  <span className="inline-flex items-center gap-1 align-middle font-medium text-sky-600 dark:text-sky-300">
                    <ImageIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    photos &amp; scans
                  </span>{' '}
                  from{' '}
                  <span className="inline-flex items-center gap-1 align-middle font-medium text-emerald-600 dark:text-emerald-300">
                    <Smartphone aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    Android or iPhone
                  </span>{' '}
                  right into any supported Tools Master tool.
                </span>
              </p>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href="#qr-drop-hub"
                  role="button"
                  onClick={(e) => {
                    e.preventDefault();
                    handleCtaClick('qr_drop_hero_cta', 'qr-drop-hub');
                    openHubModal('upload');
                  }}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#7C3AED] px-6 py-3 text-sm font-bold text-white shadow-md transition-opacity hover:opacity-95 sm:w-auto"
                >
                  <QrCode aria-hidden="true" className="h-4 w-4" />
                  Try QR Drop Now
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </a>

                <a
                  href="#supported-tools"
                  className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-navy-900 transition-colors hover:border-blue-400 hover:text-accent-blue sm:w-auto dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-blue-500"
                >
                  Explore Tools
                </a>
              </div>

              <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
                Want to print straight from your phone?{' '}
                <Link
                  to="/qr-mobile-print/"
                  className="inline-flex items-center gap-1 font-semibold text-[#2563EB] underline-offset-4 hover:text-[#7C3AED] hover:underline dark:text-violet-300 dark:hover:text-violet-200"
                >
                  <Printer aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                  <span>Open QR Mobile Print</span>
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </p>
            </div>

            <div className="lg:col-span-6">
              <div
                onMouseMove={handleStageMouseMove}
                onMouseLeave={handleStageMouseLeave}
                className="qrd-stage relative mx-auto max-w-[460px] py-6 sm:py-8"
              >
                <div className="relative flex aspect-square w-full items-center justify-center rounded-full bg-white p-10 sm:p-16 dark:bg-white">
                  {/* Rotating outer dashed orbital ring */}
                  <div
                    aria-hidden="true"
                    className="qrd-orbit-ring pointer-events-none absolute inset-0 rounded-full border border-dashed border-blue-300/80 dark:border-blue-400/50"
                  >
                    <span className="absolute top-0 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2563EB] shadow-[0_0_10px_rgba(37,99,235,0.6)]" />
                    <span className="absolute bottom-0 left-1/2 h-2 w-2 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#7C3AED] shadow-[0_0_10px_rgba(124,58,237,0.6)]" />
                  </div>

                  {/* Subtle counter-rotating inner ring */}
                  <div
                    aria-hidden="true"
                    className="qrd-orbit-ring-inner pointer-events-none absolute inset-6 rounded-full border border-dotted border-violet-200/80 sm:inset-8"
                  />

                  <div
                    style={{
                      transform: `translate3d(${tilt.x}px, ${tilt.y}px, 0) scale(${hoveredIdx !== null ? 1.04 : 1})`,
                    }}
                    className="relative z-10 w-full transition-transform duration-300 ease-out will-change-transform"
                  >
                    <img
                      src="/assets/qr-mobile-upload-illustration.jpg?v=2"
                      alt="Illustration of QR Drop mobile to computer file transfer showing a smartphone scanning a PDF and sending files wirelessly to a laptop browser tool"
                      width={960}
                      height={720}
                      className="h-auto w-full object-contain mix-blend-multiply"
                    />

                    {/* Live animated file-transfer overlay: mobile -> laptop */}
                    <svg
                      viewBox="0 0 960 720"
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full"
                    >
                      <defs>
                        <linearGradient id="qrd-beam-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#06B6D4" />
                          <stop offset="50%" stopColor="#2563EB" />
                          <stop offset="100%" stopColor="#7C3AED" />
                        </linearGradient>
                        <path
                          id="qrd-transfer-path"
                          d="M 235 352 Q 422 185 612 296"
                          fill="none"
                        />
                        <filter id="qrd-chip-shadow" x="-30%" y="-30%" width="160%" height="160%">
                          <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#1E3A8A" floodOpacity="0.28" />
                        </filter>
                      </defs>

                      {/* Flowing transfer beam */}
                      <path
                        d="M 235 352 Q 422 185 612 296"
                        fill="none"
                        stroke="url(#qrd-beam-grad)"
                        strokeWidth="4"
                        strokeLinecap="round"
                        strokeDasharray="10 8"
                        className="qrd-transfer-beam opacity-85"
                      />

                      {/* Phone send pulse */}
                      <circle cx="235" cy="352" r="14" fill="none" stroke="#06B6D4" strokeWidth="3" className="qrd-pulse-ring" />
                      <circle cx="235" cy="352" r="6" fill="#06B6D4" />

                      {/* Laptop receive pulse */}
                      <circle
                        cx="612"
                        cy="296"
                        r="16"
                        fill="none"
                        stroke="#7C3AED"
                        strokeWidth="3"
                        className="qrd-pulse-ring qrd-pulse-ring-delayed"
                      />
                      <circle cx="612" cy="296" r="6.5" fill="#7C3AED" />

                      {/* Flying PDF file token */}
                      <g filter="url(#qrd-chip-shadow)">
                        <animateMotion
                          dur="2.8s"
                          repeatCount="indefinite"
                          keyTimes="0;1"
                          keySplines="0.42 0 0.58 1"
                          calcMode="spline"
                        >
                          <mpath href="#qrd-transfer-path" />
                        </animateMotion>
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.14;0.84;1"
                          dur="2.8s"
                          repeatCount="indefinite"
                        />
                        <rect x="-18" y="-22" width="36" height="44" rx="7" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2.2" />
                        <rect x="-11" y="-12" width="22" height="5" rx="2.5" fill="#FDA4AF" />
                        <rect x="-11" y="-3" width="16" height="4" rx="2" fill="#E2E8F0" />
                        <rect x="-18" y="6" width="36" height="16" rx="5" fill="#E11D48" />
                        <text x="0" y="17.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                          PDF
                        </text>
                      </g>

                      {/* Flying IMG file token */}
                      <g filter="url(#qrd-chip-shadow)">
                        <animateMotion
                          dur="2.8s"
                          begin="0.95s"
                          repeatCount="indefinite"
                          keyTimes="0;1"
                          keySplines="0.42 0 0.58 1"
                          calcMode="spline"
                        >
                          <mpath href="#qrd-transfer-path" />
                        </animateMotion>
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.14;0.84;1"
                          dur="2.8s"
                          begin="0.95s"
                          repeatCount="indefinite"
                        />
                        <rect x="-18" y="-22" width="36" height="44" rx="7" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2.2" />
                        <circle cx="-7" cy="-9" r="3.5" fill="#38BDF8" />
                        <path d="M -12 3 L -4 -5 L 2 1 L 7 -3 L 12 3 Z" fill="#0EA5E9" opacity="0.85" />
                        <rect x="-18" y="6" width="36" height="16" rx="5" fill="#0284C7" />
                        <text x="0" y="17.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                          IMG
                        </text>
                      </g>

                      {/* Flying DOC file token */}
                      <g filter="url(#qrd-chip-shadow)">
                        <animateMotion
                          dur="2.8s"
                          begin="1.9s"
                          repeatCount="indefinite"
                          keyTimes="0;1"
                          keySplines="0.42 0 0.58 1"
                          calcMode="spline"
                        >
                          <mpath href="#qrd-transfer-path" />
                        </animateMotion>
                        <animate
                          attributeName="opacity"
                          values="0;1;1;0"
                          keyTimes="0;0.14;0.84;1"
                          dur="2.8s"
                          begin="1.9s"
                          repeatCount="indefinite"
                        />
                        <rect x="-18" y="-22" width="36" height="44" rx="7" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.2" />
                        <rect x="-11" y="-12" width="22" height="5" rx="2.5" fill="#93C5FD" />
                        <rect x="-11" y="-3" width="18" height="4" rx="2" fill="#E2E8F0" />
                        <rect x="-18" y="6" width="36" height="16" rx="5" fill="#2563EB" />
                        <text x="0" y="17.5" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" fontFamily="system-ui, sans-serif">
                          DOC
                        </text>
                      </g>
                    </svg>
                  </div>
                </div>

                <ul
                  aria-label="QR Drop highlights"
                  className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:mt-0"
                >
                  {HERO_HIGHLIGHTS.map((item, idx) => {
                    const Icon = item.icon;
                    const isActive = hoveredIdx === idx;
                    const isDimmed = hoveredIdx !== null && !isActive;
                    return (
                      <li
                        key={item.label}
                        tabIndex={0}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        onFocus={() => setHoveredIdx(idx)}
                        onBlur={() => setHoveredIdx(null)}
                        style={{ animationDelay: item.delay }}
                        className={`qrd-float-card group inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border bg-white px-2.5 py-1.5 text-[11px] font-semibold text-navy-900 shadow-md transition-all duration-200 sm:absolute sm:text-xs dark:bg-slate-900 dark:text-white ${item.pos} ${
                          isActive
                            ? `z-20 scale-105 shadow-lg ${item.activeRing}`
                            : isDimmed
                              ? 'z-10 border-slate-200/70 opacity-65 shadow-blue-900/5 dark:border-slate-800'
                              : 'z-10 border-slate-200/90 shadow-blue-900/5 hover:scale-105 dark:border-slate-700/80'
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-110 ${item.iconBg}`}
                        >
                          <Icon aria-hidden="true" className="h-3 w-3" />
                        </span>
                        <span>{item.label}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>

          {/* 3-Step Strip */}
          <div className="mt-12 grid grid-cols-1 gap-4 border-t border-slate-200/80 pt-8 md:grid-cols-3 md:gap-6 dark:border-slate-800">
            {STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.number}
                  className="flex items-start gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#111B2E]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-50 to-violet-50 text-[#2563EB] dark:from-blue-950/60 dark:to-violet-950/60 dark:text-violet-300">
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] font-semibold tracking-wider text-[#7C3AED] dark:text-violet-300">
                      {step.number}
                    </p>
                    <h2 className="mt-0.5 font-display text-base font-bold text-navy-900 dark:text-white">
                      {step.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {step.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Supported Tools Directory (19 live tools) */}
      <section
        id="supported-tools"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
              Choose a Tool to Start QR Drop
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Click any tool below to open it with its live QR Code File Upload session ready to scan.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {QR_FEATURED_TOOL_LINKS.map((item) => (
              <Link
                key={item.slug}
                to={`${item.to}?openQr=1`}
                onClick={() => handleCtaClick('qr_drop_quick_chip', item.slug)}
                className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 transition-colors hover:border-accent-blue/60 hover:text-accent-blue dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-accent-cyan/60 dark:hover:text-accent-cyan"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>

        {/* PDF Tools */}
        <div className="mt-8">
          <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            PDF Tools ({pdfTools.length})
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {pdfTools.map((tool) => {
              const cat = CATEGORY_MAP[tool.category];
              const Icon = getToolIcon(tool.icon);
              return (
                <Link
                  key={tool.slug}
                  to={`/tools/${tool.slug}/?openQr=1`}
                  onClick={() => handleCtaClick('qr_drop_tool_grid', tool.slug)}
                  className={`group flex min-w-0 flex-col rounded-xl border p-3.5 transition-colors sm:p-4 ${cat.cardSurfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${cat.accentBgLight} ${cat.accentBgDark} ${cat.accentColor}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <QrCode
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-accent-blue dark:text-slate-600 dark:group-hover:text-accent-cyan"
                    />
                  </div>
                  <p className="mt-3 font-display text-sm font-semibold leading-snug text-navy-900 group-hover:text-accent-blue dark:text-slate-100 dark:group-hover:text-cyan-300">
                    {tool.name}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    {tool.slug === 'scan-edit-print' ? 'PDF, JPG, PNG, WEBP · Max 20 MB' : 'PDF · Max 20 MB'}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Image Tools */}
        <div className="mt-10">
          <h3 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            Image Tools ({imageTools.length})
          </h3>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
            {imageTools.map((tool) => {
              const cat = CATEGORY_MAP[tool.category];
              const Icon = getToolIcon(tool.icon);
              return (
                <Link
                  key={tool.slug}
                  to={`/tools/${tool.slug}/?openQr=1`}
                  onClick={() => handleCtaClick('qr_drop_tool_grid', tool.slug)}
                  className={`group flex min-w-0 flex-col rounded-xl border p-3.5 transition-colors sm:p-4 ${cat.cardSurfaceClass}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${cat.accentBgLight} ${cat.accentBgDark} ${cat.accentColor}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <QrCode
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-slate-300 transition-colors group-hover:text-accent-blue dark:text-slate-600 dark:group-hover:text-accent-cyan"
                    />
                  </div>
                  <p className="mt-3 font-display text-sm font-semibold leading-snug text-navy-900 group-hover:text-accent-blue dark:text-slate-100 dark:group-hover:text-cyan-300">
                    {tool.name}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                    JPG, PNG, WEBP · Max 20 MB
                  </p>
                </Link>
              );
            })}
          </div>
        </div>

        <SocialShareBar
          variant="bar"
          url={getCanonicalUrl('/qr-drop/')}
          title="QR Drop – Upload Files from Phone to PC | Tools Master"
          description="Send PDFs and images straight from your phone to your desktop browser tool with one QR scan."
          heading="Share QR Drop"
          className="mt-10"
        />
      </section>

      {/* How It Works & Security Notes + 10 FAQs */}
      <section className="border-t border-slate-200/80 bg-slate-50/70 py-12 sm:py-16 dark:border-slate-800 dark:bg-[#0D1526]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-accent-blue dark:text-accent-cyan">
                <Lock aria-hidden="true" className="h-4 w-4" />
                <span>How QR Drop Handles Your Files</span>
              </div>
              <h2 className="mt-2 font-display text-2xl font-bold text-navy-900 dark:text-white">
                How It Works &amp; FAQ
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                When you open QR Drop inside a supported tool, your browser creates a unique
                256-bit one-time session token stored only in the QR URL fragment (never in HTTP
                paths). Scanning the code pairs your phone and computer directly via WebRTC
                DataChannel using a temporary Supabase Realtime signaling channel solely for
                connection setup.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Every file is verified for format, size (up to 20 MB), file signature bytes, and
                SHA-256 integrity before appearing inside the open tool. No files are stored on a
                server or database.
              </p>
              <Link
                to="/blog/how-to-upload-files-from-mobile-to-pc-using-qr-code/"
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent-blue hover:underline underline-offset-4 dark:text-cyan-300"
              >
                Read the full step-by-step QR upload guide
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>

            <div className="lg:col-span-8">
              <FAQAccordion items={QR_UPLOAD_FAQS} />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
