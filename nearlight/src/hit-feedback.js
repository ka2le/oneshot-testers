// Contacts are timed from actual input. Travel remains on the audio clock,
// so judgement offsets and dropped frames never shift the strike edge.
export const laneColors = ['#b38aff', '#26e4ff', '#ff538f', '#ffdb4f', '#65ff99', '#ff8b4f'];
const power = {PERFECT:1, GREAT:.76, GOOD:.52};
const clamp = t => Math.max(0, Math.min(1,t));
const ease = t => 1-(1-clamp(t))**3;
const missColor = '#ff788c';

function face(c, fill, ...points) {
  c.fillStyle=fill;
  c.beginPath();
  c.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();
  c.fill();
}
function beam(c, color, width, x,y,u,v) {
  c.strokeStyle=color;
  c.lineWidth=width;
  c.beginPath();
  c.moveTo(x,y);
  c.lineTo(u,v);
  c.stroke();
}
function pool(c, color, x,y,w,h,alpha) {
  if(alpha<.005)return;
  c.save();
  c.translate(x,y);
  c.scale(w,h);
  c.globalAlpha*=alpha;
  const g=c.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);
  g.addColorStop(.4,color+'77');
  g.addColorStop(1,color+'00');
  c.fillStyle=g;
  c.fillRect(-1,-1,2,2);
  c.restore();
}

// The face of each note ends at y=0. Its white lower edge passes the
// receptor exactly at note.time. The same cut is used for the anvil.
function crystal(c, color, half, height, white=0) {
  const b=Math.min(height*.56,half*.29), h=height;
  face(c,color, -half,0, -half+b,-h, half-b,-h, half,0);
  face(c,'#ffffffaa', -half+b,-h, half-b,-h, half-b*1.6,-h*.78, -half+b*1.6,-h*.78);
  for(const s of [-1,1]){
    const a=half*s, d=b*s;
    face(c,'#09195599', a,0, a-d,-h, a-d*1.8,-h*.8, a-d*2.7,0);
    face(c,'#ffffff77', a,0, a-d,-h, a-d*1.9,-h*.8, a-d*1.25,0);
    face(c,'#ffffff88', d*1.6,-h*.77, d*3.1,-h*.77, 0,-1);
  }
  face(c,'#f8ffff', -half,0, -half+b*.3,-h*.19, half-b*.3,-h*.19, half,0);
  if(white>0){
    c.globalAlpha*=white;
    face(c,'#ffffff', -half,0,-half+b,-h,half-b,-h,half,0);
  }
}

function highway(c,g,time,beat) {
  const {x,y,n,base,top}=g;
  const surface=c.createLinearGradient(0,top,0,base);
  surface.addColorStop(0,'#060d240c');
  surface.addColorStop(.14,'#03081ad8');
  surface.addColorStop(1,'#040916f6');
  face(c,surface,x(0,0),top,x(n,0),top,x(n,1),base,x(0,1),base);
  for(let i=0;i<=n;i++){
    const side=i===0||i===n;
    beam(c,side?'#a0edffe0':'#a0dfff50',side?1.6:1,x(i,0),top,x(i,1),base);
    if(side){
      const offset=i===0?-1:1;
      beam(c,'#619fff88',2,x(i,0),top,x(i,1)+offset*6,base);
    }
  }
  // Narrow beat divisions pass under the notes, with brighter edges
  // outside the playable surface where they cannot resemble a note.
  for(let i=Math.ceil(time/beat);;i++){
    const p=g.progress(i*beat-time);
    if(p<0)break;
    const a=x(0,p), b=x(n,p), v=y(p);
    c.globalAlpha=p;
    beam(c,'#87d2ff26',1,a,v,b,v);
    for(const s of [-1,1]){
      const u=s<0?a:b;
      beam(c,'#c7f7ff',1.8,u+s*3*p,v,u+s*13*p,v);
    }
  }
  c.globalAlpha=1;
  beam(c,'#adf0ff9a',1,x(0,1),base,x(n,1),base);
}

// The last section below the strike line has parallel rails. Vertical travel
// continues uninterrupted through the line until the end of the hit window.
function project(g,index,p) {
  const horizontal=Math.min(p,1);
  return {
    u:g.x(index+.5,horizontal), v:g.y(p),
    w:g.x(index+1,horizontal)-g.x(index,horizontal)
  };
}

