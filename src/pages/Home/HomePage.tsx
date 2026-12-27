import { ArrowRight, QrCode, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CategoryCard } from '../../components/CategoryCard/CategoryCard';
import { FAQAccordion } from '../../components/FAQ/FAQAccordion';
import { ToolSearch } from '../../components/Search/ToolSearch';
import { SEOHead } from '../../components/SEO/SEOHead';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { LIVE_CATEGORIES, type CategorySlug } from '../../config/categories';
import { getCanonicalUrl, siteConfig } from '../../config/site';
import { LIVE_TOOLS } from '../../config/tools';

const CORE_LAUNCH_SLUGS: CategorySlug[] = [
  'pdf-tools',
  'image-tools',
  'calculator-tools',
  'text-tools',
];

const HOME_FAQS = [
  {
    question: 'Are all tools on Tools Master completely free to use?',
    answer:
      'Yes. Tools Master is designed as a free utility directory with no mandatory login, no subscription paywall, and no paid API keys required for core browser-side tools.',
  },
  {
    question: 'Are my PDFs, images, and documents uploaded to a server?',
    answer:
      'No. Tools Master processes files and text locally inside your browser using client-side APIs such as PDF-lib, PDF.js, JSZip, and HTML5 Canvas so your files remain on your device.',
  },
  {
    question: 'Which tool categories are available on Tools Master?',
    answer:
      'All live browser-side tools are organized across PDF Tools, Image Tools, Calculator Tools, Text Tools, and Developer Tools. Every listed tool is ready to use immediately.',
  },
  {
    question: 'Does Tools Master work on mobile phones and tablets?',
    answer:
      'Yes. Every page, search input, navigation menu, and planned tool layout follows a mobile-first responsive grid with dark and light modes.',
  },
  {
    question: 'How does Tools Master sustain free access without charging users?',
    answer:
      'The architecture includes clean, clearly separated display advertising slots ready for future Google AdSense or Adsterra configuration. Ads are never placed over buttons or disguised as downloads.',
  },
];

const WHY_CHOOSE = [
  {
    num: '01',
    title: 'Local Browser Processing',
    description:
      'Every utility is engineered around client-side JavaScript APIs so PDFs, photos, financial inputs, and drafts stay inside your browser memory.',
  },
  {
    num: '02',
    title: 'Zero Sign-Up Required',
    description:
      'Open a tool page, complete your task, and leave—no accounts, email verifications, or compulsory cloud dashboards.',
  },
  {
    num: '03',
    title: 'Free & Independent',
    description:
      'Built without paid APIs, server-side document queues, or subscription lock-ins. Core utilities operate directly on standard web standards.',
  },
  {
    num: '04',
    title: 'Fast, Accessible & Mobile-First',
    description:
      'Clean typography, light and dark themes, static pre-rendered HTML routes, and lightweight bundles keep loading fast across desktop and mobile.',
  },
];

const POPULAR_SEARCH_LINKS = [
  { label: 'Merge PDF', to: '/tools/merge-pdf/' },
  { label: 'Image Compressor', to: '/tools/image-compressor/' },
  { label: 'GST Calculator', to: '/tools/gst-calculator/' },
  { label: 'EMI Calculator', to: '/tools/emi-calculator/' },
  { label: 'Word Counter', to: '/tools/word-counter/' },
  { label: 'Case Converter', to: '/tools/case-converter/' },
];

