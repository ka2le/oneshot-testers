import {brushes,ink,wood,beam,brass,light,random,round,abs,floor,sin,cos} from './world-brush.js'

const roofs=[
 ['#5b3039','#85343a','#ac4035','#c65236','#e46736','#f68a43','#ffb754'],
 ['#273447','#28495c','#27566a','#306e77','#498185','#5a9a94','#8eb695'],
 ['#5c3942','#8a483b','#a76038','#bc813e','#d79d49','#eab456','#ffdc7f']
]
const trim='#d49b60',plaster='#ffe8ac'
export function building(c,w,h,style,variant){
  const {box,line,oval,poly,wall}=brushes(c)
  const r=random(w*1339+h+style)
  const roof=roofs[style]
  const stone=variant==='watch'||variant==='tower'||variant==='mill'
  const mid=w/2,rise=round(w*.6)
  const peak=-h-w/4-rise
  // Foundation, plaster and overhanging upper storey.
  wall(0,0,-w,-mid,h,ink); wall(0,0,w,-mid,h,ink)
  for(const s of [-1,1]){
    const face=(x,y,n,m,t)=>wall(x*s,-x/2-y,n*s,-n/2,m,t)
    const timber=s<0?'#874234':'#5d3440'
    face(1,2,w-2,h-4,s<0?plaster:'#d29765')
    for(let i=0;i<(stone?h-3:12);i+=6){
      for(let j=0;j<w-3;j+=12){
        face(j+1,i+1,Math.min(w-1-j,12),6,s<0?'#9a735e':'#564351')
        const k=j+(i%12?0:4)
        if(k<w-5)face(k+1,i+2,Math.min(w-k-1,11),5,s<0?r(1)<.45?'#dbb281':'#cca57e':r(1)<.45?'#8f7066':'#78585c')
      }
    }
    if(!stone){
      for(let i=0;i<36;i++){
        const j=r(w-10)
        face(j+3,r(h-18)+11,1+r(6),1+r(2),s<0?'#e1a26456':'#75434434')
      }
    }
    for(const k of [1,w-5,mid-2]){
      face(k,2,4,h-1,ink);face(k,3,3,h-2,timber);face(k,3,1,h-2,s<0?trim:beam)
    }
    for(const m of [10,h-9,h-3]){
      face(0,m,w,4,ink);face(0,m+2,w,2,timber);face(0,m+4,w,1,s<0?trim:'#ac674a')
    }
    if(h>49){
      const lvl=round(h*.51)
      face(0,lvl-2,w,6,ink);face(0,lvl,w,3,timber);face(0,lvl+3,w,1,trim)
      for(const x of [4,mid-4,w-8]){
        face(x,lvl-8,4,8,wood);face(x,lvl-7,1,5,beam)
      }
    }
    const windowAt=(x,y,n,m)=>{
      face(x-2,y-2,n+4,m+3,wood)
      face(x-1,y-1,n+2,m+2,ink)
      face(x+1,y+1,n-2,m-2,r(1)<.55?'#354159':'#715041')
      for(let i=1;i<n;i+=4){
        for(let j=1;j<m-1;j+=5){
          face(x+i,j+y,3,4,j<m*.5?'#ffbf57':'#ef873c')
          face(x+i,j+y+1,1,2,j<m*.5?'#fff393':'#ffc45c')
        }
      }
      face(x-3,y-3,n+6,3,ink);face(x-3,y-1,n+6,1,trim)
      if(!stone&&r(1)>.25){
        face(x-4,y-4,n+7,4,wood);face(x-4,y-2,n+7,1,beam)
        for(let i=0;i<n+5;i++){
          const a=x-3+i,b=y+1+r(3)
          face(a,b-4,2,3+r(4),r(1)<.5?'#427048':'#76983e')
          if(r(1)<.45)face(a,b+1,2,2,r(1)<.5?'#e84936':'#ffb648')
        }
      }
    }
    if(h>49){
      windowAt(7,h-25,10,12);windowAt(mid+5,h-25,10,12)
    }
    if(s===-1){
      // Carved lintel, glazed fanlight and metal latch.
      const x=mid-9
      face(x-2,0,22,25,ink);face(x-1,1,20,23,beam)
      face(x+1,1,16,22,wood)
      for(let k=0;k<4;k++)face(x+2+k*4,2,3,17,beam)
      face(x+1,17,16,5,ink);face(x+2,18,14,3,'#f28a39')
      for(let i=0;i<3;i++)face(x+4+i*4,18,2,3,wood)
      face(x+1,4,16,2,wood)
      face(x+4,10,3,3,brass);face(x+4,11,2,1,light)
      face(x-4,25,26,3,wood);face(x-4,28,26,1,trim)
      face(x-3,-2,23,3,'#976653');face(x-2,1,22,2,'#daa279')
    }else{
      windowAt(7,12,10,13);windowAt(mid+5,12,10,13)
    }
    face(0,h-6,w,7,'#3b1b303f')
  }
  // Lit gable. Eaves wrap around the timber frame.
  poly(wood,-w,-h-mid,0,-h,-mid,peak)
  poly(plaster,-w+4,-h-mid+3,-2,-h+1,-mid,peak+7)
  line(-w,-h-mid,0,-h,wood,3)
  line(-mid,peak,-mid,-h-mid/2,beam,3)
  for(const s of [-1,1]){
    line(-mid,-h-mid/2,-mid+s*mid*.45,peak+rise*.45+s*mid*.22,beam,2)
  }
  oval(-mid,-h-mid/2-rise*.42,6,7,wood)
  oval(-mid,-h-mid/2-rise*.42,4,5,ink)
  oval(-mid,-h-mid/2-rise*.42,3,4,brass)
  box(-mid,-h-mid/2-rise*.42-5,1,11,wood)
  box(-mid-4,-h-mid/2-rise*.42,9,1,wood)
  // Courses of individually laid shingle, their edges catching the sun.
  const a=-mid-5,b=peak+1,du=mid+5,dv=rise+mid/2+6
  wall(a+du,b+dv,w+11,-mid-5,7,ink)
  wall(a+du,b+dv-3,w+11,-mid-5,2,roof[1])
  const strip=(u1,u2,v1,v2,t)=>{
    poly(t,a+u1+du*v1,b-u1/2+dv*v1,a+u2+du*v1,b-u2/2+dv*v1,
      a+u2+du*v2,b-u2/2+dv*v2,a+u1+du*v2,b-u1/2+dv*v2)
  }
  strip(-1,w+11,-.04,1,roof[0])
  const courses=round(dv/5)
  for(let i=courses-1;i>=0;i--){
    for(let j=-i%2*4;j<w+10;j+=8){
      const l=Math.max(0,j),m=Math.min(w+10,j+8)
      if(m<=l)continue
      const k=r(1)<.09?2:r(1)<.55?3:4
      strip(l,m,i/courses,(i+.83)/courses,roof[k])
      strip(l,m,(i+.66)/courses,(i+.87)/courses,roof[k+1])
      strip(l,l+.55,i/courses,(i+.75)/courses,roof[k-1])
      if(r(1)<.23)strip(l,m,(i+.43)/courses,(i+.62)/courses,roof[k-1])
    }
  }
  line(-w-6,-h-mid+2,-mid-4,peak-2,ink,5)
  line(-w-6,-h-mid+2,-mid-4,peak-2,roof[5],3)
  line(a,peak-3,a+du,b+dv-3,ink,5)
  line(a,peak-3,a+du,b+dv-3,roof[5],3)
  line(a,peak-3,a+du,b+dv-3,roof[6])
  wall(a,peak+3,w+11,-mid-5,6,roof[1])
  wall(a,peak,w+11,-mid-5,3,roof[5])
  line(a,peak-3,a+w+11,peak-3-mid-5,roof[6])
  for(let i=1;i<w+9;i+=8)box(a+i,peak-i/2-2,1,4,roof[2])
  // Stack on the far slope.
  if(variant!=='shed'){
    const x=mid+4,y=peak-mid+10
    box(x-6,y-29,13,35,ink)
    box(x-5,y-28,6,33,'#b67a5e');box(x+1,y-28,5,33,'#74444b')
    for(let i=0;i<7;i++){
      box(x-5,y-i*4,11,1,'#563542')
      box(x-(i%2?2:4),y-i*4-1,1,3,'#935358')
    }
    box(x-8,y-31,17,6,ink);box(x-7,y-31,15,2,'#b86349');box(x-6,y-33,13,2,ink)
  }
  if(variant==='clinic'){
    // Mother Rill's gilded lily and the dispensary's white linen.
    wall(0,-29,w,-mid,5,'#2a6e71');wall(0,-31,w,-mid,1,'#96c699')
    const x=mid,y=-mid/2-30
    box(x-11,y-11,23,23,wood);box(x-10,y-10,21,21,brass);box(x-9,y-9,19,19,'#236260')
    poly(light,x-2,y+5,x-8,y-3,x-3,y-1,x,y+5)
    poly(light,x+2,y+5,x+8,y-3,x+3,y-1,x,y+5)
    oval(x,y-2,2,5,light);box(x-1,y+1,3,6,light)
  }
  if(variant==='smith'){
    wall(-5,-33,-w+10,-mid+5,6,'#3d4d62');wall(-5,-33,-w+10,-mid+5,1,light)
  }
}

