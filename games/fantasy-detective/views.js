import {areas,spots} from './world.js'
import {cast,label,notes,questions,has,tip,routeLabels,prompt} from './case.js'
export const btn=(act,text,cls='')=>`<button data-do="${act}" class="${cls}">${text}</button>`
const key=k=>`<kbd>${k}</kbd>`
const sceneIds=['test','clean','scour','dawn']
const portrait=(id,m='neutral')=>`<canvas width="80" height="80" class="face" data-face="${id}" data-mood="${m}"></canvas>`
const art=id=>cast[id]?portrait(id):sceneIds.includes(id)?`<canvas width="320" height="128" class="scene" data-still="${id}"></canvas>`:`<canvas width="80" height="80" data-prop="${id}"></canvas>`
const page=(title,body,close='Back')=>`<div class="shade"><section class="sheet paper"><header><h2>${title}</h2>${close?btn('back',close):''}</header>${body}</section></div>`
const sound=s=>btn('sound',s.muted?'Sound off':'Sound on','frame sound')
export const cover=s=>`<div class="cover"><section><div class="meta">A Brindleford mystery</div><h1>The Wisp’s <em>Toll</em></h1>${btn('begin','Begin investigation','brass')}</section>${sound(s)}</div>`
export const hud=(area,s)=>`<div class="hud"><div class="place frame">${areas[area].name}</div><nav class="frame">${btn('book',key('N')+'Notebook')}${btn('map',key('M')+'Map')}${btn('pause',key('Esc')+'Pause')}</nav></div>`
export const intro=()=>`<div class="intro frame"><p id="subtitle"></p>${btn('skip','Skip')}</div>`
export const pause=(s,confirm)=>`<div class="shade"><section class="frame pause"><header><h2>${confirm?'Start a new case?':'Investigation paused'}</h2>${confirm?'':sound(s)}</header>${confirm?`<p>This replaces your current investigation and all its notes on this browser.</p><div class="actions">${btn('pause','Keep this case','brass')}${btn('new','Replace case')}</div>`:
`<p>Click a place or person to walk over. Move with WASD or the arrow keys. Use E nearby and Q to cycle targets. Hold Shift to run.</p>
<p>N opens your notebook. Show an entry while talking. M opens the valley map. Return instantly to places you’ve visited.</p>
<p>Use Tab and Enter to choose. Esc backs out or pauses. Sound toggles with V. Progress saves here automatically.</p>
<div class="actions">${btn('resume','Resume','brass')}${btn('reset','New case','plain leave')}</div>`}</section></div>`

