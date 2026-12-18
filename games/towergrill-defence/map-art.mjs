import { maps } from './maps.mjs'

// Cut-paper and enamel layers, cached by the caller as one high resolution SVG.
// All coordinates, including the conveyor and the tabletops, are dish coordinates.
const ink='#422429', cream='#fff5cb', deep='#182130'
const f=n=>Math.round(n*10)/10
const ref=id=>'url(#'+id+')'
const rep=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const edge=(s,w)=>s?' stroke="'+s+'" stroke-width="'+w+'"':''
const p=(d,c='none',s,w=2,a=1)=>'<path d="'+d+'" fill="'+c+'"'+edge(s,w)+' opacity="'+a+'"/>'
const r=(x,y,w,h,rx,c,s,b=2,a=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+c+'"'+edge(s,b)+' opacity="'+a+'"/>'
const o=(x,y,rx,ry,c,s,b=2,a=1)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'"'+edge(s,b)+' opacity="'+a+'"/>'
const c=(x,y,r,...opts)=>o(x,y,r,r,...opts)
const g=(tr,body,a=1)=>'<g transform="'+tr+'" opacity="'+a+'">'+body+'</g>'
const place=(x,y,body,rot=0,z=1,a=1)=>g('translate('+x+' '+y+') rotate('+rot+') scale('+z+')',body,a)
const clip=(id,mask,body)=>'<clipPath id="'+id+'">'+mask+'</clipPath><g clip-path="'+ref(id)+'">'+body+'</g>'
const use=(id,x=0,y=0,rot=0,z=1,a=1)=>place(x,y,'<use href="#'+id+'"/>',rot,z,a)
const def=(id,body)=>'<g id="'+id+'">'+body+'</g>'
const grad=(id,colors,type='v')=>{
  const tag=type==='r'?'radialGradient':'linearGradient'
  const orient={r:'',v:'x2="0" y2="1"',h:'x2="1" y2="0"',d:'x2="0.45" y2="1"'}[type]
  return '<'+tag+' id="'+id+'" '+orient+'>'+colors.split(' ').map((stop,i,all)=>{
    let [col,a=1,u=i/(all.length-1)]=stop.split('/')
    return '<stop offset="'+u+'" stop-color="#'+col+'" stop-opacity="'+a+'"/>'
  }).join('')+'</'+tag+'>'
}
// Deterministic decorative grain does not advance the encounter random stream.
function grain(seed){
  return n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*n)
}
function rounded(q,rad=12) {
  const approach=(a,b)=>{
    const x=b[0]-a[0], y=b[1]-a[1], k=Math.min(.46,rad/Math.hypot(x,y))
    return f(a[0]+x*k)+','+f(a[1]+y*k)
  }
  return q.map((a,i)=>(i?'L':'M')+approach(a,q.at(i-1))+'Q'+a+' '+approach(a,q[(i+1)%q.length])).join('')+'Z'
}
const line=q=>'M'+q.join('L')
function materials(winter) {
  const rnd=grain(6320)
  return grad('steel','fff9d8 f7ebd8 968990 5c515e 383041 d5a58e','d')+
    grad('tin','f6ffff 8198ac 445e77 26364a 0f1926 273747','d')+
    grad('copper','ffeb98 ffa655 b14f2d 763036 c87245 fac679','d')+
    grad('skillet','584045 37303a 2b2229 1e171f 3a2932','d')+
    grad('rail','fad38b 75403e 4b2a34 271c2b 332636 986356','d')+
    grad('heat','fff09d ffa127 fe5917 a71e21 3b1a29','r')+
    grad('firelight','fff699 fc8b25/.64 ff4e13/.2 ff5810/0','r')+
    grad('sun','fffbd4/.7 fff7b6/.35 ffee83/0','r')+
    grad('shade','271327/0 271327/0 2b0d1d/.24','r')+
    grad('blue','c3f6ff 3dbdb5 13858e 105366','d')+
    grad('ice','fffef4 bfeaff 72bbef 4672aa','d')+
    grad('snow','fffffa e7f7ff b0e0fc 6792c3')+
    grad('cherry','ff9c5e ed4d2a c42a29 8b1724','d')+
    grad('wood',winter?'fad49b cd9462 a26d4e 805154':'ffea99 f9c063 e99741 c46a33','d')+
    grad('edge',winter?'72493d 463649 33253a':'a95632 7f3b2a 5b2524')+
    grad('cut',winter?'ebe7b0 c38965 6d4948':'ffe799 f3bb62 d08140')+
    grad('glass','ffffd5/0 ffffdd/.75 fffef9/.12 ffffff/.1 fff8c2/.65 ffecbe/0','h')+
    grad('leaf','f2ea52 8fba27 348238 115541','d')+
    grad('cool','6bcbde 25809a 253854','d')+
    grad('berry','ffbf61 f75132 bc1628 700e20','d')+
    grad('porcelain','fffef0 fffde0 f7d698 c7ab86','d')+
    '<pattern id="cloth" patternUnits="userSpaceOnUse" width="48" height="48" patternTransform="rotate(-7)">'+
      r(0,0,48,48,0,'#ffecbb')+r(0,0,24,48,0,'#da2521',null,0,.53)+r(0,0,48,24,0,'#cf171c',null,0,.62)+
      rep(12,i=>p('M0 '+4*i+'h48M'+4*i+' 0v48','none',cream,.8,.2))+
      '<path d="M22 0v48M0 22h48" stroke="#fff9cd" stroke-width="1.5" stroke-dasharray="4 4" opacity=".46"/></pattern>'+
    '<pattern id="grain" patternUnits="userSpaceOnUse" width="268" height="108">'+
      rep(24,i=>{
        const x=f(rnd(300)-90), y=f(i*4.5), w=f(rnd(128)+30), h=f(rnd(10)-5)
        return p('M'+x+' '+y+'q'+f(w*.6)+' '+h+' '+w+' 0q-'+f(w*.55)+' '+f(h+3)+' -'+w+' 0',i%3?'#5c2018':'#fff6b8',null,0,f(rnd(.18)))
      })+rep(36,()=>o(f(rnd(268)),f(rnd(108)),f(rnd(6)+.6),f(rnd(.6)+.4),'#40232c',null,0,.15))+
      '</pattern>'+
    def('rivet',c(1,2.4,6,deep,null,0,.52)+c(0,0,5.1,ref('steel'),deep,1.3)+p('M-3 -1L3 1','none',deep,1.45))+
    def('flame',p('M1 -16Q17 -4 10 5Q15 4 15 -2C25 26 -20 26 -15 1L-8 7Q-12 0 -4 -5L-2 0Q3 -6 1 -16Z',ref('cherry'),cream,2.7)+
      p('M2 -5C4 3 12 10 4 14Q-6 18 -8 6L-4 9Q-3 3 2 -5Z','#ffe256'))+
    def('fastener',r(-17,-9,34,18,8,ref('rail'),ink,1.8)+use('rivet',-8,0,0,.75)+use('rivet',8,0,0,.75))+
    def('knot',p('M-51 -6C-30 -4 -16 -12 0 -11S25 -3 56 -5M-72 7C-18 -1 -26 13 3 10S21 3 41 4','none','#70302e',1.8,.46)+o(-2,0,19,6,'none','#70302e',2,.45)+o(1,1,11,3.8,'#74372c',null,0,.58)+o(3,3,7,1.4,'#fdb462',null,0,.48))+
    def('glint',p('M0 -9Q1 -1 8 0Q1 1 0 9Q-1 1 -8 0Q-1 -1 0 -9',cream))+
    def('scratch',p('M-12 -4L13 5M-5 -6L20 4M3 -10L-1 10','none','#8a4228',1.3,.46)+p('M-12 -3L13 6M4 -10L0 10','none',cream,1,.62))
}

