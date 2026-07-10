import { describe, it, expect } from 'vitest';
import { renderUsage } from '../src/render-usage';

describe('renderUsage', () => {
  it('renders session and weekly limits with relative freshness', () => {
    const html = renderUsage({
      session: { percentUsed: 72, resetsLabel: '3h 20m' },
      weekly: { percentUsed: 45, resetsLabel: '4 days' },
      lastCheckedAt: new Date(Date.now() - 20 * 60_000).toISOString(),
      stale: false,
    });

    expect(html).toContain('Session');
    expect(html).toContain('72%');
    expect(html).toContain('Weekly');
    expect(html).toContain('45%');
    expect(html).toContain('peak usage');
    expect(html).toContain('20 min ago');
    expect(html).not.toContain('Stale —');
  });

  it('shows a stale note when data could not be refreshed', () => {
    const html = renderUsage({
      session: { percentUsed: 72, resetsLabel: '3h 20m' },
      weekly: { percentUsed: 45, resetsLabel: '4 days' },
      lastCheckedAt: '2026-07-10T12:00:00.000Z',
      stale: true,
    });

    expect(html).toContain('Stale —');
    expect(html).toContain('usage-view--stale');
  });
});
