// From source/, run node qa/bloomtrail-touch.cjs [path/to/Bloomtrail.html].
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')

const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const url = pathToFileURL(process.argv[2] || 'games/bloomtrail/index.html').href
const out = '.local/bloomtrail/'
const errors = []
fs.mkdirSync(out, { recursive: true })

async function open(browser, options) {
  const page = await browser.newPage(options)
  page.on('pageerror', (err) => {
    errors.push(err.stack)
    console.error(err)
  })
  page.setDefaultTimeout(15000)
  await page.goto(url)
  await page.waitForFunction('clock > .1')
  return page
}

async function stationary(page, event, before) {
  const from = before || (await page.evaluate('point(hero.x,hero.z)'))
  const t = await page.evaluate('clock')
  await page.waitForFunction('clock > ' + (t + 0.22))
  assert.deepEqual(await page.evaluate('point(hero.x,hero.z)'), from, 'Drift after ' + event)
  assert.ok(
    await page.evaluate('!hero.moving && !hero.route.length && !hero.target'),
    'Walking after ' + event,
  )
}

async function mobile(browser) {
  const p = await open(browser, { viewport: portrait, isMobile: true, hasTouch: true })
  const session = await p.context().newCDPSession(p)
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const shot = (name) => p.screenshot({ path: out + name + '.png' })
  const zoom = () => p.evaluate('({zoom:state.zoom,scale})')
  async function rotate(viewport) {
    await p.setViewportSize(viewport)
    await p.waitForFunction('width===' + viewport.width + ' && height===' + viewport.height)
  }
  async function joystick(name) {
    const { width, height } = p.viewportSize()
    const origin = { id: 1, x: 60, y: Math.round(height * 0.84) }
    const gear = await p.locator('#gear').boundingBox()
    assert.ok(
      gear && (gear.x >= width * 0.4 || gear.y + gear.height <= height * 0.7),
      name + ' gear covers the joystick region ' + JSON.stringify(gear),
    )
    assert.ok(await p.evaluate(({ x, y }) => document.elementFromPoint(x, y).id === 'field', origin))
    const start = await p.evaluate('point(hero.x,hero.z)')
    await send('touchStart', origin)
    await send('touchMove', { ...origin, x: origin.x + 52 })
    await p.waitForFunction('hero.x > ' + (start.x + 0.9))
    assert.ok(Math.abs((await p.evaluate('hero.z')) - start.z) < 0.1)
    await shot('joystick-' + name)
    await send('touchMove', origin)
    await stationary(p, 'return to centre')
    await send('touchEnd')
    await stationary(p, 'joystick release')
    await send('touchStart', origin)
    await send('touchMove', { ...origin, x: origin.x - 52 })
    // Return near the starting point to keep the next orientation away from the lamp.
    await p.waitForFunction('hero.x < ' + (start.x + 0.1))
    await send('touchCancel')
    await stationary(p, 'joystick cancel')
  }
  async function pinch(name) {
    const { width, height } = p.viewportSize()
    const fingers = (r) =>
      [-1, 1].map((side, i) => ({
        id: i + 1,
        x: width / 2 + side * r,
        y: Math.round(height * 0.64),
      }))
    const at = await p.evaluate('point(hero.x,hero.z)')
    const initial = await zoom()
    for (const pt of fingers(68)) {
      assert.ok(await p.evaluate(({ x, y }) => document.elementFromPoint(x, y).id === 'field', pt))
    }
    // Both contacts stay down through small and large changes of separation.
    await send('touchStart', ...fingers(68))
    await send('touchMove', ...fingers(80))
    await p.waitForFunction('scale > ' + initial.scale * 1.01)
    const gentle = await zoom()
    assert.ok(gentle.zoom > initial.zoom && gentle.zoom <= 1.28, 'Pinch did not zoom in gently')
    await send('touchMove', ...fingers(150))
    await p.waitForFunction('state.zoom >= 1.27')
    assert.ok((await zoom()).zoom <= 1.28)
    await send('touchMove', ...fingers(16))
    await p.waitForFunction('state.zoom <= .79')
    assert.ok((await zoom()).zoom >= 0.78)
    await send('touchEnd')
    await stationary(p, 'two-finger release', at)
    await shot('pinch-' + name)
    return zoom()
  }

  const base = await zoom()
  await joystick('portrait')
  await rotate(landscape)
  const wide = await zoom()
  await joystick('landscape')
  await rotate(portrait)
  const saved = await pinch('portrait')
  await p.reload()
  await p.waitForFunction('clock > .1')
  assert.deepEqual(await zoom(), saved, 'Zoom lost on reload')
  await rotate(landscape)
  const rotated = await zoom()
  assert.equal(rotated.zoom, saved.zoom)
  assert.ok(
    Math.abs(rotated.scale / wide.scale - saved.scale / base.scale) < 0.01,
    'Rotation should refit the camera while preserving pinch zoom',
  )
  await pinch('landscape')
  // A single fingertip outside the stick area can still select a destination.
  const tap = await p.evaluate('screen(point(hero.x,hero.z-2))')
  const before = await p.evaluate('hero.z')
  await p.touchscreen.tap(tap.x, tap.y)
  await p.waitForFunction('hero.z < ' + (before - 1.65) + ' && !hero.route.length')
  await p.close()
}