function backdrop(winter) {
  const rnd=grain(84146)
  let deck=rep(9,i=>{
    const col=(winter?['#47587a','#4d698c','#4b5e7d','#435779']:['#96533a','#b15b37','#9e5534','#91503a'])[i%4]
    return place(-80,i*96-90,
      r(0,0,1420,94,5,col,winter?deep:ink,4)+r(0,0,1420,94,5,ref('grain'))+
      p('M0 4H1420','none',winter?'#8facc7':'#ffc973',3,.63)+
      rep(5,j=>use('knot',f(j*310+rnd(210)),f(20+rnd(56)),1,f(.4+rnd(.75)),.47))+
      use('rivet',119,18)+use('rivet',122,76)+use('rivet',1225,20)+use('rivet',1226,76))
  })
  let base=r(0,0,1200,650,0,winter?'#172842':'#592932')+g('rotate(-3 600 325)',deck)
  if(winter) return base+rep(2,i=>g(i?'translate(0 654) scale(1 -1)':'translate(0 0)',
    r(-30,-18,1280,56,10,'#324568',deep,4)+r(-30,-18,1280,46,8,ref('cool'),deep,2)+r(-30,-18,1280,46,8,ref('grain'))+
    p('M-20 1Q94 -5 134 8Q195 24 305 1Q389 -15 442 5C547 32 624 0 640 1C892 6 880 31 977 7C1094 -19 1140 33 1220 4V-60H-20Z',ref('snow'),'#eafaff',5)+
    rep(12,j=>use('rivet',j*110,22,0,.72))))
  const gingham='M-10 -25H494L614 700H-10Z'
  return base+p('M0 -4H500L631 659H0Z','#3c1b27',null,0,.49)+p(gingham,ref('cloth'),ink,3)+
    p('M488 0L597 650M476 0L585 650','none','#cd2923',3)+
    '<path d="M482 0L591 650" stroke="#ffe8be" stroke-width="3" stroke-dasharray="8 5"/>'+
    p('M-10 118Q129 179 292 130Q180 194 43 159L0 178ZM-10 585Q100 523 332 550Q133 565 0 636Z','#651f30',null,0,.14)+
    o(200,-20,700,400,ref('sun'))
}

