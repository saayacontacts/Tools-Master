import { BLOG_CATEGORIES, BLOG_CATEGORY_MAP, getBlogCategoryBySlug } from './categories.ts';
import { howToCompressImages } from './posts/how-to-compress-images.ts';
import { howToMergePdfOnline } from './posts/how-to-merge-pdf-online.ts';
import { howToUploadFilesFromMobileToPcUsingQrCode } from './posts/how-to-upload-files-from-mobile-to-pc-using-qr-code.ts';
import { jpgToPdfConverterGuide } from './posts/jpg-to-pdf-converter-guide.ts';
import type { BlogBlock, BlogCategory, BlogCategorySlug, BlogPost } from './types.ts';

/**
 * Central file-based blog registry.
 * To add a new article: create a file in src/blog/posts/, import it below,
 * and append it to ALL_POSTS. Only posts with status: 'published' appear publicly
 * or in sitemap.xml / prerendered routes.
 */
export const ALL_POSTS: BlogPost[] = [
  howToUploadFilesFromMobileToPcUsingQrCode,
  howToMergePdfOnline,
  howToCompressImages,
  jpgToPdfConverterGuide,
];

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function estimateReadingTime(post: BlogPost): number {
  if (post.readingMinutes && post.readingMinutes > 0) return post.readingMinutes;

  let words = countWords(post.title) + countWords(post.excerpt);
  for (const p of post.introduction) words += countWords(p);
  for (const section of post.sections) {
    words += countWords(section.heading);
    for (const block of section.blocks) {
      if (block.type === 'paragraph' || block.type === 'subheading') {
        words += countWords(block.text);
      } else if (block.type === 'callout') {
        words += countWords(block.title) + countWords(block.text);
      } else if (block.type === 'list') {
        for (const item of block.items) words += countWords(item);
      } else if (block.type === 'steps') {
        for (const step of block.items) words += countWords(step.title) + countWords(step.detail);
      } else if (block.type === 'table') {
        for (const h of block.headers) words += countWords(h);
        for (const row of block.rows) for (const cell of row) words += countWords(cell);
      }
    }
  }
  for (const faq of post.faqs) {
    words += countWords(faq.question) + countWords(faq.answer);
  }
  return Math.max(2, Math.round(words / 210));
}

export const PUBLISHED_POSTS: BlogPost[] = ALL_POSTS.filter((p) => p.status === 'published').sort(
  (a, b) => b.publishedAt.localeCompare(a.publishedAt) || a.title.localeCompare(b.title)
);

export function getPublishedPosts(): BlogPost[] {
  return PUBLISHED_POSTS;
}

export function getFeaturedPost(): BlogPost | undefined {
  return PUBLISHED_POSTS.find((p) => p.featured) ?? PUBLISHED_POSTS[0];
}

export function getPopularPosts(limit = 4): BlogPost[] {
  const popular = PUBLISHED_POSTS.filter((p) => p.popular);
  return (popular.length > 0 ? popular : PUBLISHED_POSTS).slice(0, limit);
}

export function getPostBySlug(slug: string): BlogPost | undefined {
  return PUBLISHED_POSTS.find((p) => p.slug === slug);
}

export function getPostsByCategory(categorySlug: BlogCategorySlug): BlogPost[] {
  return PUBLISHED_POSTS.filter((p) => p.category === categorySlug);
}

export function getCategoriesWithPosts(): BlogCategory[] {
  const active = new Set(PUBLISHED_POSTS.map((p) => p.category));
  return BLOG_CATEGORIES.filter((c) => active.has(c.slug));
}

export function getRelatedPosts(post: BlogPost, limit = 3): BlogPost[] {
  const picked: BlogPost[] = [];
  const used = new Set<string>([post.slug]);

  if (post.relatedPostSlugs) {
    for (const slug of post.relatedPostSlugs) {
      if (picked.length >= limit) break;
      const found = PUBLISHED_POSTS.find((p) => p.slug === slug && !used.has(p.slug));
      if (found) {
        picked.push(found);
        used.add(found.slug);
      }
    }
  }

  for (const candidate of PUBLISHED_POSTS) {
    if (picked.length >= limit) break;
    if (!used.has(candidate.slug) && candidate.category === post.category) {
      picked.push(candidate);
      used.add(candidate.slug);
    }
  }

  for (const candidate of PUBLISHED_POSTS) {
    if (picked.length >= limit) break;
    if (!used.has(candidate.slug)) {
      picked.push(candidate);
      used.add(candidate.slug);
    }
  }

  return picked;
}

