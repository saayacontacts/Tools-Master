import { Link, useParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { FAQAccordion } from '../../components/FAQ/FAQAccordion';
import { SEOHead } from '../../components/SEO/SEOHead';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { getCategoryBySlug, LIVE_CATEGORIES } from '../../config/categories';
import { getCanonicalUrl } from '../../config/site';
import { getLiveToolsByCategory } from '../../config/tools';
import { getToolIcon } from '../../utils/iconMap';
import { NotFoundPage } from '../Legal/NotFoundPage';

export function CategoryPage() {
  const { slug = '' } = useParams();
  const category = getCategoryBySlug(slug);

  if (!category || !LIVE_CATEGORIES.some((c) => c.slug === category.slug)) {
    return <NotFoundPage />;
  }

  const tools = getLiveToolsByCategory(category.slug);
  const otherCategories = LIVE_CATEGORIES.filter((c) => c.slug !== category.slug).slice(0, 6);
  const Icon = getToolIcon(category.icon);

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: category.name,
      description: category.seoDescription,
      url: getCanonicalUrl(`/categories/${category.slug}/`),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Categories', item: getCanonicalUrl('/categories/') },
        {
          '@type': 'ListItem',
          position: 3,
          name: category.name,
          item: getCanonicalUrl(`/categories/${category.slug}/`),
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: category.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: { '@type': 'Answer', text: faq.answer },
      })),
    },
  ];

  return (
    <>
      <SEOHead
        title={category.seoTitle}
        description={category.seoDescription}
        path={`/categories/${category.slug}/`}
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Categories', to: '/categories/' },
            { label: category.name },
          ]}
        />

        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
          >
            <Icon className="h-7 w-7" />
          </span>
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
              {category.name}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              {category.description}
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Client-side privacy architecture
            </p>
          </div>
        </div>

        <section className="mt-10">
          <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
            All {category.name}
          </h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {tools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} showCategory={false} />
            ))}
          </div>
        </section>

        {/* Category FAQs */}
        <section className="mt-12 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
            Frequently Asked Questions about {category.name}
          </h2>
          <div className="mt-5">
            <FAQAccordion items={category.faqs} />
          </div>
        </section>

        {/* Explore Other Categories */}
        <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
            Explore Other Categories
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {otherCategories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/categories/${cat.slug}/`}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-navy-300 hover:text-accent-blue dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:text-blue-400"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
