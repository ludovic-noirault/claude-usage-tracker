# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

No implementation exists yet. The repository currently contains only the design spec at
`docs/superpowers/specs/2026-07-10-usage-widget-design.md`. There is no `package.json`, build
tooling, or test setup yet — build/lint/test commands below will need to be established when
the project is scaffolded, and this file should be updated at that point.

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
  `claude.ai/new#settings/usage` via a pure `parseUsagePage(doc): UsageData | null` function
  that never throws — it returns `null` on any unexpected structure, which is the mechanism
  that drives the stale-data state.
- **Background service worker** owns a 15-minute `chrome.alarms` timer that opens a hidden tab,
  gets parsed data from the content script via `runtime.sendMessage`, closes the tab, and
  writes to `chrome.storage.local`. The popup's "Refresh now" button triggers the exact same
  cycle on demand — the popup never scrapes or fetches independently, only reads cached storage.
- **`host_permissions` scoped to `https://claude.ai/*`** — do not broaden this.
- Options page, red-threshold notifications, and deeper DOM-change resilience are explicitly
  backlog, not MVP — don't add them unless asked.

## Development workflow

This project follows a spec → plan → implementation workflow (superpowers skills:
`brainstorming` → `writing-plans` → implementation). When extending scope beyond the current
spec, write/update a spec under `docs/superpowers/specs/` before implementing.

The DOM parser (`parseUsagePage`) is the highest-risk, most-likely-to-break part of this
project (claude.ai page markup can change). It is developed TDD-first against saved HTML
fixtures under `test/fixtures/`, including a fixture that's missing/changed fields to assert
`null` is returned rather than throwing. There are no e2e/browser-automation tests planned —
manual verification in both Chrome and Firefox is the expected check before calling a change
done.
