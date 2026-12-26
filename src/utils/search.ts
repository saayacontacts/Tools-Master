import { CATEGORY_MAP } from '../config/categories';
import { LIVE_TOOLS, type ToolDefinition } from '../config/tools';

export interface SearchResult {
  tool: ToolDefinition;
  score: number;
}

export function searchTools(query: string, limit = 100): ToolDefinition[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return LIVE_TOOLS.slice(0, limit);

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const results: SearchResult[] = [];

  for (const tool of LIVE_TOOLS) {
    const category = CATEGORY_MAP[tool.category];
    const nameLower = tool.name.toLowerCase();
    const descLower = tool.description.toLowerCase();
    const catLower = category ? category.name.toLowerCase() : '';
    const slugLower = tool.slug.toLowerCase();
    const keywordsLower = tool.keywords.join(' ').toLowerCase();

    let score = 0;

    if (nameLower === normalized) score += 120;
    else if (nameLower.startsWith(normalized)) score += 80;
    else if (nameLower.includes(normalized)) score += 50;

    if (catLower.includes(normalized)) score += 25;
    if (slugLower.includes(normalized)) score += 20;
    if (keywordsLower.includes(normalized)) score += 18;
    if (descLower.includes(normalized)) score += 12;

    // Multi-token match ensures queries like "pdf merge" or "youtube resize" rank properly
    let matchedAllTokens = true;
    for (const token of tokens) {
      const tokenHit =
        nameLower.includes(token) ||
        catLower.includes(token) ||
        descLower.includes(token) ||
        slugLower.includes(token) ||
        keywordsLower.includes(token);

      if (!tokenHit) {
        matchedAllTokens = false;
        break;
      }

      if (nameLower.includes(token)) score += 10;
      else if (catLower.includes(token) || keywordsLower.includes(token)) score += 6;
      else score += 3;
    }

    if (matchedAllTokens && score > 0) {
      if (tool.isPopular) score += 2;
      results.push({ tool, score });
    }
  }

  return results
    .sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
    .slice(0, limit)
    .map((entry) => entry.tool);
}

export function formatPhaseLabel(phase: number): string {
  const labels: Record<number, string> = {
    2: 'Phase 2 · PDF Suite',
    3: 'Phase 3 · Image Suite',
    4: 'Phase 4 · Calculators',
    5: 'Phase 5 · Text & Dev',
    6: 'Phase 6 · SEO & Writing',
    7: 'Phase 7 · Business & Student',
    8: 'Phase 8 · Social Media',
  };
  return labels[phase] || `Phase ${phase}`;
}

export function formatProcessingModeLabel(mode: ToolDefinition['processingMode']): string {
  switch (mode) {
    case 'local-file':
      return 'Local File Processing';
    case 'browser-canvas':
      return 'Browser Canvas Engine';
    case 'browser-calc':
      return 'Client-Side Calculator';
    case 'browser-text':
      return 'In-Browser Text Engine';
    case 'local-storage':
      return 'Local Device Storage';
  }
}
