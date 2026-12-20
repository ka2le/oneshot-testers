// Authored four-bar hand shapes. Each row repeats with the music's four-bar phrases.
const shapes = [
  [2,3,1,4,2,3,4,1],
  [3,2,4,1,3,2,1,4],
  [1,2,3,4,3,2,4,1],
  [4,3,2,1,2,3,1,4]
];
const chordEvery = [24,6,5,4,5];

// Lane indices follow the left-to-right visible layout. Times follow the score's actual accents.
export function createChart(track) {
  const theme = track.theme ?? 0;
  const notes = [];
  let previousBeat = -10;
  let ordinal = 0;
  const groups = new Map();
  for (const a of track.accents || []) {
    if (!['lead','kick','snare'].includes(a.kind)) continue;
    if (!groups.has(a.beat)) groups.set(a.beat, new Set());
    groups.get(a.beat).add(a.kind);
  }
  for (const [beat,kinds] of [...groups].sort((a,b)=>a[0]-b[0])) {
    if (beat < 2 || beat * track.beat > track.duration - track.beat) continue;
    const section = track.sections.find(s => beat >= s.startBar*4 && beat < (s.startBar+s.bars)*4);
    if (!section) continue;
    const bar = Math.floor(beat/4), localBar = bar-section.startBar;
    const phase = beat%4;
    const quiet = section.name === 'intro' || section.name === 'break' || section.name === 'outro';
    // Quiet passages follow the pulse; full passages privilege melody and backbeat.
    const selected = quiet ? (phase===0 || phase===2) && (kinds.has('kick') || kinds.has('snare')) :
      kinds.has('lead') || kinds.has('snare') || (kinds.has('kick') && (phase===0 || theme===4));
    if (!selected) continue;
    // Leave a breath at the end of every fourth phrase and at transitions.
    if (localBar%4===3 && phase>=3 && section.name !== 'finale') continue;
    const minGap = quiet ? 1 : theme===0 ? .75 : .5;
    if (beat-previousBeat < minGap) continue;
    const shape = shapes[(Math.floor(localBar/4)+theme)%shapes.length];
    let lane = shape[(localBar%4*2 + Math.floor(phase*2))%shape.length];
    // Outer keys arrive after the initial four-bar tutorial phrase.
    if (track.lanes===6 && bar>=4 && !quiet && (Math.floor(beat*2)%4===0)) lane = (Math.floor(ordinal/3)%2) ? 5 : 0;
    if (track.lanes===6 && bar>=8 && section.name==='finale' && localBar%4===0 && phase===2) lane = 5;
    if (notes.length && beat-previousBeat < 1 && notes.at(-1).lanes.includes(lane)) lane = 5-lane;
    notes.push({time:beat*track.beat, lanes:[lane], beat, section:section.name, ordinal:ordinal++});
    previousBeat=beat;
  }
  let lastChord=-100, eligible=0, chordCount=0;
  for (let i=0;i<notes.length;i++) {
    const n=notes[i], prev=notes[i-1], next=notes[i+1];
    if (!prev || !next || ['intro','break','outro'].includes(n.section)) continue;
    const clearance=theme===4 ? .5 : 1;
    if (n.beat-lastChord<4 || n.beat-prev.beat<clearance || next.beat-n.beat<clearance) continue;
    if (++eligible%chordEvery[theme]!==0) continue;
    // Compact two-finger intervals suit the contiguous left-to-right key layout.
    const pair = theme===4 && chordCount%5===4 ? (chordCount%2 ? [1,2] : [3,4]) :
      track.lanes===6 && n.beat>=32 && chordCount%3===2 ? (chordCount%2 ? [0,2] : [3,5]) :
      chordCount%2 ? [1,3] : [2,4];
    n.lanes=pair; lastChord=n.beat; chordCount++;
  }
  return notes.map(({time,lanes})=>({time,lanes}));
}



