import { SONGS } from './songs.js';
import { arrange, energyAt } from './compose.js';
import { buildChart } from './chart.js';
import { renderSong } from './synth.js';
import { createAudio } from './audio.js';
import { createSky, WORLDS } from './sky.js';
import { createStage } from './stage.js';
import { bindKeys, laneFor, loadKeys } from './keys.js';
import { judge, POINTS, ACCURACY, HULL, BOOST, RUN_BONUS, letter, multiplier, median, WINDOW } from './judge.js';
import * as view from './ui.js';

const FONT = '"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,"Helvetica Neue",sans-serif';
const COUNT_IN = 4;

const app = document.querySelector('#app');
const sky = createSky(document.querySelector('#sky'));
const stage = createStage(document.querySelector('#stage'));
const audio = createAudio();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
// Touch-only players never see key letters on the pads.
const coarse = matchMedia('(pointer: coarse)');
let sawKeyboard = false;

const store = {
  load(key, fallback) {
    try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) || '{}') }; } catch { return { ...fallback }; }
  },
  save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  },
};
const settings = store.load('nearlight-pulse.settings.v1', { music: 0.8, sfx: 0.55, speed: 5, offset: 0, meter: false, last: 0 });
settings.keys = loadKeys(settings.keys);
const labels = lanes => settings.keys.slice(0, lanes).map(k => k.label);
const records = store.load('nearlight-pulse.records.v1', {});
audio.setVolume({ music: settings.music, sfx: settings.sfx });

const arrangements = SONGS.map(arrange);
const charts = arrangements.map(buildChart);
const stats = arrangements.map((a, i) => ({ notes: charts[i].taps.length, length: a.musicEnd, runs: charts[i].runs.length }));

// Pulse shares this store and still uses the original five-song index.
const legacySongs = ['lantern', 'glass', 'tidal', 'forge', 'horizon'];
let selected = Math.max(0, SONGS.findIndex(s => s.id === (settings.flightId ?? legacySongs[settings.last])));
let mode = 'menu';
let game = null;
let overlay = null;
let starting = false;
let last = performance.now();
let menuBlend = 0;

// ------------------------------------------------------------ rendering --

const renders = new Map();
function rendering(index) {
  let entry = renders.get(index);
  if (!entry) {
    entry = { buffers: null };
    entry.promise = renderSong(arrangements[index], () => renders.get(index) === entry);
    renders.set(index, entry);
  }
  return entry;
}
function tidyRenders(keep) {
  for (const [index, entry] of renders) {
    if (keep.includes(index)) continue;
    if (!entry.buffers || renders.size > 2) renders.delete(index);
  }
}
async function buffersFor(index) {
  const entry = rendering(index);
  if (entry.buffers) return entry.buffers;
  const pcm = await entry.promise;
  if (!pcm) throw new Error('cancelled');
  entry.buffers ??= audio.toBuffers(pcm);
  entry.promise = null; // Release the raw samples once Web Audio has its copy.
  return entry.buffers;
}

const approachTime = () => 2.2 - (settings.speed - 1) * 0.15;
const offset = () => settings.offset / 1000;
const accentOf = song => WORLDS[song.theme].accent;

// ----------------------------------------------------------------- menu --

let previewTimer = 0;
function schedulePreview() {
  clearTimeout(previewTimer);
  audio.stopPreview();
  previewTimer = setTimeout(async () => {
    const index = selected;
    tidyRenders([index, game?.index]);
    try {
      const buffers = await buffersFor(index);
      if (mode !== 'menu' || index !== selected || !audio.ready || overlay === 'calibrate') return;
      const a = arrangements[index];
      const chorus = a.sections.find(s => s.type === 'chorus') ?? a.sections[1];
      const from = chorus.startBar * 4 * a.beat;
      audio.startPreview(buffers, from, from + chorus.bars * 4 * a.beat);
    } catch { /* superseded */ }
  }, 260);
}

