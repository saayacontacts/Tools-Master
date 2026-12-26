import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { siteConfig } from '../../config/site';

export function TermsPage() {
  return (
    <>
      <SEOHead
        title="Terms and Conditions | Tools Master"
        description="Terms governing the use of Tools Master free browser-side online tools, acceptable use, intellectual property, and service availability."
        path="/terms-and-conditions/"
      />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Terms & Conditions' }]} />

        <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          Terms and Conditions
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 26, 2026
        </p>

        <div className="mt-8 space-y-8 border-t border-slate-200 pt-8 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              1. Acceptance of Terms
            </h2>
            <p className="mt-2.5">
              By accessing or using {siteConfig.name}, you agree to be bound by these Terms and
              Conditions. If you do not agree, please discontinue use of the site.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              2. Acceptable Use
            </h2>
            <p className="mt-2.5">
              You may use {siteConfig.name} utilities for personal, educational, and commercial
              workflows provided you do not attempt to disrupt site operations, scrape excessively,
              bypass browser safeguards, or process unlawful material.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              3. User Content &amp; Responsibility
            </h2>
            <p className="mt-2.5">
              You retain full ownership of any files, images, text, or data processed locally in
              your browser. Always maintain backups of critical original files before performing
              conversions or edits.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              4. Availability &amp; Changes
            </h2>
            <p className="mt-2.5">
              Tools are provided “as is” and “as available.” Features and site documentation may be
              updated or discontinued without prior notice.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              5. Limitation of Liability
            </h2>
            <p className="mt-2.5">
              To the maximum extent permitted by applicable law, {siteConfig.name} and its operators
              are not liable for indirect, incidental, or consequential damages resulting from the
              use of calculation estimates, templates, or converted files.
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
