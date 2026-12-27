import { BookOpen, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BLOG_CATEGORIES,
  getFeaturedPost,
  getPopularPosts,
  getPostsByCategory,
  searchBlogPosts,
} from '../../blog';
import type { BlogCategorySlug } from '../../blog/types';
import { BlogBreadcrumb } from '../../components/Blog/BlogBreadcrumb';
import { BlogCard } from '../../components/Blog/BlogCard';
import { SEOHead } from '../../components/SEO/SEOHead';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { getCanonicalUrl, siteConfig } from '../../config/site';
import { getLivePopularTools } from '../../config/tools';
import { getToolIcon } from '../../utils/iconMap';

const POSTS_PER_PAGE = 6;

export function BlogHomePage() {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'all' | BlogCategorySlug>('all');
  const [page, setPage] = useState(1);

  const featuredPost = getFeaturedPost();
  const popularPosts = getPopularPosts(3);
  const relatedTools = getLivePopularTools(4);

  const filteredPosts = useMemo(
    () => searchBlogPosts(query, selectedCategory),
    [query, selectedCategory]
  );

  const showFeaturedBanner =
    Boolean(featuredPost) && query.trim() === '' && selectedCategory === 'all' && page === 1;

  const listPosts = useMemo(() => {
    if (showFeaturedBanner && featuredPost && filteredPosts.length > 1) {
      return filteredPosts.filter((p) => p.slug !== featuredPost.slug);
    }
    return filteredPosts;
  }, [filteredPosts, showFeaturedBanner, featuredPost]);

  const totalPages = Math.max(1, Math.ceil(listPosts.length / POSTS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginatedPosts = listPosts.slice(
    (safePage - 1) * POSTS_PER_PAGE,
    safePage * POSTS_PER_PAGE
  );

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: `${siteConfig.name} Blog`,
      description:
        'Practical tutorials and step-by-step guides on PDF workflows, image optimization, everyday calculators, developer utilities, and browser privacy.',
      url: getCanonicalUrl('/blog/'),
      publisher: {
        '@type': 'Organization',
        name: siteConfig.name,
        url: getCanonicalUrl('/'),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog/') },
      ],
    },
  ];

  const handleCategoryChange = (slug: 'all' | BlogCategorySlug) => {
    setSelectedCategory(slug);
    setPage(1);
  };

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  return (
    <>
      <SEOHead
        title="Blog – Tutorials, PDF Guides & Optimization Tips | Tools Master"
        description="Read step-by-step guides on merging PDFs, compressing images, converting photos to PDF, and getting more from free browser-based online tools."
        path="/blog/"
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <BlogBreadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Blog' }]} />

        {/* Blog Header */}
        <header className="max-w-3xl">
          <p className="inline-flex items-center gap-2 text-xs font-semibold text-accent-blue dark:text-accent-cyan">
            <BookOpen aria-hidden="true" className="h-4 w-4" />
            <span>Guides &amp; Tutorials</span>
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
            Tools Master Blog
          </h1>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Clear, practical tutorials covering PDF workflows, image optimization, everyday
            calculations, developer utilities, and privacy-first browser computing.
          </p>
        </header>

        {/* Search & Category Filters */}
        <div className="mt-8 space-y-4">
          <div className="relative max-w-xl">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => handleQueryChange(e.target.value)}
              placeholder="Search articles, topics, or guides…"
              aria-label="Search blog articles"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-accent-blue focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleQueryChange('')}
                aria-label="Clear article search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-navy-900 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-nowrap gap-2 overflow-x-auto pb-1 -mx-4 px-4 no-scrollbar sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <button
              type="button"
              onClick={() => handleCategoryChange('all')}
              className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-navy-900 text-white dark:bg-blue-600'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600'
              }`}
            >
              All Topics
            </button>
            {BLOG_CATEGORIES.map((category) => (
              <button
                key={category.slug}
                type="button"
                onClick={() => handleCategoryChange(category.slug)}
                className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  selectedCategory === category.slug
                    ? 'bg-navy-900 text-white dark:bg-blue-600'
                    : 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-600'
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>
        </div>

        {/* Featured Article */}
        {showFeaturedBanner && featuredPost && (
          <section aria-label="Featured article" className="mt-10">
            <BlogCard post={featuredPost} featured />
          </section>
        )}

        {/* Latest / Filtered Articles Grid */}
        <section className="mt-12">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
              {query.trim() || selectedCategory !== 'all' ? 'Matching Articles' : 'Latest Articles'}
            </h2>
            {(query.trim() || selectedCategory !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('all');
                  setPage(1);
                }}
                className="text-xs font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
              >
                Reset filters
              </button>
            )}
          </div>

          {paginatedPosts.length > 0 ? (
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {paginatedPosts.map((post) => (
                <BlogCard key={post.slug} post={post} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <p className="font-display text-base font-semibold text-navy-900 dark:text-white">
                No published articles match this filter yet
              </p>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                Try clearing your search or browse another category while more guides are added.
              </p>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <nav
              aria-label="Blog pagination"
              className="mt-8 flex items-center justify-center gap-2"
            >
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage === 1}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Previous
              </button>
              <span className="px-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                Page {safePage} of {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage === totalPages}
                className="min-h-[38px] rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                Next
              </button>
            </nav>
          )}
        </section>

        {/* Popular Guides & Browse by Category */}
        <div className="mt-16 grid grid-cols-1 gap-10 border-t border-slate-200 pt-12 lg:grid-cols-12 dark:border-slate-800">
          <section className="lg:col-span-5">
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Popular Articles
            </h2>
            <ol className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
              {popularPosts.map((post, idx) => (
                <li key={post.slug} className="flex items-start gap-3.5 py-3.5">
                  <span className="font-mono text-sm font-semibold text-accent-blue tabular-nums dark:text-accent-cyan">
                    0{idx + 1}
                  </span>
                  <div className="min-w-0">
                    <Link
                      to={`/blog/${post.slug}/`}
                      className="font-display text-sm font-semibold text-navy-900 transition-colors hover:text-accent-blue dark:text-white dark:hover:text-blue-400"
                    >
                      {post.title}
                    </Link>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2 dark:text-slate-400">
                      {post.excerpt}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="lg:col-span-7">
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Browse Blog Categories
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {BLOG_CATEGORIES.map((category) => {
                const Icon = getToolIcon(category.icon);
                const hasPublished = getPostsByCategory(category.slug).length > 0;
                return (
                  <Link
                    key={category.slug}
                    to={`/blog/category/${category.slug}/`}
                    className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111B2E] dark:hover:border-slate-700"
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-navy-900 dark:text-white">
                        {category.name}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {hasPublished ? 'Published guides available' : 'Guides coming soon'}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>

        {/* Related Tools */}
        <section className="mt-16 border-t border-slate-200 pt-12 dark:border-slate-800">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Try Our Popular Browser Tools
            </h2>
            <Link
              to="/tools/"
              className="text-sm font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
            >
              Browse all tools
            </Link>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {relatedTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
