import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { siteConfig } from '../../config/site';

const CONSENT_KEY = 'tools-master-cookie-consent';

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!siteConfig.analytics.enableCookieConsentBanner) return;
    try {
      const saved = window.localStorage.getItem(CONSENT_KEY);
      if (!saved) {
        // Delay display gently so first-load layout remains uncluttered
        const timer = window.setTimeout(() => setVisible(true), 1200);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  if (!visible) return null;

  const handleChoice = (choice: 'accepted' | 'essential') => {
    try {
      window.localStorage.setItem(CONSENT_KEY, choice);
    } catch {
      // Ignore storage errors
    }
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-3 right-3 sm:left-4 sm:right-4 z-40 mx-auto max-w-2xl rounded-xl border border-slate-200 bg-white p-4 shadow-lg dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Tools Master uses essential local storage for theme preferences and optional cookies only if analytics or ads are enabled.{' '}
          <Link
            to="/cookie-policy/"
            className="font-medium text-navy-700 underline underline-offset-2 hover:text-accent-blue dark:text-blue-300"
          >
            Cookie Policy
          </Link>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleChoice('essential')}
            className="min-h-[40px] flex-1 sm:flex-none whitespace-nowrap rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => handleChoice('accepted')}
            className="min-h-[40px] flex-1 sm:flex-none whitespace-nowrap rounded-lg bg-navy-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