// Each polygon is the actual usable surface, with a routed juice groove and exposed sidewall.
function board(q,id,winter,metal=false) {
  const path=rounded(q,20), mask=p(path,'white')
  const minX=Math.min(...q.map(a=>a[0])), minY=Math.min(...q.map(a=>a[1]))
  const maxX=Math.max(...q.map(a=>a[0])), maxY=Math.max(...q.map(a=>a[1]))
  const w=maxX-minX,h=maxY-minY
  const rnd=grain(3456+2222*id)
  const rim=metal?ref('steel'):ref('wood'), border=winter?deep:ink
  const edgeFace=metal?ref('rail'):ref('edge')
  const face=metal?r(minX,minY,w,h,0,winter?'#9b95a0':'#b38b72')+
    p('M'+minX+' '+minY+'h'+w+'l-'+f(w*.6)+' '+h+'h-'+w+'Z',ref('glass'),null,0,.23)+
    r(minX,minY,w,h,0,ref('glass'),null,0,.26)+
    rep(Math.ceil(h/32),i=>p('M'+minX+' '+(minY+i*32)+'h'+w,'none',ink,1.5,.34)+
      p('M'+minX+' '+(minY+2+i*32)+'h'+w,'none',cream,1.5,.46))+
    rep(15,()=>use('scratch',f(minX+rnd(w)),f(minY+rnd(h)),f(rnd(145)),f(.32+rnd(.85)),.51)):
    r(minX,minY,w,h,0,ref('wood'))+r(minX,minY,w,h,0,ref('grain'))+
    rep(Math.ceil(h/54),i=>p('M'+minX+' '+(minY+35+i*54)+'l'+w+' -3','none','#742f1c',1.7,.26)+
      p('M'+minX+' '+(minY+37+i*54)+'l'+w+' -3','none',cream,1.1,.37))+
    use('knot',f(minX+w*.27),f(minY+h*.29),1,.66,.55)+
    rep(7,()=>use('scratch',f(minX+rnd(w)),f(minY+rnd(h)),f(rnd(145)),f(.4+rnd(1)),.64))
  return place(11,21,p(path,'#210f22','#210f22',10),0,1,.27)+
    place(4,14,p(path,edgeFace,border,7))+
    place(2,8,p(path,edgeFace,edgeFace,7))+
    p(path,rim,border,7)+
    clip('surface'+id,mask,face+
      p(path,'none',metal?deep:'#8b4232',18,.55)+p(path,'none',rim,13)+
      place(2,3,p(path,'none',metal?'#fffbd9':'#ffe796',4,.75))+
      (winter?place(0,4,p(path,'none','#e3f7ff',5,.78))+rep(48,()=>c(f(minX+rnd(w)),f(minY+rnd(h)),f(rnd(1.7)+.4),cream,null,0,.38)):''))
}

function coalBowl(x,y,radius,seed=65) {
  const rand=grain(seed)
  return place(x,y,
    c(2,7,93,ink)+c(0,0,90,ref('copper'),ink,4)+c(0,0,83,ref('heat'),ink,5)+
    clip('coals'+seed,c(0,0,80,'white'),rep(61,i=>{
      const a=i*2.39, d=Math.sqrt(i)*11
      return place(f(Math.cos(a)*d),f(Math.sin(a)*d),
        p('M-16 -7L-6 -15L7 -13L14 -5L12 8L3 15L-12 11Z',ref('cherry'),'#ffbb36',2)+
        p('M-15 -6L-7 -14L6 -11L11 -5L6 8L-11 9Z',i%3?'#392433':'#84232d','#cc3924',2)+
        p('M-14 -6L-6 -14L6 -11L0 -6Z','#73505a')+
        p('M-10 10L0 5L-4 0M12 -4L4 -1','none','#ff7031',2),f(rand(360)),f(.59+rand(.61)))
    })+c(-8,0,86,ref('firelight'),null,0,.49))+
    rep(4,i=>g('rotate('+(i*90+45)+')',use('rivet',0,-86,0,.59))),0,radius/90)
}

function grill(winter) {
  const [x,y]=winter?[701,325]:[788,319]
  const rnd=grain(231)
  return place(x,y,
    o(15,28,270,265,'#1c1123',null,0,.43)+
    c(4,17,257,winter?ref('cool'):ref('cherry'),deep,7)+
    c(0,0,259,ref('steel'),deep,6)+
    p('M-250 20A250 250 0 0 1 217 -127','none',cream,5,.9)+
    c(0,0,242,ref('skillet'),deep,6)+c(0,0,235,ref('heat'),ink,4)+
    // Meaty chunks and bright cracks under the grate.
    clip('pit',c(0,0,233,'white'),rep(159,i=>{
      const a=i*2.39,d=Math.sqrt(i)*19.5
      return place(f(Math.cos(a)*d),f(Math.sin(a)*d),
        p('M-20 1L-14 -18L9 -21L20 -6L19 9L3 19L-16 13Z',i%2?'#46202c':'#71232e','#af2e21',4)+
        p('M-12 -17L9 -19L17 -6L-4 -9Z','#8a4447')+
        p('M10 15L0 7L4 0M-18 2L-11 3','none','#e86232',2),f(rnd(361)),f(.8+rnd(.4)))
    })+rep(26,i=>place(-224+i*18,0,
       r(-2,-240,11,490,4,'#291925',null,0,.71)+r(-4,-250,8,500,2,'#483642',deep,1.5)+
       p('M-2 -240v500','none','#947875',1.8))))+
    rep(16,i=>g('rotate('+f(i*22.5)+')',use('rivet',0,-249,0,.73)))+
    (winter?c(0,0,266,ref('firelight'),null,0,.61):
      coalBowl(0,0,91)+c(0,0,162,ref('firelight'),null,0,.28)))
}

