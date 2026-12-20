// Six medium flights. On the two duet scores, each entry in "pairs"
// describes one melody attack, in order. A dash leaves it solo, 03 means
// strike the outside pads together. The arranger voices the lower part.
const medium = { level: 2, difficulty: 'Medium', autoDoubles: false };
const intro = (chords, a, b) => ({
  type: 'intro', chords, groove: ['intro', 'intro', 'pulse', 'pulse'],
  bass: [null, 'intro', 'intro', 'intro'], arp: [null, 'intro', 'intro', 'intro'],
  chart: ['', '', a, b],
});
const verse = (chords, lead, pairs) => ({ type: 'verse', chords, groove: 'verse', bass: 'verse', arp: 'verse', lead, pairs });
const refrain = (type, chords, lead, pairs) => ({
  type, chords, groove: 'chorus', bass: 'chorus', arp: 'chorus', harmony: type === 'drop', lead, pairs,
});
const bridge = (chords, bell) => ({ type: 'break', chords, groove: 'break', bass: 'break', arp: 'break', bell });
const build = (chords, chart) => ({ type: 'build', chords, chart });
const outro = (chords, lead) => ({
  type: 'outro', chords, groove: ['intro', 'intro', null, null], bass: ['intro', 'intro', 'break', null],
  lead: [...lead, '................'],
});
const twice = bars => [...bars, ...bars];

const twinVerse = twice(['Gmaj7', 'Bm7', 'Em7', 'Cmaj7']);
const twinHook = ['Cmaj7', 'D', 'Bm7', 'Em7', 'Cmaj7', 'D', 'G', 'G'];
const twins = {
  ...medium, id: 'twins', title: 'Twin Suns', world: 'Coralie', theme: 5, focus: 'Doubles',
  blurb: 'Alternate the outer and inner pairs on the downbeats. Let the flute answer with single notes.',
  bpm: 96, scale: 'major', base: 67, lanes: 4,
  sound: { kit: 'soft', bass: 'funk', pad: 'warm', arp: 'ep', lead: 'flute', bell: 'chime',
    reverb: 0.32, delay: 0.25, pump: 0.28, bassLow: 32 },
  grooves: {
    intro: { kick: 'x.......x.......', shaker: '..x...x...x...x.' },
    pulse: { kick: 'x.......x.......', clap: '....x.......x...', hat: '..x...x...x...x.' },
    verse: { kick: 'X.....o.x.....x.', clap: '....x.......x...', hat: 'x.o.x.o.x.o.x.o.', shaker: '...o...x...o...x' },
    chorus: { kick: 'X.....x.X.x.....', clap: '....x.......x...', hat: 'x.xox.x.x.xox.x.', ohat: '..............x.' },
    break: { shaker: '..x...o...x...o.' },
  },
  bass: { intro: '1-------5-------', verse: '1---..5-8---..5-', chorus: '1-----8-5---3-5-', break: '1---------------' },
  arp: { intro: '0.....2.1.....3.', verse: '..0...2...1...3.', chorus: '0...2.1.3...2.1.', break: '3.......1...2...' },
  sections: [
    intro(['Gmaj7', 'Bm7', 'Em7', 'D'], '0.......3.......', '1...2...0...3...'),
    verse(twinVerse, [
      '4-------2---0---', '4-------6---4---', '5---4---2-------', '3-------2-4-0---',
      '4-------7---4---', '6-------4---2---', '5---7---9-------', '7-------3---4---',
    ], ['03 - -', '12 - -', '03 - 12', '03 - - -', '12 03 -', '03 12 -', '12 - 03', '03 - -']),
    refrain('chorus', twinHook, [
      '7---5---7---9---', '8-------6---4---', '6---4---6---8---', '9-------7-------',
      'A---9---7---5---', '8-------6---8---', '9---8---7-------', '4-------....2-4-',
    ], ['03 - 12 -', '03 12 -', '03 - 12 -', '03 12', '13 - 02 -', '13 02 -', '03 - 12', '03 - -']),
    bridge(['Em7', 'Cmaj7', 'G', 'D'], ['5-------2-------', '3-------0-------', '4---2---0-------', '1---------------']),
    build(['C', 'C', 'D', 'D'], ['0...3...1...2...', '3...0...2...1...', '0.1.2.3.2...1...', '3.2.1.0.1...2...']),
    refrain('drop', twinHook, [
      '7---5---7---9---', '8---6---4-------', '6---4---6---8---', '9-------7---5---',
      'A---9---7---5---', '8---6---8---B---', '9---8---7---4---', '7---------------',
    ], ['03 - 12 -', '03 - 12', '02 - 13 -', '13 02 -', '03 - 12 -', '12 - 03 -', '13 02 12 -', '03']),
    outro(['C', 'D', 'G', 'G'], ['5-------3-------', '4-------6-------', '7---------------']),
  ],
};

