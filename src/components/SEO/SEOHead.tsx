import { useEffect } from 'react';
import { getCanonicalUrl, siteConfig } from '../../config/site';

export interface SEOHeadProps {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let link = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

export function SEOHead({
  title,
  description,
  path,
  type = 'website',
  noindex = false,
  structuredData,
}: SEOHeadProps) {
  useEffect(() => {
    const canonicalUrl = getCanonicalUrl(path);
    document.title = title;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow');

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:site_name', siteConfig.name);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);

    if (siteConfig.analytics.googleSearchConsoleVerification) {
      upsertMeta(
        'name',
        'google-site-verification',
        siteConfig.analytics.googleSearchConsoleVerification
      );
    }

    upsertCanonical(canonicalUrl);

    // Replace route-level structured data cleanly
    const existing = document.head.querySelectorAll('script[data-tools-master-ld="true"]');
    existing.forEach((node) => node.remove());

    if (structuredData) {
      const items = Array.isArray(structuredData) ? structuredData : [structuredData];
      for (const item of items) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-tools-master-ld', 'true');
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
      }
    }
  }, [title, description, path, type, noindex, structuredData]);

  return null;
}
