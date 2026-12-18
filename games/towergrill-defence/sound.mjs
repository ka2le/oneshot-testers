// Short plucks, mallet overtones and filtered noise made on demand.
export class Kitchen{
 constructor(){this.muted=false;this.last={};this.beat=0}
 enable(){
  if(!window.AudioContext||this.muted)return
  if(!this.ctx){
   const c=this.ctx=new AudioContext(),g=this.master=c.createGain(),comp=c.createDynamicsCompressor()
   g.connect(comp).connect(c.destination);g.gain.value=.5
   this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
   const data=this.noise.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   this.next=0
  }
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{})
 }
 mute(m){
  this.muted=m
  if(!m)this.enable()
  if(this.ctx)this.master.gain.setTargetAtTime(m?0:.5,this.ctx.currentTime,.01)
 }
 voice(hz,len,vol,pan=600,type='sine',end=hz,delay=0){
  if(this.muted||!this.ctx)return
  const c=this.ctx,t=c.currentTime+delay,g=c.createGain(),p=c.createStereoPanner()
  let src
  if(type==='noise'){
   src=c.createBufferSource();src.buffer=this.noise
   const filter=c.createBiquadFilter();filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=1.1
   src.connect(filter).connect(g)
  }else{
   src=c.createOscillator();src.type=type;src.frequency.setValueAtTime(hz,t);src.frequency.exponentialRampToValueAtTime(end,t+len)
   src.connect(g)
  }
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+Math.min(.01,len/4))
  g.gain.exponentialRampToValueAtTime(.0001,t+len)
  p.pan.value=Math.max(-1,Math.min(1,pan/600-1))
  g.connect(p).connect(this.master);src.start(t);src.stop(t+len+.01)
 }
 allow(id,delay=.08){
  if(!this.ctx||this.muted)return false
  const t=this.ctx.currentTime
  if(t<(this.last[id]||0))return false
  this.last[id]=t+delay;return true
 }
 click(){this.voice(480,.11,.21,600,'triangle',255)}
 buy(x){this.voice(488,.14,.24,x,'triangle',422);this.voice(885,.26,.14,x,'sine',910,.06)}
 attack(k,x,h){
  if(!this.allow(k))return
  const v=(...a)=>this.voice(...a)
  if(k==='fork'){v(1690,.09,.13,x,'triangle',745);v(415,.09,.2,x,'triangle',229,.04)}
  if(k==='pan'){v(1300+h*5200,.1+h*.22,.08+h*.11,x,'noise');v(270+h*370,.07,.07,x)}
  if(k==='fire')v(560,.48,.35,x,'noise')
  if(k==='tongs'){v(1735,.1,.11,x);v(950,.08,.11,x,'sine',860,.06)}
  if(k==='brush')v(270,.22,.11,x,'triangle',67)
  if(k==='salt')for(let i=0;i<3;i++)v(7280,.075,.09,x,'noise',0,i*.05)
 }
 finish(leak,x,tip){
  if(!this.allow(leak?'miss':'catch',.13))return
  if(leak){this.voice(332,.45,.32,x,'triangle',103);this.voice(177,.59,.22,x,'triangle',95,.06)}
  else{
   this.voice(3200,.08,.11,x,'noise',0,.26)
   this.voice(850,.12,.19,x,'triangle',741,.26)
   if(tip)this.voice(1430,.22,.09,x,'sine',1422,.28)
  }
 }
 kernel(x){if(this.allow('kernel',.025))this.voice(440+Math.random()*510,.095,.24,x,'sine',148)}
 react(type,x){
  if(!this.allow(type,.16))return
  if(type==='vent'){this.voice(720,.34,.12,x,'sine',1850);this.voice(5130,.37,.11,x,'noise')}
  else if(type==='pop')for(let i=0;i<6;i++)this.voice(525+i*98,.13,.23,x+Math.sin(4*i)*328,'triangle',125,i*.053+Math.random()*.04)
  else if(type==='rind'){
   // An icy descending pair warns that seasoning and accumulated heat have reset.
   this.voice(1320,.31,.16,x,'sine',1210)
   this.voice(880,.36,.17,x,'triangle',760,.11)
   this.voice(4820,.45,.16,x,'noise')
  }else if(type==='crack'){
   for(let i=0;i<3;i++)this.voice(1710+380*i,.12,.32,x,'noise',0,i*.047)
   this.voice(290,.15,.25,x,'triangle',130)
   this.voice(660,.33,.13,x,'sine',990,.095)
  }else this.voice(type==='steam'?4110:890,.36,.15,x,'noise')
 }
 cadence(win){(win?[392,494,587,784,988,1175]:[392,349,294,196]).forEach((n,i)=>this.voice(n,.7,.2,600,'triangle',n,i*.14))}
 music(map,run){
  if(this.muted||!this.ctx||this.ctx.currentTime<this.next)return
  const cold=map==='winter',i=this.beat++%32
  this.next=this.ctx.currentTime+(cold?.31:.24)*(run?1:1.28)
  const root=(cold?[50,46,53,48]:[48,53,55,48])[i>>3]
  const tune=cold?[12,0,7,0,15,0,19,17,12,0,0,7,10,0,0,0,19,0,17,0,15,12,0,0,7,0,10,12,0,0,0,0]:[12,0,16,19,0,16,14,0,12,0,19,0,16,0,0,0,19,0,16,0,12,14,16,0,19,16,0,14,0,12,0,0]
  const hz=n=>440*2**((root+n-69)/12)
  if(i%4===0)this.voice(hz(i%8===0?-12:-5),.64,.13,530,'triangle')
  if(tune[i]){
   const f=hz(tune[i]);this.voice(f,cold?1.18:.38,.073,720,cold?'sine':'triangle')
   this.voice(f*2.01,.26,.023,460)
  }
  if(i%4===2)this.voice(cold?1500:4700,.12,.05,490,'noise')
  if(i%6===0){
   this.voice(cold?395:222,1.56,.055,660,'noise')
   if(!cold)for(let j=0;j<4;j++)this.voice(200+Math.random()*130,.27,.018,130,'triangle',230+Math.random()*100,j*.16)
  }
 }
}
