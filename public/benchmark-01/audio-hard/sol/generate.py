"""Render an original, cyclic forest score. Python 3 + NumPy only.

Run: python generate.py
The score is 32 bars of 4/4 at 64 BPM (exactly 120 seconds).
All instruments, the forest air, and the reverberation are synthesized here.
Notes and effect tails wrap modulo the loop length; there is no end fade.
"""
from pathlib import Path
import math
import wave
import numpy as np

SR = 44100
SECONDS = 120
N = SR * SECONDS
BEAT = 60 / 64
BAR = 4 * BEAT
RNG = np.random.default_rng(81437)

def hz(m):
    return 440.0 * 2.0 ** ((m - 69) / 12)

def put(bus, sound, start, gain=1.0, pan=0.0):
    """Equal-power position, circular time, including pre-zero and long tails."""
    first = int(round(start * SR)) % N
    gains = (math.cos((pan + 1) * math.pi / 4),
             math.sin((pan + 1) * math.pi / 4))
    offset = 0
    while offset < len(sound):
        length = min(len(sound) - offset, N - first)
        for c in range(2):
            bus[first:first+length, c] += sound[offset:offset+length] * (gain * gains[c])
        first = 0
        offset += length

def voice(midi, duration, kind, velocity=1.0, variant=0):
    f = hz(midi)
    if kind == 'pad':
        tail = 2.7
    elif kind == 'wind':
        tail = .32
    elif kind == 'bass':
        tail = .75
    else:
        tail = 3.8 if kind == 'bell' else 2.6
    t = np.arange(int((duration + tail) * SR), dtype=np.float64) / SR
    if kind == 'pad':
        envelope = (1 - np.exp(-t / .65)) * np.minimum(1, np.maximum(0, (duration + tail - t) / tail)) ** 2
        # Gently moving bowed harmonics, with no bright sawtooth edge.
        signal = np.zeros_like(t)
        for h, amp in [(1, 1), (2, .28), (3, .11), (4, .045), (5, .017)]:
            phase = RNG.uniform(0, 2 * np.pi)
            drift = .003 * np.sin(2*np.pi*.17*t + phase)
            signal += amp * (np.sin(2*np.pi*f*h*.9991*t + drift + phase)
                           + np.sin(2*np.pi*f*h*1.0009*t - drift + phase + .6)) / 2
        return (signal * envelope * velocity).astype(np.float32)
    if kind == 'wind':
        # Breath-led wooden flute: a soft onset, delayed vibrato, gentle falloff.
        attack = (1 - np.exp(-t / .105)) ** 1.5
        release = np.exp(-np.maximum(t-duration, 0) / .085)
        release *= np.clip((duration + tail - t) / .12, 0, 1) ** 2
        arc = .86 + .14 * np.sin(np.minimum(t / max(duration, .1), 1) * np.pi)
        vibrato = .0027 * (1-np.exp(-np.maximum(t-.32, 0)/.4)) * np.sin(2*np.pi*4.65*t + variant*.3)
        phase = 2*np.pi*f*np.cumsum(1 + vibrato + .0007*np.sin(2*np.pi*.8*t)) / SR
        signal = np.sin(phase) + .17*np.sin(2*phase+.3) + .075*np.sin(3*phase+.2) + .018*np.sin(5*phase)
        noise = RNG.normal(0, 1, len(t))
        # A tiny smoothed breath component follows the musical envelope.
        noise = (noise + np.roll(noise,1)+np.roll(noise,2)+np.roll(noise,3))/4
        return ((signal + noise*.025) * attack * release * arc * velocity).astype(np.float32)
    if kind == 'bass':
        env = (1-np.exp(-t/.09)) * np.exp(-t/8) * np.exp(-np.maximum(t-duration, 0)/.22)
        env *= np.clip((duration + tail - t) / .3, 0, 1) ** 2
        signal = np.sin(2*np.pi*f*t) + .22*np.sin(4*np.pi*f*t) + .06*np.sin(6*np.pi*f*t)
        return (signal * env * velocity).astype(np.float32)
    if kind == 'harp':
        env = (1 - np.exp(-t/.006)) * np.clip((duration + tail - t) / 1.15, 0, 1) ** 2
        signal = np.zeros_like(t)
        for h, amp in [(1,1),(2,.4),(3,.19),(4,.08),(5,.03),(7,.009)]:
            # Progressively shorter higher partials mimic a plucked string.
            signal += amp*np.sin(2*np.pi*f*h*(1+.00007*h*h)*t)*np.exp(-t/(1.6/(h**.62)))
        return (signal * env * velocity).astype(np.float32)
    # Glass/wood hybrid with a soft mallet and a restrained inharmonic halo.
    signal = np.zeros_like(t)
    for r, amp, decay in [(1,1,2.4),(2,.12,1.3),(2.997,.15,1.8),(4.08,.055,.7),(5.43,.026,.55)]:
        signal += amp * np.sin(2*np.pi*f*r*t) * np.exp(-t/decay)
    return (signal * (1-np.exp(-t/.012)) * np.clip((duration + tail - t)/1.5, 0, 1)**2 * velocity).astype(np.float32)

