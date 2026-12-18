// A little band made of bottles, rubber mallets and shell rattles.
let ctx,bus,noise,live=false,count=0
export function listen(on){
  live=on
  try{
    if(!ctx && on){
      ctx=new AudioContext()
      bus=ctx.createGain(); bus.gain.value=.36;bus.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate)
      const data=noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    if(!ctx)return
    bus.gain.setTargetAtTime(on?.36:0,ctx.currentTime,.01)
    if(on&&ctx.state==='suspended')ctx.resume().catch(()=>{})
  }catch{live=false}
}
function tone(hz,end,len,vol,delay=0,kind='sine'){
  const t=ctx.currentTime+delay
  const g=ctx.createGain()
  const src=kind==='noise'?ctx.createBufferSource():ctx.createOscillator()
  let at
  if(kind==='noise'){
    src.buffer=noise
    const f=ctx.createBiquadFilter(); f.type='bandpass'
    f.Q.value=1.6;src.connect(f);f.connect(g);at=f.frequency
  }else{
    src.type=kind; src.connect(g);at=src.frequency
  }
  g.connect(bus);g.gain.setValueAtTime(.0001,t)
  g.gain.linearRampToValueAtTime(vol,t+.006)
  g.gain.exponentialRampToValueAtTime(.0001,t+len)
  at.setValueAtTime(hz,t);at.exponentialRampToValueAtTime(end,t+len*.7)
  src.start(t);src.stop(t+len+.01)
}
function note(hz,t,v=.3){
  tone(hz,hz*.995,.39,v,t,'triangle')
  tone(hz*2.02,hz*2,.15,v*.43,t)
}
export function play(key){
  if(!live||!ctx)return
  const v=.9+.18*Math.random()
  switch(key){
    case 'step':tone(140*v,61,.132,.24);tone(310,533*v,.08,.11,.015);break
    case 'ow':case 'hit':{
      const k=key==='ow'?83:106
      tone(252*v,k,.179,.8)
      tone(440*v,124,.12,.19,.015,'triangle')
      tone(3100*v,425,.109,.42,0,'noise');break
    }
    case 'thorns':tone(1360,210,.16,.12,0,'sawtooth');break
    case 'crit':case 'break':
      for(let i=0;i<5;i++)tone(2300+780*Math.random(),660,.1,.48,i*.024,'noise')
      tone(148,39,.32,.82);note(892,.035);break
    case 'bell':for(let i=0;i<2;i++){note(910,i*.135,.28);tone(2130,2120,.31,.16,i*.135)}break
    case 'heal':note(659,0,.2);note(988,.067,.2);break
    case 'charge':note([330,392,494][count++%3],0,.095);break
    case 'offers':case 'win':case 'buy':case 'title':{
      const song=key==='win'?[392,523]:key==='title'?[392,523,659,784,1046,988,784,1046,1318,1568]:key==='buy'?[523,784,1046]:[659,784,988,1175]
      song.forEach((hz,i)=>note(hz,i*(key==='title'?.155:.086)))
      break
    }
    case 'loss':case 'phase':[349,311,262,196].forEach((hz,i)=>tone(hz,hz*.91,.42,.42,i*.125,'triangle'));break
    case 'wave':tone(450,1850,.39,.45,0,'noise');tone(192,576,.29,.45);break
    case 'dart':tone(1450,658,.145,.27);break
    case 'pearl':note(698,0);note(1396,.048);break
    case 'fifth':case 'upper':tone(124,752,.22,.38,0,'triangle');tone(128,39,.41,.69,.085);break
    case 'bounce':case 'echo':[440,659,880].forEach((hz,i)=>note(hz,i*.108,.27));break
    default:tone(542,933,.128,.26)
  }
}
