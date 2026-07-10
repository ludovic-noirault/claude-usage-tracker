import { describe, it, expect, beforeAll } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFileSync } from 'child_process';
import { GECKO_EXTENSION_ID } from '../src/manifest';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const REQUIRED_FILES = [
  'background.js',
  'content-script.js',
  'popup.js',
  'popup.html',
  'popup.css',
  'manifest.json',
  'icons/icon-16.png',
  'icons/icon-32.png',
  'icons/icon-48.png',
  'icons/icon-128.png',
];

function readManifest(target: 'chrome' | 'firefox') {
  const manifestPath = path.join(root, 'dist', target, 'manifest.json');
  return JSON.parse(readFileSync(manifestPath, 'utf8'));
}

describe('build artifacts', () => {
  beforeAll(() => {
    execFileSync('bun', ['run', 'build'], { cwd: root, stdio: 'pipe' });
  });

  for (const target of ['chrome', 'firefox'] as const) {
    it(`produces required files in dist/${target}`, () => {
      for (const file of REQUIRED_FILES) {
        expect(existsSync(path.join(root, 'dist', target, file))).toBe(true);
      }
    });
  }

  it('writes a Chrome manifest with service_worker only', () => {
    const manifest = readManifest('chrome');

    expect(manifest.background).toEqual({ service_worker: 'background.js' });
    expect(manifest.background.scripts).toBeUndefined();
    expect(manifest.browser_specific_settings).toBeUndefined();
    expect(manifest.host_permissions).toEqual(['https://claude.ai/*']);
  });

  it('writes a Firefox manifest with scripts and gecko id', () => {
    const manifest = readManifest('firefox');

    expect(manifest.background).toEqual({ scripts: ['background.js'] });
    expect(manifest.background.service_worker).toBeUndefined();
    expect(manifest.browser_specific_settings).toEqual({
      gecko: { id: GECKO_EXTENSION_ID },
    });
  });
});
