import { describe, it, expect } from 'vitest';
import { computeBadgeColor, computeBadgeText } from '../src/badge';
import type { UsageData } from '../src/types';

function makeUsage(overrides: Partial<UsageData> = {}): UsageData {
  return {
    session: { percentUsed: 10, resetsLabel: '1h' },
    weekly: { percentUsed: 10, resetsLabel: '1d' },
    lastCheckedAt: '2026-07-10T12:00:00.000Z',
    stale: false,
    ...overrides,
  };
}

describe('computeBadgeColor', () => {
  it('is green under 50%', () => {
    expect(computeBadgeColor(makeUsage({ session: { percentUsed: 40, resetsLabel: '1h' } }))).toBe('#188038');
  });

  it('is yellow between 50 and 80%', () => {
    expect(computeBadgeColor(makeUsage({ weekly: { percentUsed: 65, resetsLabel: '1d' } }))).toBe('#f9ab00');
  });

  it('is red above 80%', () => {
    expect(computeBadgeColor(makeUsage({ session: { percentUsed: 95, resetsLabel: '1h' } }))).toBe('#d93025');
  });

  it('is gray when stale, regardless of percentage', () => {
    expect(computeBadgeColor(makeUsage({ session: { percentUsed: 95, resetsLabel: '1h' }, stale: true }))).toBe(
      '#9e9e9e',
    );
  });
});

describe('computeBadgeText', () => {
  it('shows the worse of session/weekly percent', () => {
    expect(
      computeBadgeText(
        makeUsage({
          session: { percentUsed: 40, resetsLabel: '1h' },
          weekly: { percentUsed: 65, resetsLabel: '1d' },
        }),
      ),
    ).toBe('65');
  });

  it('shows -- when stale', () => {
    expect(computeBadgeText(makeUsage({ stale: true }))).toBe('--');
  });
});
