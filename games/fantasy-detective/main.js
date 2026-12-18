import {areas,spots,areaAt,canWalk,path,drawWorld} from './world.js'
import {drawScene,audio} from './scenes.js'
import {drawPerson,drawPortrait} from './people.js'
import {sketch,sign,seizure} from './props.js'
import {cast,notes,label,initial,talk,record,has,connect,answer} from './case.js'
import * as view from './views.js'

const $=q=>document.querySelector(q), all=q=>document.querySelectorAll(q)
const ui=$('#ui'), target=$('#target'), world=$('#world'),ctx=world.getContext('2d',{alpha:false})
const slot='brindleford.1'
function fresh(){return {...initial(),hero:{x:933,y:1190,dx:1,dy:-.5},way:[],goal:'',area:'market'}}
let s=fresh(),saveOK=true
try{const data=JSON.parse(localStorage.getItem(slot));if(data?.hero)s=data}catch{saveOK=false}
function save(){try{localStorage.setItem(slot,JSON.stringify(s))}catch{saveOK=false}}
let paused=false,confirm=false,elapsed=0,keys=new Set(),moving=false,hover='',cycle='',lastPin='',notified=0,steps=0
let camera={x:0,y:0,w:0,h:0},snap=true,walkingTo=''
const street=()=>!paused&&s.view==='street'&&['case','after'].includes(s.stage)
function notice(text,secs=4){$('#notice').textContent=text;notified=elapsed+secs}
function stop(){s.way=[];s.goal='';moving=false;walkingTo='';keys.clear()}
function resetFocus(){cycle=hover=lastPin='';target.innerHTML=''}
function drawArt(){
 for(const el of all('[data-face]')){
   const p=el.getContext('2d');p.clearRect(0,0,80,80)
   drawPortrait(p,el.dataset.face,el.dataset.mood,elapsed)
 }
}
function revealSelection(){
 const list=$('.entries'), selected=$('.entries .selected')
 if(!list||!selected)return
 const bounds=list.getBoundingClientRect(),row=selected.getBoundingClientRect()
 if(row.top<bounds.top)list.scrollTop+=row.top-bounds.top
 if(row.bottom>bounds.bottom)list.scrollTop+=row.bottom-bounds.bottom
 s.scroll=list.scrollTop
}
function render(focus){
 resetFocus();$('#notice').textContent=''
 audio.mute(s.muted||paused)
 ui.innerHTML=paused?view.pause(s,confirm):s.stage==='title'?view.cover(s):s.stage==='intro'?view.intro():
 s.view==='end'?view.conclusion(s):s.view==='talk'?view.exchange(s):s.view==='film'?view.film(s):
 s.view==='book'?view.book(s):s.view==='map'?view.mapView(s,s.area):
 ['hearing','review'].includes(s.view)?view.hearing(s):view.hud(s.area,s)
 for(const el of all('[data-prop]'))sketch(el.getContext('2d'),el.dataset.prop)
 for(const el of all('[data-still]'))drawScene(el.getContext('2d'),el.dataset.still,el.dataset.still==='scour'?6:4)
 drawArt()
 if($('.entries')){
  $('input').value=s.query
  $('.entries').scrollTop=s.scroll
  if(focus)revealSelection()
  $('.entries').onscroll=e=>{s.scroll=e.target.scrollTop}
  $('input').oninput=e=>{s.query=e.target.value;s.scroll=0;$('.entries').innerHTML=view.entries(s);save()}
 }
 if(focus)$(focus)?.focus({preventScroll:focus.startsWith('[data-do="pick:')})
 if(!saveOK)notice('Browser storage unavailable. Keep this window open to continue.',60)
 save()
}
function leave(){stop();s.view='street';s.origin='';s.id='';s.act='';s.sample=false}
function exchange(id,act=''){
 stop()
 s.id=id;s.act=act;s.view='talk';s.response=talk(s,id,act)
 if(s.response.next.some(([act])=>act==='box'))s.sample=true
 if(s.response.movie){
   s.film=s.response.movie;s.time=0;s.view='film';s.fromFilm='talk'
 }else collect()
}
function collect(){
 s.added=record(s,s.id,s.response)
 if(s.added.length)audio.cue('evidence')
}
function finish(){s.view=s.fromFilm;if(s.view==='talk')collect()}
function startBook(){
 if(s.view!=='book')s.origin=s.view==='map'?'street':s.view
 s.view='book';audio.cue('page')
}
function back(){
 if(paused){if(confirm)confirm=false;else paused=false;return}
 if(s.view==='film'){s.view=s.fromFilm;if(s.view==='talk')exchange(s.id);return}
 if(s.view==='book'){s.view=s.origin||'street';return}
 if(s.view==='hearing'&&s.route.length===4&&view.question(s)&&!view.question(s).choices){s.view='review';return}
 if(s.view==='end'||s.stage==='intro'||s.view==='street'){paused=true;return}
 leave()
}
function hearing(){
 s.view='hearing'
 if(s.route.length===4&&!view.question(s))s.view='review'
}
function travel(id){
 const loc=areas[id];leave()
 if(s.visited.includes(id)){
  Object.assign(s.hero,{x:loc.x,y:loc.y});snap=true;zone()
 }else{
  s.way=path(s.hero.x,s.hero.y,loc.x,loc.y);walkingTo=id
 }
}
function jump(id){
 const p=spots[id];stop()
 if(id==='pip')Object.assign(s.hero,{x:933,y:1190})
 else if(id==='sella')Object.assign(s.hero,{x:1358,y:1034})
 else Object.assign(s.hero,{x:areas[p.area].x,y:areas[p.area].y})
 s.hero.dx=p.x-s.hero.x;s.hero.dy=p.y-s.hero.y
 snap=true;zone()
}

