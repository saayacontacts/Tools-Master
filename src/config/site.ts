export interface SiteConfig {
  name: string;
  tagline: string;
  description: string;
  url: string;
  contactEmail: string;
  locale: string;
  copyrightYear: number;
  analytics: {
    ga4MeasurementId: string;
    googleSearchConsoleVerification: string;
    enableAnalytics: boolean;
    enableCookieConsentBanner: boolean;
  };
  social: {
    label: string;
    href: string;
    handle: string;
  }[];
  legalLinks: {
    label: string;
    to: string;
  }[];
}

export const siteConfig: SiteConfig = {
  name: 'Tools Master',
  tagline: 'All Your Tools. One Master Platform.',
  description:
    'Tools Master is a privacy-first collection of free online tools designed to run locally in your browser with no sign-up or server uploads.',
  url: 'https://toolsmaster.com',
  contactEmail: 'contact@toolsmaster.com',
  locale: 'en_US',
  copyrightYear: 2026,
  analytics: {
    // Supply your real IDs when deploying to production. Empty strings keep analytics inactive.
    ga4MeasurementId: '',
    googleSearchConsoleVerification: '',
    enableAnalytics: false,
    enableCookieConsentBanner: true,
  },
  social: [
    { label: 'GitHub', href: 'https://github.com/toolsmaster', handle: '@toolsmaster' },
    { label: 'X (Twitter)', href: 'https://x.com/toolsmaster', handle: '@toolsmaster' },
    { label: 'LinkedIn', href: 'https://linkedin.com/company/toolsmaster', handle: 'Tools Master' },
  ],
  legalLinks: [
    { label: 'About Us', to: '/about/' },
    { label: 'Contact Us', to: '/contact/' },
    { label: 'Privacy Policy', to: '/privacy-policy/' },
    { label: 'Terms & Conditions', to: '/terms-and-conditions/' },
    { label: 'Disclaimer', to: '/disclaimer/' },
    { label: 'Cookie Policy', to: '/cookie-policy/' },
    { label: 'HTML Sitemap', to: '/sitemap/' },
  ],
};

export function getCanonicalUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  if (typeof window !== 'undefined' && window.location.origin) {
    const isLocalhost =
      window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const base = isLocalhost ? siteConfig.url : window.location.origin;
    return `${base.replace(/\/$/, '')}${cleanPath}`;
  }
  return `${siteConfig.url.replace(/\/$/, '')}${cleanPath}`;
}
