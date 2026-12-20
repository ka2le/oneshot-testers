// Bundles the game into one self-contained HTML file next to the other
// OneShot builds: OneShot/Nearlight-Pulse-FreeFlight.html. Set NEARLIGHT_OUT to write
// somewhere else.
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = process.env.NEARLIGHT_OUT
  ? path.resolve(process.env.NEARLIGHT_OUT)
  : fileURLToPath(new URL('../../../Nearlight-Pulse-FreeFlight.html', import.meta.url));
let html = await readFile(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>\s*<\/script>/gi)];
if (scripts.length !== 1) throw new Error('Expected exactly one external module script in index.html');
const result = await build({
  entryPoints: [path.resolve(root, scripts[0][1])], bundle: true, write: false, format: 'iife', target: 'es2022', minify: true,
});
html = html.replace(scripts[0][0], () => `<script>${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
for (const match of [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi)]) {
  const css = await readFile(path.resolve(root, match[1]), 'utf8');
  html = html.replace(match[0], () => `<style>${css}</style>`);
}
await writeFile(output, html);
console.log(`Built ${output} (${Buffer.byteLength(html).toLocaleString()} bytes)`);
