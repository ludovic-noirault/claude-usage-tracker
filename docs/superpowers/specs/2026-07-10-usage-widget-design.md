# Claude Usage Browser Widget — Design

## Purpose

A daily-driver browser extension that shows, at a glance, the user's claude.ai usage consumption (percentage of limit used) and when the usage window resets. Solves the problem of having to manually navigate to `claude.ai/new#settings/usage` to check remaining quota while switching to the browser during a background Claude task.

Personal tool, not intended for publishing/sharing at this stage.

## Scope (MVP)

- Chrome + Firefox (Manifest V3, `webextension-polyfill` for cross-browser `browser.*` API).
- Plain TypeScript, no UI framework, bundled with esbuild.
- Toolbar icon with color-coded badge (green/yellow/red) for at-a-glance status.
- Popup with full breakdown (session + weekly limits, reset countdowns) on click.
- Data sourced by scraping the DOM of `claude.ai/new#settings/usage` (no reverse-engineered API), since no public API is required and DOM scraping is simpler/more robust to auth.
- Manual "Refresh now" button in the popup.
- Stale-data guard: badge/popup indicate when cached data could not be refreshed.
- Scoped permissions: `host_permissions` limited to `https://claude.ai/*`, no `<all_urls>`.
- Fixture-based unit tests for the DOM parser (highest-risk, most-likely-to-break part).

### Backlog (not in MVP)

- Options page (configurable refresh interval, badge thresholds).
- System notification when usage first crosses the red threshold.
- Deeper resilience/telemetry around DOM-change detection beyond returning `null` on parse failure.

## Architecture

- **Background service worker** (`src/background.ts`): owns a `chrome.alarms` timer firing every **15 minutes**. On each tick (or on a "refresh now" message from the popup), it opens a hidden/background tab to the usage settings page, waits for the content script to report parsed data (or failure) via `runtime.sendMessage`, then closes the tab. Writes the result to `chrome.storage.local` and updates the badge color/text from the cached percentage.
- **Content script** (`src/content-script.ts`): injected only on the usage settings route. Runs a pure function `parseUsagePage(doc): UsageData | null` against the live DOM and sends the result back. Never throws — returns `null` on any missing/unexpected structure.
- **Popup** (`src/popup.ts` + `popup.html`): reads the cached `UsageData` from `chrome.storage.local` on open and renders it (no independent fetch). Includes a "Refresh now" button that messages the background worker to run the same hidden-tab refresh cycle immediately (and resets the 15-min alarm).
- **Shared types** (`src/types.ts`): `UsageData` shape — session %, weekly %, reset timestamps, `lastCheckedAt`, `stale: boolean`.

## Data flow

1. Alarm fires (15 min) or user clicks "Refresh now" → background creates a hidden tab to the usage page.
2. Content script loads, runs `parseUsagePage(document)`, sends `{data}` or `{error}` back; the tab is closed either way. A ~10s timeout guards against a hung/redirected page (e.g. logged-out state).
3. Background writes the result to `chrome.storage.local`:
   - Success → fresh `UsageData`, badge color derived from thresholds.
   - Failure → last known data is kept but marked `stale: true`; badge shows a distinct gray/dashed state.
4. Popup only reads from storage and triggers the same refresh flow as the alarm — it does no scraping of its own.

## Error handling

- Scrape failure (missing DOM fields, logged out, page redesign) → `parseUsagePage` returns `null`, never throws. Cache is marked `stale`; popup shows last-known numbers with a "stale — last checked HH:MM" note; badge reflects the stale state.
- Hidden tab fails to load or times out → background force-closes it after the timeout and applies the same stale handling.
- No retry-with-backoff for MVP: the next alarm tick (15 min) or a manual refresh naturally retries.

## Badge thresholds

- Green: usage < 50%
- Yellow: usage 50–80%
- Red: usage > 80%
- Gray/dashed: stale (last refresh failed)

## Testing

- Unit tests (Vitest) for `parseUsagePage` against saved HTML fixtures (`test/fixtures/*.html`), including a fixture with missing/changed fields to assert it returns `null` (triggering the stale path) instead of throwing. This is where nearly all real risk lives — the extension plumbing itself is simple.
- No e2e/browser-automation tests for MVP; manual verification in Chrome and Firefox before considering a change done (per the project's `verify` skill).

## Development practices

- Spec-driven flow via superpowers (this document) → `writing-plans` → implementation, per the project's established skill workflow.
- TDD for the parser: write fixture-based tests first, then `parseUsagePage` to satisfy them.
- Small, focused commits; no unrelated refactors mixed into feature work.
