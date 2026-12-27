import { Link } from 'react-router-dom';
import { BLOG_CATEGORIES } from '../../blog';
import { LIVE_CATEGORIES } from '../../config/categories';
import { siteConfig } from '../../config/site';
import { getLivePopularTools } from '../../config/tools';
import { BrandLogo } from '../Header/Header';

export function Footer() {
  const popularLinks = getLivePopularTools(8);

  return (
    <footer className="border-t border-blue-400/20 bg-gradient-to-b from-[#0E2356] to-[#0A173B] text-blue-100 dark:border-slate-800 dark:from-[#09132B] dark:to-[#060C1D]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center focus-visible:outline-cyan-300">
              <BrandLogo variant="footer" />
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-blue-100/80">
              {siteConfig.tagline} Privacy-first browser-side tools for PDFs, images, calculations,
              text, and everyday developer workflows.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Tool Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-blue-100/85">
              {LIVE_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    to={`/categories/${category.slug}/`}
                    className="transition-colors hover:text-cyan-300 focus-visible:outline-cyan-300"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Popular Tools
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-blue-100/85">
              {popularLinks.map((tool) => (
                <li key={tool.slug}>
                  <Link
                    to={`/tools/${tool.slug}/`}
                    className="transition-colors hover:text-cyan-300 focus-visible:outline-cyan-300"
                  >
                    {tool.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/tools/"
                  className="font-medium text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:outline-cyan-300"
                >
                  View all tools
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">
              Information &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-blue-100/85">
              {siteConfig.legalLinks.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="transition-colors hover:text-cyan-300 focus-visible:outline-cyan-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 dark:border-slate-800">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                to="/qr-drop/"
                className="font-display text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:outline-cyan-300"
              >
                QR Drop
              </Link>
              <Link
                to="/qr-mobile-print/"
                className="font-display text-sm font-semibold text-cyan-300 transition-colors hover:text-cyan-200 focus-visible:outline-cyan-300"
              >
                QR Mobile Print
              </Link>
              <Link
                to="/blog/"
                className="font-display text-sm font-semibold text-white transition-colors hover:text-cyan-300 focus-visible:outline-cyan-300"
              >
                Blog &amp; Guides
              </Link>
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2.5 text-xs text-blue-100/80">
              {BLOG_CATEGORIES.map((category) => (
                <li key={category.slug}>
                  <Link
                    to={`/blog/category/${category.slug}/`}
                    className="inline-block py-0.5 transition-colors hover:text-cyan-300 focus-visible:outline-cyan-300"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/15 pt-6 text-xs text-blue-200/80 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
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
