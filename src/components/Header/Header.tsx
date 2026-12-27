import { ChevronDown, Menu, Moon, Printer, QrCode, Sun, X } from 'lucide-react';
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
        isFooter ? 'flex-col items-start gap-3' : 'items-center gap-2.5 sm:gap-3 whitespace-nowrap'
      }`}
    >
      <span
        className={`flex shrink-0 items-center justify-center bg-transparent ${
          isFooter ? 'h-24 w-24' : 'h-12 w-12 sm:h-[68px] sm:w-[68px]'
        }`}
      >
        <img
          src="/assets/tools-master-emblem.png"
          alt="Tools Master logo"
          className="h-full w-full object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.28)]"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-display font-extrabold tracking-tight ${
            isFooter ? 'text-2xl' : 'text-lg sm:text-2xl'
          }`}
        >
          <span className="text-white">TOOLS</span>{' '}
          <span className="text-cyan-300">MASTER</span>
        </span>
        <span
          className={`mt-1 font-medium tracking-wide text-blue-100/80 ${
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
    `whitespace-nowrap shrink-0 text-[15px] lg:text-base font-semibold transition-colors duration-150 focus-visible:outline-cyan-300 ${
      active
        ? 'text-cyan-300'
        : 'text-blue-100/90 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-blue-400/20 bg-gradient-to-r from-[#0B1C47]/95 via-[#0E265E]/95 to-[#0B1C47]/95 backdrop-blur-md dark:border-slate-800 dark:from-[#070E22]/95 dark:via-[#091430]/95 dark:to-[#070E22]/95">
      <div className="mx-auto flex h-16 sm:h-24 max-w-7xl items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="Tools Master Home"
          className="inline-flex items-center whitespace-nowrap shrink-0 focus-visible:rounded-lg"
        >
          <BrandLogo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-4 xl:gap-6">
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

          <Link
            to="/qr-drop/"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[15px] font-bold transition-all duration-150 focus-visible:outline-cyan-300 ${
              location.pathname.startsWith('/qr-drop')
                ? 'bg-white text-navy-950 shadow-[0_0_18px_rgba(103,232,249,0.45)] ring-2 ring-cyan-300'
                : 'bg-cyan-400 text-navy-950 shadow-[0_0_16px_rgba(34,211,238,0.32)] ring-1 ring-cyan-200/60 hover:bg-cyan-300'
            }`}
          >
            <QrCode aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>QR Drop</span>
          </Link>

          <Link
            to="/qr-mobile-print/"
            title="QR Mobile Print"
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-[15px] font-bold transition-all duration-150 focus-visible:outline-cyan-300 ${
              location.pathname.startsWith('/qr-mobile-print')
                ? 'bg-white text-navy-950 shadow-[0_0_18px_rgba(103,232,249,0.45)] ring-2 ring-cyan-300'
                : 'border border-cyan-300/45 bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Printer aria-hidden="true" className="h-4 w-4 shrink-0 text-cyan-300" />
            <span>QR Print</span>
          </Link>

          <Link to="/blog/" className={navLinkClass(location.pathname.startsWith('/blog'))}>
            Blog
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-cyan-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20 bg-white/5 text-blue-100 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-cyan-300 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/15 bg-[#0E2356] lg:hidden dark:border-slate-800 dark:bg-[#070E22]">
          <nav
            aria-label="Mobile navigation"
            className="mx-auto max-w-7xl space-y-1 px-4 py-4 sm:px-6"
          >
            {[
              { label: 'Home', to: '/' },
              { label: 'All Tools', to: '/tools/' },
              { label: 'Categories', to: '/categories/' },
              { label: 'QR Drop', to: '/qr-drop/' },
              { label: 'QR Mobile Print', to: '/qr-mobile-print/' },
              { label: 'Blog', to: '/blog/' },
            ].map((item) => {
              const active =
                item.to === '/'
                  ? location.pathname === '/'
                  : location.pathname.startsWith(item.to.replace(/\/$/, ''));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex min-h-[44px] items-center rounded-lg px-3 text-base font-medium transition-colors focus-visible:outline-cyan-300 ${
                    active
                      ? 'bg-white/10 text-cyan-300'
                      : 'text-blue-50 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="pt-3 mt-2 border-t border-white/15 dark:border-slate-800">
              <p className="px-3 pb-2 text-xs font-semibold text-cyan-300/90">
                Browse Categories
              </p>
              <div className="grid grid-cols-2 gap-1">
                {LIVE_CATEGORIES.map((category) => (
                  <Link
                    key={category.slug}
                    to={`/categories/${category.slug}/`}
                    className="flex min-h-[40px] items-center rounded-lg px-3 text-sm font-medium text-blue-100/85 hover:bg-white/10 hover:text-white focus-visible:outline-cyan-300"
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
