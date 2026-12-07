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
bun run test      # run unit tests (vitest)
bun run typecheck # type-check with tsc
bun run build     # bundle into dist/chrome/ and dist/firefox/
```

### Installing in your browser

The extension is not on the Chrome Web Store or Firefox Add-ons, so it installs in developer
mode only. You need to be signed in to claude.ai in the same browser for the refresh to work.

Get the files one of two ways:

- **From a release:** download `claude-usage-chrome-<version>.zip` (or the Firefox zip) from
  GitHub Releases and unzip it into a folder you will keep.
- **From source:** run `bun install && bun run build`, then use `dist/chrome/` or `dist/firefox/`.

**Chromium-based browsers (Chrome, Helium, Brave, Edge):**

1. Open `chrome://extensions` (`edge://extensions` in Edge).
2. Turn on Developer mode.
3. Click "Load unpacked" and select the folder holding `manifest.json`.
4. Pin the extension to the toolbar to see the badge.

The browser loads the folder in place: deleting or moving it breaks the extension. After a
rebuild or a newer release in the same folder, click the reload button on the extension's card.

**Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", and
select `manifest.json` in the Firefox folder. Firefox removes temporary add-ons on restart, so
repeat this after each restart.

### CI and releases

- Pull requests and `main` run tests, typecheck, and build via GitHub Actions.
- Push a tag like `v0.1.0` (matching `package.json` and `manifest.json` version) to publish Chrome and Firefox zip assets on GitHub Releases.