export function tower(c){
  const {box,line,oval,poly,wall}=brushes(c)
  for(const s of [-1,1]){
    wall(0,0,30*s,-15,105,ink)
    for(let i=0;i<14;i++){
      wall(s,-1-i*7,28*s,-14,6,s<0?'#d49c70':'#896963')
      wall(s*(i%2===0?8:17),-1-i*7-(i%2===0?4:8),11*s,-6,6,s<0?'#eab782':'#74545c')
    }
    for(const y of [7,57,90]){
      wall(0,-y,32*s,-16,6,ink);wall(0,-y-2,32*s,-16,3,beam)
      wall(0,-y-5,32*s,-16,2,trim)
    }
    wall(11*s,-41,8*s,-4,23,'#413347')
    wall(13*s,-44,4*s,-2,16,'#de7f36')
    wall(0,-99,32*s,-16,29,ink)
    wall(0,-100,4*s,-2,29,beam)
    wall(27*s,-114,4*s,-2,29,beam)
    const x=16*s
    box(x-1,-131,3,10,brass);oval(x,-121,7,7,brass);box(x-6,-120,13,7,brass)
    box(x-5,-123,3,9,light);oval(x,-113,10,2,brass);oval(x,-113,7,1,wood);box(x-1,-112,3,3,brass)
    poly(ink,0,-122,s*40,-142,s*18,-159,0,-198)
    poly(s<0?'#39888a':'#2b536e',s,-126,s*38,-144,s*17,-159,0,-194)
    line(0,-126,s*38,-144,'#cf9045',2)
    for(let i=0;i<7;i++)line(0,-130-i*8,(33-i*5)*s,-147-i*6,s<0?'#529a91':'#416974')
  }
  line(0,-125,0,-207,brass,2);oval(0,-195,3,4,light)
  poly('#d44d2d',1,-208,27,-213,22,-206,29,-201,1,-198)
}

