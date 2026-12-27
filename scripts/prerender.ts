import fs from 'node:fs';
import path from 'node:path';
import {
  ALL_POSTS,
  BLOG_CATEGORIES,
  BLOG_CATEGORY_MAP,
  formatBlogDate,
  getPostsByCategory,
  PUBLISHED_POSTS,
  renderBlogPostStaticHtml,
} from '../src/blog/index.ts';
import { CATEGORY_MAP, LIVE_CATEGORIES } from '../src/config/categories.ts';
import { getCanonicalUrl, siteConfig } from '../src/config/site.ts';
import { getLivePopularTools, getLiveToolsByCategory, LIVE_TOOLS, TOOLS } from '../src/config/tools.ts';
import { QR_SUPPORTED_TOOL_SLUGS, QR_UPLOAD_FAQS } from '../src/features/mobileTransfer/supportedTools.ts';
import { QR_PRINT_FAQS } from '../src/features/qrMobilePrint/types.ts';

interface PrerenderRoute {
  route: string;
  title: string;
  description: string;
  noindex?: boolean;
  ogType?: 'website' | 'article';
  ogImage?: string;
  ogImageWidth?: number;
  ogImageHeight?: number;
  ogImageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  author?: string;
  structuredData?: Record<string, unknown>[];
  bodyHtml: string;
  priority: string;
  changefreq: string;
}

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');
const BASE_ORIGIN = siteConfig.url.replace(/\/+$/, '');
const SOCIAL_IMAGE_URL = getCanonicalUrl(siteConfig.ogImagePath);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: string): string {
  return escapeHtml(value);
}

function upsertHeadMeta(
  html: string,
  pattern: RegExp,
  replacement: string,
  fallbackBeforeHeadClose = true
): string {
  if (pattern.test(html)) {
    return html.replace(pattern, replacement);
  }
  return fallbackBeforeHeadClose ? html.replace('</head>', `    ${replacement}\n  </head>`) : html;
}

function buildPageHtml(template: string, page: PrerenderRoute): string {
  const canonicalUrl = getCanonicalUrl(page.route);
  const robots = page.noindex ? 'noindex, follow' : 'index, follow';

  let html = template;

  // Title
  html = upsertHeadMeta(
    html,
    /<title>[\s\S]*?<\/title>/,
    `<title>${escapeHtml(page.title)}</title>`
  );

  // Standard meta
  html = upsertHeadMeta(
    html,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(page.description)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
    `<meta name="robots" content="${robots}" />`
  );

  // Exactly one canonical tag using the permanent production origin
  html = html.replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/>\s*/g, '');
  html = html.replace(
    '</head>',
    `    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />\n  </head>`
  );

  const ogType = page.ogType ?? 'website';
  const socialImageUrl = getCanonicalUrl(page.ogImage ?? siteConfig.ogImagePath);
  const imageWidth = page.ogImage ? (page.ogImageWidth ?? siteConfig.ogImageWidth) : siteConfig.ogImageWidth;
  const imageHeight = page.ogImage ? (page.ogImageHeight ?? siteConfig.ogImageHeight) : siteConfig.ogImageHeight;
  const imageAlt = page.ogImageAlt ?? siteConfig.ogImageAlt;

  const imageMimeType = socialImageUrl.toLowerCase().endsWith('.png')
    ? 'image/png'
    : socialImageUrl.toLowerCase().endsWith('.webp')
      ? 'image/webp'
      : 'image/jpeg';

  // OpenGraph tags
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:type" content="${ogType}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:locale"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:locale" content="${escapeHtml(siteConfig.locale)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:site_name"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:site_name" content="${escapeHtml(siteConfig.ogSiteName)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image" content="${escapeHtml(socialImageUrl)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:image:secure_url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:secure_url" content="${escapeHtml(socialImageUrl)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:image:type"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:type" content="${imageMimeType}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:image:width"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:width" content="${imageWidth}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:image:height"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:height" content="${imageHeight}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />`
  );

  if (ogType === 'article') {
    if (page.publishedTime) {
      html = upsertHeadMeta(
        html,
        /<meta\s+property="article:published_time"\s+content="[^"]*"\s*\/>/,
        `<meta property="article:published_time" content="${escapeHtml(page.publishedTime)}" />`
      );
    }
    if (page.modifiedTime) {
      html = upsertHeadMeta(
        html,
        /<meta\s+property="article:modified_time"\s+content="[^"]*"\s*\/>/,
        `<meta property="article:modified_time" content="${escapeHtml(page.modifiedTime)}" />`
      );
    }
    if (page.author) {
      html = upsertHeadMeta(
        html,
        /<meta\s+property="article:author"\s+content="[^"]*"\s*\/>/,
        `<meta property="article:author" content="${escapeHtml(page.author)}" />`
      );
    }
  }

  // Twitter Card tags
  html = upsertHeadMeta(
    html,
    /<meta\s+name="twitter:card"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:card" content="summary_large_image" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+name="twitter:url"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:image" content="${escapeHtml(socialImageUrl)}" />`
  );
  html = upsertHeadMeta(
    html,
    /<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:image:alt" content="${escapeHtml(imageAlt)}" />`
  );

  // Remove all existing JSON-LD scripts before inserting route-specific structured data
  html = html.replace(/<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/g, '');
  if (page.structuredData && page.structuredData.length > 0) {
    const ldScripts = page.structuredData
      .map(
        (obj) =>
          `    <script type="application/ld+json" data-tools-master-ld="true">${JSON.stringify(obj)}</script>`
      )
      .join('\n');
    html = html.replace('</head>', `${ldScripts}\n  </head>`);
  }

  // Inject crawlable semantic HTML inside #root for bots & instant first paint before hydration
  html = html.replace('<div id="root"></div>', `<div id="root">${page.bodyHtml}</div>`);

  return html;
}

