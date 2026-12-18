// Small chamber ensemble. The score shares its pitch centre with the gate bell.
const hz = n => 440 * 2 ** ((n-69)/12)
const pick = arr => arr[Math.floor(Math.random()*arr.length)]
let ac, main, wet, noise, tickTimer
let zone='market', muted=false
let nextNote=0, step=0, nextField=0, nextBed=0, fieldBeat=0

function setup() {
  const Context=window.AudioContext||window.webkitAudioContext
  if (!Context) return
  ac=new Context()
  main=ac.createGain()
  main.gain.value=0
  main.connect(ac.destination)
  // Reflections fall away in a narrow stone court.
  const echo=ac.createConvolver()
  const decay=ac.createBuffer(2,Math.floor(ac.sampleRate*1.94),ac.sampleRate)
  for(let ch=0;ch<2;ch++) {
    const data=decay.getChannelData(ch)
    for(let i=0;i<data.length;i++) {
      data[i]=i<.016*ac.sampleRate?0:(Math.random()*2-1)*(1-i/data.length)**3
    }
  }
  echo.buffer=decay
  wet=ac.createGain()
  wet.gain.value=.39
  wet.connect(echo)
  echo.connect(main)
  noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
  document.addEventListener('visibilitychange',level)
}

function level() {
  if(!ac) return
  const on=!muted&&!document.hidden
  main.gain.setTargetAtTime(on?.76:0,ac.currentTime,.017)
  if(!on) {
    clearInterval(tickTimer)
    tickTimer=null
  } else if(!tickTimer) {
    nextNote=nextField=nextBed=ac.currentTime+.04
    play()
    tickTimer=setInterval(play,220)
  }
}

function envelope(source,at,len,volume,rise,pan=0) {
  const vol=ac.createGain(), side=ac.createStereoPanner()
  vol.gain.setValueAtTime(0,at)
  vol.gain.linearRampToValueAtTime(volume,at+rise)
  vol.gain.exponentialRampToValueAtTime(.00001,at+len)
  side.pan.value=pan
  source.connect(vol)
  vol.connect(side)
  side.connect(main)
  side.connect(wet)
}

function note(at,freq,len,volume,rise=.01,type='sine',pan=0,end=freq) {
  const src=ac.createOscillator()
  src.type=type
  src.frequency.setValueAtTime(freq,at)
  if(end!==freq) src.frequency.exponentialRampToValueAtTime(end,at+len*.85)
  envelope(src,at,len,volume,rise,pan)
  src.start(at)
  src.stop(at+len+.01)
}

function air(at,freq,len,volume,rise=.01,pan=0,end=freq,q=.8) {
  const src=ac.createBufferSource(), filter=ac.createBiquadFilter()
  src.buffer=noise
  src.loop=true
  filter.type='bandpass'
  filter.frequency.setValueAtTime(freq,at)
  filter.frequency.exponentialRampToValueAtTime(end,at+len)
  filter.Q.value=q
  src.connect(filter)
  envelope(filter,at,len,volume,rise,pan)
  src.start(at,Math.random()*2)
  src.stop(at+len+.01)
}

function pluck(at,key,loud=.04,pan=.24) {
  note(at,hz(key),2.6,loud,.018,'triangle',pan)
  note(at,hz(key)*2.007,.82,loud*.33,.017,'sine',pan)
  note(at,hz(key)*3.006,.41,loud*.14,.009,'sine',pan)
  air(at,2100,.08,loud*.22,.004,pan)
}

function bronze(at,freq,loud,pan=0) {
  for(let [multiple,length,amp] of [[.5,4.2,.46],[1,4.8,1],[1.005,4.3,.46],[1.47,2,.19],[2.015,2.4,.31],[2.73,1.3,.21],[4.12,.84,.13]]) {
    note(at,freq*multiple,length,loud*amp,.012,'sine',pan)
  }
  air(at,1020,.18,loud*.71,.003,pan)
}

