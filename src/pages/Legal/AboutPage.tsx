import { Link } from 'react-router-dom';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { LIVE_CATEGORIES } from '../../config/categories';
import { siteConfig } from '../../config/site';

export function AboutPage() {
  return (
    <>
      <SEOHead
        title={`About Us – Privacy-First Browser Tools | ${siteConfig.name}`}
        description={`Learn how ${siteConfig.name} builds free, browser-side online tools with zero mandatory accounts, no paid APIs, and no server uploads.`}
        path="/about/"
      />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'About Us' }]} />

        <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          About {siteConfig.name}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
          {siteConfig.name} is an independent, browser-first online utility platform built around a
          simple principle: everyday digital tasks should be fast, private, and free without forcing
          users to register accounts or upload personal documents to unknown servers.
        </p>

        <div className="mt-10 space-y-8 border-t border-slate-200 pt-8 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Available Tool Suites
            </h2>
            <p className="mt-3">
              The platform provides live utilities across categories including PDF Tools, Image
              Tools, Calculator Tools, Text Tools, and Developer Tools. Every tool runs right away
              with its own dedicated page, concise usage instructions, FAQ guidance, and related
              links.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {LIVE_CATEGORIES.map((cat) => (
                <Link
                  key={cat.slug}
                  to={`/categories/${cat.slug}/`}
                  className="rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-navy-300 dark:border-slate-800 dark:bg-[#111B2E] dark:hover:border-slate-600"
                >
                  <p className="font-display text-sm font-semibold text-navy-900 dark:text-white">
                    {cat.name}
                  </p>
                  <p className="mt-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    Live suite
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Client-Side Privacy Architecture
            </h2>
            <p className="mt-3">
              All tools rely on open browser standards and lightweight client-side JavaScript
              libraries (such as PDF-lib, PDF.js, JSZip, and HTML5 Canvas). User documents, photos,
              financial numbers, code, and text snippets stay directly inside your browser session
              rather than traveling through remote processing servers.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Get in Touch
            </h2>
            <p className="mt-3">
              Spotted a bug, want to suggest a browser-side utility, or have a partnership inquiry?
              Visit our{' '}
              <Link
                to="/contact/"
                className="font-medium text-accent-blue underline underline-offset-2 dark:text-blue-400"
              >
                Contact page
              </Link>{' '}
              or explore the full{' '}
              <Link
                to="/tools/"
                className="font-medium text-accent-blue underline underline-offset-2 dark:text-blue-400"
              >
                live tools directory
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
