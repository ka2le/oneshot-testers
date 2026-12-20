// NEARLIGHT • original scores. Degrees count up the natural minor scale, with 0
// the tonic. Each line is a measure. Triples give sixteenth, degree and gate.
const scores = [
  {
    id:'orbital', title:'Orbital Dawn', bpm:106, tonic:33, lanes:4, difficulty:'Easy',
    chordChance:0.02, lengths:[4,8,4,4,4,8,4],
    verse:[0,-2,2,-1], chorus:[-2,-1,0,2], bridge:[3,0,-2,-1],
    a:[
      [0,11,5, 6,9,2, 8,7,5, 14,6,2],
      [0,7,4, 4,9,4, 8,5,7],
      [2,6,2, 4,7,2, 6,9,5, 12,11,3],
      [0,10,5, 6,8,4, 10,6,5]
    ],
    b:[
      [0,12,6, 6,11,2, 8,9,4, 12,7,3],
      [0,10,3, 4,11,2, 6,13,6, 12,11,4],
      [0,14,7, 8,11,2, 10,9,2, 12,11,4],
      [0,9,7, 8,6,4, 12,7,4]
    ],
    kick:[[0,4,8,12],[0,4,8,11,14]], snare:[4,12],
    bass:[0,2,4,6,8,10,12,14], walk:[0,7,0,4,0,7,0,4],
    arp:[0,2,3,1,2,1,3,2]
  },
  {
    id:'asteroid', title:'Rift Runner', bpm:124, tonic:30, lanes:4, difficulty:'Normal',
    chordChance:0.045, lengths:[4,8,8,4,4,8,4],
    verse:[0,0,-1,-2], chorus:[2,3,-2,-1], bridge:[-2,0,3,-1],
    a:[
      [0,7,2, 3,7,1, 6,11,2, 8,10,2, 12,9,2, 15,7,1],
      [2,7,2, 5,4,1, 6,7,4, 12,11,2],
      [0,10,3, 3,8,2, 6,10,2, 9,13,3, 14,10,1],
      [0,9,4, 6,7,2, 10,5,2, 12,4,3]
    ],
    b:[
      [0,11,3, 3,9,2, 6,13,4, 12,11,2],
      [0,10,2, 3,10,2, 6,14,4, 10,12,2, 14,10,2],
      [0,9,5, 6,7,1, 8,9,2, 11,12,3],
      [0,13,4, 4,10,2, 6,8,4, 12,6,2, 14,4,2]
    ],
    kick:[[0,3,6,8,14],[0,4,7,10,14]], snare:[4,12],
    bass:[0,3,6,7,10,12,14], walk:[0,0,7,0,4,0,7],
    arp:[0,1,2,0,3,2,1,3]
  },
  {
    id:'nebula', title:'Jade Current', bpm:140, tonic:35, lanes:4, difficulty:'Hard',
    chordChance:0.075, lengths:[4,8,8,8,4,12,4],
    verse:[-2,2,-1,0], chorus:[0,3,-2,-1], bridge:[2,-1,3,-2],
    a:[
      [0,9,6, 6,7,4, 10,9,2, 12,12,4],
      [0,11,5, 6,9,2, 8,6,6, 14,7,2],
      [0,8,4, 4,10,2, 6,13,6, 12,11,4],
      [0,11,10, 10,7,2, 12,4,4]
    ],
    b:[
      [0,14,6, 6,11,4, 10,9,2, 12,11,4],
      [0,12,4, 4,10,2, 6,7,4, 10,10,3, 14,12,2],
      [0,14,5, 6,12,2, 8,9,4, 12,7,4],
      [0,8,4, 4,10,2, 6,13,6, 12,10,3]
    ],
    kick:[[0,4,8,12],[0,4,8,12]], snare:[4,12],
    bass:[1,2,3,5,6,7,9,10,11,13,14,15], walk:[0,0,7,0,0,7,0,0,7,0,4,7],
    arp:[0,2,1,3,2,1,0,2,3,1,2,0,2,3,1,2]
  },
  {
    id:'supernova', title:'Afterburn', bpm:168, tonic:38, lanes:6, difficulty:'Expert',
    chordChance:0.10, lengths:[4,12,8,8,4,16,4],
    verse:[0,-3,-2,-1], chorus:[-2,0,2,-1], bridge:[-3,-2,0,-1],
    a:[
      [0,7,4, 6,9,2, 10,11,5],
      [0,10,2, 3,7,2, 6,5,3, 10,7,2, 12,10,3],
      [0,9,7, 8,7,3, 12,5,4],
      [2,6,2, 4,8,2, 6,10,5, 12,8,2, 14,6,2]
    ],
    b:[
      [0,12,3, 3,11,3, 6,9,4, 10,7,4],
      [0,7,2, 3,9,2, 6,11,6, 12,14,4],
      [0,13,6, 6,11,2, 8,9,3, 12,11,3],
      [0,10,3, 4,6,2, 6,8,4, 10,10,2, 12,13,3]
    ],
    kick:[[0,10],[0,7,10,14]], snare:[4,12],
    bass:[0,6,10,13], walk:[0,7,0,4],
    arp:[2,1,2,0,1,2,3,1]
  },
  {
    id:'singularity', title:'Event Horizon', bpm:152, tonic:29, lanes:6, difficulty:'Master',
    chordChance:0.13, lengths:[4,12,8,8,4,12,4],
    verse:[0,1,-2,0], chorus:[3,-2,0,-1], bridge:[1,3,0,-1],
    a:[
      [0,7,6, 6,8,4, 12,11,2, 14,9,2],
      [0,8,5, 6,10,2, 9,12,3, 12,10,4],
      [0,9,3, 3,7,3, 6,5,4, 12,7,3],
      [0,4,6, 6,7,3, 10,4,2, 12,2,4]
    ],
    b:[
      [0,10,4, 4,12,2, 6,14,6, 12,15,3],
      [0,14,3, 3,12,3, 6,9,4, 10,7,2, 12,9,4],
      [0,11,6, 6,14,4, 12,16,3],
      [0,15,3, 3,13,3, 6,10,6, 12,8,3]
    ],
    kick:[[0,3,6,11,14],[0,3,6,10,13]], snare:[8],
    bass:[0,3,6,9,11,14], walk:[0,7,0,4,0,7],
    arp:[0,1,3,2,1,0,2,1,2,3,0,1,3,2,1,3]
  }
]

