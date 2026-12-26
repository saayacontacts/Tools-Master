import {
  adsConfig,
  isAdSenseConfigured,
  isAdsterraConfigured,
  type AdPlacementId,
} from '../../config/ads';

interface AdSlotProps {
  placementId: AdPlacementId;
  className?: string;
}

function AdSlotBase({ placementId, className = '' }: AdSlotProps) {
  const placement = adsConfig.placements[placementId];
  if (!adsConfig.enabled || !placement || !placement.enabled) {
    return null;
  }

  const visibilityClass =
    placement.desktopVisible && placement.mobileVisible
      ? 'flex'
      : placement.desktopVisible
      ? 'hidden md:flex'
      : placement.mobileVisible
      ? 'flex md:hidden'
      : 'hidden';

  const adsenseReady = isAdSenseConfigured() && placement.adsenseSlotId.trim().length > 0;
  const adsterraReady = isAdsterraConfigured(placement);

  // Never render live ad scripts until valid publisher codes are explicitly configured.
  if (adsenseReady) {
    return (
      <aside
        aria-label="Advertisement"
        className={`w-full justify-center my-6 ${visibilityClass} ${className}`}
      >
        <div
          className={`w-full ${placement.maxWidthClass} text-center`}
          style={{ minHeight: `${placement.minHeightPx}px` }}
        >
          <span className="block mb-1.5 text-[11px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
            Advertisement
          </span>
          <ins
            className="adsbygoogle block"
            data-ad-client={adsConfig.adsensePublisherId}
            data-ad-slot={placement.adsenseSlotId}
            data-ad-format={placement.adsenseFormat}
            data-full-width-responsive="true"
          />
        </div>
      </aside>
    );
  }

  if (adsterraReady) {
    return (
      <aside
        aria-label="Advertisement"
        className={`w-full justify-center my-6 ${visibilityClass} ${className}`}
      >
        <div
          className={`w-full ${placement.maxWidthClass} text-center`}
          data-ad-network="adsterra"
          data-ad-zone={placement.adsterraZoneKey}
          style={{ minHeight: `${placement.minHeightPx}px` }}
        >
          <span className="block mb-1.5 text-[11px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
            Advertisement
          </span>
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
            Configured Adsterra placement ({placement.adsterraZoneKey}). Add your loader snippet safely in production build.
          </div>
        </div>
      </aside>
    );
  }

  if (!adsConfig.showPlaceholdersInDev) {
    return null;
  }

  return (
    <aside
      aria-label={`Advertisement slot: ${placement.label}`}
      className={`w-full justify-center ${visibilityClass} ${className}`}
    >
      <div
        className={`w-full ${placement.maxWidthClass} flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300/90 bg-slate-50/80 px-5 py-4 text-center dark:border-slate-700/80 dark:bg-slate-900/40`}
        style={{ minHeight: `${placement.minHeightPx}px` }}
      >
        <p className="text-[11px] font-medium tracking-wide text-slate-400 dark:text-slate-500">
          Advertisement Placement · {placement.label}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          AdSense / Adsterra ready — configure publisher IDs in <span className="font-mono text-[11px]">src/config/ads.ts</span> to activate.
        </p>
      </div>
    </aside>
  );
}

export function AdHeader({ className }: { className?: string }) {
  return <AdSlotBase placementId="header" className={className} />;
}

export function AdBanner({ className }: { className?: string }) {
  return <AdSlotBase placementId="banner" className={className} />;
}

export function AdSidebar({ className }: { className?: string }) {
  return <AdSlotBase placementId="sidebar" className={className} />;
}

export function AdInContent({ className }: { className?: string }) {
  return <AdSlotBase placementId="inContent" className={className} />;
}

export function AdFooter({ className }: { className?: string }) {
  return <AdSlotBase placementId="footer" className={className} />;
}

export function AdMobile({ className }: { className?: string }) {
  return <AdSlotBase placementId="mobile" className={className} />;
}
