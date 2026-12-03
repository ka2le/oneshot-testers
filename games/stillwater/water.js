function makeWater(scene,reef){
  const waterDay=new THREE.Color('#287c91'),waterNight=new THREE.Color('#193956');
  scene.fog=new THREE.FogExp2(waterDay,.031);
  const waveMap=new THREE.TextureLoader().load(lagoonMaterials[4]);waveMap.wrapS=waveMap.wrapT=THREE.MirroredRepeatWrapping;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(76,32,20),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,uniforms:{time:reef.clock,night:reef.dark,waveMap:{value:waveMap},haze:{value:waterDay}},
    vertexShader:`varying vec3 world;void main(){world=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 world;uniform float time;uniform float night;uniform sampler2D waveMap;uniform vec3 haze;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
      void main(){
        vec3 dir=normalize(world-cameraPosition);float t=time*.12;
        float up=smoothstep(-.23,.7,dir.y);
        vec3 col=mix(haze,vec3(.035,.48,.60),up);
        vec3 sun=normalize(vec3(-.34,.73,-.44));float glow=max(0.,dot(dir,sun));
        col+=vec3(.32,.43,.34)*pow(glow,9.);
        float shaft=noise(dir.xz*15.+dir.y*vec2(4.,2.)+vec2(t*.06,0.));
        col+=vec3(.07,.17,.13)*pow(shaft,3.)*smoothstep(-.22,.15,dir.y)*(.18+.82*glow);
        if(dir.y>.012){
          float dist=(10.-cameraPosition.y)/dir.y;vec2 p=(cameraPosition.xz+dir.xz*max(0.,dist))*.44;
          p+=vec2(noise(p*.55+t*.52),noise(p*.7-t*.45))*2.2;
          float waves=sin(p.x*3.1+p.y*.46+t+sin(p.y*.82-t))+sin(p.y*4.6-t+sin(p.x*2.+t))*.56;
          float ripple=1.-smoothstep(.035,.48,abs(waves));
          float mask=smoothstep(.04,.40,dir.y)*exp(-max(0.,dist)*.013);
          vec2 wavesUV=p*vec2(.085,.18)+vec2(.009*t+.018*sin(p.y*.6+t),.01*cos(p.x+t));
          vec3 ceiling=texture2D(waveMap,wavesUV).rgb;
          ceiling=pow(ceiling,vec3(1.75));
          col=mix(col,ceiling*vec3(.86,1.10,1.08)+vec3(.19,.28,.23)*ripple,mask*.88);
          col+=vec3(.7,.74,.56)*pow(glow,77.)*(.44+ripple*.56);
        }
        col=mix(col,col*vec3(.17,.24,.46)+vec3(.003,.009,.021),night);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  dome.renderOrder=-10;scene.add(dome);
  return shade=>{scene.fog.color.copy(waterDay).lerp(waterNight,shade);reef.dark.value=shade};
}
