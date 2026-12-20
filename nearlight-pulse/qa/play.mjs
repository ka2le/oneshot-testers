// Plays the built game in a headless browser with a simulated player and
// saves screenshots to qa/out/. Needs Playwright with Chromium installed
// (the OneShot source checkout has it); set CHROME to use another binary.
//
//   node qa/play.mjs                 menu, then plays Lantern Drift
//   SONG=4 BIAS=-15 SPREAD=30 node qa/play.mjs
//   W=390 H=844 node qa/play.mjs     phone-sized portrait
//
// The page is opened with #qa, which exposes a read-only view of the run.
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const { chromium } = await import('playwright').catch(() => import('playwright-core'));
const out = fileURLToPath(new URL('./out/', import.meta.url));
mkdirSync(out, { recursive: true });
const target = process.env.NEARLIGHT_URL
  ?? pathToFileURL(fileURLToPath(new URL('../../../Nearlight-Pulse.html', import.meta.url))).href;
const song = Number(process.env.SONG || 0);
const seconds = Number(process.env.SECONDS || 30);
const timing = { bias: Number(process.env.BIAS || 0), spread: Number(process.env.SPREAD || 25), miss: Number(process.env.MISS || 0.03) };

const browser = await chromium.launch({
  headless: true, executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: Number(process.env.W || 1280), height: Number(process.env.H || 720) } });
const problems = [];
page.on('console', m => { if (m.type() === 'error') problems.push(m.text()); });
page.on('pageerror', e => problems.push(e.message));
await page.goto(`${target}#qa`);
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}menu.png` });
for (let i = 0; i < song; i++) { await page.keyboard.press('ArrowDown'); await page.waitForTimeout(150); }
await page.keyboard.press('Enter');
await page.waitForFunction(() => window.nearlightQA?.state().mode === 'play', null, { timeout: 30000 });

// A simulated player: presses each note's key with a normal spread of timing
// errors around a bias (ms) and skips a share of notes.
await page.evaluate(({ bias, spread, miss }) => {
  const qa = window.nearlightQA;
  const keys = { 4: ['KeyD', 'KeyF', 'KeyJ', 'KeyK'], 6: ['KeyS', 'KeyD', 'KeyF', 'KeyJ', 'KeyK', 'KeyL'] };
  const planned = new Set();
  const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  const tick = () => {
    const { mode, game } = qa.state();
    if (game && mode === 'play') {
      const t = qa.songTime();
      for (const tap of game.taps) {
        if (tap.time - t > 0.3) break;
        if (planned.has(tap)) continue;
        planned.add(tap);
        if (Math.random() < miss) continue;
        const code = keys[game.lanes][tap.lane];
        const at = tap.time + (bias + spread * gauss()) / 1000;
        setTimeout(() => {
          window.dispatchEvent(new KeyboardEvent('keydown', { code }));
          setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { code })), 70);
        }, Math.max(0, (at - t) * 1000));
      }
    }
    requestAnimationFrame(tick);
  };
  tick();
}, timing);

for (let s = 0; s < seconds; s += 10) {
  await page.waitForTimeout(10000);
  await page.screenshot({ path: `${out}play-${s + 10}s.png` });
}
const state = await page.evaluate(() => {
  const { mode, game } = window.nearlightQA.state();
  return { mode, score: game.score, combo: game.combo, hull: game.hull, counts: game.counts };
});
console.log(JSON.stringify(state));
console.log(problems.length ? `Console errors:\n${problems.join('\n')}` : 'No console errors.');
await browser.close();
