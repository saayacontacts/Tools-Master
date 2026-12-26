export type AdPlacementId = 'header' | 'banner' | 'sidebar' | 'inContent' | 'footer' | 'mobile';

export type AdNetwork = 'none' | 'adsense' | 'adsterra';

export interface AdPlacementConfig {
  id: AdPlacementId;
  label: string;
  enabled: boolean;
  desktopVisible: boolean;
  mobileVisible: boolean;
  minHeightPx: number;
  maxWidthClass: string;
  adsenseSlotId: string;
  adsenseFormat: 'auto' | 'horizontal' | 'rectangle' | 'vertical';
  adsterraZoneKey: string;
  adsterraScriptHtml: string;
  description: string;
}

export interface AdsConfig {
  /** Master switch for all advertising slots. */
  enabled: boolean;
  /** Shows clean labeled placeholder boxes when live publisher codes are not configured. */
  showPlaceholdersInDev: boolean;
  /** Active advertising network once valid credentials are provided. */
  activeNetwork: AdNetwork;
  /** Google AdSense publisher ID (format: ca-pub-XXXXXXXXXXXXXXXX). Leave empty until approved. */
  adsensePublisherId: string;
  /** Optional Adsterra global script URL. Leave empty until configured. */
  adsterraGlobalScriptUrl: string;
  placements: Record<AdPlacementId, AdPlacementConfig>;
}

export const adsConfig: AdsConfig = {
  enabled: true,
  showPlaceholdersInDev: true,
  activeNetwork: 'none',
  adsensePublisherId: '',
  adsterraGlobalScriptUrl: '',
  placements: {
    header: {
      id: 'header',
      label: 'Header Leaderboard Slot',
      enabled: true,
      desktopVisible: true,
      mobileVisible: false,
      minHeightPx: 90,
      maxWidthClass: 'max-w-[728px]',
      adsenseSlotId: '',
      adsenseFormat: 'horizontal',
      adsterraZoneKey: '',
      adsterraScriptHtml: '',
      description: 'Top leaderboard banner positioned cleanly below the header, separate from navigation controls.',
    },
    banner: {
      id: 'banner',
      label: 'Responsive Banner Slot',
      enabled: true,
      desktopVisible: true,
      mobileVisible: true,
      minHeightPx: 100,
      maxWidthClass: 'max-w-[970px]',
      adsenseSlotId: '',
      adsenseFormat: 'auto',
      adsterraZoneKey: '',
      adsterraScriptHtml: '',
      description: 'Wide section-break banner placed between editorial blocks.',
    },
    sidebar: {
      id: 'sidebar',
      label: 'Sidebar Display Slot',
      enabled: true,
      desktopVisible: true,
      mobileVisible: false,
      minHeightPx: 250,
      maxWidthClass: 'max-w-[336px]',
      adsenseSlotId: '',
      adsenseFormat: 'rectangle',
      adsterraZoneKey: '',
      adsterraScriptHtml: '',
      description: 'Desktop sidebar rectangle placed alongside tool instructions and related links.',
    },
    inContent: {
      id: 'inContent',
      label: 'In-Content Responsive Slot',
      enabled: true,
      desktopVisible: true,
      mobileVisible: true,
      minHeightPx: 120,
      maxWidthClass: 'max-w-[728px]',
      adsenseSlotId: '',
      adsenseFormat: 'auto',
      adsterraZoneKey: '',
      adsterraScriptHtml: '',
      description: 'Separated content unit positioned between tool documentation and FAQs.',
    },
    footer: {
      id: 'footer',
      label: 'Pre-Footer Banner Slot',
      enabled: true,
      desktopVisible: true,
      mobileVisible: true,
      minHeightPx: 90,
      maxWidthClass: 'max-w-[970px]',
      adsenseSlotId: '',
      adsenseFormat: 'horizontal',
      adsterraZoneKey: '',
      adsterraScriptHtml: '',
      description: 'Clean horizontal placement positioned above the site footer.',
    },
    mobile: {
      id: 'mobile',
      label: 'Mobile Responsive Slot',
      enabled: true,
      desktopVisible: false,
      mobileVisible: true,
      minHeightPx: 100,
      maxWidthClass: 'max-w-[360px]',
      adsenseSlotId: '',
      adsenseFormat: 'auto',
      adsterraZoneKey: '',
      adsterraScriptHtml: '',
      description: 'Mobile-only inline placement well separated from interactive buttons and inputs.',
    },
  },
};

export function isAdSenseConfigured(): boolean {
  return (
    adsConfig.enabled &&
    adsConfig.activeNetwork === 'adsense' &&
    /^ca-pub-\d{10,20}$/.test(adsConfig.adsensePublisherId.trim())
  );
}

export function isAdsterraConfigured(placement: AdPlacementConfig): boolean {
  return (
    adsConfig.enabled &&
    adsConfig.activeNetwork === 'adsterra' &&
    placement.adsterraZoneKey.trim().length > 0 &&
    placement.adsterraScriptHtml.trim().length > 0
  );
}
