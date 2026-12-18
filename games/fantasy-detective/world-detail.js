import {brushes,ink,wood,beam,brass,light,random,round,abs,floor,sqrt,min,max,sin,cos,PI,hash} from './world-brush.js'

const teal='#206267',rope='#eda45c',paper='#fff1c8',blue='#356c81',slate='#49506a'
const linen=['#462e4b','#675377','#a3909a','#dcc5ac','#fff0cb']
const tent=['#d75433','#f2a138','#398e86','#fbdf9c']
function bridge(c,near){
  const {box,line,oval,poly,wall}=brushes(c)
  function pier(x,y,s){
    for(const dir of [-1,1]){
      wall(x,y,18*dir,-9,73,ink)
      for(let j=0;j<10;j++){
        wall(x+dir,y-2-j*7,16*dir,-8,6,dir<0?'#c09978':'#755762')
        const d=(j%2?7:2)
        wall(x+d*dir,y-d/2-2-j*7,6*dir,-3,6,dir<0?'#d8ad7b':'#896764')
        wall(x+d*dir,y-d/2-7-j*7,6*dir,-3,1,dir<0?'#f4cb89':'#ab8068')
      }
      for(const row of [4,35,69]){
        wall(x,y-row,20*dir,-10,5,ink);wall(x,y-row-1,20*dir,-10,3,'#9b6951')
        wall(x,y-row-4,20*dir,-10,1,'#edb573')
      }
      wall(x+dir*6,y-41,6*dir,-3,19,ink)
      wall(x+dir*7,y-42,3*dir,-1,15,brass)
      poly(ink,x,y-70,x+dir*28,y-84,x,y-123)
      poly(dir<0?'#d24b30':'#903338',x,y-73,x+dir*25,y-84,x,y-120)
      for(let i=0;i<5;i++){
        line(x,y-76-i*8,x+dir*(22-i*4),y-86-i*6,dir<0?'#fb7438':'#b84132')
      }
      line(x,y-73,x+dir*25,y-85,brass,2)
    }
    line(x,y-123,x,y-72,brass,2)
    box(x,y-142,2,23,wood);oval(x+1,y-143,2,2,light)
    poly(teal,x+1,y-139,x+24,y-144,x+18,y-137,x+27,y-132,x+1,y-128)
    line(x+2,y-129,x+25,y-132,brass)
    box(x+5,y-138,3,7,light)
    if(s){
      box(x-14,y-63,12,39,ink);box(x-13,y-62,10,37,teal);box(x-13,y-27,10,2,brass)
      poly(light,x-8,y-57,x-4,y-49,x-8,y-44,x-12,y-49)
      line(x-8,y-48,x-8,y-31,brass)
    }
  }
  if(near)return pier(0,0,true)
  pier(-58,-4,false)
  for(let i=0;i<83;i++){
    const y=-71+i/2
    const h=12+26*(1-sqrt(1-((i-41)/41)**2))
    box(-58+i,y,1,h,ink)
    box(-58+i,y+2,1,h-4,(i>>3)%2?'#b47f5e':'#c59167')
    box(-58+i,y+3,1,1,light)
    box(-58+i,y+7,1,2,wood)
    if(i%7===1)box(-58+i,y+9,1,h-10,wood)
    if(i%8===3)box(-58+i,y+7,1,2,'#674445')
  }
  wall(-58,-71,83,41,4,wood)
  for(let i=0;i<9;i++){
    wall(-56+i*9,-74+i*4.5,6,3,6,ink)
    wall(-55+i*9,-75+i*4.5,5,2,4,'#d7a56c')
  }

  line(-16,-42,-16,-59,ink,2)
  box(-20,-49,10,2,brass);box(-21,-47,12,2,ink)
  line(-23,-46,-26,-30,wood,2);line(-10,-46,-7,-30,wood,2)
  box(-25,-29,19,3,ink);box(-23,-29,14,1,brass)
}
export function prop(c,kind,k){
  const {box,line,oval,poly,wall}=brushes(c)
  const r=random(173)
  function beamPost(x,y,h){
    box(x-2,y-h,5,h,ink);box(x-1,y-h,3,h-2,beam);box(x-1,y-h,1,h-1,rope)
    box(x-2,y-h,5,2,brass);box(x-2,y-6,5,2,wood)
  }
  function barrel(x,y,n=0){
    oval(x,y-1,9,3,ink)
    oval(x,y-8,10,9,ink)
    oval(x,y-9,9,9,wood)
    for(let i=-8;i<7;i+=3)box(x+i,y-15,2,13,i<1?beam:'#703d37')
    for(const j of [4,13]){
      box(x-9,y-j,18,2,ink);box(x-7,y-j,9,1,'#a2816b')
    }
    oval(x,y-16,9,4,ink);oval(x,y-16,8,3,rope);oval(x,y-16,6,2,n||wood)
  }
  function spin(x,y,rx,ry,a){
    const spoke=(u,t,n)=>line(x+cos(u)*rx*.24,y+sin(u)*ry*.24,x+cos(u)*rx,y+sin(u)*ry,t,n)
    for(let i=0;i<8;i++){
      const u=i*PI/4+a
      spoke(u,ink,2);spoke(u,beam,1)
    }
    for(let i=0;i<72;i++){
      const u=i*PI/36+a
      box(x+cos(u)*rx-1,y+sin(u)*ry-1,3,3,ink)
      box(x+cos(u)*rx-1,y+sin(u)*ry-1,2,2,i<36?wood:brass)
    }
    oval(x,y,3,3,ink);oval(x,y,2,2,rope)
  }
  function roll(x,y,w){
    wall(x,y,-w,w*.49,9,ink)
    wall(x,y-1,-w,w*.49,7,linen[3]);wall(x,y-5,-w,w*.49,2,paper)
    wall(x-w*.4,y+w*.2-1,-3,1,7,beam);wall(x-w*.7,y+w*.35-1,-3,1,7,teal)
    oval(x-w,y+w*.49-4,5,5,ink);oval(x-w,y+w*.49-4,4,4,linen[3]);oval(x-w,y+w*.49-4,2,2,wood)
  }
  function pot(x,y){
    oval(x,y-5,6,5,wood);box(x-5,y-7,8,7,'#ad4834');box(x-4,y-7,3,5,'#e7773b')
    box(x-7,y-10,14,4,ink);box(x-7,y-10,12,2,'#f99340')
    for(let i=0;i<13;i++){
      const a=x-7+r(14),b=y-12-r(11)
      line(x,y-10,a,b,'#486138',2);line(x,y-10,a-1,b,'#87a73b')
      if(i%2){oval(a,b,2,2,i%3?'#da4336':'#f7ad44');box(a,b-1,1,1,light)}
    }
  }
  function book(x,y){
    poly(wood,x-12,y,x-5,y-7,x+12,y-1,x+6,y+5)
    poly('#d79d61',x-11,y,x-5,y-6,x+11,y-1,x+6,y+4)
    poly(paper,x-11,y-1,x-5,y-7,x+11,y-2,x+6,y+3)
    line(x-3,y+1,x+2,y-5,'#b78755')
    for(let j=0;j<3;j++){
      line(x-7+j,y-2-j,x-5+j,y-1-j,wood)
      line(x+1+j,y+1-j,x+6+j,y+2-j,beam)
    }
    oval(x+7,y-1,2,2,'#c43532')
  }
  switch(kind){
    case 'bridge':bridge(c,false);break
    case 'pier':bridge(c,true);break
    case 'crate':
      wall(0,0,-12,-6,12,ink);wall(0,0,12,-6,12,ink)
      wall(-1,-2,-10,-5,9,beam);wall(1,-2,10,-5,9,wood)
      poly(rope,0,-12,-12,-18,0,-24,12,-18)
      line(-11,-15,-2,-3,rope,2);line(10,-16,1,-2,beam,2)
      line(-5,-21,6,-15,beam)
      break
    case 'pot':pot(0,0);break
    case 'barrel':barrel(0,0);break
    case 'sack':
      oval(0,-7,8,8,wood);oval(0,-7,7,7,'#c39863');oval(-3,-8,4,5,'#eace84')
      box(-3,-17,6,5,beam);box(-3,-16,6,2,brass);break
    case 'lamp':
      beamPost(0,0,42)
      line(-12,-38,0,-38,wood,3);line(-6,-38,0,-31,beam,2)
      box(-11,-36,1,8,ink);box(-15,-32,10,13,ink)
      box(-14,-30,8,9,brass);box(-13,-29,6,6,light)
      box(-11,-30,1,9,beam);box(-16,-33,12,2,wood)
      poly(ink,-16,-33,-10,-38,-4,-33)
      break
    case 'lane':
      beamPost(0,0,34)
      poly(wood,-17,-32,9,-32,14,-28,9,-24,-17,-24)
      poly('#ba6939',-16,-31,8,-31,12,-28,8,-25,-16,-25)
      box(-13,-29,14,2,'#ebc57b');box(4,-29,3,2,paper)
      poly(wood,-16,-18,-11,-22,13,-22,13,-14,-11,-14)
      poly(teal,-14,-18,-10,-21,12,-21,12,-15,-10,-15)
      box(-7,-19,12,2,light);break
    case 'shield':
    case 'banner':
      beamPost(0,0,46)
      box(-17,-44,34,3,wood)
      for(let i=-1;i<=1;i+=2)oval(i*17,-43,2,2,brass)
      poly(ink,-13,-42,13,-42,13,-14,0,-6,-13,-14)
      poly('#d79b4b',-12,-42,12,-42,12,-15,0,-7,-12,-15)
      poly(teal,-11,-41,11,-41,11,-16,0,-9,-11,-16)
      if(kind==='banner'){
        line(-1,-31,-1,-18,light,3)
        for(let i=-1;i<=1;i+=2){
          line(0,-18,7*i,-29,light,2);line(0,-21,6*i,-24,light,2)
        }
        oval(0,-31,2,5,light)
      }else{
        line(-7,-33,5,-18,light,2);line(7,-33,-5,-18,light,2)
        line(-7,-21,7,-21,brass,2)
      }
      break
    case 'paper':
      beamPost(-11,0,40)
      box(-13,-41,30,4,ink);box(-12,-41,28,2,beam)
      line(-10,-32,-4,-38,beam,2)
      for(let x=0;x<13;x+=12)box(x,-38,1,9,ink)
      box(-6,-32,23,27,ink);box(-5,-31,21,25,wood);box(-4,-30,19,23,brass)
      box(-3,-29,17,21,paper)
      line(5,-11,5,-20,teal,2);line(5,-19,1,-24,teal,2);line(5,-19,9,-25,teal,2)
      line(5,-14,0,-18,teal,2);line(5,-13,10,-19,teal,2)
      box(0,-26,3,5,wood);box(9,-27,3,5,wood)
      break
    case 'ledger':
    case 'log':
      for(let i=-1;i<=1;i+=2)beamPost(i*13,-2,13)
      wall(-16,-10,22,10,4,wood);wall(6,0,14,-7,4,wood)
      poly(ink,-21,-14,-6,-22,21,-10,6,-2)
      poly(beam,-19,-14,-6,-21,19,-10,6,-3)
      book(-2,-11)
      box(9,-16,5,5,ink);box(10,-15,2,1,blue)
      line(11,-15,18,-28,ink)
      line(12,-18,17,-28,paper,3)
      if(kind==='ledger'){
        oval(-11,-16,3,1,'#ea933d');box(-13,-17,5,1,light)
      }
      break
    case 'art':
      beamPost(-6,-2,25);beamPost(7,-1,22)
      wall(-9,-7,21,6,20,wood);wall(-8,-9,18,5,16,paper)
      line(-6,-16,6,-13,ink);line(-4,-20,0,-14,slate);line(0,-14,6,-17,slate)
      oval(1,-11,3,1,teal);break
    case 'anvil':
      barrel(0,0)
      poly(ink,-16,-25,12,-25,10,-21,4,-20,3,-17,9,-15,-10,-15,-4,-18,-4,-21,-11,-21)
      box(-14,-25,25,2,'#697484');box(-9,-25,13,1,'#a6a296')
      line(-9,-27,-4,-34,beam,2);box(-8,-35,7,4,ink);break
    case 'cart':
      spin(-18,-16,9,11,0);spin(15,-32,9,11,0)
      for(let j=0;j<2;j++)line(-8+j*19,-17+j*9,-53+j*19,5+j*9,wood,3)
      poly(wood,-27,-15,-6,-3,30,-21,9,-33)
      wall(-27,-15,36,-18,12,wood)
      roll(11,-30,33);roll(20,-26,33);roll(28,-21,33);roll(18,-35,33)
      wall(-27,-15,21,12,9,ink);wall(-6,-3,36,-18,11,ink)
      for(let j=1;j<=7;j+=4){
        wall(-26,-15-j,19,11,3,beam);wall(-5,-4-j,34,-17,3,'#97513b')
      }
      line(-6,-14,30,-32,rope,2);line(-27,-24,-6,-13,brass)
      spin(-1,-7,9,11,.4);spin(26,-20,9,11,.35)
      box(9,-25,9,12,paper);box(12,-24,3,8,teal);box(10,-21,7,2,teal)
      oval(15,-15,2,2,'#c52c31')
      break
    case 'rack':
      for(const x of [-23,21]){
        beamPost(x,0,29);line(x,-19,x+7,-1,wood,3)
      }
      for(let i=0;i<3;i++)roll(23,-23-i*9,44)
      oval(-14,-2,5,2,beam);oval(-14,-3,4,1,brass);break
    case 'cloth':
      for(const s of [-1,1])beamPost(s*41,s*8,43)
      line(-41,-50,41,-34,wood,2)
      for(let i=0;i<4;i++){
        const x=i*20-39,y=-48+i*4
        const hue=k===2?linen[4]:['#ac3652','#eeab35','#247d86','#72418a'][(i+k)%4]
        wall(x,y+22,17,3,22,ink);wall(x+1,y+21,15,3,21,hue)
        wall(x+1,y+18,15,3,1,k===2?linen[3]:paper)
        for(let j=2;j<16;j+=6)wall(x+j,y+20+j/6,2,0,20,'#63374029')
        box(x+2,y-2,2,4,beam);box(x+14,y,2,4,beam)
      }
      break
    case 'vat':
      oval(0,-1,17,8,ink);box(-17,-15,35,16,ink)
      for(let i=-15;i<=15;i+=3){
        const y=round(sqrt(255-i*i)/2)
        box(i,-15+y,2,14,i<1?beam:wood)
        box(i,-12+y,3,2,ink);box(i,-4+y,3,2,ink)
      }
      oval(0,-15,17,8,wood);oval(0,-16,17,8,rope);oval(0,-16,15,7,ink)
      oval(0,-15,14,6,['#3867a2','#bc3641','#744790',paper][k])
      box(-10,-18,11,1,'#fffae784');box(3,-14,6,1,'#fff8dd68')
      line(-7,-13,13,-35,wood,3);line(-7,-14,13,-35,rope)
      break
    case 'hive':
      box(-8,-4,17,6,wood);box(-10,-5,21,3,ink);box(-9,-5,19,1,rope)
      for(let j=0;j<7;j++){
        const w=round(8-j*j*.14)
        oval(0,-6-j*3,w+1,3,wood)
        oval(0,-7-j*3,w,2,'#d88430');box(-w+1,-8-j*3,w+2,2,'#fac254')
        box(-w+2,-8-j*3,3,1,light)
      }
      box(-4,-10,7,4,ink);box(-5,-6,10,1,beam);break
    case 'kiln':
      oval(0,-4,32,14,ink);oval(0,-13,28,22,ink);oval(0,-17,23,24,'#312a37')
      for(let j=0;j<7;j++){
        const w=30-round(j*j*.58)
        oval(0,-7-j*5,w,round(w*.38),'#51424a')
        oval(-3,-8-j*5,w-4,round(w*.33),'#745653')
        for(let i=-w+3;i<w-3;i+=8){
          const y=-7-j*5+sqrt(w*w-i*i)*.34
          box(i,y-1,7,2,i<0?'#976453':'#4c3b42')
        }
      }
      oval(0,-38,8,3,wood);oval(0,-39,6,2,ink)
      oval(-4,-2,10,7,ink);oval(-4,1,8,4,'#672d32');box(-10,1,12,2,'#e24b24');box(-4,1,4,1,light)
      break
    case 'timber':
      for(let i=0;i<3;i++)for(let j=0;j<3-i;j++){
        const x=j*8+i*4-17,y=j*4-i*7-3
        wall(x,y,22,-11,8,wood);wall(x,y-3,22,-11,3,beam)
        oval(x,y-4,5,5,ink);oval(x,y-4,4,4,rope);oval(x,y-4,2,2,beam)
      }
      break
    case 'char':
      beamPost(0,0,19);box(-5,-18,11,11,wood);box(-4,-17,9,9,'#c18b56')
      line(-2,-15,2,-10,ink,2);line(2,-15,-2,-10,ink,2)
      break
    case 'wheel':
      for(let i=0;i<3;i++){
        const n=2-i
        oval(0,-24,25+n,28+n,ink);oval(0,-24,24+n,27+n,beam)
      }
      oval(0,-24,21,25,'#4e3539')
      for(let i=0;i<14;i++){
        const a=i/7*PI
        const x=cos(a),y=sin(a)
        line(0,-24,x*24,-24+y*27,ink,4)
        line(0,-24,x*24,-24+y*27,beam,2)
        line(x*25-6,-24+y*29-3,x*25+5,-24+y*29+2,wood,4)
        line(x*25-6,-24+y*29-3,x*25+5,-24+y*29+2,rope,2)
      }
      for(let i=0;i<140;i++){
        const a=i*PI/70,x=cos(a),y=sin(a)
        box(x*22,-24+y*26,3,3,wood);box(x*22,-24+y*26,2,2,brass)
      }
      oval(0,-24,7,8,ink);oval(0,-24,5,6,beam);oval(0,-24,3,3,brass)
      break
    case 'seal':
      beamPost(-13,-12,24);beamPost(12,-2,24)
      for(let i=0;i<4;i++)wall(-12,-14-i*4,24,11,3,beam)
      wall(-14,-34,29,13,3,wood)
      line(-1,-13,7,-35,ink,4);line(-1,-13,7,-35,brass,2)
      line(-9,-20,6,-14,paper,2);oval(-1,-16,5,5,'#902836');oval(-2,-17,4,4,'#e83b32')
      box(-4,-19,3,1,light);break
    case 'outflow':
      wall(-15,-8,28,14,8,wood);wall(-15,-13,28,14,3,'#d1a26d')
      for(let i=0;i<6;i++)line(-12+i*4,-12+i*2,-2+i*4,-27+i*2,ink,2)
      wall(-6,-24,27,13,4,wood);break
    case 'socket':
      box(-10,-15,21,14,ink);box(-8,-14,17,12,slate)
      poly('#b89465',-11,-15,-2,-20,11,-15,1,-11)
      oval(0,-15,6,3,ink);oval(0,-15,5,2,brass);oval(0,-15,3,1,ink)
      box(-1,-13,3,2,'#613a35')
      for(const x of [-7,6])box(x,-8,2,2,brass)
      break
  }
}

