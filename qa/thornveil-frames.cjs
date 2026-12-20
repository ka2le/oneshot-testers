// Usage from source: node qa/thornveil-frames.cjs ../Thornveil.html
// Uses a real animation clock. Do not equate browser emulation with phone GPU results.
const { chromium } = require('playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const assert = require('node:assert/strict')
async function benchmark(browser, file) {
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    // Measure submitted work in both the world and first-person render passes.
    const proto = WebGL2RenderingContext.prototype
    window.stats = { triangles: 0, calls: 0 }
    for (const name of ['drawElements', 'drawArrays', 'drawArraysInstanced', 'drawElementsInstanced']) {
      const method = proto[name]
      proto[name] = function (...args) {
        stats.calls++
        const instances = name.endsWith('Instanced') ? args[args.length - 1] : 1
        if (args[0] === 4) stats.triangles += (args[name.includes('Elements') ? 1 : 2] * instances) / 3
        return method.apply(this, args)
      }
    }
  })
  await page.goto(pathToFileURL(resolve(file)).href)
  await page.locator('#enter').tap()
  const readings = await page.evaluate(async () => {
    const gl = canvas.getContext('webgl2')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    const driver = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'Unknown'
    const samples = []
    for (let i = 0; i < 60; i++) {
      if (i === 2) keys.add('KeyW')
      if (i === 17) keys.delete('KeyW')
      if (i === 28) keys.add('KeyA')
      if (i === 39) keys.delete('KeyA')
      const t = await new Promise((resolve) => requestAnimationFrame(resolve))
      samples.push({ t, calls: stats.calls, triangles: stats.triangles })
      stats.calls = stats.triangles = 0
    }
    return { driver, samples, progress: run.p.s, pixels: canvas.width * canvas.height }
  })
  await page.close()
  assert.deepEqual(errors, [])
  const { samples, driver, progress, pixels } = readings
  assert.ok(progress > 3.1)
  assert.ok(samples.slice(-5).every((s) => s.calls > 2))
  const ms = samples
    .map((s, i) => s.t - (samples[i - 1]?.t || 0))
    .slice(5)
    .sort((a, b) => a - b)
  const median = ms[Math.floor(ms.length * 0.5)],
    p90 = ms[Math.floor(ms.length * 0.9)]
  const mean = (key) => Math.round(samples.slice(5).reduce((a, s) => a + s[key], 0) / ms.length)
  console.log(file, driver)
  console.log(
    JSON.stringify({
      medianMs: +median.toFixed(1),
      p90Ms: +p90.toFixed(1),
      meanCalls: mean('calls'),
      meanTriangles: mean('triangles'),
      pixels,
    }),
  )
}
;(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    const files = process.argv.slice(2)
    if (!files.length) files.push('games/thornveil/index.html')
    for (const file of files) await benchmark(browser, file)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