function dispatch(cmd,keyboard=false){
 if($('.entries'))s.scroll=$('.entries').scrollTop
 const [op,v]=cmd.split(':')
 audio.start()
 if(!['pick','link','begin'].includes(op))audio.cue('press')
 let focus
 switch(op){
 case 'sound':s.muted=!s.muted;break
 case 'begin':s.stage='intro';s.time=0;break
 case 'skip':s.time=10.6;introDone();break
 case 'pause':paused=true;confirm=false;break
 case 'reset':paused=true;confirm=true;break
 case 'resume':paused=false;break
 case 'new':{let muted=s.muted;s=fresh();s.muted=muted;paused=confirm=false;audio.area(s.area);snap=true;break}
 case 'back':back();break
 case 'street':leave();break
 case 'again':exchange(s.id);break
 case 'ask':exchange(s.id,v);break
 case 'book':if(s.view==='book')back();else startBook();break
 case 'pick':
  s.focusNote=v;focus='[data-do="pick:'+v+'"]'
  if(keyboard&&$('.detail .ink'))focus='.detail .ink'
  break
 case 'present':exchange(s.id,'@'+v);break
 case 'hint':s.hint=Math.min(2,s.hint+1);break
 case 'hide':s.hint=0;break
 case 'map':if(s.view==='map')leave();else{s.view='map';audio.cue('page')}break
 case 'travel':travel(v);break
 case 'watch':s.film=v;s.fromFilm='book';s.time=0;s.view='film';break
 case 'replay':s.time=0;break
 case 'finish':finish();break
 case 'case':s.objection='';hearing();break
 case 'review':s.view='review';break
 case 'link':
  if(!s.route.includes(v)){s.objection=connect(s,v);if(!s.objection)audio.cue('evidence')}
  hearing();break
 case 'submit':case 'answer':
  s.objection=answer(s,view.question(s),v)
  if(!s.objection)audio.cue('evidence')
  hearing();break
 case 'close':s.view='end';s.end=0;s.countTime=0;jump('cart');audio.cue('bell');break
 case 'fund':case 'guild':s.relief=op
 case 'next':
  s.end++
  if(s.end===2)jump('sella')
  if(s.end===4)jump('nurse')
  if(s.end===6){jump('corporal');audio.cue('end')}
  if(s.end===8)jump('pip')
  break
 case 'after':s.stage='after';leave();break
 }
 keys.clear();render(focus)
 if(op==='skip')notice('Click Pip or the paper · Move with WASD or the arrow keys',8)
 if(op==='travel'&&walkingTo)notice('Walking to '+areas[v].name+' · Move to take over',2.4)
}
ui.onclick=e=>{const b=e.target.closest('button');if(b)dispatch(b.dataset.do,e.detail===0)}
function introDone(){
 s.stage='case';s.view='street';s.time=0
 render()
 notice('Click Pip or the paper · Move with WASD or the arrow keys',8)
}
const cues={intro:[[.65,'magic'],[10,'crash']],test:[[2.35,'magic']],dawn:[[1.55,'bell'],[2,'splash'],[7.45,'bell']],scour:[[2.35,'magic'],[4.6,'splash']]}
function movie(dt){
 const intro=s.stage==='intro',kind=intro?'intro':s.film,t=s.time+dt
 for(const [at,key] of cues[kind]||[])if(s.time<at&&t>=at)audio.cue(key)
 if(intro){
  if(t>11.1){introDone();return}
  $('#subtitle').textContent=t<.65?'A chain snaps in the market.':t<3?'Pip   “Stay up. Please stay up.”':t<7?'The sign hangs in the air. Nobody moves.':t<9.65?'Pip   “Inspector, I can’t let go!”':'Nine seconds. Then the last spark falls.'
 }else{
  drawScene($('#cinema').getContext('2d'),kind,t)
  $('#subtitle').textContent=t>=8?notes[kind].body:({
   clean:'The farmer takes his pumpkins through the arch.',
   test:t<2.35?'Bram seals the sample in a brass customs box.':'“Eyes down, Inspector. He writes on water.”',
   dawn:t<1.55?'Kit’s drawings · 12 Sedge · Just before five':t<7.45?'The first stroke sounds. The cart goes under the arch.':'Second stroke · Five past.',
   scour:t<4.6?'The same sealed box. Bram holds it steady.':'Bram turns the service handle.'
  })[kind]
  if(s.time<8&&t>=8)$('[data-do="finish"]').textContent='Continue'
 }
 s.time=t
}

