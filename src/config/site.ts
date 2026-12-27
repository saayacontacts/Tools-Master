export interface SiteConfig {
  name: string;
  ogSiteName: string;
  tagline: string;
  description: string;
  url: string;
  ogImagePath: string;
  ogImageWidth: number;
  ogImageHeight: number;
  ogImageAlt: string;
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
  ogSiteName: 'ToolSathi',
  tagline: 'All Your Tools. One Master Platform.',
  description:
    'Tools Master is a privacy-first collection of free online tools designed to run locally in your browser with no sign-up or server uploads.',
  url: 'https://toolsmaster.ai.studio',
  ogImagePath: '/assets/og/tools-master-og.jpg',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'Tools Master – Free browser-side online tools',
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

function normalizeRoutePath(path: string): string {
  const [pathnameOnly] = path.split(/[?#]/);
  const withLeadingSlash = pathnameOnly.startsWith('/') ? pathnameOnly : `/${pathnameOnly}`;
  if (withLeadingSlash === '/') return '/';
  // Preserve direct file paths (e.g. .jpg, .svg, .xml) without adding a trailing slash.
  if (/\.[a-zA-Z0-9]+$/.test(withLeadingSlash)) return withLeadingSlash;
  return withLeadingSlash.endsWith('/') ? withLeadingSlash : `${withLeadingSlash}/`;
}

export function getCanonicalUrl(path: string): string {
  const base = siteConfig.url.replace(/\/+$/, '');
  const normalizedPath = normalizeRoutePath(path);
  return `${base}${normalizedPath}`;
}
