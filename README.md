# Claude Usage Widget

A personal browser extension (Chrome + Firefox) that shows claude.ai usage at a glance: a
color-coded toolbar badge (green/yellow/red by % used, gray when data is stale) and a popup
with the full session/weekly breakdown and reset times.

Not published or shared — a daily-driver tool for one person switching to the browser while a
Claude task runs in the background.

## Status

In active development. See:
- Design: [`docs/superpowers/specs/2026-07-10-usage-widget-design.md`](docs/superpowers/specs/2026-07-10-usage-widget-design.md)
- Implementation plan: [`docs/superpowers/plans/2026-07-10-usage-widget-v1.md`](docs/superpowers/plans/2026-07-10-usage-widget-v1.md)

## Development

Dependencies are managed with [bun](https://bun.sh).

```bash
bun install       # install dependencies
bun test          # run unit tests (vitest)
bun run typecheck # type-check with tsc
bun run build     # bundle into dist/chrome/ and dist/firefox/
```

### Loading the extension locally

**Chrome:** open `chrome://extensions`, enable Developer Mode, click "Load unpacked", select `dist/chrome/`.

**Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", select `dist/firefox/manifest.json`.

### CI and releases

- Pull requests and `main` run tests, typecheck, and build via GitHub Actions.
- Push a tag like `v0.1.0` (matching `package.json` and `manifest.json` version) to publish Chrome and Firefox zip assets on GitHub Releases.
