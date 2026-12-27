import { useEffect } from 'react';
import { getCanonicalUrl, siteConfig } from '../../config/site';

export interface SEOHeadProps {
  title: string;
  description: string;
  path: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  ogImage?: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  ogImageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  const matches = Array.from(
    document.head.querySelectorAll<HTMLMetaElement>(`meta[${attr}="${key}"]`)
  );
  let element = matches[0] ?? null;
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attr, key);
    document.head.appendChild(element);
  }
  element.setAttribute('content', content);
  for (let i = 1; i < matches.length; i += 1) {
    matches[i].remove();
  }
}

function removeMeta(attr: 'name' | 'property', key: string) {
  document.head.querySelectorAll(`meta[${attr}="${key}"]`).forEach((node) => node.remove());
}

function upsertCanonical(href: string) {
  const matches = Array.from(document.head.querySelectorAll<HTMLLinkElement>('link[rel="canonical"]'));
  let link = matches[0] ?? null;
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
  for (let i = 1; i < matches.length; i += 1) {
    matches[i].remove();
  }
}

function getImageMimeType(url: string): string {
  const lower = url.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export function SEOHead({
  title,
  description,
  path,
  type = 'website',
  noindex = false,
  ogImage,
  ogImageWidth,
  ogImageHeight,
  ogImageAlt,
  publishedTime,
  modifiedTime,
  author,
  structuredData,
}: SEOHeadProps) {
  useEffect(() => {
    const canonicalUrl = getCanonicalUrl(path);
    const socialImageUrl = getCanonicalUrl(ogImage ?? siteConfig.ogImagePath);
    const imageWidth = ogImage ? ogImageWidth : siteConfig.ogImageWidth;
    const imageHeight = ogImage ? ogImageHeight : siteConfig.ogImageHeight;
    const imageAlt = ogImageAlt ?? siteConfig.ogImageAlt;
    document.title = title;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', noindex ? 'noindex, follow' : 'index, follow');

    upsertMeta('property', 'og:type', type);
    upsertMeta('property', 'og:locale', siteConfig.locale);
    upsertMeta('property', 'og:site_name', siteConfig.ogSiteName);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', socialImageUrl);
    upsertMeta('property', 'og:image:secure_url', socialImageUrl);
    upsertMeta('property', 'og:image:type', getImageMimeType(socialImageUrl));
    if (imageWidth) upsertMeta('property', 'og:image:width', String(imageWidth));
    if (imageHeight) upsertMeta('property', 'og:image:height', String(imageHeight));
    if (imageAlt) upsertMeta('property', 'og:image:alt', imageAlt);

    if (type === 'article') {
      if (publishedTime) upsertMeta('property', 'article:published_time', publishedTime);
      else removeMeta('property', 'article:published_time');
      if (modifiedTime) upsertMeta('property', 'article:modified_time', modifiedTime);
      else removeMeta('property', 'article:modified_time');
      if (author) upsertMeta('property', 'article:author', author);
      else removeMeta('property', 'article:author');
    } else {
      removeMeta('property', 'article:published_time');
      removeMeta('property', 'article:modified_time');
      removeMeta('property', 'article:author');
    }

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:url', canonicalUrl);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', socialImageUrl);
    if (imageAlt) upsertMeta('name', 'twitter:image:alt', imageAlt);

    if (siteConfig.analytics.googleSearchConsoleVerification) {
      upsertMeta(
        'name',
        'google-site-verification',
        siteConfig.analytics.googleSearchConsoleVerification
      );
    }

    upsertCanonical(canonicalUrl);

    // Replace all static/previous route-level JSON-LD blocks cleanly to prevent duplicates
    const existing = document.head.querySelectorAll('script[type="application/ld+json"]');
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
  }, [
    title,
    description,
    path,
    type,
    noindex,
    ogImage,
    ogImageWidth,
    ogImageHeight,
    ogImageAlt,
    publishedTime,
    modifiedTime,
    author,
    structuredData,
  ]);

  return null;
}
