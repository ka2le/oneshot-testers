// A separate scene clock lets the caller freeze the universe with the music.
// No timers, RAF, audio calls or inputs live on this canvas.
const skies = [
  new URL('./sky/0.webp', import.meta.url),
  new URL('./sky/1.webp', import.meta.url),
  new URL('./sky/2.webp', import.meta.url),
  new URL('./sky/3.webp', import.meta.url),
  new URL('./sky/4.webp', import.meta.url),
];
const light = ['#76edff', '#ffc782', '#71ffe0', '#ff9865', '#c4a0ff'];
const scatter = ['#a38bff', '#ff737d', '#4899ff', '#ff60bc', '#687dff'];
const tau = Math.PI * 2;
const clamp = x => Math.max(0, Math.min(1, x));
const wrap = x => x - Math.floor(x);

// Bake irregular facets and a cold backlight once per small rock.
function makeRock(random) {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 144;
  const c = tile.getContext('2d');
  c.translate(72, 72);
  const height = .57 + .43 * random();
  const point = (angle, distance) => [
    Math.cos(angle) * distance, Math.sin(angle) * distance * height,
  ];
  const ring = Array.from({ length: 14 }, (_, i) =>
    point((i + random() * .52) * tau / 14, 43 + random() * 27));
  const inside = ring.map(([x, y]) => [x * .62 + random() * 7, y * .49 + random() * 8]);
  const center = [random() * 14, random() * 13];
  function facet(a, b, d, intensity) {
    const n = Math.round(intensity * (random() * .75 + .25));
    c.fillStyle = c.strokeStyle = 'rgb(' + (8 + n) + ',' + (11 + n*1.17) + ',' + (25 + n*1.45) + ')';
    c.beginPath();
    c.moveTo(...a); c.lineTo(...b); c.lineTo(...d);
    c.closePath(); c.fill(); c.stroke();
  }
  for(let i=0;i<ring.length;i++) {
    const next = (i + 1) % ring.length;
    const a=ring[i], b=ring[next], u=inside[i], v=inside[next];
    const sun = clamp((-a[0] - a[1] * 1.2) / 82);
    facet(a, b, u, 18 + sun * 126);
    facet(u, b, v, 14 + sun * 64);
    facet(u, v, center, 8 + sun * 37);
    c.strokeStyle = 'rgba(255,221,176,' + sun + ')';
    c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke();
  }
  return tile;
}