export function HomePage() {
  const coreCategories = CORE_LAUNCH_SLUGS
    .map((slug) => LIVE_CATEGORIES.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const otherCategories = LIVE_CATEGORIES.filter((c) => !CORE_LAUNCH_SLUGS.includes(c.slug));

  const popularTools = CORE_LAUNCH_SLUGS.flatMap((slug) => {
    const inCategory = LIVE_TOOLS.filter((t) => t.category === slug);
    const preferred = inCategory.filter((t) => t.isPopular);
    const rest = inCategory.filter((t) => !t.isPopular);
    return [...preferred, ...rest].slice(0, 3);
  });

  const recentTools = LIVE_TOOLS.filter((t) => t.category === 'text-tools')
    .slice(0, 4)
    .concat(LIVE_TOOLS.filter((t) => t.category === 'calculator-tools').slice(0, 2))
    .concat(LIVE_TOOLS.filter((t) => t.category === 'image-tools').slice(0, 2));

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteConfig.name,
    alternateName: `${siteConfig.name} – ${siteConfig.tagline}`,
    url: getCanonicalUrl('/'),
    description: siteConfig.description,
    potentialAction: {
      '@type': 'SearchAction',
      target: `${getCanonicalUrl('/tools/')}?q={search_term_string}`,
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <>
      <SEOHead
        title="Tools Master – Free Online Tools & QR Drop"
        description="Free browser-side PDF, image, calculator, text, and developer tools—plus QR Drop to upload files from phone to PC in one scan."
        path="/"
        structuredData={structuredData}
      />

      {/* 1. Hero Section */}
      <section className="hero-grid-pattern relative border-b border-slate-200/80 bg-gradient-to-b from-blue-50/70 via-cyan-50/20 to-white dark:border-slate-800 dark:from-[#0F1B3D] dark:via-[#0A1128] dark:to-[#0A1128]">
        <div className="mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          {/* Brand Emblem Logo (no text) */}
          <div className="mx-auto mb-5 flex justify-center sm:mb-7">
            <div className="inline-flex h-24 w-24 items-center justify-center bg-transparent sm:h-40 sm:w-40 md:h-44 md:w-44">
              <img
                src="/assets/tools-master-emblem.png"
                alt="Tools Master emblem"
                className="h-full w-full object-contain drop-shadow-[0_6px_18px_rgba(15,23,42,0.16)] dark:drop-shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
              />
            </div>
          </div>

          <p className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5 text-xs font-medium text-navy-700 sm:text-sm dark:text-cyan-300">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span className="rounded-md border border-blue-300/80 bg-blue-100/80 px-2.5 py-0.5 font-semibold text-blue-700 dark:border-blue-700/70 dark:bg-blue-900/50 dark:text-blue-200">
              Starting with 4 Core Suites
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
            <span className="rounded-md border border-violet-300/80 bg-gradient-to-r from-red-100/70 via-blue-100/70 to-emerald-100/70 px-2.5 py-0.5 font-semibold text-violet-800 dark:border-violet-700/70 dark:from-red-950/50 dark:via-blue-950/50 dark:to-emerald-950/50 dark:text-violet-200">
              PDF, Image, Calculators &amp; Text
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">·</span>
            <span className="rounded-md border border-emerald-300/80 bg-emerald-100/80 px-2.5 py-0.5 font-semibold text-emerald-700 dark:border-emerald-700/70 dark:bg-emerald-900/50 dark:text-emerald-200">
              Zero uploads or sign-up
            </span>
          </p>

          <h1 className="mx-auto mt-4 max-w-5xl font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.75rem] lg:leading-[1.08] dark:text-white">
            Free Online Tools for <span className="text-accent-blue dark:text-accent-cyan">Everyone</span>
          </h1>

          {/* 4. Prominent Search Bar */}
          <div className="mx-auto mt-8 max-w-3xl">
            <ToolSearch />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500 sm:text-sm dark:text-slate-400">
            <span>Popular:</span>
            {POPULAR_SEARCH_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="font-medium text-navy-800 underline-offset-4 hover:text-accent-blue hover:underline dark:text-slate-300 dark:hover:text-blue-400"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-col items-stretch justify-center gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              to="/tools/"
              className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-accent-blue px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-navy-600 sm:w-auto sm:text-base dark:bg-accent-blue dark:hover:bg-blue-500"
            >
              Browse All Tools
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/categories/"
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 sm:w-auto sm:text-base dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Explore Categories
            </Link>
          </div>
        </div>
      </section>

      {/* Compact QR Drop Teaser Strip (Full showcase lives at /qr-drop/) */}
      <section aria-label="QR Drop mobile file transfer" className="border-b border-slate-200/80 bg-gradient-to-r from-[#0E2356] via-[#102A68] to-[#0B1A42] py-5 text-white dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-start gap-3.5 sm:items-center">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-400/15 text-cyan-300">
              <QrCode aria-hidden="true" className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-white sm:text-base">
                New: QR Drop <span className="font-normal text-blue-100/85">— Your Phone. Your Computer. One QR Scan.</span>
              </p>
              <p className="mt-0.5 text-xs text-blue-100/80">
                Upload PDFs &amp; images from Android or iPhone straight to 20 live desktop tools—including Scan, Edit &amp; Print Studio. No USB cable or app needed.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2.5">
            <Link
              to="/qr-drop/"
              className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-navy-950 transition-colors hover:bg-cyan-300 sm:flex-none sm:text-sm"
            >
              Explore QR Drop
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link
              to="/tools/merge-pdf/?openQr=1"
              className="inline-flex min-h-[40px] flex-1 items-center justify-center rounded-lg border border-white/25 bg-white/5 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/15 sm:flex-none sm:text-sm"
            >
              Try Now
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Start With 4 Core Tool Suites */}
      <section className="mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
              Start with Our 4 Core Tool Suites
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Everyday browser-side utilities for PDFs, images, calculations, and text—ready to use right now.
            </p>
          </div>
          <Link
            to="/categories/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
          >
            All categories
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
          {coreCategories.map((category) => (
            <CategoryCard key={category.slug} category={category} />
          ))}
        </div>
      </section>

      {/* 6. Popular Live Tools */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
              Popular Tools
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Top working tools from our PDF, Image, Calculator, and Text suites.
            </p>
          </div>
          <Link
            to="/popular/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
          >
            View all popular tools
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
          {popularTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* 7. Developer Tools */}
      {otherCategories.length > 0 && (
        <section className="border-y border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-[#0D1526]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
                  More Live Tool Suites
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Additional ready-to-use browser utilities for developers and engineers.
                </p>
              </div>
              <Link
                to="/categories/"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
              >
                Category directory
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {otherCategories.map((category) => (
                <CategoryCard key={category.slug} category={category} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 8. Featured Everyday Tools */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
              Featured Everyday Tools
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Instant text, calculator, and image utilities ready with zero sign-up.
            </p>
          </div>
          <Link
            to="/tools/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
          >
            Browse full directory
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4">
          {recentTools.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </section>

      {/* 8. Why Choose Tools Master? */}
      <section className="border-t border-slate-200/80 bg-slate-50/70 py-16 dark:border-slate-800 dark:bg-[#0D1526]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
              Why Choose Tools Master?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              Designed from day one as an international utility platform that respects user
              privacy, speed, and transparency.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE.map((item) => (
              <div
                key={item.num}
                className="border-t border-slate-300 pt-5 dark:border-slate-700"
              >
                <span className="font-mono text-xs font-medium text-accent-blue tabular-nums dark:text-blue-400">
                  {item.num}.
                </span>
                <h3 className="mt-2 font-display text-lg font-semibold text-navy-900 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. Frequently Asked Questions */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl dark:text-white">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Quick answers on privacy, local processing, browser support, and free access.
          </p>
        </div>

        <div className="mt-10">
          <FAQAccordion items={HOME_FAQS} />
        </div>
      </section>
    </>
  );
}