// The two infeed runs meet before all common conveyor layers are painted.
function traceParts(key) {
  const routes=maps[key].routes
  if(key==='summer')return routes
  const [x,y]=maps.winter.join
  const [i,j]=routes.map(q=>q.findIndex(([u,v])=>x===u&&y===v))
  return [routes[0].slice(0,i+1),routes[1].slice(0,j+1),routes[0].slice(i)]
}
function sleepers(path,step,offset,fn) {
  let draw='',along=0,next=offset
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[u,v]=path[i]
    const d=Math.hypot(u-x,v-y)
    while(next<along+d){
      const k=(next-along)/d,t=Math.atan2(v-y,u-x)
      draw+=place(f(x+k*(u-x)),f(y+k*(v-y)),fn(next),f(t*180/Math.PI))
      next+=step
    }
    along+=d
  }
  return draw
}
function inlet(x,y,type){
  // The decoration sits under the first ingredient. It distinguishes the lanes
  // even when the blue of the frozen conveyor is hard to see.
  return place(x,y,
    c(1,2,29,deep,null,0,.4)+c(0,0,27,ref('steel'),deep,2.4)+
    c(0,0,22,type==='ice'?'#345373':'#48353a',deep,1.9)+
    (type==='ice'?rep(6,i=>g('rotate('+i*60+')',p('M0 0V-16M-4 -13L0 -9L4 -13','none','#beeaff',2.45))):
      type==='leaf'?p('M-8 9Q-19 -8 13 -14Q17 16 -8 9Z','#add376','#ece6ae',1.8)+
        p('M-12 13L7 -7M-2 2L5 2M0 0L1 -6','none','#557036',2.4):
      g('rotate(45)',
        p('M-3 -16V-9Q-3 -7 0 -7Q3 -7 3 -9V-16M0 -16V15','none',cream,2.7)+
        p('M-2 2L-3 15Q0 21 3 15L2 2Z','#da533a',cream,1.3))+
      g('rotate(-45)',
        p('M-2 16V-3L-6 -5Q-4 -16 2 -17V16Z',cream,deep,1.5)+
        p('M-3 2L-3 15Q0 21 3 15L2 2Z','#da533a',cream,1.3))))
}
function conveyor(key) {
  const winter=key==='winter', parts=traceParts(key), d=parts.map(line).join('')
  const inner=winter?'#39404d':'#503736'
  return place(6,9,p(d,'none','#1e0e1b',74,.36))+
    p(d,'none',deep,72)+p(d,'none',winter?ref('tin'):ref('copper'),66)+
    place(-.8,-1.7,p(d,'none',winter?'#d8fbff':'#fff6b8',62,.88))+
    p(d,'none',deep,58)+p(d,'none',inner,53)+
    (winter?p(line(parts[0]),'none','#427c99',55)+p(line(parts[0]),'none','#2f536f',44):
      p('M120 204H476','none','#6c5451',49))+
    parts.map((q,i)=>sleepers(q,16,6,n=>
      p('M5 -26V26','none','#100d16',7,.5)+
      p('M-2 -25V25','none',winter&&!i?'#86bace':'#866f64',7,.63)+
      p('M-5 -24V24','none',winter&&!i?'#c5efff':'#fdc790',1.6,.51)+
      (n%64===6?c(0,-31,1.8,deep)+c(0,31,1.8,deep):''))).join('')+
    // inset oil film; painted brass arrows stay legible through the grate
    p(d,'none','#131724',44,.19)+
    (winter?'':rep(2,i=>place(149,186+i*36,
      p('M0 1H333L353 0L333 -3H0Z',ref('steel'),'#281822',1.5,.87)+
      p('M0 -2H332','none',cream,1,.62))))+
    parts.map((q,i)=>sleepers(q,winter?144:155,winter&&i===2?66:98,n=>
      p('M-10 -11H-1L10 0L-1 11H-10L1 0Z',winter&&i===0?'#d6faff':'#ffd97d',deep,2.4,.98)
    )).join('')+
    parts.slice(0,winter?2:1).map((q,i)=>inlet(...q[0],winter?i?'leaf':'ice':'cutlery')).join('')+
    (winter?place(438,325,
      c(3,5,32,deep,null,0,.73)+c(0,0,32,ref('steel'),deep,2.9)+c(0,0,26,ref('skillet'),deep,1.8)+
      p('M-16 -12L-1 0H15M-16 12L-1 0M6 -9L15 0L6 9','none','#ffd272',5)+p('M-16 -12L-1 0','none','#b2f3ff',5)+
      rep(4,i=>g('rotate('+(i*90+45)+')',use('rivet',0,-29,0,.49)))):'')
}

