import {create,command,step,ITEMS,BOTS,GLOBALS,WAVES,INCOME,upgradeCost,preview} from './sim.mjs'
import {aim,ready,paint,clearEffects,wireAt} from './paint.mjs'
import {icon} from './machines.mjs'
import {audio,sound} from './sound.mjs'
import {dist,FUSE} from './layout.mjs'
const $=id=>document.getElementById(id),board=$('board'),overlay=$('overlay'),inspect=$('inspect')
const key='garage-shift-1', hz=16,keys='123456qwertbl'
let s=create(),speed=1,muted=false,paused=false,panel='',lastSaved=-1
let now=0,last=0,acc=0,signature='',wallet=-1,noticeEnd=0,endAt=0,pointer=null,featured='',warning=false
const ui={kind:null,pos:null,origin:null,selected:null,keyboard:false}
const done=()=>s.phase==='won'||s.phase==='lost'
const secs=n=>+(n*20/hz).toFixed(2)
const rate=n=>+(n*hz/20).toFixed(1)
function units(desc){
 return desc.replace(/(\d+(?:\.\d+)?)s\b/g,(_,n)=>secs(+n)+'s')
  .replace(/(\d+)(?=(?: to \d+)?(?: cells)?\/s\b)/g,(_,n)=>rate(+n))
}
const fmt=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
const money=n=>'<b class="cost">'+n+'</b>'
const close='<button class="close" data-do="close" aria-label="Close">×</button>'
const btn=(doWhat,label,cls='')=>'<button class="'+cls+'" data-do="'+doWhat+'">'+label+'</button>'
const img=k=>'<canvas data-sprite="'+k+'" width="158" height="158"></canvas>'
function sprites(el){for(const c of el.querySelectorAll('canvas[data-sprite]'))icon(c.getContext('2d'),c.dataset.sprite,79,79,146)}
function load(){
 try{
  const v=JSON.parse(localStorage.getItem(key))
  if(v?.s?.version===1&&WAVES[v.s.wave-1]&&Array.isArray(v.s.towers)){
   s=v.s;speed=v.speed;muted=v.muted;paused=s.phase==='live'
  }
 }catch{}
}
function save(){
 try{localStorage.setItem(key,JSON.stringify({s:{...s,events:[]},speed,muted}));lastSaved=s.tick}
 catch{notice('Storage unavailable · keep this tab open',5)}
}
function notice(msg,delay=3){
 $('note').textContent=msg;$('note').hidden=false;noticeEnd=performance.now()+delay*1000
}
function hideTip(){$('tip').hidden=true}
function tooltip(b){
 if(!b?.dataset.help||matchMedia('(hover: none)').matches)return
 const el=$('tip'),box=b.getBoundingClientRect()
 el.innerHTML=b.dataset.help;el.hidden=false
 const r=el.getBoundingClientRect()
 el.style.left=Math.max(6,Math.min(innerWidth-r.width-6,box.x+box.width/2-r.width/2))+'px'
 el.style.top=(box.top>r.height+14?box.top-r.height-9:box.bottom+8)+'px'
}
function describe(k,t=null){
 const m=ITEMS[k]
 const upgrades=t?{adhesive:t.adhesive,optical:t.optical}:s.globals
 const desc=units(m.desc)
 if(t&&k==='nail')return desc.replace('Pierces 2','Pierces '+t.pierce)
 if(t&&k==='jammer'&&t.a)return desc.replace('one model','two models')
 if(t&&k==='barcode')return desc.replace('2.25s',secs(1.8+.8*t.a)+'s')
 if(t&&k==='reel')return desc.replace('8 cells/s',rate(t.limit)+' cells/s')
 if(t&&k==='bank')return desc.replace('8 cells/s',rate(t.out)+' cells/s')
 if(k==='tape'&&t)return 'Holds each new group for '+secs(2.8)+'s. Resets in '+secs(4)+'s between trips.'
 if(k==='glue'&&upgrades.adhesive)return 'Resin mix · 16.25s pool slows wheels for 7.5s. No effect on hover.'
 if(k==='mine'&&upgrades.optical)return 'Optical switch · sprays when 3 chassis enter blast range and one touches the trigger.'
 return upgrades.magazine?desc.replace('Three','Four'):desc
}
function sample(k){
 const o=BOTS[k],box=$('sample')
 if(featured===k)return
 featured=k
 box.innerHTML=img(k)+'<div><b>'+o.name+'</b><p>'+units(o.desc)+'</p><strong>+'+o.bounty+' scrap &nbsp; −'+o.life+' '+(o.life===1?'part':'parts')+'</strong></div>'
 sprites(box)
}
function stock(){
 let i=0
 for(const [k,m] of Object.entries(ITEMS)){
  const b=document.createElement('button')
  b.className='tool';b.dataset.item=k
  const name=({nail:'Nail-driver',rotor:'Rotor',jammer:'Jammer',reel:'Reel bot',bank:'Battery',barcode:'Barcode',mine:'Mine',glue:'Glue',seal:'Seal',pack:'Jump pack',tape:'Cassette',bomb:'Bolt bomb',laser:'Laser'})[k]
  b.innerHTML=img(k)+'<span>'+name+'</span>'+money(m.cost)+'<kbd>'+keys[i++].toUpperCase()+'</kbd>'
  b.setAttribute('aria-label',m.name+' · '+m.cost+' scrap')
  b.onclick=()=>choose(k)
  $(m.branches?'build':'belt').append(b)
 }
 sprites($('build'));sprites($('belt'))
 document.addEventListener('pointerover',e=>tooltip(e.target.closest('button')))
 document.addEventListener('focusin',e=>tooltip(e.target.closest('button')))
 document.addEventListener('pointerout',hideTip)
 document.addEventListener('focusout',hideTip)
}
function update(force=false){
 const live=s.phase==='live',w=WAVES[s.wave-1]
 const id=[s.phase,s.wave,paused,speed,muted,ui.kind].join('/')
 if(force||id!==signature){
  signature=id
  $('wave').textContent='Shipment '+String(s.wave).padStart(2,'0')+' / '+WAVES.length
  $('title').textContent=w.title
  $('hint').textContent=w.hint
  $('cargo').innerHTML=w.groups.map(({kind,at,count,lane},i)=>'<button data-group="'+i+'">'+img(kind)+'<span>'+count+' × '+BOTS[kind].name+'</span><span class="lane '+(lane?'side':'')+'">'+(lane?'← Side':'↓ Door')+'</span><time></time></button>').join('')
  $('ticket').dataset.rows=w.groups.length
  for(const b of $('cargo').children){
   const g=w.groups[+b.dataset.group],m=BOTS[g.kind]
   b.dataset.help='<strong>'+m.name+'</strong> · '+(g.lane?'Side feed':'Shutter')+' · '+secs(g.gap)+'s spacing<br>'+units(m.desc)+' Costs '+m.life+' parts. Pays '+m.bounty+' scrap.'
   b.onpointerenter=b.onfocus=()=>sample(g.kind)
   b.onclick=()=>{sample(g.kind);if(!$('sample').offsetHeight)notice((g.lane?'Side':'Door')+' · '+m.name+' · '+units(m.desc)+'   +'+m.bounty+' scrap / −'+m.life+' parts',5)}
  }
  sprites($('cargo'))
  sample(w.groups.reduce((a,b)=>a.at>b.at&&a.kind!=='boss'||b.kind==='boss'?b:a).kind)
  $('launch').className=live?'live':''
  $('launch').textContent=done()?'New shift':paused?'Resume shipment':live?'Pause shipment':'Start shipment   ▶'
  $('pause').innerHTML=paused?'▶':'Ⅱ'
  $('pause').setAttribute('aria-label',paused?'Resume':'Pause')
  $('pause').dataset.help=paused?'Resume · Space':'Pause and shift options · Space'
  $('speed').textContent=speed+'×';$('speed').dataset.help='Belt speed · 1× / 2× / 4×'
  $('sound').innerHTML='<svg fill="currentColor" viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2z"/><path d="'+(muted?'M16 9l6 6m-6 0 6-6':'M15 8q4 4 0 8m3-11q7 7 0 14')+'" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
  $('sound').setAttribute('aria-label',muted?'Enable sound':'Mute sound')
  $('sound').dataset.help=muted?'Sound off · M':'Sound on · M'
  for(const b of document.querySelectorAll('.tool'))b.setAttribute('aria-pressed',String(ui.kind===b.dataset.item))
 }
 if(force||wallet!==s.scrap){
  wallet=s.scrap;$('scrap').textContent=s.scrap
  for(const b of document.querySelectorAll('.tool')){
   const k=b.dataset.item,m=ITEMS[k]
   b.classList.toggle('short',m.cost>wallet)
   b.dataset.help='<strong>'+m.name+'</strong> · '+m.cost+' scrap<br>'+describe(k)
  }
 }
 $('life').textContent=s.life
 const t=live?s.time:0
 $('clock').textContent=done()?s.phase.toUpperCase():live?fmt(secs(t)):'ON HOLD'
 for(const [i,g] of w.groups.entries()){
  const b=$('cargo').children[i],left=Math.ceil(secs(g.at-t))
  const sent=live&&g.at+(g.count-1)*g.gap<t
  b.classList.toggle('sent',sent)
  b.querySelector('time').textContent=sent?'✓':left>0?left+'s':live?'IN':'0s'
 }
 if(ui.selected)readMachine()
}
function clearPick(){
 ui.kind=ui.origin=ui.selected=pointer=null
 inspect.hidden=true;$('note').hidden=true;hideTip()
}
function choose(k){
 if(done())return
 if(panel&&panel!=='work')return
 if(panel)hidePanel()
 const prev=ui.kind;clearPick()
 if(k!==prev){
  ui.kind=k
  if(!ui.keyboard)ui.pos=null
  const m=ITEMS[k],bal=s.scrap-m.cost
  const msg=bal<0?'Need '+(-bal)+' more scrap':(k==='laser'||k==='bomb')&&s.phase!=='live'?'Live shipments only':'Spend '+m.cost+' · '+bal+' left'
  const first=!s.towers.length&&s.wave===1&&m.branches?' Fit the base inside a green outline.':''
  const guided=['glue','seal','tape'].includes(k)&&s.towers.some(t=>t.damage)
  notice(msg+'   ·   '+describe(k)+first+(guided?' Gold shows weapon reach.':''),6)
 }
 update()
}
function send(a){
 const v=preview(s,a)
 if(!v.ok){notice(v.reason);return false}
 if(!command(s,a))return false
 if(a.type==='start'){acc=0;last=performance.now();clearPick()}
 if(a.type==='buy'||a.type==='sell')clearPick()
 if(a.type==='global')workshop()
 if(a.type==='upgrade'||a.type==='priority')select(a.id)
 save();update(true);hideTip();return true
}
function select(id){
 clearPick()
 const t=s.towers.find(u=>u.id===id)||s.traps.find(u=>u.id===id)
 if(!t)return
 ui.selected=id
 const m=ITEMS[t.kind]
 let html=close+'<h2>'+m.name+(t.level?' · '+t.level:'')+'</h2><p>'+describe(t.kind,t)+'</p><div id="reading"></div>'
 if(m.branches){
  if(t.level<3){
   for(const [i,row] of m.branches.entries()){
    const branch='ab'[i]
    if(t.branch&&t.branch!==branch)continue
    const a={type:'upgrade',id,branch},v=preview(s,a)
    const nt=v.net.find(u=>u.id===id)
    const change=nt.shot?' · '+nt.shot+' cells/shot · '+(nt.sustain*.8).toFixed(2)+'/s':''
    html+=btn(branch,money(upgradeCost(t))+'<b>'+row[0]+'</b><span>'+units(row[t.level].replace(' · 10 cells',''))+change+'</span>','option')
   }
  }else html+='<p><strong>'+m.branches[t.branch==='a'?0:1][0]+' · max</strong></p>'
  html+='<div class="row">'+(t.shot?btn('priority',t.priority?'★ Priority on':'Prioritize power'):'')+btn('sell','Sell +'+Math.floor(t.paid*.65))+'</div>'
 }
 inspect.innerHTML=html;inspect.hidden=false
 readMachine();positionWindow(t)
}
function positionWindow(t){
 inspect.style.left=(t.x>600?'1.5%':'auto');inspect.style.right=(t.x>600?'auto':'1.5%')
 inspect.style.top=Math.max(.02,Math.min(.98-inspect.offsetHeight/board.clientHeight,t.y/800-inspect.offsetHeight/(2*board.clientHeight)))*100+'%'
}
function branchInfo(t){
 if(!t.powered)return 'No connection · fit a reel closer to the fuse.'
 const loads=s.towers.filter(u=>{
  if(!u.demand)return false
  for(let id=u.parent;id;id=s.towers.find(r=>r.id===id).parent)if(id===t.id)return true
  return false
 })
 const needed=loads.reduce((n,u)=>n+u.demand,0)
 const draw=rate(t.load)+' / '+rate(t.limit)+' cells/s · '+t.range+' reach'
 if(!loads.length)return draw+'<br>Live · no tools connected'
 const shortage=needed-t.load>.01
 return draw+'<br>'+loads.length+' connected · '+(shortage?'Short '+rate(needed-t.load)+' cells/s':'Full supply')
  +'<br>'+(shortage?'Tap a cable to prioritize a tool.':'Tap a cable to inspect its tool.')
}
function readiness(t){
 const remaining=n=>Math.max(.1,secs(n)).toFixed(1)+'s'
 if(t.status==='cycling')return 'Cycling · '+remaining(t.cd)
 if(t.status==='winding')return 'Spin-up · '+remaining((1-t.spin)*1.2)
 if(t.status==='dry')return 'Charging · ~'+remaining((t.shot-t.charge)/(t.flow+t.drip))
 if(t.kind==='barcode'&&s.enemies.some(e=>e.immune>0&&dist(e.x,e.y,t.x,t.y)<=t.range))return 'Already inspected'
 return s.phase==='plan'?'On standby':'No target'
}
function readMachine(){
 const t=[...s.towers,...s.traps].find(u=>u.id===ui.selected)
 if(!t){clearPick();return}
 let text=''
 if(!t.level)text=t.charges+(t.kind==='tape'?(t.charges===1?' trip':' trips'):'')+' left · '+(t.reset>0||t.arm>0?'Ready in '+Math.ceil(secs(Math.max(t.reset,t.arm)))+'s':'Armed')+(t.kind==='mine'&&t.optical?' · Optical':'')
 else if(t.kind==='reel')text=branchInfo(t)
 else{
  const short=t.powered&&t.flow+.01<t.demand
  const feed=t.powered?(short?'Shared ':'Wired ')+rate(t.flow)+(short?' / '+rate(t.demand):'')+'/s':'Off grid'
  text=feed+' · '+Math.floor(t.charge)+' / '+t.cap+' cells'
  if(t.shot){
   text+='<br>'+readiness(t)+' · '+t.shot+' cells/shot<br>'+(t.sustain*.8).toFixed(2)+' sustained shots/s · '+t.range+' reach'
   if(short)text+='<br>Low supply · split the load or add a battery.'
   if(t.pack)text+=' · '+t.pack+' jump cells'
  }
 }
 const reading=$('reading')
 if(reading.dataset.last!==text){
  reading.dataset.last=text
  reading.innerHTML='<strong>'+text+'</strong>'
 }
}
function showPanel(k,html){
 clearPick();panel=k;overlay.innerHTML=html;overlay.className='window '+(k==='end'?'':'center');overlay.hidden=false
}
function hidePanel(){panel='';overlay.hidden=true;hideTip();update()}
function workshop(){
 const y=overlay.scrollTop
 let html=close+'<h2>Workshop upgrades</h2>Every purchase uses this shift’s scrap.'
 let i=0
 for(const [k,m] of Object.entries(GLOBALS)){
  if(i===0||i===3)html+='<h3>'+(i?'Machines & power':'New consumables')+'</h3>'
  i++
  html+=s.globals[k]?'<div class="owned">✓ '+m.name+' fitted</div>':btn('global-'+k,money(m.cost)+'<b>'+m.name+'</b><span>'+units(m.desc)+'</span>','option')
 }
 showPanel('work',html);overlay.scrollTop=y
}
function pause(value=!paused){
 if(done())return
 paused=value;acc=0;last=performance.now()
 if(paused){
  showPanel('pause','<h2>Shift paused</h2><p>Keep Pip’s parts safe. Place tools on mats and traps on the conveyor. Tap a machine to inspect, modify or sell it. Yellow cells recharge on their own. Reel bots link to the fuse for a faster refill.</p><p>Space pauses · Esc cancels · M toggles sound. Arrows move the cursor, Shift fine-tunes, Enter selects.</p><div class="row">'+btn('resume','Resume','go')+btn('restart','Restart shift')+'</div>')
  save()
 }else hidePanel()
 update()
}
function finish(){
 const won=s.phase==='won'
 const stats=s.stats
 showPanel('end','<h2>'+(won?'Pip is awake!':'Workshop stripped')+'</h2><p>'+(won?'The inspector stamped its own rejection slip. Your little sidekick is back on the bench.':'Shipment '+s.wave+' took the last part from Pip. '+Object.entries(s.report.escaped).map(([k,n])=>n+' × '+BOTS[k].name).join(', ')+' got through.')+'</p><p>'+stats.kills+' stopped · '+stats.leaks+' escaped<br>'+stats.bounty+' scrap recovered · '+stats.missed+' lost</p><div class="row">'+btn('fresh','New shift','go')+btn('close','View floor')+'</div>')
}
function reset(){
 s=create();warning=false;paused=false;speed=1;acc=0;endAt=0;clearEffects();clearPick();hidePanel();update(true);save()
}
function act(e){
 const b=e.target.closest('button')
 if(!b)return
 const a=b.dataset.do,id=ui.selected
 if(a==='close'){clearPick();hidePanel();return}
 if(a==='resume')pause(false)
 if(a==='restart')showPanel('confirm','<h2>Restart this shift?</h2><p>Your machines, upgrades and shipment progress will be cleared.</p><div class="row">'+btn('resume','Keep playing','go')+btn('fresh','Restart')+'</div>')
 if(a==='fresh')reset()
 if(a==='priority'||a==='sell')send({type:a,id})
 if(a==='a'||a==='b')send({type:'upgrade',id,branch:a})
 if(a.startsWith('global-')){
  const kind=a.slice(7),v=preview(s,{type:'global',kind})
  if(v.ok)send({type:'global',kind})
  else{b.querySelector('span').textContent=v.reason+' · '+units(GLOBALS[kind].desc)}
 }
}
overlay.onclick=inspect.onclick=act
$('work').onclick=()=>{if(!done()&&!paused)panel==='work'?hidePanel():workshop()}
$('pause').onclick=()=>done()?finish():pause()
$('launch').onclick=()=>{
 if(done()){reset();return}
 if(paused||s.phase==='live'){pause();return}
 if(panel)hidePanel()
 send({type:'start'})
}
$('speed').onclick=()=>{speed=speed===4?1:speed*2;update();save()}
$('sound').onclick=()=>{muted=!muted;audio(!muted);update();save()}
for(const ev of ['pointerdown','keydown'])window.addEventListener(ev,()=>audio(!muted),{once:true,capture:true})
function point(e){
 const r=board.getBoundingClientRect()
 return {x:(e.clientX-r.left)*1200/r.width,y:(e.clientY-r.top)*800/r.height}
}
function hit(){
 const {x,y}=ui.pos
 if(ui.kind){
  if(ui.kind==='laser'&&!ui.origin){ui.origin=ui.pos;return}
  const a=aim(ui);ui.origin=null;send(a);return
 }
 const list=[...s.towers,...s.traps].map(t=>[t,Math.min(dist(x,y,t.x,t.y),dist(x,y,t.x,t.y-(t.level?22:0)))])
 const t=list.sort((a,b)=>a[1]-b[1]).find(([t,d])=>d<=(t.level?31:22))?.[0]
 if(t){select(t.id);return}
 clearPick()
 const e=s.enemies.find(u=>dist(x,y,u.x,u.y-9)<30)
 if(e)notice(BOTS[e.kind].name+' · '+Math.ceil(e.hp)+' / '+e.max+' hull · '+units(BOTS[e.kind].desc))
 else if(dist(x,y,...FUSE)<40)notice('Mains · '+rate(s.towers.reduce((n,t)=>n+t.flow,0))+' / '+rate(s.globals.fuse?26:15)+' cells/s. Connect a reel within 265 px.')
 else if(dist(x,y,1040,685)<65)notice('Pip · Each escape costs parts and scrap. Stop the inspector to wake Pip.')
 else{
  const lead=wireAt(s.towers,ui.pos)
  if(lead)select(lead.id)
 }
}
board.oncontextmenu=e=>{e.preventDefault();clearPick();update()}
board.onpointermove=e=>{if(pointer===null||pointer===e.pointerId){ui.pos=point(e);ui.keyboard=false;$('note').classList.toggle('high',ui.pos.y>635)}}
board.onpointerleave=()=>{if(pointer===null&&!ui.keyboard)ui.pos=null}
board.onpointerdown=e=>{
 if(e.button!==0||pointer!==null||paused||done())return
 if(panel){hidePanel();return}
 board.setPointerCapture(e.pointerId);pointer=e.pointerId
 ui.keyboard=false;ui.pos=point(e)
 if(ui.kind==='laser')ui.origin=ui.pos
 $('note').hidden=true
}
board.onpointerup=e=>{
 if(e.pointerId!==pointer)return
 pointer=null;ui.pos=point(e)
 if(ui.pos.x<0||ui.pos.x>1200||ui.pos.y<0||ui.pos.y>800){ui.origin=ui.pos=null;return}
 hit();update()
}
board.onpointercancel=()=>{pointer=null;ui.origin=null}
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 const k=e.key.toLowerCase()
 if(k==='escape'){
  if(paused)pause(false)
  else if(panel)hidePanel()
  else if(ui.selected||ui.kind){clearPick();update()}
  else pause()
 }else if(k===' '){e.preventDefault();if(!e.repeat)pause()}
 else if(k==='m')$('sound').click()
 else if(!panel&&!paused&&!done()){
  if(keys.includes(k)&&k.length===1){ui.keyboard=true;ui.pos??={x:353,y:535};choose(Object.keys(ITEMS)[keys.indexOf(k)]);board.focus({preventScroll:true})}
  else if(k.startsWith('arrow')){
   e.preventDefault();ui.keyboard=true;board.focus({preventScroll:true})
   const n=e.shiftKey?1:12,p=ui.pos||{x:353,y:535}
   ui.pos={x:Math.min(1200,Math.max(0,p.x+n*((k==='arrowright')-(k==='arrowleft')))),y:Math.min(800,Math.max(0,p.y+n*((k==='arrowdown')-(k==='arrowup'))))}
  }else if(k==='enter'&&document.activeElement===board&&ui.pos){e.preventDefault();hit();update()}
 }
})
function suspend(){if(s.phase==='live'&&!paused)pause(true);save()}
window.addEventListener('blur',suspend)
window.addEventListener('pagehide',suspend)
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend()})
function frame(ms){
 const dt=Math.max(0,Math.min(.25,(ms-last)/1000))
 last=ms
 if(!paused&&panel!=='work'){
  now+=dt
  if(s.phase==='live'){
   acc+=dt*hz*speed
   while(acc>=1&&s.phase==='live'){
    step(s);acc--
    if(!warning&&s.enemies.some(e=>e.left<320)){s.events.push({type:'warning'});warning=true}
    if(s.phase!=='live'){
     clearPick();warning=false;acc=0
     if(done()){endAt=now+(s.phase==='won'?3:1.6);s.events.push({type:s.phase})}
     else{
      const r=s.report
      notice((r.leaks?'Lost '+r.parts+' parts to '+Object.keys(r.escaped).map(k=>BOTS[k].name).join(', ')+' · '+r.missed+' unclaimed':'Clean delivery')+'   ·   +'+r.bounty+' bounty   +'+INCOME+' allowance',6)
     }
     save();break
    }
   }
   if(s.tick-lastSaved>=32)save()
   update()
  }
 }
 if(endAt&&now>=endAt){endAt=0;finish()}
 if(ms>noticeEnd)$('note').hidden=true
 sound(s,paused||!!panel);paint(s,ui,now);s.events.length=0
 requestAnimationFrame(frame)
}
await ready
load();stock();update(true)
if(paused)pause(true)
if(done())finish()
last=performance.now();requestAnimationFrame(frame)

