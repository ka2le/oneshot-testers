/* Continuous sand, living coral colonies and eroded limestone, in metres. */
function buildReef(scene) {
  const TAU = Math.PI * 2, V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  let seed = 83309;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const between=(a,b)=>a+(b-a)*random(),pick=arr=>arr[Math.floor(random()*arr.length)];
  const colorCache=new Map();
  function color(hex){if(!colorCache.has(hex))colorCache.set(hex,new THREE.Color(hex));return colorCache.get(hex)}
  const islands=[
    [-6.6,2.4,2.65,2.1], [6.9,2.0,2.5,2.15], [-3.6,-4.7,2.05,1.30],
    [3.7,-5.7,2.3,1.65], [-.65,3.8,1.25,.78], [9,-3.3,1.65,1.42],
    [-9,-3.4,1.95,1.30], [.2,-9.6,2.0,1.48]
  ];
  const solids=[],clock={value:0},dark={value:0};
  const floor=(x,z)=>-4.45+.19*Math.sin(x*.48+z*.27)+.14*Math.sin(z*.61-x*.13)+.085*Math.sin(x*.92+z*.61);
  const pos=[],rgb=[],kind=[],idx=[];
  function vertex(x,y,z,c,light=1,type=0){
    const i=pos.length/3;pos.push(x,y,z);rgb.push(c.r*light,c.g*light,c.b*light);kind.push(type);return i;
  }
  function quad(a,b,c,d){idx.push(a,b,d,b,c,d)}
  const textures=lagoonMaterials.slice(0,4).map(src=>{
    const t=new THREE.TextureLoader().load(src);t.wrapS=t.wrapT=THREE.MirroredRepeatWrapping;t.anisotropy=4;return t;
  });
  let sharedMaterial;
  const landscape=new THREE.Group();
  function flush() {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    g.setAttribute('reefKind',new THREE.Float32BufferAttribute(kind,1));g.setIndex(idx);g.computeVertexNormals();
    const m=sharedMaterial || new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.89});
    m.onBeforeCompile=shader=>{
      shader.uniforms.reefTime=clock;
      ['stoneMap','sandMap','skinMap','plateMap'].forEach((name,i)=>{shader.uniforms[name]={value:textures[i]}});
      shader.uniforms.moonlight=dark;
      shader.vertexShader='attribute float reefKind; varying float habitatKind; varying vec3 habitatPos; uniform float reefTime;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          habitatKind=reefKind;
          if(reefKind>3.){float bend=reefKind-4.; transformed.x+=.10*bend*sin(reefTime*1.1+position.z+position.x*.65); transformed.z+=.05*bend*cos(reefTime*.73+position.x);}
          habitatPos=transformed;`);
      shader.fragmentShader=`varying float habitatKind; varying vec3 habitatPos; uniform float reefTime,moonlight;
        uniform sampler2D stoneMap,sandMap,skinMap,plateMap;
        vec3 surfaceColor(sampler2D tex,vec3 p,vec3 n){
          vec3 weights=pow(abs(n),vec3(4.));weights/=max(.001,weights.x+weights.y+weights.z);
          return texture2D(tex,p.yz).rgb*weights.x+texture2D(tex,p.xz).rgb*weights.y+texture2D(tex,p.xy).rgb*weights.z;
        }
        `+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 q=habitatPos;
          float d=distance(cameraPosition,q);
          float detail=1.-smoothstep(8.,35.,d);
          vec3 geomNormal=normalize(cross(dFdx(q),dFdy(q)));
          vec3 texel=vec3(.65);float bumpStrength=.011;
          if(habitatKind<.5){
            texel=texture2D(sandMap,q.xz*.17).rgb;
            diffuseColor.rgb*=mix(vec3(.71),texel,1.35)*1.32;
          }else if(habitatKind<1.5){
            texel=surfaceColor(stoneMap,q*.65,geomNormal);
            diffuseColor.rgb*=pow(texel,vec3(1.47))*2.33;
            bumpStrength=.055;
          }else if(habitatKind<3.5){
            texel=habitatKind<2.5?surfaceColor(skinMap,q*1.35,geomNormal):surfaceColor(plateMap,q*1.27,geomNormal);
            float lum=dot(texel,vec3(.28,.55,.17));
            diffuseColor.rgb*=clamp((lum-.49)*1.12+.91,.42,1.45);
            bumpStrength=.022;
          }
          float relief=dot(texel,vec3(.30,.58,.12))*bumpStrength;
          vec3 p=q*19.; float grain=sin(p.x+sin(p.z*1.8))*sin(p.y*1.8+p.z*.8);
          float grit=sin(q.x*83.+q.y*71.)*cos(q.z*89.-q.y*31.);
          diffuseColor.rgb*=1.+grain*.065+grit*.045*detail;
          if(habitatKind>1.5 && habitatKind<2.5){
            vec2 polyp=fract(vec2(q.x*14.+q.z*6.,q.y*16.+q.z*10.))-.5;
            diffuseColor.rgb*=1.-.24*(1.-smoothstep(.06,.32,length(polyp)))*detail;
          }
          vec2 uv=q.xz*.78+q.y*vec2(.34,.21);float t=reefTime*.21;
          vec2 a=uv+vec2(.68*sin(uv.y*1.7+t),.72*cos(uv.x*1.46-t*.76));
          float twine=abs(sin(a.x*2.35+t)+.82*sin(a.y*2.64-t));
          float caustic=(1.-smoothstep(.02,.23,twine))*(.48+.38*sin(uv.x*.57-uv.y*.43+t));
          diffuseColor.rgb*=1.+caustic*(habitatKind<.5?.52:.29);
         `)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
           vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
           vec3 R1=cross(dy,normal),R2=cross(normal,dx);
           float det=dot(dx,R1);
           normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*R1+dFdy(relief)*R2));
        `);
    };
    sharedMaterial=m;
    const patch=new THREE.Mesh(g,m);patch.castShadow=true;patch.receiveShadow=true;landscape.add(patch);
    pos.length=rgb.length=kind.length=idx.length=0;
  }
  // An oriented, tapered sweep with rounded joints and a paler growing tip.
  function tube(path,radii,colors,sides=6,type=2){
    let lastRow;const dir=V(),axis=V(),other=V(),top=color(colors[1]),base=color(colors[0]),mix=new THREE.Color();
    const reference=Math.abs(path[1].clone().sub(path[0]).normalize().z)>.88?V(1,0,0):V(0,0,1);
    for(let i=0;i<path.length;i++){
      const p=path[i],v=i/(path.length-1);
      dir.subVectors(path[Math.min(path.length-1,i+1)],path[Math.max(0,i-1)]).normalize();
      axis.crossVectors(dir,reference).normalize();other.crossVectors(dir,axis);
      const start=pos.length/3;mix.copy(base).lerp(top,Math.pow(v,2.1));
      for(let j=0;j<sides;j++){
        const a=j*TAU/sides,x=Math.cos(a)*radii[i],y=Math.sin(a)*radii[i];
        vertex(p.x+axis.x*x+other.x*y,p.y+axis.y*x+other.y*y,p.z+axis.z*x+other.z*y,mix,.79+.21*v,type);
        if(i){const k=(j+1)%sides;quad(lastRow+j,lastRow+k,start+k,start+j)}
      }
      lastRow=start;
    }
    const p=path[path.length-1],cap=vertex(p.x,p.y,p.z,top,1,type);
    for(let j=0;j<sides;j++)idx.push(lastRow+j,lastRow+(j+1)%sides,cap);
  }
  function ellipsoid(x,y,z,rx,ry,rz,colors,rough,type=1,collide=true){
    const phase=between(0,9),rings=rx>.9?11:8,sides=rx>.9?22:14,start=pos.length/3,c=new THREE.Color();
    for(let i=0;i<=rings;i++)for(let j=0;j<=sides;j++){
      const a=j/sides*TAU,b=i/rings*Math.PI,nx=Math.cos(a)*Math.sin(b),ny=Math.cos(b),nz=Math.sin(a)*Math.sin(b);
      const ridges=Math.sin(nx*7+nz*4+phase)*Math.cos(ny*9-nz*5)+.46*Math.sin(nz*15-nx*8+ny*3);
      const radius=1+rough*ridges;let lit=.47+.48*(ny*.5+.5)+.10*ridges;
      c.copy(color(colors[0])).lerp(color(colors[1]),Math.max(0,Math.min(1,.32+ny*.30+ridges*.30)));
      vertex(x+rx*nx*radius,y+ry*ny*radius,z+rz*nz*radius,c,lit,type);
      if(i&&j){const k=start+i*(sides+1)+j;quad(k-sides-2,k-sides-1,k,k-1)}
    }
    if(collide)solids.push({x,y,z,rx:rx*1.08,ry:ry*1.08,rz:rz*1.08});
  }
  const branching=[
    ['#284bad','#a9bbff'],['#b6424f','#ffb883'],['#8242a8','#dc9bef'],
    ['#ca5b27','#ffc68c'],['#20847e','#a6f2d8'],['#c34379','#ffaeca']
  ];
  function staghorn(x,y,z,h,r,palette){
    const count=Math.floor(17+r*5);
    for(let i=0;i<count;i++){
      const a=i*2.39996+between(-.18,.18),spread=Math.sqrt((i+.4)/count),dx=Math.cos(a)*r*spread,dz=Math.sin(a)*r*spread;
      const height=h*(1-.43*spread**2)*between(.71,1.13),thick=between(.034,.079)*h;
      const root=V(x+dx*.08,y,z+dz*.08),mid=V(x+dx*.58,y+height*.38,z+dz*.58),tip=V(x+dx,y+height,z+dz);
      tube([root,mid,tip.clone().lerp(mid,.16),tip],[thick,thick*.85,thick*.48,thick*.22],palette);
      for(let j=0;j<4;j++){
        const fraction=.12+j*.21,start=mid.clone().lerp(tip,fraction),theta=a+between(-2.2,2.2);
        const end=start.clone().add(V(Math.cos(theta)*r*between(.16,.43),height*between(.19,.42),Math.sin(theta)*r*.35));
        const elbow=start.clone().lerp(end,.66);elbow.y-=.07*h;
        tube([start,elbow,end,end.clone().add(V(0,.034*h,0))],[thick*.55,thick*.46,thick*.29,thick*.11],palette,6);
        if(j<3){const fork=elbow.clone().add(V(Math.cos(theta+.9)*.13*r,.15*h,Math.sin(theta+.9)*.13*r));
          tube([elbow,fork,fork.clone().add(V(0,.024*h,0))],[thick*.33,thick*.20,thick*.07],palette,5)}
      }
    }
  }
  // Wavy shelves have distinct upper and lower surfaces and a pale growing rim.
  function plates(x,y,z,h,r,palette){
    const c=new THREE.Color();
    for(let i=0;i<7;i++){
      const a=i*2.39996,rr=r*between(.47,.87)*(1-i*.045),cx=x+Math.cos(a)*r*.35,cz=z+Math.sin(a)*r*.35,cy=y+h*(.12+i*.115);
      const rings=5,sides=38,offset=pos.length/3;
      for(let shell=0;shell<2;shell++)for(let j=0;j<=rings;j++)for(let k=0;k<sides;k++){
        const v=j/rings,ang=k/sides*TAU,wave=1+.09*Math.sin(ang*5+a)+.04*Math.sin(ang*11-i);
        const fold=v*v*(.11*Math.sin(ang*5+a)+.10*Math.cos(ang*2+i));
        c.copy(color(palette[0])).lerp(color(palette[1]),v>.84?.80:.16+.12*Math.sin(v*27+ang*3));
        vertex(cx+rr*v*wave*Math.cos(ang),cy+rr*(.25*v*v+fold)-shell*.045,cz+rr*v*wave*Math.sin(ang),c,shell?.5:.84+.16*v,3);
        if(j){const n=(k+1)%sides,b=offset+shell*(rings+1)*sides+j*sides;
          if(shell)quad(b-sides+k,b-sides+n,b+n,b+k);else quad(b+k,b+n,b-sides+n,b-sides+k)}
      }
      const rim=offset+rings*sides,lower=rim+(rings+1)*sides;
      for(let k=0;k<sides;k++){const n=(k+1)%sides;quad(rim+k,lower+k,lower+n,rim+n)}
    }
  }
  // Gorgonian branches grow outward in a slightly folded fan.
  function fan(x,y,z,h,r,palette,angle){
    const u=V(Math.cos(angle),0,Math.sin(angle)),w=V(-u.z,0,u.x);
    function at(t,v){return V(x,y,z).addScaledVector(u,r*(t*(.10+v*.93)+.023*Math.sin(v*21+t*11)*v+.033*Math.sin(v*15+t*31)*v)).addScaledVector(w,r*(.14*Math.sin(4*t+v*2)+.18*t*t)*v).add(V(0,h*v*(1-.33*t*t),0))}
    const tracks=22,layers=9;
    for(let i=0;i<tracks;i++){
      const t=i/(tracks-1)*2-1,line=[],widths=[];
      for(let j=0;j<=layers;j++){const v=j/layers;line.push(at(t,v));widths.push(h*(.023*(1-v)+.0055))}
      tube(line,widths,palette,5);
      if(i<tracks-1)for(let j=2;j<layers;j++){const v=(j+between(-.2,.2))/layers,tip=at(t+2/(tracks-1),(j+between(.1,.8))/layers);
        tube([at(t,v),tip],[h*.007,h*.0055],palette,4)}
    }
  }
  function sponges(x,y,z,h,r){
    for(let i=0;i<9;i++){
      const a=between(0,TAU),spread=Math.sqrt(random())*r*.66,s=h*between(.34,.95),rad=s*between(.11,.20);
      const cx=x+Math.cos(a)*spread,cz=z+Math.sin(a)*spread,cy=y+s,top=V(cx+Math.cos(a)*.12*s,cy,cz+Math.sin(a)*.12*s);
      const levels=[[0,.48],[.38,.8],[.87,.93],[1,1],[.98,.70],[.64,.52]],start=pos.length/3,n=13;
      for(let k=0;k<levels.length;k++)for(let j=0;j<n;j++){
        const [v,sz]=levels[k],th=j/n*TAU,rr=rad*sz*(1+.06*Math.sin(th*3+i));
        vertex(cx+(top.x-cx)*v+rr*Math.cos(th),y+s*v+.025*s*Math.sin(th*2)*v,cz+(top.z-cz)*v+rr*Math.sin(th),color(k===3?'#ffc985':k===5?'#77444b':'#d98a73'),k<2?.65:1,2);
        if(k){const b=start+k*n,l=(j+1)%n;quad(b-n+j,b-n+l,b+l,b+j)}
      }
    }
  }
  function grass(x,y,z,s){
    for(let i=0;i<19;i++){
      const a=between(0,TAU),r=between(.02,.35)*s,angle=between(0,TAU),h=between(.45,1.3)*s,w=between(.027,.065)*s;
      const base=pos.length/3,c=color(pick(['#559764','#699c62','#97b669','#407c67']));
      for(let j=0;j<7;j++){
        const v=j/6,bend=.31*h*v*v,cx=x+r*Math.cos(a)+bend*Math.cos(a),cz=z+r*Math.sin(a)+bend*Math.sin(a);
        for(const sign of [-1,1])vertex(cx+sign*w*(1-v*.97)*Math.cos(angle+v),y+h*v,cz+sign*w*(1-v*.97)*Math.sin(angle+v),c,.49+.51*v,4+v);
        if(j){const b=base+j*2;quad(b-2,b-1,b+1,b)}
      }
    }
  }
  // Terrain vertices carry broad contact shadows around limestone foundations.
  const extent=128,steps=144,sand=color('#d1c9a1');
  for(let i=0;i<=steps;i++)for(let j=0;j<=steps;j++){
    const x=(j/steps-.5)*extent,z=(i/steps-.5)*extent;
    let shadow=0;for(const [cx,cz,r] of islands){const d=((x-cx)**2+(z-cz)**2)/(r*r);shadow=Math.max(shadow,Math.exp(-d*.8))}
    const lit=.94-.46*shadow+.038*Math.cos(x*3+Math.sin(z)*2+z*2);
    vertex(x,floor(x,z),z,sand,lit,0);
    if(i&&j){const k=i*(steps+1)+j;quad(k-steps-2,k-1,k,k-steps-1)}
  }
  flush();
  islands.forEach(([x,z,r,h],n)=>{
    const y=floor(x,z);
    ellipsoid(x,y-.05,z,r,h,r*.84,['#575e56','#aaa28a'],.12);
    // Each shelf grows its own colony with space between adjacent heads.
    for(let j=0;j<12;j++){
      const a=j*2.39996+n*.9,spread=j===0?0:Math.sqrt(j/12)*1.13;
      const xx=x+Math.cos(a)*spread*r,zz=z+Math.sin(a)*spread*r*.85,base=y+h*Math.sqrt(Math.max(0,1-spread**2))*.85;
      const size=r*(j===0?.73:between(.29,.54)),lift=size*between(.28,.61);
      ellipsoid(xx,base-.17,zz,size*1.04,lift,size*.86,['#626657','#bcb398'],.15);
      const yy=base+lift*.69-.12,style=(j*5+n*3)%11,pal=branching[(j*3+n)%branching.length];
      let tall=size*between(1.0,1.65),wide=size*between(.71,1.05);
      if(style<5){staghorn(xx,yy,zz,tall,wide,pal)}
      else if(style<8){tall*=.68;plates(xx,yy,zz,tall,wide*1.1,pick([['#478e82','#c2dec0'],['#ba7773','#f6c5a0'],['#6f83a4','#b6dbd6']]))}
      else if(style<10){tall*=1.24;fan(xx,yy,zz,tall,wide*1.15,['#ad3555','#ff9293'],between(-1.3,1.3))}
      else sponges(xx,yy,zz,tall,wide);
      solids.push({x:xx,y:yy+tall*.41,z:zz,rx:wide*.88,ry:tall*.60,rz:wide*(style===8||style===9?.52:.85)});
    }
    for(let j=0;j<13;j++){const a=between(0,TAU),rr=r*between(1,1.49),xx=x+rr*Math.cos(a),zz=z+rr*Math.sin(a)*.89;
      if(j%3)grass(xx,floor(xx,zz)-.08,zz,between(.48,.97));else ellipsoid(xx,floor(xx,zz),zz,.48,.26,.4,['#797c70','#b9ac92'],.19)}
    flush();
  });
  // Outer patch reefs fade into blue water as the camera travels around the lagoon.
  for(let i=0;i<58;i++){
    const a=TAU*i/58,dist=between(20,33),x=Math.cos(a)*dist,z=Math.sin(a)*dist;
    ellipsoid(x,floor(x,z)-.35,z,between(1.8,4.7),between(.7,2.4),between(1.9,4),['#457875','#77988b'],.20,1,false);
  }
  flush();scene.add(landscape);
  return {landscape,solids,floor,clock,dark};
}
