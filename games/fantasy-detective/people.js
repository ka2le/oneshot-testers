// Pigments run from shadow through midtone and light to the reflected edge.
// A sprite and its portrait share their dyes, complexion, metals and hair.
const shade = s => s.split(' ').map(v => '#' + v)
const ink = '#231d32', cream = '#fff1c8'
const gold = shade('754132 ca7739 ffc957 fff097')
const iron = shade('31405c 50637c 83b3c2 d1f0e2')
const boot = shade('432a34 744042 b06345 e4a361')
const teal = shade('163749 205765 308481 70b79d')
const red = shade('742843 b63d42 e86640 ffad64')
const indigo = shade('292449 403669 525798 7795ca')
const ivory = shade('735967 b19084 e7c99c fff1c8')
const black = shade('211d31 332639 583749 9a5d50')
const copper = shade('5e2536 9c3836 ce5739 ff9c54')
const silver = shade('545065 888091 c9bdbb fff1d6')
const plum = shade('391e40 662955 9a426a d2757a')
const sunflower = shade('91402d d57529 f9b132 ffe77d')
const sky = shade('283856 426490 67a8bc b7decb')
const pine = shade('254041 3d6960 79a161 b9ce71')
const clay = shade('693244 b45945 e5985a ffd07e')
const peach = shade('813547 c96a51 f5ac75 ffdb9c')
const rose = shade('88374b d3745e f5b68b ffe2af')
const chestnut = shade('4a243b 84403e b16047 ec9757')

function model(skin,hair,coat,accent,eyes,height,width,head){
  return {skin,hair,coat,accent,eyes:'#'+eyes,height,width,head}
}
const cast = {
  hero: model(clay,black,indigo,sunflower,'288e8a',31,5,6),
  pip: model(shade('33513a 62833f a0bc48 d9dd6e'),black,red,boot,'a23922',24,4,6),
  keeper: model(shade('75324a b4534b de8860 ffc077'),black,teal,gold,'387a87',31,7,7),
  kit: model(chestnut,black,plum,red,'d9a24e',23,4,6),
  sella: model(peach,copper,teal,gold,'418469',30,5,6),
  corporal: model(shade('3e233b 6c3740 975143 cb7953'),silver,teal,gold,'d99b48',32,5,5),
  smith: model(shade('214047 347169 69af80 c0d97a'),plum,boot,iron,'edb93f',25,5,6),
  nurse: model(pine,black,ivory,red,'73422b',32,7,7),
  miller: model(rose,silver,sky,ivory,'3c7089',28,6,6),
  maker: model(shade('23434a 3f7765 7aaa76 bfd986'),black,plum,sunflower,'984a36',31,7,7),
  beek: model(clay,shade('703240 b55c3b e79948 ffce74'),gold,ivory,'3e655d',30,5,6),
  rill: model(rose,silver,plum,gold,'396a78',32,5,6)
}

// Rasterize all curves and diagonals onto the logical pixel grid.
function pen(ctx) {
  function box(c,x,y,w=1,h=1) {
    ctx.fillStyle = c
    ctx.fillRect(x,y,w,h)
  }
  function line(c,x,y,...p) {
    ctx.fillStyle = c
    for (let i=0;i<p.length;i+=2) {
      const dx=p[i]-x, dy=p[i+1]-y, n=Math.max(Math.abs(dx),Math.abs(dy))||1
      for(let j=0;j<=n;j++) ctx.fillRect(x+Math.round(j*dx/n),y+Math.round(j*dy/n),1,1)
      x+=dx; y+=dy
    }
  }
  function disk(c,x,y,w,h=w) {
    ctx.fillStyle=c
    for(let i=-h;i<=h;i++){
      const d=Math.floor(w*Math.sqrt(1-i*i/((h+.35)*(h+.35)))+.35)
      ctx.fillRect(x-d,y+i,d*2+1,1)
    }
  }
  function poly(c,...p) {
    let y0=Infinity,y1=-Infinity
    for(let i=1;i<p.length;i+=2) {y0=Math.min(y0,p[i]); y1=Math.max(y1,p[i])}
    ctx.fillStyle=c
    for(let y=y0;y<=y1;y++){
      const a=[]
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
        if((p[i+1]>y)!==(p[j+1]>y)){
          a.push(Math.round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])))
        }
      }
      a.sort((a,b)=>a-b)
      for(let i=0;i<a.length;i+=2) ctx.fillRect(a[i],y,1+a[i+1]-a[i],1)
    }
    line(c,...p,p[0],p[1])
  }
  return {box,line,disk,poly}
}

const frames = new Map()
function paint(ctx,key,w,h,render) {
  let frame=frames.get(key)
  if(!frame) {
    frame=document.createElement('canvas')
    frame.width=w; frame.height=h
    render(frame.getContext('2d'))
    frames.set(key,frame)
  }
  ctx.drawImage(frame,0,0)
}

