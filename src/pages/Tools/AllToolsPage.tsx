import { LayoutGrid, List } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumb } from '../../components/Breadcrumb/Breadcrumb';
import { ToolSearch } from '../../components/Search/ToolSearch';
import { SEOHead } from '../../components/SEO/SEOHead';
import { ToolCard } from '../../components/ToolCard/ToolCard';
import { CATEGORY_MAP, LIVE_CATEGORIES, type CategorySlug } from '../../config/categories';
import { getCanonicalUrl, siteConfig } from '../../config/site';
import { LIVE_TOOLS } from '../../config/tools';
import { getToolIcon } from '../../utils/iconMap';
import { searchTools } from '../../utils/search';

export function AllToolsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialCategory = (searchParams.get('category') || 'all') as 'all' | CategorySlug;

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategorySlug>(
    initialCategory in CATEGORY_MAP && LIVE_CATEGORIES.some((c) => c.slug === initialCategory)
      ? initialCategory
      : 'all'
  );
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredTools = useMemo(() => {
    const searched = query.trim() ? searchTools(query, LIVE_TOOLS.length) : LIVE_TOOLS;
    if (selectedCategory === 'all') return searched;
    return searched.filter((tool) => tool.category === selectedCategory);
  }, [query, selectedCategory]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    const next = new URLSearchParams(searchParams);
    if (value.trim()) next.set('q', value);
    else next.delete('q');
    setSearchParams(next, { replace: true });
  };

  const handleCategoryChange = (slug: 'all' | CategorySlug) => {
    setSelectedCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug !== 'all') next.set('category', slug);
    else next.delete('category');
    setSearchParams(next, { replace: true });
  };

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'All Free Online Tools – Tools Master',
    description:
      'Complete directory of free browser-side online tools across PDF, image, calculator, text, and developer categories.',
    url: getCanonicalUrl('/tools/'),
  };

  return (
    <>
      <SEOHead
        title="All Free Online Tools Directory | Tools Master"
        description="Browse and filter all free live online tools across PDF, image, calculator, text, and developer categories on Tools Master."
        path="/tools/"
        structuredData={structuredData}
      />

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <Breadcrumb items={[{ label: 'Home', to: '/' }, { label: 'All Tools' }]} />

        <div className="mx-auto max-w-3xl text-center">
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            <span className="block">
              <span className="text-navy-900 dark:text-white">TOOLS</span>{' '}
              <span className="text-accent-blue dark:text-accent-cyan">MASTER</span>
            </span>
            <span className="mt-2 block text-base font-semibold tracking-wide text-navy-700 sm:text-lg dark:text-cyan-300">
              {siteConfig.tagline}
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Search tool by name, category, or use case. Zero sign-up or server uploads.
          </p>
        </div>

        <div className="mx-auto mt-8 max-w-2xl">
          <ToolSearch
            size="lg"
            prominent
            initialQuery={query}
            onQueryChange={handleQueryChange}
            showDropdown={false}
            placeholder="Filter tools by name, category, or keyword…"
          />
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => handleCategoryChange('all')}
            className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
              selectedCategory === 'all'
                ? 'bg-accent-blue text-white shadow-sm dark:bg-accent-blue'
                : 'border border-slate-300 bg-white text-navy-900 shadow-xs hover:border-accent-blue/50 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-accent-cyan/50 dark:hover:bg-slate-800'
            }`}
          >
            All
          </button>
          {LIVE_CATEGORIES.map((category) => (
            <button
              key={category.slug}
              type="button"
              onClick={() => handleCategoryChange(category.slug)}
              className={`min-h-[40px] whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                selectedCategory === category.slug
                  ? 'bg-accent-blue text-white shadow-sm dark:bg-accent-blue'
                  : 'border border-slate-300 bg-white text-navy-900 shadow-xs hover:border-accent-blue/50 hover:bg-blue-50/60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-accent-cyan/50 dark:hover:bg-slate-800'
              }`}
            >
              {category.shortName}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="mt-6 flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {query.trim() ? (
              <>
                Results matching <strong className="font-semibold text-navy-900 dark:text-white">“{query.trim()}”</strong>
              </>
            ) : selectedCategory !== 'all' ? (
              <>
                Showing <strong className="font-semibold text-navy-900 dark:text-white">{CATEGORY_MAP[selectedCategory].name}</strong>
              </>
            ) : (
              'Browse all live tools'
            )}
          </p>
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 p-1 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md p-1.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-navy-900 text-white dark:bg-blue-600'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md p-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-navy-900 text-white dark:bg-blue-600'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        {filteredTools.length === 0 ? (
          <div className="my-12 rounded-xl border border-slate-200 bg-slate-50 px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <h2 className="font-display text-lg font-semibold text-navy-900 dark:text-white">
              No tools match your filters
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Try a broader search term or switch back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSelectedCategory('all');
                setSearchParams({}, { replace: true });
              }}
              className="mt-5 rounded-lg bg-navy-900 px-4 py-2 text-sm font-medium text-white hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Reset Filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.slug} tool={tool} />
            ))}
          </div>
        ) : (
          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#111B2E]">
            {filteredTools.map((tool) => {
              const category = CATEGORY_MAP[tool.category];
              const Icon = getToolIcon(tool.icon);
              return (
                <Link
                  key={tool.slug}
                  to={`/tools/${tool.slug}/`}
                  className="flex items-center gap-3 px-3.5 py-3.5 transition-colors hover:bg-slate-50 sm:gap-4 sm:px-5 sm:py-4 dark:hover:bg-slate-800/60"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-display text-sm font-semibold text-navy-900 dark:text-white">
                      {tool.name}
                    </h2>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {tool.description}
                    </p>
                  </div>
                  <div className="hidden shrink-0 items-center gap-2 text-xs text-slate-500 sm:flex dark:text-slate-400 tabular-nums">
                    <span>{category.shortName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">Live</span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
