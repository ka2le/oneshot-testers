import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
const root = resolve(import.meta.dirname, '../games/thornveil')
const target = resolve(process.argv[2] || resolve(root, '../../../Thornveil.html'))
const read = (file) => readFile(resolve(root, file), 'utf8')
let html = await read('index.html'),
  css = await read('style.css')
for (const [file, mime] of [
  ['veil.png', 'image/png'],
  ['cinzel-latin-700-normal.woff2', 'font/woff2'],
]) {
  const b64 = await readFile(resolve(root, file), 'base64')
  if (!css.includes('url(' + file + ')')) throw Error('Missing style reference for ' + file)
  css = css.replaceAll('url(' + file + ')', () => 'url(data:' + mime + ';base64,' + b64 + ')')
}
html = html.replace('<link rel="stylesheet" href="style.css">', () => '<style>\n' + css + '\n</style>')
for (const [tag, file] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const js = await read(file)
  html = html.replace(tag, () => '<script>\n' + js + '\n</script>')
}
for (const lib of ['Three', 'Cinzel'])
  html += '\n<!-- ' + lib + '\n' + (await read(lib + '-LICENSE.txt')) + '\n-->\n'
if (/<script src=|<link rel="stylesheet"/.test(html)) throw Error('Missing asset')
await writeFile(target, html)
console.log('Exported', target)
