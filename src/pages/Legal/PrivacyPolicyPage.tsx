import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { siteConfig } from '../../config/site';

export function PrivacyPolicyPage() {
  return (
    <>
      <SEOHead
        title="Privacy Policy | Tools Master"
        description="Read how Tools Master handles browser-side file processing, local storage, optional analytics, and future advertising disclosures."
        path="/privacy-policy/"
      />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]} />

        <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 26, 2026
        </p>

        <div className="mt-8 space-y-8 border-t border-slate-200 pt-8 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              1. Local Browser-Side Processing
            </h2>
            <p className="mt-2.5">
              {siteConfig.name} is designed so that document, image, calculation, and text tools
              execute locally in your web browser. Files you select for client-side tools are not
              uploaded to Tools Master servers or stored in a remote database. Temporary object URLs
              created during browser processing are cleared on reset or when leaving the page.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              2. No Mandatory Accounts
            </h2>
            <p className="mt-2.5">
              We do not require registration, passwords, or personal profiles to browse or use core
              utilities on {siteConfig.name}.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              3. Browser Local Storage
            </h2>
            <p className="mt-2.5">
              Certain preferences (such as dark/light theme choice and cookie consent selection) are
              stored locally inside your browser’s <span className="font-mono text-xs">localStorage</span>.
              You can clear this data at any time through your browser settings.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              4. Analytics &amp; Advertising Services
            </h2>
            <p className="mt-2.5">
              During development and by default, third-party analytics and advertising scripts are
              inactive. If enabled by the site operator in the future (for example, Google Analytics
              4, Google AdSense, or Adsterra), those providers may use cookies or similar
              technologies subject to their respective privacy policies and applicable consent rules.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              5. External Links
            </h2>
            <p className="mt-2.5">
              Pages may contain links to third-party resources or social profiles. We are not
              responsible for the privacy practices or content of external websites.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              6. Contact
            </h2>
            <p className="mt-2.5">
              For privacy questions regarding {siteConfig.name}, contact{' '}
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="font-medium text-accent-blue underline underline-offset-2 dark:text-blue-400"
              >
                {siteConfig.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
