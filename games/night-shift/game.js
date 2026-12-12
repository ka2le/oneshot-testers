(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const {Table,draw,DT}=NightShift;
  const number=n=>n.toLocaleString('en-US');
  const raceWins=n=>n+' race'+(n===1?'':'s')+' won';
  const pad=n=>String(n).padStart(8,'0');
  const set=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  let storageOK=true;
  function preference(key,value){
    try{
      if(value===undefined)return localStorage.getItem('night-shift.pinball.'+key);
      localStorage.setItem('night-shift.pinball.'+key,String(value));
    }catch{storageOK=false;}
  }
  let best=Number(preference('best'))||0,previousBest=best,sound=preference('sound')!=='off';
  let audio,bus,noise;
  function unlock(){
    if(!sound||!window.AudioContext)return;
    if(!audio){
      audio=new AudioContext();
      bus=audio.createGain();bus.gain.value=.45;bus.connect(audio.destination);
      noise=audio.createBuffer(1,audio.sampleRate*.25,audio.sampleRate);
      const data=noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    }
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }
  function note(start,end,duration,volume,type='sine',offset=0){
    if(!sound||!bus)return;
    const when=audio.currentTime+offset, gain=audio.createGain();
    let wave;
    if(type==='hit'){
      wave=audio.createBufferSource();wave.buffer=noise;
      const eq=audio.createBiquadFilter();eq.type='bandpass';eq.frequency.value=start;
      wave.connect(eq);eq.connect(gain);
    }else{
      wave=audio.createOscillator();wave.type=type;
      wave.frequency.setValueAtTime(start,when);
      wave.frequency.exponentialRampToValueAtTime(end,when+duration);
      wave.connect(gain);
    }
    gain.gain.setValueAtTime(.0001,when);
    gain.gain.linearRampToValueAtTime(volume,when+.004);
    gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    gain.connect(bus);wave.start(when);wave.stop(when+duration+.01);
  }
  function sfx(kind,e){
    switch(kind){
      case 'flipper':note(156,48,.09,.43,'triangle');note(2200,0,.052,.25,'hit');break;
      case 'clack':note(1060,0,.04,.16,'hit');break;
      case 'launch':note(72,355,.75,.22,'triangle');note(105,550,.68,.08,'sawtooth');note(250,0,.22,.21,'hit');break;
      case 'bumper':note([622,740,932][e.id],185,.15,.29,'triangle');note(180,75,.12,.43);break;
      case 'sling':note(320,74,.1,.23,'triangle');break;
      case 'lane':note([466,554,698][e.id],[466,554,698][e.id],.28,.13);break;
      case 'target':note(740,660,.19,.16,'square');note(1400,0,.08,.23,'hit');break;
      case 'spin':for(let i=0;i<5;i++)note(1080-70*i,480,.045,.099,'triangle',i*.053);break;
      case 'ramp':case 'win':
        (kind==='win'?[349,440,523,698,880,1046,1396]:[440,554,659,880]).forEach((n,i)=>note(n,n,.41,.19,'triangle',i*.085));
        break;
      case 'shake':note(92,34,.23,.47,'triangle');break;
      case 'drain':[330,277,220,165].forEach((n,i)=>note(n,n*.87,.4,.18,'triangle',i*.11));break;
    }
  }

  let fx=[],shakeUntil=0,call=null,paused=false,confirming=false,launchOwner=null;
  const table=new Table((kind,e)=>{
    if(kind==='hit'){fx.push({...e,time:table.time});return;}
    if(kind==='call'){
      if(!call||call.until<=table.time||e.priority>=call.priority){
        call={...e,until:table.time+(e.priority>1?2.1:1.45)};
        set($('announce'),e.name+(e.points?' +'+number(e.points):''));
      }
      return;
    }
    if(kind==='shake')shakeUntil=table.time+.18;
    sfx(kind,e);
  });
  const held=[new Set(),new Set()];
  const keys={ArrowLeft:0,KeyA:0,KeyZ:0,ShiftLeft:0,ArrowRight:1,KeyD:1,Slash:1,ShiftRight:1};
  const launchKeys=['Space','ArrowDown','Enter'];
  const blocked=()=>paused||$('rules').open||table.state==='over';
  const flips=[...document.querySelectorAll('[data-side]')];
  function flip(side,owner,down){
    const inputs=held[side];
    if(down){if(blocked())return;unlock();inputs.add(owner);}else inputs.delete(owner);
    table.flip(side,inputs.size>0);
    flips[side].classList.toggle('active',inputs.size>0);
  }
  function clear(){
    held.forEach((s,i)=>{s.clear();flip(i,null,false);});
    launchOwner=null;table.cancel();
  }
  function launchDown(owner){
    if(blocked()||table.state!=='ready'||launchOwner!==null)return;
    unlock();launchOwner=owner;table.press();$('field').focus({preventScroll:true});
  }
  function up(owner,cancel=false){
    if(launchOwner===owner){
      launchOwner=null;
      if(cancel||blocked())table.cancel();else{call=null;table.release();}
    }
    for(let i=0;i<2;i++)if(held[i].has(owner))flip(i,owner,false);
  }
  function nudge(){
    if(blocked())return;
    unlock();table.nudge();
  }
  function pointer(el,fn){
    el.addEventListener('pointerdown',e=>{
      if(e.button!==0||blocked())return;
      e.preventDefault();el.setPointerCapture(e.pointerId);fn(e);
    });
    el.addEventListener('pointerup',e=>up(e.pointerId));
    for(const ev of ['pointercancel','lostpointercapture'])el.addEventListener(ev,e=>up(e.pointerId,true));
    el.addEventListener('contextmenu',e=>e.preventDefault());
  }
  pointer($('plunge'),e=>launchDown(e.pointerId));
  $('plunge').onclick=e=>{if(e.detail===0){launchDown('click');up('click');}};
  pointer($('field'),e=>{
    if(table.state==='ready'){launchDown(e.pointerId);return;}
    const r=$('field').getBoundingClientRect();
    flip(+(e.clientX>r.left+r.width*.46),e.pointerId,true);
  });
  flips.forEach((button,i)=>{
    pointer(button,e=>flip(i,e.pointerId,true));
    button.onclick=e=>{
      if(e.detail!==0)return;
      flip(i,'activate',true);setTimeout(()=>flip(i,'activate',false),110);
    };
  });
  $('nudge').onclick=nudge;
  function focusTable(){ $('field').focus({preventScroll:true}); }
  function showControls(){
    const playing=$('cover').hidden;
    $('playKeys').hidden=!playing;
    $('plunge').hidden=!playing||table.state!=='ready';
    $('apron').hidden=!playing||table.state==='ready';
  }
  function showCover(){
    const over=table.state==='over';
    $('cover').hidden=!paused&&!over;
    showControls();
    $('pause').hidden=over;
    tip('pause',paused?'Resume':'Pause','P');
    $('bars').setAttribute('d',paused?'M8 5l10 7-10 7z':'M8 5v14M16 5v14');
    if($('cover').hidden)return;
    set($('endTitle'),over?(table.score>previousBest?'New best':'Game over'):confirming?'Restart?':'Paused');
    set($('endText'),over?number(table.score)+' points · '+raceWins(table.wins):
      confirming?'End this game and clear your score?':'Ball '+table.number+' of '+table.total+' · '+number(table.score)+' pts');
    set($('continue'),over?'Play again':confirming?'Keep playing':'Resume');
    $('restart').hidden=over;
    set($('restart'),confirming?'End & restart':'Restart game');
    $('continue').focus({preventScroll:true});
  }
  function pause(on){
    if(table.state==='over'||$('rules').open)return;
    clear();paused=on;confirming=false;showCover();
    if(!on)focusTable();
  }
  function reset(){
    previousBest=best;clear();paused=confirming=false;fx=[];shakeUntil=0;call=null;
    table.reset();showCover();focusTable();update();
  }
  $('continue').onclick=()=>table.state==='over'?reset():pause(false);
  $('restart').onclick=()=>{if(confirming)reset();else{confirming=true;showCover();}};
  $('pause').onclick=()=>pause(!paused);
  function guide(){
    if($('rules').open){$('rules').close();return;}
    clear();$('rules').showModal();$('rules').scrollTop=0;
  }
  $('guide').onclick=guide;$('close').onclick=guide;
  $('rules').addEventListener('close',()=>{if(!blocked())focusTable();else $('continue').focus();});
  function tip(id,label,key){
    $(id).setAttribute('aria-label',label);
    $(id).dataset.tip=label+' ('+key+')';
  }
  function speaker(){
    tip('audio',sound?'Mute sound':'Enable sound','M');
    $('waves').setAttribute('d',sound?'M15.5 9a4 4 0 0 1 0 6M18 5.7a8.8 8.8 0 0 1 0 12.6':'M16 9l6 6m-6 0 6-6');
    if(bus)bus.gain.value=sound?.45:0;
  }
  $('audio').onclick=()=>{
    sound=!sound;preference('sound',sound?'on':'off');unlock();speaker();note(660,740,.2,.17);
  };
  speaker();
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
    catch{tip('full','Full screen unavailable','F');}
  };
  document.addEventListener('fullscreenchange',()=>{
    const full=!!document.fullscreenElement;
    tip('full',full?'Exit full screen':'Full screen','F');
    $('corners').setAttribute('d',full?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5');
  });
  for(const id of ['audio','full','nudge'])$(id).addEventListener('click',e=>{if(e.detail&& !blocked())focusTable();});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.code;
    if(k==='KeyH'){if(!e.repeat)guide();return;}
    if($('rules').open)return;
    if(['Space','Enter'].includes(k)&&e.target instanceof HTMLButtonElement&&e.target!==$('plunge')){
      if(flips.includes(e.target)){e.preventDefault();if(!e.repeat)flip(flips.indexOf(e.target),k,true);}
      return;
    }
    if(!(k in keys)&&!launchKeys.includes(k)&&!['KeyP','Escape','KeyM','KeyF','ArrowUp','KeyN'].includes(k))return;
    e.preventDefault();if(e.repeat)return;
    if(k==='Escape'||k==='KeyP'){pause(!paused);return;}
    if(k==='KeyM'){ $('audio').click();return; }
    if(k==='KeyF'&&!$('full').hidden){$('full').click();return;}
    if(blocked())return;
    if(k in keys)flip(keys[k],k,true);
    else if(k==='ArrowUp'||k==='KeyN')nudge();
    else if(launchKeys.includes(k))launchDown(k);
  });
  window.addEventListener('keyup',e=>up(e.code));
  function blur(){
    clear();
    if(table.state==='live'&&!paused){
      if($('rules').open)paused=true;
      else pause(true);
      showCover();
    }
  }
  window.addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();});

  // Tiny side-on cars mark the two live positions on the same road.
  const car='<svg viewBox="0 0 64 26" aria-hidden="true"><path fill="currentColor" d="M1 7h10l4 4 8-7h17l11 8 10 2 2 7H3L1 11h7V9H1z"/><path fill="#10182d" d="M17 12l8-6h5v6zm16-6h6l9 6H33z"/><path fill="#ffffff85" d="M6 13h49v2H6z"/><path fill="white" d="M55 15h7v3h-7z"/><circle fill="#08091b" cx="15" cy="20" r="6"/><circle fill="#08091b" cx="50" cy="20" r="6"/><circle fill="#d2ebff" cx="15" cy="20" r="3"/><circle fill="#d2ebff" cx="50" cy="20" r="3"/></svg>';
  $('you').innerHTML=$('rival').innerHTML=car;
  const zap='<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M9 1h10l-8 9h7L3 24l4-11H1z"/></svg>';
  const last={};
  function changed(key,val){
    if(last[key]===val)return false;
    last[key]=val;return true;
  }
  function update(){
    const t=table;
    if(changed('score',t.score)){
      const s=pad(t.score),zeros=s.match(/^0+(?=\d)/)?.[0]||'';
      $('score').innerHTML='<span class="dim">'+zeros+'</span>'+s.slice(zeros.length);
      if(t.score>best){best=t.score;preference('best',best);}
      set($('best'),pad(best));
      set($('bestLabel'),storageOK?'Best':'Session best');
    }
    if(changed('stock',t.number+'/'+t.total)){
      set($('ballNo'),String(t.number));set($('ballTotal'),'/ '+t.total);
      $('stock').innerHTML='<i></i>'.repeat(t.total-t.number);
    }
    set($('gear'),t.gear+'×');
    if(changed('state',t.state)){
      if(t.state==='over'){clear();showCover();}
      else showControls();
      if(t.state==='ready'){call=null;set($('announce'),'Ball '+t.number+' ready');}
    }
    if(changed('charge',t.charging)){
      $('plunge').classList.toggle('charging',t.charging);$('release').hidden=!t.charging;
    }
    if(t.charging){
      set($('release'),t.sweet?'Release · skill shot':t.charge<.67?'Release in gold':'Release to launch');
      $('plunge').querySelector('.meter i').style.width=t.charge*100+'%';
    }
    if(call&&call.until<=t.time)call=null;
    const status=t.tilt?'Tilt · '+Math.ceil(t.tilt)+'s':t.guard?'Ball save · '+Math.ceil(t.guard)+'s':
      t.nitro?'Nitro · '+Math.ceil(t.nitro)+'s':t.save?'Ball save · '+Math.ceil(t.save)+'s':t.kick?'Kickback lit':'';
    set($('call'),call?.name||(t.multi?'Multiball':t.chain>1&&t.chainTime?t.chain+' hit combo':status||t.track.name));
    const wins=!status&&t.wins?raceWins(t.wins):'';
    set($('bonus'),call?.points?'+'+number(call.points):call||t.multi?status:wins);
    const lowGear=t.grid&&t.state==='live';
    // On narrow screens the race instructions move to the apron. The save timer stays on the table.
    const showHint=lowGear&&!call&&!t.multi&&!t.nitro&&t.save>0;
    if(changed('hint',showHint))$('flipHint').hidden=!showHint;
    if(changed('race',t.stage+'-'+t.multi+'-'+t.extra+'-'+lowGear)){
      $('race').classList.toggle('multiball',t.multi);
      set($('raceId'),t.multi?'Race won':'Race 0'+(t.stage+1)+' / 03');
      set($('raceTitle'),t.multi?'Multiball':t.track.name);
      $('mission').innerHTML=t.multi?'Your first super jackpot earns an <b>extra ball</b>.':
        lowGear?'Hit the ball with a flipper for <b>full speed</b>.':'Beat your rival to earn <b>multiball</b>.';
      $('mission').hidden=t.multi&&t.extra;
    }
    const distance=t.state==='live'?t.distanceFor(t.track.shot):t.track.gain;
    if(changed('boost',t.multi?'jp':t.stage+'-'+distance)){
      $('boost').innerHTML=zap+(t.multi?'Super jackpot':t.track.hint+' +'+distance+' m');
    }
    if(changed('you',t.meters))$('you').style.left=t.meters*.077+'%';
    if(changed('rival',Math.floor(t.rival))){
      $('rival').style.left=t.rival*.077+'%';
      set($('rivalDistance'),'Rival '+Math.floor(t.rival)+' m');
    }
    set($('distance'),t.multi?(t.jackpot===1?'East ramp':t.jackpot===2?'West ramp':'Both ramps'):t.meters+' / 1000 m');
  }
  let lastTime=performance.now(),carry=0,rendered=-1;
  function frame(now){
    const dt=Math.max(0,Math.min(.075,(now-lastTime)/1000));lastTime=now;
    if(!blocked()){
      carry+=dt;
      while(carry>=DT){table.tick();carry-=DT;}
    }
    update();
    if(now-rendered>32||table.state==='live'&&!blocked()||table.charging||table.bats.some(b=>b.omega)){
      rendered=now;
      fx=fx.filter(e=>table.time-e.time<.65);
      draw(table,fx,Math.max(0,shakeUntil-table.time)*29);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
