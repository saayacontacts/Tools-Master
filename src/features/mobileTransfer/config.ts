import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const SESSION_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const MAX_TRANSFER_BYTES = 20 * 1024 * 1024; // 20 MB per file
export const MAX_BATCH_FILES = 10;
export const CHUNK_SIZE_BYTES = 16 * 1024; // 16 KB universal safe SCTP chunk size
export const BACKPRESSURE_HIGH_WATER_MARK = 256 * 1024; // Pause sending above 256 KB queued
export const BACKPRESSURE_LOW_WATER_MARK = 64 * 1024; // Resume below 64 KB queued
export const ICE_CONNECT_TIMEOUT_MS = 25 * 1000;

export const FREE_STUN_ICE_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export type TransferFileKind = 'pdf' | 'jpg' | 'png' | 'webp';

export interface AllowedFormatRule {
  kind: TransferFileKind;
  extensions: string[];
  mimeTypes: string[];
  label: string;
}

export const ALLOWED_FORMAT_RULES: Record<TransferFileKind, AllowedFormatRule> = {
  pdf: {
    kind: 'pdf',
    extensions: ['.pdf'],
    mimeTypes: ['application/pdf'],
    label: 'PDF',
  },
  jpg: {
    kind: 'jpg',
    extensions: ['.jpg', '.jpeg'],
    mimeTypes: ['image/jpeg', 'image/jpg'],
    label: 'JPG/JPEG',
  },
  png: {
    kind: 'png',
    extensions: ['.png'],
    mimeTypes: ['image/png'],
    label: 'PNG',
  },
  webp: {
    kind: 'webp',
    extensions: ['.webp'],
    mimeTypes: ['image/webp'],
    label: 'WEBP',
  },
};

export const ALL_TRANSFER_KINDS: TransferFileKind[] = ['pdf', 'jpg', 'png', 'webp'];

export function getSupabaseConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url || !anonKey) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    // Always use the root origin so Realtime WebSockets work even if /rest/v1/ was pasted.
    return { url: parsed.origin, anonKey };
  } catch {
    return null;
  }
}

export function isSignalingConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

let cachedClient: SupabaseClient | null = null;
let cachedClientKey = '';

/**
 * Creates a lightweight Supabase client configured strictly for ephemeral
 * Realtime Broadcast signaling (no auth session persistence, no DB, no Storage).
 */
export function getSupabaseSignalingClient(): SupabaseClient {
  const cfg = getSupabaseConfig();
  if (!cfg) {
    throw new Error(
      'Supabase Realtime signaling is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment.'
    );
  }
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedClientKey === key) {
    return cachedClient;
  }
  cachedClientKey = key;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 40,
      },
    },
  });
  return cachedClient;
}
