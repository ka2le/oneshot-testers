import { parseChord, parseGrid, degreeMidi, degreeOf } from './theory.js';

// Turns a score from songs.js into timed instrument events plus the pitched
// and rhythmic moments the chart is built from. Beat 0 is the first downbeat.

const ENERGY = { intro: 0.42, verse: 0.68, chorus: 0.9, break: 0.32, build: 0.6, drop: 1, outro: 0.5 };
const PAN = { hat: 0.22, ohat: 0.28, shaker: -0.3, ride: 0.34, crash: -0.12, snare: 0.04, clap: -0.04 };
const perBar = (value, bar) => (Array.isArray(value) ? value[bar] : value);

// Pads sit around middle C without the root, which the bass already plays.
function voice(chord, center = 62) {
  let classes = chord.tones.map(t => (chord.root + t) % 12);
  if (classes.length > 4) classes = classes.slice(1);
  classes = [...new Set(classes)];
  return classes.map(pc => pc + 12 * Math.round((center - pc) / 12)).sort((a, b) => a - b);
}

function bassStep(symbol, chord) {
  const third = chord.tones[1] ?? 4;
  const seventh = chord.tones.find(t => t === 10 || t === 11) ?? 10;
  return { 1: 0, 2: 2, 3: third, 4: 5, 5: 7, 6: 9, 7: seventh, 8: 12, b: 10 }[symbol] ?? 0;
}

