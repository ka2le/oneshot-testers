(() => {
  "use strict";

  // Three original scores. Each bar has a chord, a tune and optionally a
  // second line. One space-separated group lasts an eighth note. "fe" divides
  // that time equally, "." holds, lowercase sounds an octave higher. D major.
  const pitches = { C:61, D:62, E:64, F:66, G:67, A:69, B:71,
                    c:73, d:74, e:76, f:78, g:79, a:81, b:83, h:85, i:86, j:88 };
  // Cello plus three close voices, also used to harmonize the landing chimes.
  const chords = {
    D:   [38,57,62,66], Df:  [42,57,62,66], Da: [45,54,57,62],
    D7:  [38,54,60,62], G:   [43,55,59,62],
    Gm:  [43,55,58,62], G6:  [43,59,62,64],
    A:   [45,57,61,64], Ac:  [37,57,61,64], As: [45,57,62,64],
    A7:  [45,55,61,64], Bm: [35,54,59,62],
    Ba:  [45,54,59,62], Em:  [40,55,59,64],
    E7:  [40,56,59,62], Fm:  [42,54,57,61], F7: [42,52,58,61],
    B7:  [47,57,63,66], C:   [36,55,60,64]
  };

  // Silver Runners • 6/8 • a quick downward turn and a leap up to the fifth.
  const runners = [
    ["D",  "f .e d a . f"], ["Ac", "e . c A . c", ". . . E F G"],
    ["Bm", "d .e f b . a"], ["Da", "f . d . . A", "D . . F G A"],
    ["G",  "B .A B g . f"], ["Df", "e . d A . F"],
    ["Em", "G B e g . f"],  ["A7", "e . . A B c", "C . E G . E"]
  ];
  const sleigh = [
    ...runners,
    ["D",  "f .e d a . f"], ["Ac", "e . c A . e"],
    ["Bm", "f .g a b . i"], ["Fm", "h . a . . f", "A . c f e c"],
    ["G",  "g .f e d . B"], ["Df", "A d f a . f"],
    ["Em", "e .d B g . e"], ["A",  "c . . e . a", "A . B c . E"],

    ["G",  "b . . a g f", "G B d . . ."], ["D", "a . . f . d", "F A d A . F"],
    ["Em", "g . . f e d", "E G B . . ."], ["Bm","f . . d . B", "F B d B . F"],
    ["C",  "e . d G . e"], ["G",  "d . B G . B"],
    ["E7", "e . f d . B"], ["A7", "c . . . A B", "E . G A . ."],

    ["Bm", "d .c B f . d"], ["Fm", "c . A F . A"],
    ["G",  "B .A B d . g"], ["D7", "f . d . . f", "A . . D E F"],
    ["G",  "g . a b . g"],  ["Gm", "d . e g . d"],
    ["Da", "A d f a . d"],  ["A7", "e . . AB cd eg"],

    ...runners,
    ["D",  "f .e d a . f", "A . F d . A"], ["F7", "e . c F . c", "F . . E . C"],
    ["Bm", "d .e f b . i"], ["Ba", "a . . f . d", "F B d f . B"],
    ["G",  "g .f e d . B"], ["A7", "A B c e . g"],
    ["D",  "f . d . . .", "D F A d . F"], ["As", "A . . A B de", "E . . A . ."]
  ];

  // The Lantern Waltz • 3/4 • a slow arcing melody above a turning bass.
  const lanterns = [
    ["Bm", "B . f . . e", "F . D . B ."], ["G",  "d . . B A B"],
    ["D",  "A . d . f ."], ["A",  "e . . . c d", "E . A . . ."],
    ["Em", "B . g . . f"], ["Bm", "d . . c B A"],
    ["G6", "G . B . d ."], ["F7", "c . . . . F", "F . E . C ."]
  ];
  const waltz = [
    ...lanterns,
    ["Bm", "B . f . . e"], ["G",  "d . . f g b"],
    ["D",  "a . . f d f"], ["A",  "e . . . A c"],
    ["Em", "B . e . . f"], ["Gm", "g . . e d ."],
    ["Da", "f . . d A ."], ["A7", "e . . . e f", "G . E . C ."],

    ["G",  "g . . d B d", "G . B . . ."], ["Df", "a . . d A d", "F . A . . ."],
    ["Em", "b . . g f e"], ["A",  "a . . . e f", "A . c . A ."],
    ["G",  "g . . f e d"], ["Df", "f . . e d A"],
    ["E7", "B . d . f ."], ["A7", "e . . . cd ef", "A . G . E ."],

    ["D",  "a . . f e d"], ["Ac", "c . . A c e"],
    ["Bm", "d . . B d f"], ["D7", "a . . . f .", "F . A . d ."],
    ["G",  "b . . a g f"], ["Gm", "g . . d e ."],
    ["Bm", "f . B . d ."], ["F7", "c . . . . F", "F . E . C ."],

    ...lanterns,
    ["Bm", "B . f . . e", "D . B . . A"], ["G", "d . . f g b", "G . B . . d"],
    ["D",  "a . i . . a"], ["Fm", "f . . e c ."],
    ["Em", "B . g . . e"], ["F7", "c . . . e c"],
    ["Bm", "d . . . . .", "F . B . d ."], ["F7", "c . . . F .", "E . C . . ."]
  ];

  // Clockwork Snowflakes • 4/4 • antiphonal music boxes, then a canon.
  const clockwork = [
    ["D",  "d A f A e . d .", ". . . . A F A d"],
    ["G",  "B G d G B . A B", ". . . . G D G ."],
    ["A",  "c A e A g . fe c"], ["D", "d . . . A B d e", "F A d f . . . ."],
    ["Bm", "f B d B f . e d"], ["E7", "e B d B e . f e"],
    ["As", "d A B d a . g f"], ["A7", "e . . c A . AB c", "A E G . C E . ."],

    ["D",  "d A f A e . d .", ". . . . A F A d"],
    ["G",  "B G d G B . A B", ". . . . G D G ."],
    ["A",  "c A e A g . a g"], ["B7", "f . . B f . a f", "B F A . . . . ."],
    ["Em", "g e B e g . f e"], ["Df", "f d A d f . e d"],
    ["G",  "B d g B d . A B"], ["A7", "c . e . g . ef ga"],

    ["Bm", "b . . a f . d .", ". . B . . A F ."],
    ["Fm", "a . . f c . A .", ". . A . . F C ."],
    ["G",  "g . . f d . B .", ". . G . . F D ."],
    ["D",  "f . e d A . de f", ". . F . E D A ."],
    ["Em", "g . . f e B g e"], ["Bm", "f . . e d B f d"],
    ["E7", "B d e f B d e f"], ["A7", "g . e . A . Bc ef"],

    ["D",  "d A f A e . d .", "F . A . c A F ."],
    ["G",  "B G d G B . A B", "D . G . G D G ."],
    ["A",  "c A e A g . fe c"], ["D",  "d . . . A B d e", "F A d f . . . ."],
    ["G",  "g d b d a . g f"], ["Df", "f A a A g . f e"],
    ["A7", "e c g e c . A c"], ["D",  "d . . . A . AB c", "D F A d . . . ."]
  ];
  const scores = [
    { bars:sleigh, eighth:60 / (84 * 3), pulse:3, length:6 },
    { bars:waltz, eighth:60 / (114 * 2), pulse:2, length:6 },
    { bars:clockwork, eighth:60 / (112 * 2), pulse:2, length:8 }
  ];
  const hz = key => 440 * 2 ** ((key - 69) / 12);

  class WinterSound {
    constructor(version = 0) {
      this.score = scores[version] || scores[0];
      this.muted = this.paused = false;
      this.nextBar = 0;
      this.chord = chords.D;
    }

    _build(Context) {
      const ctx = this.ctx = new Context();
      this.out = ctx.createGain();
      this.out.gain.value = this.muted ? 0 : .68;
      this.out.connect(ctx.destination);

      // A soft stereo tail with a few early reflections, shared by every voice.
      const hall = ctx.createConvolver();
      const impulse = ctx.createBuffer(2, 2.8 * ctx.sampleRate, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let low = 0;
        for (let i = 0; i < data.length; i++) {
          const t = i / ctx.sampleRate;
          low = .71 * low + .29 * (2 * Math.random() - 1);
          data[i] = low * Math.min(1, t * 50) * Math.exp(-2.45 * t);
        }
      }
      hall.buffer = impulse;
      const wet = ctx.createGain();
      wet.gain.value = .31;
      hall.connect(wet).connect(this.out);
      this.bus = ctx.createGain();
      this.bus.connect(hall);
      this.bus.connect(this.out);
      this.music = ctx.createGain();
      this.music.connect(this.bus);

      // Build the instrument shapes just once, including a short sample of
      // loose metal bells rattling in succession, played at different speeds.
      const wave = partials => ctx.createPeriodicWave(new Float32Array(partials.length),
        new Float32Array(partials));
      this.strings = wave([0,1,.41,.19,.145,.083,.045,.02,.025,.02]);
      this.cello = wave([0,1,.57,.27,.12,.06]);
      this.harp = wave([0,1,.34,.14,.12,.043,.018]);
      this.reed = wave([0,1,.095,.16,.03,.025]);
      this.left = ctx.createStereoPanner();
      this.right = ctx.createStereoPanner();
      this.left.pan.value = -.39;
      this.right.pan.value = .39;
      this.left.connect(this.music);
      this.right.connect(this.music);
      const rate = 24000;
      this.rattle = ctx.createBuffer(1, rate * .34, rate);
      const rattle = this.rattle.getChannelData(0);
      [0,.013,.028,.034,.049,.067].forEach((delay, index) => {
        const offset = Math.round(delay * rate);
        const f = [2830,3780,2320,3290,2570,4050][index];
        let last = 0;
        for (let i = 0; i < rate * .26; i++) {
          const t = i / rate, angle = t * f * 2 * Math.PI;
          const hiss = Math.random() - .5;
          const strike = Math.sin(angle) + .75 * Math.sin(angle * 1.53) +
            .45 * Math.sin(angle * 2.13) + 1.8 * (hiss - last);
          rattle[offset+i] += .14 * strike * Math.min(1, t*900) * Math.exp(-26*t);
          last = hiss;
        }
      });

      this.powder = ctx.createBuffer(1, ctx.sampleRate * .24, ctx.sampleRate);
      const noise = this.powder.getChannelData(0);
      for (let i = 0; i < noise.length; i++) noise[i] = 2 * Math.random() - 1;
      this.nextAt = ctx.currentTime + .12;
      this._schedule();
      this.timer = setInterval(() => this._schedule(), 275);
    }

    unlock() {
      const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!Context) return;
      try {
        if (!this.ctx) this._build(Context);
        if (!this.paused && this.ctx.state !== "running") this.ctx.resume().catch(() => {});
      } catch {
        // The game remains playable if this browser disables Web Audio.
        this.ctx = null;
      }
    }

    mute(value) {
      this.muted = value;
      if (this.ctx) this.out.gain.setTargetAtTime(value ? 0 : .68, this.ctx.currentTime, .02);
    }

    pause(value) {
      this.paused = value;
      if (!this.ctx) return;
      if (value) this.ctx.suspend().catch(() => {});
      else this.ctx.resume().catch(() => {});
    }

    _tone(dest, at, frequency, level, attack, tail, endFrequency, wave) {
      const o = this.ctx.createOscillator(), envelope = this.ctx.createGain();
      if (wave) o.setPeriodicWave(wave);
      o.frequency.value = frequency;
      if (endFrequency) o.frequency.exponentialRampToValueAtTime(endFrequency, at + tail * .74);
      const gain = envelope.gain;
      gain.setValueAtTime(0, at);
      gain.linearRampToValueAtTime(level, at + attack);
      gain.exponentialRampToValueAtTime(.00001, at + attack + tail);
      o.connect(envelope).connect(dest);
      o.start(at);
      o.stop(at + attack + tail + .01);
    }

    _bell(key, at, level, pan = 0, tail = 3.6, dest = this.bus) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      panner.connect(dest);
      const f = hz(key);
      // The slight detuning of the upper modes gives a struck-glass shimmer.
      this._tone(panner, at, f, level, .011, tail);
      this._tone(panner, at, f*1.003, level*.20, .018, tail*.77);
      this._tone(panner, at, f*2.013, level*.21, .006, tail*.43);
      this._tone(panner, at, f*3.94, level*.095, .004, tail*.17);
      this._tone(panner, at, f*5.38, level*.035, .003, tail*.09);
    }

    _shake(dest, at, speed, level) {
      const bell = this.ctx.createBufferSource(), gain = this.ctx.createGain();
      bell.buffer = this.rattle;
      bell.playbackRate.value = speed;
      gain.gain.value = level;
      bell.connect(gain).connect(dest);
      bell.start(at);
    }

    _bow(dest, key, at, level, duration, wave, cents = 0) {
      const o = this.ctx.createOscillator(), envelope = this.ctx.createGain();
      o.setPeriodicWave(wave);
      o.frequency.value = hz(key);
      o.detune.value = cents;
      const gain = envelope.gain;
      gain.setValueAtTime(0, at);
      gain.linearRampToValueAtTime(level, at + duration * .29);
      gain.linearRampToValueAtTime(level * .76, at + duration * .86);
      gain.exponentialRampToValueAtTime(.00001, at + duration + .48);
      o.connect(envelope).connect(dest);
      o.start(at);
      o.stop(at + duration + .5);
    }

    _chime(dest, key, at, level, ring) {
      const f = hz(key);
      // The short upper modes sparkle then leave space for the next note.
      const v = level * Math.min(1.15, 2 ** ((75 - key) / 24));
      this._tone(dest, at, f, v, .008, ring);
      this._tone(dest, at, f*1.003, v*.26, .013, ring*.74);
      this._tone(dest, at, f*2.013, v*.25, .004, ring*.38);
      this._tone(dest, at, f*4.08, v*.11, .002, ring*.18);
    }

    _line(line, at, response) {
      const {eighth, pulse, bars, length} = this.score;
      const notes = [];
      line.split(" ").forEach((group, i) => {
        for (let j = 0; j < group.length; j++) {
          if (group[j] !== ".") notes.push([i + j/group.length, pitches[group[j]]]);
        }
      });
      notes.forEach(([beat, key], i) => {
        const hold = ((notes[i+1]?.[0] ?? length) - beat) * eighth;
        const t = at + beat*eighth + .005*Math.sin(i+key);
        const weight = beat === 0 ? 1 : beat%pulse === 0 ? .92 : beat%1 ? .57 : .76;
        if (response) {
          if (bars === clockwork) this._chime(this.right, key, t, .062*weight, 1.7);
          else this._bow(this.right, key, t, .047*weight, hold, this.reed, 3);
          return;
        }
        const ring = bars === clockwork ? 1.56 : bars === sleigh ? 1.98 : 2.48;
        this._chime(bars === clockwork ? this.left : this.music, key, t,
          .114*weight, ring + hold*1.65);
        if (bars === waltz) {
          this._bow(this.music, key, t, .035*weight, hold, this.reed, -4);
        } else if (this.nextBar >= bars.length - 8 && beat%pulse === 0) {
          this._chime(this.right, key+12, t+.018, .033, 2.1);
        }
      });
    }

    _accompany(notes, at) {
      const {eighth, bars, length} = this.score;
      const bar = this.nextBar;
      const low = notes[0];
      const soft = bar >= 16 && bar < (bars === clockwork ? 24 : 28);
      const peak = bar >= bars.length-8 || (bars === waltz && soft);
      const volume = peak ? 1.1 : soft ? .8 : 1;
      const pluck = (step, key, level, tail = 1.45) => {
        const dest = step%2 ? this.left : this.right;
        this._tone(dest, at + step*eighth + .006, hz(key), level*volume, .008, tail, 0, this.harp);
      };
      const bass = (step, key, level) => {
        this._tone(this.music, at + step*eighth, hz(key), level*volume, .025,
          bars === waltz ? 4.2 : 2.75, 0, this.cello);
      };

      // Overlapping bows, spread across the stage with a slow natural beat.
      const warmth = (bars === waltz ? .034 : bars === sleigh ? .026 : .02) * volume;
      for (let i = 1; i <= 3; i++) {
        const onset = at + .022*i;
        const duration = eighth*length;
        this._bow(this.left, notes[i], onset, warmth, duration, this.strings, -5+i);
        this._bow(this.right, notes[i], onset+.027, warmth*.78, duration, this.strings, 5-i);
      }
      bass(0, low, .101);
      if (bars === sleigh) {
        bass(3, notes[1] - 12, .069);
        pluck(1, notes[2], .05);
        pluck(2, notes[3], .048);
        pluck(4, notes[1], .05);
        pluck(5, notes[2], .044);
        this._shake(this.left, at, .93 + .04*(bar%3), soft ? .039 : .079);
        this._shake(this.right, at+3*eighth, 1.07, soft ? .03 : .062);
        if (!soft) {
          this._shake(this.right, at+2*eighth, 1.12, .029);
          this._shake(this.left, at+5*eighth, .95, .042);
        }
      } else if (bars === waltz) {
        this._bow(this.music, low+12, at, .038, eighth*length, this.cello, 3);
        pluck(1, notes[1], .046, 2);
        pluck(2, notes[2], .056, 2.4);
        pluck(2.07, notes[3], .049, 2.3);
        pluck(4, notes[1], .05, 2.2);
        pluck(4.08, notes[2], .044, 2.1);
        if (bar%2 || peak) this._chime(this.right, notes[3]+12, at+5*eighth, .038, 2.8);
        if (peak) this._shake(this.left, at, .9, .044);
      } else {
        bass(4, notes[1]-12, .084);
        [1,3,5,7].forEach((step,i) => {
          pluck(step, notes[[1,2,1,3][i]], .061, 1.05);
          pluck(step+.045, notes[[3,3,2,2][i]], .044, .98);
        });
        if (!soft) {
          this._shake(this.right, at+2*eighth, .91, .062);
          this._shake(this.left, at+6*eighth, 1.12, .055);
        }
      }
      if (bar%8 === 7) {
        // A little upward harp sweep under the pickup to the next phrase.
        for (let n = 0; n < 6; n++) {
          const key = notes[1 + n%3] + (n < 3 ? 0 : 12);
          pluck(length-2 + n/3, key, .032 + n*.003, 2);
        }
      }
    }

    _schedule() {
      const now = this.ctx.currentTime;
      if (this.paused || this.nextAt > now + .55) return;
      if (this.nextAt < now) this.nextAt = now + .04;
      const {bars, length, eighth} = this.score;
      const [chord, melody, answer] = bars[this.nextBar];
      this.chord = chords[chord];
      this._accompany(this.chord, this.nextAt);
      this._line(melody, this.nextAt, false);
      if (answer) this._line(answer, this.nextAt, true);
      this.nextAt += length * eighth;
      this.nextBar = (this.nextBar + 1) % bars.length;
    }

    _puff() {
      const ctx = this.ctx, at = ctx.currentTime;
      const snow = ctx.createBufferSource(), soft = ctx.createBiquadFilter(), env = ctx.createGain();
      snow.buffer = this.powder;
      soft.type = "bandpass";
      soft.Q.value = .56;
      soft.frequency.setValueAtTime(1580, at);
      soft.frequency.exponentialRampToValueAtTime(440, at+.19);
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(.105, at+.018);
      env.gain.exponentialRampToValueAtTime(.00001, at+.22);
      snow.connect(soft).connect(env).connect(this.bus);
      snow.start(at);
      this._tone(this.bus, at, 145, .105, .014, .26, 310);
    }

    jump() {
      if (!this.ctx) return;
      this._puff();
      const at = this.ctx.currentTime;
      this._bell(69, at, .07, -.15, 1.4);
      this._bell(74, at+.10, .086, .14, 1.9);
    }

    bounce(row, gold) {
      if (!this.ctx || this.muted) return;
      this._puff();
      const at = this.ctx.currentTime;
      if (gold) {
        [86,90,93].forEach((key,i) => {
          const strike = at + i*.07;
          this._bell(key, strike, .078-i*.01, -.3+i*.3, 2.4);
          this._tone(this.bus, strike, hz(key)*2.76, .009, .004, 2);
        });
      } else {
        const key = this.chord[1 + row%3] + 12;
        this._bell(key,at+.018,.112,.12*Math.sin(row),1.85);
        this._bell(key+12,at+.1,.036,-.1,1.52);
      }
    }

    over() {
      if (!this.ctx) return;
      this.music.gain.setTargetAtTime(.57,this.ctx.currentTime,.45);
      [74,69,66,62].forEach((key,i) => this._bell(key,this.ctx.currentTime+i*.255,.078,0,3.8));
    }

    restart() {
      if (this.ctx) this.music.gain.setTargetAtTime(1,this.ctx.currentTime,.23);
    }
  }

  globalThis.WinterSound = WinterSound;
})();
