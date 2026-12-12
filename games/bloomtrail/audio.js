'use strict'
let audio,
  musicTime = 0,
  note = 0
function unlock() {
  if (!state.sound) return
  try {
    if (!audio && window.AudioContext) audio = new AudioContext()
    if (audio?.state === 'suspended') audio.resume().catch(() => {})
  } catch {}
}
function tone(hz, len = 0.14, vol = 0.035, end = hz, type = 'sine', delay = 0) {
  if (!audio || !state.sound) return
  const o = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime + delay
  o.type = type
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(end, t + len)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g)
  g.connect(audio.destination)
  o.start(t)
  o.stop(t + len + 0.01)
}
function chime() {
  ;[523, 659, 784, 1046].forEach((n, i) => tone(n, 0.67, 0.042, n, 'sine', i * 0.086))
}
function music() {
  if (clock < musicTime || !audio || !state.sound) return
  const n = [392, 494, 587, 740, 659, 587, 494, 440, 330, 392, 494, 587, 659, 740, 880, 587][note % 16]
  tone(n, 1.67, 0.019)
  if (note % 4 === 0) tone(n / 4, 3.8, 0.028)
  note++
  musicTime = clock + (note % 4 === 0 ? 1.82 : 0.61)
}
