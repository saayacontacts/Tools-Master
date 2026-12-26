/**
 * Pure, browser-side developer utilities: JSON formatting/validation, HTML formatting/minifying,
 * CSS minifying, JavaScript minifying, UTF-8 Base64 encoding/decoding, URL parsing, and UUID v4 generation.
 */

export function sortJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sortJsonKeys);
  }
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(record).sort((a, b) => a.localeCompare(b))) {
      sorted[key] = sortJsonKeys(record[key]);
    }
    return sorted;
  }
  return value;
}

export interface JsonStats {
  keys: number;
  arrays: number;
  objects: number;
  maxDepth: number;
  bytes: number;
  rootType: string;
}

export function inspectJsonStats(value: unknown, rawText: string): JsonStats {
  let keys = 0;
  let arrays = 0;
  let objects = 0;
  let maxDepth = 0;

  const walk = (node: unknown, depth: number) => {
    if (depth > maxDepth) maxDepth = depth;
    if (Array.isArray(node)) {
      arrays += 1;
      for (const item of node) walk(item, depth + 1);
    } else if (node !== null && typeof node === 'object') {
      objects += 1;
      const entries = Object.entries(node as Record<string, unknown>);
      keys += entries.length;
      for (const [, v] of entries) walk(v, depth + 1);
    }
  };

  walk(value, 1);
  const rootType = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
  const bytes = new TextEncoder().encode(rawText).length;
  return { keys, arrays, objects, maxDepth, bytes, rootType };
}

export interface JsonErrorDetail {
  message: string;
  line?: number;
  column?: number;
  position?: number;
}

export function parseJsonErrorLocation(raw: string, error: unknown): JsonErrorDetail {
  const message = error instanceof Error ? error.message : 'Invalid JSON syntax.';

  // Chrome / V8 format: "Unexpected token ... in JSON at position 42"
  const posMatch = /position\s+(\d+)/i.exec(message);
  if (posMatch) {
    const pos = Number(posMatch[1]);
    const slice = raw.slice(0, pos);
    const lines = slice.split('\n');
    return {
      message,
      position: pos,
      line: lines.length,
      column: lines[lines.length - 1].length + 1,
    };
  }

  // Firefox / Safari format: "at line 3 column 12"
  const lcMatch = /line\s+(\d+)\s+column\s+(\d+)/i.exec(message);
  if (lcMatch) {
    return {
      message,
      line: Number(lcMatch[1]),
      column: Number(lcMatch[2]),
    };
  }

  return { message };
}

export function formatJson(
  raw: string,
  indent: number | '\t' = 2,
  sortKeys = false
): { output: string; stats?: JsonStats; error?: JsonErrorDetail } {
  if (!raw.trim()) return { output: '' };
  try {
    const parsed = JSON.parse(raw);
    const value = sortKeys ? sortJsonKeys(parsed) : parsed;
    const output = indent === 0 ? JSON.stringify(value) : JSON.stringify(value, null, indent);
    return { output, stats: inspectJsonStats(value, output) };
  } catch (err) {
    return { output: '', error: parseJsonErrorLocation(raw, err) };
  }
}

export function validateJson(raw: string): {
  valid: boolean;
  empty?: boolean;
  stats?: JsonStats;
  error?: JsonErrorDetail;
} {
  if (!raw.trim()) return { valid: false, empty: true };
  try {
    const parsed = JSON.parse(raw);
    return { valid: true, stats: inspectJsonStats(parsed, raw) };
  } catch (err) {
    return { valid: false, error: parseJsonErrorLocation(raw, err) };
  }
}

const VOID_HTML_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
]);

const RAW_TEXT_TAGS = new Set(['script', 'style', 'pre', 'textarea']);