function showMenu() {
  mode = 'menu';
  overlay = null;
  game = null;
  stage.reset();
  sky.select(SONGS[selected].theme);
  renderMenu();
  schedulePreview();
}

function renderMenu() {
  const song = SONGS[selected];
  const scroll = app.querySelector('.routes')?.scrollTop ?? 0;
  // Overlays opened from the menu wear the selected world's colours too.
  app.style.setProperty('--accent', WORLDS[song.theme].accent);
  app.style.setProperty('--second', WORLDS[song.theme].second);
  app.innerHTML = view.menu({ songs: SONGS, worlds: WORLDS, selected, records, stats, keys: labels(song.lanes) });
  app.querySelector('.routes').scrollTop = scroll;
  const option = app.querySelector('.selected');
  option.focus({ preventScroll: true });
  option.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  app.querySelectorAll('[data-route]').forEach(button => {
    button.addEventListener('click', () => {
      const index = +button.dataset.route;
      if (index === selected) launch();
      else choose(index);
    });
  });
  app.querySelector('#launch').addEventListener('click', launch);
  app.querySelector('#settings').addEventListener('click', openSettings);
}

function choose(index) {
  if (index === selected || mode !== 'menu') return;
  selected = index;
  settings.flightId = SONGS[index].id;
  const legacyIndex = legacySongs.indexOf(settings.flightId);
  if (legacyIndex >= 0) settings.last = legacyIndex;
  store.save('nearlight-pulse.settings.v1', settings);
  sky.select(SONGS[index].theme);
  audio.ui('move');
  renderMenu();
  schedulePreview();
}

// ------------------------------------------------------------- settings --

function openSettings() {
  overlay = 'settings';
  app.querySelector('.menu').inert = true;
  app.insertAdjacentHTML('beforeend', view.settings(settings, SONGS[selected].lanes));
  const panel = app.querySelector('.overlay:last-child');
  bindKeys(panel, settings.keys, () => {
    panel.querySelector('#key-warning').hidden = store.save('nearlight-pulse.settings.v1', settings);
    app.querySelectorAll('.keys kbd').forEach((key, i) => { key.textContent = settings.keys[i].label; });
  });
  panel.querySelectorAll('[data-setting]').forEach(input => {
    input.addEventListener('input', () => {
      const name = input.dataset.setting;
      settings[name] = input.type === 'checkbox' ? input.checked : Number(input.value);
      const out = panel.querySelector(`[data-for="${name}"]`);
      if (out) out.textContent = name === 'offset' ? `${settings.offset > 0 ? '+' : ''}${settings.offset} ms` : name === 'speed' ? String(settings.speed) : `${Math.round(settings[name] * 100)}%`;
      audio.setVolume({ music: settings.music, sfx: settings.sfx });
      store.save('nearlight-pulse.settings.v1', settings);
    });
  });
  panel.querySelector('#close').addEventListener('click', closeOverlay);
  panel.querySelector('#calibrate').addEventListener('click', () => { panel.remove(); calibrate(); });
  panel.querySelector('[data-key]')?.focus({ preventScroll: true });
}

function closeOverlay() {
  app.querySelector('.overlay')?.remove();
  overlay = null;
  if (mode === 'menu') {
    app.querySelector('.menu').inert = false;
    app.querySelector(`[data-route="${selected}"]`)?.focus({ preventScroll: true });
    schedulePreview();
  }
}

let cal = null;
async function calibrate() {
  overlay = 'calibrate';
  clearTimeout(previewTimer);
  audio.stopPreview();
  app.insertAdjacentHTML('beforeend', view.calibration());
  const panel = app.querySelector('.overlay:last-child');
  await audio.unlock();
  const beat = 0.6;
  audio.metronome(beat, 20);
  cal = { beat, taps: [], panel, done: false };
  const status = panel.querySelector('#cal-status');
  status.textContent = 'Listen for four clicks, then join in.';
  panel.querySelector('#cal-ring').addEventListener('pointerdown', e => { e.preventDefault(); calTap(e.timeStamp); });
  panel.querySelector('#cal-cancel').addEventListener('click', () => { audio.stop(); cal = null; closeOverlay(); });
  panel.querySelector('#cal-use').addEventListener('click', () => {
    settings.offset = cal.result;
    store.save('nearlight-pulse.settings.v1', settings);
    audio.stop();
    cal = null;
    closeOverlay();
  });
}

