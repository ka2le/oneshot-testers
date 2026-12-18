import {buildings,stalls,towers,props,trees} from './world-layout.js'
import {paint} from './world-paint.js'

// Coordinates are already projected. World pixels correspond to one ink pixel,
// so the feet used for picking, walking, and sorting are always the same point.
export const areas = {
  market:{name:'Market square',x:960,y:1160},
  gate:{name:'Bridge gate',x:1360,y:960},
  watch:{name:'Watchhouse',x:990,y:940},
  clinic:{name:'Free clinic',x:672,y:1016},
  dye:{name:'Dye yard',x:1296,y:1260},
  mill:{name:'Town mill',x:1675,y:1206},
  kilns:{name:'Charcoal kilns',x:1680,y:800},
  reed:{name:'Reedbank',x:2120,y:580},
  bell:{name:'Bellroot',x:1259,y:583}
}

export const spots = {}
function place(area,points) {
  for(const [id,x,y] of points) spots[id]={x,y,area}
}
place('market',[['pip',983,1152],['twist',1006,1166],['paper',867,1137]])
place('gate',[['keeper',1270,994],['kit',1206,1030],['sella',1332,1061],['basin',1380,982],['socket',1372,1027]])
place('watch',[['corporal',955,949],['smith',1084,925],['log',1013,920]])
place('clinic',[['nurse',636,1010],['ledger',737,1016]])
place('dye',[['cart',1326,1245]])
place('mill',[['miller',1642,1198],['seal',1576,1144],['outflow',1740,1218]])
place('kilns',[['tracks',1695,802]])
place('reed',[['maker',2077,590],['rack',2190,568]])
place('bell',[['beek',1232,560]])

export function areaAt(x,y) {
  let best=Infinity, area
  for(const [id,a] of Object.entries(areas)){
    const d=(a.x-x)**2+2*(a.y-y)**2
    if(d<best){ best=d; area=id }
  }
  return area
}

const width=2800, height=1800
// Width is the projected east-west radius of the street or plaza.
const roads=[
  [672,1016,960,1160,65],[960,1160,990,940,55],[672,1016,783,960,51],[783,960,990,940,55],
  [960,1160,1360,960,76],[990,940,1115,965,48],[1115,965,1256,1012,52],
  [960,1160,1144,1252,59],[1144,1252,1296,1260,62],[1210,1035,1300,1120,47],
  [1300,1120,1296,1260,52],[1296,1260,1435,1190,57],[1435,1190,1525,1160,53],
  [1260,1010,1650,1192,65],[1650,1192,1740,1218,50],
  [1360,960,1540,870,62],[1540,870,1680,800,58],
  [1680,800,1820,730,56],[1820,730,1930,715,48],[1930,715,2020,630,56],[2020,630,2120,580,59],
  [1540,870,1460,793,47],[1460,793,1400,765,48],[1400,765,1380,685,46],[1380,685,1300,618,45],[1300,618,1230,575,51],
  [960,1160,960,1160,149],[990,940,990,940,128],[672,1016,672,1016,122],
  [1296,1260,1296,1260,142],[1650,1192,1650,1192,134],[1680,800,1680,800,98],
  [2120,580,2120,580,136],[1230,575,1230,575,123],[1260,1010,1260,1010,134]
]
const ground=new Int16Array(width*height).fill(-220)
for(const [ax,ay,bx,by,r] of roads){
  const dx=bx-ax,dy=(by-ay)*2,ds=dx*dx+dy*dy||1,R=r+220
  for(let y=Math.min(ay,by)-Math.floor(R/2);y<Math.max(ay,by)+R/2;y++){
    for(let x=Math.min(ax,bx)-R;x<Math.max(ax,bx)+R;x++){
      const u=x-ax,v=(y-ay)*2,t=Math.max(0,Math.min(1,(u*dx+v*dy)/ds))
      const d=Math.round(r-Math.sqrt((dx*t-u)**2+(dy*t-v)**2)),i=y*width+x
      if(d>ground[i])ground[i]=d
    }
  }
}

function edge(x,y){ return ground[y*width+x]??-220 }
function river(x,y){ return y-x/2-280 }
function deck(x,y){ return y+x/2-1640 }
const blocked=new Uint8Array(width*height)
function block(x,y,rx,ry){
  for(let j=y-ry;j<=y+ry;j++)for(let i=x-rx;i<=x+rx;i++)
    if(Math.abs(j-y)/ry+Math.abs(i-x)/rx<=1) blocked[j*width+i]=1
}
// Cut the navigable verge back at architecture. Keep the centre of each
// interactable approachable, including the lip of the cart and the two desks.
for(const [x,y,w] of buildings)block(x,y-Math.round(w/2),w+6,Math.round(w/2)+4)
for(const [x,y,w] of stalls)block(x-Math.round(w/2)+9,y-Math.round(w/4)-6,Math.round(w*.72)+4,Math.round(w*.36)+2)
for(const [x,y] of towers)block(x,y-15,37,18)
for(const [x,y] of trees)block(x,y,10,5)
for(const [kind,x,y] of props){
  const size=({hive:10,kiln:30,vat:18,pot:6,barrel:9,crate:9,sack:7,timber:18,lamp:4,lane:4,char:4,shield:5,banner:5})[kind]
  if(size)block(x,y,size,Math.ceil(size/2))
}
for(const [x,y] of [[1013,911],[737,1007],[1576,1135],[1372,1019],[865,1126]])block(x,y,15,7)
block(1316,947,20,10)
block(1399,988,19,10)
block(1326,1231,32,12)
block(2190,553,33,12)
export function canWalk(x,y){
  x=Math.round(x);y=Math.round(y)
  if(x<0||x>=width||y<0||y>=height||edge(x,y)<-10||blocked[width*y+x]) return false
  return Math.abs(river(x,y))>=60 || Math.abs(deck(x,y))<=35
}

