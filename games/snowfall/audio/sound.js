(() => {
  "use strict";

  // "Moon on the Ridge" · a 36-bar lullaby in D, two slow pulses per bar.
  // Chords are voiced from the bass upwards. Each melody pair is an
  // eighth-note offset and MIDI pitch. Long gaps let the celesta ring out.
  const chords = {
    D:  [38, 57, 62, 66],  Bm: [35, 54, 57, 62],
    G:  [43, 55, 59, 62],  A:  [40, 57, 61, 64],
    Fm: [42, 54, 57, 61],  Em: [40, 55, 59, 64],
    As: [45, 52, 59, 62],  G6: [43, 55, 59, 64],
    Df: [42, 57, 62, 66],  Da: [45, 54, 62, 66]
  };
  const song = [
    ["D",  0,74, 2,76, 3,78], ["Bm", 0,81, 4,78],
    ["G",  0,76, 3,74, 5,71], ["As", 0,69],
    ["Df", 1,69, 2,74, 3,78], ["G6", 0,83, 3,81],
    ["Em", 0,79, 2,78, 4,76], ["A",  0,76, 4,73],
    ["D",  0,74, 2,76, 3,78], ["Bm", 0,81, 3,86, 5,83],
    ["G",  0,81, 3,79],       ["Df", 0,78, 4,74],
    ["Em", 0,76, 3,71, 5,74], ["As", 0,76, 3,73],
    ["D",  0,74],              ["D",  3,69, 5,66],
    // The central four bars breathe a little slower, with a low bell response.
    ["D",  0,78, 2,81, 3,76], ["Bm", 0,74, 2,76, 3,69],
    ["G",  0,71, 2,74, 3,79, 5,78], ["As", 0,76, 3,74],
    ["Bm", 0,71, 3,74],       ["Fm", 0,73, 2,71, 3,69],
    ["G6", 1,67, 3,71, 5,74], ["D",  0,78],
    ["Bm", 0,78, 2,81, 3,83], ["G",  0,86, 4,83],
    ["Em", 0,79, 3,76],       ["As", 0,74, 3,76, 5,81],
    ["D",  0,78, 2,76, 3,74], ["Da", 2,69, 3,73, 5,74],
    ["G",  0,71, 3,74, 5,79], ["Df", 0,78, 4,74],
    ["G6", 0,76, 3,79, 5,83], ["A",  0,81, 3,76, 5,73],
    ["D",  0,74, 3,69],       ["D",  0,66]
  ];
  const hz = key => 440 * 2 ** ((key - 69) / 12);

  class WinterSound {
    constructor() {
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

    _tone(dest, at, frequency, level, attack, tail, endFrequency) {
      const o = this.ctx.createOscillator(), envelope = this.ctx.createGain();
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

    _schedule() {
      const now = this.ctx.currentTime;
      if (this.paused || this.nextAt > now + .55) return;
      if (this.nextAt < now) this.nextAt = now + .04;
      const [chord, ...melody] = song[this.nextBar];
      const notes = this.chord = chords[chord];
      const at = this.nextAt;
      const bridge = this.nextBar >= 16 && this.nextBar < 20;
      const eighth = 60 / ((bridge ? 40 : 48) * 3);
      // Stagger the entrances so that the soft choir swells behind the bells.
      notes.forEach((key,i) => {
        const vol = i === 0 ? .069 : .038;
        this._tone(this.music, at + .04*i, hz(key), vol, .76 + .08*i, 5.35);
        if (i) this._tone(this.music, at + .06*i, hz(key)*.997, vol*.37, 1, 4.7);
      });
      if (bridge) {
        this._bell([50,47,55,57][this.nextBar-16], at, .068, -.18, 5.2, this.music);
        if (this.nextBar === 19) this._bell(50, at+3*eighth, .064, .14, 4.5, this.music);
      } else if (this.nextBar % 4 !== 3) {
        this._bell(notes[1]+12, at+eighth*1.03, .028, -.29, 3.0, this.music);
        this._bell(notes[2]+12, at+eighth*3.99, .024, .23, 3.3, this.music);
      }
      for (let j = 0; j < melody.length; j += 2) {
        const beat = melody[j], key = melody[j+1];
        const weight = beat === 0 ? .094 : beat === 3 ? .081 : .063;
        this._bell(key, at + beat*eighth + .012*Math.sin(key), weight * (key > 80 ? .76 : 1),
          .21 * Math.sin(this.nextBar*.91 + j*.34), 4.6, this.music);
      }
      this.nextAt += 6 * eighth;
      this.nextBar = (this.nextBar + 1) % song.length;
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
