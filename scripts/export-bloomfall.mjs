// Inline shared Bloomtrail assets and licences into one file for offline play.
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

const folder = resolve(import.meta.dirname, '../games/bloomfall')
const target = resolve(process.argv[2] || resolve(folder, '../../../Bloomfall.html'))
let html = await readFile(resolve(folder, 'index.html'), 'utf8')
for (const [tag, file] of html.matchAll(/<link rel="stylesheet" href="([^"]+)"\s*\/?>/g)) {
  const path = resolve(folder, file)
  let css = await readFile(path, 'utf8')
  for (const [url, font] of css.matchAll(/url\((vendor\/[^)]+\.woff2)\)/g)) {
    const data = await readFile(resolve(dirname(path), font), 'base64')
    css = css.replace(url, () => 'url(data:font/woff2;base64,' + data + ')')
  }
  html = html.replace(tag, () => '<style>\n' + css + '</style>')
}
for (const [tag, file] of html.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  const js = await readFile(resolve(folder, file), 'utf8')
  html = html.replace(tag, () => '<script>\n' + js + '\n</script>')
}
for (const lib of ['Three', 'Cinzel', 'Nunito']) {
  const path = resolve(folder, '../bloomtrail/vendor/' + lib + '-LICENSE.txt')
  html += '\n<!-- ' + lib + '\n' + (await readFile(path, 'utf8')) + '\n-->\n'
}
if (/<script src=|<link rel="stylesheet"|url\(vendor\//.test(html)) throw Error('External asset remains')
await writeFile(target, html)
console.log('Portable game saved to', target)