const scale = [0,2,3,5,7,8,10]
function degree(root, d) {
  return root + 12 * Math.floor(d / 7) + scale[(d % 7 + 7) % 7]
}
const forms = ['intro','main','lift','break','build','finale','outro']
const energies = [.48,.77,.94,.39,.66,1,.65]

function arrange(score, theme) {
  const {id,title,bpm,lanes,difficulty,chordChance,tonic} = score
  const events = []
  const sections = []
  let bars = 0
  score.lengths.forEach((length, part) => {
    const name = forms[part]
    const intro = name === 'intro', calm = name === 'break', build = name === 'build'
    const peak = name === 'lift' || name === 'finale', end = name === 'outro'
    const changes = peak ? score.chorus : (calm || build) ? score.bridge : score.verse
    sections.push({name, startBar:bars, bars:length, energy:energies[part]})
    for (let i=0; i<length; i++,bars++) {
      const last = i === length-1, resolve = end && last
      const row = i%4, repeat = Math.floor(i/4)
      const root = resolve ? 0 : changes[row]
      const pitch = d => degree(tonic, d)
      let low = pitch(root)
      if (low < 28) low += 12
      if (low > 42) low -= 12
      const chord = [root, root+2, root+4, root+(resolve ? 8 : 6)].map(d => {
        let n = pitch(d)+12
        while (n < 48) n += 12
        while (n >= 67) n -= 12
        return n
      }).sort((a,b) => a-b)
      const add = (step,kind,note=null,gate=1,level=1,pan=0) => {
        events.push({beat:bars*4+step/4, kind, note, gate:gate/4, level, pan})
      }

      // Rest before the refrain. The last bar is a resolving downbeat and tail.
      if ((!i && !calm) || resolve) add(0,'crash',null,10,peak ? .95 : .6)
      if (last && !end) add(0,'swell',null,build ? 14 : 16,build ? 1 : .55)
      const kicks = resolve ? [0] : calm ? [0,8] :
        build ? [0,4,8,12] : score.kick[row===3 || (repeat%2 && row===1) ? 1 : 0]
      for (const step of kicks) {
        if (build && last && step>=12) continue
        add(step,'kick',null,2,(step%4 ? .8 : 1) * (calm ? .63 : 1))
      }
      if (!resolve) {
        const backbeat = theme===4 && peak && repeat%2 ? [4,12] : score.snare
        for (const step of backbeat) {
          if (build && last && step>=12) continue
          add(step,'snare',null,2,calm ? .33 : intro ? .7 : 1)
        }
        if (build) {
          for (let step=0; step<(last?14:16); step+=last?1:2)
            if (!backbeat.includes(step)) add(step,'roll',null,1,.18+i*.105+step*.013,.14)
        } else if (!intro && !calm) {
          if (theme===3) for (const step of [6,9,15]) add(step,'roll',null,1,.24,step===6?-.24:.24)
          if (row===3) for (const step of [11,14,15]) add(step,'roll',null,1,.43,-.2)
        }
        const dense = theme===3 || (peak && theme>0)
        for (let step=0; step<16; step+=dense ? 1 : 2) {
          if (calm && step%4!==2 || build && last && step>=14) continue
          const open = step%4===2 && !calm && (theme===2 || step===14 || peak && step===6)
          const accent = step%2 ? .28 : step%4 ? .88 : .51
          add(step,open?'open':'hat',null,1,accent*(calm ? .57 : 1),step%4===2 ? .32 : -.24)
        }
      }
      const sparse = (intro && i<2) || calm || resolve || build
      const bass = resolve ? [0] : sparse ? [0,8] : score.bass
      bass.forEach((step,j) => {
        const d = sparse ? 0 : score.walk[j]
        const delta = pitch(root+d)-pitch(root)
        const gate = resolve ? 10 : (bass[j+1]??16)-step
        add(step,'bass',low+delta,gate*(sparse ? .91 : .84),(d===7 ? .64 : 1)*(calm ? .6 : 1))
      })
      const stabs = theme===1 && !sparse
      chord.forEach((note,j) => {
        const pan = [-.52,.38,-.3,.57][j]
        if (stabs) {
          for (const step of [2,6,11]) add(step,'stab',note,2,.8,pan)
        } else {
          add(0,'pad',note,resolve ? 10 : 15.5, (calm || resolve ? 1.17 : .88),pan)
        }
      })
      if (resolve) {
        add(0,'lead',pitch(7)+24,8)
        add(4,'bell',pitch(11)+24,4,.72,.36)
        add(6,'bell',pitch(14)+24,4,.55,-.4)
        continue
      }
      const seq = score.arp
      for (let j=0; j<seq.length; j++) {
        const step = j*16/seq.length
        if (calm && step%4 || intro && i<2 && step%2 || build && last && step>=14) continue
        const n = chord[seq[(j+(repeat%2?2:0))%seq.length]]+12
        const accent = j%2 ? .64 : 1
        add(step,'pluck',n,1.3,accent*(peak ? .9 : 1),j%2 ? -.52 : .52)
      }
      // Motif fragments appear in the quieter sections as a call and response.
      if (calm || build || intro) {
        const phrase = build ? [2,4,6,7] : [4,2,0,6]
        const top = pitch(root+phrase[row])+24
        add(0,'bell',top,5,.9,-.15)
        add(6,'bell',pitch(root+4)+24,4,.72,.22)
        if (i%2 || !intro) add(10,'bell',pitch(root+7)+24,4,.63,-.31)
        continue
      }
      const line = (peak ? score.b : score.a)[row]
      for (let j=0; j<line.length; j+=3) {
        const step=line[j], d=line[j+1], gate=line[j+2]
        const answer = repeat%2 && j===line.length-3 && row%2
        const n = pitch(answer ? root+7 : d)+24
        add(step,'lead',n,gate*.9,gate>3 ? 1 : .87)
        if (peak && (repeat || name==='finale') && gate>=4)
          add(step,'bell',pitch(d-2)+24,gate*.9,.53,.27)
        if (repeat>1 && step%4===0) add(step,'bell',n+12,2,.41,-.25)
      }
    }
  })
  events.sort((a,b) => a.beat-b.beat)
  const accents = events.filter(e => ['kick','snare','bass','lead'].includes(e.kind))
    .map(({beat,kind,note}) => ({beat,kind,note}))
  const beat = 60/bpm
  return {events, track:{id,title,theme,bpm,beat,lanes,difficulty,chordChance,sections,bars,
    duration:bars*4*beat, accents}}
}