def reverb(send):
    """A deterministic diffuse stereo room, evaluated as circular convolution."""
    length = int(5.8*SR)
    t = np.arange(length) / SR
    # Noise reflections become denser and decay naturally, with a soft HF response.
    impulse = RNG.normal(size=(length,2))
    for _ in range(4):
        impulse[1:] = (impulse[1:] + impulse[:-1]) * .5
    impulse *= (np.exp(-t/1.05) * np.minimum(t/.12,1))[:,None] * .012
    impulse[:int(.029*SR)] = 0
    for c, taps in enumerate([[(.043,.18),(.079,.12),(.137,.09),(.211,.055)],
                              [(.053,.18),(.097,.12),(.163,.09),(.239,.055)]]):
        for sec, g in taps:
            impulse[int(sec*SR),c] += g
    result = np.empty_like(send)
    # Include opposite-wall cross reflections while retaining a centered low end.
    for c in range(2):
        source = .83*send[:,c] + .17*np.roll(send[:,1-c],int(.019*SR))
        result[:,c] = np.fft.irfft(np.fft.rfft(source) * np.fft.rfft(impulse[:,c], n=N), n=N).astype(np.float32)
    return result

def render():
    dry = np.zeros((N,2), dtype=np.float32)
    send = np.zeros_like(dry)
    def note(m, at, length, kind, gain, pan=0, wet=.5, variant=0):
        sound = voice(m, length*BEAT, kind, variant=variant)
        put(dry, sound, at*BEAT, gain, pan)
        put(send, sound, at*BEAT, gain*wet, pan*.7)

    # D-major seventh and ninth colours open into B minor and a sheltered G-major middle.
    # Airy inversions leave the flute's register free.
    chords = [
        (38,[50,57,61,66]), (38,[52,57,62,66]),
        (47,[54,57,62,66]), (43,[50,57,59,66]),
        (42,[49,57,61,64]), (43,[50,55,59,64]),
        (40,[52,55,59,66]), (45,[52,57,59,64]),
        (38,[50,57,61,66]), (42,[49,54,57,64]),
        (47,[50,54,61,66]), (43,[50,55,59,66]),
        (40,[50,55,59,64]), (43,[50,57,59,66]),
        (45,[52,57,62,64]), (45,[49,55,59,64]),
        (43,[50,55,59,66]), (43,[50,57,59,64]),
        (38,[50,54,57,64]), (42,[49,54,57,61]),
        (47,[50,54,57,64]), (40,[50,55,59,66]),
        (43,[50,55,59,62]), (45,[52,57,59,64]),
        (38,[50,57,61,66]), (42,[49,54,57,64]),
        (47,[50,54,61,66]), (43,[50,55,59,66]),
        (40,[50,55,59,64]), (43,[50,55,59,66]),
        (45,[52,57,62,66]), (45,[49,57,59,64]),
    ]
    for bar, (root, chord) in enumerate(chords):
        base = bar*4
        swell = 1 + .1*math.sin(2*math.pi*bar/32)
        for j,m in enumerate(chord):
            note(m,base-.17+j*.025,3.8,'pad',.025*swell,[-.65,-.25,.25,.65][j],.8)
        note(root,base+.025,3.45,'bass',.083,0,.24)
        # Flowing broken chords have a breathing six-note pattern rather than a rigid ostinato.
        pattern = [(0.15,0),(.9,2),(1.6,1),(2.15,3),(2.9,2),(3.55,1)]
        if bar in (7,15,23,31): pattern = pattern[:4]
        if 16 <= bar < 20: pattern = pattern[::2]
        for k,(b,j) in enumerate(pattern):
            pitch = chord[j]+12
            vel = .040 * [1,.7,.83,.72,.86,.62][k] * (1+.06*math.sin(bar+k))
            note(pitch, base+b+RNG.uniform(-.025,.025), .25,'harp',vel,
                 -.5 if k%2==0 else .45,.75)

    # Through-composed flute phrases. Tuples are offset in beats, MIDI note, length.
    # Silences and held notes let the game world remain in the foreground.
    phrases = [
      (0,[(.5,78,1.15),(2,81,.7),(3,83,1.6),(5,81,1),(6.5,78,2.4),(10,76,1.4),(12,74,2.6)]),
      (4,[(.75,76,1.2),(2.5,78,.7),(3.5,81,2),(6,78,1),(8,76,1.4),(10,73,1),(12,74,2.4)]),
      (8,[(.5,78,.85),(1.75,81,.8),(3,85,2.4),(6,83,1.3),(8,81,1),(9.5,78,1.6),(12,76,2.5)]),
      (12,[(1,79,1.4),(3,78,1.4),(5,76,2.2),(8,74,1.4),(10,73,1.2),(12,76,2.2)]),
      (16,[(1,74,2.3),(4,78,1.1),(6,79,2.5),(10,78,1.4),(12,74,2.5)]),
      (20,[(.5,73,1.3),(2.5,74,1.6),(5,78,2),(8,76,1.4),(10.5,74,.7),(12,76,2.1)]),
      (24,[(.5,78,1.2),(2,81,.75),(3,83,1.9),(5.5,85,1.3),(7.5,83,1),(9,81,1.8),(12,78,2.2)]),
      (28,[(.5,79,1.5),(2.5,78,1),(4.5,76,2.1),(7.5,74,2),(10.5,73,1.2),(12.5,76,1.8)])
    ]
    for p,(bar,events) in enumerate(phrases):
        for j,(offset,m,length) in enumerate(events):
            phrase_dynamic = [.93, .88, 1.02, .91, .78, .86, 1.04, .89][p]
            note(m,bar*4+offset,length,'wind',.094*phrase_dynamic*(.90+.1*math.sin(j*1.8+p)),
                 -.12+.035*math.sin(p),.62,variant=j+p)
    # Distant answering wood tones and rare upper chimes.
    answers = [(2,85),(6,83),(10,86),(14,81),(18,83),(22,86),(26,88),(30,85)]
    for i,(bar,m) in enumerate(answers):
        note(m,bar*4+2.7,.1,'bell',.026,(-1 if i%2 else 1)*.65,1.5)
        note(m-5,bar*4+3.45,.1,'harp',.023,(-1 if i%2 else 1)*.4,1.1)
    # Soft breeze, synthesized in the frequency domain with cyclic modulation.
    # Its low-passed spectrum adds air without hiss or distracting nature effects.
    air = np.zeros_like(dry)
    freq = np.fft.rfftfreq(N,1/SR)
    for c in range(2):
        spectrum = RNG.normal(size=len(freq)) + 1j*RNG.normal(size=len(freq))
        shape = (freq/350)**1.4 * np.exp(-freq/650)
        shape[0] = 0
        wind = np.fft.irfft(spectrum*shape,n=N)
        wind /= max(np.std(wind),1e-12)
        time = np.arange(N,dtype=np.float64)/SR
        motion = .68+.16*np.sin(2*np.pi*time/30+c*.9)+.12*np.sin(2*np.pi*time/12+c)
        air[:,c] = wind*motion*.0022
    del freq
    mix = dry + reverb(send) + air
    del dry,send,air
    # Gentle tape-like rounding, preserving expressive note dynamics.
    mix = np.tanh(mix*1.12)
    mix -= np.mean(mix,axis=0)
    balance = np.sqrt(np.mean(mix.astype(np.float64)**2, axis=0))
    mix *= np.sqrt(np.prod(balance)) / balance
    peak = float(np.max(np.abs(mix)))
    mix *= .76 / peak
    # Seeded triangular dither at one 16-bit least-significant bit.
    dither = (RNG.random(mix.shape,dtype=np.float32)-RNG.random(mix.shape,dtype=np.float32))/65536
    pcm = np.round(np.clip(mix+dither,-1,1)*32767).astype('<i2')
    target = Path(__file__).resolve().with_name('forest.wav')
    with wave.open(str(target),'wb') as f:
        f.setnchannels(2)
        f.setsampwidth(2)
        f.setframerate(SR)
        f.writeframes(pcm.tobytes())
    rms = np.sqrt(np.mean(mix.astype(np.float64)**2,axis=0))
    print(f'{target.name}: {N} frames, {SECONDS}.000 s, stereo {SR} Hz / PCM16')
    print('Peak %.2f dBFS; RMS L/R %s dBFS' % (20*np.log10(np.max(np.abs(mix))), np.round(20*np.log10(rms),2)))
    print('Loop boundary step L/R:', np.round(mix[0]-mix[-1],6))

if __name__ == '__main__':
    render()