export function createSpaceScene(canvas) {
  const ctx=canvas.getContext('2d', { alpha: false });
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  let width=1, height=1, ratio=1, shade, veil, chartShadow, lastTime, lastMode, lastTheme;
  let clock=0, distance=0, disposed=false, frozenFrame=false;
  let seed=739;
  const random=() => (seed=Math.imul(seed,1664525)+1013904223>>>0) / 4294967296;
  const images=skies.map(url => {
    const image=new Image();
    image.decoding='async';
    image.src=url.href;
    return image;
  });
  const rocks=Array.from({ length:8 },()=>makeRock(random));
  const stars=Array.from({ length:640 },()=>{
    const angle=random()*tau;
    const radius=.035+Math.sqrt(random())*.37;
    return { x:Math.cos(angle)*radius, y:Math.sin(angle)*radius, z:random(), phase:random()*tau };
  });
  const belt=Array.from({ length:156 },(_,i)=>({
    side:i%2?1:-1, x:.08+random()*.22, y:random()-.5, z:random(),
    radius:.004+.021*random()**3, angle:random()*tau, tile:rocks[i%rocks.length],
  }));

  function resize(w,h,dpr=window.devicePixelRatio || 1) {
    width=Math.max(1,w); height=Math.max(1,h);
    frozenFrame=false;
    // Reserve most of the GPU budget for the notes in the foreground.
    ratio=Math.min(dpr,2,Math.sqrt(2350000/(width*height)));
    canvas.width=Math.round(width*ratio);
    canvas.height=Math.round(height*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    shade=ctx.createLinearGradient(0,0,width,0);
    for(const [x,a] of [[0,.09],[.30,.16],[.44,.68],[.56,.68],[.70,.22],[1,.09]]) {
      shade.addColorStop(x,'rgba(2,5,16,'+a+')');
    }
    veil=ctx.createLinearGradient(0,0,0,height);
    veil.addColorStop(.24,'rgba(3,6,15,0)');
    veil.addColorStop(.54,'rgba(3,6,15,.88)');
    veil.addColorStop(.86,'#03060f');
    // Keep the outside edge of each ring from washing out route metadata.
    const edge=Math.min(width*.49,670);
    chartShadow=ctx.createLinearGradient(0,0,width,0);
    chartShadow.addColorStop(0,'rgba(3,6,15,.4)');
    chartShadow.addColorStop(edge/width,'rgba(3,6,15,.84)');
    chartShadow.addColorStop((edge+width*.09)/width,'rgba(3,6,15,0)');
  }

  function halo(x,y,r,color,strength) {
    if(strength<.004)return;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color); g.addColorStop(.28,color+'55'); g.addColorStop(1,color+'00');
    ctx.fillStyle=g;
    ctx.globalAlpha=clamp(strength);
    ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.globalAlpha=1;
  }

  function rock(stone,x,y,r,spin,alpha) {
    if(x<-r||y<-r||x>width+r||y>height+r||r<.6||alpha<.01)return;
    ctx.save();
    ctx.globalAlpha=clamp(alpha);
    ctx.translate(x,y);
    ctx.rotate(spin);
    ctx.drawImage(stone.tile,-r,-r,r*2,r*2);
    ctx.restore();
  }

  function render({ time=0, beat=0, energy=0, progress=0, theme=0,
    impulse=0, paused=false, mode='menu', reducedMotion=motion.matches }={}) {
    if(disposed)return;
    if (!images[theme])theme=0;
    const play=mode==='play';
    const portrait=play ? width<height : width<=700 && width<height*1.1;
    if(paused && frozenFrame && lastMode===mode && lastTheme===theme) {
      lastTime=time;
      return;
    }
    frozenFrame=paused && !!images[theme].naturalWidth;
    if(lastMode!==mode||lastTheme!==theme||time<lastTime-.25) {
      clock=0;distance=0;lastTime=time;
    }
    const dt=(paused||reducedMotion)?0:Math.min(.1,Math.max(0,time-lastTime));
    lastTime=time;lastMode=mode;lastTheme=theme;
    clock+=dt;
    energy=clamp(energy);progress=clamp(progress);
    const pulse=reducedMotion?0:Math.exp(-wrap(beat)*6);
    const kick=reducedMotion?0:clamp(impulse);
    const thrust=play&& !reducedMotion ? .42+energy*.41+progress*.27+kick*.15 : 0;
    distance+=dt*(play?.23+thrust*.44:.019);
    const w=width,h=height;
    const image=images[theme];
    const drift=Math.sin(clock*.13);
    const scale=play ? 1.26+(reducedMotion ? 0 : progress*.21) : 1.03;
    const skyHeight=portrait
      ? (play ? h*1.08 : Math.max(.91*w, Math.min(h*.78,w*1.22)))*scale
      : Math.max(h,w*9/16)*scale;
    const skyWidth=skyHeight*16/9;
    const x=w*(portrait ? (play ? .87 : .56) : (play ? .795 : .72))+drift*w*.006;
    const y=Math.min(.39*skyHeight, h*(portrait ? (play ? .20 : .205) : (play ? .31 : .40)))
      +Math.sin(clock*.2)*h*.007;
    const focusX=w*.5, focusY=h*.28;
    ctx.fillStyle='#03060f';ctx.fillRect(0,0,w,h);
    if(image.naturalWidth) {
      ctx.globalAlpha=play && theme===3 ? (portrait ? .62 : .82) : 1;
      ctx.drawImage(image,x-.72*skyWidth,y-.4*skyHeight,skyWidth,skyHeight);
      ctx.globalAlpha=1;
    }

    // Fragments in the inclined ring cross in front only on the near arc.
    if(theme===1) {
      for(const stone of belt) {
        const a=stone.angle+clock*.047;
        const u=(.31+stone.x*.43)*Math.cos(a);
        const v=(.31+stone.x*.43)*Math.sin(a)*.24+stone.y*.045;
        if(v<0 && u*u+v*v<.05)continue;
        rock(stone,x+skyHeight*(.949*u-.315*v),y+skyHeight*(.315*u+.949*v),
          stone.radius*skyHeight*(v>0?.76:.33),stone.z+clock*.19,.92);
      }
    }
    ctx.fillStyle=play ? shade : portrait ? veil : chartShadow;
    ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='lighter';
    const glow=play ? .055+energy*.065+kick*.15+pulse*.11 : .065+.036*Math.sin(clock*1.2);
    halo(x,y,skyHeight*.46,light[theme],glow*(theme===4?.38:1));
    if(play) {
      halo(focusX,focusY,h*.30,scatter[theme],.34+glow*.5);
      halo(focusX,focusY,h*.105,light[theme],.35+glow);
    }
    if(theme===3&&!reducedMotion) {
      for(let i=0;i<2;i++) {
        const wave=wrap(clock*.22+i*.5);
        ctx.strokeStyle=light[theme];
        ctx.globalAlpha=Math.sin(wave*Math.PI)*.17;
        ctx.lineWidth=skyHeight*(.002+wave*.006);
        ctx.beginPath();ctx.arc(x,y,skyHeight*(.1+wave*.34),0,tau);ctx.stroke();
      }
      ctx.globalAlpha=1;
    }

    // Camera-space particles advance along z. Integrating velocity avoids
    // discontinuities when audio energy changes between notes.
    const trails=play ? .002+.055*thrust*thrust : .001;
    const count=Math.floor(Math.min(640,170+w*h/3400)*(play?1:.4));
    for(let i=0;i<count;i++) {
      const star=stars[i];
      const z=1.05-wrap(star.z+distance);
      const dx=star.x*w/z,dy=star.y*h/z;
      const sx=focusX+dx,sy=focusY+dy;
      if(sx<0||sx>w||sy<0||sy>h) continue;
      const t=trails/(z+trails);
      const bright=i%8===0;
      const alpha=clamp((1.05-z)*2.4)*(bright ? .9 : .55);
      ctx.globalAlpha=alpha*(play ? .19+.81*clamp(Math.abs(dx)/w*3) : .46+.33*Math.sin(clock+star.phase));
      const color=bright ? '#ecfaff' : i%3===0 ? scatter[theme] : light[theme];
      const tailX=sx-dx*t-.25, tailY=sy-dy*t-.25;
      if(play && t>.05) {
        const trail=ctx.createLinearGradient(sx,sy,tailX,tailY);
        trail.addColorStop(0,color);
        trail.addColorStop(1,color+'00');
        ctx.strokeStyle=trail;
      } else ctx.strokeStyle=color;
      ctx.lineWidth=Math.min(2.4,(bright ? .9 : .51)/z);
      ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(tailX,tailY);ctx.stroke();
    }
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    if(play) {
      const size=Math.min(w,h);
      const n=theme===1?116:theme===3?10:24;
      for(let i=0;i<n;i++) {
        const stone=belt[i];
        const z=1.05-wrap(stone.z+distance*.62);
        const dx=stone.side*stone.x*w/z;
        const dy=(stone.y*.48+stone.side*stone.x*.22)*h/z;
        const opacity=clamp((Math.abs(dx)/w-.165)*5.5)*clamp((1.05-z)*3);
        rock(stone,focusX+dx,focusY+dy,stone.radius*size/z,clock*.31+stone.angle*.14,opacity);
      }
    }
  }

  function dispose() {
    disposed=true;
    images.length=0;rocks.length=0;belt.length=0;stars.length=0;
  }
  return { resize,render,dispose };
}
