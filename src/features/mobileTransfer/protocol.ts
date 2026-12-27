import {
  ALL_TRANSFER_KINDS,
  ALLOWED_FORMAT_RULES,
  CHUNK_SIZE_BYTES,
  MAX_BATCH_FILES,
  MAX_TRANSFER_BYTES,
  SESSION_TTL_MS,
  type TransferFileKind,
} from './config';
import { QR_SESSION_MAX_LINK_TTL_MS } from './inactivity';

// ---------------------------------------------------------------------------
// Cryptographic helpers (Web Crypto API — works in browsers and Node 20+)
// ---------------------------------------------------------------------------

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function generateSessionToken(): string {
  const bytes = new Uint8Array(32); // 256-bit cryptographically secure token
  crypto.getRandomValues(bytes);
  return bytesToBase64Url(bytes);
}

export function generateSessionId(): string {
  return crypto.randomUUID();
}

export async function sha256Hex(input: string | Uint8Array): Promise<string> {
  const data = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  const copy = new Uint8Array(data.byteLength);
  copy.set(data);
  const digest = await crypto.subtle.digest('SHA-256', copy.buffer);
  return bytesToHex(new Uint8Array(digest));
}

export async function computeFileSha256(bytes: Uint8Array): Promise<string> {
  return sha256Hex(bytes);
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function deriveChannelName(token: string): Promise<string> {
  const hash = await sha256Hex(`tm-qr-channel:${token}`);
  // Only expose a truncated hash as the Supabase Broadcast topic, never the raw token.
  return `tm-qr-${hash.slice(0, 24)}`;
}

export async function computePeerProof(
  token: string,
  sessionId: string,
  peerId: string
): Promise<string> {
  return sha256Hex(`tm-peer:${token}:${sessionId}:${peerId}`);
}

export async function computeDesktopProof(
  desktopSecret: string,
  sessionId: string,
  peerId: string
): Promise<string> {
  return sha256Hex(`tm-desktop:${desktopSecret}:${sessionId}:${peerId}`);
}

// ---------------------------------------------------------------------------
// QR URL construction & strict fragment parsing
// ---------------------------------------------------------------------------

export interface MobileUploadParams {
  sessionId: string;
  token: string;
  expiresAt: number;
  acceptedKinds: TransferFileKind[];
  multiple: boolean;
  toolLabel: string;
}

const TOKEN_REGEX = /^[A-Za-z0-9_-]{32,128}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseAcceptedKinds(acceptString?: string): TransferFileKind[] {
  if (!acceptString || !acceptString.trim()) {
    return [...ALL_TRANSFER_KINDS];
  }
  const lower = acceptString.toLowerCase();
  const matched = new Set<TransferFileKind>();

  if (lower.includes('application/pdf') || lower.includes('.pdf')) {
    matched.add('pdf');
  }
  if (lower.includes('image/*')) {
    matched.add('jpg');
    matched.add('png');
    matched.add('webp');
  } else {
    if (
      lower.includes('image/jpeg') ||
      lower.includes('image/jpg') ||
      lower.includes('.jpg') ||
      lower.includes('.jpeg')
    ) {
      matched.add('jpg');
    }
    if (lower.includes('image/png') || lower.includes('.png')) {
      matched.add('png');
    }
    if (lower.includes('image/webp') || lower.includes('.webp')) {
      matched.add('webp');
    }
  }

  return matched.size > 0 ? Array.from(matched) : [...ALL_TRANSFER_KINDS];
}

export function buildAcceptAttribute(kinds: TransferFileKind[]): string {
  const tokens: string[] = [];
  for (const kind of kinds) {
    const rule = ALLOWED_FORMAT_RULES[kind];
    if (rule) {
      tokens.push(...rule.mimeTypes, ...rule.extensions);
    }
  }
  return Array.from(new Set(tokens)).join(',');
}

export function buildFormatsSummary(kinds: TransferFileKind[]): string {
  return kinds.map((k) => ALLOWED_FORMAT_RULES[k].label).join(', ');
}

export function buildMobileUploadUrl(origin: string, params: MobileUploadParams): string {
  const safeBase = origin.replace(/\/$/, '');
  const hash = new URLSearchParams({
    s: params.sessionId,
    t: params.token,
    e: String(params.expiresAt),
    k: params.acceptedKinds.join(','),
    x: params.multiple ? '1' : '0',
    l: params.toolLabel.slice(0, 60),
  });
  // Place session token inside the URL fragment (#) so it is never sent to servers or logs.
  return `${safeBase}/mobile-upload/#${hash.toString()}`;
}

export type ParseHashResult =
  | { ok: true; params: MobileUploadParams }
  | { ok: false; reason: 'missing' | 'invalid' | 'expired'; message: string };

export function parseMobileUploadHash(rawHash: string, now = Date.now()): ParseHashResult {
  const trimmed = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  if (!trimmed) {
    return {
      ok: false,
      reason: 'missing',
      message: 'No transfer session found. Please scan the QR code shown on your computer.',
    };
  }

  const sp = new URLSearchParams(trimmed);
  const sessionId = (sp.get('s') ?? '').trim();
  const token = (sp.get('t') ?? '').trim();
  const expiresAtRaw = sp.get('e') ?? '';
  const kindsRaw = (sp.get('k') ?? '').trim();
  const multipleRaw = sp.get('x') ?? '0';
  const toolLabelRaw = (sp.get('l') ?? '').trim();

  if (!UUID_REGEX.test(sessionId) || !TOKEN_REGEX.test(token)) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Invalid or tampered transfer session token. Please generate a new QR code.',
    };
  }

  const expiresAt = Number(expiresAtRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= 0) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Invalid session expiration metadata. Please generate a new QR code.',
    };
  }

  if (now >= expiresAt) {
    return {
      ok: false,
      reason: 'expired',
      message: 'This QR transfer session has expired. Please generate a new QR code on your computer.',
    };
  }

  const requestedKinds = kindsRaw
    .split(',')
    .map((k) => k.trim().toLowerCase())
    .filter((k): k is TransferFileKind =>
      ALL_TRANSFER_KINDS.includes(k as TransferFileKind)
    );

  const acceptedKinds = requestedKinds.length > 0 ? requestedKinds : [...ALL_TRANSFER_KINDS];
  const toolLabel = toolLabelRaw.replace(/[^\w\s&\-()/]/g, '').trim().slice(0, 60) || 'Tools Master';

  return {
    ok: true,
    params: {
      sessionId,
      token,
      expiresAt,
      acceptedKinds,
      multiple: multipleRaw === '1',
      toolLabel,
    },
  };
}

