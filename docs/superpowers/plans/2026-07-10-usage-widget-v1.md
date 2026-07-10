# Claude Usage Widget v1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a Manifest V3 browser extension (Chrome + Firefox) that shows claude.ai usage % via a color-coded toolbar badge, with a popup showing session/weekly breakdown, backed by a DOM-scraping background refresh cycle.

**Architecture:** A background service worker runs a 15-minute alarm (and an on-demand "refresh now" message) that opens a hidden tab to the claude.ai usage page, asks an injected content script to parse it, caches the result in `chrome.storage.local`, and sets the badge. The popup only reads that cache and can trigger the same refresh cycle. All branching logic (DOM parsing, badge color, popup rendering) lives in small pure functions with no `webextension-polyfill` import, so it is unit-testable in plain Node/jsdom; the three extension entry points (`background.ts`, `content-script.ts`, `popup.ts`) are thin wiring layers verified by typecheck + manual load-unpacked testing, not unit tests.

**Tech Stack:** TypeScript, esbuild (bundler), `webextension-polyfill`, Vitest + `jsdom` (for parser fixtures), Manifest V3.

Spec reference: `docs/superpowers/specs/2026-07-10-usage-widget-design.md`

## Global Constraints

- Manifest V3, Chrome + Firefox, using `webextension-polyfill` for the `browser.*` API — never call `chrome.*` directly.
- Plain TypeScript, no UI framework. Bundled with esbuild via `build.mjs`, one IIFE bundle per entry point.
- `host_permissions` limited to `["https://claude.ai/*"]` — never widen this.
- Background alarm interval is **15 minutes** (`REFRESH_MINUTES = 15`), plus an on-demand "refresh now" message from the popup that runs the identical cycle.
- Badge thresholds: green `< 50%`, yellow `50–80%`, red `> 80%` (using the worse of session/weekly percent), gray/dashed when `stale`.
- Data source is DOM text-scraping of `claude.ai/new#settings/usage` (no reverse-engineered API). The parser works against a synthetic fixture (no real page markup was available) — flag as a known limitation to revisit once tested against the live page.
- Side-effecting entry files (`background.ts`, `content-script.ts`, `popup.ts`) contain wiring only — no unit tests. All branching logic lives in pure modules with zero `webextension-polyfill` imports (`parseUsagePage.ts`, `badge.ts`, `render-usage.ts`), each covered by Vitest.
- No retry-with-backoff, no options page, no notifications, no telemetry/analytics — those are explicit backlog, not v1.
- TDD: write the failing test first for every pure module, in the order shown in each task.

---

### Task 1: Project scaffolding & tooling

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `test/smoke.test.ts`

**Interfaces:**
- Produces: a working `npm test` and `npm run typecheck` pipeline that later tasks build on. No app code yet.

- [x] **Step 1: Initialize git**

```bash
git init
git status
```
Expected: `Initialized empty Git repository...`, and `git status` shows the existing `docs/` and `.claude/` files as untracked.

- [x] **Step 2: Create `package.json`**

```json
{
  "name": "claude-usage-browser-widget",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "node build.mjs",
    "test": "vitest run",
    "typecheck": "tsc --noEmit"
  }
}
```

- [x] **Step 3: Install dependencies**

```bash
npm install -D esbuild@0.24.0 typescript@5.6.3 vitest@2.1.4 jsdom@25.0.1 webextension-polyfill@0.12.0 @types/webextension-polyfill@0.12.1 @types/node@22.7.5
```
Expected: `package-lock.json` created, `node_modules/` populated, no errors.

- [x] **Step 4: Create `tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "lib": ["ES2022", "DOM"],
    "types": ["webextension-polyfill"],
    "noEmit": true
  },
  "include": ["src", "test"]
}
```

- [x] **Step 5: Create `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
  },
});
```

- [x] **Step 6: Create `.gitignore`**

```
node_modules/
dist/
```

- [x] **Step 7: Write the smoke test**

`test/smoke.test.ts`:
```ts
import { describe, it, expect } from 'vitest';

describe('project scaffolding', () => {
  it('runs a trivial assertion', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [x] **Step 8: Run tests and typecheck, verify both pass**

```bash
npm test
npm run typecheck
```
Expected: `npm test` shows 1 passed test. `npm run typecheck` exits with no output/errors.

- [x] **Step 9: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts .gitignore test/smoke.test.ts docs .claude
git commit -m "chore: scaffold project tooling"
```