export function searchBlogPosts(query: string, category?: 'all' | BlogCategorySlug): BlogPost[] {
  const q = query.trim().toLowerCase();
  return PUBLISHED_POSTS.filter((post) => {
    if (category && category !== 'all' && post.category !== category) return false;
    if (!q) return true;
    const catName = BLOG_CATEGORY_MAP[post.category]?.name ?? '';
    const haystack = [
      post.title,
      post.excerpt,
      post.seoDescription,
      catName,
      ...post.tags,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function formatBlogDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderBlockHtml(block: BlogBlock): string {
  switch (block.type) {
    case 'paragraph':
      return `<p>${escapeHtml(block.text)}</p>`;
    case 'subheading':
      return `<h3 id="${escapeHtml(block.id)}">${escapeHtml(block.text)}</h3>`;
    case 'list': {
      const tag = block.ordered ? 'ol' : 'ul';
      return `<${tag}>${block.items.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</${tag}>`;
    }
    case 'steps':
      return `<ol>${block.items
        .map((s) => `<li><strong>${escapeHtml(s.title)}:</strong> ${escapeHtml(s.detail)}</li>`)
        .join('')}</ol>`;
    case 'callout':
      return `<aside><strong>${escapeHtml(block.title)}</strong><p>${escapeHtml(block.text)}</p></aside>`;
    case 'table':
      return `<table><thead><tr>${block.headers
        .map((h) => `<th>${escapeHtml(h)}</th>`)
        .join('')}</tr></thead><tbody>${block.rows
        .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`)
        .join('')}</tbody></table>`;
    case 'image':
      return `<figure><img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.alt)}" loading="lazy" />${
        block.caption ? `<figcaption>${escapeHtml(block.caption)}</figcaption>` : ''
      }</figure>`;
    case 'toolLink':
      return `<p><a href="/tools/${escapeHtml(block.slug)}/">${escapeHtml(block.label)}</a> — ${escapeHtml(
        block.description
      )}</p>`;
    case 'cta':
      return `<aside><strong>${escapeHtml(block.title)}</strong><p>${escapeHtml(
        block.description
      )} <a href="${escapeHtml(block.href)}">${escapeHtml(block.buttonLabel)}</a></p></aside>`;
  }
}

/**
 * Generates complete, crawlable semantic HTML for static prerendering in scripts/prerender.ts
 * so search engines receive the full article text without waiting for JS hydration.
 */
export function renderBlogPostStaticHtml(post: BlogPost): string {
  const category = BLOG_CATEGORY_MAP[post.category];
  const mins = estimateReadingTime(post);
  const related = getRelatedPosts(post, 3);

  const introHtml = post.introduction.map((p) => `<p>${escapeHtml(p)}</p>`).join('');
  const tocHtml = `<nav aria-label="Table of Contents"><h2>Table of Contents</h2><ul>${post.sections
    .map((s) => `<li><a href="#${escapeHtml(s.id)}">${escapeHtml(s.heading)}</a></li>`)
    .join('')}</ul></nav>`;
  const sectionsHtml = post.sections
    .map(
      (s) =>
        `<section id="${escapeHtml(s.id)}"><h2>${escapeHtml(s.heading)}</h2>${s.blocks
          .map(renderBlockHtml)
          .join('')}</section>`
    )
    .join('');
  const faqHtml =
    post.faqs.length > 0
      ? `<section><h2>Frequently Asked Questions</h2>${post.faqs
          .map((f) => `<h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p>`)
          .join('')}</section>`
      : '';
  const relatedToolsHtml =
    post.relatedToolSlugs.length > 0
      ? `<section><h2>Related Tools</h2><ul>${post.relatedToolSlugs
          .map((slug) => `<li><a href="/tools/${escapeHtml(slug)}/">${escapeHtml(slug)}</a></li>`)
          .join('')}</ul></section>`
      : '';
  const relatedPostsHtml =
    related.length > 0
      ? `<section><h2>Related Articles</h2><ul>${related
          .map((r) => `<li><a href="/blog/${escapeHtml(r.slug)}/">${escapeHtml(r.title)}</a></li>`)
          .join('')}</ul></section>`
      : '';

  return `<main><article><nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog/">Blog</a> / <a href="/blog/category/${escapeHtml(
    category.slug
  )}/">${escapeHtml(category.name)}</a> / ${escapeHtml(post.title)}</nav><h1>${escapeHtml(
    post.title
  )}</h1><p>By ${escapeHtml(post.author.name)} · Published ${escapeHtml(
    formatBlogDate(post.publishedAt)
  )} · Updated ${escapeHtml(formatBlogDate(post.updatedAt))} · ${mins} min read</p><figure><img src="${escapeHtml(
    post.featuredImage.src
  )}" alt="${escapeHtml(post.featuredImage.alt)}" width="${post.featuredImage.width}" height="${
    post.featuredImage.height
  }" />${
    post.featuredImage.caption ? `<figcaption>${escapeHtml(post.featuredImage.caption)}</figcaption>` : ''
  }</figure>${introHtml}${tocHtml}${sectionsHtml}${faqHtml}${relatedToolsHtml}${relatedPostsHtml}</article></main>`;
}

export { BLOG_CATEGORIES, BLOG_CATEGORY_MAP, getBlogCategoryBySlug };