function note(c,g,index,id,p) {
  const {base,top}=g;
  const {u,v,w}=project(g,index,p);
  const half=w*.444, h=g.size*(.27+.73*Math.min(p,1)), color=laneColors[id];
  c.save();
  c.globalAlpha=.45+.55*clamp(p*6);
  c.translate(u,v);
  const tail=Math.min(36,2.4*h,(v-top));
  if(tail>0){
    const shift=(g.cx-u)*tail/(base-top);
    const trail=c.createLinearGradient(0,-h-tail,0,0);
    trail.addColorStop(0,color+'00');
    trail.addColorStop(1,color+'71');
    face(c,trail,-half*.79,-h*.9,shift-half*.72,-h-tail,shift+half*.72,-h-tail,half*.79,-h*.9);
  }
  pool(c,color,0,-h*.4,w*.66,h*1.3,.46);
  crystal(c,color,half,h);
  c.restore();
}

function key(c,g,index,id,state,now,reduce) {
  const {keys,x,unit,depth,size}=g;
  const age=now-state.down;
  const pressure=Math.max(1-ease((now-state.up)/90),1-ease((age-44)/90));
  const pushed=reduce?0:pressure*size*.26;
  const u=x(index+.5,1);
  const fail=Math.max(0,1-(now-state.error)/210);
  const color=laneColors[id], tint=fail>.28?missColor:color;
  c.save();
  c.translate(u,keys);
  const end=depth+pushed, z=unit*.484, cut=g.cut;
  const metal=c.createLinearGradient(0,0,0,end);
  metal.addColorStop(0,tint+'4a');
  metal.addColorStop(.24,'#162d49');
  metal.addColorStop(1,'#070d1d');
  face(c,'#020613',-z,1,z,1,z,end+4,z-cut,end+cut+4,cut-z,end+cut+4,-z,end+4);
  face(c,metal,-z,1,z,1,z,end,z-cut,end+cut,cut-z,end+cut,-z,end);
  if(pressure>0)pool(c,tint,0,end*.38,z*1.22,end,pressure*.42);
  for(const s of [-1,1]){
    beam(c,tint+'77',1.25,s*z,end,s*(z-cut),end+cut);
    beam(c,tint+'65',1,s*z,2,s*z,end);
  }
  // Light the key's corners. Only the strike line carries the full-width edge.
  for(const s of [-1,1]){
    beam(c,tint,2,s*z,0,s*z,end*.29);
    beam(c,tint,2,s*z,1,s*z*.67,1);
  }
  c.restore();
}


function target(c,g,i,id,state,now) {
  const {base,keys,x,unit,size}=g;
  const u=x(i+.5,1), color=now-state.error<210?missColor:laneColors[id];
  c.fillStyle='#050b1df5';
  c.fillRect(u-unit/2,base,unit,keys-base);
  beam(c,'#a0dfff42',1,u-unit/2,base,u-unit/2,keys);
  pool(c,color,u,base,unit*.68,size*1.25,.25);
  for(const s of [-1,1]){
    const edge=u+s*unit*.48;
    beam(c,color,2,edge,base-size*.5,edge,base+size*.5);
  }
}

// The fixed white line never moves with the player's input. A pair of
// inward points carries its height past both ends of the note surface.
function strikeLine(c,g) {
  const {x,base,n}=g;
  const a=x(0,1), b=x(n,1), tip=Math.min(13,g.cx*.036);
  beam(c,'#00091d',5,a,base,b,base);
  beam(c,'#e1fdff',2,a,base,b,base);
  for(const s of [-1,1]){
    const edge=s<0?a:b;
    face(c,'#e1fdff',edge,base,edge+s*tip,base-tip*.63,edge+s*tip,base+tip*.63);
  }
}

