# Delivery Pipeline Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add browser-specific builds, automated CI, and tagged GitHub Releases with Chrome/Firefox zip assets.

**Architecture:** A pure `src/manifest.ts` module generates per-browser manifests from a shared base. `build.mjs` emits `dist/chrome/` and `dist/firefox/`. Vitest validates manifest transforms and artifact layout. GitHub Actions run the same Bun commands locally.

**Tech Stack:** TypeScript, Vitest, esbuild, Bun, GitHub Actions.

## Global Constraints

- Bun only (`bun install --frozen-lockfile`, `bun test`, `bun run typecheck`, `bun run build`).
- No extension runtime dependency additions.
- `host_permissions`: `["https://claude.ai/*"]` only.
- Tag, `package.json` version, and manifest version must match on release.

---

### Task 1: Manifest generation (TDD)

**Files:**
- Create: `src/manifest.ts`
- Test: `test/manifest.test.ts`

**Interfaces:**
- Produces: `buildChromeManifest(base)`, `buildFirefoxManifest(base)`, `GECKO_EXTENSION_ID`.

- [ ] **Step 1:** Write failing manifest tests.
- [ ] **Step 2:** Implement `src/manifest.ts`.
- [ ] **Step 3:** Run `bun test` and `bun run typecheck`.

### Task 2: Dual-target build and artifact tests

**Files:**
- Modify: `build.mjs`
- Create: `test/build-artifacts.test.ts`
- Modify: `test/smoke.test.ts` (remove trivial assertion or repurpose)

**Interfaces:**
- Consumes: `buildChromeManifest`, `buildFirefoxManifest` from Task 1.

- [ ] **Step 1:** Write failing artifact layout tests (expect `dist/chrome` and `dist/firefox`).
- [ ] **Step 2:** Update `build.mjs` to build both targets.
- [ ] **Step 3:** Run full verification suite.

### Task 3: GitHub Actions

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/release.yml`

- [ ] **Step 1:** Add CI workflow for PRs and `main`.
- [ ] **Step 2:** Add release workflow for `v*` tags with zip uploads.
- [ ] **Step 3:** Verify workflow YAML references `dist/chrome` and `dist/firefox`.
