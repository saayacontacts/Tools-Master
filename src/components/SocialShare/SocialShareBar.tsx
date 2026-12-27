import { Check, Link2, Share2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

export interface SocialShareBarProps {
  url: string;
  title: string;
  description?: string;
  heading?: string;
  variant?: 'bar' | 'compact';
  className?: string;
}

interface SharePlatform {
  id: 'whatsapp' | 'facebook' | 'x' | 'linkedin' | 'telegram';
  label: string;
  href: string;
  hoverClass: string;
  iconPath: string;
}

function copyTextFallback(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function SocialShareBar({
  url,
  title,
  description = '',
  heading = 'Share this tool',
  variant = 'bar',
  className = '',
}: SocialShareBarProps) {
  const [copied, setCopied] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const menuId = useId();
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setCanNativeShare(
      typeof navigator !== 'undefined' && typeof navigator.share === 'function'
    );
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  const shareText = description ? `${title} — ${description}` : title;
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const encodedWhatsapp = encodeURIComponent(`${shareText}\n${url}`);

  const platforms: SharePlatform[] = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedWhatsapp}`,
      hoverClass:
        'hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:border-emerald-600 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300',
      iconPath:
        'M17.5 14.4c-.3-.1-1.8-.9-2-1s-.5-.1-.7.1-.8 1-1 1.2-.4.2-.7.1a8.2 8.2 0 0 1-2.4-1.5 9 9 0 0 1-1.7-2.1c-.2-.3 0-.5.1-.6l.5-.6.3-.5c.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4s-1 1-1 2.4 1 2.8 1.2 3c.1.2 2 3.1 4.9 4.3.7.3 1.2.5 1.6.6.7.2 1.3.2 1.8.1.5-.1 1.8-.7 2-1.4s.3-1.3.2-1.4-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z',
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      hoverClass:
        'hover:border-blue-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:border-blue-600 dark:hover:bg-blue-950/40 dark:hover:text-blue-300',
      iconPath:
        'M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.33-.04-1.56-.14-2.86-.14C11.93 2 10 3.66 10 6.7V9.5H7v4h3V22h4v-8.5z',
    },
    {
      id: 'x',
      label: 'X / Twitter',
      href: `https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`,
      hoverClass:
        'hover:border-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:border-slate-400 dark:hover:bg-slate-800 dark:hover:text-white',
      iconPath:
        'M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z',
    },
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      hoverClass:
        'hover:border-sky-400 hover:bg-sky-50 hover:text-sky-700 dark:hover:border-sky-600 dark:hover:bg-sky-950/40 dark:hover:text-sky-300',
      iconPath:
        'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z',
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      hoverClass:
        'hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-700 dark:hover:border-cyan-600 dark:hover:bg-cyan-950/40 dark:hover:text-cyan-300',
      iconPath:
        'M21.9 4.6c.2-.9-.6-1.6-1.4-1.3L2.8 10.1c-.9.3-.8 1.6.1 1.9l4.5 1.4 1.7 5.5c.3.8 1.3 1 1.9.4l2.5-2.5 4.8 3.5c.7.5 1.7.1 1.9-.7l1.7-15zM8.5 12.8l9.1-5.6c.2-.1.4.2.2.3l-7.5 6.8-.3 3.1-1.5-4.6z',
    },
  ];

  const handleCopyLink = async () => {
    let ok = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        ok = true;
      } else {
        ok = copyTextFallback(url);
      }
    } catch {
      ok = copyTextFallback(url);
    }

    if (ok) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleNativeShare = async () => {
    try {
      await navigator.share({
        title,
        text: description || title,
        url,
      });
      setMenuOpen(false);
    } catch {
      // User dismissed share sheet or share failed silently
    }
  };

  if (variant === 'compact') {
    return (
      <div ref={containerRef} className={`relative shrink-0 ${className}`}>
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-haspopup="menu"
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-navy-900 shadow-xs transition-colors hover:border-accent-blue/60 hover:bg-blue-50/60 hover:text-accent-blue dark:border-slate-700 dark:bg-[#111B2E] dark:text-slate-100 dark:hover:border-accent-cyan/60 dark:hover:bg-slate-800 dark:hover:text-cyan-300"
        >
          <Share2 aria-hidden="true" className="h-4 w-4" />
          <span>Share</span>
        </button>

        {menuOpen && (
          <div
            id={menuId}
            role="menu"
            aria-label={heading}
            className="absolute left-0 z-40 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl sm:left-auto sm:right-0 dark:border-slate-700 dark:bg-[#111B2E]"
          >
            {canNativeShare && (
              <button
                type="button"
                role="menuitem"
                onClick={handleNativeShare}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-accent-blue transition-colors hover:bg-blue-50 dark:text-cyan-300 dark:hover:bg-slate-800"
              >
                <Share2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                <span>Share via device…</span>
              </button>
            )}

            {platforms.map((platform) => (
              <a
                key={platform.id}
                role="menuitem"
                href={platform.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-navy-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="h-4 w-4 shrink-0 fill-current"
                >
                  <path d={platform.iconPath} />
                </svg>
                <span>{platform.label}</span>
              </a>
            ))}

            <div className="my-1 border-t border-slate-200 dark:border-slate-700" />

            <button
              type="button"
              role="menuitem"
              onClick={handleCopyLink}
              className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-navy-900 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              {copied ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-400">Link copied!</span>
                </>
              ) : (
                <>
                  <Link2 aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>Copy link</span>
                </>
              )}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/75 p-4 dark:border-slate-800 dark:bg-slate-900/50 ${className}`}
    >
      <span className="inline-flex items-center gap-2 text-sm font-semibold text-navy-900 dark:text-white">
        <Share2 aria-hidden="true" className="h-4 w-4 text-accent-blue dark:text-accent-cyan" />
        {heading}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-accent-blue/40 bg-blue-50/80 px-3 text-xs font-semibold text-accent-blue transition-colors hover:bg-blue-100 dark:border-cyan-700/60 dark:bg-cyan-950/40 dark:text-cyan-300 dark:hover:bg-cyan-950/70"
          >
            <Share2 aria-hidden="true" className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>
        )}

        {platforms.map((platform) => (
          <a
            key={platform.id}
            href={platform.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Share on ${platform.label}`}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 transition-colors dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 ${platform.hoverClass}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-3.5 w-3.5 shrink-0 fill-current"
            >
              <path d={platform.iconPath} />
            </svg>
            <span>{platform.label}</span>
          </a>
        ))}

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-navy-900 px-3 text-xs font-medium text-white transition-colors hover:bg-navy-800 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          {copied ? (
            <>
              <Check aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Copy Link</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
