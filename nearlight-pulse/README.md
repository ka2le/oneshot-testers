# Nearlight Pulse

A ground-up rebuild of Nearlight. The theme and the core game are the same:
you surf light-speed travel on the rhythm, hitting each note as it crosses the
line. The songs, charts, timing, visuals and interface are all new. The
original game is untouched in `../nearlight`.

## Play

- Double-click `OneShot/Nearlight-Pulse.html`. It is one self-contained file
  with no downloads; the music is synthesised in the browser on first launch.
- Or run the source: `npm start` here, then open http://127.0.0.1:45109.
- Rebuild the single file after a change: `npm run build`. It uses the
  esbuild install in `OneShot/source/node_modules`.

Keys: `D F J K` on four-lane songs, `S D F J K L` on six-lane songs (number
keys work too). Arrows and Enter in the menu, Esc to pause. On touch screens,
tap the lanes.

## The five songs

| # | Song | World | Style | Tempo | Lanes |
|---|---|---|---|---|---|
| 1 | Lantern Drift | Amberlight | Warm chill, flute lead | 90 | 4 |
| 2 | Glass Orbit | Glasswing | Synth funk | 110 | 4 |
| 3 | Tidal Comet | Tidewell | Deep house | 124 | 4 |
| 4 | Starforge | Forgeheart | Trance | 138 | 6 |
| 5 | Last Horizon | Event Rim | Drum and bass | 164 | 6 |

Every song is written as a score in `src/songs.js` (chords, grooves and
melodies as scale degrees) and rendered offline in `src/synth.js`. The chart
is built from the melody itself, so every note you hit is a note you hear:
higher notes sit further right and the lanes follow the tune up and down.
Intros and builds have their own rhythm charts that land on drum hits.

## Golden runs and boost

Each song has four to six golden runs: a phrase of gold notes, each with a
turning gem, joined by a curved path of light that shows the line the ship
will surf. A tag rides in front of a run while it approaches.

- While you are in a run, the tag under the score counts its gold notes.
- Hit every note of a run (Almost counts) and you enter boost: every hit
  scores ×3 for as long as your streak lasts. The tag turns into a ×3 badge,
  the road and starlight turn gold, the jump speeds up and a short rush and
  arpeggio in the song's key plays.
- A miss, or mashing, ends the boost. Missing a gold note loses that run,
  and the tag says so.
- Clearing another run while boosted pays a bonus of 300 per note.
- The results screen shows runs cleared and points earned from boost.

## Two-note chords

Chords only appear where the music around them is calm: the gap before and
after must be long (a beat and a half on the easiest song, three quarters of
a beat on the hardest), they sit on strong beats, and the hardest songs keep
at least a bar between them. Easy songs get a few where the tune is already
slow; no slow passages were added to make room for them.

## How the timing works

- One clock: the song position comes from the audio output timestamp, so
  what you see, what you hear and how you are judged all agree. Key presses
  are judged by their event timestamp, not by the next frame.
- Windows are wider on the early side, because pressing slightly early is how
  people anticipate a beat: Perfect −52/+42 ms, Great −100/+84 ms, Almost
  −170/+140 ms. Almost keeps your combo. Early and late are never shouted;
  the results screen tells you your average and offers a one-click fix.
- Missing a note dims the melody until you hit the next one.
- Stray presses are free unless you are clearly mashing.
- Settings has a sync offset and a tap-along calibration for headphones or
  displays with lag.

## The road

The highway is a true perspective projection. Notes move at one constant
speed in the world, so their growth and acceleration on screen are what real
depth looks like. Beat lines and runway lights ride the same road at the same
speed: a note one beat away always sits on the next beat line, and bar posts
let you see and feel the bar before it arrives. A four-beat count-in with
clicks starts every song.

The lane lines are streams of stretched starlight: bright streaks flow down
them at note speed with beads of light overtaking, and loose starlight rushes
past on both sides of the road.

## The ship

The ship rides a board of light below the pads and surfs the tune: it glides
toward the lane of the next note and arrives as the note does, banking into
each carve and throwing spray off the board. It bobs on the beat and kicks on
every hit. A miss knocks it off its line: it is shoved sideways, wobbles,
glows red and its engines sputter before it springs back onto the tune.

## Code map

| File | What it does |
|---|---|
| `src/songs.js` | The five scores |
| `src/theory.js` | Scales, chords, degree and grid parsing |
| `src/compose.js` | Turns a score into timed instrument events |
| `src/synth.js` | Offline synthesiser and mix (backing stem + lead stem) |
| `src/chart.js` | Builds the playable chart from the melody |
| `src/judge.js` | Timing windows, grades and scoring |
| `src/audio.js` | Playback, the song clock, hit sounds, previews |
| `src/stage.js` | The 3D road, starlight, notes, golden runs, the ship and hit effects (canvas) |
| `src/sky.js` | The five worlds, painted procedurally |
| `src/ui.js`, `src/style.css` | Menu, HUD and overlays |
| `src/main.js` | Game flow, input and the frame loop |

## Checks

- `node qa/charts.mjs`: score grids are whole bars; chart density, gaps and lane use.
- `node qa/harmony.mjs`: melody notes that clash with their chord.
- `node qa/render.mjs`: writes each song as a WAV to `qa/out/` for listening.
- `node qa/play.mjs`: plays the built game headlessly with a simulated player
  and saves screenshots to `qa/out/` (needs Playwright with Chromium).
