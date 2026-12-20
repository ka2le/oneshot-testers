"""Run python generate.py to render the three stereo one-shots beside this file."""
from pathlib import Path
import wave

import numpy as np

RATE = 44100
SR = 2 * RATE  # Allow headroom above the audible band for waveshaping.
TAU = 2 * np.pi


def clock(seconds):
    return np.arange(round(seconds * SR)) / SR


def env(t, attack, decay):
    return -np.expm1(-t / attack) * np.exp(-t / decay)


def phase(hz):
    return (TAU / SR) * np.cumsum(hz)


def noise(rng, t, low, high):
    """Unit RMS noise with smooth shoulders on each side of the passband."""
    f = np.fft.rfftfreq(len(t), 1 / SR)
    band = (1 - np.exp(-(f / low)**4)) * np.exp(-(f / high)**4)
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(len(t))) * band, n=len(t))
    return x / x.std()


def add(bus, start, signal, pan=0):
    i = round(start * SR)
    out = bus[i:i + len(signal)]
    out += signal[:len(out), None] * np.sqrt([1 - pan, 1 + pan])


def room(bus, rng, decay, level, high):
    """Stereo reflections of a mono send, with an increasingly diffuse tail."""
    dry = bus.mean(axis=1)
    t = clock(6 * decay)
    size = 1 << (len(t) + len(dry) - 1).bit_length()
    send = np.fft.rfft(dry, size)
    for channel in bus.T:
        ir = noise(rng, t, 300, high) * env(np.maximum(0, t - .014), .018, decay)
        ir /= np.linalg.norm(ir)
        for delay, gain in [(.012, .4), (.026, -.31), (.041, .24)]:
            ir[round(SR * (delay + rng.uniform(0, .003)))] += gain
        channel += level * np.fft.irfft(send * np.fft.rfft(ir, size), size)[:len(dry)]


def coin():
    rng = np.random.default_rng(128)
    bus = np.zeros((len(clock(.51)), 2))
    t = clock(.46)
    # A small rim strike followed by a more resonant, higher one.
    for start, f, length, gain in [(0, 987.77, .035, .82), (.069, 1318.51, .083, 1)]:
        a = phase(f * (1 + .038 * np.exp(-t / .003)))
        bell = np.sin(a) * env(t, .0008, length)
        bell += .26 * np.sin(2.003*a + .4) * env(t, .0004, .71*length)
        bell += .17 * np.sin(2.98*a) * env(t, .0004, .42*length)
        bell += .13 * np.sin(4.24*a) * env(t, .0003, .012)
        bell += .07 * noise(rng, t, 3200, 10300) * env(t, .0002, .0035)
        add(bus, start, gain * bell)
    # A quiet pair of split modes keeps the top note sparkling as it fades.
    for side in (-1, 1):
        shimmer = np.sin(TAU * (2637 + side*4) * t) * env(t, .013, .081)
        add(bus, .069, .103 * shimmer, side * .82)
    room(bus, rng, .046, .075, 6100)
    return bus