const arrangements = scores.map(arrange)
export const TRACKS = arrangements.map(a => a.track)

const rate = 32000
const TAU = Math.PI*2
const hz = note => 440 * 2**((note-69)/12)
const sine = Float32Array.from({length:16384},(_,i) => Math.sin(TAU*i/16384))
const sin = x => sine[(x*16384)&16383]
const waveform = amplitudes => Float32Array.from(sine,(_,i) =>
  amplitudes.reduce((total,amp,j)=>total + amp*sin((j+1)*i/16384),0))
const padWave = waveform([1,.39,.27,.15,.13,.09,.07,.05,.04,.03,.02,.01])
const soloWaves = [
  // Rounded brass, hollow pulse, bright stack, reedy saw and dark organ.
  waveform([1,.35,.23,.08,.08,.06,.03]),
  waveform([1,-.12,.42,-.19,.25,-.11,.075]),
  waveform([1,.55,.31,.23,.17,.13,.09,.08,.06,.05]),
  waveform([1,.43,.06,-.22,-.13,.09,.08,.065]),
  waveform([1,.055,.55,.16,.17,.035,.16,.07,.06])
]
const osc = (wave,p) => wave[(p*16384)&16383]

function drum(kind, gate, theme) {
  const length = {kick:.41, snare:.29, roll:.18, hat:.11, open:.38, crash:1.55, swell:gate}[kind]
  const sample = new Float32Array(Math.round(length*rate))
  let seed = 127+theme*123, old=0, phase=0, smoothed=0
  const fundamental = [49,54,51,58,47][theme]
  for (let i=0; i<sample.length; i++) {
    const t=i/rate
    seed = Math.imul(seed,1664525)+1013904223|0
    const white = seed/2147483648
    const bright = white-old
    old = white
    let x
    if (kind==='kick') {
      phase += (fundamental+139*Math.exp(-t*40)+380*Math.exp(-t*400))/rate
      x = .56*Math.tanh(1.7*sin(phase))*Math.exp(-t*(theme===3?15:11))+.1*bright*Math.exp(-t*340)
    } else if (kind==='snare' || kind==='roll') {
      phase += (171+theme*11+96*Math.exp(-t*70))/rate
      const snap = t<.009 || (t>.013 && t<.018) || (t>.022 && t<.032) ? 1 : .68
      x = .32*sin(phase)*Math.exp(-t*31)+.17*white*Math.exp(-t*14)+.13*bright*snap*Math.exp(-t*25)
    } else if (kind==='swell') {
      const s = t/gate
      smoothed += (.043+.48*s*s)*(white-smoothed)
      phase += (120+880*s*s)/rate
      x = (.15*smoothed+.044*bright+.019*sin(phase))*s*s
    } else {
      const clang = sin(5361*t)*sin(2794*t)+.47*sin(7284*t)*sin(3867*t)
      x = (bright+.31*clang)*(kind==='crash' ? .096 : .084)*Math.exp(-t*5/length)
    }
    sample[i] = x*Math.min(1,(sample.length-i)/240,i/9)
  }
  return sample
}

