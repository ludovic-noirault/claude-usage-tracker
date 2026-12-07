# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Active development on branch `feat/usage-widget-v1`.

| Task | Status |
|------|--------|
| 1 — Scaffolding & tooling | Done |
| 2 — Types & DOM parser (TDD) | Done |
| 3 — Badge + background + manifest | Done |
| 4 — Content script | Done |
| 5 — Popup + build | Done (manual verify pending) |

Progress ledger: `.superpowers/sdd/progress.md`

## What this is

A personal, cross-browser (Chrome + Firefox) extension that shows claude.ai usage consumption
at a glance: a color-coded toolbar badge (green/yellow/red by % used, gray/dashed if stale) and
a popup with the full breakdown (session + weekly limits, reset countdowns). Not intended for
publishing/sharing.

Full architecture, data flow, error handling, and testing strategy are defined in the design
spec — read it before implementing:
`docs/superpowers/specs/2026-07-10-usage-widget-design.md`

Key architectural decisions from that spec (do not re-derive, just follow):

- **Manifest V3**, plain TypeScript (no UI framework), bundled with esbuild, using
  `webextension-polyfill` for the cross-browser `browser.*` API.
- **Data source is DOM scraping**, not a reverse-engineered API: a content script parses
  `claude.ai/settings/usage` via a pure `parseUsagePage(doc): UsageData | null` function
  that never throws — it returns `null` on any unexpected structure, which is the mechanism
  that drives the stale-data state.
- **Background service worker** owns a 15-minute `chrome.alarms` timer that opens a hidden tab,
  gets parsed data from the content script via `runtime.sendMessage`, closes the tab, and
  writes to `chrome.storage.local`. The popup's "Refresh now" button triggers the exact same
  cycle on demand — the popup never scrapes or fetches independently, only reads cached storage.
- **`host_permissions` scoped to `https://claude.ai/*`** — do not broaden this.
- Options page, red-threshold notifications, and deeper DOM-change resilience are explicitly
  backlog, not MVP — don't add them unless asked.

## Commands

Dependencies are managed with **bun** (not npm).

```bash
bun install       # install dependencies
bun run test      # run unit tests (vitest)
bun run typecheck # type-check with tsc
bun run build     # bundle the extension into dist/
```

## Project layout

```
public/
  popup.html            # popup shell (copied to dist/)
  popup.css             # popup styles (copied to dist/)
src/
  types.ts              # UsageLimit, ParsedUsage, UsageData
  parseUsagePage.ts     # pure DOM parser (unit-tested)
  badge.ts              # pure badge color/text logic (unit-tested)
  render-usage.ts       # pure popup HTML render (unit-tested)
  background.ts         # service worker: alarm, hidden tab refresh, storage
  content-script.ts     # message handler → parseUsagePage(document)
  popup.ts              # popup wiring: read storage, render, refresh button
test/
  fixtures/*.html       # parser HTML snapshots
  *.test.ts             # vitest tests
docs/superpowers/
  specs/                # design documents
  plans/                # implementation plans
```

## Development workflow

This project follows a spec → plan → implementation workflow (superpowers skills:
`brainstorming` → `writing-plans` → implementation). When extending scope beyond the current
spec, write/update a spec under `docs/superpowers/specs/` before implementing.

Implementation plan: `docs/superpowers/plans/2026-07-10-usage-widget-v1.md`

The DOM parser (`parseUsagePage`) is the highest-risk, most-likely-to-break part of this
project (claude.ai page markup can change). It is developed TDD-first against saved HTML
fixtures under `test/fixtures/`, including a fixture that's missing/changed fields to assert
`null` is returned rather than throwing. There are no e2e/browser-automation tests planned —
manual verification in both Chrome and Firefox is the expected check before calling a change
done.

## Cursor integration

See `AGENTS.md` and `.cursor/rules/` for Cursor-specific agent guidance.
