import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { SEOHead } from '../../components/SEO/SEOHead';
import { siteConfig } from '../../config/site';

export function DisclaimerPage() {
  return (
    <>
      <SEOHead
        title="Disclaimer | Tools Master"
        description="Important disclaimers regarding financial calculators, health metrics, legal templates, SEO outputs, and browser processing limitations on Tools Master."
        path="/disclaimer/"
      />

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'Disclaimer' }]} />

        <h1 className="font-display text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl dark:text-white">
          Disclaimer
        </h1>
        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
          Last updated: December 26, 2026
        </p>

        <div className="mt-8 space-y-8 border-t border-slate-200 pt-8 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:text-slate-300">
          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              General Information Only
            </h2>
            <p className="mt-2.5">
              All tools, calculators, templates, and reference guides provided on {siteConfig.name}{' '}
              are intended strictly for general informational and convenience purposes.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Financial, Tax &amp; Business Calculations
            </h2>
            <p className="mt-2.5">
              Outputs from GST, EMI, interest, salary, margin, markup, invoice, or break-even tools
              represent mathematical estimates based solely on your inputs. They do not constitute
              financial, accounting, tax, or legal advice. Always verify binding figures with a
              qualified professional or financial institution.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              Health &amp; Wellness Tools
            </h2>
            <p className="mt-2.5">
              BMI and wellness screening indicators are not medical diagnoses. Consult a qualified
              healthcare professional for medical guidance.
            </p>
          </section>

          <section>
            <h2 className="font-display text-xl font-bold text-navy-900 dark:text-white">
              SEO &amp; Marketing Utilities
            </h2>
            <p className="mt-2.5">
              Meta tag, sitemap, schema, and snippet preview tools help format technical markup
              according to published guidelines. No tool on {siteConfig.name} guarantees search
              engine rankings, traffic volume, or advertising approval.
            </p>
          </section>
        </div>
      </article>
    </>
  );
}