// Ghost the leading edge exactly where the judged note was at contact.
// The fixed rail, vertical bridge and afterimage share the same perspective.
function burst(c,g,index,id,event,age,reduce) {
  const {x,base,size}=g;
  const {u,v,w}=project(g,index,g.progress(-event.errorMs/1000));
  const strength=power[event.grade], color=laneColors[id];
  const a=age/(.74+.26*strength);
  const flash=1-ease((a-24)/112), fade=clamp(1-a/255);
  const hold=clamp((590-age)/240);
  const span=w*(.62+.38*strength);
  const half=w*.408;
  const receptor=x(index+.5,1);
  c.save();
  c.globalAlpha=hold;
  if(Math.abs(v-base)>3) {
    face(c,color+'46',u-half,v,u+half,v,receptor+half,base,receptor-half,base);
    for(const s of [-1,1]) {
      beam(c,color,1.5,u+s*half,v,receptor+s*half,base);
    }
    beam(c,color,2,u,v,receptor,base);
  }
  c.translate(u,v);
  pool(c,color,0,0,w*.7,size*(.85+1.15*fade),.78);
  const diamond=Math.min(size*.48,w*.093);
  beam(c,color,6+flash*3,-half,0,half,0);
  beam(c,'#ffffff',2.5,-half,0,half,0);
  face(c,'#ffffff',-diamond,0,0,-diamond,diamond,0,0,diamond);
  if(reduce || age>=290){ c.restore(); return }
  // Catch and compress the actual note, then split it along its facets.
  if(a<64){
    c.save();
    c.globalAlpha=1-clamp((a-32)/32);
    crystal(c,color,w*(.444+.03*ease(a/52)),size*(1-.88*ease(a/68)),.74);
    c.restore();
  }
  {
    // The compressed crystal leaves one expanding, hollow echo of its bevel.
    const spread=ease((a-24)/210);
    const radius=w*.408+span*.07*spread, height=size*(.18+spread*1.14);
    c.globalAlpha=fade*strength*clamp(a/38);
    c.lineWidth=1+fade*1.6;
    c.strokeStyle=event.grade==='PERFECT'?'#f2ffff':color;
    c.beginPath();
    c.moveTo(-radius,0);
    c.lineTo(height-radius,-height);
    c.lineTo(radius-height,-height);
    c.lineTo(radius,0);
    c.lineTo(radius-height,height*.7);
    c.lineTo(height-radius,height*.7);
    c.closePath();
    c.stroke();
    for(const particle of event.pieces){
      const t=clamp(a/particle.life);
      if(t>=1)continue;
      const s=ease(t*.84);
      const dx=span*particle.dx*s,dy=size*strength*(particle.dy*s+2.25*t*t);
      const w=particle.width*(1-t)*size*.145;
      const len=Math.max(1,Math.hypot(dx,dy));
      const nx=-dy*w/len, ny=dx*w/len;
      const trail=.06+particle.length*(1-t);
      c.globalAlpha=clamp((1-t)*1.8);
      face(c,particle.white?'#f4ffff':color,dx,dy,
        dx*(1-trail)-nx,dy*(1-trail)-ny,
        dx*(1-trail*1.6),dy*(1-trail*1.6),
        dx*(1-trail)+nx,dy*(1-trail)+ny);
    }
    const rays=flash*size*(.7+strength*1.3);
    c.globalAlpha=flash;
    face(c,'white',-span*.53,0,-size*.5,-3,0,-rays,size*.5,-3,span*.53,0,4,3,0,rays*.52,-4,3);
  }
  c.restore();
}

function grades(c,g,events,now,reduce) {
  if(!events.length)return;
  const age=Math.max(0,now-events.at(-1).at);
  if(age>560)return;
  c.save();
  c.globalAlpha=clamp((560-age)/170);
  c.textAlign='center';
  const size=Math.max(13,Math.min(30,g.top*.176));
  c.font='900 '+size*(1+(reduce?0:.14*(1-ease(age/115))))+'px Orbitron, sans-serif';
  c.shadowBlur=9;
  for(const event of events) {
    const {grade,id}=event;
    const label=power[grade] && grade!=='PERFECT'?'ALMOST':grade;
    const chord=events.length===2;
    const side=chord ? (id===Math.min(...events.map(e=>e.id))?-1:1) : 0;
    const tint=grade==='PERFECT'?'#f8ffed':power[grade]?laneColors[id]:missColor;
    c.fillStyle=tint;
    c.shadowColor=grade==='PERFECT'?'#b4ff53':'#03121f';
    c.fillText(label,g.cx+side*Math.min(116,g.cx*.47),g.top*.85,Math.min(210,g.cx*.85));
  }
  c.restore();
}

