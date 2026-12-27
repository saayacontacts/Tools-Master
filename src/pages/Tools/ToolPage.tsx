import { Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { FAQAccordion } from '../../components/FAQ/FAQAccordion';
import { SEOHead } from '../../components/SEO/SEOHead';
import { SocialShareBar } from '../../components/SocialShare/SocialShareBar';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { CATEGORY_MAP } from '../../config/categories';
import { getCanonicalUrl } from '../../config/site';
import { getLiveRelatedTools, getToolBySlug } from '../../config/tools';
import { supportsQrUpload } from '../../features/mobileTransfer/supportedTools';
import { ToolQrPromoBanner } from '../../components/MobileUpload/ToolQrPromoBanner';
import { LIVE_TOOL_COMPONENTS } from '../../tools';
import { getToolIcon } from '../../utils/iconMap';
import { NotFoundPage } from '../Legal/NotFoundPage';

export function ToolPage() {
  const { slug = '' } = useParams();
  const tool = getToolBySlug(slug);

  const LiveComponent = tool ? LIVE_TOOL_COMPONENTS[tool.slug] : undefined;

  if (!tool || !LiveComponent) {
    return <NotFoundPage />;
  }

  const category = CATEGORY_MAP[tool.category];
  const relatedTools = getLiveRelatedTools(tool, 6);
  const Icon = getToolIcon(tool.icon);
  const toolPath = `/tools/${tool.slug}/`;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    url: getCanonicalUrl(toolPath),
    description: tool.description,
    applicationCategory: category.name,
    operatingSystem: 'All',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  };

  return (
    <>
      <SEOHead
        title={tool.seoTitle}
        description={tool.seoDescription}
        path={toolPath}
        ogImageAlt={`${tool.name} – Free Online Tool | Tools Master`}
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: category.name, to: `/categories/${category.slug}/` },
            { label: tool.name },
          ]}
        />

        {/* Tool Header */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4 max-w-3xl">
            <span
              className={`mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
            >
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
                {tool.name}
              </h1>
              <p className="mt-2 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                {tool.description}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center self-start sm:pt-1">
            <SocialShareBar
              variant="compact"
              url={getCanonicalUrl(toolPath)}
              title={tool.seoTitle}
              description={tool.description}
              heading={`Share ${tool.name}`}
            />
          </div>
        </div>

        {/* Main 2-column content + desktop sidebar */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-8">
            {/* Tool Workspace Slot */}
            <section
              aria-label={`${tool.name} workspace`}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-8 dark:border-slate-800 dark:bg-[#111B2E]"
            >
              {supportsQrUpload(tool.slug) && (
                <ToolQrPromoBanner toolSlug={tool.slug} toolName={tool.name} />
              )}
              <Suspense
                fallback={
                  <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                    Loading {tool.name}…
                  </div>
                }
              >
                <LiveComponent />
              </Suspense>
            </section>

            {/* Social Share Bar */}
            <SocialShareBar
              variant="bar"
              url={getCanonicalUrl(toolPath)}
              title={`${tool.name} – Free Online Tool | Tools Master`}
              description={tool.description}
              heading="Share this tool"
            />

            {/* How to Use */}
            <section>
              <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
                How to Use {tool.name}
              </h2>
              <ol className="mt-4 space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
                {tool.howTo.map((step, index) => (
                  <li key={step} className="flex items-start gap-3.5 text-sm text-slate-700 dark:text-slate-300">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-navy-50 font-mono text-xs font-semibold text-navy-900 tabular-nums dark:bg-slate-800 dark:text-blue-300">
                      {index + 1}
                    </span>
                    <span className="pt-0.5 leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            {/* Tool FAQs */}
            <section>
              <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
                Frequently Asked Questions
              </h2>
              <div className="mt-4">
                <FAQAccordion items={tool.faqs} />
              </div>
            </section>
          </div>

          {/* Right Sidebar */}
          <aside className="space-y-8 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111B2E]">
              <h2 className="font-display text-base font-semibold text-navy-900 dark:text-white">
                Related {category.shortName} Tools
              </h2>
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {relatedTools.map((rel) => (
                  <li key={rel.slug}>
                    <Link
                      to={`/tools/${rel.slug}/`}
                      className="block py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-accent-blue dark:text-slate-300 dark:hover:text-blue-400"
                    >
                      {rel.name}
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                to={`/categories/${category.slug}/`}
                className="mt-3 inline-block text-xs font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
              >
                View all {category.name}
              </Link>
            </div>
          </aside>
        </div>

        {/* Related Tools Bottom Grid */}
        <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
          <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
            More Tools You Might Need
          </h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {relatedTools.slice(0, 3).map((rel) => (
              <ToolCard key={rel.slug} tool={rel} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