const slipVerse = twice(['D', 'A', 'Bm7', 'G']);
const slipHook = ['G', 'A', 'D', 'Bm7', 'G', 'A', 'Asus4', 'D'];
const slip = {
  ...medium, id: 'slipstream', title: 'Slipstream', world: 'Viridian', theme: 6, focus: 'Speed',
  blurb: 'Ride fast four-key climbs through the rings. Catch your breath on the long notes.',
  bpm: 146, scale: 'major', base: 62, lanes: 4,
  sound: { kit: 'trance', bass: 'saw', pad: 'pump', arp: 'glass', lead: 'pluck', bell: 'glass',
    reverb: 0.24, delay: 0.2, pump: 0.48, bassLow: 33 },
  grooves: {
    intro: { kick: 'x...x...x...x...' },
    pulse: { kick: 'x...x...x...x...', hat: '..x...x...x...x.' },
    verse: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'o.x.o.x.o.x.o.x.', shaker: '...o...o...o...o' },
    chorus: { kick: 'X...x...x...x...', clap: '....x.......x...', ohat: '..x...x...x...x.', hat: 'xoooxoooxoooxooo' },
    break: { hat: '....o.......x...' },
  },
  bass: { intro: '..1---..1---..5-', verse: '..1...1...1...5.', chorus: '..1...8...1.5.8.', break: '1---------------' },
  arp: { intro: '0.1.2.3.2.1.2.1.', verse: '0...1...2...1...', chorus: '0.2.1.3.2.3.1.2.', break: '0...2...3...2...' },
  sections: [
    intro(['D', 'A', 'Bm', 'G'], '0...1...2...3...', '0.1.2.3.2...1...'),
    verse(slipVerse, [
      '0-1-2-4-2-------', '1---4---1-------', '2-4-5-7-5-------', '3---5---3-------',
      '0-1-2-4-2---4---', '6---4---8-------', '9-8-7-5-7-------', '3---5---7---5---',
    ]),
    refrain('chorus', slipHook, [
      '3-4-5-7-5---7---', '8---6---4-------', '4-6-7-9-7---9---', 'B-------9---7---',
      '3-4-5-7-5---A---', '8-7-6-4-6-------', '4---7---8---7---', '9---------------',
    ]),
    bridge(['Bm', 'G', 'D', 'A'], ['5-------2-------', '3-------5-------', '7-------4-------', '6---4---1-------']),
    build(['G', 'G', 'A', 'A'], ['0...1...2...3...', '3...2...1...0...', '0.1.2.3.0.1.2.3.', '2.1.0.1.2.3.2...']),
    refrain('drop', slipHook, [
      '3-4-5-7-5---7---', '8---6---4---6---', '4-6-7-9-7-9-B---', '9-------5---4---',
      '3-4-5-7-5-7-A---', '8-7-6-4-6---4---', '7-8-9-B-9-8-7---', '7---------------',
    ]),
    outro(['G', 'A', 'D', 'D'], ['A---9---7-------', '8---6---4-------', '7---------------']),
  ],
};