function cooler() {
  const rand=grain(226)
  return place(91,183,
    r(-60,-121,171,276,24,'#2d1223',null,0,.38)+
    r(-78,-136,168,85,18,ref('blue'),ink,4)+
    r(-70,-128,151,68,16,ref('porcelain'),ink,3)+
    r(-56,-119,121,42,13,'#c89e70','#fff7cc',4)+
    o(4,-98,38,16,ref('blue'),ink,2.5)+o(4,-98,34,13,'none',cream,1.3)+
    use('flame',3,-99,0,.88)+use('glint',-16,-96,0,.41)+use('glint',23,-101,0,.39)+
    r(-31,-144,72,17,5,ref('steel'),ink,3)+r(-19,-141,45,11,5,ref('skillet'))+
    // Rear lip, open enamel tub and ice.
    r(-78,-61,168,186,32,ref('blue'),ink,5)+
    r(-78,-67,168,154,26,ref('porcelain'),ink,4)+
    r(-66,-55,143,128,18,ref('cool'),ink,3)+
    rep(21,i=>place(f(-47+(i%5)*23+rand(9)),f(-40+Math.floor(i/5)*23+rand(9)),
      r(-14,-14,31,26,6,ref('ice'),'#12617a',1.9)+r(-12,-12,26,18,5,'#c6f7ff','#f4f9e8',1.6,.78)+
      p('M-8 -3L1 -10M0 2L9 -6','none',cream,2.2),f(rand(80)-40),f(.74+rand(.44))))+
    rep(2,i=>place(-31+i*30,-16+i*28,
      o(0,19,13,16,ref('leaf'),deep,2)+r(-9,-5,18,27,6,'#196544',ink,2.5)+
      o(0,-5,11,8,i?'#fdb739':'#e54826',ink,2.5)+o(-2,-7,7,3,cream,null,0,.84),i?18:-23))+
    r(-56,-70,27,12,4,ref('steel'),ink,2)+r(43,-70,26,12,4,ref('steel'),ink,2)+
    p('M-73 71q9 20 24 20H68Q77 90 84 80','none','#dcffdb',3)+
    r(-15,82,42,14,4,ref('steel'),ink,2.5)+
    r(-5,83,23,26,6,ref('steel'),ink,2.2)+use('rivet',7,99,0,.62)+
    p('M-62 98l8 3m4 1l4 1M71 100l-6 7','none','#c0f7df',3)+
    rep(11,i=>c(f(i>5?rand(32)+27:rand(24)-47),f(rand(18)+96),f(rand(2)+1),'#b6f3dd',null,0,.75))+
    use('glint',51,-35)+use('glint',-64,55,0,.57),-3)
}
function plates() {
  return place(128,508,
    o(10,22,93,88,'#2f1426',null,0,.5)+
    rep(4,i=>place([-3,4,-1,2][i],16-8*i,
       o(0,0,87,82,ref('porcelain'),ink,3.8)+o(0,0,80,74,'none',i%2?'#197f81':'#dc4731',3)))+
    o(2,-7,65,60,'#cea778','#ecba7c',2)+
    o(4,-3,62,58,ref('porcelain'),cream,2.5)+
    p('M-68 3Q-66 -67 2 -71','none','#ffffed',5)+
    rep(12,i=>g('rotate('+i*30+' 0 -7)',p('M-7 61L0 57L7 61L0 65Z','#bd4033')))+
    use('glint',-47,-62,0,1.1))
}

function flowers(x,y,rot,z=1) {
  const rand=grain(4245)
  return place(x,y,
    o(14,9,65,49,ink,null,0,.26)+
    rep(10,i=>g('rotate('+f(36*i+rand(13))+')',
      p('M0 0Q-34 -40 -6 -68Q27 -53 0 0Z',ref('leaf'),ink,2.5)+
      p('M0 0L-6 -57M-2 -20L-13 -32M-3 -38L4 -49','none','#d9e770',2.4),.96))+
    rep(3,i=>place([18,-18,-3][i],[-23,-10,17][i],
       rep(9,j=>g('rotate('+j*40+')',o(0,-15,6,13,ref('porcelain'),ink,1.6)))+
       c(0,0,10,ref('copper'),ink,2)+c(-2,-3,5,'#ffec61'),i*23,[.65,.91,1][i])),rot,z)
}
function citrus(x,y,rot,z=1) {
  return place(x,y,
    c(4,7,36,ink,null,0,.35)+c(0,0,37,'#e9ad17',ink,3)+c(-2,-2,34,'#fffaca')+
    rep(9,i=>g('rotate('+40*i+')',p('M0 -3L-9 -28Q0 -32 9 -28Z','#ffcb2b','#ffa227',1.1)+
      p('M-4 -27L-1 -16M3 -22L2 -18','none','#fff381',2)))+
    o(-8,-9,2,4,cream,ink,1),rot,z)
}
function condiments() {
  const bottle=(red)=>o(5,15,37,48,ink,null,0,.32)+
    r(-30,-32,60,78,23,red?ref('cherry'):ref('copper'),ink,3.8)+
    r(-30,-7,60,33,12,ref('porcelain'),ink,2.4)+
    o(0,-11,28,21,red?'#fb4531':'#ffd12a',ink,2.5)+
    o(-1,-23,18,14,ref('rail'),ink,2)+
    p('M-16 -24L-7 -61Q0 -68 6 -61L14 -23Q3 -15 -16 -24Z',red?ref('cherry'):ref('copper'),ink,2)+
    o(-1,-61,6,3,ink)+p('M-5 -54L-10 -26M-20 1L-19 18','none',cream,3)+
    rep(5,i=>p('M'+(-11+i*5)+' -20v6','none',ink,1.4))
  return place(954,10,bottle(true),-29,.9)+place(1018,22,bottle(false),10,.93)
}
function sprig(x,y,rot,z=1) {
  return place(x,y,
    p('M-58 0Q1 8 52 -2','none',deep,6)+
    rep(10,i=>place(i*10-49,1,
      rep(2,j=>g(j?'scale(1 -1)':'translate(0 1)',
        p('M0 0Q5 -16 32 -21Q20 -5 0 0Z',j?'#33795f':'#349183',deep,1.8)+
        p('M4 -4L24 -17','none',j?'#639e64':'#8bd29b',1.8))),i-5,1.25-i*.066))+
    rep(3,i=>place([-13,1,-2][i],[4,-4,9][i],c(0,0,8,ref('berry'),ink,1.5)+o(-3,-4,2,1.6,cream))),rot,z)
}