function calTap(stamp) {
  if (!cal || cal.done) return;
  const t = audio.songTime(stamp);
  const k = Math.round(t / cal.beat);
  if (k < 4 || k > 19) return;
  cal.taps.push(t - k * cal.beat);
  cal.panel.querySelector('#cal-status').textContent = `${cal.taps.length} taps`;
}

function calibrationFrame() {
  if (!cal) return;
  const t = audio.songTime();
  const phase = ((t % cal.beat) + cal.beat) % cal.beat / cal.beat;
  const ring = cal.panel.querySelector('#cal-ring i');
  if (ring && t >= 0) ring.style.transform = `scale(${1 + 0.35 * Math.exp(-phase * 6)})`;
  if (!cal.done && t > cal.beat * 20.5) {
    cal.done = true;
    const errors = cal.taps;
    const status = cal.panel.querySelector('#cal-status');
    if (errors.length < 6) {
      status.textContent = 'Not enough taps. Cancel and try again.';
      return;
    }
    const m = Math.round((median(errors) * 1000) / 5) * 5;
    cal.result = Math.max(-150, Math.min(250, m));
    status.textContent = `Your taps land ${Math.abs(m)} ms ${m < 0 ? 'early' : 'late'}. Suggested offset ${cal.result > 0 ? '+' : ''}${cal.result} ms.`;
    cal.panel.querySelector('#cal-use').hidden = false;
    cal.panel.querySelector('#cal-use').focus();
  }
}

// --------------------------------------------------------------- flight --

async function launch() {
  if (mode !== 'menu' || starting || overlay) return;
  starting = true;
  clearTimeout(previewTimer);
  const index = selected;
  const song = SONGS[index];
  try {
    await audio.unlock();
    audio.ui('go');
    audio.stopPreview(0.4);
    mode = 'loading';
    app.innerHTML = view.loading(song, WORLDS[song.theme]);
    const buffers = await buffersFor(index);
    begin(index, buffers);
  } catch (error) {
    console.error(error);
    mode = 'menu';
    renderMenu();
  } finally {
    starting = false;
  }
}

function begin(index, buffers) {
  const song = SONGS[index];
  const arrangement = arrangements[index];
  const chart = charts[index];
  for (const tap of chart.taps) { tap.result = null; tap.hitAt = 0; tap.error = 0; }
  game = {
    index, song, arrangement, buffers, taps: chart.taps, lanes: song.lanes, keys: labels(song.lanes),
    score: 0, combo: 0, best: 0, hull: 100, counts: { perfect: 0, great: 0, almost: 0, miss: 0 },
    errors: [], first: 0, comboAt: 0, meter: [], stray: [],
    runs: chart.runs.map(run => ({ ...run, hits: 0, broken: false, done: false })),
    boost: false, boosts: 0, boostPoints: 0, lostAt: -1e9,
    pressed: new Array(song.lanes).fill(false), releasedAt: new Array(song.lanes).fill(-1e9),
    end: Math.min(arrangement.musicEnd, chart.taps.at(-1).time + 3) + 0.25,
    blendFrom: performance.now(), resumeAt: -Infinity, t: -COUNT_IN * arrangement.beat,
  };
  held.clear();
  stage.reset();
  mode = 'play';
  overlay = null;
  app.innerHTML = view.hud(song, WORLDS[song.theme]);
  game.hud = Object.fromEntries(['score', 'hull', 'progress', 'tag'].map(id => [id, app.querySelector(`#${id}`)]));
  game.hud.shown = '';
  app.querySelector('#pause').addEventListener('click', pause);
  bindTouch(app.querySelector('#touch'));
  audio.play(buffers, -COUNT_IN * arrangement.beat, { beat: arrangement.beat, countIn: COUNT_IN });
}