function dialog(id,text,mood,actions,prior='',subtitle=''){
 return `<div class="dialog frame">${cast[id]?portrait(id,mood):art(notes[id]?.icon||(id==='rack'?'roll':'book'))}<article><header><h2>${label(id)}</h2><small>${subtitle||cast[id]?.[1]||areas[spots[id].area].name}</small></header>${prior?`<div class="prior">${prior}</div>`:''}<p>${text}</p><div class="actions">${actions}</div></article></div>`
}
export function exchange(s){
 const {id,response:r,act}=s
 let actions=r.next.map(([a,t])=>btn('ask:'+a,t)).join('')
 if(r.movie==='clean'&&s.sample)actions+=btn('ask:box','Test the sealed box','brass')
 if(act&&cast[id])actions+=btn('again','Ask again','plain')
 if(s.notes.length&&s.stage!=='after')actions+=btn('book',key('N')+(cast[id]?'Present evidence':'Notebook'),'brass')
 if(spots[id].area==='gate'&&s.stage!=='after'&&has(s,'test'))actions+=btn('case',s.route.length?'Resume reconstruction':'Reconstruct')
 actions+=btn('street','Leave','leave plain')
 const prior=r.movie?notes[r.movie].title:prompt(act)
 return dialog(id,r.text,r.emotion,actions,prior)
}
export function film(s){
 return `<div class="shade"><section class="frame film"><header><h2>${notes[s.film].title}</h2>${btn('back','Leave')}</header><canvas id="cinema" width="320" height="128"></canvas><p id="subtitle"></p><div class="actions">${btn('replay','Replay')}${btn('finish',s.time>=8?'Continue':'Skip to observation','brass leave')}</div></section></div>`
}
const source=n=>label(n.source)+' · '+areas[spots[n.source].area].name
const contains=(text,q)=>text.toLowerCase().includes(q)
const matches=(n,q)=>contains(n.title+' '+source(n)+' '+n.body,q)
function historyFor(s,n){
 return s.transcript.filter(r=>r.id===n.source).map(r=>({
   prompt:r.prompt,text:r.text.replace(n.body,'').trim()
 })).filter(r=>r.text)
}
export function entries(s){
 const q=s.query.trim().toLowerCase()
 const results=[...s.notes].reverse().filter(k=>matches(notes[k],q))
 // A question can lead to useful testimony without creating another exhibit.
 // Index those lines once per speaker, alongside their original account.
 if(q)for(const k of s.notes){
   const n=notes[k]
   if(results.some(id=>notes[id].source===n.source))continue
   if(historyFor(s,n).some(r=>contains((r.prompt||'')+' '+r.text,q)))results.push(k)
 }
 return results.map(k=>btn('pick:'+k,notes[k].title+'<small>'+source(notes[k])+'</small>',s.focusNote===k?'selected':'')).join('')||'<p>No matching entries.</p>'
}
function detail(s,proof){
 const n=notes[s.focusNote]
 if(!n)return '<p>Observations and testimony will appear here as you investigate.</p>'
 const history=historyFor(s,n)
 const q=s.query.trim().toLowerCase()
 const found=q&&!matches(n,q)&&history.some(r=>contains((r.prompt||'')+' '+r.text,q))
 const show=s.origin==='talk'&&cast[s.id]&&s.stage!=='after'
 const actions=(proof?btn('submit:'+s.focusNote,'Submit this entry','ink'):show?btn('present:'+s.focusNote,'Show to '+label(s.id),'ink'):'')+
 (sceneIds.includes(n.icon)?btn('watch:'+n.icon,'Replay scene'):'')
 return art(n.icon)+`<div class="meta">${source(n)}</div><h2>${n.title}</h2><p>${n.body}</p><div class="actions">${actions}</div>`+
 (history.length?`<details ${found?'open':''}><summary>More from ${label(n.source)}</summary>${history.map(r=>`<p>${r.prompt?`<b>${r.prompt}</b>\n`:''}${r.text}</p>`).join('')}</details>`:'')
}
export const question=s=>questions.find(q=>!s.proved[q.id])
const objection=s=>s.objection?`<div role="alert" class="objection">${s.objection}</div>`:''
export function book(s,proof=false){
 const title=proof?question(s).title:s.origin==='talk'&&cast[s.id]&&s.stage!=='after'?'With '+label(s.id):'Inspector’s notebook'
 const help=s.stage==='after'?'':s.hint?`<div class="notehint">${tip(s)[s.hint-1]} ${s.hint===1?btn('hint','Stronger hint'):''}${btn('hide','Put away')}</div>`:btn('hint','Ask for a nudge')
 return page(title,(proof?objection(s):'')+`<div class="spread"><section class="index"><input type="search" aria-label="Search notes" placeholder="Search notes"><div class="entries">${entries(s)}</div></section><article class="detail">${detail(s,proof)}</article></div><footer>${proof?btn('street','Return to street'):help}${proof?btn('review','Review route'):s.origin==='street'?btn('map','Valley map'):''}</footer>`,proof?'Review':'Close')
}

