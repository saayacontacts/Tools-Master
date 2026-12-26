import { Link } from 'react-router-dom';
import { LIVE_CATEGORIES } from '../../config/categories';
import { siteConfig } from '../../config/site';
import { getLivePopularTools } from '../../config/tools';
import { BrandLogo } from '../Header/Header';

export function Footer() {
  const popularLinks = getLivePopularTools(8);

  return (
    <footer className="border-t border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-[#080E21]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center">
              <BrandLogo variant="footer" />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {siteConfig.tagline} Privacy-first browser-side tools for PDFs, images, calculations,
              text, and everyday developer workflows.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 dark:text-white">
              Tool Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {LIVE_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    to={`/categories/${category.slug}/`}
                    className="transition-colors hover:text-accent-blue dark:hover:text-blue-400"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 dark:text-white">
              Popular Tools
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {popularLinks.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    to={`/tools/${tool.slug}/`}
                    className="transition-colors hover:text-accent-blue dark:hover:text-blue-400"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/tools/"
                  className="font-medium text-navy-900 hover:text-accent-blue dark:text-slate-200 dark:hover:text-blue-400"
                >
                  View all tools
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-navy-900 dark:text-white">
              Information &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              {siteConfig.legalLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="transition-colors hover:text-accent-blue dark:hover:text-blue-400"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
          <p>
            © {siteConfig.copyrightYear} {siteConfig.name}. All rights reserved.
          </p>
          <p>
            Browser-first architecture · No mandatory login · Zero external file uploads
          </p>
        </div>
      </div>
    </footer>
  );
}
