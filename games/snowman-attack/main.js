import {tick, step, start, retry, scenes} from './sim.js'
import {bind} from './controls.js'
import {Renderer} from './render.js'
import {stepWaves} from './waves.js'
import {Music} from './music.js'

const el=id=>document.getElementById(id)
const board=el('view'), lane=el('lane'), soundButton=el('sound'), pauseButton=el('pause')
const render=new Renderer(board)
const music=new Music()
const key='lantern-snow-v1'
let data={},canSave=true
try{data=JSON.parse(localStorage.getItem(key))||{}}catch{canSave=false}
function validRun(r){
  return r && Number.isInteger(r.scene) && scenes[r.scene] &&
    (r.mode==='fight'||r.mode==='travel') &&
    [r.time,r.age,r.score,r.player?.x,r.player?.y,r.player?.layers].every(Number.isFinite) &&
    r.stats && [r.animals,r.shots,r.bullets,r.drops,r.warnings].every(Array.isArray)
}
if(!validRun(data.run))data={muted:data.muted,best:data.best}
let muted=!!data.muted,best=Number.isFinite(data.best)?data.best:0
let s=data.run||start(), ready=!data.run, paused=!!data.run
let visual=s.time, prev=performance.now(), bank=0, lastSave=s.time
const live=()=>s.mode==='fight'||s.mode==='travel'
function save(){
  if(!ready)best=Math.max(best,s.score)
  let run=null
  if(!ready && live())run=s
  else if(['retry','tumble'].includes(s.mode) && s.scene)run=retry(s)
  try{
    localStorage.setItem(key,JSON.stringify({best,muted,run}))
    canSave=true
  }catch{canSave=false}
  lastSave=s.time
}
function interact(){
  music.unlock()
  if(ready){
    ready=false
    s=start()
    bank=0;prev=performance.now()
    render.reset()
    sync()
  }
}
function toggleSound(){
  muted=!muted
  music.setMuted(muted)
  music.unlock()
  save()
  syncSound()
}
function suspend(){
  if(ready||paused||!live())return
  paused=true
  controller.clear()
  music.pause(true)
  save()
  sync()
}
function togglePause(){
  if(!live()||ready)return
  if(!paused){suspend();return}
  paused=false
  controller.clear()
  music.unlock()
  music.pause(false)
  prev=performance.now()
  board.focus({preventScroll:true})
  sync()
}
function act(){
  if(paused)return togglePause()
  if(ready){interact();board.focus({preventScroll:true});return}
  if(!['portrait','retry'].includes(s.mode))return
  music.unlock()
  s=s.mode==='portrait'?start():retry(s)
  bank=0;prev=performance.now()
  controller.clear()
  render.reset()
  save()
  board.focus({preventScroll:true})
  sync()
}
const controller=bind(board,{
  scale:()=>render.scale,ready:()=>!paused&&live(),begin:interact,
  pause:togglePause,mute:toggleSound,suspend,act
})
window.addEventListener('pagehide',suspend)
window.addEventListener('resize',()=>render.resize())
function describe(button,title){
  button.setAttribute('aria-label',title)
  if(button.matches(':focus-visible,:hover') && !el('tip').hidden)el('tip').textContent=title
}
function syncSound(){
  soundButton.classList.toggle('muted',muted)
  describe(soundButton,muted?'Sound on (M)':'Mute (M)')
}
function action(button,trigger){
  let hold=false,timer,hide
  const hint=()=>{
    clearTimeout(hide)
    const tip=el('tip')
    tip.hidden=false
    tip.textContent=button.getAttribute('aria-label')
    hide=setTimeout(()=>tip.hidden=true,2100)
  }
  const cancel=()=>{clearTimeout(timer);el('tip').hidden=true}
  button.addEventListener('focus',()=>{if(button.matches(':focus-visible'))hint()})
  button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')hint()})
  button.addEventListener('pointerdown',()=>{
    hold=false
    timer=setTimeout(()=>{hold=true;hint()},470)
  })
  button.addEventListener('pointerup',()=>clearTimeout(timer))
  for(const name of ['pointercancel','pointerleave','blur'])button.addEventListener(name,cancel)
  button.addEventListener('click',e=>{
    if(hold && e.detail){hold=false;hint();return}
    cancel();trigger()
  })
}
action(soundButton,toggleSound)
action(pauseButton,togglePause)
el('again').onclick=act
function sync(){
  const portrait=s.mode==='portrait',retrying=s.mode==='retry'
  const showing=paused||portrait||retrying
  const group=el('outcome')
  el('hint').hidden=!ready
  pauseButton.hidden=ready||paused||!live()
  el('score').style.visibility=ready||showing?'hidden':'visible'
  el('place').textContent=ready?'Christmas Eve':portrait||s.mode==='midnight'?'Midnight':scenes[s.scene]
  group.hidden=!showing
  lane.className=paused?'paused':s.mode
  if(!showing)return
  group.querySelector('h1').textContent=paused?'Paused':portrait?'Merry Christmas!':'Back together!'
  el('details').textContent=s.score.toLocaleString('en-US')+' points    ·    Best '+Math.max(s.score,best).toLocaleString('en-US')
  if(!canSave)el('details').textContent+='\nSaving unavailable. Keep this tab open.'
  el('instruction').textContent=paused?'Dodge with your carrot. Catch gold treats.\nDrag to move, or use WASD or arrows.':portrait?s.stats.scoops+' scoops   ·   '+s.stats.grazes+' close calls': ''
  el('again').textContent=paused?'Resume':portrait?'Play again':'Retry '+scenes[s.scene]
  if(document.activeElement!==soundButton)el('again').focus({preventScroll:true})
}
const effect=(name,n,obj)=>{
  render.emit(name,n,obj)
  music.fx(name,n)
}
function demo(){
  const u=visual%5.45
  const a={kind:'squirrel',x:80,y:196+2*Math.sin(visual*3),r:24,face:1,hp:6,maxHp:6,hit:0,wind:u<1.1?Math.max(0,(u-.32)/.78):0,aim:1.24}
  s.animals=[a]
  const age=u-1.1
  if(age>=3.51&&s.bullets.length)render.emit('hat',0,{x:235,y:648})
  s.player.kick=Math.max(0,1-Math.abs(age-3.54)*5)
  s.bullets=age>=0&&age<3.51?[{x:80+age*44,y:209+age*125,vx:44,vy:125,r:9}]:[]
}
music.setMuted(muted)
if(paused)music.pause(true)
syncSound()
sync()
let score=-1
function frame(now){
  const dt=Math.max(0,Math.min(.18,(now-prev)*.001))
  prev=now
  if(!paused){
    visual+=dt
    if(ready)demo()
    else{
      bank+=dt
      while(bank+1e-10>=step){
        bank-=step
        const mode=s.mode
        tick(s,controller.u,stepWaves,effect)
        if(mode!==s.mode){
          if(!live())controller.clear()
          save()
          sync()
        }
      }
      if(s.time-lastSave>12)save()
      if(s.mode!=='portrait' && s.mode!=='retry')music.update(s.scene,s.time,s.mode==='midnight'?s.elapsed:-1)
    }
  }
  if(score!==s.score){
    score=s.score
    el('score').lastElementChild.textContent=score.toLocaleString('en-US')
  }
  render.draw(s,visual,paused?0:dt,paused,ready)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
