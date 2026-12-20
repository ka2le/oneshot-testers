import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = fileURLToPath(new URL('../', import.meta.url));
const output = fileURLToPath(new URL('../../../Nearlight.html', import.meta.url));
const types = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const asData = async file => `data:${types[path.extname(file)] || 'application/octet-stream'};base64,${(await readFile(file)).toString('base64')}`;
let html = await readFile(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=["']([^"']+)["'])[^>]*>\s*<\/script>/gi)];
if (scripts.length !== 1) throw new Error('Expected exactly one external module script in index.html');
const result = await build({
  entryPoints: [path.resolve(root, scripts[0][1])], bundle: true, write: false, format: 'iife', target: 'es2022', minify: true,
  plugins: [{ name: 'inline-literal-urls', setup(plugin) {
    plugin.onLoad({ filter: /\.[cm]?js$/ }, async args => {
      let contents = await readFile(args.path, 'utf8');
      const urls = [...contents.matchAll(/new URL\(\s*(['"])(\.[^'"]+)\1\s*,\s*import\.meta\.url\s*\)/g)];
      for (const match of urls) contents = contents.replace(match[0], `new URL(${JSON.stringify(await asData(path.resolve(path.dirname(args.path), match[2])))})`);
      return { contents, loader: 'js' };
    });
  } }]
});
html = html.replace(scripts[0][0], () => `<script>${result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')}</script>`);
for (const match of [...html.matchAll(/<link\b(?=[^>]*\brel=["']stylesheet["'])(?=[^>]*\bhref=["']([^"']+)["'])[^>]*>/gi)]) {
  let css = await readFile(path.resolve(root, match[1]), 'utf8');
  for (const asset of [...css.matchAll(/url\(\s*['"]?(\.[^)'"\s]+)['"]?\s*\)/g)]) css = css.replace(asset[0], `url("${await asData(path.resolve(root, path.dirname(match[1]), asset[1]))}")`);
  html = html.replace(match[0], () => `<style>${css}</style>`);
}
await writeFile(output, html);
console.log(`Built ${output} (${Buffer.byteLength(html).toLocaleString()} bytes)`);
