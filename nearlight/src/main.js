import {TRACKS,createAudioEngine} from './audio.js';
import {createSpaceScene} from './space.js';
import {createChart} from './charts.js';
import {createHitFeedback} from './hit-feedback.js';
import {menuView,playView,pauseView,resultView} from './ui-views.js';
const app=document.querySelector('#app'), canvas=document.querySelector('#space');
const scene=createSpaceScene(canvas), audio=createAudioEngine(), feedback=createHitFeedback();
const defaults={music:.7,sfx:.75,offset:0};
function load(k,f){try{return {...f,...JSON.parse(localStorage.getItem(k)||'{}')}}catch{return {...f}}}
let settings=load('nearlight.settings.v1',defaults),records=Object.fromEntries(Object.entries(load('nearlight.records.v1',{})).filter(([,v])=>Number.isSafeInteger(v)&&v>=0));
const chartStats=TRACKS.map(t=>{const chart=createChart(t);return {chordCount:chart.filter(n=>n.lanes.length>1).length,chords:chart.length?chart.filter(n=>n.lanes.length>1).length/chart.length*100:0,pace:chart.length/t.duration}});
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
let wrongTaps=[],resuming=false,selected=0,mode='menu',notes=[],track,score=0,combo=0,bestCombo=0,hits=0,total=0,health=100,judgment='',judgeUntil=0,impulse=0,held=new Map(),lastFrame=performance.now(),paused=false,starting=false;
const letters=['A','S','D','F','G','H'];
const visibleLanes=count=>Array.from({length:count},(_,i)=>({id:count===4?i+1:i,letter:letters[i],code:`Key${letters[i]}`,number:`Digit${i+1}`}));
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function menu(){audio.stop(); mode='menu';paused=false;held.clear();feedback.reset();renderMenu();app.querySelector(`[data-route="${selected}"]`).focus()}
function renderMenu(){app.innerHTML=menuView({tracks:TRACKS,selected,records,settings,chartStats});
 app.querySelectorAll('[data-route]').forEach(b=>b.onclick=()=>selectRoute(+b.dataset.route)); app.querySelector('#launch').onclick=start;
 app.querySelectorAll('[data-setting]').forEach(el=>el.oninput=()=>{settings[el.dataset.setting]=+el.value;el.nextElementSibling.textContent=el.dataset.setting==='offset'?`${el.value} ms`:`${Math.round(el.value*100)}%`;audio.setVolume(settings.music,settings.sfx);save('nearlight.settings.v1',settings)});
}
function selectRoute(index){
 const settingsOpen=app.querySelector('.settings')?.open;
 const positions=[...app.querySelectorAll('*')].filter(el=>el.scrollHeight>el.clientHeight).map(el=>({key:el.id?'#'+el.id:el.className&&'.'+String(el.className).trim().split(/\s+/).join('.'),top:el.scrollTop,left:el.scrollLeft}));
 const pageX=scrollX,pageY=scrollY;
 selected=index;audio.playUI();renderMenu();
 if(app.querySelector('.settings'))app.querySelector('.settings').open=settingsOpen;
 app.querySelector(`[data-route="${selected}"]`).focus({preventScroll:true});
 for(const position of positions)if(position.key){const el=app.querySelector(position.key);if(el){el.scrollTop=position.top;el.scrollLeft=position.left}}
 scrollTo(pageX,pageY);
}
async function start(){if(starting)return;starting=true;audio.stop();track=TRACKS[selected];notes=createChart(track).map(n=>({...n,lanes:[...n.lanes],judged:n.lanes.map(()=>false)}));score=combo=bestCombo=hits=total=0;health=100;held.clear();feedback.reset();wrongTaps=[];judgment='';judgeUntil=0;impulse=0;paused=false;mode='loading';app.innerHTML='<div class="loading">PREPARING FLIGHT <span>✦</span></div>';try{audio.setVolume(settings.music,settings.sfx);await audio.unlock();await audio.prepare(track);await audio.start(track,-4*track.beat);mode='play';renderPlay()}catch(e){console.error(e);audio.stop();mode='menu';renderMenu();app.querySelector('#launch').insertAdjacentHTML('afterend',`<div class="error" role="alert" tabindex="-1">${esc(track.title)} could not start: ${esc(e.message)}. Choose Fly to retry.</div>`);app.querySelector('.error').focus()}finally{starting=false}}
function renderPlay(){app.innerHTML=playView(track,visibleLanes(track.lanes));app.querySelector('#pause').onclick=pause;app.querySelectorAll('[data-lane]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press(`pointer${e.pointerId}`,+b.dataset.lane)};b.onpointerup=b.onpointercancel=e=>release(`pointer${e.pointerId}`)});resize()}
function pause(){if(mode!=='play'||paused)return;audio.pause();paused=true;held.clear();feedback.reset();app.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'));app.querySelectorAll('.hud,.touch-lanes').forEach(el=>el.inert=true);app.insertAdjacentHTML('beforeend',pauseView(track));document.querySelector('#resume').onclick=resume;document.querySelector('#retry').onclick=start;document.querySelector('#menu').onclick=menu;document.querySelector('#resume').focus()}
async function resume(){if(!paused||resuming)return;resuming=true;let overlay=document.querySelector('.overlay');overlay.innerHTML='<div class="countdown">3</div>';for(let i=3;i>0;i--){overlay.firstChild.textContent=i;audio.playUI();await new Promise(r=>setTimeout(r,track.beat*1000));if(mode!=='play'||!paused){resuming=false;return}}await audio.resume();paused=false;resuming=false;overlay.remove();app.querySelectorAll('.hud,.touch-lanes').forEach(el=>el.inert=false);document.querySelector('#pause')?.focus()}
function finish(failed=false){if(mode!=='play')return;audio.stop();mode='results';held.clear();const accuracy=total?Math.round(hits/total*100):0;if(records[track.id]===undefined||score>records[track.id]){records[track.id]=score;save('nearlight.records.v1',records)} feedback.reset();app.innerHTML=resultView({track,failed,score,accuracy,bestCombo,records});document.querySelector('#retry').onclick=start;document.querySelector('#menu').onclick=menu;document.querySelector('#retry').focus()}
function hit(lane){if(mode!=='play'||paused)return;const now=audio.getTime()-settings.offset/1000;let best=null,delta=.155;for(const note of notes){const d=Math.abs(note.time-now);if(d>delta)continue;const ix=note.lanes.findIndex((l,i)=>l===lane&&!note.judged[i]);if(ix!==-1){best=[note,ix];delta=d}}if(!best){wrongTaps=wrongTaps.filter(t=>now-t<1.5);wrongTaps.push(now);judgment=wrongTaps.length>=3?'OVERLOAD':'OFF BEAT';judgeUntil=performance.now()+500;feedback.press(lane,judgment);if(wrongTaps.length>=3){health-=8;combo=0;audio.playMiss()}return}best[0].judged[best[1]]=true;total++;hits++;combo++;bestCombo=Math.max(combo,bestCombo);health=Math.min(100,health+1.25);const grade=delta<.055?'PERFECT':delta<.105?'GREAT':'GOOD';score+=grade==='PERFECT'?1000:grade==='GREAT'?750:500;judgment=grade;judgeUntil=performance.now()+550;impulse=1;
 // The signed error uses exactly the adjusted audio time that selected the note.
 // Each lane contact keeps its own delta, including opposite sides of a chord.
 const errorMs=(now-best[0].time)*1000;
 feedback.press(lane,grade,errorMs,best[0].time);audio.playHit(lane,grade.toLowerCase());}
function miss(lane){feedback.miss(lane);total++;combo=0;health-=6;judgment='MISS';judgeUntil=performance.now()+500;audio.playMiss()}
function resize(){let d=Math.min(devicePixelRatio||1,2);scene.resize(innerWidth,innerHeight,d);const c=document.querySelector('#highway');if(c){c.width=innerWidth*d;c.height=innerHeight*d;c.style.width=innerWidth+'px';c.style.height=innerHeight+'px'}}
function draw(now){requestAnimationFrame(draw);const dt=Math.min(.1,(now-lastFrame)/1000);lastFrame=now;impulse=Math.max(0,impulse-dt*2);const t=mode==='play'?audio.getTime():now/1000, tr=mode==='play'?track:TRACKS[selected];scene.render({time:t,beat:t/tr.beat,energy:mode==='play'?audio.getEnergy():.25,progress:Math.max(0,t/tr.duration),theme:tr.theme,impulse,paused,mode:mode==='play'?'play':'menu'});if(mode!=='play')return;const c=document.querySelector('#highway');if(!c)return;const ctx=c.getContext('2d'),d=c.width/innerWidth,w=innerWidth,h=innerHeight;ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);const top=h*.28,cx=w*.5;
 if(!paused){for(const note of notes)for(let i=0;i<note.lanes.length;i++)if(!note.judged[i]&&t-settings.offset/1000>note.time+.155){note.judged[i]=true;miss(note.lanes[i])}if(health<=0){finish(true);return}if(t>=track.duration){finish();return}}
 feedback.render(ctx,{w,h,now,time:t-settings.offset/1000,lanes:visibleLanes(track.lanes),notes,beat:track.beat});
 document.querySelector('#score').textContent=String(score).padStart(6,'0');document.querySelector('#health').style.width=health+'%';document.querySelector('#feedback').textContent=combo>1?String(combo):'';document.querySelector('#progress').style.width=Math.max(0,Math.min(100,t/track.duration*100))+'%';
}
function press(source,lane){if(held.has(source))return;const alreadyHeld=[...held.values()].includes(lane);held.set(source,lane);if(!alreadyHeld){app.querySelector(`[data-lane="${lane}"]`)?.classList.add('pressed');hit(lane)}}
function release(source){const lane=held.get(source);held.delete(source);if(lane!==undefined&&![...held.values()].includes(lane)){app.querySelector(`[data-lane="${lane}"]`)?.classList.remove('pressed');feedback.release(lane)}}
window.addEventListener('keydown',e=>{if(mode==='menu'&&document.activeElement?.matches('[data-route]')&&e.key==='Enter'){e.preventDefault();start();return}if(mode==='menu'&&document.activeElement?.matches('[data-route]')&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();selectRoute((selected+(e.key==='ArrowDown'?1:TRACKS.length-1))%TRACKS.length);return}if(e.key==='Escape'){e.preventDefault();if(mode==='play'){paused?resume():pause()}return}if(mode!=='play'||paused||e.repeat)return;const lane=visibleLanes(track.lanes).find(l=>l.code===e.code||l.number===e.code)?.id;if(lane===undefined||held.has(e.code))return;e.preventDefault();press(e.code,lane)});window.addEventListener('keyup',e=>release(e.code));window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});window.addEventListener('resize',resize);audio.setVolume(settings.music,settings.sfx);menu();resize();requestAnimationFrame(draw);




