# Runtime Reliability and QOL — Design

## Purpose

Improve day-to-day reliability and usability of the extension after MVP: safer parsing, no duplicate refresh tabs, clearer popup feedback, toolbar identity, and completion of manual cross-browser verification.

## Scope

### In scope

- Parser contract enforcement: top-level guard so `parseUsagePage(doc)` never throws; additional fixtures for logged-out and malformed DOM.
- Single-flight refresh coordinator in background so overlapping alarm, startup, and manual refresh share one hidden-tab cycle.
- Popup improvements:
  - relative “updated X min ago” freshness;
  - live update via `storage.onChanged` while popup is open;
  - disabled refresh button during in-flight refresh;
  - “Open Claude usage” action (opens `https://claude.ai/settings/usage` via `tabs.create`).
- Toolbar icons in both browser manifests (no new permissions).
- Manual Chrome and Firefox load-unpacked verification checklist completion.

### Out of scope

- Options page, notifications, telemetry, retry-backoff.
- Additional host permissions.
- Store publishing.

## Architecture

- New pure modules: `src/refresh-coordinator.ts`, `src/format-relative-time.ts`.
- `src/parseUsagePage.ts` gains try/catch and expanded fixtures.
- `src/background.ts` uses coordinator around `refreshUsage`.
- `src/render-usage.ts` uses relative time helper; popup footer gains open-usage control.
- `build.mjs` copies `icons/` into both dist targets; manifest base includes icon paths.

## Testing

- TDD for coordinator, relative time, parser never-throws, and new fixtures.
- Existing badge/render tests updated where copy changes.
- Manual browser verification remains required for wiring layers.

## Global constraints

- `browser.*` only; `host_permissions`: `https://claude.ai/*`.
- Background owns refresh; popup reads cache only (except opening usage page tab).
- No new runtime npm/bun dependencies for extension code.