async function desktop(browser) {
  const p = await open(browser, { viewport: { width: 1280, height: 768 } })
  // Ground presses begin walking immediately. Minor mouse jitter must not
  // change the destination, even while the camera is following the hero.
  const pt = await p.evaluate('screen(point(0,-2))')
  await p.mouse.move(pt.x, pt.y)
  await p.mouse.down()
  await p.waitForFunction('hero.z < -.35')
  await p.mouse.move(pt.x + 5, pt.y - 5)
  await p.mouse.up()
  await p.waitForFunction('hero.z < -1.7 && !hero.route.length')
  assert.ok(await p.evaluate('dist(hero,point(0,-2)) < .07'), 'Mouse jitter moved the destination')

  // Begin inside the phone thumb zone. A mouse drag still selects a world
  // position, and must never switch to relative stick movement or stop on up.
  const lower = await p.evaluate('screen(point(-1.3,1.3))')
  await p.mouse.move(lower.x, lower.y)
  await p.mouse.down()
  await p.mouse.move(lower.x + 18, lower.y)
  assert.ok(await p.evaluate('drag && !drag.active'), 'Mouse activated joystick')
  await p.mouse.up()
  await p.waitForFunction('hero.z > .95 && !hero.route.length')
  assert.ok(await p.evaluate('hero.x < -.45'), 'Rightward drag should still target the left of the player')

  // Moving the held cursor redirects an existing route before release.
  const left = await p.evaluate('screen(point(-3,-3.3))')
  await p.mouse.move(left.x, left.y)
  await p.mouse.down()
  await p.waitForFunction('hero.x < -1.7')
  const right = await p.evaluate('screen(point(2,0))')
  await p.mouse.move(right.x, right.y)
  await p.waitForFunction('hero.x > 0')
  assert.ok(await p.evaluate('drag && !drag.active'), 'Mouse steering entered stick mode')
  await p.mouse.up()
  await p.waitForFunction('!hero.route.length')
  const reset = await p.evaluate('screen(point(0,-2))')
  await p.mouse.click(reset.x, reset.y)
  await p.waitForFunction('hero.z < -1.7 && !hero.route.length')
  for (const [key, axis, sign] of [
    ['d', 'x', 1],
    ['ArrowLeft', 'x', -1],
    ['s', 'z', 1],
    ['ArrowUp', 'z', -1],
    ['a', 'x', -1],
    ['ArrowRight', 'x', 1],
    ['w', 'z', -1],
    ['ArrowDown', 'z', 1],
  ]) {
    const start = await p.evaluate('hero.' + axis)
    await p.keyboard.down(key)
    await p.waitForFunction('(hero.' + axis + ' - (' + start + ')) * ' + sign + ' > .8')
    await p.keyboard.up(key)
    await stationary(p, key + ' release')
  }
  await p.screenshot({ path: out + 'keyboard.png' })
  const fruit = await p.evaluate(`(() => {
    const item = visibleItems().find(p => p.kind === 'fruit' && p.type === 0 && p.x > 1 && p.x < 3 && p.z > 2 && p.z < 4)
    return { ...screen(item, item.y + .66), id: item.id }
  })()`)
  await p.mouse.move(fruit.x, fruit.y)
  await p.mouse.down()
  await p.mouse.move(fruit.x + 4, fruit.y + 5)
  await p.mouse.up()
  await p.waitForFunction((id) => !!state.picked[id], fruit.id)
  await p.close()
}

;(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    await mobile(browser)
    await desktop(browser)
    assert.deepEqual(errors, [])
    console.log(
      'Touch steering, tap, pinch, save, mouse press, jitter, dragging, item click and keyboard passed.',
    )
  } finally {
    await browser.close()
  }
})()
