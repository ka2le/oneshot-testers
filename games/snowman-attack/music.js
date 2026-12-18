// “The last handful” — a little 6/8 carol. The six spaces in a bar are
// eighth notes, with rests between the bells for the throws to land in.
// Letters are scale degrees in D. The conductor lifts the key in the square.
const degrees='1234567abcdefg'
const major=[0,2,4,5,7,9,11]
function note(letter){
  const n=degrees.indexOf(letter)
  return 62+major[n%7]+12*Math.floor(n/7)
}
const outputLevel=1.65
const hz=midi=>440*2**((midi-69)/12)
const chords={
  D:[50,57,62,66,69],G:[43,55,59,62,67],A:[45,52,57,61,64],
  b:[47,54,59,62,66],e:[40,52,55,59,64],f:[42,54,57,61,66]
}
const verse=[
  ['D','5..3.2'],['G','4.6a..'],['b','6..5.3'],['A','2...12'],
  ['D','5..3.2'],['e','4.6b.a'],['A','7.56.7'],['D','a....b']
]
const answer=[
  ['b','c..a.6'],['f','5.37..'],['G','6..a.b'],['D','c...ba'],
  ['e','b..6.4'],['b','3.56..'],['G','4.63.1'],['A','2....3']
]
const bridge=[
  ['G','a..6.4'],['D','3...23'],['e','4.62..'],['A','7....5'],
  ['b','6..3.2'],['G','1.46.a'],['e','b.6a..'],['A','7..5.2']
]
const reprise=[
  ...verse.slice(0,4),
  ['G','6.4a.b'],['D','c..5.3'],['A','2.57.b'],['D','a.....']
]
const bars=[...verse,...answer,...bridge,...reprise]
const cooldown={shot:.126,hit:.093,throw:.14,wind:.18,poof:.14,graze:.24,crush:.085,shake:.18}
export class Music{
  constructor(){
    this.scene=-1
    this.muted=false
    this.paused=false
    this.last={}
    this.serial=0
  }
  unlock(){
    const Audio=window.AudioContext||window.webkitAudioContext
    if(!Audio)return
    if(!this.ctx){
      try{this.init(new Audio())}catch{return}
    }
    if(this.ctx.state!=='running')this.ctx.resume().catch(()=>{})
  }
  init(ctx){
    this.ctx=ctx
    this.master=ctx.createGain()
    this.master.gain.value=(this.muted||this.paused)?0:outputLevel
    this.master.connect(ctx.destination)
    // Keep the carol and the busy snow effects on separate buses.
    this.score=ctx.createGain()
    this.score.gain.value=.82
    this.score.connect(this.master)
    this.soft=ctx.createGain()
    this.soft.connect(this.master)
    const echo=ctx.createDelay(),returnGain=ctx.createGain()
    echo.delayTime.value=.274
    returnGain.gain.value=.12
    this.score.connect(echo).connect(returnGain).connect(this.master)
    this.noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    let seed=61231
    const a=this.noise.getChannelData(0)
    for(let i=0;i<a.length;i++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      a[i]=seed/2147483648-1
    }
  }
  setMuted(value){this.muted=value;this.mix()}
  pause(value){this.paused=value;this.mix()}
  mix(){
    if(!this.ctx)return
    const gain=this.master.gain,t=this.ctx.currentTime
    gain.cancelScheduledValues(t)
    gain.setTargetAtTime(this.muted||this.paused?0:outputLevel,t,.006)
  }
  envelope(t,len,volume,attack,bus){
    const env=this.ctx.createGain()
    env.gain.setValueAtTime(0,t)
    env.gain.linearRampToValueAtTime(volume,t+attack)
    env.gain.exponentialRampToValueAtTime(.00005,t+len)
    env.connect(bus)
    return env
  }
  tone(t,h,len,v,type='sine',end=h,attack=.006,bus=this.master){
    const osc=this.ctx.createOscillator()
    osc.type=type
    osc.frequency.setValueAtTime(h,t)
    if(end!==h)osc.frequency.exponentialRampToValueAtTime(end,t+len*.85)
    osc.connect(this.envelope(t,len,v,attack,bus))
    osc.start(t);osc.stop(t+len+.01)
  }
  rustle(t,h,len,v,width=1,bus=this.master){
    const src=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter()
    src.buffer=this.noise
    filter.type='bandpass'
    filter.frequency.value=h
    filter.Q.value=width
    src.connect(filter).connect(this.envelope(t,len,v,.009,bus))
    src.start(t,.26*(this.serial%3))
    src.stop(t+len+.01)
  }
  chime(t,key,v,len=1,bus=this.score){
    const h=hz(key)
    this.tone(t,h,len,v,'sine',h,.005,bus)
    this.tone(t,h*2.013,len*.56,v*.29,'sine',h*2.008,.004,bus)
    this.tone(t,h*3.97,len*.24,v*.093,'sine',h*3.97,.003,bus)
  }
  jingle(t,v){
    for(let k=0;k<2;k++){
      const time=t+k*.047
      this.rustle(time,6000,.17,v*.88,5,this.score)
      for(const h of [3124,4551,5643])this.tone(time,h+k*28,.17,v*.16,'sine',h,.003,this.score)
    }
  }
  playStep(t,index,scene){
    const bar=Math.floor(index/6)%32,slot=index%6
    const cycle=Math.floor(index/(32*6))
    const [chord,line]=bars[bar],step=line[slot]
    const tones=chords[chord],lift=scene===3?2:0
    const target=f=>hz(f+lift)
    const quiet=(bar>=16&&bar<24)||(cycle%2===1&&bar>=8&&bar<16)
    const bell=scene===2?.042:.05
    if(step!=='.'){
      const key=note(step)+lift
      // An octave answer lets the lower phrase breathe on the second turn.
      this.chime(t,key,quiet?bell*.63:bell,.96)
      if(!quiet&&slot===0&&bar%2===0)this.chime(t+.013,key+12,.013,.78)
      if(scene>=2){
        const h=hz(key-12)
        this.tone(t,h,.9,.026,'triangle',h*1.003,.094,this.score)
        this.tone(t,h*1.004,1.08,.015,'sine',h,.16,this.score)
      }
    }
    if(!slot||slot===3){
      const h=target(tones[slot===3?1:0])
      this.tone(t,h,.73,slot?.039:.067,'triangle',h,.019,this.score)
      if(!quiet||!slot)this.jingle(t,slot?.007:.014)
    }
    if(slot===2||slot===5||(!slot&&scene>=1)){
      const k=tones[slot===2?2:slot===5?3:1]
      const h=target(k)
      this.tone(t+.012,h,.52,.025,'sine',h,.021,this.score)
    }
    // A pizzicato answer among the pears, glassy strings on the ice,
    // a low festival drum and the town choir in the square.
    if(scene>=1&&[1,3,5].includes(slot)&&!(quiet&&bar%2)){
      const n=(cycle+bar)%3
      const h=target(tones[1+(n+slot)%4])
      this.tone(t,h,.28,slot===3?.029:.022,'triangle',h*.997,.007,this.score)
      this.tone(t,h*2,.14,.006,'sine',h*2,.006,this.score)
    }
    if(scene>=2&&slot===0){
      for(const n of tones.slice(1,4)){
        const h=target(n)
        this.tone(t,h,1.91,.013,'triangle',h*1.002,.38,this.score)
        this.tone(t,h*1.005,1.87,.009,'sine',h*.995,.39,this.score)
      }
    }
    if(scene===3&&slot%3===0){
      if(!quiet)this.tone(t,117,.34,.06,'sine',48,.004,this.score)
      const h=target(tones[slot===0?3:2])
      this.tone(t,h,.84,.019,'triangle',h*1.003,.12,this.score)
      this.tone(t,h*2.007,.72,.01,'sine',h*2,.14,this.score)
    }
  }
  update(scene,time,ending=-1){
    if(!this.ctx||this.paused||this.ctx.state!=='running')return
    const now=this.ctx.currentTime
    if(this.scene!==scene||this.gameTime>time+.25){
      this.scene=scene
      this.index=0
      this.next=now+.06
    }
    this.gameTime=time
    if(ending>=0)return
    if(this.next<now-.06)this.next=now+.015
    if(this.muted)return
    // A short audio-clock lookahead preserves the lilt through uneven frames.
    const spacing=[.226,.218,.233,.202][scene]
    while(this.next<now+.125){
      this.playStep(Math.max(this.next,now),this.index,scene)
      this.index++
      this.next+=spacing
    }
  }
  fx(name,n=0){
    if(!this.ctx||this.muted||this.paused)return
    const t=this.ctx.currentTime
    if(this.last[name]!=null&&t-this.last[name]<(cooldown[name]||.03))return
    this.last[name]=t
    const v=(this.serial++%5)*.021+.97,soft=this.soft
    const pop=(h,len,a,end)=>this.tone(t,h*v,len,a,'sine',end*v,.004,soft)
    const arpeggio=(keys,step=.074,v=.067)=>keys.forEach((key,i)=>this.chime(t+step*i,key,v,.81,this.master))
    if(name==='wind'||name==='hurt'||name==='midnight'){
      const f=soft.gain
      f.cancelScheduledValues(t)
      f.setTargetAtTime(.35,t,.012)
      f.setTargetAtTime(1,t+.23,.11)
    }
    switch(name){
      case 'shot':
        this.rustle(t,1500*v,.081,.013,1.8,soft);pop(268,.073,.009,383);break
      case 'throw':
        this.rustle(t,780*v,.132,.032,.8,soft);pop(347,.124,.022,195);break
      case 'wind':
        this.tone(t,532,.16,.054,'sine',690)
        this.tone(t+.088,689,.23,.047,'sine',865)
        this.rustle(t,2265,.2,.05,1.8);break
      case 'hit':
        pop(185,.122,.043,88);this.rustle(t,925,.16,.06,.65,soft);break
      case 'poof':
        this.rustle(t,503,.26,.091,.54)
        this.tone(t,480*v,.145,.05,'sine',705*v,.031,soft)
        this.tone(t+.066,690*v,.27,.059,'sine',229*v,.044,soft);break
      case 'graze':
        this.rustle(t,2560,.18,.033)
        this.tone(t,838,.151,.025,'sine',1091);break
      case 'hurt':
        this.rustle(t,600,.42,.19,.56)
        this.tone(t,296,.34,.144,'sine',77)
        this.tone(t+.08,412,.24,.065,'sine',230);break
      case 'crush':case 'shake':
        this.rustle(t,1050,.28,.085,.58,soft);pop(166,.115,.056,75);break
      case 'roll':
        this.chime(t,65,.054,.78,soft);pop(98,.45,.089,72)
        this.rustle(t,276,.43,.102,.8,soft);break
      case 'layer':
        arpeggio([62,66,69,74,78].slice(0,1+Math.min(4,n)))
        this.rustle(t,1072,.38,.07,.63);break
      case 'catch':arpeggio([74,81,86],.064,.061);break
      case 'tumble':
        [61,57,54].forEach((k,i)=>this.tone(t+.18*i,hz(k),.36,.1,'triangle',hz(k-7)))
        break
      case 'rebuild':arpeggio([62,66,69,74,81],.127);break
      case 'scene':arpeggio([69,74,78,81],.14,.051);break
      case 'midnight':
        for(let i=0;i<6;i++){
          const base=hz([52,59,56,52,59,64][i]),at=t+i*.796
          for(const [ratio,amp,len] of [[.5,.075,2.52],[1,.081,2.74],[1.206,.026,.81],[1.501,.048,1.85],[2.013,.028,1.62],[2.668,.017,.89]]){
            this.tone(at,base*ratio,len,amp,'sine',base*ratio*.997,.009)
          }
        }
        ;[71,68,66,69,73,76,80,83,88].forEach((k,i)=>this.chime(t+2.56+i*.257,k,.054,1.86,this.master))
        break
    }
  }
}