function voice(kind, note, gate, theme) {
  if (note===null) return drum(kind,gate,theme)
  const f = hz(note)
  const [attack,release,level] = {
    bass:[.004,.036,.226], lead:[.008,.125,.139], pad:[.11,.38,.05],
    stab:[.004,.09,.068], bell:[.006,.39,.138], pluck:[.003,.14,.09]
  }[kind]
  const sample = new Float32Array(Math.round(rate*(gate+release)))
  for (let i=0; i<sample.length; i++) {
    const t = i/rate
    const p = t*f
    const env = Math.min(1,t/attack)*Math.min(1,(sample.length-i)/(rate*release))**2
    let x
    if (kind==='bass') {
      const decay=Math.exp(-t*11)
      x=sin(p)+.27*sin(2*p)+.23*sin(3*p)*decay
      if (theme===1) x+=.49*sin(2*p+.28*decay*sin(3*p))
      if (theme===2) x+=.32*osc(padWave,p)*decay
      if (theme===3) x+=.32*(osc(padWave,2*p+.45*t)+osc(padWave,2*p-.48*t))
      if (theme===4) x+=.53*sin(3*p+(.22+.17*sin(2.5*t))*sin(2*p))
    } else if (kind==='lead') {
      const wave=soloWaves[theme]
      const q=p+.012*sin(t*5.2)*Math.min(1,5*t)-.086*Math.exp(-t*77)
      const spread=theme===2 ? .007 : .0037
      x = .81*osc(wave,q)+.26*osc(wave,q+p*spread)+.24*osc(wave,q-p*spread)
      if (theme===1) x+=.49*sin(2*q+.14*sin(2*p))*Math.exp(-t*11)
      if (theme===3) x+=.36*osc(wave,q*.5)
      if (theme===4) x+=.34*sin(q*2+.24*sin(p))*Math.exp(-t*5)
      x *= .84+.16*Math.exp(-t*4)
    } else if (kind==='pad') {
      x=.54*osc(padWave,p+.003*p)+.53*osc(padWave,p-.0034*p)+.3*sin(p)
    } else if (kind==='stab') {
      x=(osc(soloWaves[1],p)+.38*osc(padWave,p*1.008))*Math.exp(-t*7)
    } else if (kind==='bell') {
      x=(sin(p+.081*sin(1.997*p)*Math.exp(-t*11))+.28*sin(2.012*p)+.13*sin(3.43*p))*Math.exp(-t*3)
    } else {
      x=(sin(p+.12*sin(2*p)*Math.exp(-t*16))+.23*osc(soloWaves[theme],p))*Math.exp(-t*10)
    }
    sample[i] = level*x*env
  }
  return sample
}

