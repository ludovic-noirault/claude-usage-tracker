import type { ParsedUsage, UsageLimit } from './types';

function getBodyText(doc: Document): string {
  const body = doc.body;
  if (!body) return '';
  const raw = (body as HTMLElement).innerText ?? body.textContent ?? '';
  return raw.replace(/\s+/g, ' ').trim();
}

function parsePercent(value: string): number | null {
  const percentUsed = Number(value);
  if (!Number.isFinite(percentUsed) || percentUsed < 0 || percentUsed > 100) return null;
  return percentUsed;
}

function extractFromSection(bodyText: string, sectionLabel: RegExp): UsageLimit | null {
  const sectionMatch = bodyText.match(
    new RegExp(`${sectionLabel.source}([\\s\\S]*?)(\\d{1,3})%\\s*used`, sectionLabel.flags),
  );
  if (!sectionMatch) return null;

  const percentUsed = parsePercent(sectionMatch[2]);
  if (percentUsed === null) return null;

  const between = sectionMatch[1];
  const resetMatch = between.match(/resets?\s+(?:in\s+)?(.+?)(?:\s*\d{1,3}%|$)/i);
  const resetsLabel = resetMatch?.[1]?.trim() || 'unknown';

  return { percentUsed, resetsLabel };
}

export function parseUsagePage(doc: Document): ParsedUsage | null {
  try {
    const bodyText = getBodyText(doc);

    const session = extractFromSection(bodyText, /Current session/i);
    const weekly = extractFromSection(bodyText, /All models/i);

    if (!session || !weekly) return null;

    return { session, weekly };
  } catch {
    return null;
  }
}
