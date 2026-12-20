"""The Brook Under Glass — 48 measures for a small imaginary orchestra.

Run python generate.py (NumPy required). All pitches, noises, room responses
and playing gestures are synthesized here. The tape is a ring, including FX.
"""
from pathlib import Path
import wave
import numpy as np

SR = 44100
N = 120 * SR
tau = 2 * np.pi
rng = np.random.default_rng(81471)
u = rng.uniform
sin, exp = np.sin, np.exp
dry, send = (np.zeros((2, N), np.float32) for i in range(2))

# 6/8. Time expands a little on cadences. Interpolation also handles pickups.
length = np.array([
    2.64,2.54,2.46,2.62, 2.51,2.46,2.48,2.63,
    2.47,2.45,2.42,2.54, 2.46,2.41,2.45,2.64,
    2.61,2.47,2.50,2.51, 2.48,2.47,2.52,2.62,
    2.49,2.48,2.44,2.48, 2.42,2.41,2.46,2.61,
    2.44,2.40,2.38,2.45, 2.41,2.47,2.52,2.68,
    2.54,2.55,2.46,2.58, 2.55,2.56,2.60,2.72])
bars = np.r_[0, length.cumsum()*120 / length.sum()]

def at(m, i=0):
    m += i/6
    return 120*(m//48) + np.interp(m%48, np.arange(49), bars)

# D-major key signature. Explicit accidentals override it.
def pitch(name):
    if isinstance(name, (int, float)):
        return name
    step = 'CDEFGAB'.index(name[0])
    alt = {'':int(step in (0,3)), 'n':0, 'b':-1, '#':1}[name[1:-1]]
    return 12*(int(name[-1])+1) + (0,2,4,5,7,9,11)[step] + alt

def hz(n):
    return 440*2**((pitch(n)-69)/12)

def clock(d):
    return np.arange(round(SR*d), dtype=np.float32) / SR

def smooth(x):
    y = x.clip(0,1)
    return y*y*(3-2*y)

def swell(t, attack, hold, release):
    return smooth(t/attack)*smooth((hold+release-t)/release)

def path(t, interval, amount=1):
    points = int(t[-1]/interval)+2
    return np.interp(t, np.arange(points)*interval,
                     u(-amount, amount, points)).astype('f')

def cycle(freq):
    return np.cumsum(freq, dtype='d') * (tau/SR)

def place(start, signal, pan, space):
    a = round(start*SR)%N
    s = np.asarray(signal, 'f')
    for ch, level in enumerate((np.sqrt(1-pan), np.sqrt(1+pan))):
        x = s*level
        k = min(N-a, len(s))
        dry[ch,a:a+k] += x[:k]
        send[ch,a:a+k] += x[:k]*space
        if k<len(s):
            dry[ch,:len(s)-k] += x[k:]
            send[ch,:len(s)-k] += x[k:]*space

def hiss(size, color):
    # A finite bank of random-phase, independently weighted oscillators.
    n = 1 << (size-1).bit_length()
    f = np.fft.rfftfreq(n,1/SR).astype('f')
    a = rng.standard_normal((len(f),2), dtype='f').view('complex64')[:,0]
    x = np.fft.irfft(a*color(f))[:size]
    return (x/np.std(x)).astype('f')

def bell_curve(f, center, width):
    return exp(-.5*((f-center)/width)**2)

def harp(start, key, gain, pan, kind='gut'):
    """Damped, slightly dispersive modes. Brightness follows hand pressure."""
    f = hz(key) * u(.999,1.001)
    glass = kind=='glass'
    dur = min(6.6, (5.0 if glass else 4.0)*(330/f)**.28)
    t = clock(dur)
    p = (tau*f)*t.astype('d')
    strike = u(.126,.206)
    decay = (1.34 if glass else 1.0)*dur/4.5
    x = np.zeros_like(t)
    if glass:
        for ratio, amp, rate in [(1,.8,1),(1.0015,.33,1.4),(2,.36,1.9),
                                (2.991,.12,3),(4.13,.18,4),(5.4,.092,6),
                                (7.72,.05,14),(10.57,.026,19)]:
            if ratio*f < 14000:
                x += amp*sin(p*ratio+u(0,2)).astype('f')*exp(-rate*t/decay)
    else:
        for k in range(1,16):
            if k*f > 12500:
                break
            amp = np.sin(np.pi*strike*k)/np.sin(np.pi*strike) / k**1.67
            damp = (1+.28*(k-1)+.031*(k-1)**2)
            v = p*(k*(1+.000019*k*k)) + k*.059*(1-exp(-65*t))
            x += amp*sin(v+u(-.35,.35)).astype('f')*exp(-damp*t/decay)
        x += .10*sin(p*1.003).astype('f')*exp(-1.3*t/decay)
    # A soft, noisy finger or hammer contact on the body.
    h = clock(.096)
    contact = hiss(len(h),lambda fr: bell_curve(fr,1500,790)+.6*bell_curve(fr,3500,1800))
    x[:len(h)] += (.040 if glass else .088)*contact*exp(-h*58)*smooth((.096-h)/.03)
    x *= smooth(t/(.008 if glass else .004))*smooth((dur-t)/.55)
    place(start, gain*x*(350/f)**.16, pan, .84 if glass else .43)

def bowed(start, key, dur, level, pan, bass=False, choir=False):
    """Separate desks, each with its own bow pressure, drift and vibrato."""
    f = hz(key)
    attack = u(.48,.91) if not bass else u(.19,.42)
    release = u(.56,1.00)
    if choir:
        attack,release = .95,1.25
    t = clock(dur+release)
    envelope = swell(t,attack,dur,release)
    for player in (-1, 1):
        vib = sin(t*tau*u(4.4,5.3)+u(0,tau)+path(t,.38,.48))
        tune = player*.0022 + path(t,.43,.0025) + vib*u(.0013,.0033)
        p = cycle(f*(1+tune)) + u(0,tau)
        strength = .96+path(t,.34,.075)+path(t,.81,.11)
        x = np.zeros_like(t)
        for k in range(1, 17 if not choir else 11):
            a = f*k
            if choir:
                weight = (.86*bell_curve(a,490,151)+.29*bell_curve(a,1070,141)
                          +.1*bell_curve(a,2350,140)+.24)/k**.64
            else:
                weight = (.79+.38*bell_curve(a,450,170)+.28*bell_curve(a,1450,450)
                          +.34*bell_curve(a,2620,480))/(k**(1.13 if bass else 1.26))
                weight *= u(.72,1.2) / (1+(a/3700)**3)
            x += weight*sin(k*p+u(0,tau)).astype('f')*(strength if k>2 else 1)
        if not choir:
            x += .017*hiss(len(t),lambda fr:bell_curve(fr,2160,1150))
        spread = .09 if bass else .235
        place(start+u(-.05,.05), level*.68*x*envelope*strength,
              pan+player*spread, .68 if choir else .25 if bass else .49)

def reed(start, key, dur, level, pan, slide=0, voice='flute', tied=False):
    """Single breath. A short bend takes the player into the next fingering."""
    f = hz(key)
    low = voice=='cor'
    attack = u(.057,.118) if not tied else .045
    release = .088 if slide else u(.16,.29)
    t = clock(dur+release)
    vib = sin(t*tau*u(4.58,5.26)+path(t,.24,.31))
    life = (.88+.14*sin(np.pi*t/(dur+release)) + path(t,.149,.038)
            + .024*vib + path(t,.035,.01))
    cents = path(t,.115,3.8) - (6 if tied else 23)*exp(-t*29)
    cents += u(8,16)*vib*smooth((t-.065)/.49)
    if slide:
        cents += slide*smooth((t-dur+.062)/.13)
    else:
        cents -= 12*smooth((t-dur+.09)/.32)
    p = cycle(f*exp(cents*.00057762))
    x = np.zeros_like(t)
    if low:
        spectrum = [.79,.59,.36,.19,.16,.105,.07,.07,.046,.026,.015,.013]
    else:
        spectrum = [.95,.265,.123,.051,.035,.017,.013,.008]
    for k, weight in enumerate(spectrum,1):
        if k>1:
            weight *= u(.86,1.13)*(life**(1+k*.34))
            if low:
                weight *= .66+.71*bell_curve(k*f,1100,400)
            else:
                weight *= 1.14/(1+(f/800)**2)
        x += weight*sin(k*p+u(0,tau)).astype('f')
    roughness = hiss(len(t),lambda fr:bell_curve(fr,2*f,1.22*f)
                      +.35*bell_curve(fr,3.57*f,510)+.22*bell_curve(fr,4400,1650))
    x += roughness*((.035 if low else .084)+(.025 if tied else .185)*exp(-24*t))
    x *= life*swell(t,attack,dur,release)
    place(start, x*.903*level*(440/f)**.18, pan, .53 if low else .69)


# Bass, three divisi parts and an optional upper line, then a six-string
# hand position. A dot lets the top desk rest. Choir vowels enter in the glade.
harmony = [
    'G2 D3 B3 F4 .  | G2 D3 A3 B3 D4 F4',
    'F2 A3 D4 E4 .  | F2 D3 A3 D4 E4 A4',
    'E2 B2 G3 D4 .  | E2 B2 G3 B3 D4 F4',
    'A2 E3 B3 D4 .  | A2 E3 B3 D4 E4 A4',
    'B2 F3 A3 D4 .  | B2 F3 A3 C4 D4 F4',
    'A2 E3 A3 C4 .  | A2 E3 A3 C4 E4 F4',
    'G2 D3 B3 E4 .  | G2 D3 A3 B3 E4 G4',
    'A2 E3 B3 D4 .  | A2 E3 A3 B3 D4 E4',

    'D2 A2 F3 E4 A4 | D3 A3 D4 E4 F4 A4',
    'C2 A2 E3 B3 E4 | C3 E3 A3 B3 C4 E4',
    'B1 F3 A3 D4 F4 | B2 F3 A3 D4 F4 A4',
    'A2 E3 A3 C4 E4 | A2 E3 A3 C4 E4 A4',
    'G2 D3 B3 F4 A4 | G2 D3 B3 D4 F4 A4',
    'F2 A3 D4 E4 A4 | F2 D3 A3 D4 E4 A4',
    'E2 B2 G3 D4 F4 | E2 B2 G3 B3 D4 F4',
    'A2 E3 G3 C4 E4 | A2 E3 G3 B3 C4 E4',

    'B1 F3 A3 D4 .  | B2 F3 C4 D4 F4 A4',
    'G2 D3 B3 F4 .  | G2 D3 B3 D4 F4 B4',
    'D2 A2 F3 E4 .  | D3 A3 D4 E4 F4 A4',
    'E2 B2 G#3 D4 . | E2 B2 E3 G#3 D4 F4',
    'G2 D3 A3 B3 .  | G2 D3 A3 B3 D4 A4',
    'F2 D3 A3 D4 .  | F2 D3 A3 D4 F4 A4',
    'E2 B2 G3 D4 .  | E2 B2 G3 B3 D4 G4',
    'F2 C3 A#3 E4 . | F2 C3 F3 A#3 C4 E4',

    'B1 F3 A3 D4 F4 | B2 F3 A3 C4 D4 F4',
    'A2 F3 A3 C4 E4 | A2 E3 A3 C4 E4 F4',
    'G2 D3 B3 D4 A4 | G2 D3 G3 B3 D4 A4',
    'D2 A2 F3 D4 F4 | D3 A3 D4 E4 F4 A4',
    'Cn2 G2 E3 B3 G4| Cn3 G3 B3 D4 E4 G4',
    'G2 D3 B3 D4 F4 | G2 D3 G3 B3 D4 F4',
    'E2 B2 G3 D4 F4 | E2 B2 G3 B3 D4 F4',
    'A2 E3 B3 D4 E4 | A2 E3 A3 B3 D4 E4',

    'D2 A2 F3 E4 A4 | D3 A3 D4 E4 F4 A4',
    'C2 A2 E3 B3 E4 | C3 E3 A3 B3 C4 E4',
    'B1 F3 A3 D4 F4 | B2 F3 A3 D4 F4 A4',
    'A2 E3 A3 C4 E4 | A2 E3 A3 C4 E4 F4',
    'G2 D3 B3 F4 A4 | G2 D3 A3 B3 D4 F4',
    'F2 D3 A3 D4 F4 | F2 D3 A3 D4 E4 F4',
    'E2 B2 G3 D4 F4 | E2 B2 G3 B3 D4 F4',
    'A2 E3 G3 C4 E4 | A2 E3 A3 B3 C4 E4',

    'G2 D3 B3 D4 .  | G2 D3 A3 B3 D4 F4',
    'F2 A3 D4 E4 .  | F2 D3 A3 D4 E4 A4',
    'E2 B2 G3 D4 .  | E2 B2 G3 B3 D4 G4',
    'D2 A2 F3 A3 .  | D3 A3 D4 E4 F4 A4',
    'Cn2 G2 E3 B3 . | Cn3 G3 B3 D4 E4 G4',
    'G2 D3 B3 D4 .  | G2 D3 A3 B3 D4 G4',
    'A2 E3 B3 D4 .  | A2 E3 B3 D4 E4 A4',
    'F2 D3 A3 E4 .  | F2 D3 A3 D4 E4 A4',
]
# Pluck order. Each column spans a quaver. Parentheses are two sixteenths.
hands = [
    '0124.3','1.254.','0.1345','23.51.',
    '014.25','13.452','01234.','1.5..3',
    '01(23)4.2','1.25.3','012453','13.542',
    '012(34)52','1.254.','0124.3','1345..',
    '01.4..','2.3.5.','1..45.','0.35.4',
    '01..3.','1.254.','0.134.','1..54.',
    '0124.3','1.254.','012345','14.532',
    '012(34)54','13.452','012453','13.52.',
    '012(34)52','124532','01245(32)','13.542',
    '01(23)452','1235.2','012453','1.45..',
    '0.13.4','12.54.','0.3.5.','14.3..',
    '0124.5','2.453.','0.124.','13..4.',
]
intensity = [
    .74,.77,.8,.8, .83,.79,.87,.82, .98,.94,1,.93, 1,.95,.93,.8,
    .82,.85,.77,.85, .86,.86,.89,.84, .96,.94,1,1, 1.05,1,1.04,.99,
    1.12,1.12,1.1,1.04, 1.11,1.04,.94,.85, .76,.72,.68,.64, .77,.74,.72,.69,
]

def accompaniment():
    import re
    assert len(harmony)==len(hands)==len(intensity)==48
    for m, (part, diagram, dyn) in enumerate(zip(harmony,hands,intensity)):
        strings, harp_notes = [p.split() for p in part.split('|')]
        for i,key in enumerate(strings):
            if key=='.':
                continue
            gain = (.125,.071,.064,.053,.035)[i] * dyn
            pan = (0,.27,-.32,.08,-.43)[i]
            advance = .13 if i==0 else .30
            bowed(at(m)-advance,key,at(m+1)-at(m)+advance*.38,gain,pan,bass=i==0)
        if 24<=m<39:
            for i in (3,4):
                bowed(at(m)-.48,strings[i],at(m+1)-at(m)+.08,.044*dyn,
                      .41 if i==3 else -.28,choir=True)
        for beat, marks in enumerate(re.findall(r'\d|\.|\(\d\d\)',diagram)):
            if marks=='.':
                continue
            for j, index in enumerate(marks.strip('()')):
                k = int(index)
                moment = at(m,beat+.5*j)+u(-.016,.016)+(.026 if beat in (2,5) else 0)
                strength = (1,.68,.72,.87,.66,.61)[beat]*u(.87,1.09)*dyn**.56
                harp(moment,harp_notes[k],.218*strength*(.77 if j else 1),-.38+.058*k)
        if m in (0, 3, 8, 12, 16, 23, 24, 28, 32, 36, 40, 44):
            # A second hand quietly breaks a high chord.
            for j,k in enumerate((2,4,5)):
                harp(at(m)+j*.061-.065, pitch(harp_notes[k])+12,
                     (.067,.071,.063)[j]*dyn, .34+.079*j)


# Duration in eighths follows each note, separated by a slash.
# Every phrase ends in a breath, with a little pitch fall.
def phrase(m, beat, score, level=.20, voice='flute', pan=-.06):
    notes = [v.split('/') for v in score.split()]
    pos = at(m,beat)+u(.013,.05)
    for i, (key, duration) in enumerate(notes):
        d = float(duration)
        beat += d
        next_pos = at(m,beat)+u(.012,.06)
        final = i==len(notes)-1
        slide = 0 if final else (pitch(notes[i+1][0])-pitch(key))
        slide = np.clip(slide*13,-56,56)
        velocity = .81 + .19*np.sin(np.pi*(i+.35)/len(notes))
        if d<.78:
            velocity *= .78
        reed(pos, key, next_pos-pos-(.08 if final else .025),
             level*velocity*u(.93,1.055), pan, slide, voice, i>0)
        pos = next_pos

def wind_parts():
    # The call: third down, leap back, fall through a sixth.
    phrase(0, 3, 'D5/1 B4/1 A4/1 F4/3 E4/1 F4/1.5', .19)
    phrase(2, 1, 'G4/1 B4/2.5 A4/.5 G4/1 E4/3.5', .18)
    phrase(4, 2, 'F4/1 A4/1 B4/2 C5/3 A4/1 F4/2 E4/3.5', .19)
    phrase(7, 3.5, 'E4/.5 F4/1 A4/1 D5/3.5 E5/.5 D5/1 A4/1 B4/3 A4/1 E4/1.5', .217)
    phrase(10, .5, 'F4/1 A4/1 B4/2.5 D5/1 C5/2 A4/3', .199)
    phrase(12, 0, 'D5/1 B4/1 A4/1 F4/2 A4/1 E4/3 D4/1 E4/1 F4/1 G4/2 B4/1 A4/1 G4/1 E4/1 C4/3.5', .199)

    # In the shade the lower player takes over.
    def cor(m, beat, score, level=.18):
        phrase(m,beat,score,level,'cor',.22)
    cor(15, 5, 'A3/1 B3/2 F4/1 E4/2 D4/1 B3/3 A3/1 B3/1.5')
    cor(18, 1, 'A3/1 D4/2 F4/1 A4/1 G#4/3 F4/1 E4/1.5',.171)
    cor(20, 0, 'D4/3 B3/2 A3/1 F3/3 A3/2',.163)
    cor(22, 0, 'G3/1 B3/1 D4/3 E4/1 C4/2 A#3/1 C4/2',.17)
    phrase(21,3.5,'A4/1 F4/1.5 G4/3',.132)
    phrase(23,3,'E4/1 F4/1 C5/1 B4/4 A4/1 F4/1 E4/2 C4/1 E4/1.5')
    phrase(26,0,'B4/2 D5/1 E5/2 D5/1 A4/3 F4/1 E4/1',.207)
    phrase(28,0,'G4/1 B4/1 D5/1 E5/3 D5/2 B4/1 A4/2 F4/1 G4/4',.192)
    cor(28,2,'E4/3 D4/1 B3/3 D4/3 E4/2 B3/1 D4/3 C4/2',.134)

    # Reprise, with contrary motion and a turn at the top.
    phrase(31, 3,'E4/1 F4/1 A4/1 D5/3 E5/.5 F5/.5 E5/1 D5/1 C5/3 B4/1 A4/1',.225)
    cor(31, 4,'A3/2 F4/2 E4/1 D4/3 E4/2 C4/1 A3/2',.139)
    phrase(34, 0,'B4/2 A4/1 F4/2 D4/1 E4/2 F4/1 A4/2',.203)
    cor(34, 2,'D4/2 F4/1 A4/1 C4/2 A3/1 C4/2',.126)
    phrase(36, 0,'D5/1 B4/1 A4/1 F4/2 A4/1 E4/2 D4/1 F4/2 A4/1 B4/3 A4/1 G4/1 F4/1 E4/4',.202)
    cor(36, 0,'B3/3 D4/3 A3/3 B3/2 A3/1 G3/3 B3/3 C4/3',.129)

    # Small fragments between the last chimes.
    phrase(40, 3,'D5/1 B4/1 A4/1 F4/3 E4/2',.162)
    cor(42,1,'B3/1 D4/1 G4/2 E4/1 D4/3 A3/1.5',.123)
    phrase(44, 2,'E4/1 G4/1 B4/2 A4/3 G4/1 D4/1.5',.156)
    phrase(46, 3,'B4/1 A4/1 E4/1 F4/3.5',.138)

def lights():
    # Water drops and their much softer reflections on the opposite bank.
    for m, beat, melody in [
        (0, .5, 'D6/1 A5/1 F5/2'), (2, 4, 'B5/1 F5/1 E5/3'), (5, 3, 'C5/2 E5/1 B5/2 A5/1'),
        (9, 4, 'E5/.5 A5/.5 B5/1 F5/3'), (11,4,'E5/1 C5/1 D5/4'),
        (15,2,'B4/1 C5/1 E5/1 B5/2'), (17,3,'D5/1 B4/1 A4/1 F4/2'),
        (19,3,'B5/2 G#5/1 A5/1 D5/3'), (22,2,'B4/1 D5/2 G5/1 F5/3'),
        (25,2,'A5/1 E5/2 C5/1 D5/2'), (28,0,'B5/1 G5/1 E5/1 B4/3'),
        (30,4,'B4/.5 D5/.5 F5/1 E5/3'), (33,3,'A5/1 E5/1 C5/1 D5/1 F5/2'),
        (35, 3,'C5/1 E5/1 A5/1 B5/3'), (38,3,'B5/2 F5/1 E5/2 C5/1 A4/3'),
        (40,0,'F5/2 A5/1 D5/3'), (42,0,'B5/1 G5/1 D5/1 B4/2'),
        (43,3,'A4/1 F5/2 E5/2 G5/1 B5/3'), (46,0,'E5/1 B4/1 A4/3'),
        (47,3,'D5/1 E5/1 A5/2')]:
        for i, note in enumerate(melody.split()):
            key,dur = note.split('/')
            start = at(m,beat)+u(.015,.062)
            pan = u(.23,.64)
            strength = u(.065,.091)*(.87 if i else 1)*(.73 if m==0 else 1)
            harp(start,key,strength,pan,'glass')
            harp(start+.611,key,.175*strength,-pan,'glass')
            beat += float(dur)


def woods():
    # A shifting canopy with two distinct scales of motion.
    for i in range(24):
        t = clock(10)
        wind = hiss(len(t),lambda f:f/(f+180)/(1+(f/680)**2))
        leaves = hiss(len(t),lambda f:bell_curve(f,4120,1900))
        x = .0054*wind*(1+path(t,1.3,.46))+.0015*leaves*(1+path(t,.29,.45))
        place(i*5-2,x*sin(np.pi*t/10)**2,(-1)**i*.69,0)
    # Tiny cavities of water, each with a rising resonance.
    for start in u(0,120,2550):
        t = clock(.092)
        f = u(730,2860)
        x = sin(t*tau*f*(1+t*u(.28,2.4)))*exp(-t*u(55,153))*smooth(t/.003)
        level = .003 + .004*np.cos(tau*start/24)**4
        place(start, x*level, u(-.84,.12),.24)
    # A few birds sing across the spaces at phrase ends.
    for start, pan, root, calls in [
        (.68, .66,2130,3),(13.2,-.63,1850,2),(28.8,.78,2570,2),
        (44.1,-.54,1740,4),(58.4,.61,2240,2),(73.1,-.78,2080,3),
        (97.2,.53,2170,2),(105.4,-.79,1920,3),(113.9,-.65,2160,2)]:
        for i in range(calls):
            size = u(.107,.252)
            t = clock(size)
            f = np.interp(t/size,[0,.24,.68,1],
                [u(.75,1.),u(1.02,1.25),u(1.11,1.4),u(.91,1.08)])
            p = cycle(root*(f+.019*sin(133*t)))
            x = (sin(p)+.1*sin(2*p))*sin(np.pi*t/size)
            place(start,u(.006,.015)*x,pan,.9)
            start += size+u(.081,.24)

def finish():
    # Discrete reflections and a diffuse, three-band decay. A circular FFT
    # sends the last notes into bar one, preserving the room at every seam.
    t = clock(5)
    freq = np.fft.rfftfreq(N,1/SR).astype('f')
    response = np.interp(freq,
        [0,23,37,55,90,175,300,450,730,1250,2500,5300,9000,16000,22050],
        [0,0,.68,1.04,.99,.92,.78,.85,1.0,1.18,1.48,1.71,1.58,.86,0]).astype('f')
    for ch in range(2):
        impulse = np.zeros(len(t),'f')
        for center,width,decay,gain in [(410,320,3.8,.34),(1390,880,3.25,.25),
                                        (4200,2460,2.25,.20)]:
            v = hiss(len(t),lambda f:bell_curve(f,center,width)*smooth(f/160))
            v *= exp(-6.91*t/decay)*smooth((t-.034)/.11)*smooth((5-t)/.55)
            impulse += v*(gain/np.linalg.norm(v))
        for time, gain in zip([.023,.041,.061,.092,.146],[.19,-.17,.145,-.097,.076]):
            impulse[round(SR*(time+u(-.006,.006)))] += gain
        source = .73*send[ch]+.45*send[1-ch]
        wet = np.fft.rfft(source)*np.fft.rfft(impulse,N)
        # Reduce sub-bass in the return.
        wet *= smooth((freq-56)/120)
        dry[ch] = np.fft.irfft((np.fft.rfft(dry[ch])+wet)*response)
    # Correct for the slight off-center seating of the soloists.
    power = np.mean(dry**2, axis=1, keepdims=True)
    dry[:] *= (power.mean()/power)**.4
    # Soft peak rounding and triangular dither at quantization.
    dry[:] = np.tanh(dry*(.151/np.sqrt(np.mean(dry**2))))
    dry[:] *= 29000/np.max(np.abs(dry))
    dry[:] += rng.random(dry.shape,dtype='f')-rng.random(dry.shape,dtype='f')
    with wave.open(str(Path(__file__).with_name('forest.wav')), 'wb') as out:
        out.setparams((2,2,SR,N,'NONE','not compressed'))
        out.writeframes(np.rint(dry.T).astype('<i2').tobytes())

if __name__ == '__main__':
    accompaniment()
    wind_parts()
    lights()
    woods()
    finish()