export function arrange(song) {
  const beat = 60 / song.bpm;
  const events = [];
  const moments = [];
  const sections = [];
  const automation = [];
  let seed = 9001 + song.level * 77;
  const jitter = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  };
  const add = (at, kind, props = {}) => events.push({ beat: at, kind, midi: null, gate: 0.25, vel: 1, pan: PAN[kind] ?? 0, stem: 'back', ...props });
  const low = song.sound.bassLow ?? 31;
  let bar = 0;

  song.sections.forEach((section, index) => {
    const bars = section.chords.length;
    const type = section.type;
    const next = song.sections[index + 1];
    sections.push({ type, startBar: bar, bars, energy: ENERGY[type], again: !!section.again });
    if (type === 'intro') automation.push({ type: 'lowpass', from: bar * 4, to: (bar + bars) * 4, f0: 420, f1: 15000 });
    if (type === 'build') automation.push({ type: 'highpass', from: bar * 4, to: (bar + bars) * 4, f0: 25, f1: 560 });
    for (let b = 0; b < bars; b++, bar++) {
      const at = bar * 4;
      const chord = parseChord(section.chords[b]);
      const scale = section.scales?.[b] || song.scale;
      const voicing = voice(chord);
      const last = b === bars - 1;
      const bassRoot = low + (((chord.bass - low) % 12) + 12) % 12;

      // Drums.
      if (type === 'build') {
        const grid = parseGrid(section.chart?.[b]);
        for (const n of grid.notes) {
          const progress = (b * 16 + n.step) / (bars * 16);
          add(at + n.step / 4, 'snare', { vel: 0.5 + 0.55 * progress });
        }
        if (!last) for (let s = 0; s < 16; s += 4) add(at + s / 4, 'kick', { vel: 0.9 });
        if (b > 0) for (let s = 2; s < (last ? 14 : 16); s += 4) add(at + s / 4, 'hat', { vel: 0.35 + 0.5 * (b / bars) });
      } else {
        const groove = song.grooves[perBar(section.groove, b)];
        if (groove) for (const [instrument, grid] of Object.entries(groove)) {
          [...grid].forEach((cell, step) => {
            if (cell === '.' || cell === '-') return;
            let vel = cell === 'X' ? 1.15 : cell === 'o' ? 0.45 : 1;
            if (instrument === 'hat' || instrument === 'shaker') vel *= step % 4 === 2 ? 1 : step % 4 === 0 ? 0.74 : 0.52;
            const kind = instrument === 'ghost' ? 'snare' : instrument;
            if (instrument === 'ghost') vel *= 0.4;
            add(at + step / 4, kind, { vel: vel * (1 + jitter() * 0.12) });
          });
        }
      }
      const loud = type === 'chorus' || type === 'drop';
      if (b === 0 && ['verse', 'chorus', 'drop', 'outro'].includes(type)) add(at, 'crash', { vel: loud ? 1 : 0.62 });
      if (b === 4 && loud) add(at, 'crash', { vel: 0.6 });
      if (type === 'outro' && b === 2) add(at, 'crash', { vel: 0.9 });
      if (b === 0 && type === 'drop') add(at, 'impact', { vel: section.again ? 0.7 : 1 });
      if (b === 0 && type === 'chorus') add(at, 'impact', { vel: 0.5 });
      if (last && ['verse', 'chorus', 'drop'].includes(type) && next && next.type !== 'build') {
        [12, 13, 14, 15].forEach((s, i) => add(at + s / 4, 'snare', { vel: 0.28 + i * 0.12 }));
      }
      if (type === 'intro' && last) add(at, 'riser', { gate: 4, vel: 0.5 });
      if (type === 'build' && b === 0) add(at, 'riser', { gate: bars * 4 - 0.5, vel: 1 });

      // Bass.
      const bassName = type === 'build' ? (last ? null : 'build') : perBar(section.bass, b);
      const bassGrid = bassName === 'build' ? '1.1.1.1.1.1.1.1.' : bassName ? song.bass[bassName] : null;
      if (bassGrid) for (const n of parseGrid(bassGrid).notes) {
        const gate = bassName === 'build' ? 0.4 : (n.length / 4) * 0.92;
        add(at + n.step / 4, 'bass', { midi: bassRoot + bassStep(n.symbol, chord), gate, vel: n.step % 4 === 0 ? 1 : 0.86 });
      }

      // Pads ring through each bar; the final chord of the song is held.
      const finalHold = type === 'outro' && b === bars - 2;
      if (!(type === 'outro' && last)) {
        const gate = type === 'build' && last ? 3.5 : finalHold ? 8 : 4;
        voicing.forEach((midi, i) => add(at, 'pad', {
          midi, gate, vel: type === 'break' ? 1.15 : type === 'intro' ? 0.85 : 1,
          pan: [-0.42, 0.3, -0.18, 0.46][i % 4],
        }));
      }

      // Chord stabs and arpeggios.
      const stabName = perBar(section.stab, b);
      if (song.sound.stab && stabName && song.stab?.[stabName]) {
        for (const n of parseGrid(song.stab[stabName]).notes) {
          voicing.forEach((midi, i) => add(at + n.step / 4, 'stab', { midi: midi + 12, gate: 0.22, vel: 0.9, pan: [-0.3, 0.25, -0.1, 0.35][i % 4] }));
        }
      }
      const arpName = type === 'build' ? null : perBar(section.arp, b);
      if (arpName && song.arp?.[arpName]) {
        const up = voicing.map(m => m + 12);
        for (const n of parseGrid(song.arp[arpName]).notes) {
          const i = Number(n.symbol);
          if (!Number.isFinite(i)) continue;
          const midi = up[i % up.length] + 12 * Math.floor(i / up.length);
          add(at + n.step / 4, 'arp', { midi, gate: Math.max(0.25, n.length / 4) * 0.9, vel: n.step % 4 === 0 ? 1 : 0.8, pan: (n.step / 2) % 2 ? 0.34 : -0.34 });
        }
      }

      // The melody: lead (or bells in the break) feeds the chart.
      for (const [kind, lines] of [['lead', section.lead], ['bell', section.bell]]) {
        const grid = parseGrid(lines?.[b]);
        const pairs = section.pairs?.[b]?.split(' ');
        for (const [i, n] of grid.notes.entries()) {
          const degree = degreeOf(n.symbol);
          if (degree === null) continue;
          const midi = degreeMidi(song.base, scale, degree);
          const when = at + n.step / 4;
          const gate = kind === 'bell' ? Math.min(2.5, n.length / 4) : (n.length / 4) * 0.94;
          add(when, kind, { midi: kind === 'bell' ? midi + 12 : midi, gate, vel: n.step % 4 === 0 ? 1 : 0.9, stem: 'lead' });
          // Authored pairs have a real lower voice, played by the left pad.
          const pair = pairs?.[i];
          let lower;
          if (pair && pair !== '-') {
            const interval = [4, 3, 7, 5, 9, 8].find(d => voicing.some(v => (midi - d - v) % 12 === 0));
            lower = midi - (interval ?? 12);
            add(when, 'lead2', { midi: lower, gate, vel: 1.65, stem: 'lead' });
          } else if (kind === 'lead' && section.harmony) add(when, 'lead2', { midi: midi - 12, gate, vel: 0.85, pan: 0.12 });
          moments.push({ beat: when, midi, source: kind, section: index, step: n.step, bar: b, type,
            pair: lower == null ? null : [...pair].map(Number), lower });
        }
      }
      const rhythm = type === 'intro' || type === 'build' ? parseGrid(section.chart?.[b]) : null;
      if (rhythm) for (const n of rhythm.notes) {
        const lane = Number(n.symbol);
        moments.push({ beat: at + n.step / 4, lane: Number.isInteger(lane) ? lane : null, source: 'rhythm', section: index, step: n.step, bar: b, type });
      }
    }
  });

  events.sort((a, b) => a.beat - b.beat);
  moments.sort((a, b) => a.beat - b.beat);
  const musicEnd = bar * 4 * beat;
  return { song, beat, events, moments, sections, automation, bars: bar, musicEnd, duration: musicEnd + 2.6 };
}

// The energy curve the visuals follow, from 0 to 1 at a given song time.
export function energyAt(arrangement, time) {
  const position = time / arrangement.beat / 4;
  const section = arrangement.sections.find(s => position < s.startBar + s.bars) ?? arrangement.sections.at(-1);
  if (!section) return 0.4;
  if (section.type === 'build') return 0.55 + 0.45 * Math.max(0, Math.min(1, (position - section.startBar) / section.bars));
  return section.energy;
}
