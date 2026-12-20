// Run from source/. An optional path selects the single-file export.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const assert = require('node:assert/strict')

async function test(browser, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1280, height: 768 },
    hasTouch: touch,
    isMobile: touch,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('requestfailed', (r) => errors.push(r.url()))
  const ev = (s) => page.evaluate(s)
  const shot = (label) => page.screenshot({ path: '.local/bloomfall/' + label + '.png' })
  // Fix only frame timing, leaving real browser input, multitouch, rendering,
  // collision detection, progression and storage in the production game.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (fn) => {
      window.renderNext = fn
    }
    window.advance = (ms) => {
      if (!window.frameTime) {
        window.frameTime = 100
        renderNext(frameTime)
      }
      while (ms > 0) {
        const step = Math.min(50, ms)
        window.frameTime += step
        renderNext(frameTime)
        ms -= step
      }
    }
  })
  await page.goto(pathToFileURL(process.argv[2] || 'games/bloomfall/index.html').href)
  const advance = (ms) => ev('advance(' + ms + ')')
  await advance(50)
  await ev('document.fonts.ready')
  await shot(touch ? 'phone' : 'court')
  assert.equal(await ev('hero.floor.id'), 0)
  const original = await ev('state.seed')
  const session = await page.context().newCDPSession(page)
  const point = (id, x) => ({ id, x, y: 680, radiusX: 6, radiusY: 6 })
  const left = point(1, 120),
    right = point(2, 315)
  const send = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const down = (k) => page.keyboard.down(k)
  const up = (k) => page.keyboard.up(k)
  if (touch) {
    await send('touchStart', point(1, 71))
    await send('touchMove', left)
  } else await down('d')
  await advance(350)
  assert.ok(await ev('hero.x > 2.85 && hero.x < 3.3'), 'steering')
  if (touch) await send('touchStart', left, right)
  else await down('Space')
  await advance(350)
  assert.ok(await ev('hero.y>2.65 && hero.x>6.1'), 'steer during jump')
  await advance(330)
  if (touch) await send('touchEnd')
  else {
    await up('d')
    await up('Space')
  }
  await advance(300)
  assert.ok(await ev('collected(0) && hero.floor?.kind === "berry"'), 'first pickup')
  await shot(touch ? 'fruit-touch' : 'fruit')
  if (touch) {
    await page.setViewportSize({ width: 844, height: 390 })
    await ev('resize()')
    await advance(100)
    await shot('landscape')
    assert.ok(await ev('collected(0) && width===844 && hero.floor.id===1'))
    await page.setViewportSize({ width: 390, height: 844 })
    await ev('resize()')
    await send('touchStart', point(3, 153))
    await send('touchMove', point(3, 88))
    await advance(60)
    await send('touchStart', point(3, 88), right)
  } else {
    await down('ArrowLeft')
    await advance(60)
    await down('ArrowUp')
  }
  await advance(715)
  if (touch) await send('touchEnd')
  else {
    await up('ArrowUp')
    await up('ArrowLeft')
  }
  await advance(310)
  assert.ok(await ev('befriended(0) && hero.floor === world.home'), 'first feeding')
  await shot(touch ? 'fed-touch' : 'fed')
  if (touch) {
    await send('touchStart', left)
    await send('touchMove', point(1, 164))
    await send('touchCancel')
    assert.ok(await ev('!axis && !held() && !stick'))
    await send('touchStart', right)
    await advance(75)
    assert.ok(await ev('hero.vy > 0'))
    await send('touchEnd')
    await advance(600)
    await send('touchStart', left)
    await send('touchMove', { ...left, y: 755 })
    await advance(45)
    await send('touchEnd')
  } else await page.keyboard.press('ArrowDown')
  await advance(450)
  assert.ok(await ev('hero.y < -1 && hero.floor?.below && befriended(0)'), 'drop to lower gallery')
  await shot(touch ? 'gallery-touch' : 'gallery')
  if (touch) await send('touchStart', right)
  else await down('Space')
  await advance(900)
  if (touch) await send('touchEnd')
  else await up('Space')
  assert.ok(await ev('hero.floor===world.home'), 'jump back through the bridge')
  if (!touch) {
    await ev('state.at=world.harvest[1].fork.id;state.x=world.harvest[1].fork.x;restore();resetCamera()')
    await shot('drawbridge')
    await down('KeyD')
    await advance(725)
    assert.ok(await ev('lost>0'), 'fall into lava')
    await up('KeyD')
    await advance(400)
    assert.ok(await ev('hero.floor===world.harvest[1].fork && befriended(0)'), 'recover with progress')
    await ev('travel(0)')
  }
  if (touch)
    await page.touchscreen.tap(
      ...(await ev(
        '(()=>{let r=$("#map").getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()',
      )),
    )
  else await page.keyboard.press('m')
  assert.ok(await ev('paused && dialog.open'))
  await shot(touch ? 'map-phone' : 'map')
  await page.keyboard.press('Escape')
  await advance(80)
  assert.ok(await ev('!paused'))
  await page.reload()
  await advance(75)
  assert.ok(await ev('befriended(0) && state.seed===' + original))
  if (!touch) {
    await page.keyboard.press('Escape')
    await ev('document.querySelector("[data-do=new]").click()')
    await ev('document.querySelector("[data-do=replace]").click()')
    await advance(100)
    assert.ok(await ev('!state.friends.length && state.seed!==' + original))
  }
  assert.deepEqual(errors, [])
  await page.close()
}
;(async () => {
  fs.mkdirSync('.local/bloomfall', { recursive: true })
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    await test(browser, false)
    await test(browser, true)
    console.log('Keyboard, multitouch, rotation, pickup, feeding, death, map, save and regeneration passed.')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
