// Checks every score grid is a full bar and prints chart statistics:
// density, the closest notes, the closest repeats in one lane and lane use.
// Run: node qa/charts.mjs
import { SONGS } from '../src/songs.js';
import { arrange } from '../src/compose.js';
import { buildChart } from '../src/chart.js';
import { WORLDS } from '../src/sky.js';
import assert from 'node:assert/strict';
assert.equal(new Set(SONGS.map(song => song.id)).size, SONGS.length, 'Duplicate record ID');
let bad = 0;
for (const song of SONGS) {
  assert.equal(song.world, WORLDS[song.theme].name, song.id);
  // every grid must be 16 cells per bar
  const grids = [];
  for (const [k, g] of Object.entries(song.grooves)) for (const [i, s] of Object.entries(g)) grids.push([`groove.${k}.${i}`, s]);
  for (const [k, s] of Object.entries(song.bass)) grids.push([`bass.${k}`, s]);
  for (const [k, s] of Object.entries(song.arp || {})) grids.push([`arp.${k}`, s]);
  for (const [k, s] of Object.entries(song.stab || {})) grids.push([`stab.${k}`, s]);
  song.sections.forEach((sec, si) => {
    if (sec.pairs) {
      assert.equal(sec.pairs.length, sec.chords.length);
      sec.pairs.forEach((bar, i) => {
        const attacks = sec.lead[i].replace(/[.\s-]/g, '').length;
        assert.equal(bar.split(' ').length, attacks, `${song.id} section ${si}, pairs in bar ${i}`);
      });
    }
    for (const f of ['lead', 'bell', 'chart']) (sec[f] || []).forEach((s, b) => { if (s) grids.push([`${si}.${sec.type}.${f}[${b}]`, s]); });
    for (const f of ['lead', 'bell', 'chart']) if (sec[f] && sec[f].length !== sec.chords.length) { console.log('LEN', song.id, si, f); bad++; }
  });
  for (const [name, s] of grids) if (s.replace(/\s+/g, '').length !== 16) { console.log('GRID', song.id, name, JSON.stringify(s), s.length); bad++; }
  const a = arrange(song);
  const c = buildChart(a);
  const times = c.notes.map(n => n.time);
  let minGap = Infinity, minSame = Infinity;
  for (let i = 1; i < times.length; i++) minGap = Math.min(minGap, times[i] - times[i - 1]);
  const last = {};
  for (const t of c.taps) { if (last[t.lane] !== undefined) minSame = Math.min(minSame, t.time - last[t.lane]); last[t.lane] = t.time; }
  const laneUse = Array(song.lanes).fill(0); c.taps.forEach(t => laneUse[t.lane]++);
  const doubles = c.notes.filter(n => n.lanes.length > 1).length;
  const jumps = c.notes.filter((n, i) => i && Math.abs(n.lanes[0] - c.notes[i - 1].lanes[0]) >= 3).length;
  assert.ok(minSame >= 0.3 && minGap > 0, song.id);
  assert.ok(laneUse.every(count => count > 0) && laneUse.length === song.lanes, song.id);
  assert.ok(c.taps.every(t => Number.isInteger(t.lane) && t.lane >= 0 && t.lane < song.lanes));
  assert.ok(c.runs.length >= 4);
  for (const run of c.runs) assert.equal(c.taps.filter(t => t.run === run.id).length, run.size);
  if (song.focus === 'Doubles') {
    assert.ok(doubles / c.notes.length >= 0.3, song.id);
    for (const n of c.notes.filter(n => n.lanes.length === 2)) {
      assert.ok(n.lanes[0] < n.lanes[1] && n.lower < n.midi);
      assert.ok(a.events.some(e => e.beat === n.beat && e.kind === 'lead2' && e.midi === n.lower));
    }
  }
  if (song.focus === 'Six-lane jumps') {
    assert.ok(song.lanes === 6 && jumps > c.notes.length / 2 && laneUse.every(n => n >= c.taps.length / 10), song.id);
  }
  if (song.focus === 'Speed') {
    const fast = times.filter((t, i) => i && t - times[i - 1] < 0.22);
    assert.ok(!doubles && song.lanes === 4 && fast.length >= times.length / 3, song.id);
  }
  console.log(`${song.title.padEnd(14)} ${song.bpm}bpm bars=${a.bars} dur=${a.duration.toFixed(1)}s notes=${c.notes.length} taps=${c.taps.length} nps=${(c.notes.length / a.musicEnd).toFixed(2)} doubles=${doubles} minGap=${(minGap * 1000).toFixed(0)}ms minSameLane=${(minSame * 1000).toFixed(0)}ms lanes=${laneUse.join('/')} events=${a.events.length}`);
}
process.exitCode = bad ? 1 : 0;