const dist=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)*1.24)
const locations=()=>Object.keys(spots).filter(k=>k!=='twist'||!has(s,'twist'))
const nearby=()=>locations().filter(id=>dist(s.hero,spots[id])<=78).sort((a,b)=>dist(s.hero,spots[a])-dist(s.hero,spots[b]))
function zone(){
 const id=areaAt(s.hero.x,s.hero.y)
 if(!s.visited.includes(id)&&dist(s.hero,areas[id])<102){s.visited.push(id);save()}
 if(s.area!==id){
  s.area=id;audio.area(id)
  if(street()&&$('.place'))$('.place').textContent=areas[id].name
 }
}
function go(id){
 if(!id||!street())return
 audio.start()
 const p=spots[id],h=s.hero
 stop()
 if(dist(h,p)<=44){
  h.dx=p.x-h.x;h.dy=p.y-h.y
  exchange(id);render()
 }else{
  s.way=path(h.x,h.y,p.x,p.y);s.goal=id
  if(!s.way.length)notice('The way is blocked. Try the open road.')
 }
}
function move(dt){
 const h=s.hero,dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 const dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))
 const before={...h}
 let stride=dt*(keys.has('shift')?155:walkingTo?124:91)
 if(dx||dy){
  s.way=[];s.goal='';walkingTo='';h.dx=dx;h.dy=dy
  while(stride>0){
    const step=Math.min(stride,.68)/Math.hypot(dx,dy)
    const x=h.x+dx*step,y=h.y+dy*step
    if(canWalk(x,y)){h.x=x;h.y=y}
    else if(canWalk(x,h.y))h.x=x
    else if(canWalk(h.x,y))h.y=y
    stride-=.68
  }
 }else while(stride>0&&s.way.length){
  const p=s.way[0],x=p.x-h.x,y=p.y-h.y,len=Math.hypot(x,y)
  if(len>.1){h.dx=x;h.dy=y}
  if(stride>=len){s.way.shift();h.x=p.x;h.y=p.y;stride-=len}
  else{h.x+=stride*x/len;h.y+=stride*y/len;stride=0}
 }
 moving=dist(before,h)>.01
 if(moving){
  cycle='';hover='';zone()
  steps+=dist(before,h)
  if(steps>18){audio.cue('step');steps=0}
 }
 if(s.goal&&dist(h,spots[s.goal])<29)go(s.goal)
 if(!s.way.length)walkingTo=''
}
function point(e){return {x:Math.round(camera.x)+e.clientX*world.width/innerWidth,y:Math.round(camera.y)+e.clientY*world.height/innerHeight}}
function hit(e){
 const p=point(e)
 // The wisp, the basin lip and the reflection are one inspection.
 if(Math.hypot((p.x-1360)/16,(p.y-931)/18)<1||Math.hypot((p.x-1416)/38,(p.y-1004)/21)<1)return 'basin'
 let best=1,id=''
 for(const k of locations()){
   const loc=spots[k],npc=!!cast[k]
   const score=Math.hypot((loc.x-p.x)/(npc?16:24),(loc.y-p.y-(npc?15:k==='twist'?3:10))/(npc?23:24))
   if(score<best){best=score;id=k}
 }
 return id
}
world.onpointermove=e=>{if(street()){hover=hit(e);world.style.cursor=hover?'pointer':'crosshair'}}
world.onclick=e=>{
 if(!street())return
 const id=hit(e)
 if(id){go(id);return}
 const p=point(e);audio.start();stop()
 s.way=path(s.hero.x,s.hero.y,p.x,p.y)
 if(!s.way.length)notice('Choose a spot on the road.',1.8)
}
target.onclick=e=>go(e.target.closest('[data-do]')?.dataset.do)
function marker(){
 const ids=nearby()
 const id=hover||cycle||ids[0]
 if(!id||moving){
  if(lastPin){lastPin='';target.innerHTML=''}
  return
 }
 const spot=spots[id],near=ids.includes(id)
 const k=id+near+ids.length
 if(k!==lastPin){
   target.innerHTML=view.btn(id,(near?'<kbd>E</kbd>':'')+label(id)+(ids.length>1&&near?' <span class="cycle">Q ↻</span>':''),'pin')
   lastPin=k
 }
 const b=target.firstChild,w=b.offsetWidth/2+5
 b.style.left=Math.min(innerWidth-w,Math.max(w,(spot.x-camera.x)/camera.w*innerWidth))+'px'
 b.style.top=Math.max(59,Math.min(innerHeight-12,(spot.y-camera.y-(cast[id]?39:id==='twist'?53:id==='basin'?65:36))/camera.h*innerHeight))+'px'
}
window.onkeydown=e=>{
 if(e.ctrlKey||e.altKey||e.metaKey)return
 let k=e.key.toLowerCase()
 if(e.target.matches('input')&&k!=='escape')return
 if(e.repeat&&!keys.has(k))return
 if(k==='escape'){e.preventDefault();if(s.stage!=='title')dispatch('back');return}
 if(k==='v')return dispatch('sound')
 if(paused)return
 if(k==='enter'&&!e.target.matches('button')){
  const primary=$('.brass')
  if(primary){e.preventDefault();primary.click();return}
 }
 if(k==='n'&&(street()||['book','talk','map'].includes(s.view)))return dispatch('book')
 if(k==='m'&&(street()||s.view==='map'||(s.view==='book'&&s.origin==='street')))return dispatch('map')
 if(!street())return
 if(['arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','shift'].includes(k)){
  e.preventDefault();keys.add(k);if(!e.repeat)audio.start()
 }else if(k==='q'){
  const a=nearby();hover='';cycle=a[(a.indexOf(cycle||a[0])+1)%a.length]||''
 }else if(k==='e'){
  const a=nearby();go(a.includes(hover)?hover:cycle||a[0])
 }
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
window.onblur=()=>{keys.clear();save();if(!paused&&s.stage!=='title'){paused=true;render()}}
window.onpagehide=save

function resize(){
 const scale=Math.max(1.35,Math.min(innerWidth/410,innerHeight/255))
 camera.w=world.width=Math.round(innerWidth/scale);camera.h=world.height=Math.round(innerHeight/scale)
 snap=true
}
window.onresize=()=>{resize();revealSelection()}
function paint(dt){
 const h=s.hero,title=s.stage==='title',intro=s.stage==='intro',talking=s.view==='talk'
 const center=title||intro?spots.pip:talking?spots[s.id]:s.view==='end'?[spots.cart,spots.cart,spots.sella,spots.sella,spots.nurse,spots.nurse,spots.corporal,spots.corporal,spots.pip][s.end]:h
 const aimX=center.x-camera.w*(title&&innerWidth>540?.7:.5)
 const aimY=center.y-camera.h*(title?(innerWidth>540?.6:.32):intro?.58:talking||s.view==='end'?.37:.55)
 const f=snap?1:1-Math.exp(-dt*8)
 snap=false
 camera.x+=(aimX-camera.x)*f;camera.y+=(aimY-camera.y)*f
 const actors=[{id:'hero',x:h.x,y:h.y,draw(c,x,y){drawPerson(c,'hero',x,y,elapsed,{...h,moving:moving&&street()})}}]
 for(const id of Object.keys(spots)){
  const p=spots[id]
  if(cast[id])actors.push({...p,id,draw(c,x,y){
    const focus=talking&&s.id===id
    const inScene=s.view==='end'&&id===['','','sella','sella','nurse','nurse','corporal','corporal','pip'][s.end]
    const action=intro&&id==='pip'&&s.time<10?'cast':focus||inScene?'point':(['smith','maker','miller','beek','kit'].includes(id)&&Math.sin(elapsed*.95+x)>.05?'work':'idle')
    drawPerson(c,id,x,y,elapsed,{dx:focus||inScene?h.x-x:0,dy:focus||inScene?h.y-y:1,action,emotion:focus?s.response.emotion:inScene?(s.end>4?'happy':'worried'):'neutral'})
    if(id==='pip')sign(c,x,y,s.time,s.stage==='case'&&s.view==='end'&&s.end===8?'after':s.stage)
  }})
 }
 if(s.view==='end'&&[2,3].includes(s.end)){
   actors.push({x:1310,y:1022,id:'rill',draw(c,x,y){drawPerson(c,'rill',x,y,elapsed,{action:'point',emotion:'angry'})}})
 }
 if(s.view==='end'&&s.end<=1){
   if(s.end===1)s.countTime=(s.countTime||0)+dt
   actors.push({id:'corporal',x:1356,y:1248,draw(c,x,y){
     drawPerson(c,'corporal',x,y,elapsed,{dx:-1,dy:1,emotion:'surprised',action:s.end?'work':'idle'})
   }},{id:'kit',x:1285,y:1233,draw(c,x,y){drawPerson(c,'kit',x,y,elapsed,{dx:1,dy:1,action:'work'})}})
   if(s.end===1)actors.push({id:'samples',x:1336,y:1268,draw(c,x,y){seizure(c,x,y,s.countTime)}})
 }
 drawWorld(ctx,camera,elapsed,actors,{ended:s.stage==='after'||(s.view==='end'&&s.end>0),hero:h,visited:s.visited})
 ctx.save()
 ctx.translate(-Math.round(camera.x),-Math.round(camera.y))
 if(street()||talking||intro&&s.time>=10){
  for(const id of locations()){
   const p=spots[id]
   if(cast[id])continue
   const x=p.x,y=p.y-(id==='twist'?9:20)+Math.round(Math.sin(elapsed*3+p.x)*2)
   if(id==='twist'){
    if(intro){
      const f=Math.min(1,(s.time-10)*1.45)
      for(let j=0;j<7;j++){
        const a=Math.max(0,f-j*.032)
        ctx.fillStyle=j%2?'#ffffff':'#56ebff'
        ctx.fillRect(Math.round(spots.pip.x+7+16*a),Math.round(spots.pip.y-16+30*a-8*Math.sin(a*Math.PI)),2,2)
      }
      if(f<1)continue
    }
    ctx.fillStyle='#efe5ba';ctx.fillRect(x-5,p.y-4,9,5);ctx.fillStyle='#44ddff';ctx.fillRect(x-3,p.y-3,5,3)
   }
   ctx.fillStyle='#432634';ctx.fillRect(x-2,y-4,5,9);ctx.fillRect(x-4,y-2,9,5)
   ctx.fillStyle=id==='twist'?'#86feff':'#ffdd82';ctx.fillRect(x-1,y-3,3,7);ctx.fillRect(x-3,y-1,7,3)
   ctx.fillStyle='white';ctx.fillRect(x,y-1,1,2)
  }
  if(moving&&s.way.length){
   const {x,y}=s.way.at(-1)
   ctx.strokeStyle='#fff0aa';ctx.beginPath();ctx.ellipse(x,y,7,4,0,0,Math.PI*2);ctx.stroke()
  }
 }
 ctx.restore()
 if(street())marker()
}
let last=0,checkpoint=0
function frame(now){
 const delta=last?(now-last)/1000:0
 const dt=Math.min(.09,delta);last=now
 if(!paused){
  elapsed+=dt
  if(elapsed>notified&&$('#notice').textContent)$('#notice').textContent=''
  if(street())move(dt)
  else if(s.stage==='intro'||s.view==='film')movie(Math.min(delta,.5))
  if(elapsed>checkpoint){checkpoint=elapsed+1;save()}
  paint(dt);drawArt()
 }
 requestAnimationFrame(frame)
}
resize();audio.area(s.area);render();requestAnimationFrame(frame)


