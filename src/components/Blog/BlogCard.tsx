import { ArrowRight, Calendar, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BLOG_CATEGORY_MAP, estimateReadingTime, formatBlogDate } from '../../blog';
import type { BlogPost } from '../../blog/types';

interface BlogCardProps {
  post: BlogPost;
  featured?: boolean;
}

export function BlogCard({ post, featured = false }: BlogCardProps) {
  const category = BLOG_CATEGORY_MAP[post.category];
  const readingMinutes = estimateReadingTime(post);
  const articleUrl = `/blog/${post.slug}/`;

  if (featured) {
    return (
      <article className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111B2E] dark:hover:border-slate-700">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <Link to={articleUrl} className="block overflow-hidden bg-slate-100 lg:col-span-7 dark:bg-slate-900">
            <img
              src={post.featuredImage.src}
              alt={post.featuredImage.alt}
              width={post.featuredImage.width}
              height={post.featuredImage.height}
              fetchPriority="high"
              className="aspect-[16/9] h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </Link>

          <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="text-accent-blue dark:text-accent-cyan">Featured Guide</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-600">
                ·
              </span>
              <Link
                to={`/blog/category/${category.slug}/`}
                className={`${category.accentColor} hover:underline underline-offset-4`}
              >
                {category.name}
              </Link>
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold leading-snug tracking-tight text-navy-900 sm:text-3xl dark:text-white">
              <Link
                to={articleUrl}
                className="transition-colors hover:text-accent-blue dark:hover:text-blue-400"
              >
                {post.title}
              </Link>
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
              {post.excerpt}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {post.author.name}
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
              </span>
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                {readingMinutes} min read
              </span>
            </div>

            <div className="mt-6">
              <Link
                to={articleUrl}
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
              >
                Read full guide
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#111B2E] dark:hover:border-slate-700">
      <Link to={articleUrl} className="block overflow-hidden bg-slate-100 dark:bg-slate-900">
        <img
          src={post.featuredImage.src}
          alt={post.featuredImage.alt}
          width={post.featuredImage.width}
          height={post.featuredImage.height}
          loading="lazy"
          className="aspect-[16/9] w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <Link
          to={`/blog/category/${category.slug}/`}
          className={`self-start text-xs font-semibold ${category.accentColor} hover:underline underline-offset-4`}
        >
          {category.name}
        </Link>

        <h3 className="mt-2 font-display text-lg font-bold leading-snug text-navy-900 dark:text-white">
          <Link
            to={articleUrl}
            className="transition-colors hover:text-accent-blue dark:hover:text-blue-400"
          >
            {post.title}
          </Link>
        </h3>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600 line-clamp-3 dark:text-slate-400">
          {post.excerpt}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          <span className="truncate font-medium text-slate-700 dark:text-slate-300">
            {post.author.name}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock aria-hidden="true" className="h-3 w-3" />
              {readingMinutes} min
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