export function awning(c,w,shade=0){
  const {box,line,oval,poly,wall}=brushes(c)
  const r=random(17389+shade)
  const colors=[['#a53232','#e35333','#ff8746'],['#215362','#258184','#50ac96'],['#8e3f40','#dc873c','#fec559']][shade]
  for(const x of [-w,0]){
    const y=x/2
    box(x-2,y-34,4,34,ink);box(x-1,y-34,2,32,beam);box(x-2,y-10,5,2,brass)
    box(x+22,y-49,4,38,wood)
  }
  wall(0,0,-w,-w/2,11,ink);wall(0,0,22,-11,11,wood)
  for(let j=2;j<=9;j+=3)wall(0,-j,-w,-w/2,2,beam)
  poly(trim,-w,-w/2-12,0,-12,22,-23,-w+22,-w/2-23)
  for(let j=0;j<3;j++){
    const x=-w+4+j*16,y=x/2-13
    for(let i=0;i<21;i++){
      const u=r(13),v=r(12)
      const n=x+u+v,m=y+u/2-v/2
      oval(n,m,2,2,['#9c322b','#42703b','#dc8735'][j])
      box(n-1,m-1,2,1,['#fa6b34','#adcd53','#ffdf61'][j])
    }
    wall(x,y,15,7,2,wood)
  }
  for(let i=0;i<w;i+=8){
    const x=i-w,y=x/2-32
    const stripe=i%16===0?colors:['#b97d58','#f7d893','#fff1b1']
    poly(wood,x-3,y+1,x+20,y-22,x+28,y-18,x+5,y+5)
    poly(stripe[1],x-3,y,x+20,y-22,x+28,y-18,x+5,y+4)
    poly(stripe[2],x+13,y-17,x+20,y-22,x+28,y-18,x+21,y-13)
    wall(x-3,y+7,8,4,7,stripe[0]);wall(x-3,y+2,8,4,2,stripe[2])
    oval(x+1,y+8,3,2,stripe[0])
  }
  for(const x of [-w+22,22]){box(x-1,x/2-70,2,8,wood);oval(x,x/2-70,2,2,brass)}
}
