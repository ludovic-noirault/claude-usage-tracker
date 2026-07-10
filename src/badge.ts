import type { UsageData } from './types';

export function computeBadgeColor(usage: UsageData): string {
  if (usage.stale) return '#9e9e9e';

  const worst = Math.max(usage.session.percentUsed, usage.weekly.percentUsed);
  if (worst > 80) return '#d93025';
  if (worst >= 50) return '#f9ab00';
  return '#188038';
}

export function computeBadgeText(usage: UsageData): string {
  if (usage.stale) return '--';
  return `${Math.max(usage.session.percentUsed, usage.weekly.percentUsed)}`;
}