function faceSprite(ctx,id,m,angle,blink,emotion) {
  const {box:b,line:l,disk:d,poly:p}=pen(ctx)
  const {skin:s,hair:h,head:w}=m
  const back=angle>2, side=angle===2, front=angle===0, shift=front?0:side?3:2
  const orc=id==='nurse'||id==='maker', gob=id==='pip'||id==='smith', elf=id==='corporal'||id==='beek'
  const eye=emotion==='surprised'?0:1
  if(id==='rill'||id==='sella'){
    d(ink,-3,-5,4,4); d(h[1],-3,-5,3,3); b(h[2],-5,-7,4,2); b(h[3],-4,-7,2)
    b(gold[2],-6,-4,6)
  }
  if(id==='kit') for(const i of [-1,1]) {
    d(ink,i*5,-3,4,4); d(h[1],i*5,-3,3,3); b(h[2],i*5-2,-6,4); b(h[3],i*5-2,-5)
  }
  d(ink,0,0,w,6)
  d(h[1],0,-1,w-1,5)
  if(!back){
    const x=side?2:shift?1:0
    d(s[0],x,1,w-1-x,4)
    d(s[2],x+1,1,w-2-x,4)
    b(s[1],x-w+2+x,-1,2,5)
    b(s[1],x-2,5,5)
    b(s[3],w-3,2,2)
    if(side||orc||gob){
      b(ink,w-1,1,2,2); b(s[2],w-1,1,2); b(s[3],w,1)
    }
    b(h[1],-w+1,-2,2+x,5)
    if(side) b(h[1],-w+1,-2,6,5)
    for(const i of (side?[-1]:[-1,1])){
      const xx=side?3:shift+(i<0?-2:2)
      if(blink||emotion==='happy'){
        b(ink,xx,eye)
        b(ink,xx-1,eye+(blink?0:1))
      } else {
        b(cream,xx-1,eye-1,1,2)
        b(ink,xx,eye-1,1,emotion==='surprised'?3:2)
        if(emotion==='worried') l(h[0],xx-i,eye-3,xx+i,eye-2)
        if(emotion==='angry') l(h[0],xx-i,eye-2,xx+i,eye-3)
      }
    }
    if(id==='keeper'){
      d(h[0],shift-2,4,3,1); d(h[0],shift+2,4,2,1)
      b(copper[2],shift-1,2,3); b(s[3],shift,2)
    }else{
      b(s[0],shift-1,3,2,emotion==='surprised'?2:1)
      if(orc){b(cream,shift-3,2,1,2); b(cream,Math.min(w-1,shift+2),2,1,2)}
    }
    if(id==='smith'){
      d(ink,shift-2,0,2); d(iron[2],shift-2,0,1); b(cream,shift-3,-1); b(ink,shift-2,0)
    }
    if(id==='kit') b(ink,shift-4,2,2)
  }
  if(orc||gob||elf) for (const i of (angle===2||angle===3?[-1]:[-1,1])){
    const x=i*(w-1)+(side&&i<0?4:0), len=elf?5:gob?6:3
    p(ink,x,-1,x+i*len,-3,x+i*(len-2),1,x,3)
    p(s[1],x,0,x+i*(len-1),-2,x+i*(len-3),1,x,2)
    l(s[3],x,0,x+i*(len-1),-2)
    if(id!=='pip'&&i<0) b(gold[2],x-1,2,1,2)
  }
  if(back){
    b(h[2],-w+2,-4,w+2,2)
    l(h[2],-w+1,-1,-w+1,1,-w+3,3)
    b(h[3],-2,-4,3)
    if(id==='corporal') b(cream,1,1,2,2)
    if(angle===3) {
      b(s[0],w-1,0,1,4)
      b(s[2],w,0,1,3)
      b(h[1],-w+1,-1,3,3)
    }
  }
  switch(id) {
    case 'hero':{
      p(ink,-7,-5,-5,-10,1,-10,4,-9,6,-5,10,-4,10,-2,5,-2,0,-1,-6,0,-10,-1,-10,-3)
      p(indigo[1],-6,-4,-4,-9,1,-9,4,-7,5,-4)
      b(indigo[2],-4,-9,5); b(indigo[2],-5,-8,2,3)
      l(gold[1],-5,-5,-2,-4,5,-5)
      b(gold[2],-5,-6,3,2); b(gold[3],-4,-7,1,3)
      p(indigo[2],-9,-3,-6,-4,0,-3,7,-4,9,-3,1,-2,-7,-1)
      l(indigo[3],-9,-3,-6,-4,-5,-4)
      b(indigo[3],-7,-2,4)
      l(indigo[3],-5,-8,-4,-9,0,-9)
      b(indigo[3],6,-4,3)
      return
    }
    case 'keeper':
      p(ink,-7,-1,-7,-4,-4,-7,3,-7,7,-4,7,-1)
      p(iron[1],-6,-2,-6,-4,-3,-6,3,-6,6,-4,6,-2)
      l(iron[2],-5,-3,-3,-5,3,-6,5,-4)
      b(iron[3],-3,-5,2)
      b(gold[1],-7,-2,15); b(gold[2],-4,-2,11)
      b(ink,-1,-9,4,2); b(teal[2],-3,-9,4,2); b(teal[3],-3,-9,3)
      if(!back){b(gold[1],shift,-5,1,4); b(gold[3],shift,-3)}
      return
    case 'beek':
      p(ink,-10,-2,-10,-4,-6,-5,-4,-8,3,-8,5,-6,6,-5,10,-4,10,-2)
      p(gold[1],-9,-3,-5,-5,-4,-7,3,-7,5,-5,9,-3)
      b(teal[1],-5,-5,11); b(gold[2],-4,-7,7)
      b(gold[2],-8,-4,17); b(gold[3],-7,-4,5)
      for(const i of [-1,1]) {b(ivory[2],i*7,-1,1,7); b(ivory[3],i*7,4,1,2)}
      return
    case 'pip': case 'smith':
      p(ink,-6,-2,-6,-5,-3,-7,2,-7,6,-4,6,-2)
      p(boot[1],-5,-3,-5,-5,-2,-6,2,-6,5,-4,5,-3)
      b(boot[2],-4,-5,6); b(gold[1],-5,-3,11)
      if(!back&&id==='pip') for(const i of (side?[-1]:[-1,1])){
        const x=shift+i*2
        d(ink,x,-4,2); b(gold[2],x-1,-5,3,3); b(teal[2],x-1,-5,2,2); b(cream,x-1,-5)
      }
      if(id==='smith') b(iron[3],-5,-4,2,2)
      return
    case 'miller':
      d(ink,-5,-3,3); d(sky[1],-5,-3,2)
      p(ink,-6,-1,-6,-5,-3,-7,3,-7,6,-4,6,-2)
      p(sky[1],-5,-2,-5,-5,-3,-6,3,-6,5,-4,5,-3)
      l(sky[2],-5,-3,-2,-5,3,-6,5,-4)
      b(cream,-4,-4); b(cream,1,-5); b(silver[3],-5,-2,2,3)
      return
    case 'kit':
      l(red[1],-5,-2,-3,-5,3,-5,5,-2)
      l(red[2],-5,-3,-3,-6,3,-6,5,-3)
      b(red[3],-3,-5,2); l(gold[2],-5,1,-6,-3)
      return
  }
  if(!back){
    p(h[1],-w+1,-1,-w+2,-4,-1,-5,w-2,-4,w-2,-2,shift+1,-3,shift-2,-1,shift-2,-2)
    l(h[2],-w+1,-2,-w+3,-4,1,-5,3,-4)
    b(h[3],-2,-4,3)
    if(id==='rill') b(gold[3],-5,2,1,3)
  }
  if(id==='maker'||id==='corporal'||id==='sella'){
    b(id==='maker'?gold[1]:teal[1],-4,-5,7)
    b(gold[2],-5,-4,2,2)
  }
}

