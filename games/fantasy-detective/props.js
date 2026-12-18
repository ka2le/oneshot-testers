// Pixel studies made in the field. 40 pixels per side, doubled to the portrait grid.
export function sketch(c,kind){
 const dark='#3c2933',light='#fff3c8',tan='#d39a55',red='#bc442c',shade='#854b32',gold='#ffd374',aqua='#2fa9ce'
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)}
 const disc=(x,y,n,k)=>{for(let i=-n;i<=n;i++){let j=Math.round(Math.sqrt(n*n-i*i));r(x-j,y+i,2*j+1,1,k)}}
 c.save();c.scale(2,2)
 if(kind==='wheel'){
  disc(20,20,16,dark);disc(20,20,14,tan);disc(20,20,12,shade);disc(20,20,11,light)
  for(let a=0;a<8;a++)for(let j=0;j<13;j++)r(19+Math.round(j*Math.cos(.785*a)),19+Math.round(j*Math.sin(.785*a)),3,3,shade)
  disc(20,20,5,dark);disc(20,20,3,tan);r(31,13,5,4,dark);r(31,19,5,3,dark)
 }else if(kind==='key'){
  disc(10,10,8,dark);disc(10,10,6,gold);disc(10,10,4,shade);disc(10,10,3,light)
  for(let j=0;j<20;j++){r(10+j,12+j,8,5,dark);r(11+j,12+j,5,4,tan);r(12+j,12+j,3,2,gold)}
  for(let j=0;j<2;j++){r(18+5*j,26+5*j,5,6,dark);r(19+5*j,26+5*j,3,5,tan)}
  r(12,30,5,6,dark);r(12,30,4,5,shade);r(12,30,3,3,gold)
 }else if(kind==='waves'){
  for(let j=0;j<3;j++)for(let i=2;i<37;i++){
   const y=12+j*7+Math.round(2*Math.cos(i*.5))
   r(i,y-1,1,6,dark);r(i,y,1,4,aqua);r(i,y,1,1,light)
  }
 }else if(kind==='wax'){
  r(9,24,8,14,red);r(24,22,7,15,shade)
  disc(20,18,16,shade);disc(20,17,15,red);disc(20,17,12,'#952633');disc(20,17,10,red)
  for(let x of [15,25])disc(x,15,3,gold)
  r(18,13,5,11,dark);for(let y of [14,18,22])r(18,y,5,2,tan);r(12,12,4,2,red)
  for(let i=0;i<6;i++)r(12+i*3,26,2,2,gold)
 }else if(kind==='book'){
  r(4,4,32,33,dark);r(5,5,30,31,shade);r(6,29,29,6,light);r(5,5,29,24,red);r(8,5,2,24,shade)
  for(let y of [8,25])r(11,y,20,1,gold)
  disc(21,17,5,shade);disc(21,16,4,gold);r(19,31,4,8,aqua)
 }else if(kind==='roll'){
  for(let i=0;i<17;i++){r(3+i,21-i,15,16,dark);r(4+i,22-i,13,14,light);r(15+i,24-i,2,10,tan)}
  disc(27,12,8,dark);disc(27,12,7,light);disc(27,12,5,tan);disc(27,12,3,dark);disc(26,13,2,aqua)
  for(let i=0;i<12;i++)r(8+i,17+i,4,4,red)
  for(let j=0;j<6;j++)r(28+j*2,25+j%3*3,2,2,aqua)
 }else{
  for(let x=3;x<36;x++){
    const y=7+Math.round((36-x)*.23)+(x%5===1?1:0)
    r(x,y,1,22,dark);if(x>3&&x<35)r(x,y+1,1,19,x%12<2?tan:light)
  }
  for(let j=0;j<8;j++){r(17,19+j,2,2,shade);r(17-j,20-j,2,2,shade);r(17+j,20-j,2,2,shade)}
  disc(27,21,5,aqua);r(24,19,9,3,'#267ac3');r(25,18,3,2,'#acffff')
 }
 c.restore()
}

export function sign(c,x,y,t,stage) {
 const fall=stage==='intro',live=stage==='title'||stage==='after'
 const float=fall&&t>=.65&&t<9.65,down=!live&&(!fall||t>=10)
 const h=down?0:live?59:float?39+Math.sin(t*5)*1.5:t<.65?59-20*(t/.65)**2:39*(1-((t-9.65)/.35)**2)
 const u=Math.round(x+(down?-24:-3)),v=Math.round(y-h+(down?2:0))
 const r=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),w,h)}
 if(live){
   r(x-30,y-76,4,76,'#462936');r(x-29,y-75,2,74,'#b9713c')
   r(x-31,y-76,46,5,'#4d2e31');r(x-30,y-75,45,2,'#d68849')
   for(let i of [-16,10])r(x+i,y-73,2,11,'#211d31')
 }
 if(float){
   c.save();c.shadowBlur=15;c.shadowColor='#69ffff';r(u-22,v-10,45,22,'#95fff4')
   for(let i=0;i<34;i++){
     const f=(t*1.6+i*.39)%1
     r(x+Math.sin(i*81)*(7+f*16),y-16-f*21,2,2,i%2?'#40dfff':'#fffde1')
   }
   c.restore()
 }
 const hh=down?5:10
 r(u-21,v-hh,43,hh*2+1,'#362134');r(u-20,v-hh+1,41,hh*2-2,'#a35732')
 r(u-19,v-hh+2,39,hh*2-5,'#edaf54');r(u-18,v-hh+3,37,hh*2-7,'#713532')
 if(!down){
   for(let i=-3;i<=3;i++)r(u-11+Math.abs(i),v+i,16-2*Math.abs(i),1,'#ffe49e')
   for(let i=-4;i<=4;i++)r(u+3+Math.abs(i),v+i,7-Math.abs(i),1,'#ffb759')
   r(u-8,v-1,2,2,'#381e2b')
   if(stage==='after')for(let j=0;j<9;j++){
     r(u-17+j*4,v+4,3,1,'#ffb84e');r(u-16+j*4,v+3,1,3,'#fffada')
   }
 }else for(let i=0;i<6;i++)r(u-5+Math.round(1.7*Math.sin(i*3)),v-5+i*2,3,2,'#371f2b')
 if(fall&&t>=10)for(let i=0;i<26;i++){
   const f=(t-10)*1.7
   if(f<1)r(u+Math.sin(i*77)*f*35,v-f*(1-f)*(20+i*3),3,2,i%2?'#ffe89a':'#aa6337')
 }
}




// A board of opened rollers. The watch counts each packet onto the cloth.
export function seizure(c,x,y,t){
 const box=(a,b,w,h,k)=>{c.fillStyle=k;c.fillRect(a,b,w,h)}
 box(x-27,y-6,54,10,'#483642')
 box(x-26,y-11,52,12,'#fcdfa7')
 box(x-26,y-9,52,2,'#b56346')
 box(x-26,y-6,52,6,'#ffeac7')
 for(let j=0;j<12;j++){
   const age=t-j*.16
   if(age<0)break
   const f=Math.min(1,age*3.1)
   const a=x-24+j*4,b=Math.round(y-5-(1-f)*12-Math.sin(f*Math.PI)*6)
   box(a,b,3,5,'#473442');box(a,b,3,3,'#509ec7');box(a+1,b,1,2,'#cfffff')
   box(a+1,b-1,1,1,'#674354')
 }
}

