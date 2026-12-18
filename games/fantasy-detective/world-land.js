import {hash,random,sheet,brushes,sin,cos,abs,min,max,floor,round,sqrt} from './world-brush.js'

const palette=colors=>colors.split(' ').map(str=>{
  const n=parseInt(str,16)
  return 0xff000000|n>>16|n&0xff00|(n&255)<<16
})
const field=palette('173b3c 214745 2c5948 3f6b49 568044 789342 92aa44 a6b645 bac351 cfd16a dadd77')
const water=palette('173e52 19495b 23566a 206678 247985 2e8a88 34938f 3c9f96 50b5a0 60c9ac 86d6bc')
const bank=palette('303f4b 3f4950 475655 5a635b 6e7263 8b8469 af996f c5af7e d9be85')
const dirt=palette('9d6749 b57850 c88d5a d59b5c e1a660 edb568 f2c478 f7cd80 ffda8a ffe29a')
const stone=palette('90584c 9a654e af7754 bd885b d09862 dda86f e4b47d ebc189 f1ca94 f7d5a1')
const pick=(table,l)=>table[max(0,min(table.length-1,floor(l)))]
// Coarse value noise for natural transitions. Sample an interpolated row
// rather than allocating a terrain tile for each possible border shape.
function noise(x,y){
  const u=floor(x),v=floor(y),a=x-u,b=y-v
  return (hash(u,v)*(1-a)+hash(u+1,v)*a)*(1-b)+(hash(u,v+1)*(1-a)+hash(u+1,v+1)*a)*b
}
function town(x,y){return y>865&&x<1810&&y>x/2+285}
export function terrain({width,height,edge,river,deck}){
  const c=sheet(width,height),img=c.createImageData(width,height),data=new Uint32Array(img.data.buffer)
  for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i++){
    const d=edge(x,y),v=river(x,y),rnd=hash(x,y)
    if(d<=-125&&abs(v)>70){data[i]=field[0];continue}
    const k=hash(x>>2,y>>1),h=noise(x/34,y/17),s=noise(x/11,y/5),a=abs(v)
    const b=a+(h-.5)*8+(s-.5)*5
    if(b<57){
      if(b<46){
        const shade=abs(deck(x,y))<53?5:0
        data[i]=pick(water,(v<0?2:4)+h*3+s*2+hash(x>>3,y)*1.5-max(0,b-32)*.27-shade)
      }else{
        const n=noise(x/8,y/4)*4+k*2
        data[i]=pick(bank,b<49?n-1:n+2)
      }
      continue
    }
    const e=d+16*h+10*s-18+3*k+2*rnd
    const l=h*2+s*2+k*.8+rnd*.6
    if(e<5){
      let grass=5.1+l+min(0,d+1)*.063+(rnd<.04?1:0)
      if(y<730&&x<1380)grass+=.8
      data[i]=pick(field,grass)
    }else{
      const dust=max(-2,min(1,(e-24)*.09))
      if(town(x,y)&&(e>19||s>.62)){
        // Staggered chamfered cobbles. Leave the shoulders worn into dirt.
        const u=(x+y*2+6*((x-y*2>>3)&1)+5040),q=x-y*2+5040
        const fu=u%12,fq=q%8,variation=hash(floor(u/12),q>>3)
        const border=fu<1||fq<2
        const m=border?(variation>.4?-1.35:-2.3):fq>5||fu>=10?.85:0
        data[i]=pick(stone,l*.55+variation*2.7+2.18+m+dust*.44)
      }else data[i]=pick(dirt,l+1.6+dust+(rnd<.05?-2:0))
    }
  }
  c.putImageData(img,0,0)
  const {box,line,oval,poly}=brushes(c)
  const r=random(173)
  function flower(x,y,k){
    const hue=['#fdefad','#fba947','#fd7345','#fbb9cc','#fffbe1','#e698fc'][k%6]
    line(x,y,x-1,y-4,'#56732e')
    box(x-3,y-3,3,1,'#789542');box(x,y-2,2,1,'#becd54')
    box(x-2,y-5,3,2,hue);box(x-1,y-6,1,1,hue);box(x-1,y-5,1,1,'#fff6b8')
  }
  // Exposed face of the cleft east of Bellroot. The narrow bank above
  // disappears under a tangle of roots beside the uphill path.
  for(let x=1297;x<1469;x++){
    const y=round(589+(x-1297)*.55),k=round(3*sin(x*.14)+2*sin(x*.54))
    const grain=hash(x>>3,0)
    box(x,y-47+k,1,44,grain>.6?'#48464d':grain>.32?'#5c5453':'#6a6158')
    box(x,y-19+k,1,18,'#383844')
    box(x,y-10+k,1,13,'#192f3b')
    box(x,y-46+k,1,3,'#9b8a69')
    if(hash(x,9)<.38)box(x,y-34+k,1,8,'#47464c')
    if(hash(x,5)<.2)line(x,y-49+k,x+3,y-36+k,'#556738')
  }
  // Small human-scale texture at the street edge. Flowers change by district.
  for(let i=0;i<74000;i++){
    const x=round(470+r(1930)),y=round(360+r(1050)),d=edge(x,y),v=abs(river(x,y))
    if(d<-135||v<57)continue
    if(d>11){
      if(r(1)>.14)continue
      const w=floor(r(4))+1
      box(x,y,w,1,r(1)<.47?'#fff5b565':'#984d3448')
      if(r(1)<.23){box(x,y-1,w,1,'#fff5b573');box(x-2,y-2,1,1,'#ffe892')}
    }else{
      const k=d<-44?'#44664a':r(1)<.65?'#829240':'#b0c443'
      box(x-2,y,4,1,k)
      line(x,y,x-2,y-2-r(2),k);line(x+1,y,x+2,y-2,k)
      box(x-1,y-1,1,1,d<-44?'#739448':'#d0d765')
      if(r(1)<(x<1370&&y<730?.16:.024)&&d>-52){
        const shade=y<730&&x<1370?3+floor(r(3)):floor(r(5))
        for(let j=0;j<4;j++)flower(x+r(12)-6,y+r(7)-4,shade)
      }
    }
  }
  for(let i=0;i<750;i++){
    const x=round(r(width)),y=round(x/2+280)+(r(1)<.5?-1:1)*round(40+r(9))
    oval(x,y,2+r(6),1+r(2),'#15496188')
    if(r(1)<.46){
      oval(x,y-2,3,1,'#5d8052');line(x-1,y-3,x+1,y-3,'#9cc65d')
      if(r(1)<.12)box(x,y-4,2,2,'#ffc4c5')
    }else{
      box(x,y,4+r(6),1,'#6ac0ac99')
      for(let j=0;j<4;j++)line(x+j,y-1,x-3+r(10),y-r(10)-4,r(1)<.5?'#65904b':'#9eb354')
    }
  }

  // The charcoal drays have scored a paired furrow as far as the bridge.
  const trail=[[1447,917],[1680,800],[1820,730],[1930,715],[2020,630],[2140,570]]
  for(let i=1;i<trail.length;i++){
    const [a,b]=trail[i-1],[u,v]=trail[i]
    for(let x=a;x<u;x++){
      const y=b+(v-b)*(x-a)/(u-a)
      for(const j of [9,-9,-6]){
        if(j===-6&&x%32>17)continue
        box(x,y+j,1,2,j===-6?'#8854378f':'#9b553765')
        if(r(1)<.66)box(x,y+j+2,1,1,'#ffec9d9f')
      }
    }
  }
  // Millrace. The outfall and the channel round the wheel are bone dry.
  for(const [dy,col] of [[85,'#45383b'],[82,'#e3bb86'],[78,'#6b594f'],[61,'#bf9865'],[56,'#5e4d44']]){
    poly(col,1540,1050+dy,1792,1176+dy,1792,1226,1540,1100)
  }
  for(let i=0;i<1100;i++){
    const x=1540+r(248),y=x/2+339+r(18)
    box(x,y,2+r(3),1,r(1)<.6?'#eec78f94':'#53333d87')
  }
  // Stone apron and dry wheel pit. The wheel is fixed with its paddles
  // just short of the empty channel.
  poly('#4a3544',1650,1140,1684,1123,1746,1154,1712,1171)
  poly('#927162',1650,1136,1684,1119,1746,1150,1712,1167)
  poly('#54434a',1656,1136,1684,1122,1738,1150,1710,1164)
  for(let i=0;i<36;i++){
    box(1672+r(53),1141+r(12),4,2,'#ac8063')
  }
  for(let i=0;i<10;i++)wallBlock(1660+i*5,1143+i*2.5)
  function wallBlock(x,y){box(x,y,5,4,'#88635a');box(x,y,5,1,'#e0ad76')}

  // Under-arch settling pool. The stone rim is open to the scour cut.
  for(const [y,col] of [[996,'#213245'],[993,'#75606a'],[991,'#d7ba88'],[990,'#846758'],[988,'#254358'],[989,'#216372']]){
    const radius=y>=991?47:40
    oval(1429,y+9,radius,round(radius/2),col)
  }
  oval(1429,998,34,17,'#247781')
  // Stone bridge carried on a real open arch, with a deck aligned to pathfinding.
  for(let x=1350;x<=1464;x++){
    const y=round(1687-x/2)
    const t=(x-1406)/46
    const h=abs(t)<1?round(30-20*sqrt(1-t*t)):30
    box(x,y,1,h,'#4e4453')
    for(let j=2;j<h-4;j++)box(x,y+j,1,1,j%7===0||(x+((j/7|0)%2)*6)%13===0?'#533f47':'#826158')
    box(x,y+h-5,1,3,'#a59079')
    if(x%11<2)box(x,y+h-5,1,3,'#433945')
  }
  for(let x=-61;x<=61;x++)for(let t=-46;t<=46;t++){
    const px=round(1360+x+t),py=round(960-x/2+t/2)
    const n=x+((t>>3)&1)*8+112
    const hue=pick(stone,4+hash(n>>4,(t+56)>>3)*3-(n%16===0||(t+56)%8<1?1.7:0))

    box(px,py,2,1,'#'+((hue&255)<<16|hue&0xff00|hue>>16&255).toString(16).padStart(6,'0'))
  }
  // Low retaining walls terracing the pale hillside of Bellroot.
  for(const [x,y,dx,dy] of [[1120,569,118,-59],[1262,536,94,-47],[1092,596,107,53]]){
    for(let i=0;i<dx;i++){
      const n=y+dy*i/dx
      box(x+i,n-7,1,7,(i%11===0)?'#493943':'#9d7554')
      box(x+i,n-8,1,3,'#d9b677')
      box(x+i,n-9,1,1,'#fcdd93')
    }
  }
  for(let i=0;i<67;i++){
    const m=1105+r(240),n=562+r(97)
    if(edge(round(m),round(n))>34||edge(round(m),round(n))<-20)continue
    for(let j=0;j<4;j++)flower(m+r(8),n+r(4),3+round(r(2)))
  }
  return c.canvas
}