function sprite(ctx,id,m,angle,phase,beat,blink,emotion,action) {
  const {width:w,coat:c,accent:a,skin:s,height}=m
  const {box:b,disk:d,poly:p,line:l}=pen(ctx)
  const stride=[0,3,4,2,0,-3,-4,-2][phase]
  const side=angle===2, back=angle>2, straight=angle===0||angle===4
  const fx=straight?0:side?1:.75, fy=side?0:back?-1:1
  const walking=phase>=0
  const level=walking?[0,1,1,0][phase%4]:beat
  const reach=walking?stride:0
  const top=1-height+(id==='hero'?10:8)+level
  const shoulder=top+5, waist=(height<26?-5:-7)+level
  const uniform=c===teal, robe=id==='miller'||id==='beek'||id==='rill'||id==='maker'
  const shadow='#17203261'
  d(shadow,0,-1,w+3,2)
  function leg(sideSign){
    const step=sideSign*reach
    const x=Math.round(sideSign*(straight?3:side?0:2)+step*fx)
    const lift=walking?[3,1,0,0,0,0,0,1][(phase+(sideSign<0?4:0))%8]:0
    const y=-1-lift+Math.round(step*fy*(straight ? .4 : .25))
    p(ink,sideSign*2-2,waist,sideSign*2+2,waist,x+2,y,x-2,y)
    b(boot[0],x-1,y-4,3,4); b(boot[1],x-1,y-3,3)
    b(ink,x-2,y-1,side?6:5,2)
    b(boot[1],x-1,y-1,3+(fx?1:0),1)
    b(boot[2],x+1,y-1)
    if(id==='hero') b(boot[2],x-1,y-3,3)
  }
  leg(1); leg(-1)
  if(id==='hero'){
    const tail=walking?(straight?1:3)+[0,1,1,0][phase%4]:beat
    p(ink,-3,shoulder,-6,shoulder+3,-7-tail,waist+3,-3,waist+2,4,waist+2,5,waist)
    p(c[1],-3,shoulder,-6-tail,waist+2,0,waist,4,waist+1,4,waist-1)
    l(c[2],-6-tail,waist+2,-3,waist+1)
    if(!back){
      const tip=shoulder+(walking?[4,3,2,1,0,1,2,3][phase]:3+beat)
      p(ink,-3,shoulder-1,-9-tail,shoulder,-12-tail,tip,-9-tail,tip+1,-5,shoulder+3)
      p(a[2],-4,shoulder,-8-tail,shoulder+1,-11-tail,tip,-9-tail,tip,-6,shoulder+2)
      b(a[3],-9-tail,tip,2)
    }
  }
  function arm(i){
    const x=i*(w-(side?3:1)), y=shoulder+1
    let hx=x-Math.round(i*reach*fx), hy=Math.min(waist+1,y+5)-Math.round(i*reach*fy/2)
    if(action==='cast'){hx=i*(w+4);hy=top-1+beat}
    if(action==='work'||id==='kit'){
      hx=(straight?0:3)+i*2; hy=shoulder+3+(i<0?-beat*2:1)
    }
    if(action==='point'&&i===1){hx=10;hy=y-2}
    const ex=Math.round((x+hx)/2)+i,ey=Math.round((y+hy)/2)
    const col=uniform?c:id==='maker'||id==='miller'||id==='pip'?ivory:c
    p(ink,x-2,y-1,x+2,y-1,ex+2,ey,hx+2,hy,hx-2,hy,ex-2,ey)
    p(col[1],x-1,y,x+1,y,ex+1,ey,hx+1,hy,hx-1,hy,ex-1,ey)
    l(col[2],x-1,y,ex-1,ey)
    if(uniform) b(gold[2],x-1,y,3)
    if(id==='hero') b(c[3],ex-1,ey,2)
    d(ink,hx,hy,2,2); b(s[1],hx-1,hy-1,3,3); b(s[2],hx,hy-1,2,2)
    b(s[3],hx+1,hy-1)
    if(action==='cast') {
      l(ink,hx-i*2,hy-2,hx-i,hy-4,hx+i*2,hy-3,hx+i*2,hy)
      b(s[2],hx-1,hy-2,3); b(s[3],hx-i,hy-3,1,2)
      b(s[3],hx+i*2,hy-2)
    }
    if(action==='point'&&i===1){b(ink,hx+2,hy-2,3,3); b(s[3],hx+2,hy-1,3)}
    if(action==='work'&&i<0&&id==='smith'){
      b(ink,hx,hy-5,1,5);b(iron[1],hx-1,hy-5,4,2);b(iron[3],hx-1,hy-5,3)
    }
  }
  if(!straight) arm(1)
  const hem=robe?-3+level:waist+1
  const flare=robe?1:0
  p(ink,-w,shoulder,0,shoulder-2,w,shoulder,w+flare,hem,-w-flare,hem)
  p(c[1],1-w,shoulder,0,shoulder-1,w-1,shoulder,w-1+flare,hem-1,1-w-flare,hem-1)
  p(c[2],0,shoulder,w-1,shoulder,w-1+flare,hem-1,2,hem-1)
  b(c[0],-w+1,shoulder+1,2,hem-shoulder-1)
  if(robe){
    b(c[0],1-w-flare,hem-1,w*2+1)
    b(c[3],w-2,hem-3,2)
    b(c[2],1-w,hem-2,2)
    b(a[2],2-w,waist-2,w*2-3)
    if(back) l(c[0],-1,waist,-2,hem-1)
  }
  if(!back) {
    const shift=straight?0:side?3:2
    if(id==='pip'||id==='maker'||id==='smith'||id==='miller'||id==='beek'){
      b(a[1],shift-3,shoulder,5,hem-shoulder-1); b(a[2],shift-2,shoulder,4,hem-shoulder-1)
      b(a[3],shift-2,shoulder+2,4)
      b(a[1],shift-2,hem-4,3,2)
    }else if(uniform||id==='hero') {
      l(boot[0],w-2,shoulder,-w+1,waist-1); l(boot[2],w-1,shoulder,-w+2,waist-1)
      b(boot[0],1-w,waist-1,w*2-1); b(gold[2],shift-1,waist-1,2)
      b(gold[3],shift+1,shoulder+1,2)
      if(uniform) b(gold[2],1-w,hem-1,w*2-1)
    }
    if(id==='nurse'){
      l(ivory[3],-w+2,shoulder+1,shift,shoulder+4,w-2,shoulder+1)
      b(red[1],shift-1,shoulder+2,3,2); b(red[2],shift,shoulder+1,2,2)
      b(ivory[0],shift,waist-1);b(ivory[0],shift,waist-3)
    }
    if(id==='rill'){b(gold[2],shift,shoulder+2,1,hem-shoulder-4); b(red[2],shift-1,shoulder,3,3)}
    if(id==='kit') {b(ivory[1],shift-3,shoulder+1,6,5); b(cream,shift-2,shoulder+1,5,4)}
  }else if(uniform||id==='hero'){
    l(boot[0],w-1,shoulder,1-w,waist-1); l(boot[2],w-1,shoulder+1,2-w,waist-1)
    b(boot[0],1-w,waist-1,w*2-1); b(gold[2],1-w,hem-1,w*2-1)
  }
  if(straight) arm(1)
  arm(-1)
  ctx.save()
  ctx.translate(side?1:0,top)
  faceSprite(ctx,id,m,angle,blink,emotion)
  ctx.restore()
  if(action==='cast'&&!back){
    for (const i of [-1,1]) {
      const x=i*(w+4)
      l(ink,x-i*2,top+2,x,top+4,x+i,top+4,x+i*2,top+2)
      b(s[1],x-1,top+1,3,3);b(s[2],x-1,top,3,3)
      b(s[3],x-i,top-2,1,3);b(s[3],x+i,top-1,1,2)
    }
  }
  if(id==='hero'){
    b(ink,-5,shoulder-1,11,3); b(a[1],-5,shoulder,11,2); b(a[2],-3,shoulder,9); b(a[3],3,shoulder,2)
    if(back) {
      const sway=walking?[0,1,2,1,0,-1,-2,-1][phase]:beat
      p(ink,-2,shoulder,2,shoulder+1,-3+sway,waist+3,-7+sway,waist+2)
      p(a[1],-2,shoulder+1,1,shoulder+1,-3+sway,waist+2,-6+sway,waist+1)
      l(a[2],-2,shoulder+1,-4+sway,waist+1)
    }
  }
  if(id==='maker'||id==='corporal'||id==='beek'){
    const bx=back?-2:-5
    for(let i=0;i<4;i++){const x=bx+i%2; d(ink,x,shoulder-2+i*2,2); d(m.hair[1],x,shoulder-2+i*2,1); b(m.hair[2],x-1,shoulder-2+i*2)}
    b(gold[2],bx,shoulder+5,2)
  }
}

