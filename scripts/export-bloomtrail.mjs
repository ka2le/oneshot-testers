// Bundle the game and licences for offline play without adding a second archive entry.
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const folder = resolve(import.meta.dirname, '../games/bloomtrail')
const read = (file, encoding = 'utf8') => readFile(resolve(folder, file), encoding)
const target = resolve(process.argv[2] || resolve(import.meta.dirname, '../../Bloomtrail.html'))
let html = await read('index.html')
for (const [tag, file] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g)) {
  let css = await read(file)
  for (const [url, name] of css.matchAll(/url\((vendor\/[^)]+\.woff2)\)/g)) {
    const data = await read(name, 'base64')
    css = css.replace(url, () => 'url(data:font/woff2;base64,' + data + ')')
  }
  html = html.replace(tag, () => '<style>\n' + css + '</style>')
}
for (const [tag, name] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const script = await read(name)
  html = html.replace(tag, () => '<script>\n' + script + '\n</script>')
}
for (const lib of ['Three', 'Cinzel', 'Nunito'])
  html += '\n<!-- ' + lib + '\n' + (await read('vendor/' + lib + '-LICENSE.txt')) + '\n-->\n'
if (/<script src=|<link rel="stylesheet"/.test(html)) throw Error('External asset remains')
await writeFile(target, html)
console.log('Portable game saved to', target)
