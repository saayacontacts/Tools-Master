import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { getCanonicalUrl } from '../../config/site';
import { getLivePopularTools } from '../../config/tools';

export function PopularToolsPage() {
  const popular = getLivePopularTools(24);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Popular Online Tools – Tools Master',
    description:
      'Most-used browser-side utilities including Merge PDF, Image Compressor, GST Calculator, JSON Formatter, Resume Builder, and QR Code Generator.',
    url: getCanonicalUrl('/popular/'),
  };

  return (
    <>
      <SEOHead
        title="Popular Free Online Tools – Most Used Utilities | Tools Master"
        description="Explore the most requested online tools on Tools Master including PDF editors, image compressors, calculators, JSON tools, resume builder, and QR code generator."
        path="/popular/"
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Popular Tools' }]} />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
              Popular Tools
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              High-utility everyday tools prioritized across PDF, image, finance, writing,
              developer, business, student, and creator workflows.
            </p>
          </div>
          <Link
            to="/tools/"
            className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
          >
            See all tools
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {popular.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      </div>
    </>
  );
}