function buildLegalPages(): PrerenderRoute[] {
  const name = escapeHtml(siteConfig.name);
  const email = escapeHtml(siteConfig.contactEmail);

  return [
    {
      route: '/about/',
      title: `About Us – Privacy-First Browser Tools | ${siteConfig.name}`,
      description: `Learn how ${siteConfig.name} builds free, browser-side online tools with zero mandatory accounts, no paid APIs, and no server uploads.`,
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><article><h1>About ${name}</h1><p>${name} is an independent, browser-first online utility platform built around a simple principle: everyday digital tasks should be fast, private, and free without forcing users to register accounts or upload personal documents to unknown servers.</p><section><h2>Available Tool Suites</h2><p>The platform provides live utilities across categories including PDF Tools, Image Tools, Calculator Tools, Text Tools, and Developer Tools. Every tool runs right away with its own dedicated page, concise usage instructions, FAQ guidance, and related links.</p><ul>${LIVE_CATEGORIES.map(
        (c) => `<li><a href="/categories/${c.slug}/">${escapeHtml(c.name)}</a></li>`
      ).join('')}</ul></section><section><h2>Client-Side Privacy Architecture</h2><p>All tools rely on open browser standards and lightweight client-side JavaScript libraries (such as PDF-lib, PDF.js, JSZip, and HTML5 Canvas). User documents, photos, financial numbers, code, and text snippets stay directly inside your browser session rather than traveling through remote processing servers.</p></section><section><h2>Get in Touch</h2><p>Spotted a bug, want to suggest a browser-side utility, or have a partnership inquiry? Visit our <a href="/contact/">Contact page</a> or explore the full <a href="/tools/">live tools directory</a>.</p></section></article></main>`,
    },
    {
      route: '/contact/',
      title: 'Contact Us – Feedback & Support | Tools Master',
      description:
        'Contact Tools Master for bug reports, tool suggestions, privacy questions, or general feedback.',
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><h1>Contact Us</h1><p>Have feedback, found an issue, or want to suggest a new browser-side tool? Because ${name} runs without a backend database, submitting the contact form prepares a ready-to-send email draft for your mail client.</p><section><h2>Topics Covered</h2><ul><li>General Inquiry</li><li>Bug Report</li><li>Tool Suggestion</li><li>Privacy or Legal Question</li><li>Advertising Inquiry</li></ul></section><section><h2>Direct Email</h2><p><a href="mailto:${email}">${email}</a></p><p>Please do not email sensitive personal documents, passwords, or private keys.</p></section></main>`,
    },
    {
      route: '/privacy-policy/',
      title: 'Privacy Policy | Tools Master',
      description:
        'Read how Tools Master handles browser-side file processing, local storage, optional analytics, and future advertising disclosures.',
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><article><h1>Privacy Policy</h1><p>Last updated: December 26, 2026</p><section><h2>1. Local Browser-Side Processing</h2><p>${name} is designed so that document, image, calculation, and text tools execute locally in your web browser. Files you select for client-side tools are not uploaded to ${name} servers or stored in a remote database. Temporary object URLs created during browser processing are cleared on reset or when leaving the page.</p></section><section><h2>2. No Mandatory Accounts</h2><p>We do not require registration, passwords, or personal profiles to browse or use core utilities on ${name}.</p></section><section><h2>3. Browser Local Storage</h2><p>Certain preferences (such as dark/light theme choice and cookie consent selection) are stored locally inside your browser’s localStorage. You can clear this data at any time through your browser settings.</p></section><section><h2>4. Analytics &amp; Advertising Services</h2><p>During development and by default, third-party analytics and advertising scripts are inactive. If enabled by the site operator in the future (for example, Google Analytics 4, Google AdSense, or Adsterra), those providers may use cookies or similar technologies subject to their respective privacy policies and applicable consent rules.</p></section><section><h2>5. External Links</h2><p>Pages may contain links to third-party resources or social profiles. We are not responsible for the privacy practices or content of external websites.</p></section><section><h2>6. Contact</h2><p>For privacy questions regarding ${name}, contact <a href="mailto:${email}">${email}</a>.</p></section></article></main>`,
    },
    {
      route: '/terms-and-conditions/',
      title: 'Terms and Conditions | Tools Master',
      description:
        'Terms governing the use of Tools Master free browser-side online tools, acceptable use, intellectual property, and service availability.',
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><article><h1>Terms and Conditions</h1><p>Last updated: December 26, 2026</p><section><h2>1. Acceptance of Terms</h2><p>By accessing or using ${name}, you agree to be bound by these Terms and Conditions. If you do not agree, please discontinue use of the site.</p></section><section><h2>2. Acceptable Use</h2><p>You may use ${name} utilities for personal, educational, and commercial workflows provided you do not attempt to disrupt site operations, scrape excessively, bypass browser safeguards, or process unlawful material.</p></section><section><h2>3. User Content &amp; Responsibility</h2><p>You retain full ownership of any files, images, text, or data processed locally in your browser. Always maintain backups of critical original files before performing conversions or edits.</p></section><section><h2>4. Availability &amp; Changes</h2><p>Tools are provided “as is” and “as available.” Features and site documentation may be updated or discontinued without prior notice.</p></section><section><h2>5. Limitation of Liability</h2><p>To the maximum extent permitted by applicable law, ${name} and its operators are not liable for indirect, incidental, or consequential damages resulting from the use of calculation estimates, templates, or converted files.</p></section></article></main>`,
    },
    {
      route: '/disclaimer/',
      title: 'Disclaimer | Tools Master',
      description:
        'Important disclaimers regarding financial calculators, health metrics, legal templates, SEO outputs, and browser processing limitations on Tools Master.',
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><article><h1>Disclaimer</h1><p>Last updated: December 26, 2026</p><section><h2>General Information Only</h2><p>All tools, calculators, templates, and reference guides provided on ${name} are intended strictly for general informational and convenience purposes.</p></section><section><h2>Financial, Tax &amp; Business Calculations</h2><p>Outputs from GST, EMI, interest, salary, margin, markup, invoice, or break-even tools represent mathematical estimates based solely on your inputs. They do not constitute financial, accounting, tax, or legal advice. Always verify binding figures with a qualified professional or financial institution.</p></section><section><h2>Health &amp; Wellness Tools</h2><p>BMI and wellness screening indicators are not medical diagnoses. Consult a qualified healthcare professional for medical guidance.</p></section><section><h2>SEO &amp; Marketing Utilities</h2><p>Meta tag, sitemap, schema, and snippet preview tools help format technical markup according to published guidelines. No tool on ${name} guarantees search engine rankings, traffic volume, or advertising approval.</p></section></article></main>`,
    },
    {
      route: '/cookie-policy/',
      title: 'Cookie Policy | Tools Master',
      description:
        'Understand how Tools Master uses essential local storage and optional third-party cookies for future analytics and advertising.',
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><article><h1>Cookie Policy</h1><p>Last updated: December 26, 2026</p><section><h2>1. Essential Browser Storage</h2><p>${name} stores lightweight preferences in your browser’s local storage:</p><ul><li>tools-master-theme — remembers light or dark mode preference.</li><li>tools-master-cookie-consent — remembers your cookie preference banner selection.</li></ul></section><section><h2>2. Optional Analytics &amp; Advertising Cookies</h2><p>Advertising and analytics tracking are disabled by default. When activated by the operator after valid configuration, partners such as Google Analytics 4, Google AdSense, or Adsterra may place cookies to measure aggregate traffic or serve contextual/personalized ads in accordance with user consent and regional laws.</p></section><section><h2>3. Managing Cookies</h2><p>You can block, restrict, or delete cookies and site storage anytime through your browser’s privacy preferences. Disabling essential storage simply resets your theme preference on reload.</p></section></article></main>`,
    },
    {
      route: '/sitemap/',
      title: `HTML Sitemap – All Tools & Pages | ${siteConfig.name}`,
      description: `Complete HTML sitemap linking to every live category, all online tool pages, and legal information pages on ${siteConfig.name}.`,
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><h1>HTML Sitemap</h1><p>Quick index to all categories, live tool routes, blog guides, and informational pages across ${name}. An XML version is available at <a href="/sitemap.xml">/sitemap.xml</a>.</p><section><h2>Core &amp; Legal Pages</h2><ul><li><a href="/">Home</a></li><li><a href="/tools/">All Tools</a></li><li><a href="/categories/">All Categories</a></li><li><a href="/popular/">Popular Tools</a></li><li><a href="/qr-drop/">QR Drop</a></li><li><a href="/blog/">Blog</a></li>${siteConfig.legalLinks
        .map((l) => `<li><a href="${l.to}">${escapeHtml(l.label)}</a></li>`)
        .join('')}</ul></section>${LIVE_CATEGORIES.map((category) => {
        const categoryTools = getLiveToolsByCategory(category.slug);
        return `<section><h2><a href="/categories/${category.slug}/">${escapeHtml(
          category.name
        )}</a></h2><ul>${categoryTools
          .map((t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a></li>`)
          .join('')}</ul></section>`;
      }).join('')}<section><h2><a href="/blog/">Blog Guides</a></h2><ul>${PUBLISHED_POSTS.map(
        (p) => `<li><a href="/blog/${p.slug}/">${escapeHtml(p.title)}</a></li>`
      ).join('')}</ul></section></main>`,
    },
  ];
}

function buildRoutes(): PrerenderRoute[] {
  const routes: PrerenderRoute[] = [];
  const popularTools = getLivePopularTools(24);

  // 1. Homepage
  routes.push({
    route: '/',
    title: `${siteConfig.name} – Free Online Tools & QR Drop`,
    description:
      'Free browser-side PDF, image, calculator, text, and developer tools—plus QR Drop to upload files from phone to PC in one scan.',
    priority: '1.0',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteConfig.name,
        alternateName: `${siteConfig.name} – ${siteConfig.tagline}`,
        url: getCanonicalUrl('/'),
        description: siteConfig.description,
        potentialAction: {
          '@type': 'SearchAction',
          target: `${getCanonicalUrl('/tools/')}?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
    ],
    bodyHtml: `<main><h1>${escapeHtml(siteConfig.name)} – ${escapeHtml(
      siteConfig.tagline
    )}</h1><p>${escapeHtml(siteConfig.description)}</p><section><h2>QR Drop – Upload Files from Phone to PC</h2><p>Send PDFs and images straight from your mobile camera to 20 live desktop tools with one QR scan. <a href="/qr-drop/">Explore QR Drop</a>.</p></section><section><h2>Tool Categories</h2><ul>${LIVE_CATEGORIES.map(
      (c) => `<li><a href="/categories/${c.slug}/">${escapeHtml(c.name)}</a></li>`
    ).join('')}</ul></section><section><h2>Popular Tools</h2><ul>${popularTools
      .slice(0, 12)
      .map((t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a></li>`)
      .join('')}</ul><p><a href="/tools/">Browse All Tools</a> | <a href="/categories/">Explore Categories</a></p></section></main>`,
  });

  // 1b. Dedicated QR Drop Landing Page
  const qrTools = LIVE_TOOLS.filter((t) => QR_SUPPORTED_TOOL_SLUGS.has(t.slug));
  routes.push({
    route: '/qr-drop/',
    title: 'QR Drop – Upload Files from Phone to PC | Tools Master',
    description:
      'Send PDF, JPG, PNG, and WEBP files from your phone to your desktop tool in one QR scan with QR Drop. No USB cable, no app install, max 20 MB per file.',
    ogImage: '/assets/og/qr-drop-og.jpg',
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: 'QR Drop – Upload files from phone to PC in one QR scan | Tools Master',
    priority: '0.9',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'QR Drop – Upload Files from Phone to PC | Tools Master',
        description:
          'Use Tools Master QR Drop to upload PDFs and images from your phone straight to your desktop browser tool with one QR scan—no cable, app, or email needed.',
        url: getCanonicalUrl('/qr-drop/'),
        isPartOf: {
          '@type': 'WebSite',
          name: siteConfig.name,
          url: getCanonicalUrl('/'),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'QR Drop', item: getCanonicalUrl('/qr-drop/') },
        ],
      },
    ],
    bodyHtml: `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / QR Drop</nav><h1>Your Phone. Your Computer. One QR Scan.</h1><p>Upload files from your mobile directly to the desktop tool you're using. No USB Cable. No Email Attachment. No Complicated Steps.</p><section><h2>How QR Drop Works</h2><ol><li><strong>Step 1 – Open a Tool:</strong> Open any supported PDF or image tool on your computer.</li><li><strong>Step 2 – Scan QR Code:</strong> Scan the active one-time session QR code using your Android or iPhone camera.</li><li><strong>Step 3 – Upload Your File:</strong> Select a supported PDF, JPG, PNG, or WEBP file (max 20 MB) on your mobile and send it straight to the open desktop tool.</li></ol></section><section><h2>20 Supported Tools</h2><ul>${qrTools
      .map((t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a></li>`)
      .join('')}</ul></section><section><h2>Frequently Asked Questions</h2>${QR_UPLOAD_FAQS.map(
      (faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`
    ).join('')}</section></main>`,
  });

  routes.push({
    route: '/qr-mobile-print/',
    title: 'QR Mobile Print – Scan, Upload, Setup & Print from Phone | Tools Master',
    description:
      'Print PDF, DOCX, and images directly from your phone. Scan a one-time QR code, upload documents without any app, configure paper size, layout & color, and print.',
    ogImageAlt: 'QR Mobile Print – Print Documents Directly From Your Phone | Tools Master',
    priority: '0.9',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'QR Mobile Print – Tools Master',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        url: getCanonicalUrl('/qr-mobile-print/'),
        description:
          'Scan a QR code, upload PDF, DOCX, or images from your mobile phone, configure print settings, and print directly from your computer browser with no app install.',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: QR_PRINT_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'QR Mobile Print', item: getCanonicalUrl('/qr-mobile-print/') },
        ],
      },
    ],
    bodyHtml: `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / QR Mobile Print</nav><h1>Print Documents Directly From Your Phone</h1><p>Scan a QR Code, Upload Your Documents, Configure Print Settings and Print Without Installing Any App. Tagline: Scan. Upload. Setup. Print.</p><section><h2>How QR Mobile Print Works</h2><ol><li>Open QR Mobile Print on a computer.</li><li>Generate a unique QR Code.</li><li>Scan it using a mobile phone.</li><li>Upload documents from mobile (PDF, DOCX, JPG, PNG, WEBP).</li><li>Configure printing options (Paper Size, Orientation, Range, Copies, Color, Layout, Margins, Scaling).</li><li>Start printing through your browser’s system print dialog.</li></ol></section><section><h2>Frequently Asked Questions</h2>${QR_PRINT_FAQS.map(
      (faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`
    ).join('')}</section></main>`,
  });

  routes.push({
    route: '/qr-mobile-print/upload/',
    title: 'Upload Documents for Printing | QR Mobile Print',
    description:
      'Send PDF, DOCX, DOC, and image files securely from your mobile phone to your paired desktop QR Mobile Print session.',
    noindex: true,
    priority: '0.1',
    changefreq: 'monthly',
    bodyHtml: `<main><h1>Upload Documents to Print</h1><p>Scan the QR code displayed on your desktop QR Mobile Print dashboard to upload PDF, DOCX, DOC, or image files directly into your active session.</p></main>`,
  });

  // 2. Directory, Categories Index, and Popular
  routes.push({
    route: '/tools/',
    title: `All Free Online Tools Directory | ${siteConfig.name}`,
    description:
      'Browse and filter all free live online tools across PDF, image, calculator, text, and developer categories on Tools Master.',
    priority: '0.9',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'All Free Online Tools – Tools Master',
        description:
          'Complete directory of free browser-side online tools across PDF, image, calculator, text, and developer categories.',
        url: getCanonicalUrl('/tools/'),
      },
    ],
    bodyHtml: `<main><h1>TOOLS MASTER – ${escapeHtml(
      siteConfig.tagline
    )}</h1><p>Search every live tool by name, category, or use case. Every utility runs directly in your browser with zero sign-up or server uploads.</p><ul>${LIVE_TOOLS.map(
      (t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a> – ${escapeHtml(t.description)}</li>`
    ).join('')}</ul></main>`,
  });

  routes.push({
    route: '/categories/',
    title: `Online Tool Categories | ${siteConfig.name}`,
    description:
      'Explore Tools Master’s live tool categories containing free browser-side utilities for PDF documents, images, calculations, text, and developer tasks.',
    priority: '0.8',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Tool Categories – Tools Master',
        description:
          'Browse live tool categories on Tools Master covering PDF, image, calculators, text, and developer utilities.',
        url: getCanonicalUrl('/categories/'),
      },
    ],
    bodyHtml: `<main><h1>Tool Categories</h1><p>Every category groups live browser-side tools tailored to a specific workflow, with zero server uploads or mandatory accounts.</p><ul>${LIVE_CATEGORIES.map(
      (c) => `<li><a href="/categories/${c.slug}/">${escapeHtml(c.name)}</a> – ${escapeHtml(c.description)}</li>`
    ).join('')}</ul></main>`,
  });

  routes.push({
    route: '/popular/',
    title: `Popular Free Online Tools – Most Used Utilities | ${siteConfig.name}`,
    description:
      'Explore the most requested live online tools on Tools Master including PDF editors, image compressors, calculators, text utilities, and developer tools.',
    priority: '0.8',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Popular Online Tools – Tools Master',
        description:
          'Most-used browser-side utilities including PDF editors, image compressors, calculators, text utilities, and developer tools.',
        url: getCanonicalUrl('/popular/'),
      },
    ],
    bodyHtml: `<main><h1>Popular Tools</h1><p>High-utility everyday tools across PDF, image, calculator, text, and developer workflows.</p><ul>${popularTools
      .map((t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a></li>`)
      .join('')}</ul></main>`,
  });

  // 3. Live Category Pages
  for (const cat of LIVE_CATEGORIES) {
    const catTools = getLiveToolsByCategory(cat.slug);
    routes.push({
      route: `/categories/${cat.slug}/`,
      title: cat.seoTitle,
      description: cat.seoDescription,
      ogImageAlt: `${cat.name} – Free Online Tools | Tools Master`,
      priority: '0.8',
      changefreq: 'weekly',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: cat.name,
          description: cat.seoDescription,
          url: getCanonicalUrl(`/categories/${cat.slug}/`),
        },
      ],
      bodyHtml: `<main><h1>${escapeHtml(cat.name)}</h1><p>${escapeHtml(
        cat.description
      )}</p><section><h2>All ${escapeHtml(cat.name)}</h2><ul>${catTools
        .map(
          (t) =>
            `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a> – ${escapeHtml(t.description)}</li>`
        )
        .join('')}</ul></section><section><h2>Frequently Asked Questions about ${escapeHtml(
        cat.name
      )}</h2>${cat.faqs
        .map((faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`)
        .join('')}</section></main>`,
    });
  }

  // 4. Live Individual Tool Pages
  for (const tool of LIVE_TOOLS) {
    const cat = CATEGORY_MAP[tool.category];
    const related = tool.relatedSlugs
      .map((slug) => LIVE_TOOLS.find((t) => t.slug === slug))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));

    routes.push({
      route: `/tools/${tool.slug}/`,
      title: tool.seoTitle,
      description: tool.seoDescription,
      ogImageAlt: `${tool.name} – Free Online Tool | Tools Master`,
      priority: tool.isPopular ? '0.9' : '0.7',
      changefreq: 'monthly',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: tool.name,
          url: getCanonicalUrl(`/tools/${tool.slug}/`),
          description: tool.description,
          applicationCategory: cat.name,
          operatingSystem: 'All',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
      ],
      bodyHtml: `<main><h1>${escapeHtml(tool.name)}</h1><p>${escapeHtml(
        tool.description
      )}</p><section><h2>How to Use ${escapeHtml(tool.name)}</h2><ol>${tool.howTo
        .map((step) => `<li>${escapeHtml(step)}</li>`)
        .join('')}</ol></section><section><h2>Frequently Asked Questions</h2>${tool.faqs
        .map((faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`)
        .join('')}</section><section><h2>Related ${escapeHtml(cat.shortName)} Tools</h2><ul>${related
        .map((r) => `<li><a href="/tools/${r.slug}/">${escapeHtml(r.name)}</a></li>`)
        .join('')}</ul><p><a href="/categories/${cat.slug}/">View all ${escapeHtml(
        cat.name
      )}</a></p></section></main>`,
    });
  }

  // 5. Blog Homepage, Category Pages, and Published Articles (dynamically from registry)
  routes.push({
    route: '/blog/',
    title: 'Blog – Tutorials, PDF Guides & Optimization Tips | Tools Master',
    description:
      'Read step-by-step guides on merging PDFs, compressing images, converting photos to PDF, and getting more from free browser-based online tools.',
    priority: '0.8',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: `${siteConfig.name} Blog`,
        description:
          'Practical tutorials and step-by-step guides on PDF workflows, image optimization, everyday calculators, developer utilities, and browser privacy.',
        url: getCanonicalUrl('/blog/'),
        publisher: {
          '@type': 'Organization',
          name: siteConfig.name,
          url: getCanonicalUrl('/'),
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog/') },
        ],
      },
    ],
    bodyHtml: `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / Blog</nav><h1>Tools Master Blog</h1><p>Clear, practical tutorials covering PDF workflows, image optimization, everyday calculations, developer utilities, and privacy-first browser computing.</p><section><h2>Published Articles</h2><ul>${PUBLISHED_POSTS.map(
      (post) =>
        `<li><a href="/blog/${post.slug}/">${escapeHtml(post.title)}</a> — ${escapeHtml(
          post.excerpt
        )} (Published ${escapeHtml(formatBlogDate(post.publishedAt))})</li>`
    ).join('')}</ul></section><section><h2>Blog Categories</h2><ul>${BLOG_CATEGORIES.map(
      (c) => `<li><a href="/blog/category/${c.slug}/">${escapeHtml(c.name)}</a></li>`
    ).join('')}</ul></section></main>`,
  });

  for (const cat of BLOG_CATEGORIES) {
    const catPosts = getPostsByCategory(cat.slug);
    const hasPosts = catPosts.length > 0;
    const catRoute = `/blog/category/${cat.slug}/`;
    routes.push({
      route: catRoute,
      title: cat.seoTitle,
      description: cat.seoDescription,
      noindex: !hasPosts,
      priority: hasPosts ? '0.7' : '0.3',
      changefreq: 'weekly',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: cat.name,
          description: cat.seoDescription,
          url: getCanonicalUrl(catRoute),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog/') },
            { '@type': 'ListItem', position: 3, name: cat.name, item: getCanonicalUrl(catRoute) },
          ],
        },
      ],
      bodyHtml: `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / ${escapeHtml(
        cat.name
      )}</nav><h1>${escapeHtml(cat.name)}</h1><p>${escapeHtml(cat.description)}</p>${
        hasPosts
          ? `<ul>${catPosts
              .map(
                (p) =>
                  `<li><a href="/blog/${p.slug}/">${escapeHtml(p.title)}</a> — ${escapeHtml(
                    p.excerpt
                  )}</li>`
              )
              .join('')}</ul>`
          : `<p>No articles have been published in this category yet. Browse <a href="/blog/">all published blog guides</a> or explore <a href="/tools/">live online tools</a>.</p>`
      }</main>`,
    });
  }

  for (const post of PUBLISHED_POSTS) {
    const cat = BLOG_CATEGORY_MAP[post.category];
    const postRoute = `/blog/${post.slug}/`;
    const canonicalUrl = getCanonicalUrl(postRoute);
    const imageUrl = getCanonicalUrl(post.featuredImage.src);

    routes.push({
      route: postRoute,
      title: post.seoTitle,
      description: post.seoDescription,
      ogType: 'article',
      ogImage: post.featuredImage.src,
      ogImageWidth: post.featuredImage.width,
      ogImageHeight: post.featuredImage.height,
      ogImageAlt: post.featuredImage.alt,
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt,
      author: post.author.name,
      priority: post.featured ? '0.8' : '0.7',
      changefreq: 'monthly',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.seoDescription,
          image: [imageUrl],
          datePublished: post.publishedAt,
          dateModified: post.updatedAt,
          author: {
            '@type': post.author.type,
            name: post.author.name,
            url: getCanonicalUrl('/about/'),
          },
          publisher: {
            '@type': 'Organization',
            name: siteConfig.name,
            url: getCanonicalUrl('/'),
            logo: {
              '@type': 'ImageObject',
              url: getCanonicalUrl(siteConfig.ogImagePath),
            },
          },
          mainEntityOfPage: {
            '@type': 'WebPage',
            '@id': canonicalUrl,
          },
          articleSection: cat.name,
          keywords: post.tags.join(', '),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: getCanonicalUrl('/') },
            { '@type': 'ListItem', position: 2, name: 'Blog', item: getCanonicalUrl('/blog/') },
            {
              '@type': 'ListItem',
              position: 3,
              name: cat.name,
              item: getCanonicalUrl(`/blog/category/${cat.slug}/`),
            },
            { '@type': 'ListItem', position: 4, name: post.title, item: canonicalUrl },
          ],
        },
      ],
      bodyHtml: renderBlogPostStaticHtml(post),
    });
  }

  // 6. Legal & Info Pages (full content prerendered)
  routes.push(...buildLegalPages());

  return routes;
}

function generateSitemapXml(routes: PrerenderRoute[]): string {
  // Omit <lastmod> intentionally because this repository has no per-URL git modification history;
  // emitting build timestamps as lastmod would be artificial.
  const urls = routes
    .filter((r) => !r.noindex)
    .map(
      (r) =>
        `  <url>\n    <loc>${escapeXml(getCanonicalUrl(r.route))}</loc>\n    <changefreq>${escapeXml(r.changefreq)}</changefreq>\n    <priority>${escapeXml(r.priority)}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

