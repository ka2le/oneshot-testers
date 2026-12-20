// Run from source/. An optional path selects the single-file export.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')

async function test(browser) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const failures = []
  page.on('pageerror', (e) => failures.push(e.stack))
  const ev = (s) => page.evaluate(s)
  // Keep the frame boundary explicit so a complete tap can fit between two frames.
  await page.addInitScript(() => {
    let next,
      now = 100
    window.requestAnimationFrame = (fn) => {
      next = fn
    }
    window.advance = (ms) => {
      do {
        const dt = Math.min(50, ms)
        now += dt
        next(now)
        ms -= dt
      } while (ms > 0)
    }
  })
  await page.goto(pathToFileURL(process.argv[2] || 'games/bloomfall/index.html').href)
  await ev('state.sound = false; advance(0)')
  const down = (key) => page.keyboard.down(key)
  const up = (key) => page.keyboard.up(key)
  const reset = () => ev('clearInput(); hero = place(world.home, 0); state.friends = []; resetCamera()')
  async function check(ms, condition, label) {
    const ok = await ev('advance(' + ms + '); ' + condition)
    if (!ok) {
      const { x, vx, vy } = await ev('({x: hero.x, vx: hero.vx, vy: hero.vy})')
      failures.push(label + ' (x=' + x.toFixed(2) + ', vx=' + vx.toFixed(2) + ', vy=' + vy.toFixed(2) + ')')
    }
  }

  await reset()
  await down('KeyD')
  await down('Space')
  await check(90, 'hero.vx > 0 && hero.vy > 0', 'move and jump together')
  await down('ArrowLeft')
  await down('KeyD') // Repeat from the first key must not reclaim direction.
  await check(100, 'hero.vx < 0 && hero.vy > 0', 'newest direction wins in midair')
  await up('ArrowLeft')
  await up('Space')
  await check(
    100,
    'hero.vx > 0 && !held()',
    'resume the original direction after releasing the other two keys',
  )
  await up('KeyD')

  await reset()
  await down('ArrowLeft')
  await down('Space')
  await up('Space')
  await up('ArrowLeft')
  await check(20, 'hero.x < 0 && hero.vy > 0', 'direction and jump tapped between frames')
  await check(160, 'hero.vx === 0 && !held()', 'quick tap does not latch')

  await reset()
  await ev('state.friends = [0, 1, 2]')
  await down('ArrowUp')
  await check(210, 'hero.vy > 0 && hero.extra', 'first jump preserves wings')
  await down('Space')
  await check(30, '!hero.extra && hero.vy > 10', 'second jump binding while first is held')
  await up('ArrowUp')
  await check(20, 'held()', 'release of first jump binding leaves second held')
  await up('Space')

  await reset()
  await down('KeyA')
  await down('KeyW')
  await check(80, 'hero.vx < 0 && hero.vy > 0', 'left and jump before resize')
  await ev("window.dispatchEvent(new Event('resize'))")
  await check(130, 'hero.vx < 0 && held()', 'viewport resize preserves both keys')
  await ev("window.dispatchEvent(new Event('blur'))")
  await check(160, 'hero.vx === 0 && !held()', 'focus loss clears both keys')
  await up('KeyA')
  await up('KeyW')

  const session = await page.context().newCDPSession(page)
  const point = (id, x) => ({ id, x, y: 680, radiusX: 6, radiusY: 6 })
  const touch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
  const start = point(7, 75),
    move = point(7, 132),
    jump = point(12, 315)
  // End just the named contact, leaving the other thumb down.
  await reset()
  await touch('touchStart', start)
  await touch('touchMove', move)
  await touch('touchStart', move, jump)
  await touch('touchEnd', jump)
  await check(80, 'hero.vx > 0 && hero.vy > 0 && !held()', 'tap jump while holding steering')
  await touch('touchEnd', move)
  await check(150, 'hero.vx === 0', 'lift steering after the jump thumb')

  await reset()
  await touch('touchStart', jump)
  await touch('touchStart', jump, start)
  await touch('touchMove', jump, move)
  await check(80, 'hero.vx > 0 && held() && hero.vy > 0', 'jump thumb first, steer second')
  await touch('touchEnd', move)
  await check(150, 'hero.vx === 0 && held() && hero.vy > 0', 'lift steering without releasing jump')
  await touch('touchEnd', jump)

  await reset()
  await touch('touchStart', start, jump)
  await touch('touchMove', move, jump)
  await check(80, 'hero.vx > 0 && hero.vy > 0', 'simultaneous two-finger contact')
  await touch('touchCancel')
  await check(150, 'hero.vx === 0 && !held()', 'touch cancellation releases both controls')
  assert.deepEqual(failures, [])
  console.log(
    'Keyboard overlap, between-frame taps, jump bindings, resize, independent thumbs and cancellation passed.',
  )
}

;(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    await test(browser)
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