def spell():
    rng = np.random.default_rng(89)
    t = clock(1.64)
    bus = np.zeros((len(t), 2))
    cast = .247
    # Draw in air and wind a pair of detuned voices up to the release.
    x = np.clip(t / cast, 0, 1)
    swell = (.22 + .78*x**1.7) * (1 - np.exp(-t / .009))
    swell *= np.exp(-np.maximum(t - cast, 0) / .053)
    for side in (-1, 1):
        a = phase(293.66 * 3**x * (1 + side*.005 + .009*np.sin(47*t)))
        add(bus, 0, swell * (.135*np.sin(a + .58*np.sin(2*a)) +
                             .081*noise(rng, t, 700, 4900)), side*.68)

    # Release a short descending pulse through a cloud of resonant air.
    z = clock(1.41)
    pulse = np.sin(phase(86 + 368*np.exp(-z / .046)))
    add(bus, cast, .48 * pulse * env(z, .002, .089))
    add(bus, cast, .24 * noise(rng, z, 220, 2100) * env(z, .004, .092))
    add(bus, cast, .12 * noise(rng, z, 2400, 9300) * env(z, .001, .036))

    # Sustained glass chord. FM sidebands recede faster than the fundamentals.
    for i, (f, gain, pan) in enumerate([(587.33, .29, -.23), (880, .26, .17),
                                        (1108.73, .19, -.44), (1318.51, .15, .55)]):
        a = TAU*f*z + .19*np.sin(31*z + i)
        glass = np.sin(a + 1.24*np.exp(-z/.056)*np.sin(2.01*a))
        add(bus, cast + .009*i, gain * glass * env(z, .002, .196 + .012*i), pan)

    # Flecks spin out along the same scale, getting smaller and farther apart.
    for i, step in enumerate([0, 4, 7, 14, 12, 19, 16, 24, 19, 26, 16, 24, 14, 19]):
        onset = .112 + i*.027 + .0021*i*i + rng.uniform(-.009, .009)
        f = 1174.66 * 2**(step/12)
        a = TAU*f*z + 1.9*np.sin(36*z)
        fleck = np.sin(a) + .16*np.sin(2.27*a)
        add(bus, onset, .16*np.exp(-i/10)*fleck*env(z, .002, .055),
            .83*np.sin(1.84*i))
    room(bus, rng, .198, .235, 5800)
    return bus


def explosion():
    rng = np.random.default_rng(327)
    t = clock(1.02)
    bus = np.zeros((len(t), 2))
    # Shock front, rapidly dropping pressure wave, and rough mid-bass.
    add(bus, 0, .76 * noise(rng, t, 1100, 11200) * env(t, .00023, .017))
    a = phase(51 + 118*np.exp(-t/.033) + 390*np.exp(-t/.003))
    add(bus, .001, 1.18 * (np.sin(a) + .23*np.sin(2*a)) * env(t, .001, .119))
    add(bus, .002, .61 * noise(rng, t, 75, 355) * env(t, .003, .127))
    # Hot core with a second smaller rupture and cooling stereo wash.
    for side in (-1, 1):
        add(bus, .004, .43 * noise(rng, t, 250, 3200) * env(t, .002, .058), side*.5)
        add(bus, .053, .24 * noise(rng, t, 150, 1550) * env(t, .004, .068), side*.76)
        add(bus, .037, .145 * noise(rng, t, 60, 585) * env(t, .021, .162), side*.86)
    bus = np.tanh(bus * 1.07)

    # Scattering debris, each fragment with a small pitched ricochet.
    z = clock(.114)
    for _ in range(27):
        delay = .04 + .52*rng.random()**2
        f = rng.uniform(470, 2400)
        tick = noise(rng, z, f, f*3) + .64*np.sin(phase(f*(.5 + np.exp(-z/.005))))
        add(bus, delay, .195*np.exp(-delay/.23)*tick*env(z, .0002, rng.uniform(.002, .014)),
            rng.uniform(-.94, .94))
    room(bus, rng, .118, .145, 3700)
    return bus


def write(name, bus, peak):
    # Anti-alias before downsampling. Trim the filter latency by centering it.
    k = np.arange(-80, 81)
    fir = .445 * np.sinc(.445 * k) * np.blackman(len(k))
    audio = np.column_stack([np.convolve(ch, fir / fir.sum(), 'same')[::2] for ch in bus.T])
    audio[-2205:] *= np.cos(np.linspace(0, np.pi/2, 2205))[:, None]**2
    audio[0] = 0
    audio *= peak / np.max(np.abs(audio))
    pcm = np.rint(audio * 32767).astype('<i2')
    with wave.open(str(Path(__file__).with_name(name + '.wav')), 'wb') as wav:
        wav.setparams((2, 2, RATE, 0, 'NONE', 'not compressed'))
        wav.writeframes(pcm.tobytes())


if __name__ == '__main__':
    write('coin', coin(), .68)
    write('spell', spell(), .87)
    write('explosion', explosion(), .89)