const signalVerse = twice(['Em', 'Cmaj7', 'G', 'D']);
const signalHook = twice(['Am', 'G', 'D', 'Em']);
const signal = {
  ...medium, id: 'signal', title: 'Far Signal', world: 'Iris Veil', theme: 7, focus: 'Six-lane jumps',
  blurb: 'A low call and a high reply. Jump from edge to edge, then work your way inward.',
  bpm: 102, scale: 'minor', base: 64, lanes: 6,
  sound: { kit: 'punch', bass: 'sub', pad: 'dark', arp: 'pluck', lead: 'glass', bell: 'chime',
    reverb: 0.41, delay: 0.35, pump: 0.35, bassLow: 31 },
  grooves: {
    intro: { kick: 'x.......x.......' },
    pulse: { kick: 'x.......x.......', snare: '....x.......x...' },
    verse: { kick: 'x.....x...x.....', snare: '....x.......x...', hat: '..x...x...x...xo', ghost: '.........o......' },
    chorus: { kick: 'x.....x.x.....x.', snare: '....x.......x...', hat: 'x.xox.x.x.xox.x.', ride: 'x.......x.......' },
    break: { shaker: 'x...o...x...o...' },
  },
  bass: { intro: '1---------------', verse: '1-----5---8-----', chorus: '1---..8-1---5-8-', break: '1-------5-------' },
  arp: { intro: '0.......3.......', verse: '..0...2...1...3.', chorus: '0...2.1...3...1.', break: '0...2...1...3...' },
  sections: [
    intro(['Em', 'C', 'G', 'D'], '0.......5.......', '1...4...2...3...'),
    verse(signalVerse, [
      '0---9---2---7---', '3---A---5-------', 'B---2---9---4---', '8---1---6-------',
      '0---B---2---9---', '3---7---5---A---', '2---B---4---9---', '1---8---3---6---',
    ]),
    refrain('chorus', signalHook, [
      '3---C---5---A-9-', '2---B---4---9---', '1---A---3---8-6-', '0---B---2---7---',
      'C---3---A---5-7-', 'B---2---9---4---', 'A---1---8---3-6-', 'B---0---7-------',
    ]),
    bridge(['C', 'G', 'D', 'Em'], ['0-------7-------', '2-------9-------', '8-------1-------', '7-------0-------']),
    build(['C', 'C', 'D', 'D'], ['0...5...0...5...', '1...4...1...4...', '0...5...1...4...', '2.3.1.4.0...5...']),
    refrain('drop', signalHook, [
      '3---C---5---A-7-', '2---B---4---9-6-', '1---A---3---8-6-', '0---B---2---9---',
      'C---3---A---5-7-', 'B---2---9---4-6-', 'A---1---8---3-6-', 'B---0---7-------',
    ]),
    outro(['C', 'D', 'Em', 'Em'], ['3-------A-------', '1-------8-------', '7---------------']),
  ],
};

const bloomVerse = twice(['Gm7', 'Ebmaj7', 'Bb', 'F']);
const bloomHook = ['Ebmaj7', 'F', 'Dm7', 'Gm7', 'Ebmaj7', 'F', 'Bb', 'Bb'];
const bloom = {
  ...medium, id: 'bloom', title: 'Binary Bloom', world: 'Bluebell', theme: 8, focus: 'Doubles',
  blurb: 'Two stars pulse out of step. Switch partners on the backbeat and catch the offbeat doubles.',
  bpm: 112, scale: 'major', base: 58, lanes: 4,
  sound: { kit: 'house', bass: 'funk', pad: 'soft', arp: 'ep', lead: 'glass', bell: 'glass',
    reverb: 0.25, delay: 0.19, pump: 0.42, bassLow: 34 },
  grooves: {
    intro: { kick: 'x.......x.......', hat: '..x...x...x...x.' },
    pulse: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: '..x...x...x...x.' },
    verse: { kick: 'x.....x.x..x....', clap: '....X.......X...', hat: 'x.xox.x.x.xox.x.', ohat: '..............x.' },
    chorus: { kick: 'x...x...x...x...', clap: '....X.......X...', hat: 'ooxo.xo.ooxo.xo.', ohat: '......x.......x.' },
    break: { shaker: '..x...o...x...o.' },
  },
  bass: { intro: '1-----5-8-------', verse: '1..8..5.1..3..5.', chorus: '1.8...1.5.8...5.', break: '1---------------' },
  arp: { intro: '0.....2...1...3.', verse: '..0...1...3...2.', chorus: '..2...3...1...2.', break: '0.......3.......' },
  sections: [
    intro(['Gm7', 'Ebmaj7', 'Bb', 'F'], '1...3...0...2...', '1...2...0.1.3...'),
    verse(bloomVerse, [
      '5---9---7---B---', '7---A---5---7---', '4---9---7---B---', '6---8---4-------',
      '5---9-----7---B-', '7---A-----5---7-', '4---9---7---B---', '8---6---4---6---',
    ], ['- 02 - 13', '- 02 - 13', '- 03 - 12', '- 03 -', '- 13 - 02', '- 13 - 02', '- 12 - 03', '12 - 03 -']),
    refrain('chorus', bloomHook, [
      'A-----7-----5---', '8-----6-----4---', '9---B---6---9---', '7---9---5-------',
      'A-----7-----5---', '8-----6-----4---', 'B---9---7---4---', '7-------9-------',
    ], ['03 12 03', '12 03 12', '- 02 - 13', '- 02 13', '13 02 13', '02 13 02', '03 - 12 -', '03 12']),
    bridge(['Gm', 'Eb', 'Bb', 'F'], ['9-----7-----5---', '7-----5-----3---', '4-------2-------', '1-------4-------']),
    build(['Eb', 'Eb', 'F', 'F'], ['0...2...1...3...', '3...1...2...0...', '0.2.1.3.0...2...', '1.3.0.2.1...3...']),
    refrain('drop', bloomHook, [
      'A-----7-----5---', '8-----6-----4---', '9---B---6---9---', '7---9---5---7---',
      'A-----7-----C---', '8-----B-----D---', 'B---9---7---4---', '7---------------',
    ], ['03 12 03', '12 03 12', '02 13 - 02', '13 02 - 13', '12 03 12', '03 12 03', '02 13 02 13', '03']),
    outro(['Eb', 'F', 'Bb', 'Bb'], ['A-----7-----5---', '8-----6-----4---', '7---------------']),
  ],
};