const coords={market:[27,78],gate:[49,53],watch:[27,44],clinic:[12,60],dye:[46,88],mill:[73,79],kilns:[71,34],reed:[87,13],bell:[42,12]}
function chart(s,area,route){
 let trees=''
 for(let i=0;i<190;i++){
   const x=(i*373)%985,y=((i*43+i*i*71)%440)
   if(y>x*.26+50&&y>65&&x<800)continue
   trees+=`<path d="M${x} ${y}l-9 13h5l-8 9h10v6h4v-6h10l-8-9h5Z"/>`
 }
 return `<div class="map"><svg viewBox="0 0 1000 500" preserveAspectRatio="none">
 <g fill="#638063" stroke="#28493b" opacity=".45">${trees}</g>
 <path d="M-50 47Q240 60 510 244T1050 473" fill="none" stroke="#508e89" stroke-width="42" opacity=".7"/>
 <path d="M-50 47Q240 60 510 244T1050 473" fill="none" stroke="#f3e8b3" stroke-width="2" stroke-dasharray="30 17 10 5"/>
 <path d="M120 300L270 220 490 265 460 440 270 390 120 300 M270 220V390L490 265 730 395 460 440M490 265L615 207 710 170 870 65M615 207L420 60" fill="none" stroke="#896240" stroke-width="6" stroke-dasharray="11 7"/>
 ${route?`<polyline stroke="#963c26" stroke-width="7" stroke-linecap="round" fill="none" points="${s.route.map(k=>coords[k][0]*10+','+coords[k][1]*5).join(' ')}"/>`:''}
 <g transform="translate(90 425)" fill="#835b32"><path d="M0 -43L7 -7 33 0 7 7 0 34 -7 7 -33 0 -7 -7Z"/><circle r="8" fill="#fee6ad"/><text y="-50" text-anchor="middle" font-size="26">N</text></g></svg>
 ${Object.entries(coords).map(([id,[x,y]])=>{
  const active=s.route.indexOf(id)
  return `<button style="left:${x}%;top:${y}%" class="${route?(active>=0?'linked':''):(id===area?'here ':'')+(s.visited.includes(id)?'known':'')}" data-do="${route?'link':'travel'}:${id}" ${route&&active>=0?'disabled':''}>${route&&active>=0?(active+1)+' · ':''}${areas[id].name}</button>`
 }).join('')}</div>`
}
export const mapView=(s,area)=>page('Brindleford & the valley',chart(s,area,false)+`<footer><small>◆ You are here · Choose a place to walk there. Underlined places allow a quick return.</small>${btn('book','Notebook')}</footer>`,'Close')
// The hearing contains only testimony the player personally submitted.
function statement(s,route){
 const {method,guard}=s.proved
 const evidence=questions.filter(q=>!q.choices&&s.proved[q.id]).map(q=>{
   const n=notes[s.proved[q.id]]
   return `<details><summary>${n.title}<small>${source(n)}</small></summary><p>${n.body}</p></details>`
 }).join('')
 return `<section class="scroll statement"><h3>${route}</h3>
   ${guard?portrait(guard):''}
   ${method?`<p>${questions.find(q=>q.id==='method').choices[method]}</p>`:''}
   ${guard?`<p><b>${label(guard)}</b> operated the drive.</p>`:''}
   ${evidence}</section>`
}
export function hearing(s){
 const q=question(s),summary=s.route.map(k=>areas[k].name).join(' → ')
 if(s.view==='review'||!q){
  return page('The public hearing',statement(s,summary)+objection(s)+`<footer>${btn('street','Return to street')}${q?btn('case','Continue','ink'):has(s,'challenge')?btn('close','Give your verdict','ink'):`<p>Put the contradiction to the officer at the basin before you give your verdict.</p>`}</footer>`,'')
 }
 if(s.route.length<4)return page(routeLabels[s.route.length],objection(s)+chart(s,null,true)+`<footer><small>${summary||'Trace the cart’s journey in order.'}</small>${btn('book','Check notebook')}</footer>`,'Return to street')
 if(!q.choices)return book(s,true)
 return page(q.title,`<div class="choice">${Object.entries(q.choices).map(([id,title])=>btn('answer:'+id,(cast[id]?portrait(id):'')+title)).join('')}</div>`+objection(s)+`<footer>${btn('review','Review route')}${btn('book','Check notebook')}</footer>`,'Return to street')
}

export function conclusion(s){
 const fund=s.relief==='fund'
 const sequence=[
 ['hero','angry','Break the seals. Open every roller with Tava’s gauge. Hold the next cart on the far bank.','The dye yard · sundown'],
 ['corporal','surprised','Twelve false ends. Twelve packets. Kit, run up to the tollhouse. Tell them the next wagon is evidence, whoever comes to claim it.'],
 ['sella','worried','Eighty crowns. Enough to keep my father in his house. All I had to do was spoil five minutes of water and sign the book. I told myself they were taking it to the sick.'],
 ['rill','angry','You’ve seized my stock. Shall I call in the debt on the clinic too? There are thirty beds in that house. Ask your watch how many they can afford.'],
 ['nurse','worried','Her carriage is already at the bridge. If we freeze the accounts tonight we lose the night ward. There’s the emergency purse, but that’s the market roof for another winter.'],
 ['nurse',fund?'happy':'worried',fund?'I’ll send my porters to patch the awnings. You’ve bought us a month. Long enough to put the ward in the hands of the guilds.':'We’ll take the night beds to the guildhall. Keep the market roof sound. We’ll need every stall’s subscription come spring.'],
 ['hero','neutral','Rill fled before the warrant reached her. At dawn her lenders found the list of cancelled debts nailed to the watchhouse. By noon the guilds held her warehouses and the watch held the carter.','Seven days later'],
 ['corporal','happy','Venn surrendered her chain and awaits trial. Bram’s on sweeping duty for taking honey. I lost a stripe. Daro got a proper night pass, though. Look up, Inspector.'],
 ['pip','happy','Two chains and a safety loop. Won’t need any powder this time. Count the stars. One for each second I held it.','Market square · one week later']
 ]
 const [id,m,text,sub]=sequence[s.end]
 const actions=s.end===4?btn('fund','Spend the emergency purse','brass')+btn('guild','Save it for the market roof'):s.end===sequence.length-1?btn('after','Walk the town','brass')+btn('reset','New case'):btn('next','Continue','brass')
 return `<div class="ending">${dialog(id,text,m,actions,'',sub)}</div>`
}