// Synthesis only runs at song selection. Yield between slices for input and
// drawing, then hand the complete stereo buffer to the hardware audio clock.
const yieldFrame = () => globalThis.scheduler?.yield?.() ?? new Promise(r=>setTimeout(r,0))

// Dotted-eighth echoes crossing the stereo field and a short, diffuse room.
// The bass stays dry. Small delay buffers hold just the relevant history.
function sendEffects(left,right,beat) {
  const echoL = new Float32Array(Math.round(rate*.75*beat))
  const echoR = new Float32Array(Math.round(rate*beat))
  const hallL = new Float32Array(1811), hallR = new Float32Array(2237)
  let l=0,r=0,a=0,b=0
  let wetL=0,wetR=0
  return (start,n) => {
    for (let i=start;i<n;i++) {
      const x=left[i],y=right[i]
      wetL += .36*(echoL[l]-wetL)
      wetR += .36*(echoR[r]-wetR)
      echoL[l]=x+.38*wetR
      echoR[r]=y+.38*wetL
      const h=hallL[a],k=hallR[b]
      hallL[a]=.12*x+.053*wetL+.52*(h+k)
      hallR[b]=.12*y+.053*wetR+.52*(h-k)
      left[i]=x+.23*wetR+h
      right[i]=y+.23*wetL+k
      if (++l===echoL.length) l=0
      if (++r===echoR.length) r=0
      if (++a===hallL.length) a=0
      if (++b===hallR.length) b=0
    }
  }
}

