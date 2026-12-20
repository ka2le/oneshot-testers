// Small music-theory helpers shared by the scores, the arranger and the chart.
// Melodies are written as scale degrees so a phrase can move between keys and
// so the chart can read the contour of the tune directly.

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
};

const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteValue(name) {
  let value = LETTER[name[0]];
  if (value === undefined) throw new Error(`Unknown note ${name}`);
  for (const mark of name.slice(1)) value += mark === '#' ? 1 : mark === 'b' ? -1 : 0;
  return (value + 12) % 12;
}

const QUALITIES = {
  '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], dim: [0, 3, 6],
  7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10],
  6: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus2: [0, 2, 7], sus4: [0, 5, 7],
  add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14], 9: [0, 4, 7, 10, 14],
  maj9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], '7sus4': [0, 5, 7, 10],
};

// "Bbmaj7", "F#m", "C/E"
export function parseChord(symbol) {
  const match = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(symbol);
  if (!match || !QUALITIES[match[2]]) throw new Error(`Unknown chord ${symbol}`);
  const root = noteValue(match[1]);
  return { symbol, root, tones: QUALITIES[match[2]], bass: match[3] ? noteValue(match[3]) : root };
}

export function degreeMidi(base, scale, degree) {
  const steps = SCALES[scale];
  if (!steps) throw new Error(`Unknown scale ${scale}`);
  const octave = Math.floor(degree / 7);
  return base + 12 * octave + steps[((degree % 7) + 7) % 7];
}

// 0-9 then A-L for degrees 10-21; z..t for degrees -1..-7.
const HIGH = '0123456789ABCDEFGHIJKL';
const LOW = 'zyxwvut';
export function degreeOf(symbol) {
  const high = HIGH.indexOf(symbol);
  if (high >= 0) return high;
  const low = LOW.indexOf(symbol);
  return low >= 0 ? -(low + 1) : null;
}

// One bar is sixteen sixteenth-note cells. A symbol starts a note, '-' holds
// it and '.' is silence. Spaces are ignored so bars can be grouped by beat.
export function parseGrid(text = '') {
  const cells = String(text).replace(/\s+/g, '');
  const notes = [];
  for (let i = 0; i < cells.length; i++) {
    const symbol = cells[i];
    if (symbol === '-' || symbol === '.') continue;
    let length = 1;
    while (cells[i + length] === '-') length++;
    notes.push({ step: i, symbol, length });
  }
  return { notes, steps: cells.length };
}