export function formatHtml(raw: string, indentSize = 2): string {
  if (!raw.trim()) return '';
  const unit = indentSize === 0 ? '\t' : ' '.repeat(indentSize);

  const tokens: string[] = [];
  const tokenRegex = /<!--[\s\S]*?-->|<![^>]*>|<\/?[a-zA-Z][^>]*>|[^<]+/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(raw)) !== null) {
    tokens.push(match[0]);
  }

  let depth = 0;
  let inRawTag: string | null = null;
  const out: string[] = [];

  for (const token of tokens) {
    if (inRawTag) {
      if (new RegExp(`^<\\/${inRawTag}\\s*>$`, 'i').test(token.trim())) {
        depth = Math.max(0, depth - 1);
        out.push(`${unit.repeat(depth)}${token.trim()}`);
        inRawTag = null;
      } else {
        out.push(token.replace(/^\n+|\n+$/g, ''));
      }
      continue;
    }

    if (token.startsWith('<!--') || token.startsWith('<!')) {
      out.push(`${unit.repeat(depth)}${token.trim()}`);
      continue;
    }

    if (token.startsWith('</')) {
      depth = Math.max(0, depth - 1);
      out.push(`${unit.repeat(depth)}${token.trim()}`);
      continue;
    }

    if (token.startsWith('<')) {
      const tagMatch = /^<([a-zA-Z][a-zA-Z0-9-]*)/.exec(token);
      const tagName = tagMatch ? tagMatch[1].toLowerCase() : '';
      const selfClosing = /\/>$/.test(token.trim()) || VOID_HTML_TAGS.has(tagName);
      out.push(`${unit.repeat(depth)}${token.trim()}`);
      if (!selfClosing) {
        depth += 1;
        if (RAW_TEXT_TAGS.has(tagName)) inRawTag = tagName;
      }
      continue;
    }

    const collapsed = token.replace(/\s+/g, ' ').trim();
    if (collapsed) {
      out.push(`${unit.repeat(depth)}${collapsed}`);
    }
  }

  return out.filter((line) => line.length > 0).join('\n');
}

