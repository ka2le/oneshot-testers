// Shared ink and paint primitives, in local drawing units.
export const ink = '#132443', paper = '#fff8da', gilt = '#ffd046'
export const {sin,cos,abs,min,max,PI,atan2,hypot} = Math
export const mix = (a,b,f) => a+(b-a)*f
export function brush(c){
  c.lineCap=c.lineJoin='round'
}
export function local(c,x,y,angle=0,sx=1,sy=sx){
  c.save()
  c.translate(x,y)
  if(angle) c.rotate(angle)
  if(sx!==1 || sy!==1) c.scale(sx,sy)
}
export function shape(c,d,fill,w=0,line=ink){
  const p = typeof d==='string' ? new Path2D(d) : d
  if(fill) { c.fillStyle=fill; c.fill(p) }
  if(w>0) { c.lineWidth=w;c.strokeStyle=line;c.stroke(p) }
  return p
}
export function line(c,d,w=1.5,color=ink){ return shape(c,d,null,w,color) }
export function oval(c,x,y,a,b,fill,w=0,color=ink,angle=0){
  const p=new Path2D()
  p.ellipse(x,y,abs(a),abs(b),angle,0,PI*2)
  return shape(c,p,fill,w,color)
}
export function dot(c,x,y,r,fill,w=0,color=ink){return oval(c,x,y,r,r,fill,w,color)}
export function grad(c,x0,y0,x1,y1,...colors){
  const g=c.createLinearGradient(x0,y0,x1,y1)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
export function burst(c,x,y,r,color=paper){
  local(c,x,y,0,r)
  shape(c,'M0 -1Q.1 -.09 .72 0Q.1 .1 0 1Q-.1 .1 -.72 0Q-.1 -.09 0 -1',color)
  c.restore()
}
