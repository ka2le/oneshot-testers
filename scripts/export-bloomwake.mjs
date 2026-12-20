// Create a portable copy outside games/ so the archive lists just one build.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const folder = resolve(import.meta.dirname, '../games/bloomwake')
const read = (file, encoding = 'utf8') => readFile(resolve(folder, file), encoding)
const target = resolve(process.argv[2] || '.local/Bloomwake.html')
let html = await read('index.html')
let css = await read('style.css')
for (const [pattern, name] of css.matchAll(/url\((vendor\/[^)]+\.woff2)\)/g)) {
  const data = await read(name, 'base64')
  css = css.replace(pattern, () => 'url(data:font/woff2;base64,' + data + ')')
}
html = html.replace(/<link rel="stylesheet" href="style.css"\s*\/?>/, () => '<style>\n' + css + '</style>')
for (const [tag, name] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const source = await read(name)
  html = html.replace(tag, () => '<script>\n' + source + '\n</script>')
}
for (const lib of ['Three', 'Cinzel', 'Nunito']) {
  const license = await read('vendor/' + lib + '-LICENSE.txt')
  html += '\n<!-- ' + lib + '\n' + license + '\n-->\n'
}
if (html.includes('script src=') || html.includes('href="style.css"')) throw Error('External asset remains')
await writeFile(target, html)
console.log('Portable game saved to', target)
