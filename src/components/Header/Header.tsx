import { ChevronDown, Menu, Moon, Sun, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LIVE_CATEGORIES } from '../../config/categories';
import { getToolIcon } from '../../utils/iconMap';
import type { Theme } from '../../hooks/useTheme';

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
}

export function BrandLogo({ variant = 'header' }: { variant?: 'header' | 'footer' } = {}) {
  const isFooter = variant === 'footer';

  return (
    <span
      className={`inline-flex shrink-0 ${
        isFooter ? 'flex-col items-start gap-3' : 'items-center gap-3 whitespace-nowrap'
      }`}
    >
      <span
        className={`flex shrink-0 items-center justify-center overflow-hidden bg-transparent dark:rounded-2xl dark:bg-white ${
          isFooter ? 'h-24 w-24' : 'h-14 w-14 sm:h-[72px] sm:w-[72px]'
        }`}
      >
        <img
          src="/src/assets/images/tools_master_emblem_1798292914474.jpg"
          alt="Tools Master logo"
          referrerPolicy="no-referrer"
          className="h-full w-full scale-110 object-contain mix-blend-multiply dark:mix-blend-normal"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight ${
            isFooter ? 'text-2xl' : 'text-xl sm:text-2xl'
          }`}
        >
          <span className="text-navy-900 dark:text-white">TOOLS</span>{' '}
          <span className="text-accent-blue dark:text-accent-cyan">MASTER</span>
        </span>
        <span
          className={`mt-1 font-medium tracking-wide text-slate-500 dark:text-slate-400 ${
            isFooter ? 'block text-xs' : 'hidden text-[11px] sm:block sm:text-xs'
          }`}
        >
          All Your Tools. One Master Platform.
        </span>
      </span>
    </span>
  );
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDropdownOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const navLinkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-[15px] lg:text-base font-semibold transition-colors duration-150 ${
      active
        ? 'text-accent-blue dark:text-blue-400'
        : 'text-slate-700 hover:text-navy-900 dark:text-slate-200 dark:hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-[#0A1128]/95">
      <div className="mx-auto flex h-20 sm:h-24 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="Tools Master Home"
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:rounded-lg"
        >
          <BrandLogo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 xl:gap-7">
          <Link to="/" className={navLinkClass(location.pathname === '/')}>
            Home
          </Link>
          <Link to="/tools/" className={navLinkClass(location.pathname === '/tools/')}>
            All Tools
          </Link>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((open) => !open)}
              aria-expanded={dropdownOpen}
              aria-haspopup="menu"
              className={`${navLinkClass(
                location.pathname.startsWith('/categories/')
              )} inline-flex items-center gap-1`}
            >
              Categories
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-150 ${
                  dropdownOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {dropdownOpen && (
              <div
                role="menu"
                className="absolute left-1/2 top-full z-50 mt-3 w-[560px] -translate-x-1/2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900"
              >
                <div className="grid grid-cols-2 gap-1">
                  {LIVE_CATEGORIES.map((category) => {
                    const Icon = getToolIcon(category.icon);
                    return (
                      <Link
                        key={category.slug}
                        to={`/categories/${category.slug}/`}
                        role="menuitem"
                        className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/80"
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${category.accentBgLight} ${category.accentBgDark} ${category.accentColor}`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                            {category.name}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
                <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800">
                  <Link
                    to="/categories/"
                    className="block rounded-lg px-3 py-2 text-center text-xs font-medium text-accent-blue hover:bg-slate-50 dark:text-blue-400 dark:hover:bg-slate-800/80"
                  >
                    Browse All Categories
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link to="/popular/" className={navLinkClass(location.pathname === '/popular/')}>
            Popular Tools
          </Link>
          <Link to="/about/" className={navLinkClass(location.pathname === '/about/')}>
            About
          </Link>
          <Link to="/contact/" className={navLinkClass(location.pathname === '/contact/')}>
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-navy-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-50 lg:hidden dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white lg:hidden dark:border-slate-800 dark:bg-[#0A1128]">
          <nav
            aria-label="Mobile navigation"
            className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6"
          >
            {[
              { label: 'Home', to: '/' },
              { label: 'All Tools', to: '/tools/' },
              { label: 'Popular Tools', to: '/popular/' },
              { label: 'Categories', to: '/categories/' },
              { label: 'About', to: '/about/' },
              { label: 'Contact', to: '/contact/' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium text-slate-800 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {item.label}
              </Link>
            ))}

            <div className="pt-3 mt-2 border-t border-slate-100 dark:border-slate-800">
              <p className="px-3 pb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Browse Categories
              </p>
              <div className="grid grid-cols-2 gap-1">
                {LIVE_CATEGORIES.map((category) => (
                  <Link
                    key={category.slug}
                    to={`/categories/${category.slug}/`}
                    className="flex min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-navy-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    {category.shortName}
                  </Link>
                ))}
              </div>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