const fireVerse = twice(['Am', 'G', 'F', 'G']);
const fireHook = ['F', 'C', 'G', 'Am', 'F', 'C', 'G', 'Am'];
const fire = {
  ...medium, id: 'firetrail', title: 'Firetrail', world: 'Citrine', theme: 9, focus: 'Speed',
  blurb: 'Follow the breakbeat in short bursts. Alternate two keys, then shift the pattern up a lane.',
  bpm: 158, scale: 'minor', base: 57, lanes: 4,
  sound: { kit: 'dnb', bass: 'reese', pad: 'warm', arp: 'pluck', lead: 'saw', bell: 'chime',
    reverb: 0.26, delay: 0.2, pump: 0.38, bassLow: 31 },
  grooves: {
    intro: { kick: 'x.......x.......', hat: '..x...x...x...x.' },
    pulse: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
    verse: { kick: 'x.........x.....', snare: '....x.......x...', ghost: '.......o.......o', hat: 'x.x.x.x.x.x.x.x.' },
    chorus: { kick: 'x.....x...x.....', snare: '....x.......x...', hat: 'x.xox.x.x.xox.x.', ride: 'x...x...x...x...' },
    break: { hat: '..x...x...x...x.' },
  },
  bass: { intro: '1---------------', verse: '1-------..5-8---', chorus: '1-----8---5---8-', break: '1---------------' },
  arp: { intro: '0.2.1.2.0.2.1.2.', verse: '0...2...1...2...', chorus: '0.1.2.3.2.1.2.1.', break: '0.......2.......' },
  sections: [
    intro(['Am', 'G', 'F', 'G'], '1...2...1...2...', '0.1.0.1.2...3...'),
    verse(fireVerse, [
      '4-7-4-7-9-------', '8---6---3-------', '5-7-5-7-A-------', '8---6---8-------',
      '4-7-4-7-9---B---', 'A---8---6-------', '5-7-5-7-A---C---', 'A---8---6---3---',
    ]),
    refrain('chorus', fireHook, [
      'C-A-C-A-7-------', 'B-9-B-9-6-------', 'A-8-A-8-6---8---', '7-------4---7---',
      'C-A-C-A-7---A---', 'B-9-B-9-6---9---', '8-6-8-6-3---6---', '7---------------',
    ]),
    verse(fireVerse, [
      '4---7-4-7-4-9---', '8-------6---3---', '5---7-5-7-5-A---', '8-------6---8---',
      '4---7-4-7-4-9---', '6---8-6-8-6-A---', '7---A-7-A-7-C---', 'A-------8---6---',
    ]),
    bridge(['F', 'C', 'G', 'Am'], ['A-------7-------', '9-------6-------', '8-------6-------', '7---------------']),
    build(['F', 'F', 'G', 'G'], ['0...1...0...1...', '2...3...2...3...', '0.1.0.1.2.3.2.3.', '1.2.1.2.1.2.3...']),
    refrain('drop', fireHook, [
      'C-A-C-A-7---A---', 'B-9-B-9-6---9---', 'A-8-A-8-6-8-A---', 'B-------9---7---',
      '5-7-5-7-A-7-A---', '6-9-6-9-B-9-B---', 'A-8-A-8-6-8-A---', '7---------------',
    ]),
    outro(['F', 'G', 'Am', 'Am'], ['A---7---5-------', '8---6---3-------', '7---------------']),
  ],
};

