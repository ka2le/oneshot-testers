// The continuous wash and brush share a single noise bed. Short filtered transients
// are panned on their arm, with a compressor after the mix for big chords.
export function makeSound(){
  let ctx,bus,buffer,master,muted=false,paused=false,brush,drift,lowpass
  const last={}
  function noise(freq,level,quality,pan){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),panner=ctx.createStereoPanner()
    src.buffer=buffer
    src.loop=true
    filter.type='bandpass'
    filter.frequency.value=freq
    filter.Q.value=quality
    gain.gain.value=level
    panner.pan.value=pan
    src.connect(filter).connect(gain).connect(panner).connect(bus)
    src.start(0,Math.random()*1.7)
    return {gain:gain.gain,src,filter,panner}
  }
  function volume(){if(ctx) master.gain.setTargetAtTime(muted||paused?0:.57,ctx.currentTime,.028)}
  function start(){
    if(!window.AudioContext) return
    if(!ctx){
      ctx=new AudioContext()
      bus=ctx.createDynamicsCompressor()
      bus.threshold.value=-22
      bus.knee.value=16
      bus.ratio.value=5
      bus.attack.value=.004
      bus.release.value=.24
      master=ctx.createGain()
      master.gain.value=0
      bus.connect(master).connect(ctx.destination)
      buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
      const wave=buffer.getChannelData(0)
      for(let j=0;j<wave.length;j++) wave[j]=Math.random()*2-1
      brush=noise(1800,0,.92,0)
      drift=noise(156,0,.77,0)
      lowpass=noise(270,.062,.76,-.22)
      noise(670,.018,.8,.33)
      volume()
    }
    if(ctx.state==='suspended'&&!paused)ctx.resume().catch(()=>{})
  }
  function pop(f,duration,amount,x,delay=0,ratio=1.89){
    const at=ctx.currentTime+delay, osc=ctx.createOscillator(), gain=ctx.createGain(), pan=ctx.createStereoPanner()
    pan.pan.value=x
    osc.frequency.setValueAtTime(f,at)
    osc.frequency.exponentialRampToValueAtTime(f*ratio,at+duration*.87)
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.exponentialRampToValueAtTime(amount,at+.006)
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
    osc.connect(gain).connect(pan).connect(bus)
    osc.start(at)
    osc.stop(at+duration+.01)
  }
  function event(type,pos) {
    if(!ctx||muted||paused) return
    const t=ctx.currentTime
    if(last[type]+.034>t) return
    last[type]=t
    const pan=Math.max(-.86,Math.min(.86,pos.x*.23)),f=.92+.15*Math.random()
    if(type==='peel') pop(240*f,.101,.063,pan)
    if(type==='land'){
      pop(195*f,.114,.077,pan,0,.49)
      pop(472*f,.064,.03,pan,.013)
    }
    if(type==='catch'||type==='eat'){
      pop(260*f,.135,.134,pan)
      pop(485*f,.115,.073,pan,.046)
      if(type==='eat'){
        pop(122,.32,.115,0,.049,.52)
        pop(760,.17,.047,.045,.112)
      }
    }
    if(type==='alarm'||type==='escape') {
      const n=noise(type==='alarm'?950:1360,.034,.93,pan)
      n.gain.exponentialRampToValueAtTime(.0001,t+.23)
      n.src.stop(t+.25)
    }
  }
  function update(arms,t){
    if(!ctx || paused || muted) return
    let rake=0,flow=0,x=0
    for(const a of arms) {
      const strength=Math.min(a.speed*.074,1)
      if(a.contact) {rake+=strength;x+=strength*(a.i-3.5)/4}
      else flow+=strength
    }
    const now=ctx.currentTime
    brush.gain.setTargetAtTime(Math.min(1.43,rake)*.132,now,.032)
    brush.panner.pan.setTargetAtTime(x/Math.max(1,rake),now,.05)
    drift.gain.setTargetAtTime(Math.min(flow,1.52)*.36,now,.063)
    lowpass.filter.frequency.setTargetAtTime(264+57*Math.sin(t*.61)+43*Math.sin(t*.41),now,.22)
  }
  return {start,update,event,mute(v){if(v!==muted){muted=v;volume()}},
    suspend(){paused=true;volume()},resume(){paused=false;volume();if(ctx)start()}}
}
