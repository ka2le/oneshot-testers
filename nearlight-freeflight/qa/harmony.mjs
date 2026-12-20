// Lists lead and bell notes that clash with the chord under them: a half step
// above a chord tone, or a tritone over the root, held or on a beat.
// Run: node qa/harmony.mjs
import { SONGS } from '../src/songs.js';
import { parseChord, parseGrid, degreeMidi, degreeOf } from '../src/theory.js';

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
for (const song of SONGS) {
  let total = 0;
  const clashes = [];
  let bar = 0;
  for (const section of song.sections) {
    section.chords.forEach((name, b) => {
      const chord = parseChord(name);
      const tones = chord.tones.map(t => (chord.root + t) % 12);
      const scale = section.scales?.[b] || song.scale;
      for (const lines of [section.lead, section.bell]) {
        for (const n of parseGrid(lines?.[b]).notes) {
          const degree = degreeOf(n.symbol);
          if (degree === null) continue;
          total++;
          const pc = degreeMidi(song.base, scale, degree) % 12;
          if (tones.includes(pc)) continue;
          const avoid = tones.some(t => (pc - t + 12) % 12 === 1) || (pc - chord.root + 12) % 12 === 6;
          if (avoid && (n.step % 4 === 0 || n.length >= 3)) {
            clashes.push(`bar ${bar + b + 1} (${section.type}) beat ${1 + n.step / 4}: ${NAMES[pc]} over ${name}`);
          }
        }
      }
    });
    bar += section.chords.length;
  }
  console.log(`${song.title}: ${total} melody notes, ${clashes.length} to listen for`);
  for (const line of clashes) console.log(`  ${line}`);
}
