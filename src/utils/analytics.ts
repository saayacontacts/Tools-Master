import { siteConfig } from '../config/site';

export type QrAnalyticsEvent =
  | 'qr_section_view'
  | 'qr_upload_cta_click'
  | 'qr_session_created'
  | 'qr_mobile_scan_connected'
  | 'qr_file_upload_success'
  | 'qr_file_upload_failed';

export interface QrAnalyticsParams {
  source?: string;
  tool_slug?: string;
  file_count?: number;
  reason?:
    | 'expired'
    | 'unconfigured'
    | 'signaling_error'
    | 'webrtc_timeout_or_network'
    | 'validation_or_transfer'
    | 'unknown';
}

declare global {
  interface Window {
    gtag?: (
      command: 'event' | 'config' | 'js',
      target: string | Date,
      params?: Record<string, string | number | boolean>
    ) => void;
  }
}

/**
 * Fires privacy-safe GA4 events ONLY when analytics is explicitly enabled with a real
 * Measurement ID in siteConfig. Never sends filenames, file contents, tokens, or PII.
 */
export function trackQrEvent(eventName: QrAnalyticsEvent, params: QrAnalyticsParams = {}): void {
  if (typeof window === 'undefined') return;
  if (!siteConfig.analytics.enableAnalytics || !siteConfig.analytics.ga4MeasurementId) {
    return;
  }
  if (typeof window.gtag !== 'function') {
    return;
  }

  const safePayload: Record<string, string | number | boolean> = {};
  if (params.source) safePayload.source = params.source;
  if (params.tool_slug) safePayload.tool_slug = params.tool_slug;
  if (typeof params.file_count === 'number' && Number.isFinite(params.file_count)) {
    safePayload.file_count = Math.max(0, Math.floor(params.file_count));
  }
  if (params.reason) safePayload.reason = params.reason;

  window.gtag('event', eventName, safePayload);
}