const arcVerse = twice(['Cm7', 'F', 'Eb', 'Bb']);
const arcHook = twice(['F', 'Dm7', 'Bb', 'Cm7']);
const arc = {
  ...medium, id: 'parallax', title: 'Parallax', world: 'Meridian', theme: 10, focus: 'Six-lane jumps',
  blurb: 'Chase a zigzag across six lanes. Listen for the quick jumps between beats.',
  bpm: 116, scale: 'dorian', base: 60, lanes: 6,
  sound: { kit: 'house', bass: 'roll', pad: 'soft', arp: 'glass', lead: 'pluck', bell: 'glass',
    reverb: 0.31, delay: 0.26, pump: 0.5, bassLow: 32 },
  grooves: {
    intro: { kick: 'x...x...x...x...' },
    pulse: { kick: 'x...x...x...x...', hat: '..x...x...x...x.' },
    verse: { kick: 'x...x...x...x...', clap: '....x.......x...', ohat: '..x...x...x...x.', shaker: 'x.oxo.x.x.oxo.x.' },
    chorus: { kick: 'x...x...x...x...', clap: '....x.......x...', hat: 'xoxoxoxoxoxoxoxo', ohat: '..x...x...x...x.' },
    break: { shaker: 'x...o.x.x...o.x.' },
  },
  bass: { intro: '..1...1...1...1.', verse: '..1...5...1...8.', chorus: '.11..15..18..15.', break: '1---------------' },
  arp: { intro: '0...3...1...2...', verse: '0..2..1.0..2..1.', chorus: '0.2.1.3.1.3.2.4.', break: '3...2...1...0...' },
  sections: [
    intro(['Cm7', 'F', 'Eb', 'Bb'], '0...4...1...5...', '3...0...5.2.4...'),
    verse(arcVerse, [
      '0---9-2---B---4-', 'A---3---C---5---', '2---B-4---D---6-', 'A---1---8---3---',
      'B---2-9---0---7-', 'C---5---A---3---', 'D---4-B---2---9-', 'A---1---8---6---',
    ]),
    refrain('chorus', arcHook, [
      '3---C-5-A---1---', '8---1-5-A---3---', '6---D-3-A---1---', 'B---2-7-0-------',
      'C---3-A-5---8---', '1---A-3-8---5---', 'D---3-A-1---6---', '2---B-4-7-------',
    ]),
    bridge(['Eb', 'Bb', 'F', 'Cm'], ['2-------B-------', 'A-------3-------', '1-------C-------', 'B-------0-------']),
    build(['Eb', 'Eb', 'F', 'F'], ['0...4...1...5...', '5...1...4...0...', '0.5.1.4.2...3...', '5.0.4.1.3.2.5...']),
    refrain('drop', arcHook, [
      '3---C-5-A---1-8-', '1---A-3-8---5---', '6---D-3-A---1-8-', '0---B-2-9---4---',
      'C---3-A-5---8-1-', 'A---1-8-3---5---', 'D---3-A-1---8-6-', 'B---0---7-------',
    ]),
    outro(['F', 'Bb', 'Cm', 'Cm'], ['3-------C-------', 'A-------1-------', '7---------------']),
  ],
};

export const MEDIUM = [twins, slip, signal, bloom, fire, arc];
