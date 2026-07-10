import type { UsageData } from './types';

export function colorForPercent(percentUsed: number): string {
  if (percentUsed > 80) return '#d93025';
  if (percentUsed >= 50) return '#f9ab00';
  return '#188038';
}

export function computeBadgeColor(usage: UsageData): string {
  if (usage.stale) return '#9e9e9e';

  const worst = Math.max(usage.session.percentUsed, usage.weekly.percentUsed);
  return colorForPercent(worst);
}

export function computeBadgeText(usage: UsageData): string {
  if (usage.stale) return '--';
  return `${Math.max(usage.session.percentUsed, usage.weekly.percentUsed)}`;
}
