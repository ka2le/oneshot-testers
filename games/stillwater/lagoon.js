(() => {
  'use strict';
  const $=id=>document.getElementById(id), tank=$('tank'), lagoon=$('lagoon'), species=ReefFish.species;
  const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  const clamp=THREE.MathUtils.clamp;
  const rand=(a,b)=>a+Math.random()*(b-a);
  function load() {try {return JSON.parse(localStorage.getItem('stillwater.reef.1')) || {}}catch{return {}}}
  const saved=load(), meals=species.map((_,i)=>Math.max(0,Number(saved.meals?.[i])||0));
  let night=saved.night===true;
  function save() {try{localStorage.setItem('stillwater.reef.1',JSON.stringify({meals,night}))}catch{}}
  let renderer;
  try {renderer=new THREE.WebGLRenderer({canvas:tank,alpha:true,antialias:true,powerPreference:'high-performance'})}
  catch {$('problem').hidden=false;document.querySelector('.actions').hidden=true;return}
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  renderer.setClearColor(0,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(42,1,.1,135);
  const reef=buildReef(scene),updateWater=makeWater(scene,reef);
  function lighting(world) {
    const sky=new THREE.HemisphereLight(0xfffaeb,0x83aeb5,1.66);world.add(sky);
    const sun=new THREE.DirectionalLight(0xfff0ce,2.1);sun.position.set(-9,18,6);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-17,right:17,top:15,bottom:-15,near:.5,far:49});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.025;sun.shadow.bias=-.00019;world.add(sun);
    const rim=new THREE.DirectionalLight(0x88e9ff,1.7);rim.position.set(1,4,-5);world.add(rim);return {sky,sun,rim};
  }
  const lights=lighting(scene), fish=[], pellets=[], motes=[];
  let width=0,height=0,elapsed=0,feedMode=false,selected=null,shade=night?1:0;
  let noticeTimer;
  const gentle=matchMedia('(prefers-reduced-motion: reduce)').matches;

  function resize(){
    width=tank.clientWidth;height=tank.clientHeight;
    camera.aspect=width/Math.max(1,height);camera.fov=camera.aspect<.85?55:42;camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));renderer.setSize(width,height,false);

  }
  resize();new ResizeObserver(resize).observe(tank);
  const initial=[
    [0,-.48,.06,2.5,1],[1,.15,.25,1.6,-1],[2,.56,-.11,2,-1],[3,-.24,.50,-2,1],
    [0,-.78,-.22,-1.7,1],[1,-.60,.38,-1.8,1],[2,-.12,-.36,1.5,1],[3,.34,.54,-3,-1],
    [0,.38,-.41,-1.2,-1],[1,.79,.34,-4,-1],[2,-.03,.54,-4.8,1],[3,-.36,.34,-3,1],
    [3,.65,.49,-3,-1],[0,.66,.08,-3.6,-1],[3,.49,.39,-3.4,-1],[3,-.46,.56,-4,1]
  ];
  // The fish and their destinations stay in the reef's coordinate system at every camera angle.
  function clearance(p,solid,pad){
    const dx=(p.x-solid.x)/(solid.rx+pad),dy=(p.y-solid.y)/(solid.ry+pad),dz=(p.z-solid.z)/(solid.rz+pad);
    return dx*dx+dy*dy+dz*dz;
  }
  function inside(p,pad){return reef.solids.some(s=>clearance(p,s,pad)<1)}
  function keepClear(p,pad){
    for(let pass=0;pass<4;pass++){
      let displaced=false;
      for(const s of reef.solids){
        const d=clearance(p,s,pad);if(d>=1)continue;
        const inv=1/Math.sqrt(Math.max(.000001,d));
        if(d<.000001)p.y=s.y+s.ry+pad;
        else p.set(s.x+(p.x-s.x)*inv,s.y+(p.y-s.y)*inv,s.z+(p.z-s.z)*inv);
        displaced=true;
      }
      if(!displaced)break;
    }
    p.y=Math.max(p.y,reef.floor(p.x,p.z)+pad+.18);
  }
  // The lower swimmers follow the sandy passages between the front and back colonies.
  const channel=[[-3.3,-2.1,2.4],[-2.1,-2.8,.0],[.65,-2.55,-2.4],[3.5,-2.65,-.65],
    [3.4,-2.45,3.8],[.65,-2.15,1.5],[-3.2,-2.45,-1.35],[-5.7,-1.9,-1.4]];
  function roam(f){
    const p=f.obj.position;
    if(f.channelIndex!==null){
      const target=channel[f.channelIndex];f.channelIndex=(f.channelIndex+f.dir+channel.length)%channel.length;
      f.goal.set(target[0]+rand(-.45,.45),target[1]+rand(-.23,.23),target[2]+rand(-.38,.38));
      keepClear(f.goal,f.scale*.70);f.next=elapsed+Math.max(9,p.distanceTo(f.goal)/f.pace*1.65);return;
    }
    for(let i=0;i<16;i++){
      const a=rand(0,Math.PI*2),travel=rand(2.6,6.6);
      f.goal.set(clamp(p.x+Math.cos(a)*travel,-9.6,9.6),
        clamp(p.y+rand(-2.2,1.65)+(f.type===3?.16:-.12),-3.1,2.1),
        clamp(p.z+Math.sin(a)*travel,-7.2,5.6));
      if(!inside(f.goal,f.scale*.70)&&p.distanceToSquared(f.goal)>3)break;
    }
    keepClear(f.goal,f.scale*.70);f.next=elapsed+rand(5,11);
  }
  initial.forEach(([type,x,y,z,dir],i)=>{
    const data=species[type],obj=ReefFish.model(data);
    const scale=data.size*(.86+.12*Math.sin(i*12+1))*(i===0?1.26:i===1?1.13:1);
    obj.scale.setScalar(scale);obj.position.set(x*9.4,y*5-1.0,z);keepClear(obj.position,scale*.65);
    obj.rotation.order='YXZ';obj.rotation.y=dir>0?.12:Math.PI-.14;scene.add(obj);
    const f={type,obj,scale,dir,phase:i*2.39,pace:rand(.46,.79),velocity:vec(dir*.5,0,0),goal:vec(),next:0,channelIndex:[0,2,4,6,8].includes(i)?i%channel.length:null,food:null,cooldown:0};
    obj.traverse(o=>{if(o.isMesh){o.userData.fish=f;o.receiveShadow=true}});fish.push(f);roam(f);
  });
  $('population').textContent=fish.length+' fish  ·  '+species.length+' species';
  for(const [i,s] of species.entries()){
    const row=document.createElement('div');row.className='species';
    const img=new Image();img.alt='';img.src=fishSkins[i].src;row.append(img);
    const details=document.createElement('div');details.innerHTML='<strong>'+s.name+'</strong><em>'+s.latin+'</em><small id="stats'+i+'"></small>';row.append(details);$('speciesList').append(row);
  }
  resize();
  function updateGuide(){species.forEach((s,i)=>{$('stats'+i).textContent=s.count+' in lagoon'+(meals[i]?' · '+meals[i]+(meals[i]===1?' bite eaten':' bites eaten'):'')})}
  updateGuide();
  function setGuide(open,focus){
    $('guide').hidden=!open;$('guideBtn').setAttribute('aria-expanded',String(open));
    if(open){setFeed(false);unpick();updateGuide();if(focus)$('closeGuide').focus()}
    else if(focus)$('guideBtn').focus();
  }
  $('guideBtn').onclick=()=>setGuide($('guide').hidden,true);$('closeGuide').onclick=()=>setGuide(false,true);
  function icon(el,name){el.querySelector('use').setAttribute('href','#i-'+name)}
  function showNotice(message,ms=0){clearTimeout(noticeTimer);$('notice').textContent=message;if(ms)noticeTimer=setTimeout(()=>{$('notice').textContent=''},ms)}
  function setFeed(on,keyboard=false){
    feedMode=on;lagoon.classList.toggle('feeding',on);$('feed').setAttribute('aria-pressed',String(on));$('feed').querySelector('span').textContent=on?'Done feeding':'Feed fish';
    if(on){setGuide(false,false);unpick();if(keyboard)tank.focus()}
    const pointerAction=matchMedia('(pointer:coarse)').matches?'Tap':'Click';
    showNotice(on?(keyboard?'Press Space to scatter food. Esc to finish.':pointerAction+' the water to scatter more food.'):'');
  }
  $('feed').onclick=e=>{setFeed(!feedMode,e.detail===0);if(feedMode)scatter(0,.27)};
  function applyNight(){lagoon.classList.toggle('night',night);const b=$('lighting');icon(b,night?'moon':'sun');b.querySelector('span').textContent=night?'Moonlight':'Daylight';b.setAttribute('aria-label',night?'Switch to daylight':'Switch to moonlight')}
  $('lighting').onclick=()=>{night=!night;applyNight();save()};applyNight();
  $('full').hidden=!document.fullscreenEnabled;
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await lagoon.requestFullscreen()}catch{showNotice('Fullscreen is unavailable in this window.',2600)}};
  document.addEventListener('fullscreenchange',()=>{const active=!!document.fullscreenElement,b=$('full');icon(b,active?'collapse':'expand');b.setAttribute('aria-label',active?'Exit fullscreen':'Enter fullscreen');b.querySelector('.tip').textContent=active?'Exit fullscreen':'Fullscreen'});
  let ctx,volume,audioOn=false;
  function makeAudio(){
    ctx=new AudioContext();volume=ctx.createGain();volume.gain.value=0;volume.connect(ctx.destination);
    const buffer=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate),channel=buffer.getChannelData(0);let last=0;
    for(let i=0;i<channel.length;i++){last=(last+.032*(Math.random()*2-1))/1.029;channel[i]=last*3.2}
    const noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=415;noise.buffer=buffer;noise.loop=true;noise.connect(filter).connect(volume);noise.start();
  }
  $('sound').onclick=async()=>{try{if(!ctx)makeAudio();await ctx.resume();audioOn=!audioOn;volume.gain.setTargetAtTime(audioOn?.40:0,ctx.currentTime,.25);
    const b=$('sound');icon(b,audioOn?'sound':'muted');b.setAttribute('aria-label',audioOn?'Mute underwater sound':'Turn on underwater sound');b.querySelector('.tip').textContent=audioOn?'Sound on':'Sound off';b.setAttribute('aria-pressed',String(audioOn))
  }catch{showNotice('Underwater audio is unavailable in this browser.',2600)}};
  const flakeGeo=new THREE.IcosahedronGeometry(.055,0),flakeMats=[0xf1ba61,0xfcc584,0xc17b42].map(color=>new THREE.MeshStandardMaterial({color,roughness:.7,emissive:0x462512}));
  function scatter(nx,ny){
    if(pellets.length>=60){showNotice('Let the fish finish these flakes.',2000);return}
    pointer.set(nx,ny);ray.setFromCamera(pointer,camera);
    // Search along the tap ray for open water within the swimmers' habitat.
    const distance=camera.position.distanceTo(view.target),candidate=vec(),drop=vec();let nearest=Infinity;
    for(let t=.65;t<distance+15;t+=.22){
      ray.ray.at(t,candidate);
      if(inside(candidate,.02)||candidate.y<reef.floor(candidate.x,candidate.z))break;
      if(Math.abs(candidate.x)>9.7||candidate.z< -7.4||candidate.z>5.8||candidate.y>3.7||candidate.y< -3.2||inside(candidate,.85))continue;
      const error=Math.abs(t-distance+1.35);if(error<nearest){drop.copy(candidate);nearest=error}
    }
    if(!Number.isFinite(nearest)){showNotice('Choose open water near the fish.',2400);return}
    const {x,y,z}=drop;
    for(let i=0;i<8;i++){const m=new THREE.Mesh(flakeGeo,flakeMats[i%3]);m.position.set(x+rand(-.32,.32),y+rand(-.09,.22),z+rand(-.3,.3));m.scale.set(rand(.9,1.7),rand(.5,1),rand(.7,1.4));scene.add(m);pellets.push({m,age:0,dx:rand(-.3,.3),rise:rand(.1,.55),phase:rand(0,6),owner:null})}
    if(audioOn && ctx){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(460,ctx.currentTime);o.frequency.exponentialRampToValueAtTime(155,ctx.currentTime+.12);g.gain.setValueAtTime(.08,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.16);o.connect(g).connect(volume);o.start();o.stop(ctx.currentTime+.18)}
  }
  const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
  function pickAt(e){pointer.set(e.clientX/width*2-1,1-e.clientY/height*2);ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(fish.map(f=>f.obj),true)[0];if(!hit)return null;ray.far=hit.distance;const blocked=ray.intersectObject(reef.landscape,true).length>0;ray.far=Infinity;return blocked?null:hit.object.userData.fish}
  function unpick(){selected=null;$('ident').hidden=true}
  function identify(f){selected=f;$('ident').hidden=false;$('identName').textContent=species[f.type].name}
  $('unpick').onclick=()=>{unpick();tank.focus()};
  function dropMoreFood(x,y){showNotice('');scatter(x,y)}
  const view=aquariumCamera(tank,camera,reef,e=>{
    if(!$('guide').hidden)setGuide(false,false);
    if(feedMode){dropMoreFood(e.clientX/width*2-1,1-e.clientY/height*2);return}
    const f=pickAt(e);if(f)identify(f);else unpick();
  },()=>{if(!feedMode && $('notice').textContent)showNotice('')});
  showNotice(matchMedia('(pointer:coarse)').matches?'Drag to orbit · Pinch to zoom':'Drag to orbit · Scroll to zoom',6200);
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(!$('guide').hidden)setGuide(false,true);
      else if(feedMode){setFeed(false);$('feed').focus()}
      else unpick();
      return;
    }
    if(e.target!==tank||(e.code!=='Space'&&e.code!=='Enter'))return;
    e.preventDefault();
    if(e.repeat)return;
    if(feedMode)dropMoreFood(0,.32);
    else identify(fish[(fish.indexOf(selected)+1)%fish.length]);
  });
  // Backlit marine snow and tiny rising bubbles sit at multiple depths.
  const particles=135,positions=new Float32Array(particles*3),particleGeo=new THREE.BufferGeometry();
  for(let i=0;i<particles;i++)motes.push({x:rand(-1.1,1.1),y:rand(-1.1,1.1),z:rand(-10,9),phase:rand(0,6.3)});
  particleGeo.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const particleMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{pixel:{value:renderer.getPixelRatio()}},
    vertexShader:'uniform float pixel; varying float opacity; void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(38./-p.z,1.,3.1)*pixel;opacity=.12+fract(position.z*45.)*.34;}',
    fragmentShader:'varying float opacity;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.8,.98,1.,opacity*(1.-smoothstep(.15,.5,d)));}'});
  const dust=new THREE.Points(particleGeo,particleMat);dust.frustumCulled=false;scene.add(dust);
  const delta=vec(),want=vec(),separation=vec(),schoolCenter=vec(),schoolVelocity=vec(),projected=vec(),mouth=vec();
  function removePellet(p){if(p.owner){p.owner.food=null;p.owner=null}scene.remove(p.m);pellets.splice(pellets.indexOf(p),1)}
  function assignFood(){
    const available=fish.filter(f=>!f.food&&elapsed>f.cooldown);
    for(const p of pellets){if(p.owner||!available.length)continue;
      let best=-1,dist=Infinity;available.forEach((f,i)=>{const d=f.obj.position.distanceToSquared(p.m.position);if(d<dist){dist=d;best=i}});
      const f=available.splice(best,1)[0];f.food=p;p.owner=f;
    }
  }
  function swim(f,dt){
    const o=f.obj,p=o.position;
    if(!f.food && (elapsed>f.next||p.distanceToSquared(f.goal)<.7))roam(f);
    const dest=f.food?f.food.m.position:f.goal;
    delta.subVectors(dest,p);const distance=Math.max(.001,delta.length());want.copy(delta).multiplyScalar(1/distance);
    if(!f.food){
      separation.set(0,0,0);
      for(const other of fish){if(other===f)continue;delta.subVectors(p,other.obj.position);const d=delta.lengthSq();if(d<1.6 && d>.0001)separation.addScaledVector(delta,(1.6-d)/d*.55)}
            want.addScaledVector(separation,.5);
      if(f.type===3){
        let near=0;schoolCenter.set(0,0,0);schoolVelocity.set(0,0,0);
        for(const peer of fish){
          if(peer===f||peer.type!==3||p.distanceToSquared(peer.obj.position)>23)continue;
          schoolCenter.add(peer.obj.position);schoolVelocity.add(peer.velocity);near++;
        }
        if(near){
          schoolCenter.multiplyScalar(1/near).sub(p);
          want.addScaledVector(schoolCenter,.17).addScaledVector(schoolVelocity.normalize(),.70);
        }
      }
      want.y+=Math.sin(elapsed*.50+f.phase)*.12;
    }
    // Look ahead with a body-sized clearance, then steer across the obstacle gradient.
    projected.copy(p).addScaledVector(want,.95*f.scale);
    for(const s of reef.solids){
      const metric=clearance(projected,s,f.scale*.76);
      if(metric>=1.55)continue;
      separation.set((projected.x-s.x)/(s.rx+.5)**2,(projected.y-s.y)/(s.ry+.5)**2,(projected.z-s.z)/(s.rz+.5)**2).normalize();
      want.addScaledVector(separation,(1.55-metric)*1.6);
    }
    const speed=f.food?Math.min(3.5,1.05+distance*.78):f.pace*(gentle?.68:1);
    want.normalize().multiplyScalar(speed);f.velocity.lerp(want,1-Math.exp(-dt*(f.food?2.8:1.55)));
    p.addScaledVector(f.velocity,dt);keepClear(p,f.scale*.63);
    const v=f.velocity,flat=Math.hypot(v.x,v.z),angle=Math.atan2(-v.z,v.x),yaw=o.rotation.y;
    const diff=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw));
    o.rotation.y+=clamp(diff,-dt*2.4,dt*2.4);
    o.rotation.z=THREE.MathUtils.lerp(o.rotation.z,clamp(Math.atan2(v.y,flat),-.57,.57),1-Math.exp(-dt*2.2));
    o.rotation.x=Math.sin(elapsed*1.5+f.phase)*.043+clamp(diff,-1,1)*.09;
    if(f.food){
      mouth.set(.88,0,0).multiplyScalar(f.scale).applyQuaternion(o.quaternion).add(p);
      if(mouth.distanceToSquared(dest)<.23||distance<.28){
        meals[f.type]++;removePellet(f.food);f.cooldown=elapsed+rand(1.0,2.1);updateGuide();save();roam(f);
      }
    }
  }
  const bubbles=Array.from({length:42},(_,i)=>({phase:rand(0,6.28),height:Math.random(),side:i%3===0?1:-1,z:rand(-2,1.3),speed:rand(.054,.096),size:rand(.048,.12)}));
  const bubbleGeo=new THREE.BufferGeometry(),bubbleXYZ=new Float32Array(bubbles.length*3);
  bubbleGeo.setAttribute('position',new THREE.BufferAttribute(bubbleXYZ,3));
  bubbleGeo.setAttribute('radius',new THREE.Float32BufferAttribute(bubbles.map(b=>b.size),1));
  const bubbleMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{heightPx:{value:1}},
    vertexShader:'attribute float radius;uniform float heightPx;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(heightPx*radius/-p.z,2.,14.);}',
    fragmentShader:'void main(){vec2 v=(gl_PointCoord-.5)*2.;float r=length(v);if(r>1.)discard;float rim=smoothstep(.57,.88,r)*(1.-smoothstep(.88,1.,r));float glint=exp(-19.*dot(v-vec2(-.36,-.49),v-vec2(-.36,-.49)));gl_FragColor=vec4(.74+.26*glint,.94,1.,.28*rim+.72*glint);}'});
  const plume=new THREE.Points(bubbleGeo,bubbleMat);plume.frustumCulled=false;scene.add(plume);
  let previous=performance.now();
  function frame(now){
    requestAnimationFrame(frame);const dt=Math.min(.09,(now-previous)/1000);previous=now;if(document.hidden)return;
    elapsed+=dt;ReefFish.clock.value=elapsed*(gentle?.75:1);
    shade=THREE.MathUtils.lerp(shade,night?1:0,1-Math.exp(-dt*2));
    reef.clock.value=elapsed*(gentle?.55:1);updateWater(shade);
    lights.sun.intensity=2.85-shade*2.35;lights.sky.intensity=1.07-shade*.62;lights.rim.intensity=1.17-shade*.68;
    lights.sky.color.setRGB(1-shade*.48,.96-shade*.34,.86+shade*.14);
    for(let i=pellets.length-1;i>=0;i--){const a=pellets[i];a.age+=dt;a.rise-=dt*.7;a.m.position.y+=dt*Math.max(-.17,a.rise);a.m.position.x+=dt*(a.dx*Math.exp(-a.age)+.055*Math.cos(a.age+a.phase));a.m.rotation.x+=dt*.9;a.m.rotation.y+=dt*1.2;keepClear(a.m.position,.15);if(a.age>45)removePellet(a)}
    if(pellets.length)assignFood();fish.forEach(f=>swim(f,dt));
    for(let i=0;i<particles;i++){const m=motes[i];m.y+=dt*(.009+.004*(i%4));if(m.y>1.05)m.y=-1.05;positions[i*3]=(m.x+.013*Math.sin(elapsed*.31+m.phase))*13;positions[i*3+1]=m.y*7;positions[i*3+2]=m.z}
    particleGeo.attributes.position.needsUpdate=true;
    if(selected){
      projected.copy(selected.obj.position);projected.y-=selected.scale*.70;projected.project(camera);
      const label=$('ident');label.hidden=projected.z< -1||projected.z>1||Math.abs(projected.x)>1||Math.abs(projected.y)>1;
      label.style.left=clamp((projected.x+1)*width/2,label.offsetWidth/2+6,width-label.offsetWidth/2-6)+'px';
      label.style.top=clamp((1-projected.y)*height/2,4,height-38)+'px';
    }
    bubbleMat.uniforms.heightPx.value=height*renderer.getPixelRatio();
    bubbles.forEach((v,i)=>{
      v.height=(v.height+dt*v.speed)%1;
      bubbleXYZ[i*3]=(v.side*(.78+.03*Math.sin(v.phase))+.023*Math.sin(v.height*12+v.phase))*8.6;
      bubbleXYZ[i*3+1]=-3.6+v.height*12.8;bubbleXYZ[i*3+2]=v.z;
    });
    bubbleGeo.attributes.position.needsUpdate=true;
    renderer.render(scene,camera);
  }
  requestAnimationFrame(frame);
})();