function glow(c,x,y,r,gain,hue='#ffe486'){
  const alpha=c.globalAlpha
  const {oval}=brushes(c)
  for(let i=4;i>0;i--){
    c.globalAlpha=alpha*gain*(5-i)/4
    oval(x,y,r*i/4,r*i/4,hue)
  }
  c.globalAlpha=alpha
}
const stacks=['house','clinic','watch','smith','stationer','mill']
export function motion(c,obj,t,fx){
  const {kind,x,y}=obj
  if(kind==='tree'||kind==='bush'||kind==='rock'||kind==='fir')return
  const {box,line,oval,poly}=brushes(c)
  if(kind==='bridge'){
    const a=1358+sin(t*1.7),b=923+sin(t*2.7)*1.5
    glow(c,a,b,24,.23,'#26ffdb')
    oval(a,b,6,6,'#168790')
    oval(a,b,5,5,'#64ffe0');oval(a,b,3,4,'#ffffff')
    line(a-2,b-2,a+sin(t*3)*3,b-10,'#64ffe0',2)
    box(a,b-6,1,4,'#ffffff')
    for(let i=0;i<8;i++){
      const n=(t*.64+i*.37)%1
      box(a+sin(i*4+t*2)*11*n,b+4-n*21,1,1,'#d7fff2')
    }
    return
  }
  if(kind==='lamp'){
    glow(c,x-10,y-27,17,.15+.04*sin(t*4+x))
    return
  }
  if(kind==='hive'){
    for(let i=0;i<2;i++){
      const a=x+cos(t*3+i*8)*14,b=y-14+sin(t*2+x+i*3)*8
      box(a,b,3,2,ink);box(a+1,b,1,1,'#ffe637')
      if(sin(t*22+i)>-.4)box(a,b-1,2,1,paper)
    }
    return
  }
  if(kind==='kiln'||stacks.includes(kind)){
    const d=obj.w-14
    const a=kind==='kiln'?x:x+d*.5+4
    const b=kind==='kiln'?y-39:y-obj.h+35-.35*d
    if(kind==='kiln'){
      glow(c,x-4,y,17,.16+sin(t*7+x)*.06,'#ff6303')
      box(x-8,y-sin(t*8+x),7,1,'#ffac34')
    }
    const alpha=c.globalAlpha
    for(let i=0;i<10;i++){
      const n=(t*.34+i*.1+x/30)%1
      const u=a+sin(t*1.4-n*8+x)*n*9+22*n*n,v=b-42*n
      c.globalAlpha=alpha*(1-n)*.44
      oval(u,v,2+6*n,2+5*n,kind==='kiln'?'#9c8874':'#fff4d8')
      box(u-2*n,v-4*n,4,2,'#fff6d7')
    }
    c.globalAlpha=alpha
  }
  if(kind==='stationer'){
    // Three sheets on the stationer's wall.
    for(let i=0;i<3;i++){
      const a=x+6+i*11,b=y-4-i*5.5
      wallSheet(a,b)
      function wallSheet(x,y){
        line(x,y,x+8,y-4,wood)
        for(let j=0;j<8;j++)box(x+j,y-j/2-9,1,9,paper)
        line(x+3,y-3,x+3,y-7,teal);line(x+3,y-5,x+6,y-9,teal)
        line(x+3,y-6,x+1,y-7,teal)
      }
    }
  }
  if(kind==='cart'&&fx.ended){
    line(x-19,y-22,x+24,y-6,'#b52f38',3);line(x+14,y-34,x-14,y-3,'#b52f38',3)
    box(x-4,y-22,10,12,paper);oval(x+1,y-15,3,3,'#b52f38')
  }
}