const held = new Map();

function press(lane, stamp) {
  if (mode !== 'play' || !game) return;
  game.pressed[lane] = true;
  const now = performance.now();
  const t = audio.songTime(stamp) - offset();
  if (t < game.resumeAt) return;
  const taps = game.taps;
  let best = null, error = Infinity;
  for (let i = game.first; i < taps.length; i++) {
    const tap = taps[i];
    if (tap.time - t > WINDOW.almostEarly) break;
    if (tap.lane !== lane || tap.result) continue;
    const e = t - tap.time;
    if (e > WINDOW.almostLate) continue;
    if (Math.abs(e) < Math.abs(error)) { best = tap; error = e; }
  }
  if (!best) {
    // Presses with no note nearby are free, unless they turn into mashing.
    game.stray = game.stray.filter(at => now - at < 1000);
    game.stray.push(now);
    if (game.stray.length >= 7) {
      game.combo = 0;
      game.hull = Math.max(0, game.hull - 2);
      stage.miss(lane, true);
      endBoost();
    }
    return;
  }
  const grade = judge(error);
  best.result = grade;
  best.hitAt = now;
  best.error = error;
  game.counts[grade]++;
  game.combo++;
  game.best = Math.max(game.best, game.combo);
  const base = POINTS[grade] * multiplier(game.combo);
  const points = Math.round(base * (game.boost ? BOOST : 1));
  game.score += points;
  if (game.boost) game.boostPoints += points - Math.round(base);
  game.hull = Math.min(100, game.hull + HULL[grade]);
  game.errors.push(error);
  game.comboAt = now;
  if (settings.meter) {
    game.meter.push({ error, grade, at: now });
    if (game.meter.length > 24) game.meter.shift();
  }
  const run = best.run === null ? null : game.runs[best.run];
  const golden = !!run && !run.broken;
  stage.hit(lane, grade, t, reduced.matches, golden);
  audio.hit(grade, best.midi, ((lane + 0.5) / game.lanes - 0.5) * 0.7, game.boost || golden);
  audio.restoreLead();
  if (golden && ++run.hits === run.size) clearRun(run);
}

// A golden run cleared without a miss starts a boost, which multiplies every
// hit until the streak breaks. Clearing one mid-boost pays a bonus instead.
function clearRun(run) {
  run.done = true;
  game.boosts++;
  if (game.boost) {
    const bonus = RUN_BONUS * run.size;
    game.score += bonus;
    game.boostPoints += bonus;
  }
  game.boost = true;
  stage.boost(true, run.size);
  audio.boost(true, game.song.base, game.song.scale !== 'major');
}

// One tag under the score: the boost while it lasts, the gold notes of a run
// in progress, or a short note when a run is lost.
function tagStatus(now) {
  const { tag } = game.hud;
  const active = game.runs.find(r => r.hits > 0 && !r.done && !r.broken);
  const count = active ? `${active.hits} / ${active.size}` : '';
  let state = '', big = '', small = '';
  if (game.boost) [state, big, small] = ['boost', '×3', count ? `Boost · ${count}` : 'Boost'];
  else if (active) [state, big, small] = ['run', count, 'Golden run'];
  else if (now - game.lostAt < 1100) [state, big, small] = ['lost', '', 'Run lost'];
  const key = `${state}|${big}|${small}`;
  if (key === game.hud.shown) return;
  game.hud.shown = key;
  tag.className = `hud-tag${state ? ` on ${state}` : ''}`;
  if (state) {
    tag.firstElementChild.textContent = big;
    tag.lastElementChild.textContent = small;
  }
}

function endBoost() {
  if (!game.boost) return;
  game.boost = false;
  stage.boost(false);
  audio.boost(false);
}

function release(lane) {
  if (!game) return;
  game.pressed[lane] = false;
  game.releasedAt[lane] = performance.now();
}

