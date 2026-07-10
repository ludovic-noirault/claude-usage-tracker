import { describe, it, expect } from 'vitest';
import { JSDOM } from 'jsdom';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { parseUsagePage } from '../src/parseUsagePage';

const dirname = path.dirname(fileURLToPath(import.meta.url));

function loadFixture(name: string): Document {
  const html = readFileSync(path.join(dirname, 'fixtures', name), 'utf8');
  return new JSDOM(html).window.document;
}

describe('parseUsagePage', () => {
  it('extracts session and weekly usage from a full page', () => {
    const doc = loadFixture('usage-page-full.html');
    const result = parseUsagePage(doc);

    expect(result).toEqual({
      session: { percentUsed: 72, resetsLabel: '3 hr 20 min' },
      weekly: { percentUsed: 45, resetsLabel: 'Tuesday' },
    });
  });

  it('returns null when the All models weekly section is missing', () => {
    const doc = loadFixture('usage-page-missing-weekly.html');
    const result = parseUsagePage(doc);

    expect(result).toBeNull();
  });

  it('returns null on a logged-out page', () => {
    const doc = loadFixture('usage-page-logged-out.html');
    expect(parseUsagePage(doc)).toBeNull();
  });

  it('returns null when session percent is malformed', () => {
    const doc = loadFixture('usage-page-malformed.html');
    expect(parseUsagePage(doc)).toBeNull();
  });

  it('never throws on unexpected document input', () => {
    const brokenDoc = {
      body: {
        get innerText() {
          throw new Error('DOM failure');
        },
      },
    } as unknown as Document;

    expect(() => parseUsagePage(brokenDoc)).not.toThrow();
    expect(parseUsagePage(brokenDoc)).toBeNull();
  });
});
