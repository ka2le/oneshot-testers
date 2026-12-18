import {clamp} from './track.js'

export function score(){
  let ac,mix,noise,surf,shore,wind,beat=0,next=0,enabled=false,paused=false,notes=0
  function channel(time,level,duration,rise=.006){
    const g=ac.createGain()
    g.gain.setValueAtTime(.00001,time)
    g.gain.exponentialRampToValueAtTime(level,time+rise)
    g.gain.exponentialRampToValueAtTime(.00001,time+duration)
    g.connect(mix)
    return g
  }
  function tone(f,l,d,delay=0,target=f,type='sine'){
    const o=ac.createOscillator(),t=ac.currentTime+delay
    o.type=type;o.frequency.setValueAtTime(f,t)
    o.frequency.exponentialRampToValueAtTime(target,t+d)
    o.connect(channel(t,l,d));o.start(t);o.stop(t+d)
  }
  function rush(f,l,d,delay=0,low=false){
    const n=ac.createBufferSource(),filter=ac.createBiquadFilter(),t=ac.currentTime+delay
    n.buffer=noise;filter.type=low?'lowpass':'bandpass'
    filter.frequency.setValueAtTime(f,t);filter.frequency.exponentialRampToValueAtTime(f*.43,t+d)
    n.connect(filter).connect(channel(t,l,d,Math.min(.045,d*.1)))
    n.start(t,Math.random()*1.7);n.stop(t+d)
  }
  function strike(f,l,d=.44,delay=0){
    tone(f,l,d,delay)
    tone(f*2.016,l*.32,d*.56,delay)
    tone(f*3.018,l*.13,d*.28,delay)
  }
  function init(){
    ac=new AudioContext()
    mix=ac.createGain();mix.gain.value=0;mix.connect(ac.destination)
    noise=ac.createBuffer(1,ac.sampleRate*4,ac.sampleRate)
    let w=noise.getChannelData(0)
    for(let i=0;i<w.length;i++)w[i]=Math.random()*2-1
    surf=ac.createBufferSource();surf.buffer=noise;surf.loop=true
    shore=ac.createStereoPanner()
    wind=ac.createBiquadFilter()
    wind.type='lowpass';wind.frequency.value=540
    const l=ac.createGain();l.gain.value=.18
    surf.connect(wind).connect(shore).connect(l).connect(mix)
    surf.start()
  }
  function set(on,rest=false){
    enabled=on;paused=rest
    if(on&&!ac&&window.AudioContext)init()
    if(!ac)return
    if(on&&!rest)ac.resume().catch(()=>{})
    mix.gain.setTargetAtTime(on&&!rest?.88:0,ac.currentTime,.028)
  }
  function update(p,t,a){
    if(!enabled||paused||!ac)return
    const now=ac.currentTime
    shore.pan.setTargetAtTime(clamp(.46-Math.sin(a),-.8,.84),now,.2)
    wind.frequency.setTargetAtTime(660+350*Math.sin(t*1.43)+180*Math.cos(t*2.87),now,.29)
    if(p.state!=='running'||now<next)return
    // A soft 6/8 plucked part, hand drum and an occasional second voice.
    const u=beat%12,i=Math.floor(beat/12)%4,root=[146.83,110,130.81,98][i]
    if(u===0||u===6){tone(109,.066,.32,0,45);strike(root,.052,1.48)}
    if(u%3===2)rush(6200,.019,.1)
    const n=[0,7,12,15,14,12,7,5,3,7,10,7][u]
    if([0,2,4,6,9,10].includes(u))strike(root*Math.pow(2,n/12),.042,.7)
    if(beat%24===15)tone(root*3,.018,.96,0,root*3.01,'triangle')
    next=now+.215-p.route.index*.009;beat++
  }
  function play(type,e,ground='wet'){
    if(!enabled||paused||!ac)return
    const wood=ground==='wood',dry=ground==='sand'
    if(type==='step'||type==='land'||type==='jump'){
      const l=type==='step'?1:1.55
      tone(wood?153:98,.07*l,.114,0,51)
      if(wood){strike(240+Math.random()*23,.032*l,.13);rush(847,.11,.08)}
      else {rush(dry?840:1998,(dry?.092:.15)*l,.183)
        if(!dry)rush(4680,.047*l,.15,.043)}
    }else if(type==='slide'){rush(wood?550:2820,.196,.86);rush(511,.17,.69)}
    else if(type==='move')rush(990,.057,.12)
    else if(type==='take'){
      const f=[587.33,733.42,880,1174.66,880,733.42][notes++%6]
      strike(f*(e.kind==='gem'?1.5:1),.072,.36)
      if(e.kind==='relic')[587,740,880,1175].forEach((a,i)=>strike(a,.103,1.24,i*.09))
    }else if(type==='cue'){
      if(e.kind==='turn'){
        const f=e.lane>0?440:660
        tone(f,.1,.32,0,f*1.04,'triangle')
        tone(e.lane>0?660:440,.1,.32,.14,550,'triangle')
      }
      if(e.kind==='boom'){
        tone(264,.07,.45,0,134,'triangle')
        rush(923,.09,.63)
        tone(952,.046,.34,0,1723);tone(1321,.038,.39,.2,782)
      }
      if(['plant','shift','claw'].includes(e.kind)){
        const d=e.kind==='shift'?.97:0
        rush(784,.24,.63,d)
        for(let i=0;i<2;i++){
          tone(250,.19,.28,d+i*.12,72,'triangle')
          tone(96,.18,.27,d+i*.12,38)
        }
      }
    }else if(type==='commit')strike(932,.12,.43)
    else if(type==='fail'){rush(650,.48,.56);tone(177,.24,.65,0,41,'triangle');tone(78,.17,1.1,.07,54)}
    else if(type==='won'){
      rush(3560,.15,.3)
      ;[294,440,587,740,880,1174].forEach((f,i)=>strike(f,.119,1.26,i*.113))
      if(e===3)for(let i=0;i<15;i++){
        tone(94,.15,.23,i*.145,54)
        rush(790,.166,.35,i*.145)
      }
    }
  }
  return {set,play,update}
}