function missTap(tap) {
  tap.result = 'miss';
  tap.hitAt = performance.now();
  game.counts.miss++;
  game.combo = 0;
  game.hull += HULL.miss;
  if (tap.run !== null && !game.runs[tap.run].broken) {
    game.runs[tap.run].broken = true;
    game.lostAt = performance.now();
  }
  stage.miss(tap.lane);
  audio.miss();
  if (tap.source !== 'rhythm') audio.duckLead();
  endBoost();
}

function update(t) {
  const taps = game.taps;
  const limit = t - WINDOW.almostLate - 0.03;
  for (let i = game.first; i < taps.length && taps[i].time < limit; i++) {
    if (!taps[i].result) missTap(taps[i]);
  }
  while (game.first < taps.length && taps[game.first].result && taps[game.first].time < t - 0.6) game.first++;
  if (game.hull <= 0) return finish(true);
  if (t >= game.end) finish(false);
}

function approach(t) {
  // How close the next note in each lane is, as a 0..1 glow for its key.
  const out = new Array(game.lanes).fill(0);
  const beat = game.arrangement.beat;
  for (let i = game.first; i < game.taps.length; i++) {
    const tap = game.taps[i];
    const d = (tap.time - t) / beat;
    if (d > 1) break;
    if (tap.result || d < -0.2) continue;
    out[tap.lane] = Math.max(out[tap.lane], (1 - Math.max(0, d)) ** 2);
  }
  return out;
}

function pause() {
  if (mode !== 'play' || !game) return;
  game.pausedAt = audio.songTime() - offset();
  audio.pause();
  mode = 'paused';
  overlay = 'pause';
  for (const lane of held.values()) release(lane);
  held.clear();
  app.querySelector('.hud')?.classList.add('dim');
  app.insertAdjacentHTML('beforeend', view.pause(game.song, WORLDS[game.song.theme]));
  const panel = app.querySelector('.overlay:last-child');
  panel.querySelector('#resume').addEventListener('click', resume);
  panel.querySelector('#restart').addEventListener('click', restart);
  panel.querySelector('#leave').addEventListener('click', leave);
  panel.querySelector('#resume').focus();
}

function resume() {
  if (mode !== 'paused' || !game) return;
  const beat = game.arrangement.beat;
  const at = game.pausedAt;
  // Rewind a bar on the beat grid so the groove leads back in.
  const from = Math.max(-COUNT_IN * beat, Math.floor((at + offset()) / beat) * beat - 4 * beat);
  game.resumeAt = at - 0.12;
  app.querySelector('.overlay')?.remove();
  app.querySelector('.hud')?.classList.remove('dim');
  overlay = null;
  mode = 'play';
  stage.reset();
  audio.resumeFrom(from);
}

function restart() {
  if (!game) return;
  const { index, buffers } = game;
  audio.stop();
  begin(index, buffers);
}

function leave() {
  audio.stop();
  showMenu();
}

function finish(failed) {
  if (mode !== 'play') return;
  mode = 'results';
  overlay = 'results';
  const { song, counts, taps } = game;
  const total = taps.length;
  let points = 0;
  for (const tap of taps) points += ACCURACY[tap.result ?? 'miss'];
  const accuracy = total ? points / total : 0;
  const grade = letter(accuracy, failed, counts.miss);
  const previous = records[song.id];
  const record = !failed && (!previous || game.score > previous.score);
  if (record) {
    records[song.id] = { score: game.score, accuracy, grade, combo: game.best, fullCombo: counts.miss === 0 };
    store.save('nearlight-pulse.records.v1', records);
  }
  if (failed) audio.stop();
  const m = median(game.errors);
  const meanMs = Math.round(m * 1000);
  const suggestion = game.errors.length >= 16 && Math.abs(meanMs) >= 12 ? Math.round(meanMs / 5) * 5 : 0;
  for (const lane of held.values()) release(lane);
  held.clear();
  app.querySelector('.hud')?.classList.add('dim');
  app.insertAdjacentHTML('beforeend', view.results({
    song, world: WORLDS[song.theme], failed, grade, score: game.score, accuracy, counts, best: game.best, total,
    record, suggestion, meanMs, boosts: game.boosts, runs: game.runs.length, boostPoints: game.boostPoints,
    fullCombo: !failed && counts.miss === 0,
  }));
  const panel = app.querySelector('.overlay:last-child');
  panel.querySelector('#again').addEventListener('click', restart);
  panel.querySelector('#leave').addEventListener('click', leave);
  panel.querySelector('#apply-offset')?.addEventListener('click', event => {
    settings.offset = Math.max(-150, Math.min(250, settings.offset + Number(event.currentTarget.dataset.offset)));
    store.save('nearlight-pulse.settings.v1', settings);
    event.currentTarget.replaceWith(Object.assign(document.createElement('b'), { textContent: `Sync is now ${settings.offset > 0 ? '+' : ''}${settings.offset} ms.` }));
  });
  panel.querySelector('#again').focus();
}