function drift(x,y,z,rot=0) {
  return place(x,y,
    p('M-54 9Q-57 -2 -38 -3Q-34 -12 -16 -9C-10 -25 16 -20 20 -10Q38 -12 43 2Q58 1 57 9Q30 19 3 12Q-12 21 -54 9Z',ref('snow'),'#3a5a81',1.8)+
    p('M-44 4Q-32 -2 -22 2Q-8 -15 12 -9M23 -5Q32 -5 35 0','none','#fffffa',3.6),rot,z)
}
function icicles(x,y,z=1) {
  return place(x,y,
    p('M-41 -8Q-15 -12 36 -7L34 16L29 32L25 2L15 -1L10 15L4 2L-15 0L-21 25L-26 -3L-32 6L-34 20Z',ref('ice'),'#417395',2)+
    p('M28 0L29 19M-22 0L-21 14','none',cream,2),0,z)
}
function lantern(x,y,z) {
  return place(x,y,
    o(6,23,70,37,deep,null,0,.42)+
    c(0,0,124,ref('firelight'))+
    p('M-32 -19C-52 -132 54 -127 31 -21','none',deep,6)+
    p('M-32 -19C-52 -132 54 -127 31 -21','none','#a38d8d',2)+
    r(-32,-46,64,92,21,ref('copper'),deep,4)+
    o(0,3,28,40,'#ffb83c')+o(0,11,20,28,'#fff37b')+
    p('M1 -17C2 -3 -20 18 -5 25C10 31 16 11 1 -17Z','#fffeda')+
    r(-31,-41,62,82,21,ref('glass'))+
    r(-30,-50,60,15,7,ref('steel'),deep,2)+r(-30,32,60,13,7,ref('rail'),deep,2.4)+
    p('M-21 -23Q-26 -10 -23 7M-19 18L-17 20','none','#fffcdb',4)+
    p('M-32 -16Q0 -10 32 -18M-30 20Q0 24 30 18','none','#975432',2)+
    drift(0,-53,.71)+use('glint',22,4),0,z)
}
function pantry() {
  return place(91,138,
    r(-68,-94,165,204,17,'#162138',null,0,.45)+
    r(-83,-102,168,196,17,ref('blue'),deep,4)+
    r(-71,-87,141,161,10,ref('ice'),deep,4)+
    r(-61,-76,121,139,7,ref('tin'),deep,3)+
    r(-58,-26,112,9,2,ref('ice'),deep,1.8)+
    rep(3,i=>place(-37+i*36,-39+(i%2)*4,r(-15,-27,30,39,6,i%2?ref('cherry'):ref('leaf'),deep,2)+
       r(-16,-32,32,12,4,ref('copper'),deep,2)+r(-15,-19,30,18,1,ref('porcelain'))+c(0,-10,5,'#c6493c')))+
    r(-60,-11,120,70,6,ref('cool'),deep,2)+
    rep(5,i=>place(-45+i*20,24+(i%3)*3,r(-16,-20,31,42,6,ref('ice'),'#3d6385',1.7)+
       p('M-11 0L2 -16M1 -5L9 -13','none',cream,3),[2,11,-8,32,-12][i]))+
    r(-82,78,167,10,4,ref('tin'),deep,2)+
    icicles(-31,-29,.76)+drift(-9,-98,1.65)+icicles(43,-92,.67)+drift(-29,71,.75)+
    use('glint',-41,15,0,1.3)+use('glint',47,-21),-3)
}

