"""Render a self-contained, seamless fantasy forest music loop."""
import math
import wave
from pathlib import Path

import numpy as np

RATE = 44100
SECONDS = 120
N = RATE * SECONDS
TAU = 2.0 * math.pi


def midi(n):
    return 440.0 * 2.0 ** ((n - 69) / 12.0)


def render():
    t = np.arange(N, dtype=np.float64) / RATE
    left = np.zeros(N, dtype=np.float64)
    right = np.zeros(N, dtype=np.float64)
    # A calm Dorian journey: Dm, G, C, Am, with a bright F lift and return.
    chords = [([50, 57, 62, 65, 69], [62, 65, 69, 74]),
              ([55, 59, 62, 67, 69], [62, 67, 71, 74]),
              ([48, 55, 60, 64, 67], [60, 64, 67, 72]),
              ([45, 52, 57, 60, 64], [60, 64, 69, 72]),
              ([53, 57, 60, 65, 69], [60, 65, 69, 72]),
              ([50, 57, 62, 65, 69], [62, 65, 69, 74])]
    bar = 4.0
    cycle = 24.0

    def pan_add(sig, pos):
        # Equal-power stereo placement with subtle width.
        angle = (pos + 1.0) * math.pi / 4.0
        left[:] += sig * math.cos(angle)
        right[:] += sig * math.sin(angle)

    def note(start, length, pitch, kind, amp, pos=0.0, phase=0.0):
        # Every event is placed on a 120-second torus, so tails cross the seam.
        start %= SECONDS
        count = int(length * RATE)
        if count < 2:
            return
        ix = (np.arange(count, dtype=np.int64) + int(start * RATE)) % N
        u = np.arange(count, dtype=np.float64) / RATE
        f = midi(pitch)
        if kind == "pad":
            vibr = 1.0 + 0.0025 * np.sin(TAU * 0.17 * u + phase)
            ph = TAU * f * u * vibr + phase
            sig = (np.sin(ph) + 0.34 * np.sin(2.003 * ph + .2) +
                   .16 * np.sin(3.01 * ph + .7)) / 1.5
            env = np.minimum(1.0, u / 1.25) * np.minimum(1.0, (length-u) / 1.6)
            env = np.maximum(0.0, env) ** .65
        elif kind == "bell":
            ph = TAU * f * u + phase
            sig = (np.sin(ph) + .42*np.sin(2.71*ph) + .16*np.sin(5.43*ph+.4)) / 1.58
            env = (1.0 - np.exp(-u * 16.0)) * np.exp(-u * 1.75)
        else:  # breathy, rounded lead with a soft second harmonic
            ph = TAU * f * u + 2.0*np.sin(TAU*.23*u)
            sig = .78*np.sin(ph+phase) + .22*np.sin(2*ph+phase+.3)
            env = np.minimum(1.0, u/.12) * np.minimum(1.0, (length-u)/.28)
            env = np.maximum(0.0, env) ** .7
        sig = amp * sig * env
        # Vectorized wrapped placement keeps the file exactly periodic.
        np.add.at(left, ix, sig * math.cos((pos+1)*math.pi/4))
        np.add.at(right, ix, sig * math.sin((pos+1)*math.pi/4))

    # Slow, warm harmonic bed: chord changes every four bars; independent voices.
    for ci, (voicing, _) in enumerate(chords):
        onset = ci * cycle
        for j, p in enumerate(voicing):
            note(onset - (0.28 if j % 2 else 0), cycle + .8, p, "pad",
                 .047 if j else .060, (-.58 + j*.29), j*.7)

    # A repeating 24-second arpeggio motif, with a small phrase variation each pass.
    for ci, (_, tones) in enumerate(chords):
        base = ci * cycle
        pattern = [0, 1, 2, 3, 2, 1, 3, 2]
        for k, idx in enumerate(pattern):
            p = tones[idx] + (12 if k in (3, 7) and ci in (1, 4) else 0)
            note(base + k * 2.72 + (.12 if ci % 2 else 0), 2.9, p,
                 "bell", .105 if k % 3 else .13, -.64 if k % 2 else .61,
                 (ci + k)*.43)
        # Low, quiet plucked fifths mark the slow pulse without a drum loop.
        for beat in range(4):
            note(base + beat * 6.0, 1.7, tones[0] - 12, "bell", .052,
                 -.16, beat*.5)

    # Flute-like melody: long, singable calls, answered in varied register.
    phrases = [
        [(0,74,3.2),(3.1,77,2.0),(6,81,3.6),(10.1,79,2.2),(13,77,3.0),(17,74,5.0)],
        [(0,79,3.0),(3.5,83,2.4),(7,81,3.4),(11,79,2.5),(14,76,2.8),(18,74,4.0)],
        [(0,72,3.6),(4,76,2.7),(7.5,79,3.7),(12,76,3.0),(16,74,5.2)],
        [(0,76,3.0),(3.5,79,3.1),(7.5,81,4.0),(12.2,79,2.7),(16,76,5.0)],
        [(0,77,3.5),(4,81,3.0),(8,84,3.7),(12,81,3.0),(16,79,5.0)],
        [(0,74,3.0),(3.5,77,2.7),(7,79,3.3),(11,77,2.4),(14,74,5.8)],
    ]
    for ci, phrase in enumerate(phrases):
        for j, (offset, p, dur) in enumerate(phrase):
            note(ci*cycle + offset, dur, p, "flute", .072 if j%2 else .083,
                 .08 + .28*math.sin(ci*1.7+j), ci+j*.32)

    # Airy upper harmonics and gently moving stereo ambience, all periodic.
    bed = .006 * (np.sin(TAU*0.2*t) + .5*np.sin(TAU*.3*t+1.2))
    shimmer = .003 * np.sin(TAU*.1*t + .4*np.sin(TAU*.025*t))
    left[:] += bed + shimmer
    right[:] += bed - shimmer
    # Soft saturation and conservative peak normalization.
    left[:] = np.tanh(left * 1.15)
    right[:] = np.tanh(right * 1.15)
    # Tiny seam guard: the phrase begins with an attack and ends in the next
    # phrase's release, so bring both edges smoothly to the same zero crossing.
    edge = int(.035 * RATE)
    ramp = np.sin(np.linspace(0.0, math.pi/2.0, edge)) ** 2
    left[:edge] *= ramp
    right[:edge] *= ramp
    left[-edge:] *= ramp[::-1]
    right[-edge:] *= ramp[::-1]
    peak = max(float(np.max(np.abs(left))), float(np.max(np.abs(right))))
    gain = .88 / peak
    stereo = np.column_stack((left*gain, right*gain))
    return np.clip(np.round(stereo * 32767), -32768, 32767).astype('<i2')


if __name__ == "__main__":
    pcm = render()
    out = Path(__file__).with_name("forest.wav")
    with wave.open(str(out), "wb") as wav:
        wav.setnchannels(2)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(pcm.tobytes())
    print(f"Wrote {out.name}: {SECONDS}s, stereo, {RATE} Hz, 16-bit PCM")
