import { TRACKS, renderTrack } from './music.js'
export { TRACKS }

const volume = x => Math.max(0, Math.min(1, Number(x) || 0))
const trackFor = value => {
  const track = TRACKS.find(t => t.id === (value?.id ?? value))
  if (!track) throw new RangeError('Unknown song')
  return track
}

// One clock and one pre-rendered stereo source per performance. Rendering and
// playback are independent so the next song can be prepared before a gesture.
export function createAudioEngine() {
  let context, music, effects, current, cached
  let gain = .86, fxGain = .86, disposed = false

  function setVolume(value, sfx=value) {
    gain = volume(value)
    fxGain = volume(sfx)
    if (!context) return
    music.gain.setTargetAtTime(gain,context.currentTime,.009)
    effects.gain.setTargetAtTime(fxGain,context.currentTime,.009)
  }

  async function unlock() {
    if (disposed) throw new Error('Audio engine closed')
    if (!context) {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext
      context = new Audio({latencyHint:'interactive'})
      music = context.createGain()
      effects = context.createGain()
      music.gain.value = gain
      effects.gain.value = fxGain
      // The master is already limited offline. Keep the remaining headroom
      // for overlapping chimes, with a final zero-lookahead safety ceiling.
      const limiter = context.createWaveShaper()
      limiter.curve = Float32Array.from({length:2049}, (_,i) => {
        const x = i/1024-1
        return Math.abs(x)<.87 ? x : Math.sign(x)*(.87+.11*Math.tanh((Math.abs(x)-.87)/.11))
      })
      music.connect(limiter)
      effects.connect(limiter)
      limiter.connect(context.destination)
    }
    if (context.state !== 'running') await context.resume()
  }

  function prepare(value) {
    const track = trackFor(value)
    if (cached?.track === track) return cached.ready
    const job = {track}
    cached = job
    job.ready = renderTrack(track, () => !disposed && (cached===job || current?.track===track))
      .then(pcm => {
        if (!pcm) return null
        const buffer = new AudioBuffer({numberOfChannels:2,length:pcm.left.length,sampleRate:pcm.rate})
        buffer.copyToChannel(pcm.left,0)
        buffer.copyToChannel(pcm.right,1)
        return buffer
      })
    return job.ready
  }

  function tone(bus, when, from, to, length, level, wave='sine') {
    const osc = context.createOscillator(), envelope = context.createGain()
    osc.type = wave
    osc.frequency.setValueAtTime(from,when)
    osc.frequency.exponentialRampToValueAtTime(to,when+length)
    envelope.gain.setValueAtTime(0,when)
    envelope.gain.linearRampToValueAtTime(level,when+.002)
    envelope.gain.exponentialRampToValueAtTime(.00001,when+length)
    osc.connect(envelope).connect(bus)
    osc.start(when)
    osc.stop(when+length+.002)
    return osc
  }

  function getTime() {
    if (!current) return 0
    if (!current.source) return current.cursor
    return Math.min(current.track.duration,Math.max(current.cursor, context.currentTime-current.zero))
  }

  function getEnergy() {
    if (!current?.source) return 0
    const {beat,sections,duration} = current.track
    const time = getTime()
    if (time<0 || time>=duration) return 0
    const pos = time/beat
    const section = sections.find(s => pos < 4*(s.startBar+s.bars)) ?? sections.at(-1)
    const intensity = section.name==='build' ? .5+.5*(pos/4-section.startBar)/section.bars : section.energy
    return intensity*(.5+.5*Math.exp(-6*(pos%1)))*Math.min(1,(duration-time)/.7)
  }

  function schedule(run,buffer) {
    if (run !== current || run.paused || run.source || !buffer || run.cursor>=run.track.duration) return
    const bus = run.bus = context.createGain()
    run.bus.connect(music)
    const start = context.currentTime+.012
    run.zero = start-run.cursor
    run.bus.gain.setValueAtTime(0,start)
    run.bus.gain.linearRampToValueAtTime(1,start+.004)
    const source = run.source = context.createBufferSource()
    source.onended = () => {
      bus.disconnect()
      if (run.source!==source) return
      run.cursor = run.track.duration
      run.source = null
    }
    run.source.buffer = buffer
    run.source.connect(run.bus)
    run.source.start(Math.max(start,run.zero),Math.max(0,run.cursor))
    run.clicks = []
    const beat = run.track.beat
    for (let n=Math.min(8,Math.floor(-run.cursor/beat)); n>0; n--) {
      run.clicks.push(tone(run.bus,run.zero-n*beat,n===1?1500:1000,620,.094,.1))
    }
  }

  async function start(value,fromTime=0) {
    const track = trackFor(value)
    stop()
    const run = current = {track,cursor:Math.min(track.duration,Number(fromTime)||0)}
    const userGesture = unlock()
    run.ready = prepare(track)
    const [,buffer] = await Promise.all([userGesture,run.ready])
    schedule(run,buffer)
  }

  function pause() {
    if (!current || current.paused) return
    current.cursor = getTime()
    current.paused = true
    if (!current.source) return
    const t = context.currentTime
    const bus = current.bus
    bus.gain.cancelScheduledValues(t)
    bus.gain.setTargetAtTime(0,t,.002)
    current.source.stop(t+.011)
    for (const click of current.clicks) click.stop(t+.011)
    current.source = null
  }

  async function resume() {
    const run = current
    if (!run?.paused) return
    run.paused = false
    const [,buffer] = await Promise.all([unlock(),run.ready])
    schedule(run,buffer)
  }

  function stop() {
    pause()
    current = null
  }

  function seek(seconds) {
    if (!current) return
    const wasPaused = current.paused
    pause()
    current.cursor = Math.min(current.track.duration,Number(seconds)||0)
    if (!wasPaused) return resume()
  }

  function playHit(lane=0,grade='perfect') {
    if (!context || !fxGain || current?.paused) return
    const now = context.currentTime
    const freq = 1160+Math.max(0,Math.min(5,lane))*112
    const clean = String(grade).toLowerCase()==='perfect'
    tone(effects,now,freq*1.14,freq*.9,.061,.055,'triangle')
    if (clean) tone(effects,now+.004,freq*1.51,freq*1.5,.105,.032)
  }

  function playMiss() {
    if (!context || !fxGain) return
    tone(effects,context.currentTime,224,63,.18,.093,'triangle')
  }

  function playUI() {
    if (!context && fxGain && !disposed && globalThis.navigator?.userActivation?.isActive) {
      unlock().then(() => { if (context) playUI() }).catch(() => {})
      return
    }
    if (!context || !fxGain) return
    tone(effects,context.currentTime,704,680,.086,.055)
    tone(effects,context.currentTime+.022,1056,1040,.1,.036)
  }

  async function dispose() {
    if (disposed) return
    stop()
    disposed = true
    cached = null
    if (context) await context.close()
    context = null
  }

  return {unlock,prepare,start,pause,resume,seek,stop,getTime,getEnergy,
    setVolume,playHit,playMiss,playUI,dispose}
}