function offset(id){
  return id.charCodeAt(0)*.441+id.length*1.078
}
function closed(t){return t%4.17<.12||(t+1.7)%9.1<.10}

export function drawPerson(ctx,id,x,y,time=0,opts={}) {
  const m=cast[id]
  if(!m) return
  const {dx=0,dy=1,moving=false,emotion='neutral',action='idle'}=opts
  const angle=dx||dy?Math.round(Math.atan2(Math.abs(dx),dy)*4/Math.PI):0
  const phase=moving?Math.floor(time*13)%8:-1
  const t=time+offset(id)
  const beat=Number(Math.sin(t*(action==='work'?7:action==='cast'?12:2.7))>0.63)
  const blink=closed(t)&&!moving
  const key=[id,angle,phase,moving?0:beat,+blink,emotion,action].join('-')
  ctx.save()
  const mirror=dx<0&&angle!==0&&angle!==4
  ctx.translate(Math.round(x)+(mirror?1:0),Math.round(y))
  if(mirror) ctx.scale(-1,1)
  ctx.translate(-20,-38)
  paint(ctx,key,41,43,c=>{
    c.translate(20,38)
    sprite(c,id,m,angle,phase,beat,blink,emotion,action)
  })
  ctx.restore()
}

export function drawPortrait(ctx,id,emotion='neutral',time=0){
  const m=cast[id]
  if(!m) return
  const t=time+offset(id), blink=closed(t), breath=Number(Math.sin(t*2.7)>.63)
  paint(ctx,[id,emotion,+blink,breath].join('/'),80,80,c=>{
    c.translate(0,breath)
    portrait(c,id,m,emotion,blink)
  })
}


