import * as esbuild from 'esbuild';
import { mkdirSync, copyFileSync } from 'fs';

mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: {
    background: 'src/background.ts',
    'content-script': 'src/content-script.ts',
    popup: 'src/popup.ts',
  },
  outdir: 'dist',
  bundle: true,
  format: 'iife',
  target: 'es2022',
});

copyFileSync('manifest.json', 'dist/manifest.json');
copyFileSync('popup.html', 'dist/popup.html');
copyFileSync('popup.css', 'dist/popup.css');

console.log('Build complete: dist/');
