# Delivery Pipeline — Design

## Purpose

Automate quality checks and produce installable Chrome and Firefox extension packages from every merge to `main`, with versioned GitHub Release assets on `v*` tags.

## Scope

### In scope

- GitHub Actions CI on pull requests and pushes to `main`: frozen Bun install, `bun test`, `bun run typecheck`, `bun run build`, artifact assertions.
- GitHub Actions release workflow on `v*` tags: same quality gates, version consistency check, Chrome and Firefox zip assets attached to the GitHub Release.
- Browser-specific manifest generation from one canonical base manifest:
  - Chrome: `background.service_worker` only.
  - Firefox: `background.scripts` only plus stable `browser_specific_settings.gecko.id`.
- Deterministic `dist/chrome/` and `dist/firefox/` output directories.
- Unit tests for manifest generation and post-build artifact validation.

### Out of scope

- Chrome Web Store or Firefox Add-ons publishing.
- Lint/format tooling beyond existing TypeScript strict mode.
- Shared polyfill bundle optimization.
- OpenSpec introduction (Superpowers specs remain the workflow).

## Architecture

- Pure module `src/manifest.ts` transforms a base manifest object into browser-specific manifests.
- `build.mjs` bundles entry points into both output directories, writes browser manifests, copies static assets.
- `test/manifest.test.ts` and `test/build-artifacts.test.ts` validate generation logic and expected `dist/` layout.
- `.github/workflows/ci.yml` runs the verification pipeline.
- `.github/workflows/release.yml` creates a release and uploads zip archives.

## Global constraints

- Bun is the package manager (`bun install --frozen-lockfile`).
- No new runtime dependencies for the extension.
- `host_permissions` remain `["https://claude.ai/*"]`.
- Version in `package.json`, base `manifest.json`, and release tag must match.

## Testing

- TDD for `buildChromeManifest` / `buildFirefoxManifest`.
- Post-build artifact test asserts required files and manifest shape per browser target.
- CI is the acceptance path for the delivery pipeline.
