const { chromium } = require('playwright')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs'),
  assert = require('node:assert/strict')
const url = pathToFileURL(resolve(process.argv[2] || 'games/thornveil/index.html')).href
const out = resolve('.local/thornveil')
fs.mkdirSync(out, { recursive: true })
async function runTests(browser, touch) {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
    isMobile: touch,
    hasTouch: touch,
  })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.stack)
    console.error(e)
  })
  page.on('requestfailed', (r) => errors.push(r.url()))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  const shot = (name) => page.screenshot({ path: out + '/' + name + (touch ? '-mobile' : '-desktop') + '.png' })
  await page.addInitScript(() => {
    // Even headless Chromium can confine the Windows desktop cursor. Count
    // requests locally and exercise the game's unlocked fallback on every load.
    window.lockRequests = 0
    Object.defineProperty(Element.prototype, 'requestPointerLock', {
      value: async () => {
        window.lockRequests++
        throw new DOMException('Pointer lock disabled in browser tests', 'NotAllowedError')
      },
    })
    window.requestAnimationFrame = (fn) => (window.next = fn)
    window.at = 10
    window.advance = (ms) => {
      do {
        const step = Math.min(ms, 60)
        window.next((window.at += step))
        ms -= step
      } while (ms > 0)
    }
  })
  await page.goto(url)
  const ev = (s) => page.evaluate(s)
  const enterGame = async () => {
    const button = page.locator('#enter')
    if (touch) await button.tap()
    else await button.click()
    assert.equal(await ev('input.touch'), touch)
    assert.equal(await ev('document.pointerLockElement'), null)
    assert.equal(await ev('window.lockRequests > 0'), !touch)
  }
  await ev('document.fonts.ready')
  assert.ok(
    await ev(
      "document.fonts.check('700 18px Cinzel') && getComputedStyle(document.querySelector('.art')).backgroundImage.startsWith('url(')",
    ),
  )
  await shot('title')
  if (touch) {
    await page.setViewportSize({ width: 844, height: 390 })
    await shot('wide')
    await page.setViewportSize({ width: 390, height: 844 })
  }
  await enterGame()
  await ev('advance(30)')
  assert.equal(await ev('mode'), 'play')
  await shot('start')
  const start = await ev('run.p.s')
  if (touch) {
    const session = await page.context().newCDPSession(page)
    const dispatch = (type, ...touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints })
    const a = { x: 54, y: 728, id: 1 },
      b = { x: 302, y: 640, id: 2 }
    await dispatch('touchStart', a, b)
    await dispatch('touchMove', { ...a, y: 658 }, { ...b, x: 320, y: 655 })
    await ev('advance(425)')
    assert.ok(await ev('stick && look && input.right===0 && input.forward>.8 && run.shot>0'))
    await shot('motion')
    await dispatch('touchEnd')
    assert.ok(await ev('!stick && !look'))
    await page.setViewportSize({ width: 844, height: 390 })
    await ev('advance(70)')
    await shot('rotated')
    await page.locator('#health').tap()
  } else {
    await page.keyboard.down('w')
    await ev('advance(435)')
    await page.keyboard.up('w')
    await shot('motion')
    await page.keyboard.press('p')
  }
  assert.equal(await ev('mode'), 'paused')
  const stopped = await ev('run.p.s')
  assert.ok(stopped > start + 1)
  await ev('advance(230)')
  assert.equal(await ev('run.p.s'), stopped)
  await shot('paused')
  if (touch) {
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('paused-portrait')
    await page.locator('#sound').tap()
    assert.equal(await page.locator('#sound').isChecked(), false)
    await page.locator('#sound').tap()
    await page.setViewportSize({ width: 844, height: 390 })
  }
  await page.locator('#sense').focus()
  await page.keyboard.press('ArrowLeft')
  assert.equal(await ev('sense.valueAsNumber'), 95)
  await page.locator('#enter').focus()
  if (touch) await page.locator('#enter').tap()
  else await page.keyboard.press('Enter')
  assert.equal(await ev('mode'), 'play')
  await ev('advance(800)')
  assert.equal(await ev('run.kills'), 1)
  await ev('run.p.hp=9;harm(run,{x:2,s:3},10);advance(600)')
  assert.equal(await ev('mode'), 'death')
  await ev('document.getElementById("enter").click();advance(70)')
  assert.ok(await ev('mode==="play" && run.p.hp===100 && run.g.i===0'))
  await ev(`run.p.s=run.g.end-.93;run.p.x=center(run.g.end);run.p.yaw=0
    run.next=run.g.packs.length;run.creatures.length=0;run.started=true;advance(40)`)
  assert.ok(await ev('run.cleared && run.g.i===0'))
  await page.keyboard.down('w')
  await ev('advance(430)')
  await page.keyboard.up('w')
  assert.ok(await ev('run.g.i===1 && run.p.hp===100'))
  await ev('checkpoint(2);advance(30)')
  await page.reload()
  assert.equal(await ev('sense.valueAsNumber'), 95)
  assert.ok(await ev('sound.checked'))
  assert.equal(await ev('progress'), 2)
  await enterGame()
  await ev('advance(30)')
  assert.equal(await ev('run.g.i'), 2)
  await ev('checkpoint(4);advance(60)')
  await shot('final')
  await ev(`run.p.s=run.g.start+18; run.p.x=center(run.p.s);run.p.y=ground(run.p.x,run.p.s)+1.61
    run.p.yaw=0;run.p.pitch=.02;run.started=true;run.creatures.length=0
    for(let i=0;i<148;i++)tick(run,1/60,input)
    advance(135)`)
  assert.ok(await ev("run.creatures.some(e=>e.kind==='druid')"))
  await shot('druid')
  await ev('run.started=true; run.next=run.g.packs.length;run.creatures.length=0; advance(2150)')
  assert.equal(await ev('mode'), 'victory')
  assert.equal(await ev('progress'), 0)
  await ev('Promise.all(document.getElementById("content").getAnimations().map(anim=>anim.finished))')
  await shot('win')
  await enterGame()
  await ev('advance(30)')
  assert.ok(await ev('mode==="play" && run.g.i===0 && run.p.hp===100'))
  await page.close()
  assert.deepEqual(errors, [])
  console.log(touch ? 'Touch, rotation' : 'Keyboard', 'pause, combat, death, retry, save, victory OK')
}
;(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
  try {
    await runTests(browser, true)
    await runTests(browser, false)
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
