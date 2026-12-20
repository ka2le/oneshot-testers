# Nearlight Pulse: Free Flight

An experiment on a copy of Nearlight Pulse (`../nearlight-pulse` is
untouched). Free Flight keeps the original five charts and adds six medium
destinations, remappable keys and a flight through open space.

- No road surface, rails or fret lines. The lanes are lines of starlight
  floating in space, with starlight streaming past on every side, below too.
- The flight line drifts and swoops in long, slow waves (sideways and up and
  down). The bends are fixed in the world, so a note rides its bend all the
  way in at one constant speed, and every bend straightens out at the strike
  line: the pads never move, only the space ahead does. Busier music and boost
  swoop a little wider; the count-in flies straight; reduced motion keeps it
  nearly straight.
- The camera banks into turns (up to about 4.5 degrees) and the ship leans
  with it; the world in the sky sits where the line is heading.
- The beat still arrives with the notes: a row of light beads across the lane
  lines on every beat, and a faint ring you fly through on every bar.
- Build: `npm run build` writes `OneShot/Nearlight-Pulse-FreeFlight.html`.
  Dev server port 45110. Settings and records are shared with Nearlight Pulse.

## Play

- Double-click `OneShot/Nearlight-Pulse-FreeFlight.html`. It is one self-contained file
  with no downloads; the music is synthesised in the browser on first launch.
- Or run the source with `npm start` here, then open http://127.0.0.1:45110.
- Rebuild the single file after a change: `npm run build`. It uses the
  esbuild install in `OneShot/source/node_modules`.

Play with `A S D F G H` or `1 2 3 4 5 6`. Four-lane songs use the first
four keys of either row and also accept the arrows. Use arrows and Enter in
the menu, Esc to pause, or tap the lanes on a touch screen.

In **Settings → Lane keys**, select a key in either row and press its replacement.
If the key is in use, the two bindings swap. Esc cancels listening. Changes
save locally, and **Reset keys** restores both rows without changing audio or timing.

## Songs

| # | Song | World | Style | Tempo | Lanes |
|---|---|---|---|---|---|
| 1 | Lantern Drift | Amberlight | Warm chill, flute lead | 90 | 4 |
| 2 | Glass Orbit | Glasswing | Synth funk | 110 | 4 |
| 3 | Twin Suns | Coralie | Downbeat doubles | 96 | 4 |
| 4 | Slipstream | Viridian | Fast climbs | 146 | 4 |
| 5 | Far Signal | Iris Veil | Wide jumps | 102 | 6 |
| 6 | Binary Bloom | Bluebell | Offbeat doubles | 112 | 4 |
| 7 | Firetrail | Citrine | Fast alternating bursts | 158 | 4 |
| 8 | Parallax | Meridian | Syncopated jumps | 116 | 6 |
| 9 | Tidal Comet | Tidewell | Deep house | 124 | 4 |
| 10 | Starforge | Forgeheart | Trance | 138 | 6 |
| 11 | Last Horizon | Event Rim | Drum and bass | 164 | 6 |

Every song is written as a score in `src/songs.js` or `src/medium.js` (chords, grooves and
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

Twin Suns and Binary Bloom use hand-written pair patterns. The left pad plays
a lower harmony and the right plays the tune. The new speed and six-lane
tracks use single notes throughout.

In the original five charts, the gap before and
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
| `src/songs.js`, `src/medium.js` | The catalogue and scores |
| `src/keys.js` | Key bindings and remapping |
| `src/theory.js` | Scales, chords, degree and grid parsing |
| `src/compose.js` | Turns a score into timed instrument events |
| `src/synth.js` | Offline synthesiser and mix (backing stem + lead stem) |
| `src/chart.js` | Builds the playable chart from the melody |
| `src/judge.js` | Timing windows, grades and scoring |
| `src/audio.js` | Playback, the song clock, hit sounds, previews |
| `src/stage.js` | The 3D road, starlight, notes, golden runs, the ship and hit effects (canvas) |
| `src/sky.js` | The worlds, painted procedurally |
| `src/ui.js`, `src/style.css` | Menu, HUD and overlays |
| `src/main.js` | Game flow, input and the frame loop |

## Checks

- `node qa/charts.mjs`: score grids are whole bars; chart density, gaps and lane use.
- `node qa/harmony.mjs`: melody notes that clash with their chord.
- `node qa/render.mjs`: writes each song as a WAV to `qa/out/` for listening.
- `node qa/play.mjs`: plays the built game headlessly with a simulated player
  and saves screenshots to `qa/out/` (needs Playwright with Chromium).
