import { ArrowRight, Info, Lightbulb } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { BlogBlock, BlogPost } from '../../blog/types';
import { getCanonicalUrl } from '../../config/site';
import { SocialShareBar } from '../SocialShare/SocialShareBar';

interface ArticleRendererProps {
  post: BlogPost;
}

function BlockRenderer({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case 'paragraph':
      return (
        <p className="text-[15px] leading-7 text-slate-700 sm:text-base sm:leading-7 dark:text-slate-300">
          {block.text}
        </p>
      );

    case 'subheading':
      return (
        <h3
          id={block.id}
          className="scroll-mt-28 pt-3 font-display text-lg font-bold text-navy-900 sm:text-xl dark:text-white"
        >
          {block.text}
        </h3>
      );

    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      return (
        <Tag
          className={`space-y-2.5 pl-5 text-[15px] leading-7 text-slate-700 sm:text-base dark:text-slate-300 ${
            block.ordered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {block.items.map((item) => (
            <li key={item} className="pl-1">
              {item}
            </li>
          ))}
        </Tag>
      );
    }

    case 'steps':
      return (
        <ol className="space-y-4">
          {block.items.map((step, index) => (
            <li
              key={step.title}
              className="flex items-start gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-navy-900 font-mono text-xs font-semibold text-white tabular-nums dark:bg-blue-600">
                {index + 1}
              </span>
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold text-navy-900 sm:text-base dark:text-white">
                  {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>
      );

    case 'callout': {
      const isTip = block.tone === 'tip';
      return (
        <aside
          className={`flex items-start gap-3 rounded-xl border p-4 text-sm ${
            isTip
              ? 'border-cyan-200 bg-cyan-50/60 text-slate-800 dark:border-cyan-900/60 dark:bg-cyan-950/30 dark:text-slate-200'
              : 'border-blue-200 bg-blue-50/60 text-slate-800 dark:border-blue-900/60 dark:bg-blue-950/30 dark:text-slate-200'
          }`}
        >
          {isTip ? (
            <Lightbulb
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-cyan-700 dark:text-cyan-400"
            />
          ) : (
            <Info
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-accent-blue dark:text-blue-400"
            />
          )}
          <div>
            <p className="font-display text-sm font-semibold text-navy-900 dark:text-white">
              {block.title}
            </p>
            <p className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">{block.text}</p>
          </div>
        </aside>
      );
    }

    case 'table':
      return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[480px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/70">
                {block.headers.map((header) => (
                  <th
                    key={header}
                    scope="col"
                    className="px-4 py-3 font-display text-xs font-semibold text-navy-900 dark:text-white"
                  >
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white dark:divide-slate-800 dark:bg-[#111B2E]">
              {block.rows.map((row, rowIdx) => (
                <tr key={rowIdx}>
                  {row.map((cell, cellIdx) => (
                    <td
                      key={`${rowIdx}-${cellIdx}`}
                      className={`px-4 py-3 leading-relaxed ${
                        cellIdx === 0
                          ? 'font-medium text-navy-900 dark:text-slate-100'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'image':
      return (
        <figure className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900">
          <img
            src={block.src}
            alt={block.alt}
            width={block.width}
            height={block.height}
            loading="lazy"
            className="w-full object-cover"
          />
          {block.caption && (
            <figcaption className="border-t border-slate-200 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );

    case 'toolLink':
      return (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-gradient-to-r from-blue-50/70 to-cyan-50/40 p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-700 dark:from-navy-900/70 dark:to-slate-900/60">
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-navy-900 sm:text-base dark:text-white">
              Try it free in your browser
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{block.description}</p>
          </div>
          <Link
            to={`/tools/${block.slug}/`}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg bg-accent-blue px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-600 dark:hover:bg-blue-500"
          >
            {block.label}
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      );

    case 'cta': {
      const isExternal = /^https?:\/\//i.test(block.href);
      const buttonClasses =
        'inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-bold text-navy-950 shadow-sm transition-colors hover:bg-cyan-300';
      return (
        <div className="flex flex-col gap-4 rounded-xl border border-blue-900/20 bg-gradient-to-r from-[#0E2356] via-[#102A68] to-[#0B1A42] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6 dark:border-slate-700">
          <div className="min-w-0">
            <p className="font-display text-base font-bold text-white sm:text-lg">
              {block.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-blue-100/85">
              {block.description}
            </p>
          </div>
          {isExternal ? (
            <a href={block.href} className={buttonClasses}>
              {block.buttonLabel}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </a>
          ) : (
            <Link to={block.href} className={buttonClasses}>
              {block.buttonLabel}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          )}
        </div>
      );
    }
  }
}

export function ArticleRenderer({ post }: ArticleRendererProps) {
  const shareUrl = getCanonicalUrl(`/blog/${post.slug}/`);

  return (
    <div className="space-y-9">
      {/* Introduction */}
      <div className="space-y-4">
        {post.introduction.map((paragraph) => (
          <p
            key={paragraph.slice(0, 48)}
            className="text-base leading-8 text-slate-700 sm:text-[17px] dark:text-slate-300"
          >
            {paragraph}
          </p>
        ))}
      </div>

      {/* Table of Contents */}
      {post.sections.length > 0 && (
        <nav
          aria-label="Table of Contents"
          className="rounded-xl border border-slate-200 bg-slate-50/80 p-5 dark:border-slate-800 dark:bg-slate-900/50"
        >
          <p className="font-display text-sm font-bold text-navy-900 dark:text-white">
            Table of Contents
          </p>
          <ol className="mt-3 space-y-2 text-sm">
            {post.sections.map((section, idx) => (
              <li key={section.id} className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-medium text-slate-400 tabular-nums pt-0.5">
                  {idx + 1}.
                </span>
                <a
                  href={`#${section.id}`}
                  className="text-slate-700 transition-colors hover:text-accent-blue hover:underline underline-offset-4 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  {section.heading}
                </a>
              </li>
            ))}
            {post.faqs.length > 0 && (
              <li className="flex items-start gap-2.5">
                <span className="font-mono text-xs font-medium text-slate-400 tabular-nums pt-0.5">
                  {post.sections.length + 1}.
                </span>
                <a
                  href="#article-faqs"
                  className="text-slate-700 transition-colors hover:text-accent-blue hover:underline underline-offset-4 dark:text-slate-300 dark:hover:text-blue-400"
                >
                  Frequently Asked Questions
                </a>
              </li>
            )}
          </ol>
        </nav>
      )}

      {/* Main Content Sections */}
      <div className="space-y-10">
        {post.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-28 space-y-4">
            <h2 className="border-b border-slate-200 pb-2.5 font-display text-xl font-bold tracking-tight text-navy-900 sm:text-2xl dark:border-slate-800 dark:text-white">
              {section.heading}
            </h2>
            <div className="space-y-4">
              {section.blocks.map((block, index) => (
                <BlockRenderer key={`${section.id}-${block.type}-${index}`} block={block} />
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Tags */}
      {post.tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-6 text-xs dark:border-slate-800">
          <span className="font-semibold text-slate-500 dark:text-slate-400">Topics:</span>
          {post.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300"
            >
              #{tag}
            </span>
          ))}
        </div>
      )}

      {/* Social Share Bar */}
      <SocialShareBar
        variant="bar"
        url={shareUrl}
        title={post.title}
        description={post.excerpt}
        heading="Share this guide"
      />
    </div>
  );
}
