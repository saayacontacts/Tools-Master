import { Link, useParams } from 'react-router-dom';
import { BLOG_CATEGORIES, getBlogCategoryBySlug, getPostsByCategory } from '../../blog';
import { BlogBreadcrumb } from '../../components/Blog/BlogBreadcrumb';
import { BlogCard } from '../../components/Blog/BlogCard';
import { SEOHead } from '../../components/SEO/SEOHead';
import { getCanonicalUrl } from '../../config/site';
import { getToolIcon } from '../../utils/iconMap';
import { NotFoundPage } from '../Legal/NotFoundPage';

export function BlogCategoryPage() {
  const { slug = '' } = useParams();
  const category = getBlogCategoryBySlug(slug);

  if (!category) {
    return <NotFoundPage />;
  }

  const posts = getPostsByCategory(category.slug);
  const otherCategories = BLOG_CATEGORIES.filter((c) => c.slug !== category.slug);
  const Icon = getToolIcon(category.icon);
  const hasPosts = posts.length > 0;
  const pagePath = `/blog/category/${category.slug}/`;

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: category.name,
      description: category.seoDescription,
      url: getCanonicalUrl(pagePath),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog/') },
        { '@type': 'ListItem', position: 3, name: category.name, item: getCanonicalUrl(pagePath) },
      ],
    },
  ];

  return (
    <>
      <SEOHead
        title={category.seoTitle}
        description={category.seoDescription}
        path={pagePath}
        noindex={!hasPosts}
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <BlogBreadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Blog', to: '/blog/' },
            { label: category.name },
          ]}
        />

        <header className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
          >
            <Icon className="h-7 w-7" />
          </span>
          <div className="max-w-3xl">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
              {category.name}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
              {category.description}
            </p>
          </div>
        </header>

        <section className="mt-10">
          {hasPosts ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <BlogCard key={post.slug} post={post} />
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
                Guides for {category.name} are on the way
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-400">
                No articles have been published in this category yet. Explore our published guides
                or use the live browser tools right away.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Link
                  to="/blog/"
                  className="rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
                >
                  Browse All Articles
                </Link>
                <Link
                  to="/tools/"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Explore Tools
                </Link>
              </div>
            </div>
          )}
        </section>

        <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            Other Blog Categories
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {otherCategories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/blog/category/${cat.slug}/`}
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
