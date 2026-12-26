import { ArrowRight, ShieldCheck } from 'lucide-react';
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

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: siteConfig.name,
      url: getCanonicalUrl('/'),
      description: siteConfig.description,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${getCanonicalUrl('/tools/')}?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: HOME_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];

  return (
    <>
      <SEOHead
        title="Tools Master – All Your Tools. One Master Platform."
        description="Explore free browser-side online tools across PDF, image, calculator, text, and developer utilities."
        path="/"
        structuredData={structuredData}
      />

      {/* 1. Hero Section */}
      <section className="hero-grid-pattern relative border-b border-slate-200/80 bg-gradient-to-b from-blue-50/70 via-cyan-50/20 to-white dark:border-slate-800 dark:from-[#0F1B3D] dark:via-[#0A1128] dark:to-[#0A1128]">
        <div className="mx-auto max-w-5xl px-4 py-14 text-center sm:px-6 sm:py-20 lg:px-8">
          {/* Brand Emblem Logo (no text) */}
          <div className="mx-auto mb-7 flex justify-center">
            <div className="inline-flex h-32 w-32 items-center justify-center overflow-hidden bg-transparent sm:h-40 sm:w-40 md:h-44 md:w-44 dark:rounded-3xl dark:bg-white">
              <img
                src="/src/assets/images/tools_master_emblem_1798292914474.jpg"
                alt="Tools Master emblem"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-110 object-contain mix-blend-multiply dark:mix-blend-normal"
              />
            </div>
          </div>

          <p className="inline-flex items-center gap-2 text-xs font-medium text-navy-700 dark:text-cyan-300">
            <ShieldCheck aria-hidden="true" className="h-4 w-4 text-accent-blue dark:text-accent-cyan" />
            <span>Starting with 4 Core Suites</span>
            <span aria-hidden="true">·</span>
            <span>PDF, Image, Calculators &amp; Text</span>
            <span aria-hidden="true">·</span>
            <span>Zero uploads or sign-up</span>
          </p>

          <h1 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-bold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.1] dark:text-white">
            Free Online Tools for <span className="text-accent-blue dark:text-accent-cyan">Everyone</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            Start instantly with our 4 core browser-side suites—PDF Tools, Image Tools,
            Calculators, and Text Tools—all running privately on your device with no accounts,
            uploads, or subscriptions.
          </p>

          {/* 4. Prominent Search Bar */}
          <div className="mx-auto mt-8 max-w-2xl">
            <ToolSearch />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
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

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/tools/"
              className="inline-flex items-center gap-2 rounded-lg bg-accent-blue px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-600 dark:bg-accent-blue dark:hover:bg-blue-500"
            >
              Browse All Tools
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/categories/"
              className="inline-flex items-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Explore Categories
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

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