export function minifyHtml(raw: string): string {
  if (!raw.trim()) return '';
  return raw
    .replace(/<!--(?!\[if)[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function minifyCss(
  raw: string,
  opts: { removeComments?: boolean; removeTrailingSemicolon?: boolean } = {}
): string {
  const { removeComments = true, removeTrailingSemicolon = true } = opts;
  let out = '';
  let i = 0;
  let inQuote: string | null = null;

  while (i < raw.length) {
    const ch = raw[i];
    const next = raw[i + 1];

    if (inQuote) {
      out += ch;
      if (ch === '\\' && next !== undefined) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === inQuote) inQuote = null;
      i += 1;
      continue;
    }

    if (ch === '"' || ch === "'") {
      inQuote = ch;
      out += ch;
      i += 1;
      continue;
    }

    if (removeComments && ch === '/' && next === '*') {
      const end = raw.indexOf('*/', i + 2);
      i = end === -1 ? raw.length : end + 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  out = out
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, removeTrailingSemicolon ? '}' : ';}')
    .trim();

  return out;
}

function isIdentChar(ch: string | undefined): boolean {
  return Boolean(ch && /[a-zA-Z0-9_$]/.test(ch));
}

export function minifyJs(
  raw: string,
  opts: { preserveNewlines?: boolean } = {}
): string {
  const { preserveNewlines = false } = opts;
  let out = '';
  let i = 0;
  let lastNonWs = '';

  while (i < raw.length) {
    const ch = raw[i];
    const next = raw[i + 1];

    // String literals (single, double, template)
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < raw.length) {
        const c = raw[i];
        out += c;
        if (c === '\\' && i + 1 < raw.length) {
          out += raw[i + 1];
          i += 2;
          continue;
        }
        i += 1;
        if (c === quote) break;
      }
      lastNonWs = quote;
      continue;
    }

    // Single-line comment
    if (ch === '/' && next === '/') {
      while (i < raw.length && raw[i] !== '\n') i += 1;
      if (preserveNewlines && out && !out.endsWith('\n')) {
        out += '\n';
        lastNonWs = '\n';
      }
      continue;
    }

    // Multi-line comment
    if (ch === '/' && next === '*') {
      const end = raw.indexOf('*/', i + 2);
      i = end === -1 ? raw.length : end + 2;
      continue;
    }

    // Whitespace
    if (/\s/.test(ch)) {
      let hasNewline = false;
      while (i < raw.length && /\s/.test(raw[i])) {
        if (raw[i] === '\n') hasNewline = true;
        i += 1;
      }
      const after = raw[i];
      if (!out || after === undefined) continue;

      if (hasNewline && preserveNewlines && lastNonWs !== '\n') {
        out += '\n';
        lastNonWs = '\n';
        continue;
      }

      const needsSpace =
        (isIdentChar(lastNonWs) && isIdentChar(after)) ||
        (lastNonWs === '+' && after === '+') ||
        (lastNonWs === '-' && after === '-') ||
        (lastNonWs === '/' && after === '/') ||
        (lastNonWs === '/' && after === '*');

      if (needsSpace) {
        out += ' ';
      } else if (hasNewline && isIdentChar(lastNonWs) && (after === '(' || after === '[' || after === '`' || after === '/')) {
        out += '\n';
        lastNonWs = '\n';
      } else if (hasNewline && (lastNonWs === '}' || lastNonWs === ')' || lastNonWs === ']' || lastNonWs === '"' || lastNonWs === "'" || lastNonWs === '`') && isIdentChar(after)) {
        out += '\n';
        lastNonWs = '\n';
      }
      continue;
    }

    out += ch;
    lastNonWs = ch;
    i += 1;
  }

  return out.trim();
}

export function encodeBase64Utf8(
  input: string,
  opts: { urlSafe?: boolean; omitPadding?: boolean } = {}
): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  let base64 = btoa(binary);
  if (opts.urlSafe) {
    base64 = base64.replace(/\+/g, '-').replace(/\//g, '_');
  }
  if (opts.omitPadding) {
    base64 = base64.replace(/=+$/, '');
  }
  return base64;
}

export function decodeBase64Utf8(input: string): { output: string; bytes: number; error?: string } {
  const cleaned = input.trim().replace(/\s+/g, '');
  if (!cleaned) return { output: '', bytes: 0 };

  let normalized = cleaned.replace(/-/g, '+').replace(/_/g, '/');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(normalized)) {
    return { output: '', bytes: 0, error: 'Input contains characters that are not valid Base64.' };
  }
  while (normalized.length % 4 !== 0) {
    normalized += '=';
  }

  try {
    const binary = atob(normalized);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const output = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
    return { output, bytes: bytes.length };
  } catch {
    return { output: '', bytes: 0, error: 'Could not decode Base64 payload. Check padding or completeness.' };
  }
}

export function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function generateUuidBatch(
  count: number,
  opts: { uppercase?: boolean; noHyphens?: boolean; braces?: boolean; prefix?: string } = {}
): string[] {
  const safeCount = Math.max(1, Math.min(500, Math.floor(count)));
  const list: string[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    let id = generateUuidV4();
    if (opts.noHyphens) id = id.replace(/-/g, '');
    if (opts.uppercase) id = id.toUpperCase();
    if (opts.braces) id = `{${id}}`;
    if (opts.prefix) id = `${opts.prefix}${id}`;
    list.push(id);
  }
  return list;
}

export interface ParsedUrlInfo {
  protocol: string;
  host: string;
  pathname: string;
  hash: string;
  params: Array<[string, string]>;
}

export function tryParseUrl(raw: string): ParsedUrlInfo | null {
  try {
    const parsed = new URL(raw.trim());
    return {
      protocol: parsed.protocol,
      host: parsed.host,
      pathname: parsed.pathname,
      hash: parsed.hash,
      params: Array.from(parsed.searchParams.entries()),
    };
  } catch {
    return null;
  }
}
