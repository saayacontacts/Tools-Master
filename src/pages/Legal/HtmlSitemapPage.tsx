import { Link } from 'react-router-dom';
import { PUBLISHED_POSTS } from '../../blog';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { LIVE_CATEGORIES } from '../../config/categories';
import { siteConfig } from '../../config/site';
import { getLiveToolsByCategory } from '../../config/tools';

export function HtmlSitemapPage() {
  return (
    <>
      <SEOHead
        title={`HTML Sitemap – All Tools & Pages | ${siteConfig.name}`}
        description={`Complete HTML sitemap linking to every live category, all online tool pages, and legal information pages on ${siteConfig.name}.`}
        path="/sitemap/"
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'HTML Sitemap' }]} />

        <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          HTML Sitemap
        </h1>
        <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Quick index to all categories, live tool
          routes, and informational pages across {siteConfig.name}. An XML version is available at{' '}
          <a
            href="/sitemap.xml"
            className="font-mono text-xs text-accent-blue underline underline-offset-2 dark:text-blue-400"
          >
            /sitemap.xml
          </a>
          .
        </p>

        <section className="mt-10 border-t border-slate-200 pt-8 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            Core &amp; Legal Pages
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-4">
            {[
              { label: 'Home', to: '/' },
              { label: 'All Tools', to: '/tools/' },
              { label: 'All Categories', to: '/categories/' },
              { label: 'Popular Tools', to: '/popular/' },
              { label: 'QR Drop', to: '/qr-drop/' },
              { label: 'Blog', to: '/blog/' },
              ...siteConfig.legalLinks,
            ].map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-slate-700 hover:text-accent-blue hover:underline underline-offset-2 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {LIVE_CATEGORIES.map((category) => {
            const categoryTools = getLiveToolsByCategory(category.slug);
            return (
              <div
                key={category.slug}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#111B2E]"
              >
                <h2 className="font-display text-base font-semibold text-navy-900 dark:text-white">
                  <Link
                    to={`/categories/${category.slug}/`}
                    className="hover:text-accent-blue hover:underline underline-offset-2 dark:hover:text-blue-400"
                  >
                    {category.name}
                  </Link>
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
                  {categoryTools.map((tool) => (
                    <li key={tool.slug}>
                      <Link
                        to={`/tools/${tool.slug}/`}
                        className="hover:text-accent-blue hover:underline underline-offset-2 dark:hover:text-blue-400"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>

        <section className="mt-12 border-t border-slate-200 pt-8 dark:border-slate-800">
          <h2 className="font-display text-lg font-bold text-navy-900 dark:text-white">
            <Link
              to="/blog/"
              className="hover:text-accent-blue hover:underline underline-offset-2 dark:hover:text-blue-400"
            >
              Blog Guides
            </Link>
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {PUBLISHED_POSTS.map((post) => (
              <li key={post.slug}>
                <Link
                  to={`/blog/${post.slug}/`}
                  className="text-slate-700 hover:text-accent-blue hover:underline underline-offset-2 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
