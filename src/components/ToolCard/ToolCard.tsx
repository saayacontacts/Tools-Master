import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { CATEGORY_MAP } from '../../config/categories';
import type { ToolDefinition } from '../../config/tools';
import { getToolIcon } from '../../utils/iconMap';

interface ToolCardProps {
  tool: ToolDefinition;
  showCategory?: boolean;
}

export function ToolCard({ tool, showCategory = true }: ToolCardProps) {
  const category = CATEGORY_MAP[tool.category];
  const Icon = getToolIcon(tool.icon);

  return (
    <Link
      to={`/tools/${tool.slug}/`}
      className="group flex h-full min-w-0 flex-col rounded-xl border border-slate-200 bg-white p-3.5 transition-colors duration-150 hover:border-navy-300 sm:p-5 dark:border-slate-800 dark:bg-[#111B2E] dark:hover:border-slate-600"
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:h-10 sm:w-10 ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
        >
          <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        </span>
        <ArrowRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-slate-300 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent-blue dark:text-slate-600 dark:group-hover:text-blue-400"
        />
      </div>

      <h3 className="mt-3 font-display text-sm font-semibold leading-snug text-navy-900 group-hover:text-accent-blue sm:mt-4 sm:text-base dark:text-slate-100 dark:group-hover:text-blue-400">
        {tool.name}
      </h3>

      <p className="mt-1 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600 sm:mt-1.5 sm:text-sm dark:text-slate-400">
        {tool.description}
      </p>

      <div className="mt-3 flex min-w-0 items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500 sm:mt-4 sm:gap-2 sm:pt-3 sm:text-xs dark:border-slate-800/80 dark:text-slate-400">
        {showCategory && (
          <>
            <span className="truncate">{category.shortName}</span>
            <span aria-hidden="true">·</span>
          </>
        )}
        <span className="truncate font-medium text-emerald-700 dark:text-emerald-400">
          Available now
        </span>
      </div>
    </Link>
  );
}
