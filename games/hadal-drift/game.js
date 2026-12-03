(() => {
  const ui=id=>document.getElementById(id);
  const icons={
    sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>', resume:'<path d="m7 4 13 8-13 8z"/>',
    log:'<path d="M6 4h13v16H6zM4 8h4m-4 4h4m-4 4h4m3-8h5m-5 4h5"/>',
    radar:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7"/><circle cx="12" cy="12" r="1"/>',
    shield:'<path d="m12 3 8 3v5c0 5-4 8-8 10-4-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
    keys:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9h1m3 0h1m3 0h1m3 0h.1M6 12h1m3 0h1m3 0h1m3 0h.1M8 15h8"/>',
    crate:'<path d="m4 8 8-4 8 4v10l-8 3-8-3zM4 8l8 4 8-4m-8 4v9M8 6l8 4"/>',
    wave:'<path d="M2 8q3-4 7 0t7 0 6 0M2 13q3-4 7 0t7 0 6 0M4 18q3-4 7 0t8 0"/>',
    launch:'<path d="m6 15 11-11m-8 0h8v8M4 13l-2 2m4 1-3 3m6-1-2 2"/>'
  };
  const icon=n=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[n]+'</svg>';
  document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
  const read=(k,def)=>{try{return localStorage.getItem('hadal-drift.'+k)??def;}catch{return def;}};
  const write=(k,v)=>{try{localStorage.setItem('hadal-drift.'+k,v);}catch{}};
  let best=Number(read('best',0))||0, sound=read('audio','on')==='on', audio;
  const tones={turbine:[265,.18,'triangle'],hunt:[810,.48,'sine'],specimen:[1000,.18,'sine'],research:[1180,.45,'triangle'],super:[735,.7,'triangle'],flip:[95,.048,'triangle'],launch:[188,.24,'sine'],pop:[350,.14,'sine'],sling:[165,.095,'triangle'],target:[550,.16,'triangle'],lane:[720,.17,'sine'],orbit:[420,.29,'sine'],drain:[105,.34,'triangle'],complete:[870,.3,'sine'],multi:[990,.5,'triangle'],nudge:[65,.1,'triangle'],tilt:[75,.28,'sawtooth']};
  function enableAudio(){if(!sound)return;try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{});}catch{}}
  function tone(name,i=0){
    if(!sound||!audio||audio.state!=='running'||!tones[name])return;
    const [f,d,type]=tones[name],osc=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    osc.type=type;osc.frequency.setValueAtTime(f*(1+(Number(i)||0)*.13),now);
    osc.frequency.exponentialRampToValueAtTime(f*(name==='launch'||name==='orbit'?2:.6),now+d);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.055,now+.006);
    gain.gain.exponentialRampToValueAtTime(.0001,now+d);osc.connect(gain);gain.connect(audio.destination);osc.start(now);osc.stop(now+d+.01);
  }
  const game=new Hadal.Table((name,data)=>{
    if(name==='score')HadalView.fx(data);
    else if(name==='message')ui('announcer').textContent=data;
    else if(name==='over'){ui('announcer').textContent='Dive complete. Final score '+game.score;update();ui('overlayAction').focus({preventScroll:true});}
    else tone(name,data);
  });
  const held=[new Set(),new Set()];
  let launchOwner=null, guidePaused=false;
  function showGuide(open) {
    ui('rules').hidden=!open;
    ui('guideBtn').setAttribute('aria-expanded',String(open));
    ui('guideBtn').lastElementChild.textContent=open?'−':'＋';
  }
  function closeGuide(){
    showGuide(false);
    if(guidePaused){
      guidePaused=false;
      pause(false);
      if (matchMedia('(max-width:580px)').matches) ui('field').scrollIntoView({block:'center'});
    }
  }
  function flip(side,id,down){if(down)held[side].add(id);else held[side].delete(id);game.flip(side,held[side].size>0);}
  function clearInput(){held.forEach((s,i)=>{s.clear();game.flip(i,false);});game.charging=false;game.charge=0;launchOwner=null;}
  function launchDown(owner){if(launchOwner!==null||game.paused||game.state!=='ready')return;showGuide(false);enableAudio();launchOwner=owner;game.pressLaunch();}
  function launchUp(owner){if(launchOwner!==owner)return;game.releaseLaunch();launchOwner=null;update();}
  function pause(force){
    if(game.state==='over')return;
    game.paused=force??!game.paused;
    if(!game.paused){guidePaused=false;showGuide(false);}
    clearInput();update();
    if(game.paused)ui('overlayAction').focus({preventScroll:true});else ui(game.state==='ready'?'launch':'field').focus({preventScroll:true});
  }
  function toggleAudio(){sound=!sound;write('audio',sound?'on':'off');if(sound){enableAudio();tone('lane');}updateAudio();}
  function updateAudio(){ui('audioText').textContent='Sound '+(sound?'on':'off');ui('sound').querySelector('.icon').innerHTML=icon(sound?'sound':'mute');ui('sound').setAttribute('aria-pressed',String(sound));}
  ui('sound').onclick=e=>{
    toggleAudio();
    if(e.detail&&!game.paused&&game.state!=='over')ui(game.state==='ready'?'launch':'field').focus({preventScroll:true});
  };
  ui('pause').onclick=()=>pause();
  ui('overlayAction').onclick=()=>{
    if(game.paused){pause(false);return;}
    clearInput();showGuide(false);guidePaused=false;game.reset();HadalView.clear();update();ui('launch').focus({preventScroll:true});
  };
  ui('guideBtn').onclick=()=>{
    if (!ui('rules').hidden) {closeGuide();return;}
    if (game.state==='play'&&!game.paused) {
      pause(true);
      guidePaused=true;
    }
    showGuide(true);
    ui('guideBtn').focus({preventScroll:true});
  };
  function bindPointer(el,start,end,cancel=end){
    el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();enableAudio();el.setPointerCapture(e.pointerId);start(e);});
    el.addEventListener('pointerup',end);el.addEventListener('pointercancel',cancel);el.addEventListener('lostpointercapture',cancel);
  }
  bindPointer(ui('launch'),e=>launchDown(e.pointerId),e=>launchUp(e.pointerId),e=>{if(launchOwner===e.pointerId){launchOwner=null;game.charging=false;game.charge=0;}});
  ui('launch').addEventListener('click',e=>{if(e.detail===0&&game.state==='ready'){launchDown('activate');launchUp('activate');}});
  const nudge=()=>{enableAudio();game.nudge();};
  ui('touchNudge').addEventListener('pointerdown',e=>{if(e.button===0){e.preventDefault();nudge();}});
  ui('touchNudge').addEventListener('click',e=>{if(e.detail===0)nudge();});
  const fingers=new Map();
  bindPointer(ui('field'),e=>{if(game.paused)return;const rect=ui('field').getBoundingClientRect();const side=Number(e.clientX>rect.left+rect.width/2);
    fingers.set(e.pointerId,side);flip(side,e.pointerId,true);},e=>{if(fingers.has(e.pointerId))flip(fingers.get(e.pointerId),e.pointerId,false);fingers.delete(e.pointerId);});
  document.querySelectorAll('[data-flip]').forEach(el=>{
    const i=Number(el.dataset.flip);
    bindPointer(el,e=>flip(i,e.pointerId,true),e=>flip(i,e.pointerId,false));
    el.addEventListener('keydown',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();e.stopPropagation();if(!e.repeat)flip(i,'button',true);}});
    el.addEventListener('keyup',e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();e.stopPropagation();flip(i,'button',false);}});
  });
  const sides={ArrowLeft:0,KeyA:0,ShiftLeft:0,ArrowRight:1,KeyD:1,ShiftRight:1};
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    if(e.code==='Escape'&&!ui('rules').hidden){e.preventDefault();closeGuide();return;}
    if(e.code==='Escape'||e.code==='KeyP'){e.preventDefault();if(!e.repeat)pause();return;}
    if(game.paused||game.state==='over')return;
    if(e.code==='Space'&&document.activeElement?.matches('button')&&document.activeElement!==ui('launch'))return;
    if(!(e.code in sides)&&!['KeyN','Space','ArrowDown'].includes(e.code))return;
    e.preventDefault();if(e.repeat)return;enableAudio();
    if(e.code in sides)flip(sides[e.code],e.code,true);
    else if(e.code==='KeyN')game.nudge();else launchDown(e.code);
  });
  window.addEventListener('keyup',e=>{if(e.code in sides)flip(sides[e.code],e.code,false);else if(e.code==='Space'||e.code==='ArrowDown'){if(launchOwner===e.code)e.preventDefault();launchUp(e.code);}});
  function blur(){if(game.state==='play'&&!game.paused)pause(true);else clearInput();}
  window.addEventListener('blur',blur);document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});
  const number=n=>n.toLocaleString('en-US',{minimumIntegerDigits:6});
  const showText=(id,text)=>{if(ui(id).textContent!==text)ui(id).textContent=text;};
  const ticks=[8,3,2].map((n,i)=>Array.from({length:n},()=>ui('ticks'+i).appendChild(document.createElement('i'))));
  const researchPanel = document.querySelector('.research');
  const compactLayout = matchMedia('(max-width:850px)');
  function placeResearchPanel() {
    if (compactLayout.matches) document.querySelector('.guides').insertBefore(researchPanel, document.querySelector('.controls'));
    else document.querySelector('.telemetry').insertBefore(researchPanel, document.querySelector('.sonar-foot'));
  }
  compactLayout.addEventListener('change',placeResearchPanel);
  placeResearchPanel();
  function update(){
    showText('score',number(game.score));
    ui('score').classList.toggle('longScore',game.score>=1e6);
    if(game.score>best){best=game.score;write('best',String(best));}
    showText('best',number(best));showText('ballNo',String(game.ballNo).padStart(2,'0'));showText('mult',String(game.multi));
    const signal=game.paused?'Paused':game.state==='ready'?'Awaiting launch':game.state==='over'?'Dive complete':game.multiball?'Multiball active':game.state==='settling'?'Signal lost':'Tracking '+(game.balls.length===1?'one ball':game.balls.length+' balls');
    showText('save',game.multiGuard>0?'Multiball · '+Math.ceil(game.multiGuard)+' s':game.state==='ready'&&!game.saveUsed?'12 s on launch':game.save>0?Math.ceil(game.save)+' s remaining':'Inactive');
    const remaining = game.specimensFound === 1 ? 'star' : game.specimensFound === 2 ? 'jelly' : 'jelly and star';
    const hunting = game.huntTime > 0;
    const hint = hunting ? (game.multiball ? 'Survey resumes after multiball.' : 'Cross the lit '+remaining+'.') :
      (game.multiball ? 'Hunt charging resumes after multiball.' : 'Shoot up through the turbine to light both samples.');
    showText('researchHint',hint);
    showText('researchValue', hunting ? Math.ceil(game.huntTime)+' s' : game.turbineCharge+' / '+Hadal.turbine.capacity+' spins');
    ui('researchProgress').style.setProperty('--charge',100*(hunting ? game.huntTime/Hadal.huntDuration : game.turbineCharge/Hadal.turbine.capacity)+'%');
    for(let i=0;i<3;i++){
      const n=ticks[i].length, done=game.progress[i]===n;
      showText('goal'+i,done?'Complete':game.progress[i]+' / '+n);
      ui('goal'+i).closest('.contract').classList.toggle('done',done);
      ticks[i].forEach((el,j)=>el.classList.toggle('on',j<game.progress[i]));
    }
    ui('contractList').hidden=game.multiball;
    ui('jackpots').hidden=!game.multiball;
    showText('contractsTitle',game.multiball?'Leviathan multiball':'Dive contracts');
    const jackpotTip=game.jackpotMask===3?'Super lit · shoot the vault':game.jackpotMask===1?'Shoot the starboard orbit':game.jackpotMask===2?'Shoot the port orbit':'Shoot either lit orbit';
    const intro=game.multiball?jackpotTip+'.':'Complete all three to start <em>Leviathan Multiball.</em>';
    if(ui('contractIntro').innerHTML!==intro)ui('contractIntro').innerHTML=intro;
    if(game.multiball){
      showText('portJackpot',game.jackpotMask&1?'Collected':(5500*game.multi).toLocaleString('en-US'));
      showText('starJackpot',game.jackpotMask&2?'Collected':(5500*game.multi).toLocaleString('en-US'));
      showText('superStatus',game.jackpotMask===3?(14000*game.multi).toLocaleString('en-US'):'Unlit');
    }
    ui('launch').hidden=game.state!=='ready'||game.paused;
    const skillCue=game.charging&&game.skillLit;
    ui('launch').classList.toggle('skillCue',skillCue);
    ui('power').classList.toggle('spent',game.skillCollected);
    showText('launchText',game.charging?(skillCue?'Release · skill shot':'Release to launch'):game.saveUsed?'Ball saved · hold to launch':'Hold to launch');
    ui('power').classList.toggle('active',game.charging);ui('power').firstElementChild.style.marginLeft=(game.charge*99)+'%';
    ui('touchControls').hidden=game.paused||game.state!=='play';
    ui('playStatus').hidden=game.paused||game.state==='over'||game.state==='ready';
    const playText=game.noticeUntil>game.time?game.notice:game.multiball?jackpotTip:
      hunting?'Find '+remaining+' · '+Math.ceil(game.huntTime)+' s':
      game.save>0?'Ball save · '+Math.ceil(game.save)+' s':signal;
    showText('playText',playText);
    ui('overlay').hidden=!game.paused&&game.state!=='over';
    showText('overlayTitle',game.paused?'Paused':'Dive complete');showText('overlayAction',game.paused?'Resume':'Play again');
    showText('overlayDetail',game.paused?'Ball '+game.ballNo+' of 3':number(game.score)+' points'+(game.superJackpots?' · '+game.superJackpots+' super jackpot'+(game.superJackpots===1?'':'s'):'')+
      (game.researchDives?' · '+game.researchDives+' hunt'+(game.researchDives===1?'':'s')+' completed':''));
    showText('pauseText',game.paused?'Resume':'Pause');const name=game.paused?'resume':'pause';const ico=ui('pause').querySelector('.icon');
    if(ico.dataset.icon!==name){ico.dataset.icon=name;ico.innerHTML=icon(name);}ui('pause').hidden=game.state==='over';
  }
  updateAudio();update();
  let last=0,debt=0,nextUI=0;
  function frame(now){const dt=last?Math.min(.045,(now-last)/1000):0;last=now;debt+=dt;
    while(debt>=Hadal.STEP){game.step();debt-=Hadal.STEP;}
    HadalView.frame(game,dt);
    if(now>=nextUI){update();nextUI=now+50;}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
