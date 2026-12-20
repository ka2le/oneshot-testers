"""Render three short, original game sound effects with the Python standard library."""

import math
import random
import struct
import wave
from pathlib import Path


RATE = 44_100
OUT = Path(__file__).resolve().parent


def smoothstep(x):
    x = max(0.0, min(1.0, x))
    return x * x * (3.0 - 2.0 * x)


def bell(t, start, duration, frequency, amplitude=1.0, bend=0.0, decay=5.0):
    age = t - start
    if age < 0 or age > duration:
        return 0.0
    u = age / duration
    env = (1.0 - math.exp(-u * 80.0)) * math.exp(-decay * u)
    phase = 2.0 * math.pi * (frequency * age + bend * age * age / (2 * duration))
    # Inharmonic overtones give the notes a small metallic edge.
    return amplitude * env * (math.sin(phase) + 0.30 * math.sin(phase * 2.76 + 0.2)
                              + 0.12 * math.sin(phase * 5.4 + 0.7))


def coin(t):
    # A bright two-note pickup with a tiny high-frequency glint.
    s = bell(t, 0.000, 0.43, 1046.5, 0.72, 90, 5.2)
    s += bell(t, 0.105, 0.52, 1568.0, 0.55, -65, 5.8)
    s += bell(t, 0.018, 0.12, 2637.0, 0.13, 0, 8.0)
    return s


def spell(t):
    # Rising airy sweep under a three-note, glassy magical flourish.
    duration = 1.48
    u = t / duration
    if 0 <= t <= duration:
        sweep_env = math.sin(math.pi * u) ** 1.4
        sweep = 0.18 * sweep_env * math.sin(2 * math.pi * (310 * t + 510 * t * t / duration))
        # A soft, deterministic pseudo-air shimmer, gently band-limited by smoothing.
        shimmer = 0.0
        for f, a, phase in ((7.3, .025, 0.0), (11.8, .018, 1.1), (17.1, .012, 2.4)):
            shimmer += a * math.sin(2 * math.pi * f * t + phase) * sweep_env
    else:
        sweep = shimmer = 0.0
    s = sweep + shimmer
    s += bell(t, 0.18, 0.72, 659.25, 0.30, 180, 4.1)
    s += bell(t, 0.39, 0.78, 987.77, 0.31, 120, 4.4)
    s += bell(t, 0.65, 0.82, 1318.51, 0.35, -90, 4.8)
    s += bell(t, 0.93, 0.94, 1760.0, 0.25, 70, 5.0)
    return s


def make_explosion_noise(count):
    rng = random.Random(7319)
    # One-pole low-pass noise creates a dense, weighty blast rather than hiss.
    low = 0.0
    result = []
    for _ in range(count):
        low += 0.075 * (rng.uniform(-1.0, 1.0) - low)
        result.append(low)
    return result


def explosion_samples(duration=1.20):
    count = round(RATE * duration)
    noise = make_explosion_noise(count)
    result = []
    for i, n in enumerate(noise):
        t = i / RATE
        # Fast crack, then a short rolling tail.
        crack = math.exp(-t * 44.0) * (0.50 * math.sin(2 * math.pi * 86 * t)
                                       + 0.18 * math.sin(2 * math.pi * 173 * t))
        body_env = (1.0 - math.exp(-t * 90.0)) * math.exp(-t * 4.7)
        low_boom = 0.42 * body_env * math.sin(2 * math.pi * (72 * t - 19 * t * t))
        tail_noise = 0.82 * n * math.exp(-t * 4.1)
        result.append(crack + low_boom + tail_noise)
    return result


def render(function, duration, filename):
    count = round(RATE * duration)
    samples = [function(i / RATE) for i in range(count)]
    write_wav(filename, samples)


def write_wav(filename, samples):
    peak = max(abs(x) for x in samples) or 1.0
    gain = 0.88 / peak
    pcm = bytearray()
    for sample in samples:
        value = round(max(-1.0, min(1.0, sample * gain)) * 32767)
        pcm.extend(struct.pack('<h', value))
    with wave.open(str(OUT / filename), 'wb') as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(RATE)
        wav.writeframes(pcm)


def main():
    render(coin, 0.72, 'coin.wav')
    render(spell, 1.70, 'spell.wav')
    write_wav('explosion.wav', explosion_samples())


if __name__ == '__main__':
    main()