// ---------------------------------------------------------------- input --

const stampOf = e => (Math.abs(e.timeStamp - performance.now()) < 1000 ? e.timeStamp : performance.now());

window.addEventListener('keydown', e => {
  sawKeyboard = true;
  if (!audio.ready && !e.repeat) audio.unlock().then(() => { if (mode === 'menu' && !overlay) schedulePreview(); }).catch(() => {});
  if (overlay === 'calibrate') {
    if (e.code === 'Escape') { audio.stop(); cal = null; closeOverlay(); return; }
    if (!e.repeat && !['Tab', 'Enter', 'Space'].includes(e.code)) { e.preventDefault(); calTap(stampOf(e)); }
    return;
  }
  if (mode === 'play') {
    const lane = laneFor(settings.keys, game.lanes, e.code);
    if (e.code === 'Escape' || (e.code === 'KeyP' && lane < 0)) { e.preventDefault(); pause(); return; }
    if (lane < 0) return;
    e.preventDefault();
    if (e.repeat || held.has(e.code)) return;
    held.set(e.code, lane);
    press(lane, stampOf(e));
    return;
  }
  if (mode === 'paused') {
    if (e.code === 'Escape') { e.preventDefault(); resume(); }
    return;
  }
  if (mode === 'results') {
    if (e.code === 'Escape') { e.preventDefault(); leave(); }
    return;
  }
  if (mode === 'menu') {
    if (overlay) {
      if (e.code === 'Escape') { e.preventDefault(); closeOverlay(); }
      return;
    }
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') {
      e.preventDefault();
      choose((selected + (e.code === 'ArrowDown' ? 1 : SONGS.length - 1)) % SONGS.length);
    } else if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement?.matches('[data-route], body')) {
      e.preventDefault();
      launch();
    }
  }
});

window.addEventListener('keyup', e => {
  const lane = held.get(e.code);
  if (lane === undefined) return;
  held.delete(e.code);
  if (![...held.values()].includes(lane)) release(lane);
});

window.addEventListener('pointerdown', () => {
  if (!audio.ready) audio.unlock().then(() => { if (mode === 'menu' && !overlay) schedulePreview(); }).catch(() => {});
}, { capture: true });

function bindTouch(surface) {
  surface.addEventListener('pointerdown', e => {
    if (mode !== 'play' || !game) return;
    e.preventDefault();
    surface.setPointerCapture?.(e.pointerId);
    const lane = stage.laneAt(e.clientX, game.lanes);
    const key = `p${e.pointerId}`;
    held.set(key, lane);
    press(lane, stampOf(e));
  });
  const up = e => {
    const key = `p${e.pointerId}`;
    const lane = held.get(key);
    if (lane === undefined) return;
    held.delete(key);
    if (![...held.values()].includes(lane)) release(lane);
  };
  surface.addEventListener('pointerup', up);
  surface.addEventListener('pointercancel', up);
}

window.addEventListener('blur', () => { if (mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'play') pause();
    audio.stopPreview(0.1);
  }
});

