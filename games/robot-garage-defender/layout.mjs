// All measurements are in logical floor pixels. Points on the two tapes share the final four vertices.
export const WIDTH=1200, HEIGHT=800, FUSE=[578,394], GOAL=[1030,685]
export const MAIN=[[215,100],[215,595],[495,595],[495,222],[860,222],[860,440],[645,635],GOAL]
export const SIDE=[[1200,222],...MAIN.slice(4)]
export const PATHS=[MAIN,SIDE]
export const ZONES=[
 [[53,213],[137,153],[169,211],[157,346],[170,494],[152,612],[71,634],[44,475]],
 [[264,159],[391,145],[443,187],[445,304],[415,363],[290,363],[260,318]],
 [[264,522],[297,504],[399,508],[447,513],[448,558],[410,563],[286,564],[259,549]],
 [[304,651],[491,648],[569,593],[600,635],[560,725],[370,730],[289,696]],
 [[551,275],[746,269],[812,293],[811,411],[773,455],[683,464],[650,566],[552,570],[540,465],[623,443],[621,335],[540,336]],
 [[909,277],[1085,265],[1143,301],[1126,400],[1010,397],[919,426]],
 [[911,451],[1088,426],[1148,464],[1145,588],[1041,611],[850,601],[852,514]],
 [[513,116],[766,111],[817,157],[765,178],[551,174]],
 [[703,703],[917,720],[895,774],[686,769]]
]
export const dist=(x,y,X,Y)=>Math.hypot(X-x,Y-y)
export function segment(x,y,[a,b],[c,d]){
 const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/(u*u+v*v)))
 const X=a+t*u,Y=b+t*v
 return {x:X,y:Y,d:dist(x,y,X,Y),t}
}
export function fits(poly,x,y,r){
 let inside=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j]
  if((b>y)!=(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside
  if(segment(x,y,poly[j],poly[i]).d<r)return false
 }
 return inside
}
export function nearest(x,y,side=true){
 let best={d:Infinity}
 for(const path of side?PATHS:[MAIN]){
  for(let i=1;i<path.length;i++){
   const p=segment(x,y,path[i-1],path[i])
   if(p.d<best.d)best={...p,angle:Math.atan2(path[i][1]-path[i-1][1],path[i][0]-path[i-1][0])}
  }
 }
 return best
}
export const LENGTHS=PATHS.map(path=>path.map((p,i)=>i?dist(...path[i-1],...p):0).reduce((a,d)=>[...a,(a.at(-1)||0)+d],[]))
export function move(e){
 const p=PATHS[e.lane],l=LENGTHS[e.lane]
 let i=1
 while(i<l.length-1&&e.travel>l[i]) i++
 const [a,b]=p[i-1],[x,y]=p[i],u=(e.travel-l[i-1])/(l[i]-l[i-1])
 e.x=a+(x-a)*u;e.y=b+(y-b)*u;e.angle=Math.atan2(y-b,x-a)
 e.left=l.at(-1)-e.travel
}

