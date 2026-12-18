// Snowman Attack • the valley
// The gouache underpainting is laid down once per scene and viewport. Snow,
// chimney plumes, track marks, twinkling bulbs and ice run on the game clock.
const {sin, cos, PI, abs, min, max, floor} = Math, TAU=2*PI
const palettes=[
  ['#152451','#4765a6','#ec9baf','#7689ba','#b2d8f6','#e5f4ff','#8097ca','#424675'],
  ['#211c56','#655da6','#f3acaf','#7c7ac0','#b9cffb','#daeafd','#747fc1','#3d4077'],
  ['#102450','#1b6692','#8ae1d5','#519fc1','#99d4ec','#ceeffb','#578ab9','#294578'],
  ['#1a1849','#515395','#dc91af','#7289bd','#b2cff5','#e7eeff','#828fc5','#494978']
]
const ink='#252a50', light='#fffce6', gold='#ffc25c', white='#f5fbff'
function prng(n){
  return () => ((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
}
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c
}
function gradient(g,colors){
  for(let i=0;i<colors.length;i++)g.addColorStop(i/(colors.length-1),colors[i])
  return g
}
function star(g,x,y,r,n,shade,tilt=0,ratio=.44){
  g.beginPath()
  for(let i=0;i<2*n;i++){
    const a=PI*i/n+tilt, d=i%2?r*ratio:r
    g.lineTo(x+sin(a)*d,y-cos(a)*d)
  }
  g.closePath()
  g.fillStyle=shade
  g.fill()
}
let grain
function paper(){
  if(!grain){
    const c=surface(256,256), g=c.getContext('2d'), pixels=g.createImageData(256,256)
    const random=prng(6435189)
    for(let i=0;i<pixels.data.length;i+=4){
      const k=random()>.5
      pixels.data[i]=k?255:37
      pixels.data[i+1]=k?245:44
      pixels.data[i+2]=k?242:92
      pixels.data[i+3]=floor(random()*21)
    }
    g.putImageData(pixels,0,0)
    grain=c
  }
  return grain
}
function paint(g,scene,L,R,top){
  const bottom=854-top, W=R-L, rand=prng(835+scene*35)
  const [night,dusk,dawn,haze,blue,snow,banks,far]=palettes[scene]
  const animation={smoke:[],glints:[],tree:[],lamps:[],clock:null}
  const choice=a=>a[floor(rand()*a.length)]
  g.lineJoin='round';g.lineCap='round'
  function place(x,y,s,fn,angle=0,mirror=false){
    g.save()
    g.translate(x,y)
    g.rotate(angle)
    g.scale(mirror?-s:s,s)
    fn()
    g.restore()
  }
  function box(x,y,w,h,fill){
    g.fillStyle=fill;g.fillRect(x,y,w,h)
  }
  function oval(x,y,rx,ry,fill,angle=0){
    g.beginPath()
    g.ellipse(x,y,rx,ry,angle,0,TAU)
    g.fillStyle=fill;g.fill()
  }
  function path(d,fill,stroke,width=1){
    const p=new Path2D(d)
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
  }
  const line=(d,stroke,w)=>path(d,null,stroke,w)
  const vertical=(y,h,...colors)=>gradient(g.createLinearGradient(0,y,0,y+h),colors)
  const horizontal=(x,w,...colors)=>gradient(g.createLinearGradient(x,0,x+w,0),colors)
  function glow(x,y,r,shade){
    const f=g.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,shade)
    f.addColorStop(.28,shade.slice(0,7)+'55')
    f.addColorStop(1,shade.slice(0,7)+'00')
    box(x-r,y-r,2*r,2*r,f)
  }
  function cloud(x,y,r,fill=white){
    oval(x,y,r,r*.23,fill)
    oval(x-r*.32,y-r*.12,r*.45,r*.23,fill)
    oval(x+r*.36,y-r*.05,r*.5,r*.23,fill)
    oval(x+r*.08,y-r*.15,r*.3,r*.26,fill)
  }
  function drift(x,y,r,lit=false){
    oval(x,y+r*.11,r*1.12,r*.18,'#364c9242')
    cloud(x,y,r,vertical(y-r*.33,r*.58,lit?'#fffbdc':white,blue,banks))
    line(`M${x-.81*r} ${y-r*.1}q${r*.2} ${-.21*r} ${r*.38} ${-.16*r}`,'#ffffffaa',max(1,r*.033))
  }
  function sky(){
    box(L,top-5,W,162-top,vertical(-3,142,night,dusk,dawn))
    if(top<0){
      const stars=prng(417+scene)
      box(L,top,W,-top,vertical(top,-top,'#0e133b',night))
      for(let j=0;j<-top*.91;j++){
        const x=L+W*stars(),y=top*stars()
        oval(x,y,.4+.7*stars(),.3+.6*stars(),'#fffff6bf')
        if(j%11===1){
          glow(x,y,10,'#ffc3975a')
          animation.glints.push([x,y,1.8+stars()*2.9])
        }
      }
    }
    // Fanned ribbons of light behind a high, thin winter moon.
    const aqua=scene===2?'#8affdd5f':'#88d0ff28'
    for(let i=0;i<4;i++){
      const n=i*158+79
      path(`M${L} 142Q${n-320} 54 ${n} 74 T${n+790} 4V-45H${L}Z`,vertical(12,75,'#acfdea00',aqua))
    }
    for(let i=0;i<W*.16;i++){
      const x=L+rand()*W,y=rand()*117
      oval(x,y,rand()+.32,rand()*.65+.37,'#fff7e2bb')
      if(i%13===0)animation.glints.push([x,y,1+rand()*2.9])
    }
    const mx=[307,155,242,342][scene], my=[64,62,70,62][scene]
    glow(mx,my,76,'#ffc28080')
    oval(mx,my,25,25,'#fff3c442')
    oval(mx,my,21,21,vertical(my-20,40,'#fffef0','#ffe9ac'))
    oval(mx-9,my+7,4.7,4.7,'#ffc98d50')
    oval(mx-12,my+1,2.4,2.4,'#ffc98d48')
    oval(mx+10,my-8,3,3,'#ffb36b41')
    for(let i=0;i<W*.011;i++){
      const x=rand()*W+L,y=65+rand()*42
      place(x,y,rand()*.55+.6,()=>path('M-97 0C-50 2 -42 -10 -21 -7Q-8 -14 14 -5T80 -3C78 0 -12 7 -97 0','#ffefd126'))
    }
    // Mountain paper cuts and a forest receding into lilac air.
    for(let n=0;n<3;n++){
      const color=[haze,far,night][n],mountain=x=>100+n*16+15*cos(x*.021+n)+7*sin(x*.047-n)
      let d=`M${L-7} 171`
      for(let x=L-7;x<R+23;x+=19)d+=` L${x} ${mountain(x)+7*rand()}`
      path(d+`V171Z`,color)
      for(let x=L-3;x<R+13;x+=5){
        const y=mountain(x)+6, h=5+rand()*17
        path(`M${x-4} ${y+6}l4 -${h} 5 ${h}Z`,color)
        if(rand()<.22)oval(x,y-.8,1.1,1.6,'#ffe7a7')
      }
    }
    box(L,94,W,76,vertical(94,60,'#999dce00',haze))
  }
  // Blue spruce. Each bough has shaded undersides and separately scalloped snow.
  function spruce(x,y,s,{lit=false,frost=false,main=false}={}){
    place(x,y,s,()=>{
      oval(0,0,51,9,'#35487e4c')
      box(-6,-46,12,48,'#3c3454')
      for(let i=0;i<5;i++){
        const w=60-i*10.4, by=-16-i*23
        place(0,by,w/50,()=>{
          path('M-53 2Q-22 -15 -10 -52L0 -66Q11 -34 26 -20T54 0L42 1L47 7L27 6L34 11L13 9L15 14L-9 12L-17 16L-15 9L-35 12L-30 6L-48 9L-40 3Z',vertical(-40,55,'#397782',main?'#174b54':ink))
          for(let j=0;j<20;j++){
            const cx=rand()*75-38, cy=rand()*12-20+abs(cx)*.33
            line(`M${cx} ${cy}l${cx*.35} ${6+rand()*5}`,'#83c3b14c',1+rand()*1.7)
          }
          path('M-50 -5Q-32 -19 -20 -39Q-18 -47 -10 -53Q-9 -63 1 -67Q12 -63 13 -46Q19 -35 24 -34Q33 -17 49 -6C60 -4 57 8 44 5Q32 5 31 0Q28 -5 22 -1Q20 -1 15 -7C11 -1 4 -1 4 5C0 11 -16 6 -17 1Q-22 0 -25 -6Q-30 1 -41 2Q-58 7 -50 -5',vertical(-45,54,white,main?'#a1cad6':frost?'#dceffd':'#aaccf0',main?'#48839a':banks))
          path('M-49 -4 Q-32 -18 -21 -40Q-17 -50 -11 -52Q-8 -70 4 -66Q-3 -57 -10 -35Q-20 -17 -34 -13L-40 -6Q-45 -1 -49 -4','#ffffffb0')
          for(let j=0;j<7;j++){
            const xx=(rand()-.5)*68
            oval(xx,-rand()*14-8+abs(xx)*.2,1.9,1.6,'#ffffff88')
          }
        })
        if(lit){
          const n=2+floor(w/9)
          line(`M${-w*.8} ${by-5}q${w*.8} ${w*.49} ${w*1.6} 0`,'#29425f',1.2)
          for(let j=0;j<n;j++){
            const v=j/(n-1),xx=(v-.5)*w*1.6,yy=by-5+v*(1-v)*w*.98
            if(main){
              oval(xx,yy,2.6,2.8,'#315675')
              animation.tree.push([x+xx*s,y+yy*s,choice([gold,'#f96165','#ffe5b6','#86ffdf']),s])
            }else{
              glow(xx,yy,9,'#ffc44fa0')
              oval(xx,yy,2,2,j%2?'#ffa248':light)
            }
          }
        }
      }
      if(main){
        glow(0,-137,28,'#ffb239d0')
        star(g,0,-137,14,5,'#e28b2e')
        star(g,-1,-139,13,5,'#fff5b4')
        star(g,-1,-139,9,5,gold)
      }
    })
  }
  function candleWindow(x,y,s,arch=false){
    place(x,y,s,()=>{
      path('M-14 18V-14Q-14 -20 -8 -20H8Q14 -20 14 -14V18Z','#362c4c','#e39360',1.4)
      box(-11,-17,22,33,vertical(-17,32,'#ff8638','#fff5a8'))
      if(arch)path('M-11 -17H11V-12Q0 -21 -11 -12Z','#ce5a35')
      for(let k=0;k<2;k++)box(-11,-7+k*11,22,1.8,'#8e4735')
      box(-1,-18,2,34,'#8e4735')
      box(-17,17,34,4,'#493852')
      cloud(1,16,16,'#ffecca')
      glow(0,-1,41,'#ffbc4570')
    })
  }
  function cottage(x,y,s,style,flip=false,detail=true){
    if(x+140*s<L || x-140*s>R)return
    const wall=['#a44446','#2b687b','#90576c','#ae6a46'][style]
    const trim=['#ed995a','#e9a658','#f5c379','#ffb478'][style]
    place(x,y,s,()=>{
      oval(2,2,124,18,'#40539144')
      path('M-91 4V-77L-21 -81L-5 5Z',vertical(-73,75,'#322b4d','#5f3b56'))
      path('M-25 2V-77L32 -137L89 -71V4Z',vertical(-101,108,'#6a324a',wall,wall),ink,2)
      for(let i=0;i<7;i++){
        line(`M-24 ${-6-10*i}h111`,'#381e405e',1.6)
        line(`M-90 ${-6-10*i}h63`,'#23214452',1.4)
      }
      box(-23,-77,5,77,trim)
      box(82,-77,5,77,trim)
      path('M-109 -73L-44 -142H35L-25 -65Z','#3d3150',ink,3)
      path('M-108 -82Q-77 -111 -52 -142Q-47 -148 39 -144L-27 -77Q-44 -72 -48 -76Q-61 -68 -73 -74Q-80 -70 -94 -75Q-115 -70 -108 -82',vertical(-144,75,white,blue,banks))
      for(let i=0;i<6;i++)line(`M${rand()*63-30} ${-137+rand()*12}l-27 28`,'#f9ffff50',2.4)
      path('M-61 -123V-158H-40V-119',vertical(-158,34,'#53324d',wall))
      box(-65,-160,29,6,'#432d47')
      cloud(-51,-161,17)
      if(s>.48)animation.smoke.push([x+(flip?51:-51)*s,y-168*s,s])
      line('M-39 -66L33 -139L104 -65',ink,16)
      line('M-38 -66L33 -139L104 -65',trim,9)
      line('M-38 -71L33 -144L104 -70',banks,14)
      line('M-41 -76Q-1 -108 27 -145Q33 -152 41 -144Q60 -118 107 -75',white,11)
      for(let i=0;i<9;i++){
        const ix=-33+17*i,iy=-72-73+abs(ix-33)
        path(`M${ix} ${iy}l2 18 2 -14`,'#d7efffbc')
      }
      candleWindow(-53,-38,.93)
      candleWindow(5,-40,.98)
      candleWindow(58,-40,.98)
      oval(32,-92,14,14,ink)
      oval(32,-92,11,11,'#ffd164')
      star(g,32,-92,10,5,'#fff8c7')
      glow(32,-92,27,'#f88332a0')
      if(detail){
        line('M-15 -69Q9 -44 30 -62Q54 -44 82 -69','#234452',5.7)
        for(let i=0;i<14;i++){
          const xx=-14+7.2*i, yy=-68+12*sin(i*PI/6.5)**2
          glow(xx,yy,10,'#ffaa337c')
          oval(xx,yy,2,2,i%4?light:'#e53a40')
        }
        for(const wx of [0,53]){
          glow(wx,-15,63,'#ffbd4260')
          path(`M${wx-7} -14l-42 33 60 8 7 -41`,'#ffd67936')
        }
        drift(-8,-2,31,true)
        drift(73,1,39)
      }
    },0,flip)
  }
  function tower(x,y,s){
    place(x,y,s,()=>{
      path('M-30 1V-89L0 -118L30 -89V1',vertical(-115,120,'#38294c','#954658'),ink,3)
      box(-25,-85,50,87,'#d17c50')
      box(-22,-81,44,86,'#575179')
      box(-16,-123,32,28,ink)
      path('M-9 -94V-109Q0 -127 9 -109V-94','#ffe9ac')
      path('M-21 -124Q-4 -141 0 -167Q5 -142 22 -124Z','#383257',white,4)
      star(g,0,-166,7,5,gold)
      path('M-42 -81Q-18 -89 0 -105Q15 -88 39 -82L44 -72Q20 -76 0 -91Q-20 -77 -43 -73Z',white)
      oval(0,-55,19,19,'#412f49')
      oval(0,-55,16,16,'#ffe6a5')
      for(let i=0;i<12;i++)oval(13*cos(i*PI/6),-55+13*sin(i*PI/6),1,1,'#886350')
      animation.clock=[x,y-55*s,s]
      candleWindow(0,-16,.69,true)
      glow(0,-55,37,'#ffb54366')
    })
  }
  function post(x,y,s){
    place(x,y,s,()=>{
      glow(0,-96,100,'#ffb84e8c')
      oval(5,2,34,8,'#57396454')
      box(-5,-87,10,89,ink)
      box(-2,-80,2,78,'#b5866b')
      for(let i=0;i<5;i++)line(`M-5 ${-72+i*13}l10 5`,'#a8444b',4)
      path('M-16 -115H16L11 -81H-11Z',vertical(-115,34,'#f77e2c','#fffab0'),ink,4)
      line('M-6 -114L-4 -82M6 -114L4 -82','#994d34',2)
      path('M-23 -116L0 -135L23 -116Z',ink)
      oval(0,-136,5,6,ink)
      cloud(1,-124,19)
      glow(0,-98,61,'#ffb640ca')
      glow(0,-98,25,'#ffef8a85')
      star(g,0,-98,10,6,'#fffada')
      path('M0 -77Q-27 -89 -18 -68L0 -74L-4 -54L4 -59L4 -74Q26 -65 19 -81Q16 -86 0 -77','#bf3843','#762c47',1)
      drift(1,1,25,true)
      animation.lamps.push([x,y-98*s,40*s])
    })
    place(x,y,s,()=>oval(0,0,96,44,horizontal(-96,192,'#ffc25200','#ffd57e48','#ffc25200')))
  }
  function bicycle(x,y,s){
    place(x,y,s,()=>{
      for(const wx of [-49,49]){
        for(let i=0;i<9;i++){
          const a=i*PI/9,dx=32*cos(a),dy=32*sin(a)
          line(`M${wx-dx} ${-21-dy}l${dx*2} ${dy*2}`,'#7479a0',1.2)
        }
        g.beginPath();g.arc(wx,-21,32,0,TAU)
        g.lineWidth=5;g.strokeStyle=ink;g.stroke()
        line(`M${wx-30} -37q23 -41 61 -6`,ink,4)
        line(`M${wx-28} -39q25 -34 55 -8`,white,4)
      }
      line('M-49 -21L-17 -56L-21 -69M-17 -56L-6 -19L-49 -21M-6 -19L31 -63L49 -21M32 -58L-17 -56M30 -64L26 -79Q54 -93 51 -76',ink,6)
      line('M-49 -22L-17 -56L-21 -69M-17 -56L-6 -19L-49 -22M-6 -19L31 -63L49 -22M32 -58L-17 -56M30 -64L26 -79','#d94345',4)
      oval(-23,-70,14,4,ink)
      cloud(-23,-73,13)
      path('M-69 -52L-70 -79L-27 -79L-29 -52Z','#a54245',ink,2.4)
      box(-62,-76,27,17,'#ffe5ab')
      line('M-61 -75l12 10 14 -10','#aa6759',1.5)
      cloud(-47,-79,24)
      oval(40,-63,6,8,'#ffe6a4')
      glow(40,-63,22,'#ffb9608a')
      drift(-6,3,111)
      drift(59,7,43)
    },-.045)
  }
  function fence(x,y,s,mirror=false){
    place(x,y,s,()=>{
      for(let i=0;i<2;i++){
        const h=-22-i*28
        line(`M0 ${h}l-313 51`,ink,13)
        line(`M0 ${h-1}l-313 51`,'#95566a',10)
        line(`M0 ${h-7}l-313 51`,'#c7e4ff',6)
      }
      for(let i=0;i<5;i++){
        const xx=-79*i,yy=i*13
        path(`M${xx-10} ${yy}l1 -63 9 -9 10 8 -1 64`,'#694663',ink,2)
        line(`M${xx+4} ${yy}l1 -58`,'#ce8573',2.4)
        cloud(xx,yy-67,14)
        drift(xx,yy,40)
      }
    },0,mirror)
  }
  function pear(x,y,s){
    place(x,y,s,()=>{
      line('M0 -9Q0 -18 6 -21',ink,2)
      path('M1 -16Q6 -29 18 -24Q16 -15 1 -16','#39836a')
      path('M-6 -9Q-2 -18 4 -11C6 -6 15 1 11 8Q5 17 -6 13Q-18 7 -6 -9',vertical(-14,28,'#96ac67','#f4bd52','#cb5d48'),ink,1.3)
      oval(-5,2,2,3,'#fff8c4')
      cloud(0,-9,8)
    })
  }
  function orchardTree(x,y,s,flip=false){
    place(x,y,s,()=>{
      oval(18,0,79,10,'#474e9752')
      path('M-25 3Q-6 -23 -14 -65T-7 -138Q-11 -180 1 -190Q-1 -147 7 -127Q23 -103 11 -73Q2 -34 16 1',vertical(-172,182,'#4c486b','#37335f'),ink,3)
      line('M-4 -14Q1 -29 -6 -56T-5 -126','#794f70',4)
      for(let i=0;i<6;i++)place(0,-61-i*17,1-i*.065,()=>{
        line('M-1 0Q41 -3 47 -32T82 -61M40 -16Q89 -20 99 -47M54 -49Q41 -63 48 -81M72 -29Q88 -42 77 -75',ink,6)
        line('M-1 -4Q34 -2 43 -37Q53 -65 83 -64M40 -21Q85 -21 96 -49',vertical(-55,52,white,blue),6)
        line('M33 -13L35 -2M89 -37L89 -29','#553749',1.8)
        pear(34,8,.74);pear(88,-20,.8)
        cloud(72,-30,18);cloud(24,-11,11)
      },-i*.095,i%2===1)
      drift(-2,1,47)
    },0,flip)
  }
  function basket(x,y,s){
    place(x,y,s,()=>{
      for(let i=0;i<8;i++)pear(-28+rand()*53,-31+rand()*19,.92)
      path('M-45 -25H45L37 4H-35Z','#ac735e',ink,2)
      for(let i=0;i<3;i++)line(`M-39 ${-21+i*9}h78`,'#633f4a',2)
      for(let i=-3;i<=3;i++)line(`M${i*11} -23v26`,'#dda36f',3)
      cloud(21,-26,20)
      drift(0,5,52)
    })
  }
  function yuletideStall(x,y,s,flip){
    place(x,y,s,()=>{
      oval(5,1,118,20,'#34518354')
      box(-79,-126,159,124,'#462541')
      box(-73,-108,146,101,vertical(-112,83,'#ef7850','#863143'))
      for(let j=0;j<2;j++){
        const xx=j?75:-75
        box(xx-5,-116,10,117,'#533049')
        box(xx-3,-110,3,111,'#f8b86b')
      }
      box(-84,-44,168,41,'#145e60')
      box(-87,-45,174,6,'#ebac5e')
      for(let j=-2;j<3;j++){
        star(g,j*31,-21,10,6,'#ffe395')
        present(j*29,-46,.58)
      }
      for(let j=0;j<10;j++){
        const xx=j*19-95
        path(`M${xx} -105l${(5-j)*3} -34h16l${(j-4)*3} 34v9q-10 15 -19 0Z`,j%2?'#ffedcd':'#cc3247','#773958',.8)
        oval(xx+9,-94,2,2,gold)
      }
      cloud(0,-137,83)
      line('M-84 -89Q-41 -52 0 -81Q41 -52 84 -89','#1e5448',7)
      for(let j=0;j<13;j++){
        const xx=-84+14*j,yy=-87+17*abs(sin(j*PI/6))
        glow(xx,yy,17,'#ffb03d88')
        oval(xx,yy,2.8,3,j%3?light:'#e65547')
      }
      drift(44,0,45,true)
      drift(-51,4,36)
    },0,flip)
  }
  function paperStars(x,y,w,bow,s,count){
    line(`M${x} ${y}q${w/2} ${bow*2} ${w} 0`,ink,1.3*s)
    for(let i=1;i<count;i++){
      const n=i/count, xx=x+n*w,yy=y+n*(1-n)*4*bow
      const length=(i%2?7:13)*s
      line(`M${xx} ${yy}v${length}`,ink,1*s)
      if(i%2===0){
        glow(xx,yy+length,28*s,'#ffb344b5')
        star(g,xx,yy+length,11*s,7,'#ed862e',.16)
        star(g,xx,yy+length,10*s,7,'#ffe178',.16)
        star(g,xx,yy+length,5*s,7,light,.16)
        animation.glints.push([xx,yy+length,5*s])
      }else{
        glow(xx,yy+length,12*s,'#ffbd4985')
        oval(xx,yy+length,s*2.4,s*3,i%3?light:'#ef7050')
      }
    }
  }
  function ice(){
    // Reflected dusk, moonlight and lanterns, interrupted by striations.
    for(let i=0;i<12;i++){
      const x=rand()*W+L
      path(`M${x} 135l190 720h34Z`,'#dbfeff28')
    }
    for(let i=0;i<W*.47;i++){
      const x=L+rand()*W,y=137+rand()*718,w=rand()*74
      oval(x,y,w,rand()*2.2+.22,choice(['#f2ffff24','#5298c61f','#efffff42']))
    }
    for(const x of [44,117,242,369,425]){
      for(let i=0;i<53;i++){
        const xx=x+rand()*18-9, yy=151+rand()*135
        oval(xx,yy,rand()*11,.2+rand(),x===242?'#fefadf7a':'#ffe6c258')
      }
    }
    for(let i=0;i<W*.025;i++){
      let x=L+rand()*W,y=210+rand()*749
      g.save();g.translate(x,y);g.rotate(rand()*1.7-.85)
      for(let j=0;j<2;j++)line(`M-103 ${39+j*4}Q13 -67 123 -4`,j?'#dcffff72':'#508cca35',1.2)
      g.restore()
    }
  }
  function reeds(x,y,s){
    place(x,y,s,()=>{
      for(let i=0;i<9;i++){
        const xx=rand()*57-29,h=27+rand()*50
        line(`M${xx*.36} 0Q${xx*.52} -32 ${xx} -${h}`,'#6b4663',1.8)
        line(`M${xx} -${h}l${xx*.17} -12`,i%2?'#9f635e':'#784459',5)
        oval(xx*1.17,-h-12,3,3,white)
      }
      drift(0,2,31)
    })
  }
  function present(x,y,s){
    place(x,y,s,()=>{
      box(-21,-37,42,38,choice(['#a82141','#166c71','#d5444c']))
      box(-24,-42,48,9,'#f7b348')
      box(-4,-42,8,43,'#ffdc7a')
      line('M0 -42C-34 -43 -16 -68 0 -42C30 -45 15 -65 0 -42','#ffcb5d',4)
      cloud(-6,-43,18)
      drift(-14,3,23)
    })
  }
  sky()
  box(L,136,W,725-top,vertical(136,718,snow,blue,scene===2?'#85cde3':'#d7e9ff'))
  for(let i=0;i<2;i++){
    const side=i?480:0,sgn=i?1:-1
    for(let x=-110;x<max(360,-L+100);x+=37+rand()*74){
      const X=side+x*sgn
      if(scene===1)orchardTree(X,152+14*rand(),.22+rand()*.16,i===1)
      else if(scene===2)spruce(X,152+12*rand(),.32+rand()*.2)
      else cottage(X,145+rand()*15,.31+rand()*.1,floor(rand()*4),i===1,false)
      if(rand()<.7)spruce(X-32,163,.45)
    }
  }
  if(scene===1)cottage(331,155,.54,0)
  if(scene!==3)tower([176,109,177][scene],156,.69)
  // Soft atmospheric perspective preserves contrast behind the cast.
  box(L,104,W,65,vertical(104,65,'#d7e8ff00','#dbe7ff44',snow+'55'))
  if(scene===2){
    ice()
    for(let i=0;i<8;i++){
      const xx=33+56*i
      drift(xx,155,33)
      if(i%3)post(xx,151,.37)
    }
  }
  if(scene===3){
    tower(125,170,.82)
    spruce(240,182,.96,{lit:true,main:true})
    for(let j=0;j<7;j++)present(j*17+187,181+rand()*9,.45)
  }
  if(scene!==2){
    for(let i=0;i<W*.12;i++){
      const x=L+rand()*W,y=165+rand()*706
      oval(x,y,rand()*65,.4+rand()*1.36,choice(['#ffffff28','#6569be11','#ffffff29']),.06*sin(y))
    }
    for(let j=0;j<7;j++){
      const h=285+91*j, x=83+rand()*300
      path(`M${L} ${h}Q${x} ${h-74} ${R} ${h-2}V${h+39}Q${x} ${h-44} ${L} ${h+63}Z`,vertical(h-51,79,'#ffffff2a','#ffffff00'))
    }
  }
  // Foreground clusters are offset on either side of the lane.
  for(let side=0;side<2;side++){
    const edge=side?480:0,dir=side?1:-1,flip=!side
    const outer=distance=>edge+dir*distance
    const foot=side?253:216
    const extent=max(165,side?R-480:-L)
    // A soft blue berm catches sidelight from the houses, marking the lane.
    place(edge,0,1,()=>{
      const bend=side?35:0
      path(`M-64 ${194+bend}Q-25 309 -23 365T-22 518Q-15 657 -42 854H110V170Z`,horizontal(-43,150,banks+'00',banks+'88',haze+'00'))
      if(scene===2){
        path('M-15 180Q-30 255 3 322T-12 465Q-20 518 0 612T-20 870H3960V156Z','#c1eff6c4','#70a5d6',4)
        line('M-16 175Q-32 250 0 322T-16 466Q-23 518 -3 615T-25 870','#ffffffae',3)
      }
      path('M18 178Q-20 217 18 306T2 458Q-9 490 16 599T0 864H3960V130Z',vertical(152,700,snow,blue,banks))
      for(let j=0;j<12;j++){
        const y=188+j*63,delta=rand()*20
        drift(54+delta,y,59+rand()*15)
      }
    },0,!side)
    for(let depth=0;depth<3;depth++){
      const offset=depth%2?255:185
      for(let u=offset;u<extent+250;u+=225){
        const x=outer(u+rand()*52),y=194+154*depth+rand()*60
        if(scene===1&&rand()>.33)orchardTree(x,y,.72+rand()*.48,rand()<.5)
        else if(scene===2||rand()<.54)spruce(x,y,1.45+rand()*.86,{lit:scene===3})
        else cottage(x,y,1+rand()*.42,floor(rand()*4),!flip)
        if(depth===2||rand()<.65)spruce(x+dir*89,y+51,1.1+rand()*.49,{frost:true})
        drift(x,y+94,115)
      }
    }
    if(scene===1){
      orchardTree(outer(53),foot+20,.99,flip)
      orchardTree(outer(79),foot+209,1.25,flip)
      basket(outer(21),foot+251,.96)
      orchardTree(outer(143),foot+594,1.75,flip)
      basket(outer(21),foot+607,1.21)
      post(outer(3),foot+425,1.01)
    }else if(scene===2){
      cottage(outer(15),foot,.89,side?0:1,!flip)
      spruce(outer(35),foot+98,1.1,{frost:true})
      reeds(outer(29),foot+149,.78)
      post(outer(6),foot+289,1.12)
      reeds(outer(19),foot+324,1.23)
      spruce(outer(86),foot+436,1.72,{frost:true})
      reeds(outer(19),foot+521,1.36)
    }else{
      if(scene===3){
        yuletideStall(outer(38),foot,.93,flip)
        yuletideStall(outer(178),foot+194,1.22,flip)
      }else cottage(outer(30),foot,.94,side?1:0,!flip)
      spruce(outer(22),foot+83,1.08,{lit:!!scene})
      fence(outer(30),foot+203,1.04,side===1)
      post(outer(-3),foot+243,1.17)
      if(scene===0&&!side)bicycle(outer(55),foot+312,1.11)
      else{
        drift(outer(57),foot+288,91,true)
        for(let k=0;k<4;k++)present(outer(19+k*36),foot+298+rand()*17,.82+rand()*.45)
      }
      spruce(outer(109),foot+535,1.74,{lit:true})
      if(!side)spruce(outer(24),foot+511,1.1,{frost:true})
      fence(outer(18),foot+582,1.27,side===1)
    }
    for(let u=157;u<extent+302;u+=164){
      const x=outer(u+rand()*55)
      spruce(x,849+rand()*145,2.0+rand()*1.4,{frost:true,lit:scene!==2&&rand()<.46})
    }
    drift(outer(48),859,100)
    for(let i=0;i<140;i++){
      const x=outer(-rand()*58),y=169+rand()*690
      oval(x,y,1+rand()*2.5,rand()*1.5+.4,choice(['#ffffffa2','#5a70ad2b']))
    }
  }
  if(top<0){
    // Continue the snow under tall portrait screens without stretching the frame.
    box(L,845,W,bottom-840,vertical(845,bottom-840,banks+'00',banks+'88'))
    for(let i=0;i<2;i++){
      const side=i?480:0
      drift(side,bottom-24,104)
      drift(side+(i?-109:91),bottom,80)
    }
    for(let i=0;i<-top*.4;i++){
      const x=L+W*rand(), y=854-top*rand()
      oval(x,y,2+rand()*11,1.4*rand(),'#ffffff57')
    }
  }
  if(scene===0||scene===3){
    // Paper lanterns skim the rooftops rather than the shooting lanes.
    for(let j=0;j<2;j++){
      paperStars(j?353:-44,20,167,42,1.04,9)
      paperStars(j?506:-326,42,313,79,1.49,13)
    }
  }
  // Colder edges keep desktop compositions anchored to the active lane.
  if(L<-30)box(L,top-2,7-L,864-2*top,horizontal(L,7-L,'#15133b9c','#273b7b40','#4943a000'))
  if(R>510)box(473,top-2,R-473,864-2*top,horizontal(473,R-473,'#4943a000','#273b7b40','#15133b9c'))
  box(L,top-2,W,865-2*top,g.createPattern(paper(),'repeat'))
  return animation
}

