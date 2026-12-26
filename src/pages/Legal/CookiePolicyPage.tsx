import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { siteConfig } from '../../config/site';

export function CookiePolicyPage() {
  return (
    <>
      <SEOHead
        title="Cookie Policy | Tools Master"
        description="Understand how Tools Master uses essential local storage and optional third-party cookies for future analytics and advertising."
        path="/cookie-policy/"
      />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Cookie Policy' }]} />

        <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          Cookie Policy
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 26, 2026
        </p>

        <div className="mt-8 space-y-8 border-t border-slate-200 pt-8 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              1. Essential Browser Storage
            </h2>
            <p className="mt-2.5">
              {siteConfig.name} stores lightweight preferences in your browser’s local storage:
            </p>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>
                <span className="font-mono text-xs">tools-master-theme</span> — remembers light or dark
                mode preference.
              </li>
              <li>
                <span className="font-mono text-xs">tools-master-cookie-consent</span> — remembers your
                cookie preference banner selection.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              2. Optional Analytics &amp; Advertising Cookies
            </h2>
            <p className="mt-2.5">
              Advertising and analytics tracking are disabled by default. When activated by the
              operator after valid configuration, partners such as Google Analytics 4, Google
              AdSense, or Adsterra may place cookies to measure aggregate traffic or serve
              contextual/personalized ads in accordance with user consent and regional laws.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              3. Managing Cookies
            </h2>
            <p className="mt-2.5">
              You can block, restrict, or delete cookies and site storage anytime through your
              browser’s privacy preferences. Disabling essential storage simply resets your theme
              preference on reload.
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
