import {sheet,brushes,hash,random,round,min,max,abs} from './world-brush.js'
import {terrain} from './world-land.js'
import {buildings,stalls,props,towers,trees} from './world-layout.js'
import {grove} from './world-grove.js'
import {building,awning,tower} from './world-town.js'
import {prop,motion,details} from './world-detail.js'

let ground
const scenery=[]
function setup(data){
  ground=terrain(data)
  const c=ground.getContext('2d')
  const {oval,poly}=brushes(c)
  const cache=new Map(),r=random(32475)
  const {edge,river}=data
  // Precompute how far a sightline is from the nearest opaque pixel of
  // a tall object. This lets a roof dissolve exactly at a silhouette,
  // independent of movement speed or camera position.
  function visibility(ctx) {
    const {width:w,height:h}=ctx.canvas
    const px=ctx.getImageData(0,0,w,h).data
    const d=new Uint8Array(w*h)
    for(let i=0;i<d.length;i++){
      d[i]=px[i*4+3]>100?0:min(22,(d[i-w]??22)+1,i%w?d[i-1]+1:22)
    }
    for(let i=d.length-1;i>=0;i--){
      d[i]=min(d[i],(d[i+w]??22)+1,(i+1)%w?d[i+1]+1:22)
    }
    return d
  }
  function place(kind,x,y,w,h,key,draw,dim=0,style=0){
    // Build a sprite only when its district comes into view. Far woods
    // and workshops have no reason to delay the market's opening scene.
    if(!cache.has(key))cache.set(key,()=>{
      const ctx=sheet(w*2,h+16)
      ctx.translate(w,h)
      draw(ctx)
      const sprite=ctx.canvas
      if(dim)sprite.cover=visibility(ctx)
      cache.set(key,()=>sprite)
      return sprite
    })
    scenery.push({kind,x,y,w,h,dim,style,image:()=>cache.get(key)()})
  }
  function plant(kind,x,y,h,style){
    const variant=round(r(3)),n=round(h/12)*12,w=round(n*.58)
    const size=kind==='tree'||kind==='fir'
    place(kind,x,y,size?w:n+8,n+9,kind+'-'+n+'-'+style+'-'+variant,c=>grove(c,kind,variant+style*7,style,n),size?round(w*.8):0)
    if(edge(x,y)>-155){
      oval(x,y+1,n*.23,n*.08,'#10293472')
      if(size){
        oval(x+n*.17,y+2,n*.45,n*.19,'#19344659')
        oval(x+n*.31,y+4,n*.34,n*.18,'#19344638')
      }
    }
  }
  // Successive bands of interlocking trunks. Leave the foreground low
  // near streets so little figures are visible in the gaps below the canopy.
  for(let y=104;y<1660;y+=27)for(let x=112;x<2650;x+=36){
    const a=round(x+r(27)),b=round(y+r(21)),d=edge(a,b)
    if(a>1300&&a<1466&&abs(b-571-(a-1297)*.55)<23)continue
    if(abs(a-1206)<53&&b>1030&&b<1140)continue
    if(d>-43||abs(river(a,b))<64||d<-219&&r(1)<.25)continue
    const front=[38,60,78,100].some(n=>[-26,0,26].some(u=>edge(a+u,b-n)>-6))
    if(front&&r(1)<.84){
      plant('bush',a,b,24,1);continue
    }
    const pine=b<860&&r(1)<.32
    const style=pine?4:d<-115?4:r(1)<.2?2:r(1)<.6?1:0
    plant(pine?'fir':'tree',a,b,front?48:d<-130?103:82+r(22),style)
  }
  for(let i=0;i<21500;i++){
    const x=round(401+r(2012)),y=round(232+r(1211)),d=edge(x,y)
    if(x>1300&&x<1466&&abs(y-571-(x-1297)*.55)<21)continue
    if(d>=-26||d<-105||abs(river(x,y))<66)continue
    plant(r(1)<.37?'rock':'bush',x,y,12+r(16),r(1)<.32?1:0)
  }
  for(const [x,y,style,h] of trees)plant('tree',x,y,h,style)
  for(const [x,y,w,h,style,type] of buildings){
    place(type,x,y,w+14,h+w+55,[w,h,style,type].join('-'),c=>building(c,w,h,style,type),w+3,style)
    poly('#2d234852',x-w,y-w/2,x,y+3,x+w+49,y-w/2,x+w,y-w)
    oval(x,y-w/2,w+5,w*.48,'#291c3947')
  }
  for(const [x,y] of towers)place('tower',x,y,44,220,'tower',tower,31)
  for(const [x,y,w,k] of stalls){
    place('stall',x,y,w+4,w/2+68,'stall'+w+k,c=>awning(c,w,k),w*.75)
    oval(x-w*.25+4,y-w*.28,w*.78,w*.32,'#381e3f64')
  }
  for(const [kind,x,y,k] of props){
    const wide=['cart','rack','cloth','wheel','kiln'].includes(kind)
    const gate=kind==='bridge'||kind==='pier'
    place(kind,x,y,gate?150:wide?78:39,gate?190:104,kind+k,c=>prop(c,kind,k),kind==='pier'?21:wide?37:kind==='bridge'?0:10,k)
    if(!['bridge','pier','char','outflow'].includes(kind)){
      const radius=wide?26:10
      oval(x+2,y,radius,round(radius*.41),'#3a22425a')
    }
  }
  scenery.sort((a,b)=>a.y-b.y)
}
export function paint(ctx,camera,time,actors,fx,data){
  if(!ground)setup(data)
  const x=round(camera.x),y=round(camera.y)
  ctx.save()
  ctx.translate(-x,-y)
  ctx.fillStyle='#153238'
  ctx.fillRect(x,y,camera.w,camera.h)
  ctx.drawImage(ground,x,y,camera.w,camera.h,x,y,camera.w,camera.h)
  details(ctx,time,camera,fx)
  const hero=fx.hero
  const queue=scenery.filter(p=>p.y+16>=y&&p.y-p.h<y+camera.h&&p.x+p.w>=x&&p.x-p.w<x+camera.w)
  for(const a of actors)queue.push(a)
  queue.sort((a,b)=>a.y-b.y)
  for(const obj of queue){
    if(obj.draw){
      ctx.save()
      obj.draw(ctx,round(obj.x),round(obj.y))
      ctx.restore()
    }else{
      const {x,y,w,h,dim}=obj,sprite=obj.image()
      if(dim&&hero&&hero.y<y){
        const u=round(hero.x-x+w),v=round(hero.y-y+h)
        if(u>=0&&u<w*2&&v>=0){
          let d=22
          for(let j=2;j<=31;j+=4)d=min(d,sprite.cover[(v-j)*2*w+u]??22)
          ctx.globalAlpha=.19+.81*min(1,max(0,(d-3)/12))
        }
      }
      ctx.drawImage(sprite,x-w,y-h)
      motion(ctx,obj,time,fx)
      ctx.globalAlpha=1
    }
  }
  ctx.restore()
}