// Each phrase has a six-beat harp figure, with plenty of space for street sounds.
const phrases=[
  [38,57,62,64,69,67,64], [34,53,60,62,65,64,60],
  [41,60,65,69,72,69,67], [36,55,60,64,67,64,62],
  [38,57,62,65,69,72,69], [43,58,62,65,67,69,65],
  [34,53,60,62,65,64,62], [33,52,57,62,64,60,57],
]
const figures=[
  [1,0,2,3,4,0,0,0,5,0,6,0], [1,0,0,2,0,3,5,4,0,0,0,0],
  [0,1,2,3,0,0,0,4,0,6,0,0], [0,0,0,1,0,0,3,0,0,0,0,0]
]
function melody(t,n) {
  const phrase=Math.floor(n/12)%8, i=n%12
  const notes=phrases[phrase], key=figures[Math.floor(n/96)%4][i]
  if(i===0) {
    note(t,hz(notes[0]),8,.046,.63,'triangle',-.11)
    note(t,hz(notes[0])*2.002,6.4,.022,1.05,'sine',.25)
    note(t,hz(notes[1]),6.7,.018,1.5,'sine',-.43)
  }
  if(key) pluck(t,notes[key],i===0?.033:.022+.008*Math.random(),.28-.06*key)
  if((phrase===1||phrase===5||phrase===7)&&i===6) {
    const f=hz(notes[4])+1
    note(t,f,4.2,.024,.52,'sine',-.38,f-2)
    note(t,f*2,3.8,.005,.35,'triangle',-.38)
    air(t,f*2.7,3.1,.008,.38,-.38)
  }
}

function tweets(t,p) {
  const f=pick([1520,1720,1950])
  note(t,f,.26,.013,.046,'sine',p,f*1.65)
  note(t+.14,f*1.45,.19,.011,.041,'sine',p,f*.9)
  note(t+.24,f*1.12,.32,.009,.057,'sine',p,f*1.64)
}

function field(t,beat) {
  const p=pick([.43,-.65,.6,-.38])
  switch(zone) {
    case 'market':
      if(beat%3===0) tweets(t,p)
      else for(let i=0;i<5;i++){
        note(t+.17*i,142, .14,.042,.006,'sine',p,64)
        air(t+.17*i,790,.19,.051,.003,p,320)
      }
      return 4+Math.random()*1.9
    case 'gate':
      if(beat%4===0) bronze(t,586,.019,p)
      for(let i=0;i<6;i++) note(t+i*.21,236+Math.random()*570,.14,.012,.02,'sine',p,1174)
      return 3.9
    case 'watch':
      for(let i=0;i<3;i++) {
        note(t+.39*i,880,.57,.019,.003,'triangle',p)
        note(t+.39*i,1312,.38,.012,.004,'sine',p)
        air(t+.39*i,2800,.21,.062,.007,p)
      }
      return 5.3
    case 'clinic':
      for(let i=0;i<2;i++) {
        const f=pick([1047,1319,1568])
        note(t+.23*i,f,.58,.023,.004,'sine',p,f-30)
        note(t+.23*i,f*2.55,.29,.008,.002,'sine',p)
      }
      return 3.7
    case 'mill':
      // Hand quern and repair mallet. The wheel itself is stopped.
      for(let i=0;i<3;i++) {
        note(t+i*.46,260,.27,.061,.009,'triangle',p,94)
        air(t+i*.46,1250,.19,.057,.006,p,565)
      }
      air(t+1.29,540,1.72,.34,.45,p,225,2)
      return 4.7
    case 'dye':
      for(let i=0;i<2;i++) {
        air(t+i*.81,813,.8,.123,.052,p,182)
        air(t+i*.81,2270,.49,.032,.076,p,716)
      }
      return 3.9
    case 'kilns':
      for(let i=0;i<11;i++) air(t+Math.random()*2,1450,Math.random()*.16+.043,.042,.003,p,294)
      if(beat%3===1) tweets(t,p)
      return 2.8
    case 'reed':
      air(t,410,1.13,.14,.24,p,1630)
      air(t+.85,1520,.93,.1,.082,p,241)
      if(beat%2===0) tweets(t+1.4,-p)
      return 4.2
    case 'bell':
      for(let i=0;i<3;i++) {
        const f=184+Math.random()*48
        note(t+i*.41,f,1.35,.014,.38,'triangle',p,f*1.22)
        note(t+i*.41,f*2.01,1.7,.007,.32,'triangle',p,f*2.45)
      }
      if(beat%2===1) tweets(t,-p)
      return 4.5
    default: return 5
  }
}

