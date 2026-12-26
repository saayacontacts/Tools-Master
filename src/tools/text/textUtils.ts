/**
 * Pure, browser-side text analysis, transformation, diffing, and placeholder helpers.
 */

export interface TextStats {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  bytes: number;
  readingSeconds: number;
  speakingSeconds: number;
  avgWordLength: number;
  longestWord: string;
  topKeywords: Array<{ word: string; count: number; density: number }>;
}

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for',
  'not', 'on', 'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his',
  'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or', 'an', 'will', 'my',
  'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if',
  'about', 'who', 'get', 'which', 'go', 'me', 'when', 'make', 'can', 'like',
  'time', 'no', 'just', 'him', 'know', 'take', 'into', 'your', 'some', 'is',
  'are', 'was', 'were', 'been', 'has', 'had', 'did', 'does', 'am', 'than',
  'then', 'also', 'more', 'very', 'only', 'over', 'such', 'our', 'its', 'may',
]);

export function utf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return '0 sec';
  if (seconds < 60) return `${Math.ceil(seconds)} sec`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs} hr ${remMins} min`;
  }
  return secs > 0 ? `${mins} min ${secs} sec` : `${mins} min`;
}

export function analyzeText(text: string): TextStats {
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const bytes = utf8ByteLength(text);

  const trimmed = text.trim();
  const lines = text.length === 0 ? 0 : text.split(/\r\n|\r|\n/).length;
  const paragraphs = trimmed
    ? trimmed.split(/\r?\n\s*\r?\n+/).filter((p) => p.trim().length > 0).length
    : 0;

  const wordMatches = trimmed ? trimmed.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? [] : [];
  const words = wordMatches.length;

  const sentenceMatches = trimmed
    ? trimmed
        .split(/[.!?]+(?:\s+|$)/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
    : [];
  const sentences = trimmed ? Math.max(1, sentenceMatches.length) : 0;

  let totalWordLen = 0;
  let longestWord = '';
  const freq = new Map<string, number>();

  for (const w of wordMatches) {
    totalWordLen += w.length;
    if (w.length > longestWord.length) longestWord = w;
    const lower = w.toLowerCase();
    if (lower.length >= 3 && !STOP_WORDS.has(lower) && !/^\d+$/.test(lower)) {
      freq.set(lower, (freq.get(lower) ?? 0) + 1);
    }
  }

  const avgWordLength = words > 0 ? totalWordLen / words : 0;
  const readingSeconds = words > 0 ? (words / 200) * 60 : 0;
  const speakingSeconds = words > 0 ? (words / 130) * 60 : 0;

  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 6)
    .map(([word, count]) => ({
      word,
      count,
      density: words > 0 ? (count / words) * 100 : 0,
    }));

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    lines,
    bytes,
    readingSeconds,
    speakingSeconds,
    avgWordLength,
    longestWord,
    topKeywords,
  };
}

export type CaseMode =
  | 'upper'
  | 'lower'
  | 'title'
  | 'sentence'
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'constant'
  | 'alternating'
  | 'inverse';

const MINOR_TITLE_WORDS = new Set([
  'a', 'an', 'the', 'and', 'but', 'or', 'for', 'nor', 'as', 'at', 'by', 'in', 'of', 'on', 'to', 'up', 'with',
]);

function splitIntoWords(line: string): string[] {
  return line
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/[_\-./]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function convertCase(text: string, mode: CaseMode): string {
  switch (mode) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return text
        .toLowerCase()
        .replace(/\b([\p{L}\p{N}]+)\b/gu, (match, _word, offset: number, full: string) => {
          const prevChar = offset > 0 ? full[offset - 1] : '';
          const isStart = offset === 0 || prevChar === '\n' || prevChar === '\r' || /[:.!?]\s$/.test(full.slice(Math.max(0, offset - 3), offset));
          if (!isStart && MINOR_TITLE_WORDS.has(match)) return match;
          return match.charAt(0).toUpperCase() + match.slice(1);
        });
    case 'sentence':
      return text
        .toLowerCase()
        .replace(/(^\s*[\p{L}]|[.!?]\s+[\p{L}]|\n\s*[\p{L}])/gu, (m) => m.toUpperCase());
    case 'camel':
      return text
        .split(/\r?\n/)
        .map((line) => {
          const parts = splitIntoWords(line);
          return parts
            .map((p, i) =>
              i === 0
                ? p.toLowerCase()
                : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()
            )
            .join('');
        })
        .join('\n');
    case 'pascal':
      return text
        .split(/\r?\n/)
        .map((line) =>
          splitIntoWords(line)
            .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
            .join('')
        )
        .join('\n');
    case 'snake':
      return text
        .split(/\r?\n/)
        .map((line) => splitIntoWords(line).map((p) => p.toLowerCase()).join('_'))
        .join('\n');
    case 'kebab':
      return text
        .split(/\r?\n/)
        .map((line) => splitIntoWords(line).map((p) => p.toLowerCase()).join('-'))
        .join('\n');
    case 'constant':
      return text
        .split(/\r?\n/)
        .map((line) => splitIntoWords(line).map((p) => p.toUpperCase()).join('_'))
        .join('\n');
    case 'alternating': {
      let idx = 0;
      return Array.from(text)
        .map((ch) => {
          if (/\p{L}/u.test(ch)) {
            const out = idx % 2 === 0 ? ch.toLowerCase() : ch.toUpperCase();
            idx += 1;
            return out;
          }
          return ch;
        })
        .join('');
    }
    case 'inverse':
      return Array.from(text)
        .map((ch) => {
          const upper = ch.toUpperCase();
          const lower = ch.toLowerCase();
          return ch === upper ? lower : upper;
        })
        .join('');
    default:
      return text;
  }
}

export interface DedupeOptions {
  caseSensitive: boolean;
  trimLines: boolean;
  removeEmpty: boolean;
  sortMode: 'none' | 'asc' | 'desc';
}

export function deduplicateLines(text: string, opts: DedupeOptions): {
  output: string;
  originalCount: number;
  uniqueCount: number;
  removedCount: number;
} {
  if (!text) return { output: '', originalCount: 0, uniqueCount: 0, removedCount: 0 };
  const rawLines = text.split(/\r\n|\r|\n/);
  const seen = new Set<string>();
  const kept: string[] = [];

  for (const rawLine of rawLines) {
    const line = opts.trimLines ? rawLine.trim() : rawLine;
    if (opts.removeEmpty && line.trim() === '') continue;
    const key = opts.caseSensitive ? line : line.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      kept.push(line);
    }
  }

  if (opts.sortMode === 'asc') {
    kept.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: opts.caseSensitive ? 'variant' : 'base' }));
  } else if (opts.sortMode === 'desc') {
    kept.sort((a, b) => b.localeCompare(a, undefined, { sensitivity: opts.caseSensitive ? 'variant' : 'base' }));
  }

  return {
    output: kept.join('\n'),
    originalCount: rawLines.length,
    uniqueCount: kept.length,
    removedCount: rawLines.length - kept.length,
  };
}

export interface CleanSpaceOptions {
  tabsToSpaces: boolean;
  collapseSpaces: boolean;
  trimLines: boolean;
  removeBlankLines: boolean;
  collapseBlankLines: boolean;
  trimDocument: boolean;
}

export function cleanSpaces(text: string, opts: CleanSpaceOptions): string {
  let result = text.replace(/\r\n|\r/g, '\n');
  if (opts.tabsToSpaces) {
    result = result.replace(/\t+/g, ' ');
  }
  const lines = result.split('\n').map((line) => {
    let l = line;
    if (opts.collapseSpaces) l = l.replace(/[ \f\v\u00A0]+/g, ' ');
    if (opts.trimLines) l = l.trim();
    return l;
  });

  if (opts.removeBlankLines) {
    result = lines.filter((l) => l.trim().length > 0).join('\n');
  } else if (opts.collapseBlankLines) {
    result = lines.join('\n').replace(/\n{3,}/g, '\n\n');
  } else {
    result = lines.join('\n');
  }

  return opts.trimDocument ? result.trim() : result;
}

export type ReverseMode = 'chars' | 'words' | 'lines' | 'each-line';

export function reverseText(text: string, mode: ReverseMode): string {
  switch (mode) {
    case 'chars':
      return Array.from(text).reverse().join('');
    case 'words':
      return text
        .split(/\r?\n/)
        .map((line) => line.trim().split(/(\s+)/).reverse().join(''))
        .join('\n');
    case 'lines':
      return text.split(/\r\n|\r|\n/).reverse().join('\n');
    case 'each-line':
      return text
        .split(/\r\n|\r|\n/)
        .map((line) => Array.from(line).reverse().join(''))
        .join('\n');
  }
}

export interface FindReplaceOptions {
  caseSensitive: boolean;
  wholeWord: boolean;
  useRegex: boolean;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function findAndReplace(
  text: string,
  find: string,
  replace: string,
  opts: FindReplaceOptions
): { output: string; count: number; error?: string } {
  if (!find) return { output: text, count: 0 };

  try {
    const flags = opts.caseSensitive ? 'g' : 'gi';
    const source = opts.useRegex ? find : escapeRegExp(find);
    const pattern = opts.wholeWord ? `\\b(?:${source})\\b` : source;
    const regex = new RegExp(pattern, flags);

    let count = 0;
    const output = text.replace(regex, (...args) => {
      count += 1;
      if (opts.useRegex) {
        // Support $1, $2 capture group replacements cleanly
        const match = args[0] as string;
        const groups = args.slice(1, -2);
        return replace.replace(/\$(&|\d+)/g, (_m, token: string) => {
          if (token === '&') return match;
          const idx = Number(token) - 1;
          return typeof groups[idx] === 'string' ? groups[idx] : '';
        });
      }
      return replace;
    });

    return { output, count };
  } catch (err) {
    return {
      output: text,
      count: 0,
      error: err instanceof Error ? err.message : 'Invalid regular expression.',
    };
  }
}

export interface SlugOptions {
  separator: '-' | '_';
  lowercase: boolean;
  removeStopWords: boolean;
  stripNumbers: boolean;
  maxLength: number;
}

const SLUG_STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'it', 'this', 'that',
]);

export function toSlug(input: string, opts: SlugOptions): string {
  let text = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // strip diacritics
    .replace(/['’‘"`]/g, '');

  if (opts.lowercase) text = text.toLowerCase();
  if (opts.stripNumbers) text = text.replace(/[0-9]+/g, ' ');

  text = text.replace(/[^a-zA-Z0-9\s_-]+/g, ' ').replace(/[_\-\s]+/g, ' ').trim();

  let parts = text.split(' ').filter(Boolean);
  if (opts.removeStopWords) {
    parts = parts.filter((word) => !SLUG_STOP_WORDS.has(word.toLowerCase()));
  }

  let slug = parts.join(opts.separator);
  if (opts.maxLength > 0 && slug.length > opts.maxLength) {
    slug = slug.slice(0, opts.maxLength);
    const sepIdx = slug.lastIndexOf(opts.separator);
    if (sepIdx > opts.maxLength * 0.5) slug = slug.slice(0, sepIdx);
    slug = slug.replace(new RegExp(`${opts.separator}+$`), '');
  }
  return slug;
}