---

### Task 2: Shared types & DOM parser (TDD)

**Files:**
- Create: `src/types.ts`
- Create: `src/parseUsagePage.ts`
- Test: `test/parseUsagePage.test.ts`
- Create: `test/fixtures/usage-page-full.html`
- Create: `test/fixtures/usage-page-missing-weekly.html`

**Interfaces:**
- Consumes: nothing (first app code).
- Produces: `UsageLimit`, `ParsedUsage`, `UsageData` (from `src/types.ts`), and `parseUsagePage(doc: Document): ParsedUsage | null` (from `src/parseUsagePage.ts`) — used by Task 3 (`badge.ts`/`background.ts`) and Task 4 (`content-script.ts`).

- [x] **Step 1: Create shared types**

`src/types.ts`:
```ts
export interface UsageLimit {
  percentUsed: number;
  resetsLabel: string;
}

export interface ParsedUsage {
  session: UsageLimit;
  weekly: UsageLimit;
}

export interface UsageData extends ParsedUsage {
  lastCheckedAt: string;
  stale: boolean;
}
```

- [x] **Step 2: Create fixtures**

`test/fixtures/usage-page-full.html`:
```html
<!DOCTYPE html>
<html>
<body>
  <div>
    <h2>Current session usage</h2>
    <p>72% used</p>
    <p>Resets in 3h 20m.</p>
  </div>
  <div>
    <h2>Current week usage</h2>
    <p>45% used</p>
    <p>Resets in 4 days.</p>
  </div>
</body>
</html>
```

`test/fixtures/usage-page-missing-weekly.html`:
```html
<!DOCTYPE html>
<html>
<body>
  <div>
    <h2>Current session usage</h2>
    <p>72% used</p>
    <p>Resets in 3h 20m.</p>
  </div>
  <div>
    <p>Sign in to view more.</p>
  </div>
</body>
</html>
```

- [x] **Step 3: Write the failing tests**

`test/parseUsagePage.test.ts`:
```ts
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
      session: { percentUsed: 72, resetsLabel: '3h 20m' },
      weekly: { percentUsed: 45, resetsLabel: '4 days' },
    });
  });

  it('returns null when the weekly section is missing', () => {
    const doc = loadFixture('usage-page-missing-weekly.html');
    const result = parseUsagePage(doc);

    expect(result).toBeNull();
  });
});
```

- [x] **Step 4: Run tests to verify they fail**

