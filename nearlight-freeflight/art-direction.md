# NEARLIGHT PULSE: art direction

You surf light-speed travel on the rhythm, riding a road of light toward a
world, and the music is the road. Everything on screen either shows the beat
that is coming or answers the note you just played. Nothing else earns a
place.

## The destinations

The menu is a flight chart. The wordmark sits top left with the five routes in
one list beneath it; each line carries number, name, world, tempo, difficulty
pips and best grade. The selected world fills the right side and a glass card
in front of it holds the facts (tempo, lanes, notes, length), the keys and the
launch button. The chorus of the selected song plays as a preview. In portrait
the world moves to the top and the list and card stack beneath it.

On launch the world glides from its menu spot to the vanishing point and grows
slowly over the song, so arriving is something you see.

## The road

- True perspective, one constant world speed. Notes, beat lines and runway
  lights share the road, so a note one beat away sits on the next beat line.
- Bars are marked by brighter lines with posts on the rails; every beat has a
  pair of runway lights. They brighten as they reach the strike line.
- The strike line, rails and pads pulse on the beat; the downbeat is stronger.
- Pads glow as their next note gets close, over the last beat.
- Notes are lit slabs in their lane colour with a white leading edge, a glow
  pool on the road and a short light trail behind them.
- Lane lines are stretched starlight: a faint glow along each line, bright
  streaks flowing at note speed with a white head, and beads that overtake
  them. Loose starlight streaks past beside and above the road.
- Golden notes are taller gold bars, the same gold in every lane, with a gem
  turning above them, a sheen that sweeps across, a gold ring on the road and
  a curved path of light joining the run. The path bends the way the ship
  will. "BOOST RUN" rides in front of a run while it approaches.
- Boost: rails, starlight, beat lines and the strike line warm to white-gold,
  streaks stretch, the sky's warp speeds up with golden streaks, and the ship
  gains a gold aura and longer flames. "BOOST ×3" is called over the sky,
  clear of the notes.

## The ship

A sleek light surfer: swept two-tone wings with flaps, accent stripes and
winglets, twin engine pods with glowing nozzles, canted tail fins, a long
fuselage with a lit canopy and a reactor slot that pulses on the beat. Wingtip
lights flash on the beat in the outer lanes' colours. It rides a crest of
light with two wake streams trailing back toward the camera.

It surfs the tune with a spring: it heads for the lane of the next note,
banks into the carve, throws spray off the outside edge, bobs on the beat and
kicks on hits. A miss shoves it off its line with a wobble, a red glow, red
sparks and sputtering engines.

## Feedback

- A hit flashes the pad, throws a short column of light and a few sparks, and
  sends a soft light running away up the lane. Perfect adds a white core.
- The grade floats up from its own pad, small, and gone in half a second.
  Almost and Miss are dimmer still. Early and late are never shown during
  play; the results screen reports the average and offers a sync fix.
- Every 25 combo a wave of light runs down the road.
- A miss dims the melody in the mix until the next hit.

## Worlds and colour

| World | Song | Body | Accent | Second |
|---|---|---|---|---|
| Amberlight | Lantern Drift | Banded gas giant with lantern moons | #FFB35C | #FF6F91 |
| Glasswing | Glass Orbit | Ice world with wide rings | #8FE3FF | #B9A6FF |
| Tidewell | Tidal Comet | Ocean planet, clouds, a passing comet | #4FF0D8 | #5AA8FF |
| Forgeheart | Starforge | A burning star with prominences | #FF8A4C | #FF4F7B |
| Event Rim | Last Horizon | Black hole, lensed light, accretion disc | #C3A6FF | #FF9AD5 |

All worlds are painted procedurally at runtime: lit spheres with noise
texture, a nebula and a star field per world, warp streaks during play.

Lane colours run warm to cool from left to right: four lanes rose, amber,
cyan, violet; six lanes rose, orange, yellow, cyan, blue, violet.

Ink #05060F, text #EEF2FF, secondary text #9BA7C9. Panels are dark glass with
a hairline border. The accent of the current world drives buttons, rails and
highlights.

## Type and motion

Segoe UI Variable Display (system UI fallback). Light weights for big numbers
(score, combo, count-in), semibold spaced capitals for labels. Tabular digits
everywhere numbers change. Motion eases out and follows the beat; with reduced
motion the sparks thin out and the sky stays calm.