export interface DiffEntry {
  type: 'same' | 'added' | 'removed';
  leftLine?: number;
  rightLine?: number;
  text: string;
}

export function computeLineDiff(
  leftRaw: string,
  rightRaw: string,
  opts: { ignoreWhitespace?: boolean; ignoreCase?: boolean } = {}
): DiffEntry[] {
  const left = leftRaw === '' ? [] : leftRaw.replace(/\r\n|\r/g, '\n').split('\n');
  const right = rightRaw === '' ? [] : rightRaw.replace(/\r\n|\r/g, '\n').split('\n');

  const norm = (s: string) => {
    let out = opts.ignoreWhitespace ? s.trim().replace(/\s+/g, ' ') : s;
    if (opts.ignoreCase) out = out.toLowerCase();
    return out;
  };

  const nLeft = left.map(norm);
  const nRight = right.map(norm);
  const m = left.length;
  const n = right.length;

  // Guard against extreme O(m*n) memory on huge inputs: fall back to index comparison above 400k cells
  if (m * n > 400_000) {
    const entries: DiffEntry[] = [];
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i += 1) {
      if (i < m && i < n && nLeft[i] === nRight[i]) {
        entries.push({ type: 'same', leftLine: i + 1, rightLine: i + 1, text: right[i] });
      } else {
        if (i < m) entries.push({ type: 'removed', leftLine: i + 1, text: left[i] });
        if (i < n) entries.push({ type: 'added', rightLine: i + 1, text: right[i] });
      }
    }
    return entries;
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    for (let j = n - 1; j >= 0; j -= 1) {
      if (nLeft[i] === nRight[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const entries: DiffEntry[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (nLeft[i] === nRight[j]) {
      entries.push({ type: 'same', leftLine: i + 1, rightLine: j + 1, text: right[j] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      entries.push({ type: 'removed', leftLine: i + 1, text: left[i] });
      i += 1;
    } else {
      entries.push({ type: 'added', rightLine: j + 1, text: right[j] });
      j += 1;
    }
  }
  while (i < m) {
    entries.push({ type: 'removed', leftLine: i + 1, text: left[i] });
    i += 1;
  }
  while (j < n) {
    entries.push({ type: 'added', rightLine: j + 1, text: right[j] });
    j += 1;
  }

  return entries;
}

const LOREM_WORDS = [
  'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do',
  'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore', 'magna', 'aliqua', 'enim',
  'ad', 'minim', 'veniam', 'quis', 'nostrud', 'exercitation', 'ullamco', 'laboris', 'nisi',
  'aliquip', 'ex', 'ea', 'commodo', 'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit',
  'voluptate', 'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
  'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia', 'deserunt',
  'mollit', 'anim', 'id', 'est', 'laborum', 'vitae', 'turpis', 'massa', 'tincidunt', 'augue',
  'interdum', 'vel', 'imperdiet', 'proin', 'fermentum', 'leo', 'elementum', 'facilisis', 'volutpat',
  'maecenas', 'accumsan', 'lacus', 'velit', 'dignissim', 'sodales', 'egestas', 'integer', 'feugiat',
  'scelerisque', 'varius', 'morbi', 'tristique', 'senectus', 'netus', 'malesuada', 'fames', 'ac',
];

const CLASSIC_START = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.';

function makeSentence(seedOffset: number, wordCount: number): string {
  const words: string[] = [];
  for (let i = 0; i < wordCount; i += 1) {
    const idx = (seedOffset * 7 + i * 13 + ((i * i) % 11)) % LOREM_WORDS.length;
    words.push(LOREM_WORDS[idx]);
  }
  const sentence = words.join(' ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
}

export function generateLorem(
  mode: 'paragraphs' | 'sentences' | 'words',
  count: number,
  startClassic: boolean
): string {
  const safeCount = Math.max(1, Math.min(200, Math.floor(count)));

  if (mode === 'words') {
    const base = startClassic ? ['Lorem', 'ipsum', 'dolor', 'sit', 'amet'] : [];
    const result = [...base];
    for (let i = result.length; i < safeCount; i += 1) {
      result.push(LOREM_WORDS[(i * 7 + 3) % LOREM_WORDS.length]);
    }
    const sliced = result.slice(0, safeCount).join(' ');
    return sliced.charAt(0).toUpperCase() + sliced.slice(1) + '.';
  }

  if (mode === 'sentences') {
    const out: string[] = [];
    for (let i = 0; i < safeCount; i += 1) {
      if (i === 0 && startClassic) {
        out.push(CLASSIC_START);
      } else {
        out.push(makeSentence(i + 2, 10 + (i % 7)));
      }
    }
    return out.join(' ');
  }

  const paragraphs: string[] = [];
  for (let p = 0; p < safeCount; p += 1) {
    const sentences: string[] = [];
    const len = 4 + (p % 2);
    for (let s = 0; s < len; s += 1) {
      if (p === 0 && s === 0 && startClassic) {
        sentences.push(CLASSIC_START);
      } else {
        sentences.push(makeSentence(p * 11 + s * 5 + 3, 11 + ((p + s) % 8)));
      }
    }
    paragraphs.push(sentences.join(' '));
  }
  return paragraphs.join('\n\n');
}
