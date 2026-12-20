// Builds the playable chart from an arrangement. Pitched notes are mapped
// onto the lanes by their rank within a two-bar phrase, then nudged so the
// lane movement follows the melody: a rising note never moves left and a
// falling note never moves right. Same-lane repeats closer than SAME_LANE
// seconds slide to the nearest free lane instead of forming a jack.

const SAME_LANE = 0.3;

function preferredOrder(lane, direction, lanes) {
  const order = [];
  for (let d = 1; d < lanes; d++) {
    const first = direction < 0 ? -d : d;
    order.push(lane + first, lane - first);
  }
  return order.filter(l => l >= 0 && l < lanes);
}

// Two-key moments by level. They only land where the music leaves room:
// at least `before` beats since the last note and `after` beats to the next,
// on beat one or three, no more than `most` per song and `apart` bars apart.
// Easy songs get a few on long, slow notes; hard songs keep theirs out of the
// fast passages, where a second key is a real jump in difficulty.
const DOUBLES = {
  1: { before: 1.5, after: 1.5, most: 5, apart: 4 },
  2: { before: 1, after: 1.5, most: 6, apart: 4 },
  3: { before: 0.75, after: 1, most: 8, apart: 2 },
  4: { before: 0.75, after: 1, most: 14, apart: 1 },
  5: { before: 0.75, after: 0.75, most: 16, apart: 1 },
};

// Golden runs: in these bars of each section, every note belongs to a run.
// Clear a whole run without a miss to start a boost. The build run ends on
// the drop, so a clean build launches the drop at boost speed.
const RUNS = { verse: [4, 6], chorus: [0, 2], build: [2, 4], drop: [4, 6] };

export function buildChart(arrangement) {
  const { song, beat, moments } = arrangement;
  const lanes = song.lanes;
  const center = (lanes - 1) / 2;
  // Two bars is short enough that each phrase reaches the outer keys and
  // long enough that the lanes still trace the shape of the tune.
  const key = m => `${m.section}:${Math.floor(m.bar / 2)}`;
  const tables = new Map();
  for (const m of moments) {
    if (m.midi == null) continue;
    if (!tables.has(key(m))) tables.set(key(m), new Set());
    tables.get(key(m)).add(m.midi);
  }
  for (const [k, set] of tables) tables.set(k, [...set].sort((a, b) => a - b));

  const lastInLane = new Array(lanes).fill(-Infinity);
  const notes = [];
  let previous = null;
  let swing = 0;
  for (const m of moments) {
    const time = m.beat * beat;
    let lane;
    let direction = 0;
    if (m.pair) {
      lane = m.pair[1];
      lastInLane[m.pair[0]] = time;
      previous = null;
    } else if (m.source === 'rhythm') {
      lane = m.lane ?? Math.round(center + (swing++ % 2 ? 0.5 : -0.5));
      previous = null;
    } else {
      const pitches = tables.get(key(m));
      const rank = pitches.indexOf(m.midi);
      lane = pitches.length > 1 ? Math.round((rank * (lanes - 1)) / (pitches.length - 1)) : Math.round(center + (swing++ % 2 ? 0.5 : -0.5));
      const linked = previous && previous.section === m.section && time - previous.time <= beat * 1.01 + 1e-6;
      if (previous && (linked || key(previous) === key(m))) {
        direction = Math.sign(m.midi - previous.midi);
        if (direction > 0 && lane <= previous.lane) lane = Math.min(lanes - 1, previous.lane + 1);
        if (direction < 0 && lane >= previous.lane) lane = Math.max(0, previous.lane - 1);
        if (direction === 0) lane = previous.lane;
      }
      if (time - lastInLane[lane] < SAME_LANE) {
        const free = preferredOrder(lane, direction || Math.sign(center - lane) || 1, lanes)
          .find(l => time - lastInLane[l] >= SAME_LANE);
        if (free !== undefined) lane = free;
      }
      previous = { ...m, lane, time };
    }
    lastInLane[lane] = time;
    notes.push({ time, beat: m.beat, lanes: m.pair ?? [lane], midi: m.midi ?? null, lower: m.lower, source: m.source, type: m.type, bar: m.bar, step: m.step, section: m.section });
  }

  if (song.autoDoubles !== false) addDoubles(notes, lanes, beat, DOUBLES[song.level] ?? DOUBLES[3]);
  return makeRunsAndTaps(arrangement, notes);
}

function addDoubles(notes, lanes, beat, rule) {
  const byLane = Array.from({ length: lanes }, () => []);
  notes.forEach(n => byLane[n.lanes[0]].push(n.time));
  const clear = (lane, time) => byLane[lane].every(t => Math.abs(t - time) >= SAME_LANE || Math.abs(t - time) < 1e-6);
  const candidates = [];
  notes.forEach((note, i) => {
    if (note.source === 'rhythm' || (note.step !== 0 && note.step !== 8)) return;
    const before = i > 0 ? (note.time - notes[i - 1].time) / beat : Infinity;
    const after = i < notes.length - 1 ? (notes[i + 1].time - note.time) / beat : Infinity;
    if (before < rule.before || after < rule.after) return;
    const refrain = note.type === 'chorus' || note.type === 'drop';
    const priority = (note.step === 0 ? 2 : 1) + (refrain ? 1 : 0) + (i === notes.length - 1 ? 3 : 0) + Math.min(before, after, 4) * 0.25;
    candidates.push({ note, priority });
  });
  candidates.sort((a, b) => b.priority - a.priority || a.note.time - b.note.time);
  const chosen = [];
  for (const { note } of candidates) {
    if (chosen.length >= rule.most) break;
    if (chosen.some(t => Math.abs(t - note.time) < rule.apart * 4 * beat - 1e-6)) continue;
    const lane = note.lanes[0];
    const mirror = lanes - 1 - lane;
    const partner = [mirror, mirror + 1, mirror - 1, mirror + 2, mirror - 2]
      .find(l => l >= 0 && l < lanes && l !== lane && clear(l, note.time));
    if (partner === undefined) continue;
    note.lanes = [lane, partner].sort((a, b) => a - b);
    byLane[partner].push(note.time);
    chosen.push(note.time);
  }
}

function makeRunsAndTaps(arrangement, notes) {
  const { beat, song: { lanes } } = arrangement;
  const runs = [];
  for (const section of arrangement.sections) {
    const span = RUNS[section.type];
    if (span) {
      const from = (section.startBar + span[0]) * 4 * beat - 1e-6;
      const to = (section.startBar + span[1]) * 4 * beat - 1e-6;
      const members = notes.filter(n => n.time >= from && n.time < to);
      if (members.length >= 3) {
        const id = runs.length;
        members.forEach(n => { n.run = id; });
        runs.push({ id, type: section.type, start: members[0].time, end: members.at(-1).time, size: members.reduce((sum, n) => sum + n.lanes.length, 0) });
      }
    }
  }

  const taps = [];
  notes.forEach((note, index) => {
    for (const lane of note.lanes) {
      const midi = lane === note.lanes[0] ? note.lower ?? note.midi : note.midi;
      taps.push({ id: taps.length, time: note.time, beat: note.beat, lane, midi, source: note.source,
        chord: note.lanes.length > 1 ? index : null, run: note.run ?? null, result: null, hitAt: 0, error: 0 });
    }
  });
  taps.sort((a, b) => a.time - b.time || a.lane - b.lane);
  taps.forEach((tap, i) => { tap.id = i; });
  return { notes, taps, lanes, runs };
}
