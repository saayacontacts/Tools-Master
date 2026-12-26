import fs from 'node:fs';
import path from 'node:path';
import { CATEGORY_MAP, LIVE_CATEGORIES } from '../src/config/categories.ts';
import { siteConfig } from '../src/config/site.ts';
import { LIVE_TOOLS } from '../src/config/tools.ts';

interface PrerenderRoute {
  route: string;
  title: string;
  description: string;
  noindex?: boolean;
  structuredData?: Record<string, unknown>[];
  bodyHtml: string;
  priority: string;
  changefreq: string;
}

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const TEMPLATE_PATH = path.join(DIST_DIR, 'index.html');
const BASE_URL = siteConfig.url.replace(/\/$/, '');
const LASTMOD = new Date().toISOString().split('T')[0];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildPageHtml(template: string, page: PrerenderRoute): string {
  const canonicalUrl = `${BASE_URL}${page.route}`;
  const robots = page.noindex ? 'noindex, follow' : 'index, follow';

  let html = template;

  // Replace title
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(page.title)}</title>`);

  // Replace standard description
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(page.description)}" />`
  );

  // Replace robots
  html = html.replace(
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/>/,
    `<meta name="robots" content="${robots}" />`
  );

  // Replace canonical
  html = html.replace(
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );

  // Replace OpenGraph tags
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:title" content="${escapeHtml(page.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:description" content="${escapeHtml(page.description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );

  // Replace Twitter tags
  html = html.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:title" content="${escapeHtml(page.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
    `<meta name="twitter:description" content="${escapeHtml(page.description)}" />`
  );

  // Replace JSON-LD block cleanly
  if (page.structuredData && page.structuredData.length > 0) {
    const ldScripts = page.structuredData
      .map((obj) => `<script type="application/ld+json">${JSON.stringify(obj)}</script>`)
      .join('\n    ');
    html = html.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
      ldScripts
    );
  }

  // Inject crawlable semantic HTML inside #root for bots & instant first paint before hydration
  html = html.replace('<div id="root"></div>', `<div id="root">${page.bodyHtml}</div>`);

  return html;
}

function buildRoutes(): PrerenderRoute[] {
  const routes: PrerenderRoute[] = [];

  // 1. Homepage
  routes.push({
    route: '/',
    title: `${siteConfig.name} – ${siteConfig.tagline}`,
    description:
      `Explore ${LIVE_TOOLS.length} free browser-side online tools across ${LIVE_CATEGORIES.length} categories: PDF, image, calculator, text, and developer utilities.`,
    priority: '1.0',
    changefreq: 'weekly',
    structuredData: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: siteConfig.name,
        url: `${BASE_URL}/`,
        description: siteConfig.description,
      },
    ],
    bodyHtml: `<main><h1>Free Online Tools for Everyone</h1><p>${escapeHtml(
      siteConfig.description
    )}</p><ul>${LIVE_CATEGORIES.map(
      (c) => `<li><a href="/categories/${c.slug}/">${escapeHtml(c.name)}</a></li>`
    ).join('')}</ul></main>`,
  });

  // 2. Directory & Popular
  routes.push({
    route: '/tools/',
    title: `All ${LIVE_TOOLS.length} Free Online Tools Directory | ${siteConfig.name}`,
    description:
      `Browse and filter all ${LIVE_TOOLS.length} free live online tools across ${LIVE_CATEGORIES.length} categories on ${siteConfig.name}.`,
    priority: '0.9',
    changefreq: 'weekly',
    bodyHtml: `<main><h1>All ${LIVE_TOOLS.length} Free Online Tools</h1><ul>${LIVE_TOOLS.map(
      (t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a></li>`
    ).join('')}</ul></main>`,
  });

  routes.push({
    route: '/categories/',
    title: `All ${LIVE_CATEGORIES.length} Online Tool Categories | ${siteConfig.name}`,
    description:
      `Explore ${siteConfig.name}’s ${LIVE_CATEGORIES.length} live tool categories containing ${LIVE_TOOLS.length} free browser-side utilities.`,
    priority: '0.8',
    changefreq: 'weekly',
    bodyHtml: `<main><h1>${LIVE_CATEGORIES.length} Tool Categories</h1><ul>${LIVE_CATEGORIES.map(
      (c) => `<li><a href="/categories/${c.slug}/">${escapeHtml(c.name)}</a></li>`
    ).join('')}</ul></main>`,
  });

  routes.push({
    route: '/popular/',
    title: `Popular Free Online Tools – Most Used Utilities | ${siteConfig.name}`,
    description:
      `Explore the most requested live online tools on ${siteConfig.name} including PDF editors, image compressors, calculators, text tools, and developer utilities.`,
    priority: '0.8',
    changefreq: 'weekly',
    bodyHtml: `<main><h1>Popular Tools</h1><p>Explore the most requested free browser-side tools on ${siteConfig.name}.</p></main>`,
  });

  // 3. Live Category Pages
  for (const cat of LIVE_CATEGORIES) {
    const catTools = LIVE_TOOLS.filter((t) => t.category === cat.slug);
    routes.push({
      route: `/categories/${cat.slug}/`,
      title: cat.seoTitle,
      description: cat.seoDescription,
      priority: '0.8',
      changefreq: 'weekly',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: cat.name,
          description: cat.seoDescription,
          url: `${BASE_URL}/categories/${cat.slug}/`,
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Categories', item: `${BASE_URL}/categories/` },
            { '@type': 'ListItem', position: 3, name: cat.name, item: `${BASE_URL}/categories/${cat.slug}/` },
          ],
        },
      ],
      bodyHtml: `<main><h1>${escapeHtml(cat.name)}</h1><p>${escapeHtml(
        cat.description
      )}</p><ul>${catTools
        .map((t) => `<li><a href="/tools/${t.slug}/">${escapeHtml(t.name)}</a></li>`)
        .join('')}</ul></main>`,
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
      priority: tool.isPopular ? '0.9' : '0.7',
      changefreq: 'monthly',
      structuredData: [
        {
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: tool.name,
          url: `${BASE_URL}/tools/${tool.slug}/`,
          description: tool.description,
          applicationCategory: cat.name,
          operatingSystem: 'All',
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        },
        {
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
            { '@type': 'ListItem', position: 2, name: cat.name, item: `${BASE_URL}/categories/${cat.slug}/` },
            { '@type': 'ListItem', position: 3, name: tool.name, item: `${BASE_URL}/tools/${tool.slug}/` },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: tool.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: { '@type': 'Answer', text: faq.answer },
          })),
        },
      ],
      bodyHtml: `<main><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/categories/${cat.slug}/">${escapeHtml(
        cat.name
      )}</a> / ${escapeHtml(tool.name)}</nav><h1>${escapeHtml(tool.name)}</h1><p>${escapeHtml(
        tool.description
      )}</p><h2>How to Use ${escapeHtml(tool.name)}</h2><ol>${tool.howTo
        .map((step) => `<li>${escapeHtml(step)}</li>`)
        .join('')}</ol><h2>Frequently Asked Questions</h2>${tool.faqs
        .map((faq) => `<h3>${escapeHtml(faq.question)}</h3><p>${escapeHtml(faq.answer)}</p>`)
        .join('')}<h2>Related Tools</h2><ul>${related
        .map((r) => `<li><a href="/tools/${r.slug}/">${escapeHtml(r.name)}</a></li>`)
        .join('')}</ul></main>`,
    });
  }

  // 5. Legal & Info Pages
  const legalPages: Array<{ route: string; title: string; description: string; h1: string }> = [
    {
      route: '/about/',
      title: `About Us – Privacy-First Browser Tools | ${siteConfig.name}`,
      description:
        `Learn how ${siteConfig.name} builds free, browser-side online tools across ${LIVE_CATEGORIES.length} live categories with zero mandatory accounts, no paid APIs, and no server uploads.`,
      h1: `About ${siteConfig.name}`,
    },
    {
      route: '/contact/',
      title: 'Contact Us – Feedback & Support | Tools Master',
      description:
        'Contact Tools Master for bug reports, tool suggestions, privacy questions, or general feedback.',
      h1: 'Contact Us',
    },
    {
      route: '/privacy-policy/',
      title: 'Privacy Policy | Tools Master',
      description:
        'Read how Tools Master handles browser-side file processing, local storage, optional analytics, and future advertising disclosures.',
      h1: 'Privacy Policy',
    },
    {
      route: '/terms-and-conditions/',
      title: 'Terms and Conditions | Tools Master',
      description:
        'Terms governing the use of Tools Master free browser-side online tools, acceptable use, intellectual property, and service availability.',
      h1: 'Terms and Conditions',
    },
    {
      route: '/disclaimer/',
      title: 'Disclaimer | Tools Master',
      description:
        'Important disclaimers regarding financial calculators, health metrics, legal templates, SEO outputs, and browser processing limitations on Tools Master.',
      h1: 'Disclaimer',
    },
    {
      route: '/cookie-policy/',
      title: 'Cookie Policy | Tools Master',
      description:
        'Understand how Tools Master uses essential local storage and optional third-party cookies for future analytics and advertising.',
      h1: 'Cookie Policy',
    },
    {
      route: '/sitemap/',
      title: `HTML Sitemap – All ${LIVE_TOOLS.length} Tools & Pages | ${siteConfig.name}`,
      description:
        `Complete HTML sitemap linking to every live category, all ${LIVE_TOOLS.length} online tool pages, and legal information pages on ${siteConfig.name}.`,
      h1: 'HTML Sitemap',
    },
  ];

  for (const page of legalPages) {
    routes.push({
      ...page,
      priority: '0.4',
      changefreq: 'monthly',
      bodyHtml: `<main><h1>${escapeHtml(page.h1)}</h1><p>${escapeHtml(page.description)}</p></main>`,
    });
  }

  return routes;
}

function generateSitemapXml(routes: PrerenderRoute[]): string {
  const urls = routes
    .filter((r) => !r.noindex)
    .map(
      (r) =>
        `  <url>\n    <loc>${escapeHtml(`${BASE_URL}${r.route}`)}</loc>\n    <lastmod>${LASTMOD}</lastmod>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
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
    bodyHtml:
      `<main><h1>Page Not Found</h1><p>Return to <a href="/">${escapeHtml(siteConfig.name)} Home</a> or browse <a href="/tools/">all ${LIVE_TOOLS.length} tools</a>.</p></main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), notFoundHtml, 'utf8');

  // Generate sitemap.xml in both dist/ and public/
  const sitemapXml = generateSitemapXml(routes);
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');
  fs.mkdirSync(PUBLIC_DIR, { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  console.log(`Prerendered ${routes.length} static SEO routes + 404.html + sitemap.xml`);
}

run();