const flakes=prng(2567)
const fall=Array.from({length:640},()=>[flakes(),flakes(),flakes(),flakes()])
const cache=new Map()
function background(g,scene,left,right,top){
  const half=Math.ceil(max(240-left,right-240,240)), width=half*2
  const scale=min(2,max(1,g.getTransform().a),3900/width)
  let entry=cache.get(scene)
  if(!entry||entry.half!==half||entry.scale!==scale||entry.top!==top){
    const c=surface(Math.ceil(width*scale),Math.ceil((854-2*top)*scale))
    const b=c.getContext('2d',{alpha:false})
    b.scale(scale,scale)
    b.translate(half-240,-top)
    entry={half,scale,c,top,...paint(b,scene,240-half,240+half,top)}
  }
  cache.delete(scene);cache.set(scene,entry)
  if(cache.size>2)cache.delete(cache.keys().next().value)
  return entry
}
function animateTracks(g,time,scene,top){
  // Marks follow the lane. A shorter dash on the far end gives perspective.
  const shift=(time*31)%210
  function trail(x,wx){
    g.beginPath()
    for(let i=0;i<6-top/210;i++){
      const y=-130+i*210+shift
      g.moveTo(x,y)
      g.bezierCurveTo(x+wx,y+37,x-wx,y+173,x,y+210)
    }
    g.stroke()
  }
  const shade=gradient(g.createLinearGradient(0,160,0,879),['#526eba00','#567dc438','#6386d334'])
  g.lineCap='round'
  if(scene===0){
    for(const offset of [105,155,337,387]){
      g.strokeStyle=shade;g.lineWidth=3.1;trail(offset,41)
      g.strokeStyle=gradient(g.createLinearGradient(0,160,0,490),['#ffffff00','#ffffff5e']);g.lineWidth=1.6;trail(offset-2.2,41)
    }
  }else if(scene===1){
    g.fillStyle=shade
    for(let n=0;n<20-top/52;n++){
      const y=shift-77+floor(n/4)*210+n%4*52.5
      const x=62+22*cos(n*PI*.5)
      for(let j=0;j<4;j++){
        g.beginPath();g.ellipse(x+[0,4,-3,8][j],y+[0,9,21,21][j],2.2,3.8,.22,0,TAU);g.fill()
      }
    }
  }
}
function clockFace(g,a,scene,progress,ending){
  const [x,y,s]=a.clock
  const p=ending>=0?1:progress
  const hour=(8+scene+p)*PI/6,minute=p*TAU
  g.save()
  g.translate(x,y)
  g.scale(s,s)
  if(ending>=0){
    const glow=g.createRadialGradient(0,0,4,0,0,56)
    glow.addColorStop(0,'#fffa8eac');glow.addColorStop(1,'#ffbf4900')
    g.fillStyle=glow
    g.fillRect(-56,-56,112,112)
  }
  g.lineCap='round';g.strokeStyle=ink
  g.beginPath();g.moveTo(0,0);g.lineTo(9*sin(hour),-9*cos(hour))
  g.lineWidth=3.1;g.stroke()
  g.beginPath();g.moveTo(0,0);g.lineTo(12*sin(minute),-12*cos(minute))
  g.lineWidth=2.1;g.stroke()
  g.fillStyle='#be4a46'
  g.beginPath();g.arc(0,0,1.7,0,TAU);g.fill()
  g.translate(0,-56)
  if(ending>=0)g.rotate(.66*sin(ending*PI/.796)*max(0,1-ending/4.7))
  g.beginPath();g.moveTo(0,0)
  g.quadraticCurveTo(-5,0,-5,9);g.lineTo(-8,12);g.lineTo(8,12);g.lineTo(5,9)
  g.quadraticCurveTo(5,0,0,0)
  g.fillStyle='#e49a42';g.fill()
  g.strokeStyle='#95494c';g.lineWidth=1;g.stroke()
  g.beginPath();g.arc(0,13,2.2,0,TAU);g.fill()
  g.restore()
}
function glimmer(g,time){
  g.save()
  const a=g.globalAlpha
  for(let i=0;i<32;i++){
    const [u,v,s,t]=fall[i]
    const x=[89,201,242,257,369][i%5]+16*(u-.5)
    const y=171+v*88
    g.globalAlpha=a*(.5+.43*sin(time*2.7+t*36))
    g.fillStyle=i%5===2?'#fffbd2':'#ffe6b4'
    g.fillRect(x+4*sin(2*time+u*7),y,s*12,.83)
  }
  g.restore()
}
function lightLamps(g,a,time,tree,ending){
  g.save()
  const alpha=g.globalAlpha
  for(const [x,y,r] of a.lamps){
    const f=g.createRadialGradient(x,y,0,x,y,r)
    f.addColorStop(0,'#ffec99b0');f.addColorStop(1,'#ffc46000')
    g.globalAlpha=alpha*(.53+.22*sin(time*4+x)+.13*sin(time*13+y))
    g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r)
  }
  const count=ending>=0?a.tree.length:floor(a.tree.length*tree)
  for(let i=0;i<count;i++){
    const [x,y,tint,s]=a.tree[i]
    g.globalAlpha=alpha*(.89+.11*cos(time*3+i*8))
    g.fillStyle=tint
    g.beginPath();g.arc(x,y,3*s,0,TAU);g.fill()
    g.fillStyle='#ffc45c65'
    g.beginPath();g.arc(x,y,7*s,0,TAU);g.fill()
    g.fillStyle='#fff9cd';g.beginPath();g.arc(x,y,1.4*s,0,TAU);g.fill()
    if(sin(time*4+i)>.58)star(g,x,y,5.3*s,4,light)
  }
  for(const [x,y,r] of a.glints){
    g.globalAlpha=alpha*(.55+.45*sin(time*3+x))
    star(g,x,y,r,4,light,0,.26)
  }
  if(ending>=0&&ending<9){
    for(let i=0;i<60;i++){
      const u=ending*.36-.44*(i%5), k=i*2.39
      if(u<=0||u>1)continue
      g.globalAlpha=alpha*(1-u*u)
      star(g,240+cos(k)*310*u,38+(sin(k)*96+138)*u+135*u*u,3+3*cos(k),5,i%2?light:gold,u*6)
    }
  }
  g.restore()
}
export function drawWorld(g,{left,right,scene,time,tree=0,ending=-1,top=0,progress=0}){
  top=min(0,floor(top))
  const a=background(g,scene,left,right,top), w=a.half*2
  g.save()
  const m=g.getTransform()
  if(m.a===a.scale&&m.d===a.scale&&!m.b&&!m.c){
    // Align the cache with device pixels to avoid filtering the whole screen.
    g.resetTransform()
    g.drawImage(a.c,Math.round((240-a.half)*a.scale+m.e),Math.round(top*a.scale+m.f))
    g.setTransform(m)
  }else{
    g.drawImage(a.c,240-a.half,top,a.c.width/a.scale,a.c.height/a.scale)
  }
  animateTracks(g,time,scene,top)
  if(scene===2)glimmer(g,time)
  clockFace(g,a,scene,progress,ending)
  lightLamps(g,a,time,tree,ending)
  for(const [x,y,s] of a.smoke){
    for(let i=0;i<5;i++){
      const t=(time*.23+i*.2)%1,k=t*s
      g.fillStyle=`rgba(247,237,254,${.23*(1-t)})`
      g.beginPath()
      g.ellipse(x+34*k*k+sin(time+i)*4*k,y-k*80,(6+11*t)*s,(7+6*t)*s,0,0,TAU)
      g.fill()
    }
  }
  const count=min(fall.length,Math.round(w*.241))
  for(let layer=0;layer<3;layer++){
    g.fillStyle=['#ffffff5b','#ffffffa8','#ffffffce'][layer]
    g.beginPath()
    for(let i=layer;i<count;i+=3){
      const [u,v,s,t]=fall[i], size=.43+s*(.82+layer*.69)
      const h=898-2*top, y=(v*h+time*(9+layer*11+s*15))%h-25+top
      const x=240-a.half+u*w+sin(t*19+time*.56)*(12+s*24)+10*cos(time*s)
      g.moveTo(x+size,y);g.arc(x,y,size,0,TAU)
    }
    g.fill()
  }
  // Sunken crystals pass under the snowman's feet.
  g.beginPath();g.fillStyle='#ffffffad'
  for(let i=0;i<88;i++){
    const [u,v,s]=fall[639-i]
    const x=u*470+5,y=172+(v*696+time*31)%696
    if(scene===2)g.rect(x,y,s*7,1.3)
    else g.rect(x,y,s*2.4,s*1.65)
  }
  g.fill()
  g.restore()
}
