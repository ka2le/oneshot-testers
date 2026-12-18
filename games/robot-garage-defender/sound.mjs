// A shared noise buffer gives the belt, solenoids and relays a common timbre.
let ctx,bus,noise,muted=false,beat=0,next=0,last={},phase='plan'
const chords=[
 [55,73.42,49,65.41],
 [55,43.65,65.41,49],
 [73.42,65.41,55,49],
 [55,55,58.27,41.20]
]
export function audio(on){
 muted=!on
 if(!ctx&&on&&window.AudioContext){
  ctx=new AudioContext()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-14;limiter.ratio.value=5
  bus=ctx.createGain();bus.connect(limiter);limiter.connect(ctx.destination)
  noise=ctx.createBuffer(1,ctx.sampleRate*.36,ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 if(!ctx)return
 if(on&&ctx.state==='suspended')ctx.resume().catch(()=>{})
 const t=ctx.currentTime
 bus.gain.cancelScheduledValues(t)
 bus.gain.setTargetAtTime(on?.43:0,t,.006)
}
function note(freq,end,duration,vol,type='sine',delay=0){
 const t=ctx.currentTime+delay,amp=ctx.createGain()
 let v
 if(type==='noise'){
  v=ctx.createBufferSource();v.buffer=noise
  const filter=ctx.createBiquadFilter();filter.type='bandpass'
  filter.frequency.setValueAtTime(freq,t);filter.frequency.exponentialRampToValueAtTime(end,t+duration)
  v.connect(filter);filter.connect(amp)
 }else{
  v=ctx.createOscillator();v.type=type
  v.frequency.setValueAtTime(freq,t);v.frequency.exponentialRampToValueAtTime(end,t+duration);v.connect(amp)
 }
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(vol,t+.006)
 amp.gain.exponentialRampToValueAtTime(.0001,t+duration);amp.connect(bus)
 v.start(t);v.stop(t+duration+.01)
}
export function sound(s,paused){
 if(!ctx||muted)return
 const now=ctx.currentTime
 if(phase!==s.phase){
  phase=s.phase
  if(phase==='live'){
   beat=0;next=now+.25
   note(1550,630,.22,.48,'noise');note(51,110,.78,.26,'triangle')
  }
  if(phase==='lost')for(const [i,n] of [392,311,294,220,110].entries())note(n,n*.9,1.35,.24,'triangle',i*.19)
  if(phase==='plan'&&s.wave>1)for(const [i,n] of (s.report?.leaks?[440,330]:[440,550,660]).entries())note(n,n*1.01,.4,.19,'sine',i*.10)
 }
 for(const e of s.events){
  const k=e.type==='fire'?e.kind:e.type
  if(now-last[k]<(k==='dry'?1.5:k==='kill'?.18:.09))continue
  last[k]=now
  switch(k){
   case 'fit':note(570,920,.12,.19,'triangle');note(2150,1020,.08,.28,'noise',.07);break
   case 'spawn':note(2800,660,.06,.23,'noise');note(1470,1070,.05,.11,'sine',.045);break
   case 'nail':note(170,550,.14,.12,'sawtooth');note(1050,100,.12,.67,'noise',.035);note(302,61,.19,.3,'triangle');break
   case 'rotor':note(138,48,.26,.18,'triangle');note(410,1800,.28,.4,'noise');break
   case 'jammer':note(490,240,.3,.11,'triangle');note(346,420,.17,.13,'sine',.08);break
   case 'trip':
    if(e.kind==='glue')for(let j=0;j<4;j++)note(225+j*60,64,.18,.21,'sine',j*.045)
    if(e.kind==='tape'){note(1510,600,.08,.28,'noise');note(703,920,.22,.17,'triangle',.06)}
    if(e.kind==='seal'){note(954,1040,.1,.15);note(1050,954,.12,.19,'triangle',.12)}
    break
   case 'audit':case 'barcode':note(1204,1150,.15,.13);note(782,753,.23,.13,'square',.12);break
   case 'repair':note(740,990,.29,.12,'sine');note(990,1480,.21,.08,'sine',.13);break
   case 'kill':note(2440,1780,.13,.43,'noise');note(1190,1270,.1,.09,'triangle',.05);break
   case 'full':case 'surge':note(445,890,.18,.1);note(890,1280,.15,.1,'triangle',.15);break
   case 'laser':note(1860,65,.56,.27,'sawtooth');note(4460,100,.34,.6,'noise');break
   case 'mine':case 'bomb':case 'break':note(163,31,.46,.6);note(1500,105,.34,.8,'noise');break
   case 'dry':note(247,153,.2,.17,'triangle');note(198,107,.2,.2,'triangle',.18);break
   case 'warning':case 'leak':for(let i=0;i<3;i++)note(540-i*92,429-i*92,.32,.2,'square',i*.16);break
   case 'won':for(const [i,n] of [392,494,587,784,988,1174].entries())note(n,n,1.1,.27,'triangle',i*.14)
  }
 }
 if(s.phase!=='live'||paused||now<next)return
 const section=s.wave===18?3:s.wave>=13?2:s.wave>=7?1:0
 const interval=[.172,.163,.155,.14][section]
 next=Math.max(next+interval,now+interval*.6)
 const i=beat++%64,root=chords[section][i>>4]
 if(i%8===0){
  const load=s.towers.reduce((n,t)=>n+t.flow,0)/26
  note(root*2,root*(2.03+load*.1),interval*9,.045+.055*load,'triangle')
  note(294,840,.26,.085,'noise',.024)
 }
 if(section>=1&&i%8===7)note(800,510,.2,.13,'noise')
 if(section>=2&&[3,7,10,14].includes(i%16))note(root*3,root*2.99,.25,.13,'triangle')
 if(section===3&&i%16===0)note(49,31,1.45,.24,'sine')
 if(i%4===0||i%16===11)note(131,39,.33,.32)
 if(i%8===4)note(1600,330,.18,.19,'noise')
 if(i%2===0)note(5300,3800,.07,.12,'noise')
 if([0,5,8,11,14].includes(i%16)){
  const bass=root*(i%16===11?1.5:1)
  note(bass,bass*.989,.63,.18,'triangle')
  note(bass*2,bass*2.02,.37,.045,'sawtooth')
 }
 if([2,6,9,13].includes(i%16)){
  const p=root*[6,8,9,10,12,16,10][(beat*3+s.wave)%7]
  note(p,p*.991,.58,.074);note(p*1.499,p*1.5,.4,.035,'triangle',.13)
 }
}
