"""Original game effects. Run: python generate.py [output-directory]

No samples or third-party packages. Deterministic 44.1 kHz stereo PCM16.
Each voice is synthesized from oscillators and seeded noise; reflections are
short enough to keep rapid repeated game events legible.
"""
from array import array
import math
from pathlib import Path
import random
import sys
import wave

RATE = 44100
TAU = math.tau


def buffer(seconds):
    return [[0.0] * round(RATE * seconds) for _ in range(2)]


def add(dst, index, value, pan=0.0):
    if 0 <= index < len(dst[0]):
        angle = (pan + 1.0) * math.pi / 4
        dst[0][index] += value * math.cos(angle)
        dst[1][index] += value * math.sin(angle)


def bell(dst, start, frequency, duration, level, pan=0.0):
    """Struck metal: decaying, slightly nonharmonic partials."""
    offset = round(start * RATE)
    for i in range(round(duration * RATE)):
        t = i / RATE
        onset = 1.0 - math.exp(-t / 0.0014)
        tone = (math.sin(TAU * frequency * t) * math.exp(-t / .155)
                + .32 * math.sin(TAU * frequency * 2.013 * t) * math.exp(-t / .062)
                + .12 * math.sin(TAU * frequency * 3.973 * t) * math.exp(-t / .031))
        add(dst, offset + i, level * onset * tone, pan)


def reflections(dst, taps):
    dry = [channel[:] for channel in dst]
    for delay, gain, cross in taps:
        lag = round(delay * RATE)
        for channel in range(2):
            source = dry[1 - channel if cross else channel]
            for i in range(lag, len(source)):
                dst[channel][i] += gain * source[i - lag]


def coin():
    dst = buffer(.72)
    bell(dst, .0, 1174.659, .54, .70, -.12)
    bell(dst, .073, 1760.0, .60, 1.0, .12)
    # A quiet upper glint gives the second strike a resolved, valuable sheen.
    bell(dst, .078, 3520.0, .34, .075, .30)
    reflections(dst, [(.031, .10, True), (.067, .055, True)])
    return dst


def spell():
    dst = buffer(1.95)
    rng = random.Random(1601)
    smooth = phase = 0.0
    # An airy charging gesture sweeps into the release at 310 milliseconds.
    for i in range(round(.47 * RATE)):
        t = i / RATE
        u = t / .47
        noise = rng.uniform(-1, 1)
        smooth += .13 * (noise - smooth)
        envelope = math.sin(math.pi * u) ** 1.5
        frequency = 190 + 1800 * u * u
        phase += TAU * frequency / RATE
        value = envelope * (.24 * smooth + .12 * math.sin(phase))
        add(dst, i, value, -.55 + u * 1.1)
    # Warm open-fifth core, with a tiny upward pitch relaxation at impact.
    for freq, amplitude, pan in [(523.251, .40, -.25), (783.991, .27, .25),
                                  (1046.502, .12, 0)]:
        phase = 0.0
        for i in range(round(1.50 * RATE)):
            t = i / RATE
            phase += TAU * freq * (1 - .028 * math.exp(-t / .045)) / RATE
            env = (1 - math.exp(-t / .006)) * math.exp(-t / .30)
            value = amplitude * env * (math.sin(phase) + .13 * math.sin(2 * phase))
            add(dst, round(.31 * RATE) + i, value, pan)
    # Staggered crystalline motes are individually struck, not a held chord.
    for start, freq, gain, pan in [(.315, 1567.98, .21, -.6),
                                  (.369, 2093., .17, .55),
                                  (.431, 2637.02, .13, -.3),
                                  (.514, 3135.96, .105, .6),
                                  (.619, 4186.01, .065, -.4)]:
        bell(dst, start, freq, .8, gain, pan)
    reflections(dst, [(.081, .20, True), (.137, .13, True),
                       (.223, .075, False), (.337, .04, True)])
    return dst


def explosion():
    dst = buffer(1.38)
    rng = random.Random(8053)
    low = rumble = phase = 0.0
    # Shared central blast preserves the weight of the hit in mono.
    for i in range(len(dst[0])):
        t = i / RATE
        white = rng.uniform(-1, 1)
        cutoff = 4200 * math.exp(-t / .11) + 230
        alpha = 1 - math.exp(-TAU * cutoff / RATE)
        low += alpha * (white - low)
        rumble += .025 * (white - rumble)
        phase += TAU * (39 + 115 * math.exp(-t / .027)) / RATE
        attack = 1 - math.exp(-t / .0007)
        pressure = .68 * math.sin(phase) * math.exp(-t / .105)
        body = 2.1 * low * math.exp(-t / .145)
        grit = .25 * (white - low) * math.exp(-t / .017)
        tail = 1.15 * rumble * math.exp(-t / .25)
        value = attack * (pressure + body + grit + tail)
        # Soft saturation ties the transient, pressure wave and debris together.
        add(dst, i, math.tanh(value * 1.5) * .75)
    # Low-level debris: irregular, brief, broadly panned bursts after the impact.
    for start, level, pan in [(.095, .14, -.55), (.167, .11, .65),
                              (.252, .075, -.7), (.38, .043, .5)]:
        filtered = 0.0
        for i in range(round(.14 * RATE)):
            t = i / RATE
            filtered += .21 * (rng.uniform(-1, 1) - filtered)
            env = (1 - math.exp(-t / .001)) * math.exp(-t / .018)
            add(dst, round(start * RATE) + i, level * filtered * env, pan)
    reflections(dst, [(.043, .09, True), (.091, .04, True)])
    return dst


def write(path, channels):
    """DC block, click-free boundaries, peak headroom, seeded TPDF dither."""
    count = len(channels[0])
    for channel in channels:
        previous_in = previous_out = 0.0
        for i, sample in enumerate(channel):
            output = sample - previous_in + .9975 * previous_out
            previous_in, previous_out = sample, output
            fade_in = min(1.0, i / (RATE * .0005))
            fade_out = min(1.0, (count - 1 - i) / (RATE * .035))
            channel[i] = output * fade_in * fade_out
    peak = max(abs(x) for channel in channels for x in channel)
    gain = (10 ** (-1.0 / 20)) / peak
    pcm = array('h')
    rng = random.Random(42)
    for i in range(count):
        for channel in channels:
            dither = rng.random() - rng.random()
            pcm.append(max(-32768, min(32767, round(channel[i] * gain * 32767 + dither))))
    if sys.byteorder != 'little':
        pcm.byteswap()
    with wave.open(str(path), 'wb') as output:
        output.setnchannels(2)
        output.setsampwidth(2)
        output.setframerate(RATE)
        output.writeframes(pcm.tobytes())


def main():
    directory = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parent
    directory.mkdir(parents=True, exist_ok=True)
    for name, synth in [('coin', coin), ('spell', spell), ('explosion', explosion)]:
        write(directory / (name + '.wav'), synth())


if __name__ == '__main__':
    main()
