import { describe, it, expect } from 'vitest';
import { formatRelativeTime } from '../src/format-relative-time';

describe('formatRelativeTime', () => {
  const now = new Date('2026-07-10T12:30:00.000Z');

  it('returns just now for sub-minute deltas', () => {
    expect(formatRelativeTime('2026-07-10T12:29:40.000Z', now)).toBe('just now');
  });

  it('returns minutes for sub-hour deltas', () => {
    expect(formatRelativeTime('2026-07-10T12:10:00.000Z', now)).toBe('20 min ago');
  });

  it('returns hours for sub-day deltas', () => {
    expect(formatRelativeTime('2026-07-10T09:30:00.000Z', now)).toBe('3 hr ago');
  });

  it('returns days for longer deltas', () => {
    expect(formatRelativeTime('2026-07-08T12:30:00.000Z', now)).toBe('2 days ago');
  });
});
