import type { ParsedUsage, UsageLimit } from './types';

function extractLimit(text: string, keyword: RegExp): UsageLimit | null {
  const idx = text.search(keyword);
  if (idx === -1) return null;

  const window = text.slice(idx, idx + 200);
  const percentMatch = window.match(/(\d{1,3})%\s*used/i);
  const resetMatch = window.match(/resets?\s+(?:in\s+)?([^.]{1,40}?)(?:\.|$)/i);
  if (!percentMatch || !resetMatch) return null;

  const percentUsed = Number(percentMatch[1]);
  if (percentUsed < 0 || percentUsed > 100) return null;

  return { percentUsed, resetsLabel: resetMatch[1].trim() };
}

export function parseUsagePage(doc: Document): ParsedUsage | null {
  const text = (doc.body.textContent || '').replace(/\s+/g, ' ');

  const session = extractLimit(text, /session/i);
  const weekly = extractLimit(text, /week/i);

  if (!session || !weekly) return null;

  return { session, weekly };
}
