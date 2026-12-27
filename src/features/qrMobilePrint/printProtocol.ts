import { QR_IDLE_TIMEOUT_MS, QR_SESSION_MAX_LINK_TTL_MS } from '../mobileTransfer/inactivity';
import {
  computeDesktopProof,
  computeFileSha256,
  computePeerProof,
  generateSessionId,
  generateSessionToken,
  sha256Hex,
  timingSafeEqualHex,
} from '../mobileTransfer/protocol';
import type { PrintDocKind } from './types';

export const PRINT_SESSION_TTL_MS = QR_IDLE_TIMEOUT_MS; // 5 minutes of inactivity
export const PRINT_MAX_FILE_BYTES = 20 * 1024 * 1024; // 20 MB per file
export const PRINT_MAX_BATCH_FILES = 10;
export const PRINT_CHUNK_SIZE_BYTES = 16 * 1024; // 16 KB safe SCTP chunk size
export const PRINT_BACKPRESSURE_HIGH = 256 * 1024;
export const PRINT_BACKPRESSURE_LOW = 64 * 1024;
export const PRINT_ICE_TIMEOUT_MS = 25 * 1000;

export const PRINT_ACCEPTED_FORMATS =
  'application/pdf,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,.docx,application/msword,.doc,image/jpeg,.jpg,.jpeg,image/png,.png,image/webp,.webp';

export const PRINT_ALLOWED_KINDS: PrintDocKind[] = ['pdf', 'docx', 'doc', 'image'];

export {
  computeDesktopProof,
  computeFileSha256,
  computePeerProof,
  generateSessionId,
  generateSessionToken,
  timingSafeEqualHex,
};

/**
 * Isolated channel prefix for QR Mobile Print so sessions never collide with /mobile-upload/.
 */
export async function derivePrintChannelName(token: string): Promise<string> {
  const hash = await sha256Hex(`tm-print-channel:${token}`);
  return `tm-print-${hash.slice(0, 24)}`;
}

export interface MobilePrintParams {
  sessionId: string;
  token: string;
  expiresAt: number;
}

const TOKEN_REGEX = /^[A-Za-z0-9_-]{32,128}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function buildMobilePrintUrl(origin: string, params: MobilePrintParams): string {
  const safeBase = origin.replace(/\/$/, '');
  const hash = new URLSearchParams({
    s: params.sessionId,
    t: params.token,
    e: String(params.expiresAt),
  });
  return `${safeBase}/qr-mobile-print/upload/#${hash.toString()}`;
}

export type ParsePrintHashResult =
  | { ok: true; params: MobilePrintParams }
  | { ok: false; reason: 'missing' | 'invalid' | 'expired'; message: string };

export function parseMobilePrintHash(rawHash: string, now = Date.now()): ParsePrintHashResult {
  const trimmed = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
  if (!trimmed) {
    return {
      ok: false,
      reason: 'missing',
      message: 'No print session found. Please scan the QR code displayed on your desktop computer.',
    };
  }

  const sp = new URLSearchParams(trimmed);
  const sessionId = (sp.get('s') ?? '').trim();
  const token = (sp.get('t') ?? '').trim();
  const expiresAt = Number(sp.get('e') ?? '');

  if (!UUID_REGEX.test(sessionId) || !TOKEN_REGEX.test(token)) {
    return {
      ok: false,
      reason: 'invalid',
      message: 'Invalid or tampered print session token. Please generate a new QR code on your computer.',
    };
  }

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
      message: 'This QR Mobile Print session has expired. Please generate a new QR code on your computer.',
    };
  }

  return {
    ok: true,
    params: { sessionId, token, expiresAt },
  };
}

export function sanitizePrintFilename(rawName: string): string {
  const withoutPaths = rawName.split(/[\\/]/).pop() ?? '';
  const cleaned = withoutPaths
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/^\.+/, '')
    .trim();
  return (cleaned || 'document.pdf').slice(0, 140);
}