function play() {
  const now=ac.currentTime
  if(nextNote<now) nextNote=now
  while(nextNote<now+.48){
    melody(nextNote,step++)
    nextNote+=.376
  }
  if(nextField<now+.26) nextField=now+field(Math.max(now,nextField),fieldBeat++)
  if(nextBed<now+.25) {
    const watery=['gate','reed','dye'].includes(zone)
    air(now,watery?542:282,6,.059,1.64,.35,watery?893:481)
    air(now,watery?1575:736,5,.021,1.57,-.42,watery?784:293)
    nextBed=now+2.35
  }
}

let lastStep=-Infinity
export const audio={
  start(){
    if(!ac) {
      try {setup()} catch {return}
      level()
    }
    if(ac?.state==='suspended') ac.resume().catch(()=>{})
  },
  area(id) {
    if(zone===id) return
    zone=id
    fieldBeat=0
    nextField=nextBed=(ac?.currentTime||0)+.07
  },
  mute(value) {
    if(muted===value) return
    muted=!!value
    level()
  },
  cue(id) {
    if(!ac||muted||document.hidden) return
    const t=ac.currentTime
    switch(id) {
      case 'step':
        if(t-lastStep<.12) return
        lastStep=t
        note(t,120,.095,.025,.004,'sine',0,48)
        air(t,zone==='gate'?1150:690,.18,.043,.01,0,382)
        break
      case 'page':
        air(t,1050,.28,.082,.064,0,3570)
        air(t+.09,2330,.21,.042,.037,0,531)
        break
      case 'press':
        note(t,590,.092,.032,.005,'sine',0,321)
        air(t,1690,.057,.044,.003)
        break
      case 'evidence':
        pluck(t,69,.063)
        pluck(t+.106,76,.046)
        break
      case 'bell': bronze(t,293.66,.08,-.43); break
      case 'splash':
        air(t,253,2.6,.24,.28,-.43,920)
        air(t+.2,850,3.1,.126,.42,.29,280)
        air(t+.35,1516,2.7,.049,.52,.45,747)
        for(let i=0;i<17;i++) note(t+i*.074,133+Math.random()*320,.16,.017,.024,'sine',i*.047-.42,1021)
        break
      case 'magic':
        ;[62,69,74,76,81,86].forEach((n,i)=>{
          note(t+i*.097,hz(n),2.3,.047-i*.004,.067,'sine',Math.sin(i)*.45)
          note(t+i*.097,hz(n)*2.003,1.97,.016,.06,'sine',Math.cos(i)*.45)
        })
        air(t,1078,1.64,.056,.24,0,3560)
        break
      case 'crash':
        note(t,134,.94,.18,.009,'triangle',0,38)
        air(t,287,.89,.45,.006,0,72)
        air(t,1930,.43,.152,.003,.1,176)
        for(let i=0;i<6;i++) {
          const a=t+.12+i*.115
          note(a,320+i*51,.29,.046-i*.006,.006,'triangle',i*.098-.3,152)
          air(a,790,.21,.079,.004,-.2,470)
        }
        break
      case 'end':
        ;[50,57,62,65,69,76,74].forEach((n,i)=>pluck(t+i*.26,n,.069))
        bronze(t+1.56,587.33,.038,.16)
        break
    }
  }
}
