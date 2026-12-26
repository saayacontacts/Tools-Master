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
      className="group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 transition-colors duration-150 hover:border-navy-300 dark:border-slate-800 dark:bg-[#111B2E] dark:hover:border-slate-600"
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
        >
          <Icon className="h-5 w-5" />
        </span>
        <ArrowUpRight
          aria-hidden="true"
          className="h-4 w-4 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent-blue dark:text-slate-600 dark:group-hover:text-blue-400"
        />
      </div>

      <h3 className="mt-4 font-display text-base font-semibold text-navy-900 group-hover:text-accent-blue dark:text-slate-100 dark:group-hover:text-blue-400">
        {category.name}
      </h3>

      <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {category.description}
      </p>

      <div className="mt-4 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium text-emerald-700 dark:text-emerald-400">Live</span>
      </div>
    </Link>
  );
}