function cat(c,x,y,t){
  const {box,line,oval}=brushes(c)
  const watching=sin(t*.94)>.6
  oval(x,y,9,3,'#5e3b404c')
  oval(x,y-4,6,4,wood);oval(x,y-5,5,3,'#cf6633')
  line(x-4,y-4,x-9,y-7,wood,3);line(x-9,y-7,x-11+sin(t*3)*3,y-11,wood,2)
  line(x-4,y-5,x-8,y-7,brass,2)
  for(let i=-1;i<=1;i++)box(x-3+i*3,y-7,1,3,wood)
  const b=y-(watching?11:7)
  oval(x+5,b,4,4,wood);oval(x+5,b,3,3,'#da7638')
  box(x+2,b-5,2,3,wood);box(x+7,b-5,2,3,wood)
  box(x+4,b-1,1,1,ink);box(x+8,b-1,1,1,ink)
  box(x+5,b+1,3,1,paper);box(x+2,y-2,5,2,paper)
}
function bird(c,x,y,t,s,duck=false){
  const {box,line,oval}=brushes(c)
  if(duck){
    box(x-9,y,17,1,'#a8e7c7');box(x-6,y+2,10,1,'#7dcab7')
  }else{
    oval(x,y,6,2,'#6e414142')
    box(x-2,y-3,1,4,wood);box(x+1,y-3,1,4,wood)
  }
  const b=duck?y-2:y-5
  const a=x+4*s,d=b-(duck||sin(t*2)>-.43?3:-1)
  oval(x,b,5,3,duck?paper:'#5f5168')
  oval(x-s,b,3,2,duck?'#e7c59d':'#87819a')
  box(x-s*6,b-2,2,2,duck?paper:slate)
  oval(a,d,2,2,duck?teal:'#41394c')
  box(a+s,d-1,1,1,ink);box(a+2*s,d,2,1,brass)
}

