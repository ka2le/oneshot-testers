// DOM templates for the menu, the flight HUD and the overlays.
import { LANES } from './color.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const time = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;

function pips(level) {
  return `<span class="pips" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= level ? 'on' : ''}"></i>`).join('')}</span>`;
}

export function menu({ songs, worlds, selected, records, stats, keys }) {
  const song = songs[selected];
  const world = worlds[song.theme];
  const record = records[song.id];
  const stat = stats[selected];
  return `<main class="menu" style="--accent:${world.accent};--second:${world.second}">
    <header class="brand">
      <h1><span class="mark" aria-hidden="true"></span>Nearlight<em>Pulse</em></h1>
      <p>Surf light speed on the rhythm. Clear a golden run to boost ×3.</p>
    </header>
    <section class="routes" role="listbox" aria-label="Destinations" aria-activedescendant="route-${selected}">
      ${songs.map((s, i) => {
        const w = worlds[s.theme];
        const r = records[s.id];
        return `<button class="route${i === selected ? ' selected' : ''}" id="route-${i}" role="option" aria-selected="${i === selected}"
          tabindex="${i === selected ? 0 : -1}" data-route="${i}" style="--tint:${w.accent}">
          <span class="num">${String(i + 1).padStart(2, '0')}</span>
          <span class="name">${esc(s.title)}</span>
          <span class="meta">${esc(s.focus ?? w.name)} · ${s.bpm} BPM</span>
          ${pips(s.level)}
          <span class="best">${r ? `<b>${esc(r.grade)}</b> ${r.score.toLocaleString()}` : ''}</span>
        </button>`;
      }).join('')}
    </section>
    <aside class="detail" aria-live="polite">
      <p class="eyebrow">${esc(world.name)} · ${esc(song.difficulty)}</p>
      <h2>${esc(song.title)}</h2>
      <p class="blurb">${esc(song.blurb)}</p>
      <dl class="facts">
        <div><dt>Tempo</dt><dd>${song.bpm}</dd></div>
        <div><dt>Lanes</dt><dd>${song.lanes}</dd></div>
        <div><dt>Notes</dt><dd>${stat.notes}</dd></div>
        <div><dt>Length</dt><dd>${time(stat.length)}</dd></div>
      </dl>
      <p class="runs"><i aria-hidden="true"></i><span><b>${stat.runs} golden runs.</b> Hit every gold note in one to boost ×3 until you miss.</span></p>
      <div class="keys" aria-label="Keys">${keys.map((k, i) => `<kbd style="--lane:${LANES[song.lanes][i]}">${esc(k)}</kbd>`).join('')}</div>
      <button class="launch" id="launch">Launch<span aria-hidden="true">↵</span></button>
      <p class="record">${record ? `Best ${record.score.toLocaleString()} · ${Math.round(record.accuracy * 100)}% · ${esc(record.grade)}${record.fullCombo ? ' · Full combo' : ''}` : 'No flight logged yet'}</p>
    </aside>
    <footer class="menu-foot">
      <button class="ghost" id="settings">Settings</button>
      <span class="hint">↑ ↓ choose · Enter launch · Esc pause</span>
    </footer>
  </main>`;
}

export function loading(song, world) {
  return `<div class="loading" style="--accent:${world.accent}">
    <div class="orbit" aria-hidden="true"><i></i></div>
    <p>Plotting a course to <b>${esc(world.name)}</b></p>
  </div>`;
}

export function hud(song, world) {
  return `<div class="hud" style="--accent:${world.accent}">
    <div class="hud-title"><b>${esc(song.title)}</b><span>${esc(world.name)}</span></div>
    <div class="hud-score"><strong id="score">0</strong><div class="hull" title="Hull"><i id="hull"></i></div>
      <div class="hud-tag" id="tag" aria-hidden="true"><b></b><span></span></div></div>
    <div class="hud-progress"><i id="progress"></i></div>
    <button class="hud-pause" id="pause" aria-label="Pause"><span></span><span></span></button>
  </div>
  <div class="touch" id="touch" aria-hidden="true"></div>`;
}

export function pause(song, world) {
  return `<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="pause-title" style="--accent:${world.accent}">
    <div class="panel">
      <p class="eyebrow">${esc(song.title)}</p>
      <h2 id="pause-title">Paused</h2>
      <p class="sub">The song rewinds a bar so you can find the beat again.</p>
      <div class="actions">
        <button class="launch" id="resume">Resume</button>
        <button class="ghost" id="restart">Restart</button>
        <button class="ghost" id="leave">Destinations</button>
      </div>
    </div>
  </div>`;
}

export function results({ song, world, failed, grade, score, accuracy, counts, best, total, record, suggestion, meanMs, boosts, runs, boostPoints, fullCombo }) {
  const rows = [['Perfect', counts.perfect, 'perfect'], ['Great', counts.great, 'great'], ['Almost', counts.almost, 'almost'], ['Miss', counts.miss, 'miss']];
  const tendency = Math.abs(meanMs) < 6 ? 'right on the beat' : `${Math.abs(meanMs)} ms ${meanMs < 0 ? 'early' : 'late'} on average`;
  return `<div class="overlay results" role="dialog" aria-modal="true" aria-labelledby="result-title" style="--accent:${world.accent}">
    <div class="panel wide">
      <p class="eyebrow">${esc(song.title)} · ${esc(world.name)}</p>
      <h2 id="result-title">${failed ? 'Signal lost' : 'Arrived'}</h2>
      <div class="score-line">
        <div class="grade grade-${esc(grade.replace('+', 'p'))}">${esc(grade)}</div>
        <div class="numbers">
          <strong>${score.toLocaleString()}</strong>
          <span>${Math.round(accuracy * 1000) / 10}% accuracy · best combo ${best}${record ? ' · <b class="new">New best</b>' : ''}</span>
        </div>
      </div>
      <p class="boosted"><i aria-hidden="true"></i><span>Golden runs <b>${boosts} of ${runs}</b>${boostPoints ? ` · <b>+${boostPoints.toLocaleString()}</b> from boost` : ''}</span>${fullCombo ? '<b class="fc">Full combo</b>' : ''}</p>
      <ul class="counts">${rows.map(([label, n, key]) => `<li class="${key}"><span>${label}</span><b>${n}</b><i style="width:${total ? (n / total) * 100 : 0}%"></i></li>`).join('')}</ul>
      <p class="timing">You played ${tendency}.${suggestion ? ` <button class="link" id="apply-offset" data-offset="${suggestion}">Shift sync by ${suggestion > 0 ? '+' : ''}${suggestion} ms</button>` : ''}</p>
      <div class="actions">
        <button class="launch" id="again">${failed ? 'Try again' : 'Fly again'}</button>
        <button class="ghost" id="leave">Destinations</button>
      </div>
    </div>
  </div>`;
}

export function settings(s, lanes) {
  const range = (name, label, min, max, step, format) => `<label class="field">
      <span>${label}</span>
      <input type="range" min="${min}" max="${max}" step="${step}" value="${s[name]}" data-setting="${name}">
      <output data-for="${name}">${format(s[name])}</output>
    </label>`;
  return `<div class="overlay settings" role="dialog" aria-modal="true" aria-labelledby="settings-title">
    <div class="panel">
      <h2 id="settings-title">Settings</h2>
      <div class="bindings" role="group" aria-labelledby="keys-title">
        <div class="key-heading">
          <h3 id="keys-title">Lane keys</h3>
          <button class="link" id="reset-keys" hidden>Reset keys</button>
        </div>
        <div class="key-grid">${s.keys.map((_, i) => `<button data-key="${i}" aria-describedby="key-help" style="--lane:${LANES[lanes][i % 6] ?? 'var(--muted)'}"></button>`).join('')}</div>
        <p id="key-help" role="status">Select a key and press its replacement. Assigned keys swap.</p>
        <p id="key-warning" class="sub" hidden role="alert">Browser storage is unavailable. These keys will work until you reload.</p>
      </div>
      <div class="tuning">
        ${range('music', 'Music', 0, 1, 0.05, v => `${Math.round(v * 100)}%`)}
        ${range('sfx', 'Hit sounds', 0, 1, 0.05, v => `${Math.round(v * 100)}%`)}
        ${range('speed', 'Note speed', 1, 10, 1, v => `${v}`)}
        ${range('offset', 'Sync offset', -150, 250, 5, v => `${v > 0 ? '+' : ''}${v} ms`)}
        <p class="sub">Raise the offset if notes arrive before the music or you keep landing late.</p>
        <label class="check"><input type="checkbox" data-setting="meter" ${s.meter ? 'checked' : ''}> Show a timing meter while playing</label>
      </div>
      <div class="actions">
        <button class="ghost" id="calibrate">Calibrate</button>
        <button class="launch" id="close">Done</button>
      </div>
    </div>
  </div>`;
}

export function calibration() {
  return `<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="cal-title">
    <div class="panel">
      <h2 id="cal-title">Calibrate</h2>
      <p class="sub">Press any key or tap the circle on every click. Listen rather than watch.</p>
      <div class="cal-ring" id="cal-ring" aria-hidden="true"><i></i></div>
      <p class="cal-status" id="cal-status">Get ready…</p>
      <div class="actions">
        <button class="launch" id="cal-use" hidden>Use this offset</button>
        <button class="ghost" id="cal-cancel">Cancel</button>
      </div>
    </div>
  </div>`;
}