// ---------------------------------------------------------------------------
// File validation, magic bytes, sanitization, and chunking
// ---------------------------------------------------------------------------

export function sanitizeFilename(rawName: string, fallbackKind: TransferFileKind = 'pdf'): string {
  const withoutPaths = rawName.split(/[\\/]/).pop() ?? '';
  const cleaned = withoutPaths
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/^\.+/, '')
    .trim();

  if (!cleaned) {
    return `document.${fallbackKind}`;
  }
  return cleaned.slice(0, 140);
}

export function detectFileKindByExtAndMime(
  name: string,
  mimeType: string
): TransferFileKind | null {
  const lowerName = name.toLowerCase();
  const lowerMime = mimeType.toLowerCase().trim();

  for (const kind of ALL_TRANSFER_KINDS) {
    const rule = ALLOWED_FORMAT_RULES[kind];
    const extMatch = rule.extensions.some((ext) => lowerName.endsWith(ext));
    const mimeMatch = lowerMime ? rule.mimeTypes.includes(lowerMime) : true;
    if (extMatch && mimeMatch) {
      return kind;
    }
  }
  return null;
}

export function canonicalMimeForKind(kind: TransferFileKind): string {
  switch (kind) {
    case 'pdf':
      return 'application/pdf';
    case 'jpg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
  }
}