function resize() {
  const dpr = devicePixelRatio || 1;
  sky.resize(innerWidth, innerHeight, dpr);
  stage.resize(innerWidth, innerHeight, dpr);
  app.querySelector('.selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
window.addEventListener('resize', resize);

// ----------------------------------------------------------------- loop --

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  audio.sync(now);
  calibrationFrame();
  const playing = game && (mode === 'play' || mode === 'paused' || mode === 'results');
  let t = 0, beat = 0.5, energy = 0.35, progress = 0;
  if (playing) {
    beat = game.arrangement.beat;
    const live = mode === 'play' || (mode === 'results' && audio.running);
    t = live ? audio.songTime(now) - offset() : game.t;
    if (mode === 'play') {
      game.t = t;
      update(t);
    }
    energy = energyAt(game.arrangement, Math.max(0, t));
    progress = Math.max(0, Math.min(1, t / game.arrangement.musicEnd));
  }
  const pulseTime = playing ? t : now / 1000;
  const phase = ((pulseTime / beat) % 1 + 1) % 1;
  const downbeat = playing && ((Math.floor(pulseTime / beat) % 4) + 4) % 4 === 0;
  const pulse = playing && (mode === 'play' || mode === 'results') ? Math.exp(-phase * 7) * (downbeat ? 1 : 0.6) : 0;
  menuBlend += ((playing ? 1 : 0) - menuBlend) * Math.min(1, dt * (playing ? 1.6 : 4));
  sky.render({
    mode: playing ? 'play' : 'menu', time: now / 1000, pulse, energy, progress, blend: menuBlend,
    speed: playing ? game.song.bpm / 120 : 0.3, reduced: reduced.matches, boost: playing && game.boost && mode === 'play',
    view: playing ? stage.view : null,
  });
  if (playing && game) {
    stage.render({
      t, now, dt: mode === 'paused' ? 0 : dt, beat, lanes: game.lanes, taps: game.taps, first: game.first,
      pressed: game.pressed, releasedAt: game.releasedAt, approach: approach(t), approachTime: approachTime(),
      accent: accentOf(game.song), energy, pulse, combo: game.combo, comboAt: game.comboAt,
      keys: coarse.matches && !sawKeyboard ? [] : game.keys, meter: settings.meter ? game.meter : null, font: FONT,
      runs: game.runs, boost: game.boost, reduced: reduced.matches,
    });
    const { score, hull, progress: bar } = game.hud;
    const shown = game.score.toLocaleString();
    if (score.textContent !== shown) score.textContent = shown;
    hull.style.transform = `scaleX(${Math.max(0, game.hull) / 100})`;
    hull.classList.toggle('low', game.hull < 30);
    bar.style.transform = `scaleX(${progress})`;
    tagStatus(now);
  } else {
    stage.render({
      t: 0, now, dt, beat: 0.5, lanes: 4, taps: [], first: 0, pressed: [], releasedAt: [], approach: [],
      approachTime: approachTime(), accent: '#ffffff', energy: 0, pulse: 0, combo: 0, comboAt: 0,
      keys: [], meter: null, font: FONT, hidden: true, runs: [], boost: false,
    });
  }
}

// Warm caches in idle moments: world art first, then the selected song.
function warm() {
  const order = [selected, ...SONGS.map((_, i) => i).filter(i => i !== selected)];
  let i = 0;
  const step = () => {
    if (i >= order.length || mode !== 'menu') return;
    sky.prepare(SONGS[order[i++]].theme);
    (globalThis.requestIdleCallback ?? (fn => setTimeout(fn, 60)))(step);
  };
  step();
  rendering(selected);
}

// A read-only window into the run for automated play-tests (open with #qa).
if (location.hash === '#qa') globalThis.nearlightQA = { state: () => ({ mode, overlay, game }), songTime: () => audio.songTime() - offset() };

resize();
showMenu();
requestAnimationFrame(frame);
setTimeout(warm, 50);