// Theta-smoothed A*. The 6px graph only decides the route. Endpoints and
// visibility are pixel-accurate even when a click falls between graph nodes.
const stride=6, cols=Math.ceil(width/stride),rows=height/stride
const dirs=[-1,1,-cols,cols,1+cols,-1+cols,1-cols,-1-cols]
const vtx=n=>({x:(n%cols)*stride,y:Math.floor(n/cols)*stride})
function clear(a,b){
  // Visit every crossed cell, including both neighbors at an exact corner.
  // Sampling only at fixed intervals cuts the odd pixel on oblique walls.
  const dx=b.x-a.x,dy=b.y-a.y,sx=Math.sign(dx),sy=Math.sign(dy)
  let x=Math.round(a.x),y=Math.round(a.y)
  const tx=Math.round(b.x),ty=Math.round(b.y)
  while(x!==tx||y!==ty){
    const u=x===tx?Infinity:(x+.5*sx-a.x)/dx
    const v=y===ty?Infinity:(y+.5*sy-a.y)/dy
    if(u===v&&(!canWalk(x+sx,y)||!canWalk(x,y+sy)))return false
    if(u<=v)x+=sx
    if(v<=u)y+=sy
    if(!canWalk(x,y))return false
  }
  return true
}
function nearest(p,limit=96){
  let best=-1,dist=Infinity
  const x=Math.round(p.x/stride),y=Math.round(p.y/stride)
  const exact=canWalk(p.x,p.y)
  for(let radius=0;radius*stride<=limit;radius++){
    for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
      if(Math.abs(i)<radius&&Math.abs(j)<radius)continue
      const n=(y+j)*cols+x+i,b=vtx(n),d=(p.x-b.x)**2+(p.y-b.y)**2
      if(d<dist&&canWalk(b.x,b.y)&&(!exact||clear(p,b))){best=n;dist=d}
    }
    if(dist<(radius*stride)**2)break
  }
  return best
}
export function path(sx,sy,tx,ty){
  const a={x:sx,y:sy},b={x:tx,y:ty}
  if(canWalk(tx,ty)&&clear(a,b))return [b]
  const start=nearest(a),end=nearest(b)
  if(start<0||end<0)return []
  const target=vtx(end),queue=[{n:start,f:0}],cost=new Float32Array(rows*cols).fill(Infinity)
  const from=new Int32Array(rows*cols),closed=new Uint8Array(rows*cols)
  cost[start]=0
  while(queue.length){
    const n=queue[0].n,last=queue.pop()
    if(queue.length){
      let j=0
      while(j*2+1<queue.length){
        let k=j*2+1
        if(k+1<queue.length&&queue[k+1].f<queue[k].f)k++
        if(queue[k].f>=last.f)break
        queue[j]=queue[k];j=k
      }
      queue[j]=last
    }
    if(n===end){
      const line=[],result=[]
      for(let j=n;j!==start;j=from[j])line.push(vtx(j))
      line.push(vtx(start))
      if(canWalk(tx,ty))line.unshift(b)
      let p=a
      for(let j=line.length-1;j>=0;j--){
        while(j>0&&clear(p,line[j-1]))j--
        p=line[j]
        result.push(p)
      }
      return result
    }
    if(closed[n])continue
    closed[n]=1
    const here=vtx(n)
    for(let d=0;d<8;d++){
      const m=n+dirs[d],g=cost[n]+(d<4?stride:stride*Math.SQRT2)
      if(closed[m]||g>=cost[m])continue
      const next=vtx(m)
      if(!canWalk(next.x,next.y)||!clear(here,next))continue
      cost[m]=g;from[m]=n
      const f=g+Math.hypot(next.x-target.x,next.y-target.y)
      let j=queue.length
      while(j&&queue[(j-1)>>1].f>f){queue[j]=queue[(j-1)>>1];j=(j-1)>>1}
      queue[j]={n:m,f}
    }
  }
  return []
}

export function drawWorld(ctx,camera,time,actors,fx){
  paint(ctx,camera,time,actors,fx,{width,height,edge,river,deck,spots})
}
