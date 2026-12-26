import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { CategoryCard } from '../../components/CategoryCard/CategoryCard';
import { SEOHead } from '../../components/SEO/SEOHead';
import { LIVE_CATEGORIES } from '../../config/categories';
import { getCanonicalUrl } from '../../config/site';

export function CategoriesIndexPage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Tool Categories – Tools Master',
    description:
      'Browse live tool categories on Tools Master covering PDF, image, calculators, text, and developer utilities.',
    url: getCanonicalUrl('/categories/'),
  };

  return (
    <>
      <SEOHead
        title="Online Tool Categories | Tools Master"
        description="Explore Tools Master’s live tool categories containing free browser-side utilities for PDF documents, images, calculations, text, and developer tasks."
        path="/categories/"
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Categories' }]} />

        <div className="max-w-3xl">
          <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
            Tool Categories
          </h1>
          <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Every category groups live browser-side tools tailored to a specific workflow, with
            zero server uploads or mandatory accounts.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {LIVE_CATEGORIES.map((category) => (
            <CategoryCard key={category.slug} category={category} />
          ))}
        </div>
      </div>
    </>
  );
}
