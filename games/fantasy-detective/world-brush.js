// Small scanline brushes. All architecture, trees and terrain are painted
// on the same integer grid. Sprite sheets are generated locally on first use.
export const ink='#302435', wood='#603738', beam='#8f5040', brass='#e69a49', light='#ffe5a2'
export const {round,sin,cos,abs,min,max,floor,sqrt,PI}=Math
export function hash(x,y){
  let n=Math.imul(x,19078421)^Math.imul(y,6368573)
  n=Math.imul(n^(n>>>16),0x45d9f3b)
  return ((n^(n>>>16))>>>0)/4294967296
}
export function random(seed){
  return n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n
}
export function sheet(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
export function brushes(c){
  function box(x,y,w,h,t){
    c.fillStyle=t
    c.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(a,b,x,y,t,w=1){
    const l=max(abs(a-x),abs(b-y),1)
    c.fillStyle=t
    for(let i=0;i<=l;i++)
      c.fillRect(round(a+(x-a)*i/l),round(b+(y-b)*i/l),w,w)
  }
  function oval(x,y,rx,ry,t){
    c.fillStyle=t
    const l=round(ry)
    for(let i=-l;i<=l;i++){
      const n=round(rx*sqrt(1-i*i/((l+.45)**2)))
      c.fillRect(round(x)-n,round(y)+i,n*2+1,1)
    }
  }
  function poly(t,...pts){
    const n=pts.length
    let l=Infinity,r=-Infinity
    for(let i=1;i<n;i+=2){l=min(l,pts[i]);r=max(r,pts[i])}
    c.fillStyle=t
    for(let y=round(l);y<r;y++){
      let m=Infinity,h=-Infinity
      for(let j=0,k=n-2;j<n;k=j,j+=2){
        if((pts[j+1]>y)===(pts[k+1]>y))continue
        const x=round(pts[j]+(y-pts[j+1])*(pts[k]-pts[j])/(pts[k+1]-pts[j+1]))
        m=min(m,x);h=max(h,x)
      }
      if(m<=h)c.fillRect(m,y,h-m+1,1)
    }
  }
  // Project a flat segment (facing SE or SW) over a vertical range.
  function wall(x,y,dx,dy,height,t){
    poly(t,x,y,x+dx,y+dy,x+dx,y+dy-height,x,y-height)
  }
  return {box,line,oval,poly,wall}
}


