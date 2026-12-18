import * as T from './vendor/three.module.min.js'
const unitBox=new T.BoxGeometry()
const unitRound=new T.SphereGeometry(1,10,7)
const center=new T.Vector3(), up=new T.Vector3(0,1,0)
const angle=new T.Quaternion(), matrix=new T.Matrix4(), normal=new T.Matrix3()
const c=new T.Color(), q=new T.Vector3(), v=new T.Vector3()
const cylinders=new Map()
// Bake pieces of timber, cloth, rope and metal into a single draw.
export class Carving {
  constructor(){this.pos=[];this.col=[];this.norm=[]}
  add(g,color,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0){
    c.set(color)
    matrix.compose(center.set(x,y,z),rx?.isQuaternion?rx:angle.setFromEuler(new T.Euler(rx,ry,rz)),q.set(w,h,d))
    normal.getNormalMatrix(matrix)
    const p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<(g.index?g.index.count:p.count);i++){
      const j=g.index?g.index.array[i]:i
      v.fromBufferAttribute(p,j).applyMatrix4(matrix)
      this.pos.push(v.x,v.y,v.z)
      v.fromBufferAttribute(n,j).applyNormalMatrix(normal)
      this.norm.push(v.x,v.y,v.z)
      this.col.push(c.r,c.g,c.b)
    }
    return this
  }
  box(...a){return this.add(unitBox,...a)}
  ball(...a){return this.add(unitRound,...a)}
  rod(color,from,to,r,r2=r,sides=8){
    const id=r/r2+':'+sides
    if(!cylinders.has(id)) cylinders.set(id,new T.CylinderGeometry(1,r/r2,1,sides))
    const [x,y,z]=from,[a,b,d]=to
    q.set(a-x,b-y,d-z)
    const h=q.length()
    return this.add(cylinders.get(id),color,(x+a)/2,(y+b)/2,(z+d)/2,r2,h,r2,angle.setFromUnitVectors(up,q.normalize()))
  }
  tri(color,a,b,d){
    const n=v.fromArray(a).sub(q.fromArray(b)).cross(center.fromArray(b).sub(q.fromArray(d))).normalize()
    c.set(color)
    for(const p of [a,b,d]){
      this.pos.push(...p);this.col.push(c.r,c.g,c.b);this.norm.push(n.x,n.y,n.z)
    }
    return this
  }
  mesh(mat){
    const g=new T.BufferGeometry()
    for(const [name,arr] of [['position',this.pos],['color',this.col],['normal',this.norm]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
    return new T.Mesh(g,mat||new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:12,specular:0x222020}))
  }
}

export function paint(w,h,draw){
  const cv=document.createElement('canvas')
  cv.width=w;cv.height=h
  draw(cv.getContext('2d'),w,h)
  const map=new T.CanvasTexture(cv)
  map.colorSpace=T.SRGBColorSpace
  return map
}
export function decal(map,w,h,opacity=1){
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false,side:T.DoubleSide})
  mat.forceSinglePass=true
  return new T.Mesh(new T.PlaneGeometry(w,h),mat)
}
export function place(o,p,h=0){
  o.position.set(p.x,p.y+h,p.z)
  o.rotation.y=-p.a
  return o
}
export function random(seed=37){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
