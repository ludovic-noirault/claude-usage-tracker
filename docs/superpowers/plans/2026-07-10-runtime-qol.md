# Runtime QOL Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Harden parsing and refresh behavior, polish the popup, add toolbar icons, and complete manual browser verification.

**Architecture:** New pure modules for single-flight refresh and relative timestamps. Parser wrapped in try/catch with expanded fixtures. Popup listens to storage changes and exposes open-usage action. Icons copied into both browser packages.

**Tech Stack:** TypeScript, Vitest, esbuild, Bun.

## Global Constraints

- `browser.*` only; `host_permissions`: `["https://claude.ai/*"]`.
- Background owns refresh; popup does not scrape.
- `parseUsagePage` returns `null` on any failure, never throws.

---

### Task 1: Parser hardening (TDD)

**Files:**
- Modify: `src/parseUsagePage.ts`
- Create: `test/fixtures/usage-page-logged-out.html`, `test/fixtures/usage-page-malformed.html`
- Modify: `test/parseUsagePage.test.ts`

### Task 2: Refresh coordinator (TDD)

**Files:**
- Create: `src/refresh-coordinator.ts`
- Test: `test/refresh-coordinator.test.ts`
- Modify: `src/background.ts`

### Task 3: Relative time + render updates (TDD)

**Files:**
- Create: `src/format-relative-time.ts`
- Test: `test/format-relative-time.test.ts`
- Modify: `src/render-usage.ts`, `test/render-usage.test.ts`

### Task 4: Popup polish + icons

**Files:**
- Modify: `src/popup.ts`, `popup.html`, `popup.css`
- Create: `icons/icon-16.png`, `icons/icon-32.png`, `icons/icon-48.png`, `icons/icon-128.png`
- Modify: `manifest.json`, `build.mjs`, `src/manifest.ts` tests if needed

### Task 5: Verification

- Run `bun test`, `bun run typecheck`, `bun run build`
- Document manual Chrome/Firefox verification steps in progress ledger