function logBoard() {
  const rand=grain(7449)
  return place(96,491,
    o(9,24,90,90,deep,null,0,.41)+o(1,12,86,92,ref('edge'),deep,4)+
    rep(16,i=>{
       const a=Math.PI*i/16
       return p('M'+f(Math.cos(a)*83)+' '+f(Math.sin(a)*92)+'l-4 10','none','#39232a',3)
    })+
    o(0,-6,86,92,ref('cut'),deep,4)+o(0,-6,78,84,'none','#935239',6)+
    rep(8,i=>o(3,0,8*i+7,9*i+5,'none','#7a412e',f(rand(2)+1),.57))+
    p('M-55 -70L-41 -32L-34 -42L-22 -15L-42 -38L-47 -31ZM5 82L9 46L18 59L20 27L13 48Z','#56302c')+
    rep(3,i=>place([-41,-19,-44][i],[20,-48,-12][i],
       p('M-15 -4Q-23 -21 -7 -20L4 -17C22 -24 22 -6 15 7L4 29Q0 32 -5 25Z',i===1?ref('leaf'):ref('cherry'),ink,2.5)+
       p('M-7 -16Q-15 -12 -10 -2','none',cream,3)+p('M-2 -18l-11 -7l13 3l-2 -9l7 10l10 -4l-7 11Z','#69a834',deep,1.8),
       [-43,28,-30][i],.86))+
    drift(3,-83,1.07,-8)+drift(-32,68,.8,23))
}
function hatch() {
  return place(1103,360,
    r(-68,-127,167,234,11,'#1b243a',null,0,.44)+
    r(-58,-135,172,226,13,ref('edge'),deep,5)+
    r(-50,-129,162,210,10,ref('wood'),deep,2)+
    r(-40,-117,144,151,3,ref('heat'),deep,5)+
    r(29,-116,14,144,4,ref('edge'),deep,2)+r(-41,-76,148,13,4,ref('edge'),deep,2)+
    r(-37,-114,144,147,4,ref('glass'),null,0,.52)+
    r(-58,-15,178,77,5,ref('edge'),deep,4)+
    r(-58,-25,176,69,6,ref('cut'),deep,3)+
    r(-58,-25,176,69,6,ref('grain'))+
    place(4,-11,rep(3,i=>o(0,33-6*i,60,30,ref('porcelain'),deep,2.8))+
      o(0,19,53,24,'none','#a93221',2.4)+o(0,19,42,19,'#e0b988')+o(3,21,40,17,ref('porcelain')))+
    drift(17,-133,1.45)+icicles(40,-127,.9)+drift(57,46,.63)+
    r(-45,64,24,12,3,ref('steel'),deep,2)+r(38,64,24,12,3,ref('steel'),deep,2))
}

function setting(key) {
  const winter=key==='winter'
  const surfaces=maps[key].zones.map((q,i)=>board(q,i,winter,winter?i===5||i===6:i===2||i===3))
  if(winter) return backdrop(true)+grill(true)+
    // Partially raised, snow-capped kettle lid.
    p('M506 154C510 -29 875 -49 900 147L883 158C858 56 576 43 525 171Z',ref('cool'),deep,5)+
    p('M552 85Q656 -2 806 58','none','#d2f3fc',5)+
    r(650,16,115,27,12,ref('rail'),deep,4)+r(661,19,90,6,2,'#d7c3af')+
    drift(617,37,.9,-16)+drift(789,43,.86,23)+
    surfaces.join('')+pantry()+logBoard()+conveyor(key)+hatch()+
    use('fastener',643,257,-28,.84)+use('fastener',777,428,-17,.84)+
    drift(117,265,.9,-6)+drift(1137,501,.63,73)+drift(262,576,.88,2)+
    drift(406,74,.56,54)+drift(947,94,1.17,-2)+drift(456,496,.46,81)+
    sprig(1162,56,41)+sprig(1158,112,-63,1.1)+sprig(40,291,-39,.79)+
    sprig(1170,584,-60)+sprig(1104,601,169,1.3)+sprig(378,625,4,1)+sprig(78,620,182,1.31)+
    sprig(269,22,-4,.79)+sprig(6,372,31,.85)+
    lantern(1114,120,1.16)+lantern(360,609,.72)+lantern(43,326,.72)
  return backdrop(false)+grill(false)+surfaces.join('')+
    cooler()+conveyor(key)+plates()+
    use('fastener',587,317,90,.94)+use('fastener',737,192,-19,.93)+
    use('fastener',737,446,19,.93)+use('fastener',923,321,90,.93)+
    use('rivet',1052,144)+use('rivet',1110,459)+use('rivet',1052,482)+
    condiments()+
    flowers(39,350,54,.96)+flowers(558,10,4,.9)+flowers(1194,47,63,1.3)+
    flowers(1152,634,43,1.2)+flowers(226,636,32,.88)+
    citrus(132,366,2,.86)+citrus(105,400,3,.68)+
    citrus(1049,585,25,1.05)+citrus(1097,592,-15,.82)+
    o(70,50,428,398,ref('sun'),null,0,.27)
}

export function boardSvg(key) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="1300" viewBox="0 0 1200 650" stroke-linecap="round" stroke-linejoin="round"><defs>'+
    materials(key==='winter')+'</defs>'+setting(key)+r(0,0,1200,650,0,ref('shade'),null,0,.41)+'</svg>'
}

/** Low-frequency ambient motion under the food. t is world time in seconds.
 * Analytic phases let the browser pause or accelerate time without a particle pool.
 */
