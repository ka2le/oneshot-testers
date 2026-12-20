import math, random, struct, wave
from pathlib import Path

SR = 44100
OUT = Path(__file__).resolve().parent

def render(name, duration, fn):
    samples = [fn(i / SR) for i in range(int(duration * SR))]
    peak = max(abs(x) for x in samples) or 1
    scale = 0.88 / peak
    with wave.open(str(OUT / name), 'wb') as w:
        w.setparams((1, 2, SR, 0, 'NONE', 'not compressed'))
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x * scale)) * 32767)) for x in samples))

def tone(t, start, f, decay):
    u = t - start
    if u < 0: return 0
    env = (1 - math.exp(-u * 600)) * math.exp(-u * decay)
    return env * (math.sin(2*math.pi*f*u) + .28*math.sin(2*math.pi*f*2.01*u) + .12*math.sin(2*math.pi*f*3.98*u))

def coin(t):
    return tone(t, 0, 987.77, 13) * .65 + tone(t, .075, 1480, 8) * .7 + tone(t, .075, 1975.5, 12) * .18

# Chirping oscillators with a soft noise shimmer and short descending tail.
rng = random.Random(42)
noise = [rng.uniform(-1, 1) for _ in range(int(SR * 1.5))]
def spell(t):
    attack = min(1, t / .035)
    env = attack * math.exp(-2.8*t)
    phase = 2*math.pi*(420*t + 710*t*t - 180*t*t*t)
    shimmer = math.sin(phase) + .38*math.sin(phase*1.5 + .4) + .2*math.sin(phase*2.02)
    sparkle = .12*noise[min(int(t*SR),len(noise)-1)] * math.exp(-5*t)
    tail = tone(t, .24, 1320, 4.5)*.24 + tone(t, .30, 1760, 5)*.13
    return env*shimmer + sparkle + tail

rng2 = random.Random(130)
# Low-pass and high-pass components create a noisy impact and rumbling body.
low = 0.0
highlow = 0.0
expl = []
for i in range(int(SR*1.4)):
    t = i/SR
    n = rng2.uniform(-1, 1)
    low += .027*(n-low)
    highlow += .30*(n-highlow)
    impact = (n-highlow)*math.exp(-t*36)*.65
    body = low*math.exp(-t*5.2)*3.2
    rumble = math.sin(2*math.pi*(105*t - 34*(1-math.exp(-7*t))/7))*math.exp(-t*11)*.55
    crackle = (n-highlow)*math.exp(-t*6)*.18
    fade = min(1, (1.4-t)*25)
    expl.append((impact+body+rumble+crackle)*fade)

def explosion(t):
    return expl[min(int(t*SR), len(expl)-1)]

if __name__ == '__main__':
    render('coin.wav', .72, coin)
    render('spell.wav', 1.5, spell)
    render('explosion.wav', 1.4, explosion)
