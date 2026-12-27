import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ToolCategory } from '../../config/categories';
import { getToolIcon } from '../../utils/iconMap';

interface CategoryCardProps {
  category: ToolCategory;
}

export function CategoryCard({ category }: CategoryCardProps) {
  const Icon = getToolIcon(category.icon);

  return (
    <Link
      to={`/categories/${category.slug}/`}
      className={`group flex h-full min-w-0 flex-col rounded-xl border p-3.5 transition-colors duration-150 sm:p-5 ${category.cardSurfaceClass}`}
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-11 sm:w-11 ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
        >
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-blue dark:text-slate-600 dark:group-hover:text-blue-400"
        />
      </div>

      <h3 className="mt-3 font-display text-sm font-semibold leading-snug text-navy-900 group-hover:text-accent-blue sm:mt-4 sm:text-base dark:text-slate-100 dark:group-hover:text-blue-400">
        {category.name}
      </h3>

      <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600 sm:mt-1.5 sm:text-sm dark:text-slate-400">
        {category.description}
      </p>

      <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-500 sm:mt-4 sm:text-xs dark:text-slate-400">
        <span className="font-medium text-emerald-700 dark:text-emerald-400">Live</span>
      </div>
    </Link>
  );
}