export function drawAmbience(ctx,key,t) {
  const {sin,cos,PI}=Math, winter=key==='winter'
  const wind=winter? .5+.5*sin(.91*t+1.6*sin(.4*t)) : .06
  const ripple=sin(t*3.1)+.46*sin(8*t)+.26*sin(11*t)
  const dot=(x,y,r,col,a)=>{
    ctx.globalAlpha=a;ctx.fillStyle=col
    ctx.beginPath();ctx.arc(x,y,r,0,PI*2);ctx.fill()
  }
  const glow=(x,y,r,col,a)=>{
    const grad=ctx.createRadialGradient(x,y,0,x,y,r)
    grad.addColorStop(0,col);grad.addColorStop(1,col+'00')
    dot(x,y,r,grad,a)
  }
  function steam(x,y,z,count=3){
    for(let i=0;i<count;i++){
      const k=(t*.32+.31*i)%1
      ctx.globalAlpha=sin(k*PI)*.18
      ctx.beginPath()
      for(let j=0;j<=8;j++){
        const h=k*48+j*4, dx=sin(i*1.72+h*.139+t*1.6)*6+j*wind
        ctx.lineTo(x+(dx+(i-1)*11+h*.53*wind)*z,y-h*z)
      }
      ctx.strokeStyle='#fff9e2';ctx.lineWidth=(3+2*k)*z;ctx.stroke()
    }
  }
  function pennants(x,y,width,n) {
    ctx.save();ctx.translate(x,y)
    ctx.beginPath();ctx.globalAlpha=1
    ctx.moveTo(0,0);ctx.quadraticCurveTo(width/2,36,width,0)
    ctx.lineWidth=3.4;ctx.strokeStyle='#38262a';ctx.stroke()
    ctx.lineWidth=1.5;ctx.strokeStyle='#ffd385';ctx.stroke()
    for(let i=0;i<n;i++){
      const u=(i+.5)/n, dy=72*u*(1-u), wag=sin(t*3.2+i*.55)*2+wind*12
      const flick=cos(t*3.2+i*.55)*2-4*wind
      ctx.save();ctx.translate(u*width,dy);ctx.rotate(.2-.4*u)
      ctx.fillStyle=['#e8492d','#ffe080','#2face1','#50a27e'][i%4]
      ctx.strokeStyle='#402332';ctx.lineWidth=1.6
      ctx.beginPath();ctx.moveTo(-14,-1);ctx.lineTo(14,-1)
      ctx.quadraticCurveTo(10+wag,14,2+wag,26+flick)
      ctx.quadraticCurveTo(-3+wag,14,-14,-1)
      ctx.fill();ctx.stroke()
      ctx.strokeStyle='#fff5cb';ctx.globalAlpha=.73
      ctx.beginPath();ctx.moveTo(-10,1);ctx.lineTo(10,1);ctx.stroke()
      ctx.restore()
    }
    ctx.restore()
  }
  ctx.save()
  ctx.lineCap='round';ctx.lineJoin='round'
  if(winter){
    pennants(840,-1,256,7)
    pennants(322,-11,254,6)
    glow(1114,125,86+3*ripple,'#ffb932',.33+.04*ripple)
    glow(360,612,62+2*ripple,'#ffb932',.27+.05*ripple)
    glow(43,328,61+ripple,'#ffb932',.21+.047*ripple)
    glow(715,93,76+3*ripple,'#ff8128',.22+.04*ripple)
    glow(703,542,73+3*ripple,'#fc591b',.26+.04*ripple)
    steam(1106,342,1.04)
    steam(669,100,.8)
    steam(750,97,.76)
    // Crown reflections, pulled along the lid in gusts.
    ctx.globalAlpha=.21+.19*wind
    ctx.strokeStyle='#c1f3fc';ctx.lineWidth=4
    ctx.beginPath();ctx.moveTo(646,69)
    ctx.quadraticCurveTo(670+wind*21,52,730+wind*36,68+.6*ripple)
    ctx.stroke()
    for(let i=0;i<116;i++){
      const depth=((i*43)%31)/31
      const y=(i*523.18+t*(23+depth*47))%694-20
      const x=(i*691.72+t*(9+depth*6)+16*sin(t*1.2+i)+wind*21)%1240-20
      const melt=Math.min(1,Math.max(0,(Math.hypot(x-701,y-325)-209)/84))
      if(melt>0)dot(x,y,(.9+depth*2.7)*melt,'#f1ffff',(.29+.48*depth)*melt)
    }
  } else {
    pennants(142,-3,368,8)
    steam(785,284,.76,2)
    glow(784,317,107+3*ripple,'#ff8627',.32+.04*ripple)
    for(let i=0;i<18;i++){
      const k=(t*(.43+.021*(i%7))+.117*i)%1
      const x=788+56*cos(43*i)+k*13*sin(t+4*i)
      const y=325+26*sin(31*i)-k*94
      dot(x,y,(2.2+sin(7*i))*(1-k)+.23,'#fff789',sin(PI*k)*.83)
    }
    // Thin tongues of fire curl in the bowl, never covering the build surfaces.
    for(let i=0;i<6;i++) {
      const x=788+45*cos(i*11), y=320+sin(i*19)*33
      const h=21+4*ripple+9*sin(17*i+t*3),dx=9*sin(2*t+i)
      ctx.globalAlpha=.64;ctx.fillStyle='#ffae13'
      ctx.beginPath();ctx.moveTo(x-9,y)
      ctx.bezierCurveTo(x-12,y-h*.45,x+dx+2,y-h*.52,x+dx,y-h)
      ctx.quadraticCurveTo(x+17,y+2,x+4,y+4)
      ctx.quadraticCurveTo(x-6,y+6,x-9,y);ctx.fill()
      dot(x-2,y-2,4,'#fff69c',.66)
    }
    for(let i=0;i<16;i++){
      const x=(1240*(i*.382%1)+7*t+8*sin(t*.71+i))%1240-20
      const y=(682*(i*.618%1)+4*t+12*cos(.72*t+i))%682-16
      dot(x,y,1.5+cos(i),'#fff4aa',.23+.14*sin(t*.82+i))
    }
  }
  ctx.restore()
}
