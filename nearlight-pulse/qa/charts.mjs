// Checks every score grid is a full bar and prints chart statistics:
// density, the closest notes, the closest repeats in one lane and lane use.
// Run: node qa/charts.mjs
import { SONGS } from '../src/songs.js';
import { arrange } from '../src/compose.js';
import { buildChart } from '../src/chart.js';
let bad = 0;
for (const song of SONGS) {
  // every grid must be 16 cells per bar
  const grids = [];
  for (const [k, g] of Object.entries(song.grooves)) for (const [i, s] of Object.entries(g)) grids.push([`groove.${k}.${i}`, s]);
  for (const [k, s] of Object.entries(song.bass)) grids.push([`bass.${k}`, s]);
  for (const [k, s] of Object.entries(song.arp || {})) grids.push([`arp.${k}`, s]);
  for (const [k, s] of Object.entries(song.stab || {})) grids.push([`stab.${k}`, s]);
  song.sections.forEach((sec, si) => {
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
  console.log(`${song.title.padEnd(14)} ${song.bpm}bpm bars=${a.bars} dur=${a.duration.toFixed(1)}s notes=${c.notes.length} taps=${c.taps.length} nps=${(c.notes.length / a.musicEnd).toFixed(2)} doubles=${doubles} minGap=${(minGap * 1000).toFixed(0)}ms minSameLane=${(minSame * 1000).toFixed(0)}ms lanes=${laneUse.join('/')} events=${a.events.length}`);
}
process.exitCode = bad ? 1 : 0;