export function details(c,t,cam,fx){
  const {box,line,oval}=brushes(c)
  // Moving ribbons of reflected light, masked to the river and arch.
  for(let x=floor(cam.x/10)*10-10;x<cam.x+cam.w;x+=10){
    const y=x/2+280
    if(y<cam.y-65||y>cam.y+cam.h+65)continue
    for(let i=0;i<5;i++){
      const offset=hash(x,i)*76-38
      if(abs(x+offset-1360)<66)continue
      const a=x+sin(t+i+x)*5,b=y+offset+sin(t*1.8+i*2+x)
      const n=sin(t*2+x+i*5)
      box(a,b,4+3*n,1,n>.2?'#a0e8ca85':'#1445596b')
      if(n>.7)box(a+2,b+2,2,1,'#cdf4cd')
    }
  }
  // The wisp is reflected in the still pool even when there is no cargo.
  if(cam.x<1490&&cam.x+cam.w>1370){
    for(let i=-16;i<=15;i++){
      box(1427+sin(t*2+i*2)*2+i*.32,1000+i,4+sin(i*3+.4)*4,1,'#65ffe04c')
      box(1415+i*.44+sin(t+i)*4,1000+i,3+sin(i*.7)*3,1,'#9bffdf62')
    }
    box(1422,1004,17,1,'#7aded089')
    box(1411,1009,23,1,'#7aded07b')
    for(let i=0;i<3;i++){
      const u=(t*8+32-i*12)%105
      bird(c,1468+u,1012+u*.5+i*4,t,1,true)
    }
  }
  if(cam.x<1120&&cam.x+cam.w>788&&cam.y<1280&&cam.y+cam.h>975){
    const home=fx.visited?.includes('bell')
    cat(c,home?911:1066,home?1097:1170,t)
    for(let i=0;i<3;i++){
      const n=t*.55+i*5
      const a=930+sin(n)*17+i*7,b=1114+cos(n*.76)*6
      bird(c,a,b,t+i,cos(n)>0?1:-1)
    }
  }
  // Wind carries motes over the road. They are sparse in streets and denser
  // on the uphill woodland tracks through the apiary.
  for(let x=floor(cam.x/55)*55-55;x<cam.x+cam.w+55;x+=55){
    for(let y=floor(cam.y/44)*44-44;y<cam.y+cam.h+44;y+=44){
      const a=hash(x,y)
      if(a<(y<855?.42:.77))continue
      const u=x+sin(t*.64+y)*22+hash(x,73)*32,v=y+cos(t*.8+x)*8+(t*11+a*67)%44
      if(a>.963)box(u,v,2+sin(t*7+x),1,'#f9b548ac')
      else box(u,v,1,1,'#fff4adad')
    }
  }
}