export async function renderTrack(track,active=()=>true) {
  const {events} = arrangements[track.theme]
  const length = Math.round(track.duration*rate)
  const left = new Float32Array(length), right = new Float32Array(length)
  const cache = new Map()
  let then = performance.now()
  const due = () => performance.now()-then > 12
  const pause = async () => {
    await yieldFrame()
    then = performance.now()
    return active()
  }
  function mix({beat,kind,note,gate,level,pan}) {
    const key = [kind,note,gate].join('/')
    if (!cache.has(key)) cache.set(key,voice(kind,note,gate*track.beat,track.theme))
    const sample = cache.get(key)
    const start = Math.round(beat*track.beat*rate)
    const n = Math.min(length-start,sample.length)
    const l = level*Math.sqrt(1-pan), r = level*Math.sqrt(1+pan)
    for (let i=0;i<n;i++) {
      left[start+i] += sample[i]*l
      right[start+i] += sample[i]*r
    }
  }
  for (const event of events) {
    if (event.note!==null && event.kind!=='bass') mix(event)
    if (due() && !await pause()) return null
  }
  const fx = sendEffects(left,right,track.beat)
  for (let i=0;i<length;i+=65536) {
    fx(i,Math.min(length,i+65536))
    if (due() && !await pause()) return null
  }
  for (const event of events) {
    if (event.kind==='bass') mix(event)
    if (due() && !await pause()) return null
  }
  // Ease the tonal bus down around each drum transient, with a deeper
  // release for Jade Current's four-on-the-floor bass pump.
  const depth = [.44,.38,.68,.49,.5][track.theme]
  for (const event of events) {
    if (event.kind!=='kick') continue
    const start = Math.round(event.beat*track.beat*rate)
    for (let i=Math.max(0,start-144);i<Math.min(length,start+rate*.14);i++) {
      const curve = i<start ? 1+(i-start)/144 : (1-(i-start)/(rate*.14))**2
      const duck = 1-depth*curve
      left[i]*=duck
      right[i]*=duck
    }
  }
  for (const event of events) {
    if (event.note===null) mix(event)
    if (due() && !await pause()) return null
  }
  // Give each entrance room to lift. Let the kick and riser pull back
  // together just before the drop, with a quick swell into its first beat.
  const bar=4*track.beat*rate
  const drop=track.sections.find(s=>s.name==='finale').startBar*bar
  const trim=[1,.91,.94,.96,1][track.theme]
  for (let start=0;start<length;start+=65536) {
    const end=Math.min(length,start+65536)
    for (let i=start;i<end;i++) {
      const entrance=.83+.17*Math.min(1,i/(bar*4))
      const lift=.22*Math.min(1,Math.max(0,1-(drop-i)/(bar*2)),Math.max(0,(drop-i)/(bar*.07)))
      const gain=Math.min(1,(length-i-1)/(rate*.46))*.82*trim*entrance*(1-lift)
      left[i]=Math.tanh(left[i]*1.38)*gain
      right[i]=Math.tanh(right[i]*1.38)*gain
    }
    if (due() && !await pause()) return null
  }
  return {left,right,rate}
}