export function validateMagicBytes(bytes: Uint8Array, expectedKind: TransferFileKind): boolean {
  if (bytes.byteLength < 12) return false;
  switch (expectedKind) {
    case 'pdf':
      // %PDF-
      return (
        bytes[0] === 0x25 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x44 &&
        bytes[3] === 0x46 &&
        bytes[4] === 0x2d
      );
    case 'jpg':
      // FF D8 FF
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    case 'png':
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    case 'webp':
      // RIFF....WEBP
      return (
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
  }
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  kind?: TransferFileKind;
  safeName?: string;
  canonicalMime?: string;
}

export function validateTransferFileMetadata(
  file: { name: string; size: number; type: string },
  acceptedKinds: TransferFileKind[]
): FileValidationResult {
  if (!file.name || typeof file.size !== 'number') {
    return { valid: false, error: 'Invalid file metadata.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: `${file.name} is empty (0 bytes).` };
  }
  if (file.size > MAX_TRANSFER_BYTES) {
    return {
      valid: false,
      error: `${file.name} exceeds the 20 MB maximum transfer limit.`,
    };
  }

  const detectedKind = detectFileKindByExtAndMime(file.name, file.type);
  if (!detectedKind) {
    return {
      valid: false,
      error: `${file.name} has an unsupported format or mismatched MIME type. Allowed: PDF, JPG, JPEG, PNG, WEBP.`,
    };
  }

  if (!acceptedKinds.includes(detectedKind)) {
    return {
      valid: false,
      error: `${file.name} (${ALLOWED_FORMAT_RULES[detectedKind].label}) is not supported by this tool. Allowed: ${buildFormatsSummary(acceptedKinds)}.`,
    };
  }

  return {
    valid: true,
    kind: detectedKind,
    safeName: sanitizeFilename(file.name, detectedKind),
    canonicalMime: canonicalMimeForKind(detectedKind),
  };
}

export function splitBufferIntoChunks(
  bytes: Uint8Array,
  chunkSize = CHUNK_SIZE_BYTES
): Uint8Array[] {
  const chunks: Uint8Array[] = [];
  for (let offset = 0; offset < bytes.byteLength; offset += chunkSize) {
    const end = Math.min(bytes.byteLength, offset + chunkSize);
    chunks.push(bytes.subarray(offset, end));
  }
  return chunks;
}

// ---------------------------------------------------------------------------
// Desktop-side authoritative session guard (prevents unauthorized pairing,
// replay, multi-device hijacking, and post-expiry messages)
// ---------------------------------------------------------------------------

export type GuardDecision =
  | { allowed: true }
  | { allowed: false; reason: 'expired' | 'used' | 'invalid-token' | 'already-paired' | 'wrong-session' };

export class DesktopSessionGuard {
  readonly sessionId: string;
  readonly token: string;
  readonly desktopSecret: string;
  readonly expiresAt: number;
  readonly idleTimeoutMs: number;
  readonly maxFiles: number;
  readonly acceptedKinds: TransferFileKind[];

  private lastActivityAt: number;
  private pairedPeerId: string | null = null;
  private consumed = false;

  constructor(options: {
    sessionId?: string;
    token?: string;
    desktopSecret?: string;
    ttlMs?: number;
    maxLinkTtlMs?: number;
    maxFiles?: number;
    acceptedKinds?: TransferFileKind[];
    now?: number;
  } = {}) {
    const startNow = options.now ?? Date.now();
    this.sessionId = options.sessionId ?? generateSessionId();
    this.token = options.token ?? generateSessionToken();
    this.desktopSecret = options.desktopSecret ?? generateSessionToken();
    this.idleTimeoutMs = options.ttlMs ?? SESSION_TTL_MS;
    const hardCapMs = Math.max(this.idleTimeoutMs, options.maxLinkTtlMs ?? QR_SESSION_MAX_LINK_TTL_MS);
    this.expiresAt = startNow + hardCapMs;
    this.lastActivityAt = startNow;
    this.maxFiles = options.maxFiles ?? MAX_BATCH_FILES;
    this.acceptedKinds = options.acceptedKinds ?? [...ALL_TRANSFER_KINDS];
  }

  get activePeerId(): string | null {
    return this.pairedPeerId;
  }

  get isConsumed(): boolean {
    return this.consumed;
  }

  recordActivity(now = Date.now()): void {
    if (this.consumed) return;
    if (now > this.lastActivityAt) {
      this.lastActivityAt = now;
    }
  }

  remainingIdleMs(now = Date.now()): number {
    if (this.consumed) return 0;
    const idleLeft = this.lastActivityAt + this.idleTimeoutMs - now;
    const hardLeft = this.expiresAt - now;
    return Math.max(0, Math.min(idleLeft, hardLeft));
  }

  isExpired(now = Date.now()): boolean {
    return now >= this.expiresAt || now >= this.lastActivityAt + this.idleTimeoutMs;
  }

  async authorizeMobileHello(
    payload: { sessionId: string; peerId: string; tokenProof: string },
    now = Date.now()
  ): Promise<GuardDecision> {
    if (this.consumed) return { allowed: false, reason: 'used' };
    if (this.isExpired(now)) return { allowed: false, reason: 'expired' };
    if (payload.sessionId !== this.sessionId) return { allowed: false, reason: 'wrong-session' };
    if (!UUID_REGEX.test(payload.peerId)) return { allowed: false, reason: 'invalid-token' };

    const expectedProof = await computePeerProof(this.token, this.sessionId, payload.peerId);
    if (!timingSafeEqualHex(payload.tokenProof, expectedProof)) {
      return { allowed: false, reason: 'invalid-token' };
    }

    if (this.pairedPeerId && this.pairedPeerId !== payload.peerId) {
      return { allowed: false, reason: 'already-paired' };
    }

    this.pairedPeerId = payload.peerId;
    return { allowed: true };
  }

  async authorizePairedSignal(
    payload: { sessionId: string; peerId: string; tokenProof: string },
    now = Date.now()
  ): Promise<GuardDecision> {
    if (this.consumed) return { allowed: false, reason: 'used' };
    if (this.isExpired(now)) return { allowed: false, reason: 'expired' };
    if (payload.sessionId !== this.sessionId) return { allowed: false, reason: 'wrong-session' };
    if (!this.pairedPeerId || payload.peerId !== this.pairedPeerId) {
      return { allowed: false, reason: 'already-paired' };
    }
    const expectedProof = await computePeerProof(this.token, this.sessionId, payload.peerId);
    if (!timingSafeEqualHex(payload.tokenProof, expectedProof)) {
      return { allowed: false, reason: 'invalid-token' };
    }
    return { allowed: true };
  }

  markConsumed(): void {
    this.consumed = true;
    this.pairedPeerId = null;
  }
}

// ---------------------------------------------------------------------------
// Signaling & WebRTC DataChannel protocol message types
// ---------------------------------------------------------------------------

export interface SignalingEnvelope {
  type:
    | 'mobile-hello'
    | 'desktop-ready'
    | 'session-rejected'
    | 'rtc-offer'
    | 'rtc-answer'
    | 'rtc-ice'
    | 'session-closed';
  sessionId: string;
  peerId: string;
  tokenProof?: string;
  desktopProof?: string;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  reason?: string;
}

export type ControlMessage =
  | { type: 'batch-start'; fileCount: number }
  | {
      type: 'file-start';
      index: number;
      name: string;
      size: number;
      mimeType: string;
      totalChunks: number;
      sha256: string;
    }
  | { type: 'file-end'; index: number }
  | { type: 'file-ack'; index: number; ok: boolean; error?: string }
  | { type: 'batch-end' }
  | { type: 'batch-ack'; ok: boolean; error?: string }
  | { type: 'activity' }
  | { type: 'keepalive'; remainingMs: number }
  | { type: 'abort'; error: string };

export function parseControlMessage(raw: string): ControlMessage | null {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || !('type' in parsed)) return null;
    const msg = parsed as Record<string, unknown>;
    if (typeof msg.type !== 'string') return null;

    switch (msg.type) {
      case 'batch-start':
        return typeof msg.fileCount === 'number' && msg.fileCount > 0 && msg.fileCount <= MAX_BATCH_FILES
          ? { type: 'batch-start', fileCount: Math.floor(msg.fileCount) }
          : null;
      case 'file-start':
        if (
          typeof msg.index === 'number' &&
          typeof msg.name === 'string' &&
          typeof msg.size === 'number' &&
          typeof msg.mimeType === 'string' &&
          typeof msg.totalChunks === 'number' &&
          typeof msg.sha256 === 'string' &&
          /^[0-9a-f]{64}$/i.test(msg.sha256)
        ) {
          return {
            type: 'file-start',
            index: msg.index,
            name: msg.name,
            size: msg.size,
            mimeType: msg.mimeType,
            totalChunks: msg.totalChunks,
            sha256: msg.sha256.toLowerCase(),
          };
        }
        return null;
      case 'file-end':
        return typeof msg.index === 'number' ? { type: 'file-end', index: msg.index } : null;
      case 'file-ack':
        return typeof msg.index === 'number' && typeof msg.ok === 'boolean'
          ? {
              type: 'file-ack',
              index: msg.index,
              ok: msg.ok,
              error: typeof msg.error === 'string' ? msg.error : undefined,
            }
          : null;
      case 'batch-end':
        return { type: 'batch-end' };
      case 'batch-ack':
        return typeof msg.ok === 'boolean'
          ? {
              type: 'batch-ack',
              ok: msg.ok,
              error: typeof msg.error === 'string' ? msg.error : undefined,
            }
          : null;
      case 'activity':
        return { type: 'activity' };
      case 'keepalive':
        return typeof msg.remainingMs === 'number' && Number.isFinite(msg.remainingMs)
          ? { type: 'keepalive', remainingMs: Math.max(0, msg.remainingMs) }
          : null;
      case 'abort':
        return {
          type: 'abort',
          error: typeof msg.error === 'string' ? msg.error : 'Transfer aborted.',
        };
      default:
        return null;
    }
  } catch {
    return null;
  }
}

export function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
