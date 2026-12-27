import { Calendar, Clock, RefreshCw } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import {
  BLOG_CATEGORY_MAP,
  estimateReadingTime,
  formatBlogDate,
  getPostBySlug,
  getRelatedPosts,
} from '../../blog';
import { ArticleRenderer } from '../../components/Blog/ArticleRenderer';
import { BlogBreadcrumb } from '../../components/Blog/BlogBreadcrumb';
import { BlogCard } from '../../components/Blog/BlogCard';
import { FAQAccordion } from '../../components/FAQ/FAQAccordion';
import { SEOHead } from '../../components/SEO/SEOHead';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { getCanonicalUrl, siteConfig } from '../../config/site';
import { getToolBySlug } from '../../config/tools';
import { NotFoundPage } from '../Legal/NotFoundPage';

export function BlogPostPage() {
  const { slug = '' } = useParams();
  const post = getPostBySlug(slug);

  if (!post) {
    return <NotFoundPage />;
  }

  const category = BLOG_CATEGORY_MAP[post.category];
  const readingMinutes = estimateReadingTime(post);
  const relatedPosts = getRelatedPosts(post, 3);
  const relatedTools = post.relatedToolSlugs
    .map((s) => getToolBySlug(s))
    .filter((t): t is NonNullable<typeof t> => Boolean(t && t.status === 'live'));

  const postPath = `/blog/${post.slug}/`;
  const canonicalUrl = getCanonicalUrl(postPath);
  const imageUrl = getCanonicalUrl(post.featuredImage.src);

  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.title,
      description: post.seoDescription,
      image: [imageUrl],
      datePublished: post.publishedAt,
      dateModified: post.updatedAt,
      author: {
        '@type': post.author.type,
        name: post.author.name,
        url: getCanonicalUrl('/about/'),
      },
      publisher: {
        '@type': 'Organization',
        name: siteConfig.name,
        url: getCanonicalUrl('/'),
        logo: {
          '@type': 'ImageObject',
          url: getCanonicalUrl(siteConfig.ogImagePath),
        },
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      articleSection: category.name,
      keywords: post.tags.join(', '),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog/') },
        {
          '@type': 'ListItem',
          position: 3,
          name: category.name,
          item: getCanonicalUrl(`/blog/category/${category.slug}/`),
        },
        { '@type': 'ListItem', position: 4, name: post.title, item: canonicalUrl },
      ],
    },
  ];

  return (
    <>
      <SEOHead
        title={post.seoTitle}
        description={post.seoDescription}
        path={postPath}
        type="article"
        ogImage={post.featuredImage.src}
        ogImageWidth={post.featuredImage.width}
        ogImageHeight={post.featuredImage.height}
        ogImageAlt={post.featuredImage.alt}
        publishedTime={post.publishedAt}
        modifiedTime={post.updatedAt}
        author={post.author.name}
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <BlogBreadcrumb
          items={[
            { label: 'Home', to: '/' },
            { label: 'Blog', to: '/blog/' },
            { label: category.name, to: `/blog/category/${category.slug}/` },
            { label: post.title },
          ]}
        />

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Main Article Column */}
          <article className="min-w-0 lg:col-span-8">
            <header>
              <Link
                to={`/blog/category/${category.slug}/`}
                className={`inline-block text-xs font-semibold ${category.accentColor} hover:underline underline-offset-4`}
              >
                {category.name}
              </Link>

              <h1 className="mt-2.5 font-display text-3xl font-extrabold leading-tight tracking-tight text-navy-900 sm:text-4xl dark:text-white">
                {post.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-slate-200 pb-5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <span className="font-semibold text-navy-900 dark:text-slate-200">
                  {post.author.name}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                  Published{' '}
                  <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
                </span>
                {post.updatedAt !== post.publishedAt && (
                  <span className="inline-flex items-center gap-1.5">
                    <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
                    Updated <time dateTime={post.updatedAt}>{formatBlogDate(post.updatedAt)}</time>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                  {readingMinutes} min read
                </span>
              </div>
            </header>

            {/* Featured Image */}
            <figure className="mt-7 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
              <img
                src={post.featuredImage.src}
                alt={post.featuredImage.alt}
                width={post.featuredImage.width}
                height={post.featuredImage.height}
                fetchPriority="high"
                className="aspect-[16/9] w-full object-cover"
              />
              {post.featuredImage.caption && (
                <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
                  {post.featuredImage.caption}
                </figcaption>
              )}
            </figure>

            {/* Body */}
            <div className="mt-8">
              <ArticleRenderer post={post} />
            </div>

            {/* FAQs */}
            {post.faqs.length > 0 && (
              <section id="article-faqs" className="mt-12 scroll-mt-28">
                <h2 className="font-display text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
                  Frequently Asked Questions
                </h2>
                <div className="mt-4">
                  <FAQAccordion items={post.faqs} />
                </div>
              </section>
            )}
          </article>

          {/* Sidebar */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="lg:sticky lg:top-28 space-y-6">
              {relatedTools.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111B2E]">
                  <h2 className="font-display text-base font-bold text-navy-900 dark:text-white">
                    Related Free Tools
                  </h2>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Run these utilities directly in your browser.
                  </p>
                  <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                    {relatedTools.map((tool) => (
                      <li key={tool.slug}>
                        <Link
                          to={`/tools/${tool.slug}/`}
                          className="block py-2.5 text-sm font-medium text-slate-700 transition-colors hover:text-accent-blue dark:text-slate-300 dark:hover:text-blue-400"
                        >
                          {tool.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link
                    to="/tools/"
                    className="mt-3 inline-block text-xs font-medium text-accent-blue hover:underline underline-offset-4 dark:text-blue-400"
                  >
                    View all tools
                  </Link>
                </div>
              )}

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/50">
                <h2 className="font-display text-sm font-bold text-navy-900 dark:text-white">
                  About This Guide
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Written by the {post.author.name}. Every workflow described matches live
                  browser-based tools on {siteConfig.name}.
                </p>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Last updated:{' '}
                  <time dateTime={post.updatedAt}>{formatBlogDate(post.updatedAt)}</time>
                </p>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Tool Cards */}
        {relatedTools.length > 0 && (
          <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Tools Mentioned in This Guide
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {relatedTools.map((tool) => (
                <ToolCard key={tool.slug} tool={tool} />
              ))}
            </div>
          </section>
        )}

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800">
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Related Articles
            </h2>
            <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedPosts.map((rel) => (
                <BlogCard key={rel.slug} post={rel} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