```bash
npm test
```
Expected: FAIL — `Cannot find module '../src/parseUsagePage'` (file doesn't exist yet).

- [x] **Step 5: Implement the parser**

`src/parseUsagePage.ts`:
```ts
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
```

- [x] **Step 6: Run tests to verify they pass**

```bash
npm test
npm run typecheck
```
Expected: both tests pass, typecheck clean.

- [x] **Step 7: Commit**

```bash
git add src/types.ts src/parseUsagePage.ts test/parseUsagePage.test.ts test/fixtures
git commit -m "feat: add DOM usage parser with fixture tests"
```

---

### Task 3: Badge logic, background service worker, and manifest

**Files:**
- Create: `src/badge.ts`
- Test: `test/badge.test.ts`
- Create: `src/background.ts`
- Create: `manifest.json`

**Interfaces:**
- Consumes: `UsageData` (from `src/types.ts`, Task 2).
- Produces: `computeBadgeColor(usage: UsageData): string`, `computeBadgeText(usage: UsageData): string` (from `src/badge.ts`) — used by `background.ts` and available for Task 5 if needed. `background.ts` listens for `{ type: 'refreshNow' }` runtime messages (consumed by Task 5's popup) and sends `{ type: 'checkUsage' }` messages to tabs (consumed by Task 4's content script), expecting a `ParsedUsage | null` reply.

- [ ] **Step 1: Write the failing badge tests**

`test/badge.test.ts`:
```ts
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
    expect(computeBadgeColor(makeUsage({ session: { percentUsed: 95, resetsLabel: '1h' }, stale: true }))).toBe('#9e9e9e');
  });
});

describe('computeBadgeText', () => {
  it('shows the worse of session/weekly percent', () => {
    expect(computeBadgeText(makeUsage({ session: { percentUsed: 40, resetsLabel: '1h' }, weekly: { percentUsed: 65, resetsLabel: '1d' } }))).toBe('65');
  });

  it('shows -- when stale', () => {
    expect(computeBadgeText(makeUsage({ stale: true }))).toBe('--');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test
```
Expected: FAIL — `Cannot find module '../src/badge'`.

- [ ] **Step 3: Implement badge logic**

`src/badge.ts`:
```ts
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test
npm run typecheck
```
Expected: all badge tests pass, typecheck clean.

- [ ] **Step 5: Implement the background service worker**

`src/background.ts`:
```ts
import browser from 'webextension-polyfill';
import { computeBadgeColor, computeBadgeText } from './badge';
import type { ParsedUsage, UsageData } from './types';

const USAGE_URL = 'https://claude.ai/new#settings/usage';
const ALARM_NAME = 'refresh-usage';
const REFRESH_MINUTES = 15;
const SCRAPE_TIMEOUT_MS = 10000;
const SPA_RENDER_DELAY_MS = 1500;

async function setBadge(usage: UsageData): Promise<void> {
  await browser.action.setBadgeText({ text: computeBadgeText(usage) });
  await browser.action.setBadgeBackgroundColor({ color: computeBadgeColor(usage) });
}

async function scrapeUsage(): Promise<ParsedUsage | null> {
  const tab = await browser.tabs.create({ url: USAGE_URL, active: false });
  const tabId = tab.id;
  if (tabId === undefined) return null;

  try {
    return await new Promise<ParsedUsage | null>((resolve) => {
      const timeout = setTimeout(() => resolve(null), SCRAPE_TIMEOUT_MS);

      const onUpdated = (updatedTabId: number, changeInfo: browser.Tabs.OnUpdatedChangeInfoType) => {
        if (updatedTabId !== tabId || changeInfo.status !== 'complete') return;
        browser.tabs.onUpdated.removeListener(onUpdated);

        setTimeout(async () => {
          try {
            const result = await browser.tabs.sendMessage(tabId, { type: 'checkUsage' });
            clearTimeout(timeout);
            resolve((result as ParsedUsage | null) ?? null);
          } catch {
            clearTimeout(timeout);
            resolve(null);
          }
        }, SPA_RENDER_DELAY_MS);
      };

      browser.tabs.onUpdated.addListener(onUpdated);
    });
  } finally {
    await browser.tabs.remove(tabId);
  }
}

export async function refreshUsage(): Promise<void> {
  const parsed = await scrapeUsage();
  const stored = await browser.storage.local.get('usage');
  const previous = stored.usage as UsageData | undefined;

  const usage: UsageData = parsed
    ? { ...parsed, lastCheckedAt: new Date().toISOString(), stale: false }
    : previous
      ? { ...previous, stale: true }
      : {
          session: { percentUsed: 0, resetsLabel: 'unknown' },
          weekly: { percentUsed: 0, resetsLabel: 'unknown' },
          lastCheckedAt: new Date().toISOString(),
          stale: true,
        };

  await browser.storage.local.set({ usage });
  await setBadge(usage);
}

browser.alarms.create(ALARM_NAME, { periodInMinutes: REFRESH_MINUTES });

browser.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM_NAME) void refreshUsage();
});

browser.runtime.onMessage.addListener((message) => {
  if ((message as { type?: string })?.type === 'refreshNow') {
    return refreshUsage();
  }
  return undefined;
});

void refreshUsage();
```

- [ ] **Step 6: Create the manifest**

`manifest.json`:
```json
{
  "manifest_version": 3,
  "name": "Claude Usage Widget",
  "version": "0.1.0",
  "description": "At-a-glance claude.ai usage tracking in your toolbar.",
  "permissions": ["storage", "alarms", "tabs"],
  "host_permissions": ["https://claude.ai/*"],
  "background": {
    "service_worker": "background.js",
    "scripts": ["background.js"]
  },
  "action": {
    "default_popup": "popup.html"
  },
  "content_scripts": [
    {
      "matches": ["https://claude.ai/*"],
      "js": ["content-script.js"],
      "run_at": "document_idle"
    }
  ]
}
```
Note: both `service_worker` (Chrome) and `scripts` (Firefox MV3) keys are set for cross-browser compatibility; each browser ignores the key it doesn't use.

- [ ] **Step 7: Run typecheck**

```bash
npm run typecheck
```
Expected: no errors. (`background.ts` cannot be run standalone yet — no browser runtime outside the extension — so it is verified by typecheck here and by manual load-unpacked testing in Task 5.)

- [ ] **Step 8: Commit**

```bash
git add src/badge.ts test/badge.test.ts src/background.ts manifest.json
git commit -m "feat: add badge logic and background refresh worker"
```

---

### Task 4: Content script

**Files:**
- Create: `src/content-script.ts`

**Interfaces:**
- Consumes: `parseUsagePage` (from `src/parseUsagePage.ts`, Task 2).
- Produces: a `browser.runtime.onMessage` listener that responds to `{ type: 'checkUsage' }` (sent by `background.ts` from Task 3) with `ParsedUsage | null`.

- [ ] **Step 1: Implement the content script**

`src/content-script.ts`:
```ts
import browser from 'webextension-polyfill';
import { parseUsagePage } from './parseUsagePage';
import type { ParsedUsage } from './types';

browser.runtime.onMessage.addListener((message): ParsedUsage | null | undefined => {
  if ((message as { type?: string })?.type !== 'checkUsage') return undefined;
  return parseUsagePage(document);
});
```

This file is pure wiring around the already-tested `parseUsagePage` — no new test cycle needed here (per Global Constraints); it's verified by typecheck now and manual load-unpacked testing in Task 5.

- [ ] **Step 2: Run typecheck**

```bash
npm run typecheck
```
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/content-script.ts
git commit -m "feat: add content script for usage page scraping"
```

---

### Task 5: Popup UI, build wiring, and manual verification

**Files:**
- Create: `src/render-usage.ts`
- Test: `test/render-usage.test.ts`
- Create: `src/popup.ts`
- Create: `popup.html`
- Create: `popup.css`
- Create: `build.mjs`

**Interfaces:**
- Consumes: `UsageData` (from `src/types.ts`, Task 2).
- Produces: `renderUsage(usage: UsageData): string` (pure, from `src/render-usage.ts`) consumed by `popup.ts`. Final deliverable: `npm run build` produces a loadable `dist/` extension.

- [ ] **Step 1: Write the failing render tests**

`test/render-usage.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { renderUsage } from '../src/render-usage';

describe('renderUsage', () => {
  it('renders session and weekly limits', () => {
    const html = renderUsage({
      session: { percentUsed: 72, resetsLabel: '3h 20m' },
      weekly: { percentUsed: 45, resetsLabel: '4 days' },
      lastCheckedAt: '2026-07-10T12:00:00.000Z',
      stale: false,
    });

    expect(html).toContain('Session: 72%');
    expect(html).toContain('Weekly: 45%');
    expect(html).not.toContain('Stale');
  });

  it('shows a stale note when data could not be refreshed', () => {
    const html = renderUsage({
      session: { percentUsed: 72, resetsLabel: '3h 20m' },
      weekly: { percentUsed: 45, resetsLabel: '4 days' },
      lastCheckedAt: '2026-07-10T12:00:00.000Z',
      stale: true,
    });

    expect(html).toContain('Stale');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test
```
Expected: FAIL — `Cannot find module '../src/render-usage'`.

- [ ] **Step 3: Implement the pure render function**

`src/render-usage.ts`:
```ts
import type { UsageData } from './types';

function renderLimit(label: string, percentUsed: number, resetsLabel: string): string {
  return `
    <div class="limit">
      <div class="label">${label}: ${percentUsed}%</div>
      <div>Resets ${resetsLabel}</div>
    </div>
  `;
}

export function renderUsage(usage: UsageData): string {
  const staleNote = usage.stale
    ? `<div class="stale-note">Stale — last checked ${new Date(usage.lastCheckedAt).toLocaleTimeString()}</div>`
    : '';

  return `
    ${renderLimit('Session', usage.session.percentUsed, usage.session.resetsLabel)}
    ${renderLimit('Weekly', usage.weekly.percentUsed, usage.weekly.resetsLabel)}
    ${staleNote}
  `;
}
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
npm test
npm run typecheck
```
Expected: all render tests pass, typecheck clean.

- [ ] **Step 5: Implement the popup entry point**

`src/popup.ts`:
```ts
import browser from 'webextension-polyfill';
import { renderUsage } from './render-usage';
import type { UsageData } from './types';

async function init(): Promise<void> {
  const app = document.getElementById('app');
  if (!app) return;

  const stored = await browser.storage.local.get('usage');
  const usage = stored.usage as UsageData | undefined;

  app.innerHTML = usage ? renderUsage(usage) : '<p>No data yet.</p>';

  document.getElementById('refresh')?.addEventListener('click', async () => {
    app.innerHTML = '<p>Refreshing…</p>';
    await browser.runtime.sendMessage({ type: 'refreshNow' });
    const refreshed = await browser.storage.local.get('usage');
    const refreshedUsage = refreshed.usage as UsageData | undefined;
    app.innerHTML = refreshedUsage ? renderUsage(refreshedUsage) : '<p>No data yet.</p>';
  });
}

void init();
```

- [ ] **Step 6: Create popup HTML and CSS**

`popup.html`:
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Claude Usage</title>
  <link rel="stylesheet" href="popup.css" />
</head>
<body>
  <main id="app">
    <p>Loading…</p>
  </main>
  <button id="refresh">Refresh now</button>
  <script src="popup.js"></script>
</body>
</html>
```

`popup.css`:
```css
body { font-family: system-ui, sans-serif; width: 220px; padding: 12px; }
.limit { margin-bottom: 8px; }
.limit .label { font-weight: 600; }
.stale-note { color: #9e9e9e; font-size: 12px; margin-top: 8px; }
button { width: 100%; padding: 6px; margin-top: 8px; }
```

- [ ] **Step 7: Create the build script**

`build.mjs`:
```js
import * as esbuild from 'esbuild';
import { mkdirSync, copyFileSync } from 'fs';

mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: {
    background: 'src/background.ts',
    'content-script': 'src/content-script.ts',
    popup: 'src/popup.ts',
  },
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'es2022',
});

copyFileSync('manifest.json', 'dist/manifest.json');
copyFileSync('popup.html', 'dist/popup.html');
copyFileSync('popup.css', 'dist/popup.css');

console.log('Build complete: dist/');
```

- [ ] **Step 8: Run the full build**

```bash
npm run build
```
Expected: `Build complete: dist/`, and `dist/` contains `background.js`, `content-script.js`, `popup.js`, `manifest.json`, `popup.html`, `popup.css`.

- [ ] **Step 9: Manual verification in Chrome**

1. Open `chrome://extensions`, enable Developer Mode.
2. Click "Load unpacked", select the `dist/` directory.
3. Confirm the toolbar icon appears with a badge (color depends on parse success/failure — expect gray/stale on first load since the real page markup doesn't match the synthetic fixture parser yet; this is the known limitation flagged in Global Constraints).
4. Click the icon, confirm the popup renders without throwing (check the extension's service worker console via "Inspect views" for errors).
5. Click "Refresh now", confirm a new hidden tab briefly opens to the usage page and closes.

- [ ] **Step 10: Manual verification in Firefox**

1. Open `about:debugging#/runtime/this-firefox`.
2. Click "Load Temporary Add-on", select `dist/manifest.json`.
3. Repeat the same checks as Step 9.

- [ ] **Step 11: Commit**

```bash
git add src/render-usage.ts test/render-usage.test.ts src/popup.ts popup.html popup.css build.mjs
git commit -m "feat: add popup UI and build pipeline"
```

---

## Known limitation to flag in the PR description

The DOM parser (`src/parseUsagePage.ts`) targets a synthetic fixture, not the real `claude.ai/new#settings/usage` markup — no authenticated fetch of the real page was available while planning. Expect the badge to show "stale" against the real page until someone captures a real HTML sample and adjusts the parser's regex/keyword matching accordingly. This is a known, called-out gap, not an oversight.