function validateBuildOutput(routes: PrerenderRoute[], sitemapXml: string): void {
  const errors: string[] = [];
  const scheduledSlugs = new Set(TOOLS.filter((t) => t.status !== 'live').map((t) => t.slug));
  const draftPostSlugs = new Set(ALL_POSTS.filter((p) => p.status !== 'published').map((p) => p.slug));
  const seenCanonicals = new Set<string>();

  if (!BASE_ORIGIN.startsWith('https://')) {
    errors.push(`Production origin must use HTTPS: ${BASE_ORIGIN}`);
  }
  if (/toolsmaster\.com|toolsathi\.com/i.test(sitemapXml)) {
    errors.push('Old domain detected in sitemap.xml');
  }

  for (const page of routes) {
    const canonical = getCanonicalUrl(page.route);
    if (!canonical.startsWith(`${BASE_ORIGIN}/`)) {
      errors.push(`Canonical does not match production origin: ${canonical}`);
    }
    if (seenCanonicals.has(canonical)) {
      errors.push(`Duplicate canonical URL detected: ${canonical}`);
    }
    seenCanonicals.add(canonical);

    if (page.route.startsWith('/tools/')) {
      const slug = page.route.replace(/^\/tools\//, '').replace(/\/$/, '');
      if (scheduledSlugs.has(slug)) {
        errors.push(`Scheduled tool leaked into prerendered routes: ${slug}`);
      }
    }
    if (page.route.startsWith('/blog/') && !page.route.startsWith('/blog/category/') && page.route !== '/blog/') {
      const slug = page.route.replace(/^\/blog\//, '').replace(/\/$/, '');
      if (draftPostSlugs.has(slug)) {
        errors.push(`Draft blog post leaked into prerendered routes: ${slug}`);
      }
    }

    const htmlPath =
      page.route === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, page.route.replace(/^\//, ''), 'index.html');

    if (!fs.existsSync(htmlPath)) {
      errors.push(`Missing prerendered HTML file: ${htmlPath}`);
      continue;
    }

    const html = fs.readFileSync(htmlPath, 'utf8');
    const canonicalCount = (html.match(/<link\s+rel="canonical"/g) ?? []).length;
    if (canonicalCount !== 1) {
      errors.push(`Expected exactly 1 canonical tag in ${page.route}, found ${canonicalCount}`);
    }
    if (/(?<!@)(?:https?:\/\/)?(?:www\.)?(?:toolsmaster|toolsathi)\.com/i.test(html)) {
      errors.push(`Old domain reference found in ${page.route}`);
    }
    if (page.noindex && sitemapXml.includes(`<loc>${escapeXml(canonical)}</loc>`)) {
      errors.push(`Noindex route leaked into sitemap.xml: ${canonical}`);
    }
    const ogImgRel = (page.ogImage ?? siteConfig.ogImagePath).replace(/^\/+/, '');
    const ogImgDistPath = path.join(DIST_DIR, ogImgRel);
    if (!fs.existsSync(ogImgDistPath)) {
      errors.push(`Missing og:image asset in dist/ for ${page.route}: ${ogImgDistPath}`);
    }
  }

  const locMatches = sitemapXml.match(/<loc>([^<]+)<\/loc>/g) ?? [];
  const expectedIndexable = routes.filter((r) => !r.noindex).length;
  if (locMatches.length !== expectedIndexable) {
    errors.push(`Sitemap URL count (${locMatches.length}) != indexable routes (${expectedIndexable})`);
  }
  const uniqueLocs = new Set(locMatches);
  if (uniqueLocs.size !== locMatches.length) {
    errors.push('Duplicate <loc> entries found in sitemap.xml');
  }

  if (errors.length > 0) {
    throw new Error(`SEO build validation failed:\n- ${errors.join('\n- ')}`);
  }

  console.log(
    `SEO validation passed: ${routes.length} prerendered routes, ${locMatches.length} sitemap URLs, 0 duplicates, 0 scheduled leaks, origin=${BASE_ORIGIN}`
  );
}

function run() {
  if (!fs.existsSync(TEMPLATE_PATH)) {
    throw new Error(`Missing built template at ${TEMPLATE_PATH}. Run "vite build" first.`);
  }

  const template = fs.readFileSync(TEMPLATE_PATH, 'utf8');
  const routes = buildRoutes();

  for (const page of routes) {
    const html = buildPageHtml(template, page);
    const outPath =
      page.route === '/'
        ? path.join(DIST_DIR, 'index.html')
        : path.join(DIST_DIR, page.route.replace(/^\//, ''), 'index.html');

    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, html, 'utf8');
  }

  // Generate 404.html for static hosting fallback
  const notFoundHtml = buildPageHtml(template, {
    route: '/404/',
    title: 'Page Not Found (404) | Tools Master',
    description: 'The requested page could not be found on Tools Master.',
    noindex: true,
    priority: '0.0',
    changefreq: 'never',
    bodyHtml: `<main><h1>Page Not Found</h1><p>Return to <a href="/">${escapeHtml(
      siteConfig.name
    )} Home</a> or browse <a href="/tools/">all tools</a>.</p></main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  // Generate sitemap.xml in both dist/ and public/
  const sitemapXml = generateSitemapXml(routes);
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  validateBuildOutput(routes, sitemapXml);
  console.log(`Prerendered ${routes.length} static SEO routes + 404.html + sitemap.xml`);
}

run();