// Busts have separate silhouettes for the face, back hair and clothing.
// The eyes and mouth animate on the same pixel plane as the cheek shadows.
function portrait(ctx,id,m,emotion,blink) {
  const {box:b,line:l,disk:d,poly:p}=pen(ctx)
  const {skin:s,hair:h,coat:c,accent:a}=m
  const gob=id==='pip'||id==='smith', elf=id==='corporal'||id==='beek'
  const child=id==='pip'||id==='kit', orc=id==='nurse'||id==='maker'
  const broad=orc||id==='keeper', angular=elf||id==='rill'||id==='hero'
  const worried=emotion==='worried', angry=emotion==='angry', happy=emotion==='happy'
  const surprised=emotion==='surprised', old=id==='rill'||id==='miller'
  const watch=(m.coat===teal)
  const left=broad?16:21, right=broad?68:64, jaw=child?62:broad?64:60
  const eyes=(child?42:old?39:38)+(surprised?-1:0)
  function jewel(x,y,w,g) {
    d(ink,x,y,w+1); d(g[0],x,y,w); d(g[1],x,y-1,w-1)
    d(g[2],x+1,y-1,w-2); b(g[3],x,y-2,2)
  }
  function curl(x,y,r){
    d(ink,x,y,r); d(h[1],x,y-1,r-1)
    d(h[2],x-1,y-2,r-3); d(h[1],x,y,r-3)
    l(h[3],x-2,y-r+2,x+1,y-r+2,x+3,y-r+4)
    l(h[0],x-r+2,y,x-r+4,y+3,x,y+5,x+2,y+3)
  }
  // Shoulders and high collars.
  if(id==='hero'){
    p(ink,0,81,3,68,11,62,18,61,10,47,38,53,61,49,59,61,71,68,79,80)
    p(c[0],1,80,5,69,16,63,13,50,53,58,68,68,77,80)
    p(c[1],4,79,7,70,19,64,28,69,23,80)
    p(c[2],5,79,9,70,16,66,21,66,12,71)
    l(c[3],5,74,9,69,14,67)
    p(c[2],53,61,69,69,74,79,65,75)
    p(boot[0],11,80,23,65,30,67,21,80)
    l(boot[2],15,78,25,66)
    jewel(19,77,3,gold)
  }else if(watch){
    p(ink,0,80,2,70,7,66,17,62,16,54,24,51,60,51,61,59,74,65,79,74,79,80)
    p(c[0],1,79,4,70,12,65,24,60,56,59,72,65,78,75,78,80)
    p(c[1],9,80,13,67,23,62,37,67,50,71,57,61,72,69,75,81)
    p(c[2],22,68,32,68,45,73,54,73,62,70,69,71,72,80,36,80)
    p(gold[0],7,67,22,59,30,67,28,72,7,77)
    p(gold[2],5,68,21,61,27,66,28,69,7,74)
    p(gold[1],8,69,23,63,20,68,9,72)
    l(gold[3],7,68,19,63,23,63)
    l(gold[0],12,69,15,73); l(gold[0],17,67,20,72)
    p(ink,16,53,23,49,51,56,60,53,62,62,51,73,37,71,19,65)
    p(c[0],19,55,26,54,52,60,59,56,60,61,51,70,24,65)
    l(gold[1],18,55,31,59,49,66,59,59)
    l(gold[2],20,55,37,60,49,65,59,58)
    l(c[3],50,72,48,79)
    p(boot[0],25,81,33,81,64,62,61,59)
    l(boot[2],27,80,61,60)
    if(id==='corporal'){
      // Paired stripes on the patrol officer's sash.
      l(gold[1],40,76,45,76,45,70)
      l(gold[3],40,75,44,75,44,70)
      l(gold[2],45,72,49,72,49,67)
    }else{
      jewel(48,72,4,gold)
      if(id==='sella') jewel(48,72,2,sky)
    }
  }else if(id==='rill'){
    p(ink,0,80,5,68,18,63,8,43,11,35,65,38,74,46,63,65,75,71,79,81)
    p(plum[0],4,79,8,69,23,63,10,42,16,38,66,42,71,47,61,65,73,72,78,80)
    p(plum[1],6,81,9,71,22,65,13,44,31,54,46,66,63,55,59,66,73,73,75,80)
    p(plum[2],10,80,13,72,23,68,41,75,22,73)
    l(gold[2],10,46,14,48,23,64,46,71,63,63,70,47)
    l(plum[3],21,60,31,61,39,69,32,66)
    l(plum[3],10,73,16,69,22,69)
    for(let i=0;i<8;i++) d(cream,18+i*5,64+Math.round(10*Math.sin(i*.39)),1)
    jewel(47,73,6,gold); jewel(47,73,4,red)
  }else{
    const w=child?12:orc?0:4
    p(ink,w,81,w+3,72,13+w,65,28,59,30,51,53,52,55,60,70-w,65,77-w,73,79-w,81)
    p(c[0],w+2,81,w+5,72,w+14,66,30,60,54,61,69-w,66,75-w,73,77-w,81)
    p(c[1],w+5,81,w+8,72,28,64,52,62,68-w,66,75-w,73,76-w,81)
    p(c[2],w+6,80,w+10,73,24+w,67,16+w,74,14+w,81)
    p(c[2],40,71,59,64,68-w,66,74-w,72,75-w,80,52,80)
    l(c[3],w+6,78,w+10,72,18+w,68)
    l(c[3],62-w,66,67-w,66,72-w,71)
    p(s[0],28,53,51,55,50,64,44,70,31,64)
    p(s[1],33,59,50,60,45,68)
    if(id==='pip'||id==='smith'||id==='maker'){
      p(a[0],22,64,29,60,37,71,55,69,58,63,64,65,61,80,27,80)
      p(a[1],24,64,28,62,35,73,57,71,60,65,62,66,59,80,30,80)
      p(a[2],35,73,57,71,60,65,61,66,58,73,36,76)
      l(a[3],25,64,31,71)
      jewel(32,72,3,gold); jewel(58,71,2,gold)
      if(id==='maker') {
        b(cream,44,76,3); b(cream,48,76,2); b(gold[1],48,77)
      }
    }else if(id==='nurse'){
      p(ivory[3],19,64,26,58,46,71,38,78,28,74)
      p(ivory[0],38,80,55,59,67,66,59,74)
      p(ivory[3],41,79,56,61,65,66,58,73)
      l(ivory[1],25,62,43,72)
      p(red[1],28,66,37,67,42,74,33,73)
      l(red[3],30,67,37,69,41,73)
      l(pine[1],34,70,44,76)
      jewel(52,77,3,gold)
    }else if(id==='beek'||id==='miller'){
      p(ivory[0],17,64,28,59,46,65,58,59,65,65,56,76,46,80,27,73)
      p(ivory[2],19,63,27,60,45,67,59,61,63,65,55,74,47,78,27,71)
      p(ivory[3],19,64,31,68,51,70,61,63,56,71,40,74,29,71)
      l(ivory[1],31,64,43,70,53,69)
      jewel(47,75,3,id==='miller'?sky:gold)
    }else if(id==='kit'){
      p(red[0],23,63,32,59,45,65,56,61,60,66,50,73,33,71)
      p(red[2],24,63,42,67,56,63,49,69,35,70,30,67)
      l(red[3],32,66,43,68,51,66)
      p(boot[0],29,80,34,81,58,68,54,66)
      l(boot[2],31,80,55,67)
    }
  }
  if(id==='hero'||id==='maker'||id==='sella'||id==='rill'||id==='corporal'||id==='beek'){
    p(ink,14,31,25,17,59,17,66,32,60,55,63,58,52,56,49,61,31,61,25,54,17,59,16,51,11,54)
    p(h[0],16,31,33,19,58,18,65,30,57,53,53,49,33,57,23,51,18,56)
    p(h[1],16,28,28,22,26,47,17,48,14,51)
  }
  if(id==='kit') for(const i of [15,61]){
    d(ink,i,22,13,15); d(h[1],i,22,11,13)
    for(const [x,y,r] of [[-7,1,7],[-2,-8,6],[5,-4,7],[7,4,7],[-3,8,7]]) curl(i+x,22+y,r)
  }
  if(id==='sella'){
    curl(22,16,13); curl(14,22,10)
    p(teal[0],24,11,32,14,31,28,17,35,12,29)
    l(teal[3],22,16,25,22,20,29,14,29)
    l(gold[2],10,10,31,36); jewel(10,10,3,gold)
  }
  if(id==='rill'){
    curl(36,16,15); curl(21,24,12)
    l(gold[2],15,12,22,18,39,19,47,12)
    for(let i=0;i<3;i++) jewel(17+i*8,12+i*2,3,gold)
  }
  if(id==='miller') {
    d(ink,15,23,10); d(sky[1],15,22,9)
    p(sky[0],19,23,3,32,9,40,12,52,23,42)
    l(sky[3],8,24,12,18,17,18)
  }
  // Base head planes. Keep the screen-left temple in shadow.
  d(ink,41,32,42-left,23)
  d(s[0],41,32,41-left,22)
  if(broad) {
    p(ink,16,30,65,26,69,43,68,53,60,63,53,66,34,65,24,60,17,51)
    p(s[1],18,30,62,26,67,42,66,52,59,61,52,64,34,63,24,58,18,50)
    p(s[2],30,23,52,20,63,25,66,41,63,50,63,54,57,60,49,62,37,60,32,53,26,48)
  }else if(angular){
    p(ink,21,32,60,22,64,28,64,41,60,48,59,54,49,62,43,62,26,53,21,46)
    p(s[1],23,33,59,24,62,28,62,41,59,46,57,54,49,60,43,60,26,51,23,45)
    p(s[2],30,26,51,18,61,26,62,41,58,46,56,54,49,59,44,59,39,55,32,47,27,43)
    p(s[1],27,42,39,46,32,48,38,54,29,50)
    p(s[3],31,41,41,43,38,45,33,45)
    p(s[3],55,44,61,40,58,45)
  }else{
    p(ink,21,29,60,24,65,33,65,41,67,47,64,53,59,58,49,jaw+1,41,jaw+1,25,55,21,48)
    p(s[1],23,33,59,25,63,33,63,41,65,47,62,52,58,56,49,jaw,41,jaw,25,53,23,48)
    p(s[2],32,24,53,20,60,26,63,34,63,42,65,47,62,52,56,57,49,jaw-1,41,jaw-1,34,54,28,52,26,43)
  }
  p(s[3],46,24,55,23,59,27,60,30,54,28,49,30,42,28)
  l(s[3],49,jaw-4,46,jaw-3,43,jaw-4)
  if(!angular){
    p(s[3],29,eyes+4,36,eyes+5,40,eyes+4,37,eyes+7,31,eyes+7)
    p(s[3],56,eyes+6,right-2,eyes+3,right-4,eyes+7,58,eyes+7)
  }
  if(elf||gob||orc){
    const y=elf?21:gob?27:33
    const x=orc?3:1
    const farEar=orc?65:62
    p(ink,farEar,35,77,y+1,73,38,farEar+2,46,farEar,45)
    p(s[1],farEar+1,36,75,y+5,72,36,farEar+1,44)
    l(s[3],farEar+1,36,74,y+5)
    p(ink,24,37,x,y,x+2,39,10,48,19,50,24,45)
    p(s[1],23,38,x+2,y+3,x+4,39,11,46,17,49,23,44)
    p(s[2],20,37,x+2,y+3,10,39,14,40,19,45)
    p(s[0],18,39,7,y+6,12,42,16,45)
    l(s[3],x+2,y+3,21,38)
    l(s[2],11,45,16,48,20,45)
    if(!orc) l(s[0],5,y+7,8,37,9,41)
    if(id!=='pip'&&id!=='nurse') {
      l(ink,13,45,11,49,15,53,18,52,20,47)
      l(gold[2],14,45,12,49,15,52,18,51,19,48)
      b(gold[3],12,48,2)
    }
  }else {
    d(ink,21,43,6,7); d(s[1],21,43,5,6)
    l(s[2],17,41,19,39,22,39,24,41,23,45)
    l(s[0],19,43,20,42,21,45)
    if(id==='sella'||old) jewel(20,49,2,id==='sella'?gold:ivory)
    if(id==='rill') {l(gold[2],20,51,20,55); jewel(20,57,3,ivory)}
  }
  function eye(x,y,far){
    const w=(far?4:6)+(child?1:0)
    const ht=surprised?5:(angry||old)?2:child?4:3
    const a=far?x+w:x-w,z=far?x-w:x+w
    const y1=y-ht-1
    const brow=surprised?y1-2:y1-3
    const tip=brow+(worried?3:angry?-2:1),root=brow+(worried?-2:angry?3:0)
    const bc=h[0]
    p(s[1],a,y-2,x,y1-2,z,y-ht,z,y-1,x,y1+4)
    if(blink||happy) {
      const curve=happy?-2:1
      l(ink,a,y+1,x,y+curve,z,y+1)
      l(ink,a,y,x,y+curve-1,z,y)
      b(ink,a-1,y,2)
      if(happy) l(s[1],x-3,y+3,x,y+4,x+2,y+3)
    }else{
      p(ink,a,y-1,x-1,y1,x+1,y1,z,y-ht+2,z,y+1,x+2,y+ht,x-2,y+ht)
      p(cream,a,y,x-1,y1+2,x+1,y1+2,z,y-ht+2,z,y+1,x+2,y+ht-1,x-2,y+ht-1)
      const ix=x+1, r=far?2:3
      d(ink,ix,y,r,ht)
      d(m.eyes,ix,y+1,r-1,ht-1)
      d(ink,ix,y,1,ht-1)
      b('#fffef3',ix-1,y-1,2,2)
      if(child||surprised)b(cream,ix+1,y+1)
      l(ink,a+(far?1:-2),y-2,a,y-2,x-1,y1,x+2,y1,z,y-ht+1)
      if(!far&&id!=='keeper'&&id!=='nurse') l(ink,a-2,y-3,a+1,y-2)
      if(id==='maker'||id==='rill') l(ink,a+(far?2:-2),y-3,a,y-1,x,y1+1)
      if(angry) l(ink,a,y-3,z,y-1)
      if(old||worried) l(s[1],a,y+2,x-1,y+ht+2,x+1,y+ht+2)
    }
    const mid=Math.min(root,tip)-(surprised||worried?1:0)
    p(bc,a,tip,x,mid,z,root,z,root+1,x,mid+1+(broad&&id!=='maker'?1:0),a,tip+1)
    if(h===silver||h===copper)l(h[2],a,tip,x,mid,z,root)
    if(old){
      l(s[1],a,y,a+(far?2:-3),y+1)
      l(s[1],a,y+2,a+(far?1:-2),y+3)
    }
  }
  eye(35,eyes,false)
  eye(55,eyes,true)
  const nose=eyes+(child?6:9)
  if(orc||id==='keeper'){
    p(s[1],45,eyes-1,51,nose-4,56,nose-1,54,nose+2,49,nose+1,45,nose+2,40,nose+1,40,nose-2,44,nose-4)
    p(s[2],46,eyes,48,nose-5,54,nose-1,51,nose,46,nose,43,nose-2)
    l(s[3],47,nose-3,51,nose-2,52,nose-1)
    l(s[0],42,nose+1,44,nose,46,nose+1)
    l(s[0],51,nose+1,53,nose,54,nose+1)
  }else if(child||gob){
    p(s[1],45,nose-2,50,nose,49,nose+2,44,nose+1)
    l(s[3],46,nose-2,49,nose-1)
    b(s[0],45,nose+1,3)
  }else{
    p(s[1],45,eyes-2,47,eyes-2,47,nose-4,52,nose-1,48,nose+1,43,nose)
    p(s[2],47,eyes-2,49,nose-5,52,nose-1,47,nose)
    l(s[3],48,eyes,48,nose-5,51,nose-2)
    l(s[0],43,nose,44,nose-1,47,nose,49,nose)
  }
  const mouth=child?54:broad?55:53
  const lip=(id==='rill'||id==='sella')?red[1]:s[0]
  if(happy) {
    p(ink,38,mouth-2,45,mouth,54,mouth-2,51,mouth+2,47,mouth+4,43,mouth+3)
    p(cream,40,mouth-1,45,mouth,53,mouth-1,49,mouth+1,43,mouth+1)
    b(rose[1],45,mouth+3,4)
  }else if(surprised){
    d(lip,47,mouth,5,4); d(ink,47,mouth,4,3)
    b(cream,45,mouth-2,4); b(rose[1],46,mouth+2,4)
  }else if(worried){
    l(lip,39,mouth+2,44,mouth-1,50,mouth-1,54,mouth+1)
    b(ink,43,mouth,9); b(s[1],45,mouth+2,4)
    b(s[0],39,mouth+1,1,2)
  }else if(angry){
    p(ink,38,mouth+1,42,mouth-2,50,mouth-2,54,mouth,54,mouth+2,41,mouth+2)
    b(cream,42,mouth-1,9,2); b(cream,41,mouth,12)
    l(s[1],39,mouth-3,36,mouth+1)
  }else{
    l(lip,40,mouth-1,44,mouth,51,mouth,53,mouth-1)
    b(ink,43,mouth,8); b(s[1],44,mouth+2,5)
    b(s[3],48,mouth+2,2)
  }
  if(orc) for(const [x,i] of [[37,-1],[56,1]]){
    const length=id==='maker'?3:6
    p(s[0],x+i*3,mouth-length-1,x+i*3,mouth,x+i,mouth+2,x-i*3,mouth+1)
    p(ivory[2],x+i*3,mouth-length,x+i*2,mouth,x,mouth+1,x-i*2,mouth)
    l(cream,x+i*3,mouth-length,x+i,mouth)
  }
  if(old){l(s[1],39,48,36,51,36,54); l(s[1],55,48,57,51,56,54)}
  if(id==='sella'||id==='pip'||id==='beek'||id==='maker') {
    for(const [x,y] of [[30,6],[33,8],[35,6],[38,7],[42,6],[44,5],[52,5],[55,7],[57,6],[59,8]]) b(s[1],x,eyes+y)
  }
  if(id==='kit'||id==='smith'){
    l(black[1],26,eyes+4,33,eyes+6,30,eyes+6)
    l(black[2],27,eyes+6,31,eyes+8)
    b(black[1],35,eyes+7); b(black[2],33,eyes+9)
  }
  // Individually cut hairlines.
  switch(id) {
    case 'hero':
      p(ink,7,30,16,24,52,16,48,22,32,32,29,39,26,34,25,48,19,45,24,41,20,36,15,39,12,49,6,47,10,42,7,43,11,36,5,37)
      p(h[1],8,34,18,24,46,22,29,33,30,28,21,34,14,39,10,43,13,35)
      l(h[2],8,34,17,29,24,29,15,34,12,39)
      l(h[2],19,34,24,31,23,41,21,43)
      p(h[0],39,24,46,19,51,27,45,25,38,30)
      p(ink,0,23,14,20,17,8,25,4,38,3,44,5,57,4,62,7,65,17,76,15,79,18,77,22,67,25,48,26,22,31,6,32,0,30)
      p(indigo[0],1,25,15,22,20,8,29,4,44,7,58,5,61,8,64,18,77,17,78,20,71,23,51,25,21,29,4,30)
      p(indigo[1],18,19,22,8,31,5,44,8,56,6,60,8,61,12,39,18)
      p(indigo[2],19,15,23,8,27,7,43,9,32,9,26,12,28,13,40,13,30,16)
      l(indigo[3],20,13,23,8,28,6,33,7)
      p(boot[1],16,18,31,19,62,12,63,17,32,23,15,22)
      p(gold[1],16,18,31,19,62,12,63,14,32,21,16,20)
      l(gold[2],17,18,30,19,62,12)
      p(indigo[2],1,24,9,21,24,22,47,20,71,17,77,17,70,20,38,24,21,27,5,27)
      l(indigo[3],1,24,9,21,19,22,22,23)
      l(indigo[3],4,25,15,25,23,24)
      jewel(21,19,5,gold)
      d(indigo[0],21,19,2); b(cream,21,17,1,5); b(cream,19,19,5)
      p(ink,18,48,31,55,50,59,61,54,60,62,64,64,59,67,66,79,50,80,40,72,17,63,19,59,14,56)
      p(a[1],18,51,32,57,50,61,60,56,58,62,62,64,58,66,63,79,51,79,40,70,19,62,21,59,16,56)
      p(a[2],18,52,30,58,54,62,59,57,57,63,46,66,32,63,24,58)
      p(a[2],22,60,43,68,57,67,61,77,55,74,55,78,45,71,36,69)
      l(a[3],21,54,32,59,44,61); l(a[3],34,65,45,69,55,68)
      l(a[0],32,60,43,65,55,64)
      break
    case 'keeper':
      for(const i of [1,-1]){
        const x=48
        p(ink,x,50,x+7*i,48,x+14*i,51,x+19*i,50,x+18*i,55,x+14*i,57,x+9*i,57,x+5*i,54,x,53)
        p(h[1],x,51,x+7*i,50,x+14*i,53,x+17*i,52,x+14*i,55,x+9*i,55,x+4*i,52)
        l(h[2],x+5*i,50,x+12*i,52,x+14*i,52)
      }
      p(ink,12,34,12,21,19,12,31,8,51,8,61,14,67,24,68,31,61,28,42,29,25,32,24,40,18,37)
      p(iron[0],14,31,14,21,20,14,32,9,51,10,60,15,65,23,65,28,54,26,29,30,23,36)
      p(iron[1],16,25,18,19,25,13,43,10,56,14,62,21,41,21)
      p(iron[2],22,21,29,14,45,11,55,13,58,16,37,17)
      l(iron[3],30,15,42,12,49,12)
      p(teal[0],30,12,18,6,19,3,29,1,39,4,45,9,40,12)
      p(teal[2],31,11,20,4,27,3,35,5,42,9)
      l(teal[3],22,4,29,3,38,7)
      p(gold[0],10,26,36,21,57,20,67,23,69,29,56,26,34,28,11,34)
      p(gold[2],12,27,35,22,57,21,66,24,67,26,55,24,35,26,12,31)
      l(gold[3],21,25,35,22,57,21)
      for(let x=14;x<67;x+=10)b(gold[1],x,23+Math.round(Math.abs(x-50)*.16),2,2)
      jewel(45,23,6,gold); jewel(45,23,4,teal)
      p(ink,12,34,24,30,21,52,14,48)
      p(iron[1],14,35,22,32,19,49,16,47)
      l(iron[2],15,35,20,34,18,43)
      jewel(18,39,2,gold)
      break
    case 'pip': case 'smith':
      p(ink,10,29,19,26,15,17,24,19,22,10,34,14,40,8,43,15,55,9,56,17,64,17,62,24,72,31,62,32,58,28,52,34,50,30,44,34,45,29,32,34,34,30,22,37,18,34)
      p(h[1],14,29,24,27,22,18,27,22,25,14,38,19,53,13,54,20,61,19,59,26,67,30,59,29,54,31,53,28,47,31,47,27,33,31,39,26,22,34)
      l(h[2],18,29,27,26,18,32)
      l(h[2],29,20,37,18,47,18)
      if(id==='pip'){
        p(boot[0],15,22,27,15,60,14,63,20,24,26,16,27)
        l(boot[2],16,24,28,19,61,16)
        l(gold[2],42,21,47,17,53,19)
        for(const [x,y,r] of [[32,21,11],[55,18,10]]){
          d(ink,x,y,r); d(gold[1],x,y-1,r-2)
          d(gold[2],x,y-2,r-3); d(ink,x,y,r-4)
          d(teal[1],x,y,r-5); d(teal[2],x,y-2,r-7)
          l(iron[3],x-4,y,x-1,y-4,x+2,y-4)
          l(teal[3],x,y+3,x+3,y)
          b(cream,x-3,y-3,2,2)
          b(gold[3],x-4,y-r+3,5)
        }
      } else {
        p(ink,11,29,9,20,17,11,31,7,52,7,61,12,67,24,62,26,38,27,18,34)
        p(boot[1],12,28,11,21,18,13,32,8,51,9,60,13,65,23,36,25,18,32)
        p(boot[2],14,22,22,13,34,10,45,10,34,13,32,15,49,14,60,18,28,18)
        l(boot[3],17,18,24,13,32,11); l(boot[0],42,9,38,15,39,22)
        p(boot[0],10,28,28,23,64,20,70,23,68,26,43,27,13,34)
        l(boot[3],12,30,29,25,59,22,67,23)
        b(iron[0],20,24,5,16); b(iron[2],21,24,2,12)
        jewel(22,28,4,iron)
        d(ink,34,39,11); d(iron[1],34,39,10); d(iron[3],34,38,9); d(ink,34,39,8)
        d(teal[1],34,39,7); d(teal[2],35,38,6)
        d(cream,36,39,5,3); d(ink,37,39,3); d(gold[2],37,40,1)
        if(blink||happy){d(teal[2],36,39,5,3); l(ink,31,39,41,39)}
        l(iron[3],29,38,34,33,36,33)
        b(cream,31,35,2,2); b(cream,40,42,2)
      }
      break
    case 'kit':
      p(ink,15,34,19,21,34,14,54,15,64,23,67,35,62,34,57,29,55,33,51,30,44,35,39,34,40,31,34,35,31,34,27,42,21,36)
      p(h[1],16,30,24,21,44,17,56,19,62,25,64,32,55,27,47,32,51,27,40,31,42,27,32,33,30,30,25,37,20,32)
      l(h[2],28,30,33,25,41,23,33,30)
      l(h[2],50,24,56,24,58,27)
      p(red[0],14,34,15,21,26,12,43,9,56,12,65,21,66,29,57,22,44,20,26,26,20,35)
      p(red[1],16,31,17,21,27,14,43,11,54,13,63,21,59,20,45,19,25,25,19,33)
      p(red[2],18,27,25,17,39,12,54,14,57,18,42,15,36,19,26,22)
      for(const [x,y] of [[22,21],[29,20],[42,14],[51,16]]) b(cream,x,y,2,2)
      p(ink,17,49,9,26,11,20,16,24,21,47)
      p(gold[2],18,47,11,27,12,23,15,26,20,45)
      l(cream,12,26,15,31)
      l(gold[0],14,26,19,42)
      break
    case 'corporal':
      p(ink,19,37,12,29,13,23,6,21,19,17,11,10,31,12,38,7,56,5,50,10,66,11,72,17,67,20,71,26,61,24,58,20,49,24,51,20,36,28,30,27,25,38)
      p(h[1],19,34,15,24,21,25,13,21,24,19,16,13,35,15,43,9,51,7,46,13,65,12,70,17,63,20,66,23,58,18,54,20,55,17,36,25,27,24,23,35)
      p(h[2],18,15,29,16,41,11,50,8,43,14,58,12,65,14,52,15,33,20,23,20)
      p(h[2],19,22,30,22,47,18,37,23,27,23,21,30)
      l(h[3],22,16,31,17,46,11)
      l(h[3],32,20,55,14,63,14)
      l(s[3],35,27,34,33); l(s[3],32,41,30,47)
      for(let i=0;i<5;i++){curl(16-i%2*4,55+i*5,5)}
      break
    case 'sella':
      p(ink,14,35,16,21,29,13,44,9,58,13,64,19,69,32,62,30,55,21,46,27,39,29,41,26,30,32,25,32,25,42,21,35)
      p(h[1],16,34,18,22,30,14,45,11,57,14,62,20,67,30,59,24,55,18,47,25,42,26,45,22,33,29,24,31,24,37,20,32)
      p(h[2],19,26,27,18,44,12,54,15,44,14,34,21,26,24,38,21,29,26)
      p(h[2],35,25,45,17,53,16,46,21,46,19)
      l(h[3],23,23,30,18,42,14)
      l(h[3],46,17,51,16)
      l(h[2],57,16,61,21,62,25)
      l(h[0],21,30,26,36,25,43,23,44)
      l(h[2],21,31,25,36,24,42)
      break
    case 'rill':
      p(ink,14,35,11,22,23,13,46,9,58,12,68,22,66,36,60,28,56,21,45,26,35,21,27,29,26,43,22,39,19,34)
      p(h[1],15,34,13,22,24,14,46,11,57,13,66,23,65,32,55,19,45,24,35,19,25,28,24,37,19,32)
      p(h[2],17,29,19,20,27,14,40,12,55,14,59,17,46,15,42,18,34,17,22,23)
      p(h[2],31,13,37,13,48,21,57,16,46,23,33,18)
      l(h[3],20,22,29,16,38,15,45,18)
      l(h[3],46,21,52,17,56,17)
      l(h[3],60,18,64,24,64,27)
      l(h[2],23,28,20,33,25,35,24,40)
      jewel(21,27,5,gold); jewel(21,27,3,plum)
      b(ink,55,48,2)
      break
    case 'nurse':
      p(ink,13,35,10,25,14,18,21,17,20,12,32,13,40,8,53,10,60,16,65,17,69,24,65,32,59,26,49,27,43,24,37,26,26,24,22,29,22,40,17,36)
      p(h[1],16,34,12,25,16,20,26,19,23,15,32,15,40,11,52,12,56,18,63,19,66,26,64,29,59,24,48,25,41,22,37,24,26,22,20,28,20,36)
      p(h[2],22,19,30,16,41,13,49,14,53,17,44,16,39,18,41,15,33,19)
      l(h[3],35,16,40,14,45,14)
      for(const [x,y] of [[15,24],[19,22],[22,23],[16,27],[19,30],[63,24]]) b(silver[1],x,y,1,2)
      b(silver[3],14,25,2)
      break
    case 'maker':
      p(ink,13,33,11,25,18,15,32,9,50,9,62,15,69,27,66,36,60,26,54,25,49,19,40,25,28,28,22,39,20,32)
      p(h[1],14,31,13,25,19,16,33,11,52,11,61,16,67,26,65,30,60,23,55,23,49,17,38,24,25,27,22,34,20,30)
      l(h[2],16,27,23,19,35,15,45,15,38,18,22,23)
      l(h[3],22,21,29,18,33,18)
      l(h[2],49,15,56,21,62,22)
      p(gold[0],16,18,29,10,46,8,57,11,63,15,46,14,34,15,19,23)
      l(gold[2],17,18,30,11,45,9,59,13)
      l(gold[3],18,19,30,12,44,10)
      for(let i=0;i<5;i++)curl(17-i%2*5,55+i*6,7)
      l(sunflower[2],9,70,21,75)
      l(gold[3],9,69,21,74)
      break
    case 'miller':
      for(const [x,y,r] of [[19,31,8],[24,28,7],[32,24,7],[43,22,6],[59,24,6],[63,29,5]]) curl(x,y,r)
      p(ink,9,32,11,19,24,10,45,7,57,9,69,18,69,28,62,24,49,19,34,20,20,28,15,35)
      p(sky[1],11,31,13,19,25,12,45,9,56,11,67,19,67,25,54,18,34,18,19,27,15,33)
      p(sky[2],13,26,17,19,36,12,52,11,62,16,47,14,34,17,32,15,22,21)
      l(sky[3],16,21,24,16,38,12)
      l(sky[3],13,29,23,22,33,19,43,18)
      for(const [x,y] of [[17,24],[25,19],[32,14],[43,15],[46,12],[51,16],[58,17],[63,21],[32,48],[35,49],[35,46],[55,45]]) b(cream,x,y,2)
      break
    case 'beek':
      for(const [x,y,r] of [[21,32,7],[30,25,7],[41,22,7],[58,24,6],[62,29,5],[14,55,7],[12,64,6],[17,70,5]]) curl(x,y,r)
      p(ink,1,24,12,19,15,9,24,5,49,3,60,7,65,15,77,18,79,22,74,25,45,24,16,30,3,29)
      p(gold[1],3,25,14,20,17,10,25,7,49,5,58,8,64,17,75,19,77,21,73,23,43,23,15,28,4,27)
      p(gold[2],15,17,18,10,37,6,52,7,58,11,27,12)
      p(teal[1],14,17,27,13,58,11,63,15,28,19,13,22)
      p(gold[2],3,25,25,19,59,15,72,18,52,19,20,24)
      l(gold[3],7,24,21,20,48,16,62,16)
      l(gold[3],18,12,27,8,47,6)
      const veil='#fff1ca99'
      for(const side of [0,1]){
        const x=side?70:5
        p('#ffecbb50',x,25,x+6,25,x+9,66,x-2,64)
        l(veil,x,26,x-2,64,x+9,66,x+6,26)
        for(let i=29;i<64;i+=7) {
          l(veil,x,i,x+6,i+5); l(veil,x,i+5,x+6,i)
        }
      }
      jewel(23,17,4,ivory); b(gold[1],22,16,3,3)
      break
  }
}
