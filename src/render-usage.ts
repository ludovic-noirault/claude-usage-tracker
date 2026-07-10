import type { UsageData } from './types';
import { colorForPercent } from './badge';
import { formatRelativeTime } from './format-relative-time';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatCheckedAt(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function renderLimitCard(
  title: string,
  subtitle: string,
  percentUsed: number,
  resetsLabel: string,
  stale: boolean,
): string {
  const color = stale ? '#9e9e9e' : colorForPercent(percentUsed);
  const safeResets = escapeHtml(resetsLabel);

  return `
    <article class="limit-card${stale ? ' limit-card--stale' : ''}">
      <div class="limit-card__head">
        <div>
          <h2 class="limit-card__title">${title}</h2>
          <p class="limit-card__subtitle">${subtitle}</p>
        </div>
        <span class="limit-card__percent" style="color: ${color}">${percentUsed}%</span>
      </div>
      <div class="progress" role="progressbar" aria-valuenow="${percentUsed}" aria-valuemin="0" aria-valuemax="100">
        <div class="progress__fill" style="width: ${percentUsed}%; background: ${color}"></div>
      </div>
      <p class="limit-card__reset">Resets ${safeResets}</p>
    </article>
  `;
}

export function renderUsage(usage: UsageData): string {
  const worst = Math.max(usage.session.percentUsed, usage.weekly.percentUsed);
  const summaryColor = usage.stale ? '#9e9e9e' : colorForPercent(worst);
  const checkedAt = formatCheckedAt(usage.lastCheckedAt);

  const staleBanner = usage.stale
    ? `<div class="stale-banner">Stale — last checked ${checkedAt}</div>`
    : '';

  return `
    <div class="usage-view${usage.stale ? ' usage-view--stale' : ''}">
      ${staleBanner}
      <div class="summary">
        <span class="summary__value" style="color: ${summaryColor}">${worst}%</span>
        <span class="summary__label">peak usage</span>
      </div>
      ${renderLimitCard('Session', '5-hour window', usage.session.percentUsed, usage.session.resetsLabel, usage.stale)}
      ${renderLimitCard('Weekly', 'All models', usage.weekly.percentUsed, usage.weekly.resetsLabel, usage.stale)}
      <p class="usage-meta">Updated ${formatRelativeTime(usage.lastCheckedAt)}</p>
    </div>
  `;
}

export function renderEmptyState(): string {
  return `
    <div class="empty-state">
      <span class="empty-state__icon" aria-hidden="true">◇</span>
      <p class="empty-state__title">No data yet</p>
      <p class="empty-state__hint">Tap refresh to fetch your usage</p>
    </div>
  `;
}

export function renderLoadingState(): string {
  return `
    <div class="loading-state">
      <div class="loading-state__spinner" aria-hidden="true"></div>
      <p class="loading-state__text">Refreshing…</p>
    </div>
  `;
}