export function detectPrintFileKind(name: string, mimeType = ''): PrintDocKind | null {
  const lower = name.toLowerCase();
  const mime = mimeType.toLowerCase().trim();

  if (lower.endsWith('.pdf') && (!mime || mime === 'application/pdf')) return 'pdf';
  if (
    lower.endsWith('.docx') &&
    (!mime ||
      mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      mime === 'application/octet-stream' ||
      mime === 'application/zip')
  ) {
    return 'docx';
  }
  if (
    lower.endsWith('.doc') &&
    !lower.endsWith('.docx') &&
    (!mime || mime === 'application/msword' || mime === 'application/octet-stream')
  ) {
    return 'doc';
  }
  if (
    /\.(jpe?g|png|webp)$/i.test(lower) &&
    (!mime ||
      mime === 'image/jpeg' ||
      mime === 'image/jpg' ||
      mime === 'image/png' ||
      mime === 'image/webp')
  ) {
    return 'image';
  }
  return null;
}

export function canonicalPrintMime(name: string, kind: PrintDocKind): string {
  if (kind === 'pdf') return 'application/pdf';
  if (kind === 'docx') {
    return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  }
  if (kind === 'doc') return 'application/msword';
  const lower = name.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export function validatePrintMagicBytes(bytes: Uint8Array, name: string, kind: PrintDocKind): boolean {
  if (bytes.byteLength < 8) return false;
  if (kind === 'pdf') {
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  }
  if (kind === 'docx') {
    // ZIP signature: PK\x03\x04
    return bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  }
  if (kind === 'doc') {
    // OLE2 Compound Document signature: D0 CF 11 E0 A1 B1 1A E1
    return (
      bytes[0] === 0xd0 &&
      bytes[1] === 0xcf &&
      bytes[2] === 0x11 &&
      bytes[3] === 0xe0
    );
  }
  const lower = name.toLowerCase();
  if (lower.endsWith('.png')) {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  if (lower.endsWith('.webp')) {
    return (
      bytes.byteLength >= 12 &&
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
  // JPEG FF D8 FF
  return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
}

export interface PrintValidationResult {
  valid: boolean;
  error?: string;
  kind?: PrintDocKind;
  safeName?: string;
  canonicalMime?: string;
}

export function validatePrintFileMetadata(file: {
  name: string;
  size: number;
  type: string;
}): PrintValidationResult {
  if (!file.name || typeof file.size !== 'number') {
    return { valid: false, error: 'Invalid file metadata.' };
  }
  if (file.size <= 0) {
    return { valid: false, error: `${file.name} is empty (0 bytes).` };
  }
  if (file.size > PRINT_MAX_FILE_BYTES) {
    return {
      valid: false,
      error: `${file.name} exceeds the 20 MB maximum file size limit.`,
    };
  }
  const kind = detectPrintFileKind(file.name, file.type);
  if (!kind) {
    return {
      valid: false,
      error: `${file.name} is not supported. Allowed: PDF, DOCX, DOC, JPG, JPEG, PNG, WEBP.`,
    };
  }
  return {
    valid: true,
    kind,
    safeName: sanitizePrintFilename(file.name),
    canonicalMime: canonicalPrintMime(file.name, kind),
  };
}

/**
 * Authoritative desktop session guard supporting MULTIPLE upload batches
 * from the paired mobile phone until the session expires or is manually closed.
 */
export class PrintSessionGuard {
  readonly sessionId: string;
  readonly token: string;
  readonly desktopSecret: string;
  readonly expiresAt: number;
  readonly idleTimeoutMs: number;
  private lastActivityAt: number;
  private pairedPeerId: string | null = null;
  private closed = false;

  constructor(ttlMs = PRINT_SESSION_TTL_MS, maxLinkTtlMs = QR_SESSION_MAX_LINK_TTL_MS, now = Date.now()) {
    this.sessionId = generateSessionId();
    this.token = generateSessionToken();
    this.desktopSecret = generateSessionToken();
    this.idleTimeoutMs = ttlMs;
    this.expiresAt = now + Math.max(ttlMs, maxLinkTtlMs);
    this.lastActivityAt = now;
  }

  get activePeerId(): string | null {
    return this.pairedPeerId;
  }

  get isClosed(): boolean {
    return this.closed;
  }

  recordActivity(now = Date.now()): void {
    if (this.closed) return;
    if (now > this.lastActivityAt) {
      this.lastActivityAt = now;
    }
  }

  remainingIdleMs(now = Date.now()): number {
    if (this.closed) return 0;
    const idleLeft = this.lastActivityAt + this.idleTimeoutMs - now;
    const hardLeft = this.expiresAt - now;
    return Math.max(0, Math.min(idleLeft, hardLeft));
  }

  isExpired(now = Date.now()): boolean {
    return now >= this.expiresAt || now >= this.lastActivityAt + this.idleTimeoutMs;
  }

  async authorizeMobileHello(payload: {
    sessionId: string;
    peerId: string;
    tokenProof: string;
  }): Promise<{ allowed: true } | { allowed: false; reason: string }> {
    if (this.closed) return { allowed: false, reason: 'closed' };
    if (this.isExpired()) return { allowed: false, reason: 'expired' };
    if (payload.sessionId !== this.sessionId) return { allowed: false, reason: 'wrong-session' };
    if (!UUID_REGEX.test(payload.peerId)) return { allowed: false, reason: 'invalid-token' };

    const expected = await computePeerProof(this.token, this.sessionId, payload.peerId);
    if (!timingSafeEqualHex(payload.tokenProof, expected)) {
      return { allowed: false, reason: 'invalid-token' };
    }
    if (this.pairedPeerId && this.pairedPeerId !== payload.peerId) {
      return { allowed: false, reason: 'already-paired' };
    }
    this.pairedPeerId = payload.peerId;
    return { allowed: true };
  }

  async authorizePairedSignal(payload: {
    sessionId: string;
    peerId: string;
    tokenProof: string;
  }): Promise<boolean> {
    if (this.closed || this.isExpired()) return false;
    if (payload.sessionId !== this.sessionId) return false;
    if (!this.pairedPeerId || payload.peerId !== this.pairedPeerId) return false;
    const expected = await computePeerProof(this.token, this.sessionId, payload.peerId);
    return timingSafeEqualHex(payload.tokenProof, expected);
  }

  close(): void {
    this.closed = true;
    this.pairedPeerId = null;
  }
}

export interface PrintSignalEnvelope {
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

export type PrintControlMessage =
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

export function parsePrintControlMessage(raw: string): PrintControlMessage | null {
  try {
    const p = JSON.parse(raw) as Record<string, unknown>;
    if (!p || typeof p !== 'object' || typeof p.type !== 'string') return null;
    switch (p.type) {
      case 'batch-start':
        return typeof p.fileCount === 'number' &&
          p.fileCount > 0 &&
          p.fileCount <= PRINT_MAX_BATCH_FILES
          ? { type: 'batch-start', fileCount: Math.floor(p.fileCount) }
          : null;
      case 'file-start':
        if (
          typeof p.index === 'number' &&
          typeof p.name === 'string' &&
          typeof p.size === 'number' &&
          typeof p.mimeType === 'string' &&
          typeof p.totalChunks === 'number' &&
          typeof p.sha256 === 'string' &&
          /^[0-9a-f]{64}$/i.test(p.sha256)
        ) {
          return {
            type: 'file-start',
            index: p.index,
            name: p.name,
            size: p.size,
            mimeType: p.mimeType,
            totalChunks: p.totalChunks,
            sha256: p.sha256.toLowerCase(),
          };
        }
        return null;
      case 'file-end':
        return typeof p.index === 'number' ? { type: 'file-end', index: p.index } : null;
      case 'file-ack':
        return typeof p.index === 'number' && typeof p.ok === 'boolean'
          ? {
              type: 'file-ack',
              index: p.index,
              ok: p.ok,
              error: typeof p.error === 'string' ? p.error : undefined,
            }
          : null;
      case 'batch-end':
        return { type: 'batch-end' };
      case 'batch-ack':
        return typeof p.ok === 'boolean'
          ? {
              type: 'batch-ack',
              ok: p.ok,
              error: typeof p.error === 'string' ? p.error : undefined,
            }
          : null;
      case 'activity':
        return { type: 'activity' };
      case 'keepalive':
        return typeof p.remainingMs === 'number' && Number.isFinite(p.remainingMs)
          ? { type: 'keepalive', remainingMs: Math.max(0, p.remainingMs) }
          : null;
      case 'abort':
        return {
          type: 'abort',
          error: typeof p.error === 'string' ? p.error : 'Transfer aborted.',
        };
      default:
        return null;
    }
  } catch {
    return null;
  }
}

export function formatPrintCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}
