import { Link } from 'react-router-dom';
import { ToolSearch } from '../../components/Search/ToolSearch';
import { SEOHead } from '../../components/SEO/SEOHead';
import { LIVE_CATEGORIES } from '../../config/categories';
import { siteConfig } from '../../config/site';

export function NotFoundPage() {
  return (
    <>
      <SEOHead
        title={`Page Not Found (404) | ${siteConfig.name}`}
        description={`The page you requested could not be found on ${siteConfig.name}. Search our free online tools or browse categories below.`}
        path="/404/"
        noindex
      />

      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <p className="font-mono text-sm font-medium text-accent-blue tabular-nums dark:text-blue-400">
          404 Error
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          We couldn’t find that page
        </h1>
        <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
          The link may have moved or been mistyped. Search all tools or jump
          directly into a category below.
        </p>

        <div className="mx-auto mt-8 max-w-xl text-left">
          <ToolSearch size="md" placeholder="Search for a tool…" />
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-2.5">
          <Link
            to="/"
            className="rounded-lg bg-accent-blue px-5 py-2.5 text-sm font-medium text-white hover:bg-navy-600 dark:bg-accent-blue dark:hover:bg-blue-500"
          >
            Go Home
          </Link>
          <Link
            to="/tools/"
            className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            All Tools
          </Link>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-8 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick Category Links
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-navy-800 dark:text-slate-300">
            {LIVE_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                to={`/categories/${cat.slug}/`}
                className="hover:text-accent-blue hover:underline underline-offset-4 dark:hover:text-blue-400"
              >
                {cat.shortName}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
