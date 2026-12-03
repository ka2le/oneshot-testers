/* Each mesh follows the silhouette of its species. The flank has a rounded
   cross section through the body that narrows into thin dorsal and tail fins. */
const ReefFish = (() => {
  const species = [
    {name:'Ocellaris clownfish', latin:'Amphiprion ocellaris', count:4, size:.94, depth:.27, peduncle:.22},
    {name:'Regal blue tang', latin:'Paracanthurus hepatus', count:3, size:1.04, depth:.25, peduncle:.26},
    {name:'Copperband butterflyfish', latin:'Chelmon rostratus', count:3, size:1.02, depth:.22, peduncle:.14},
    {name:'Lyretail anthias', latin:'Pseudanthias squamipinnis', count:6, size:.76, depth:.18, peduncle:.28}
  ];
  const clock={value:0},models=new Map(),length=2.53;
  function geometry(s,skin){
    const positions=[],uv=[],indices=[],sides=28;
    const rings=Math.ceil((skin.slices.length-1)/2),ratio=length/skin.w;
    for(let i=0;i<=rings;i++){
      const u=i/rings,[top,bottom]=skin.slices[Math.round(u*(skin.slices.length-1))];
      const flesh=THREE.MathUtils.clamp((u-s.peduncle)/(1-s.peduncle),0,1);
      const bulge=s.depth*Math.pow(Math.sin(Math.PI*flesh),.62);
      for(let j=0;j<=sides;j++){
        const angle=j/sides*Math.PI*2;
        const row=top+(bottom-top)*(.5-.5*Math.cos(angle));
        const finEdge=Math.max(0,1-Math.pow(Math.abs(Math.cos(angle)),4)*.68);
        positions.push((u-.52)*length,(skin.h*.5-row)*ratio,Math.sin(angle)*(.022+bulge*finEdge));
        uv.push(u,1-row/skin.h);
        if(i<rings && j<sides){
          const a=i*(sides+1)+j;
          indices.push(a,a+1,a+sides+1,a+1,a+sides+2,a+sides+1);
        }
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
  }
  function model(s){
    if(!models.has(s)){
      const skin=fishSkins[species.indexOf(s)];
      const texture=new THREE.TextureLoader().load(skin.src);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
      const material=new THREE.MeshStandardMaterial({map:texture,alphaTest:.32,roughness:.7,metalness:.015});
      material.onBeforeCompile=shader=>{
        shader.uniforms.swimTime=clock;
        shader.vertexShader='uniform float swimTime; varying vec3 reefWorld;\n'+shader.vertexShader
          .replace('#include <begin_vertex>',`
            #include <begin_vertex>
            float beat=swimTime*5.2+modelMatrix[3].x*.37+modelMatrix[3].z*.56;
            float wave=beat+position.x*2.9;
            float rear=1.0-smoothstep(-1.38,.64,position.x);
            transformed.z+=sin(wave)*(.032+.32*rear*rear);
            transformed.z+=sin(beat*1.14+position.x*5.)*smoothstep(.21,.62,abs(position.y))*.045;
            transformed.x+=.025*rear*cos(wave);
            reefWorld=(modelMatrix*vec4(transformed,1.)).xyz;
          `);
        shader.fragmentShader='uniform float swimTime; varying vec3 reefWorld;\n'+shader.fragmentShader
          .replace('#include <map_fragment>',`
            #include <map_fragment>
            float ribbon=sin(reefWorld.x*3.1+reefWorld.y*4.8+swimTime*.64+sin(reefWorld.z*2.+swimTime*.37));
            diffuseColor.rgb*=.965+.095*smoothstep(.72,1.,ribbon);
          `);
      };
      const group=new THREE.Group();group.add(new THREE.Mesh(geometry(s,skin),material));models.set(s,group);
    }
    return models.get(s).clone();
  }
  return {species,model,clock};
})();
