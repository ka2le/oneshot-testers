export const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h))
export function ease(t){t=clamp(t);return t*t*(3-2*t)}
export function makeTrack(route) {
  const turns=route.events.filter(e=>e.kind==='turn')
  function angle(s) {
    let a=.08*Math.sin(s*.042)*ease((s-28)/36)*(1-ease((s-route.length+98)/52))
    for (const t of turns) a+=t.lane*.545*ease((s-t.s+2)/12)
    if(route.index===0) a-=.545*ease((s-191)/48)
    return a
  }
  // Integrate unit tangents, interpolate the center and offset on the normal.
  const X=[0],Z=[0], n=(route.length+260)*4
  for(let i=1;i<=n;i++){
    const a=angle((i-.5)/4)
    X.push(X[i-1]+Math.sin(a)/4)
    Z.push(Z[i-1]-Math.cos(a)/4)
  }
  return function sample(s,x=0){
    const t=clamp(s*4,0,n-.0001),i=Math.floor(t),u=t-i,a=angle(s)
    let y=0
    for(const [b,e] of route.deck) y+=.56*clamp(Math.min(s-b,e-s)/5)
    return {x:X[i]+u*(X[i+1]-X[i])+x*Math.cos(a),y,
      z:Z[i]+u*(Z[i+1]-Z[i])+x*Math.sin(a)-s+t/4,a}
  }
}
