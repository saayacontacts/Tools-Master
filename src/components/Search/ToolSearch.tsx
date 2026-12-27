import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATEGORY_MAP } from '../../config/categories';
import { getToolIcon } from '../../utils/iconMap';
import { searchTools } from '../../utils/search';

interface ToolSearchProps {
  placeholder?: string;
  initialQuery?: string;
  size?: 'lg' | 'md';
  autoFocus?: boolean;
  onQueryChange?: (value: string) => void;
  showDropdown?: boolean;
  prominent?: boolean;
}

export function ToolSearch({
  placeholder = 'Search tools (e.g., Merge PDF, Image Compressor, GST Calculator, Word Counter)…',
  initialQuery = '',
  size = 'lg',
  autoFocus = false,
  onQueryChange,
  showDropdown = true,
  prominent = false,
}: ToolSearchProps) {
  const navigate = useNavigate();
  const inputId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    return searchTools(query, 8);
  }, [query]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    setActiveIndex(-1);
    if (showDropdown) setIsOpen(value.trim().length > 0);
    onQueryChange?.(value);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (activeIndex >= 0 && matches[activeIndex]) {
      setIsOpen(false);
      navigate(`/tools/${matches[activeIndex].slug}/`);
      return;
    }
    const trimmed = query.trim();
    setIsOpen(false);
    if (trimmed) {
      navigate(`/tools/?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/tools/');
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showDropdown || !isOpen || matches.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((idx) => (idx + 1) % matches.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((idx) => (idx <= 0 ? matches.length - 1 : idx - 1));
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const heightClass = size === 'lg' ? 'h-14 text-base' : 'h-11 text-sm';

  return (
    <div ref={containerRef} className="relative w-full">
      <form onSubmit={handleSubmit} role="search" aria-label="Search tools">
        <label htmlFor={inputId} className="sr-only">
          Search online tools by name, category, or description
        </label>
        <div className="relative flex items-center">
          <Search
            aria-hidden="true"
            className={`pointer-events-none absolute left-3.5 sm:left-4 ${
              prominent
                ? 'text-accent-blue dark:text-accent-cyan'
                : 'text-slate-400 dark:text-slate-500'
            } ${size === 'lg' ? 'h-4 w-4 sm:h-5 sm:w-5' : 'h-4 w-4'}`}
          />
          <input
            id={inputId}
            type="search"
            value={query}
            autoFocus={autoFocus}
            onChange={(event) => handleChange(event.target.value)}
            onFocus={() => {
              if (showDropdown && query.trim().length > 0) setIsOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            autoComplete="off"
            className={`${heightClass} w-full rounded-xl bg-white pl-10 sm:pl-12 ${
              query ? 'pr-[116px] sm:pr-32' : 'pr-[82px] sm:pr-28'
            } text-slate-900 transition-all focus:outline-none dark:bg-slate-900 dark:text-slate-100 ${
              prominent
                ? 'border-2 border-accent-blue/35 font-medium shadow-md shadow-blue-950/5 ring-4 ring-blue-50 placeholder:text-slate-500 focus:border-accent-blue focus:ring-blue-100 dark:border-blue-500/45 dark:shadow-none dark:ring-blue-950/40 dark:placeholder:text-slate-400 dark:focus:border-accent-cyan'
                : 'border border-slate-300 shadow-sm placeholder:text-slate-400 focus:border-accent-blue dark:border-slate-700 dark:placeholder:text-slate-500 dark:focus:border-blue-500'
            }`}
          />

          <div className="absolute right-1.5 sm:right-2 flex items-center gap-0.5 sm:gap-1">
            {query && (
              <button
                type="button"
                onClick={() => handleChange('')}
                aria-label="Clear search"
                className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            <button
              type="submit"
              className={`min-h-[38px] whitespace-nowrap rounded-lg font-medium text-white transition-colors ${
                prominent
                  ? 'bg-accent-blue hover:bg-navy-600 shadow-sm dark:bg-accent-blue dark:hover:bg-blue-500'
                  : 'bg-navy-900 hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500'
              } ${size === 'lg' ? 'px-3 py-2 text-xs sm:px-4 sm:text-sm' : 'px-3 py-1.5 text-xs'}`}
            >
              Search
            </button>
          </div>
        </div>
      </form>

      {showDropdown && isOpen && query.trim().length > 0 && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
        >
          {matches.length > 0 ? (
            <>
              <ul className="max-h-[55vh] sm:max-h-[380px] divide-y divide-slate-100 overflow-y-auto overscroll-contain dark:divide-slate-800">
                {matches.map((tool, index) => {
                  const category = CATEGORY_MAP[tool.category];
                  const Icon = getToolIcon(tool.icon);
                  const isActive = index === activeIndex;
                  return (
                    <li key={tool.slug} role="option" aria-selected={isActive}>
                      <button
                        type="button"
                        onClick={() => {
                          setIsOpen(false);
                          navigate(`/tools/${tool.slug}/`);
                        }}
                        className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors ${
                          isActive
                            ? 'bg-navy-50 dark:bg-slate-800'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                            {tool.name}
                          </span>
                          <span className="block truncate text-xs text-slate-500 dark:text-slate-400">
                            {category.name} · {tool.description}
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  navigate(`/tools/?q=${encodeURIComponent(query.trim())}`);
                }}
                className="flex w-full items-center justify-center gap-2 border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-xs font-medium text-accent-blue hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-blue-400 dark:hover:bg-slate-800"
              >
                View all results for “{query.trim()}”
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="px-4 py-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                No matching tools found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try keywords like PDF, image, GST, JSON, resume, or QR code.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