function ship(c,g,kick,bank) {
  c.save();
  c.translate(g.cx,g.keys+g.depth*.61-kick*3);
  const scale=Math.min(1.13,g.depth/60,g.unit/105);
  c.scale(scale,scale);
  c.rotate(bank*.13);
  const tip=41+kick*22;
  pool(c,'#6bf5ff',0,14,24,tip,.38+.39*kick);
  face(c,'#22cfff',-7,8,7,8,0,tip);
  face(c,'#ffffff',-4,9,4,9,0,tip*.71);
  for(const s of [-1,1]){
    face(c,'#4e83b3',0,-20,s*24,15,s*6,10,0,14);
    face(c,'#ecfbff',0,-20,s*24,15,s*8,6);
    face(c,s<0?'#abdbff':'#eafaff',0,-21,s*6,11,0,9);
    face(c,'#173552',0,-12,s*3,2,0,5);
    beam(c,'#5ff5ff',2,s*8,11,s*16,13);
  }
  c.restore();
}

function splinters(strength) {
  return Array.from({length:Math.round(strength*16)},(_,i)=>({
    dx:(i%2?-1:1)*(.06+((i>>1)+Math.random())*.073),
    dy:-(1.4+Math.random()*3.5),
    width:.6+Math.random()*.75,
    length:.04+Math.random()*.34,
    life:145+Math.random()*133, white:i%3===0,
  }));
}

export function createHitFeedback() {
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let states, events;
  function reset(){
    events=[];
    states=laneColors.map(()=>({down:-Infinity,up:-Infinity,error:-Infinity,hit:null}));
  }
  reset();
  function press(id,grade,errorMs,noteTime){
    const state=states[id], at=performance.now();
    const event={id,grade,errorMs,noteTime,at};
    const partner=events.find(e=>e.id!==id && e.noteTime===noteTime && at-e.at<=400);
    events=partner && Number.isFinite(noteTime)?[partner,event]:[event];
    state.down=at;
    state.up=Infinity;
    if(power[grade]){
      state.error=-Infinity;
      state.hit={grade,at,errorMs,pieces:splinters(power[grade])};
    }else{
      state.hit=null;
      state.error=at;
    }
  }
  function release(id){states[id].up=performance.now()}
  function miss(id){
    const state=states[id];
    state.error=performance.now();
    state.hit=null;
    events=[{id,grade:'MISS',at:state.error}];
  }
  function render(c,{w,h,now,time,lanes,notes,beat}){
    const n=lanes.length, top=h*.226, cx=w/2;
    // Keep in sync with .touch-lanes. The entire area below contact accepts taps.
    const keys=h-Math.max(44,Math.min(112,h*.13));
    const base=keys-Math.max(46,h*.125);
    const width=Math.min(w*.96,760), unit=width/n;
    const size=Math.max(8,Math.min(19,unit*.195,h*.029));
    const depth=(h-keys)*.76;
    const x=(index,p)=>cx+(index-n*.5)*unit*(.19+.81*p);
    const y=p=>top+(base-top)*p;
    const progress=remaining=>{
      const t=1-remaining/2.3;
      return t>0?t*(.54+.46*t*t):t;
    };
    const cut=Math.min(depth*.27,unit*.11);
    const g={x,y,n,progress,cx,top,base,keys,unit,depth,size,cut};
    c.save();
    highway(c,g,time,beat);
    let kick=0, bank=0;
    lanes.forEach(({id},index)=>{
      const state=states[id];
      key(c,g,index,id,state,now,reduced.matches);
      target(c,g,index,id,state,now);
    });
    strikeLine(c,g);
    lanes.forEach(({id},index)=>{
      const state=states[id];
      if(state.hit){
        const age=Math.max(0,now-state.hit.at);
        if(age<590){
          burst(c,g,index,id,state.hit,age,reduced.matches);
          const recoil=(1-ease((age-25)/225))*power[state.hit.grade];
          kick=Math.max(kick,recoil);
          bank+=recoil*(2*index+1-n)/n;
        }else state.hit=null;
      }
    });
    for(const group of notes){
      const p=progress(group.time-time);
      if(p<0||p>progress(-.155))continue;
      group.lanes.forEach((id,i)=>{
        if(group.judged[i])return;
        note(c,g,lanes.findIndex(l=>l.id===id),id,p);
      });
    }
    if(time<0){
      c.textAlign='center';
      c.font='900 '+Math.min(62,h*.065)+'px Orbitron, sans-serif';
      c.fillStyle='#ceff6b';
      c.shadowColor='#03081a';
      c.shadowBlur=6;
      c.fillText(String(Math.min(4,Math.ceil(-time/beat))),cx,h*.203);
      c.shadowBlur=0;
    }else grades(c,g,events,now,reduced.matches);
    ship(c,g,reduced.matches?0:kick,reduced.matches?0:bank);
    c.restore();
  }
  return {press,release,miss,render,reset};
}
