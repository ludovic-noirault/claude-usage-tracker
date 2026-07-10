import * as esbuild from 'esbuild';
import { mkdirSync, copyFileSync, readFileSync, writeFileSync, readdirSync } from 'fs';
import path from 'path';
import { buildChromeManifest, buildFirefoxManifest } from './src/manifest.ts';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const BASE_MANIFEST = JSON.parse(readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));

const STATIC_FILES = ['popup.html', 'popup.css'];
const ICON_FILES = readdirSync(path.join(ROOT, 'icons')).map((file) => `icons/${file}`);
const TARGETS = [
  { dir: 'dist/chrome', manifest: buildChromeManifest(BASE_MANIFEST) },
  { dir: 'dist/firefox', manifest: buildFirefoxManifest(BASE_MANIFEST) },
];

function copyIcons(targetDir) {
  const iconsDir = path.join(targetDir, 'icons');
  mkdirSync(iconsDir, { recursive: true });

  for (const iconFile of ICON_FILES) {
    copyFileSync(path.join(ROOT, iconFile), path.join(ROOT, targetDir, iconFile));
  }
}

async function bundleTo(outdir) {
  mkdirSync(outdir, { recursive: true });

  await esbuild.build({
    entryPoints: {
      background: 'src/background.ts',
      'content-script': 'src/content-script.ts',
      popup: 'src/popup.ts',
    },
    outdir,
    bundle: true,
    format: 'iife',
    target: 'es2022',
  });
}

for (const target of TARGETS) {
  await bundleTo(target.dir);

  for (const file of STATIC_FILES) {
    copyFileSync(path.join(PUBLIC_DIR, file), path.join(ROOT, target.dir, file));
  }

  copyIcons(target.dir);

  writeFileSync(
    path.join(ROOT, target.dir, 'manifest.json'),
    `${JSON.stringify(target.manifest, null, 2)}\n`,
  );
}

console.log('Build complete: dist/chrome/, dist/firefox/');
