import numpy as np
import wave

SR = 44100
DURATION = 120
N = SR * DURATION
rng = np.random.default_rng(12873)
mix = np.zeros((N, 2), dtype=np.float64)
beat = 0.75
bar = 3.0

def note(midi):
    return 440 * 2 ** ((midi - 69) / 12)

def add(start, signal, pan=0):
    n = len(signal)
    idx = (np.arange(n) + int(round(start * SR))) % N
    mix[idx, 0] += signal * np.sqrt((1-pan)/2)
    mix[idx, 1] += signal * np.sqrt((1+pan)/2)

def voice(midi, duration, kind, velocity=1):
    t = np.arange(int(duration * SR)) / SR
    f = note(midi)
    if kind == 'pad':
        env = np.minimum(t / 1.15, 1) * np.minimum((duration-t)/1.4, 1)
        vibr = 0.002 * np.sin(2*np.pi*0.17*t)
        phase = 2*np.pi*f*t + vibr
        x = (np.sin(phase) + .27*np.sin(phase*2+.4) + .1*np.sin(phase*3))
        x *= env * .040
    elif kind == 'bell':
        env = np.exp(-t*1.65) * (1-np.exp(-t*80))
        x = (np.sin(2*np.pi*f*t) + .32*np.sin(2*np.pi*f*2.01*t)*np.exp(-t*1.3) + .12*np.sin(2*np.pi*f*3.98*t)*np.exp(-t*3)) * env * .105
    elif kind == 'flute':
        env = np.minimum(t/.19, 1) * np.minimum((duration-t)/.32, 1)
        phase = 2*np.pi*f*t + .018*np.sin(2*np.pi*5*t)*np.minimum(t,1)
        x = (np.sin(phase) + .14*np.sin(2*phase) + .035*np.sin(3*phase))*env*.075
    else:
        env = (1-np.exp(-t*9))*np.exp(-t*1.5)
        x = (np.sin(2*np.pi*f*t)+.18*np.sin(4*np.pi*f*t))*env*.07
    return x * velocity

# Ten eight-beat harmonic arcs; all resolve around the loop.
chords = [[50,57,62,66],[47,54,59,62],[48,55,60,64],[43,50,55,59],
          [45,52,57,60],[41,48,53,57],[43,50,55,59],[45,52,57,60],
          [46,53,58,62],[45,52,57,61]]
for b in range(40):
    chord = chords[(b//2)%10]
    for i, p in enumerate(chord):
        add(b*bar-0.65, voice(p, 4.4, 'pad', .72 if i else .95), [-.45,.35,-.2,.45][i])
    add(b*bar, voice(chord[0]-12, 2.8, 'pad', .95), 0)
    # The arpeggio gently breathes with small changes across sections.
    pattern = [0,2,1,3,2,1,3,2]
    for k, ix in enumerate(pattern):
        if (b % 8 == 7 and k in (3,7)) or (b % 10 == 4 and k == 6):
            continue
        p = chord[ix] + 12
        add(b*bar+k*beat/2, voice(p, 1.8, 'bell', .48 + .1*np.sin(k*1.7+b)), (-.52 if k%2==0 else .48))

# Phrases leave space for exploration; repeat with evolving endings.
phrases = [
 [(0,74,1.3),(1.5,78,.65),(2.25,81,1.25),(4,78,1),(5.5,76,1.1),(7,74,2)],
 [(0,71,1.3),(1.5,74,.65),(2.25,78,1.3),(4,76,1),(5.5,74,1),(7,71,2)],
 [(0,72,1.2),(1.5,76,.7),(2.25,79,1.1),(3.75,81,.7),(5,79,1.2),(6.75,76,1.6)],
 [(0,71,1.2),(1.5,74,.7),(2.25,79,1.2),(4,78,1.2),(5.5,74,1),(7,71,1.8)],
 [(0,72,1.2),(1.5,76,.7),(2.25,77,1.1),(4,81,1.1),(5.5,79,.9),(7,76,1.8)],
 [(0,69,1.4),(1.5,72,.7),(2.25,77,1.1),(4,76,1),(5.5,72,1),(7,69,1.8)],
 [(0,71,1.1),(1.5,74,.7),(2.25,79,1.3),(4,81,.8),(5.25,79,1),(7,74,1.7)],
 [(0,72,1.2),(1.5,76,.7),(2.25,81,1.2),(4,79,1),(5.5,76,1),(7,72,1.8)],
 [(0,70,1.2),(1.5,74,.7),(2.25,77,1.2),(4,82,1),(5.5,77,1),(7,74,1.8)],
 [(0,73,1.2),(1.5,76,.7),(2.25,81,1.2),(4,79,1),(5.5,76,1),(7,73,1.8)]]
for section in range(10):
    for repeat in range(2):
        base = section*12 + repeat*6
        for k,(pos,p,d) in enumerate(phrases[section]):
            if repeat == 0 and k == 5: continue
            add(base+pos*beat, voice(p, d*beat, 'flute', .8 if repeat==0 else 1), .16)
        if repeat == 1:
            for k in (0,3):
                pos,p,d = phrases[section][k]
                add(base+pos*beat+.05, voice(p-12, d*beat, 'flute', .23), -.45)

# Diffuse, tempo-related circular reflections preserve the loop boundary.
dry = mix.copy()
for delay, gain in [(0.23,.12),(.39,.1),(.67,.08),(1.13,.055),(1.81,.035)]:
    shift = int(delay*SR)
    mix[:,0] += gain*np.roll(dry[:,1],shift)
    mix[:,1] += gain*np.roll(dry[:,0],shift)
peak = np.max(np.abs(mix))
mix *= .89 / peak
pcm = np.asarray(np.round(np.clip(mix,-1,1)*32767),dtype='<i2')
with wave.open('forest.wav','wb') as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(SR)
    out.writeframes(pcm.tobytes())
