// The grill's miniature theatre. Art, masks and pivots are in local illustration
// units. Cooked layers follow the same silhouette as the raw ingredient.
const ink='#361918', cream='#ffefbc', white='#fffbea';
const paint = s => s[0]==='@' ? 'url(#'+s.slice(1)+')' : s;
const line = (stroke,width) => stroke ? ' stroke="'+paint(stroke)+'" stroke-width="'+width+'"' : '';
const path = (d,fill,stroke,width=4) => '<path d="'+d+'" fill="'+paint(fill)+'"'+line(stroke,width)+'/>';
const pen = (d,stroke=ink,width=3) => path(d,'none',stroke,width);
const oval = (x,y,w,h,fill,stroke,width=4) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+paint(fill)+'"'+line(stroke,width)+'/>';
const group = (s,transform,alpha=1) => '<g transform="'+transform+'" opacity="'+alpha+'">'+s+'</g>';
const repeat = (n,draw) => Array.from({length:n},(_,i)=>draw(i)).join('');
const gradient = (name,colors,across=false) => '<linearGradient id="'+name+'" x2="'+(across?1:.13)+'" y2="'+(across?0:1)+'">'+
  colors.split(' ').map((color,i,arr)=>'<stop offset="'+i/(arr.length-1)+'" stop-color="#'+color+'"/>').join('')+'</linearGradient>';
const defs =
  gradient('gold','fff2a1 ffcb34 ff8a12 e56415')+
  gradient('toast','ffc561 ed7c23 983814 501d1b')+
  gradient('ivory','fffdf3 fff1c0 f1b980 c98458')+
  gradient('leaf','dbec73 87be2d 3e8628 195627')+
  gradient('chili','ff9a37 ff4520 db1d21 961728')+
  gradient('blush','ffaca2 f66a68 c93049 95203a')+
  gradient('iced','d7fffe 94e4ff 4dbbf2 396cb3')+
  gradient('grape','fbddff d881cd 98438f 762367')+
  gradient('ruby','ffaca7 ff5946 d62a22 8c201e')+
  gradient('glaze','ffd750 ff9923 b84713 94231b')+
  gradient('iron','869598 46545f 283546 171e2b')+
  gradient('steel','60949e d1fbff fffdea a7d5da 688791 4e636f')+
  gradient('brass','fcc23e fff79c f9b446 d57d29 8e3f1f')+
  gradient('teal','93f2cf 2ac4bf 108287 135056')+
  gradient('blue','aaffff 58caff 3e94d6 2e5290')+
  gradient('jade','bdef93 6ec967 198657 135d3d')+
  gradient('wood','ffb95c f48631 b43d21 74211c')+
  gradient('verticalMetal','627181 b9e3f2 fffff6 b4ced3 577687 303144',true)+
  gradient('saltglass','6a8fbb a5e8ff f0ffff 91d3f0 5070a1',true);
const layerTree = new Map(), tiles = new Map();
function layer(id,svg){
  layerTree.set(id,svg);
}
const clip=(shape,body)=>'<defs><clipPath id="inside"><path d="'+shape+'" clip-rule="evenodd"/></clipPath></defs><g clip-path="url(#inside)">'+body+'</g>';
const roundel = (x,y,r,metal='@steel') => oval(x,y+1,r,r,'#472027')+oval(x,y,r,r,metal,ink,2.4)+pen('M'+(x-r*.45)+' '+(y+r*.24)+'l'+(r*.9)+' '+(-r*.48),'#423239',1.8);
const sparkle=(x,y,r)=>group(path('M0 -1Q.1 -.13 .85 0Q.1 .1 0 1Q-.14 .1 -.85 0Q-.12 -.1 0 -1',white),'translate('+x+' '+y+') scale('+r+')');
const bead = (x,y,r) => oval(x+.4,y+.7,r,r,'#5b3432')+oval(x,y,r*.84,r*.84,'@iced')+oval(x-r*.25,y-r*.35,r*.47,r*.37,white);
const leaf='M-26 20Q-41 22 -55 0Q-48 5 -38 2Q-27 4 -26 20';
const cob='M-40 5Q-44 -17 -31 -24Q-17 -32 23 -25Q45 -22 48 -6Q53 17 30 23Q15 28 -12 29Q-38 28 -40 5Z';
function corn(roast){
  const kernels=repeat(5,row=>repeat(9,col=>{
    const x=col*10-40+(row%2)*2.1, y=12*row-24+Math.sin(col*.77+.9)*2;
    const dark=roast && (row*17+col*13)%7<2;
    return group(path('M-4 -5Q-2 -7 4 -6Q6 -4 5 4Q5 6 -1 6Q-5 6 -5 3Z',dark?'@toast':roast?'@glaze':'@gold',roast?'#914124':'#d8761d',1.2)+
      pen('M-2.8 -1.5Q-3 -5 1 -4',dark?'#ffc75e':row<3?white:'#ffdf4a',row<3?2.3:1.55),
      'translate('+x+' '+y+') rotate('+(4-col*1.1)+')');
  }));
  return path('M-33 -5Q-60 -9 -54 -29Q-47 -23 -40 -23L-15 -11Z','@leaf',ink,4)+
    path(cob,'@gold',ink,6)+clip(cob,kernels+group(path('M-40 2C-18 25 44 14 51 -4L50 40H-40Z','#ce4f19'),'translate(0 0)',.25))+
    pen(cob,ink,4)+path(leaf,'@leaf',ink,4)+
    path('M-36 3Q-23 13 -15 12Q-1 12 12 31Q-9 24 -14 30Q-34 34 -43 10Q-44 3 -36 3Z','@leaf',ink,4)+
    pen('M-36 11Q-27 26 -6 22','#caed77',2.6);
}
const steakD='M-49 -7C-42 -38 -3 -48 14 -33C24 -24 45 -25 49 -6C56 18 26 39 5 34C-21 27 -57 39 -49 -7Z';
function steak(hot){
  return group(path(steakD,hot?'#65231a':'#aa393b',ink,5),'translate(0 7)')+
    path(steakD,hot?'@ivory':'#ffeba8',ink,5)+
    path('M-41 -8C-35 -27 -10 -40 9 -28Q14 -9 36 -11Q50 -3 37 15Q24 31 5 25C-19 20 -49 33 -41 -8Z',hot?'@toast':'@blush',hot?'#873921':'#c34546',2)+
    path('M-27 26Q-1 21 3 -6C10 -24 15 -18 15 -30Q15 -15 11 -7Q19 -12 29 -6Q15 -8 10 -2Q7 17 -8 25Z',hot?'#eca255':'#ffddac')+
    pen('M-33 -14Q-21 -10 -10 -19Q-2 -21 3 -15M-30 -12Q-21 -8 -29 -5M21 22Q14 15 18 7M30 2Q21 8 24 11',hot?'#b9652b':'#ffa391',2.5)+
    oval(-9,-7,4.6,3,hot?'#f0a462':'#ffbd99')+oval(-20,10,3.8,2,hot?'#ffbe74':'#ffbc9b')+
    pen('M-41 -15Q-27 -36 -7 -34M-44 -8L-45 -3',white,4);
}
const linkD='M-38 -18Q-1 -39 35 -17Q50 -7 41 8Q34 20 20 15Q0 5 -24 17Q-44 22 -46 4Q-50 -9 -38 -18Z';
function sausage(hot){
  return path('M-43 5L-56 -2Q-60 6 -49 18L-40 11M39 7L48 18Q57 14 56 -4L42 1','@ruby',ink,4)+
    path(linkD,hot?'@toast':'@ruby',ink,5)+
    pen('M-36 -9Q-14 -24 9 -17M16 -15L21 -13','#fff0b0',4.5)+
    pen('M-35 12Q-5 -2 23 10Q33 14 38 6',hot?'#761c18':'#a41d24',4)+
    pen('M-43 -3L-36 2M42 4L37 4M-43 3L-37 5M38 -5L33 -1','#7f151d',2.4)+
    oval(-23,2,3.3,1.8,'#ffb980')+oval(26,-3,2,1.6,'#ffb391');
}
const ringD='M-42 -6C-37 -45 31 -48 41 -8C55 47 -52 54 -42 -6ZM-20 -2C-26 20 22 17 19 -3C17 -21 -17 -17 -20 -2Z';
function onion(hot){
  return group(path(ringD,hot?'#ae5318':'@grape',ink,5),'translate(0 6)')+
    path(ringD,hot?'@gold':'@grape',ink,4.5)+
    pen('M-35 -5C-29 -38 27 -36 34 -6C43 35 -43 38 -35 -5ZM-26 -4C-32 26 33 26 26 -5C22 -27 -22 -23 -26 -4Z',hot?'#ffde82':'#ffefdf',5)+
    pen('M-35 -14Q-27 -30 -4 -32M4 -32L9 -31',white,4);
}
const pepperD='M-36 -23Q-23 -37 -5 -27Q10 -38 20 -28Q44 -35 42 -8C41 14 28 42 17 35Q10 43 -3 34Q-17 42 -30 29Q-51 -6 -36 -23Z';
function pepper(hot){
  return path(pepperD,hot?'@toast':'@chili',ink,5)+
    path('M15 -22Q37 -31 36 -6Q32 26 16 32Q28 4 15 -22',hot?'#8f3217':'#ba121a')+
    pen('M-21 -22Q-27 -2 -17 22M21 -18Q27 8 16 29',hot?'#9c3413':'#ad2021',3)+
    path('M-25 -22Q-20 -30 -8 -30C-5 -38 -13 -39 -16 -43Q-15 -49 -7 -48Q7 -42 4 -30Q15 -33 25 -20Q10 -25 7 -22L2 -15L-3 -22Z','@leaf',ink,4)+
    pen('M-30 -16Q-37 -7 -30 11M-13 -13Q-16 -9 -13 -3M-10 -41Q-5 -38 -6 -33',cream,4.4);
}
const capD='M-47 4Q-47 -38 -1 -43Q45 -45 47 5Q37 24 -4 22Q-49 20 -47 4Z';
const mushroomD='M-47 4Q-47 -38 -1 -43Q45 -45 47 5Q40 15 19 20Q26 42 0 42Q-28 42 -18 20Q-41 16 -47 4Z';
function mushroom(hot){
  return path(capD,hot?'@toast':'@ivory',ink,5)+
    oval(0,8,45,14,hot?'#5c2018':'#ab5736',ink,3.5)+
    repeat(13,i=>pen('M0 5L'+((i-6)*6.8)+' '+(20-(i-6)**2*.27),hot?'#e78232':'#fabe82',2.2))+
    path('M-14 3Q-15 17 -21 29C-27 50 28 47 22 27Q16 14 16 4Q-3 -3 -14 3Z',hot?'@ivory':'#fffad9',ink,4)+
    pen('M-12 30Q-6 21 -10 8M14 31Q10 25 11 19','#d98d49',2.5)+
    pen('M-38 -12Q-27 -29 -12 -30M-5 -32L1 -33',white,5)+
    group(path('M12 -29L19 -27L15 -20ZM22 -11Q30 -19 35 -10Q30 -6 22 -11M-25 -13L-16 -16L-19 -9Z','#ab4c25'),'rotate(-6)',.55);
}
const spud='M-47 -4C-43 -37 -11 -34 4 -37Q41 -40 46 -11Q53 18 26 25C7 29 1 43 -26 35Q-50 26 -47 -4Z';
function potato(hot){
  return path(spud,hot?'@toast':'@glaze',ink,5)+
    path('M-43 7Q-34 37 -6 28Q2 26 21 19Q42 15 40 -10Q29 5 15 6Q-22 21 -43 7',hot?'#953b1e':'#d77b29')+
    pen('M-37 -10Q-34 -21 -22 -22M-14 -24L-7 -25M7 -28Q16 -31 23 -27',cream,4.5)+
    [[-26,3],[15,-14],[31,2],[-13,22],[-7,-18],[6,14],[-36,1],[32,-12]].map(([x,y],i)=>group(
      oval(0,0,i%3+2,i%3+1,'#763517')+pen('M-2 2Q1 4 3 2','#ffc763',1.6),'translate('+x+' '+y+') rotate('+(i*137)+')')).join('');
}
const shrimpD='M-36 18C-61 -14 -18 -54 21 -34Q43 -24 42 5Q40 36 4 34L-4 26Q26 13 7 0Q-5 -4 -10 13Q-17 34 -36 18Z';
function shrimp(hot){
  const body=hot?'@chili':'@blush';
  return path('M9 31Q-1 46 -19 45Q-25 43 -20 36Q-12 29 -1 27Q-7 16 1 13Q9 15 9 31Z',body,ink,4)+
    path(shrimpD,body,ink,5)+
    path('M-35 12C-51 -10 -20 -44 19 -29Q34 -19 37 -2Q22 -29 -5 -18Q-18 -14 -17 4Z',hot?'#ffb95f':'#ffdba2')+
    pen('M-3 -5Q-7 -22 -20 -31M10 -2Q18 -23 5 -36M14 8Q37 -1 37 -14M13 18Q32 19 39 9M6 22L19 31',hot?'#bd2823':'#e95945',4)+
    pen('M-36 -7Q-33 -18 -24 -20M-11 -28L-5 -29M14 -26L20 -23',white,4.5);
}
const popcorn='M-23 19Q-34 20 -30 2Q-51 -23 -24 -33Q-9 -52 10 -38Q38 -42 41 -16Q50 11 29 17Q28 41 1 41Q-18 39 -23 19Z';
function kernel(hot){
  return path(popcorn,hot?'@glaze':'@ivory',ink,9)+
    path('M-24 13Q-34 -17 -9 -18Q21 -26 25 -2Q14 34 -9 34Z',hot?'@toast':'@gold','#e87723',5)+
    pen('M-23 -15Q-17 -29 -3 -27M11 -26L14 -23',white,7);
}

// The skewer, its roast and each vegetable roll independently. The simulation
// sheds them at .22, .48 and .72 in the same order as the recipe.
const cube='M-17 -20Q-11 -31 -2 -29L14 -24Q22 -18 19 -6L16 21Q14 31 4 28L-14 23Q-22 19 -17 -20Z';
function kebab(hot){
  return path('M-65 -3H53L67 0L53 3H-65Z','@steel',ink,3)+
    path('M-68 -8H-47L-43 -4L-45 8H-68Z','@wood',ink,3)+roundel(-59,0,3.8)+
    group(path(cube,hot?'@toast':'@ruby',ink,3)+pen('M-12 -17Q-5 -23 10 -19M-13 9L-6 4L-2 14L9 8','#ffbb81',3),'translate(37 0) scale(.64 .81)')+
    path(cube,hot?'@toast':'@blush',ink,3.6)+
    pen('M-13 -13L-7 -22L11 -18M-12 17L-8 9L2 17L9 12',hot?'#ffbf6f':'#ffce99',3.3);
}
layer('shed0',
  path('M-47 -20Q-40 -35 -29 -25Q-39 -2 -31 26Q-42 30 -47 18Q-54 -4 -47 -20Z','@leaf',ink,3)+
  pen('M-45 -16L-41 -22','#deff9b',3)+
  path('M-38 -19Q-30 -30 -18 -21Q-27 -12 -24 7L-19 25Q-28 33 -36 24Q-43 5 -38 -19Z','@chili',ink,3)+
  pen('M-35 -13L-33 -19L-28 -21',cream,3));
layer('shed1',
  path('M-31 -26Q-19 -34 -12 -18L-14 20Q-19 34 -30 30Q-21 23 -18 0Q-20 -19 -31 -26Z','#80482d',ink,3)+
  path('M-25 -27Q-42 -23 -40 -3Q-42 22 -26 30Q-11 -1 -25 -27Z','@ivory',ink,3)+
  pen('M-35 -9L-32 -17L-28 -19',white,3));
layer('shed2',
  path('M23 -29Q36 -4 28 25Q26 32 15 30Q21 5 15 -26Z','@grape',ink,3)+
  pen('M21 -22Q27 -4 22 23','#ffe6f4',3.7));
const roastD='M-53 -3Q-52 -34 -26 -35L23 -34Q48 -30 47 -3Q50 27 24 33L-34 34Q-55 30 -53 -3Z';
function roast(hot){
  return path('M-45 -4L-56 -4C-62 -15 -73 -7 -65 0C-72 7 -59 14 -56 6L-45 6Z','@ivory',ink,3)+
    path(roastD,hot?'@toast':'@blush',ink,4)+
    path('M-46 -14Q-39 -31 -23 -29L27 -27L13 -12L-17 -15L-35 -18L-42 -11',hot?'#d2692d':'#ffcf89')+
    path('M-50 12Q-44 35 -17 29L24 28L22 18Q-16 25 -50 12',hot?'#76251c':'#a82228')+
    oval(25,-.6,24,33,'@ivory',ink,3.9)+oval(25,-.6,19,27,hot?'@toast':'@blush','#942d20',2)+
    pen('M35 10C37 -16 19 -27 13 -2Q14 19 24 17Q35 12 26 -6Q21 -12 20 2Q21 10 24 6',hot?'#da8241':'#ffe6b4',3.5)+
    repeat(2,i=>group(pen('M0 -33C-13 -21 -12 25 0 34','#713121',6)+pen('M0 -33C-13 -21 -12 25 0 34',cream,3),'translate('+(-24+i*24)+' 0)'));
}
layer('rind',
  path('M-50 -3Q-50 -32 -28 -38L22 -37Q48 -36 51 0Q27 -8 12 4Q0 21 -24 15L-49 14Z','@toast',ink,3.6)+
  clip('M-47 -3Q-46 -32 -28 -35L22 -34Q46 -34 48 -2Q27 -10 12 1Q0 18 -24 12L-46 12Z',
    repeat(8,i=>group(pen('M-30 -40L26 18M26 -40L-30 18','#702216',3)+pen('M-28 -40L28 18M28 -40L-28 18','#ffbc61',1.8),'translate('+(i*19-68)+' 0)')))+
  path('M-40 -27Q-24 -44 -8 -37L11 -38L5 -32L0 -16L-8 -29H-24L-28 -17L-34 -25Z','@iced','#daffff',2.4)+sparkle(-36,-21,6));
layer('pierced',pen('M-24 -18L-17 -7M-9 -19L-2 -8',cream,9)+pen('M-24 -18L-17 -7M-9 -19L-2 -8',ink,5.5));
layer('cornVent',pen('M-18 -14Q-28 -22 -23 -31T-27 -46M-1 -16Q-8 -25 0 -33T-4 -45','#7d685e',7)+
  pen('M-18 -14Q-28 -22 -23 -31T-27 -46M-1 -16Q-8 -25 0 -33T-4 -45',white,4.6));
layer('cornHoles',repeat(2,i=>oval(i*17-19,-12,7,9,'#fffa8a')+oval(i*17-19,-13,5.2,6,ink)));
layer('scored',path('M-26 -21Q-3 -26 13 32Q-17 21 -26 -21Z','#8a1319',cream,3)+
  oval(-13,-7,4,5,'#ffdb6c')+oval(-5,5,4,5,cream)+oval(3,14,3,4,cream));
layer('slashes',repeat(3,i=>group(pen('M-4 -4L4 10','#8e1314',8)+pen('M-5 -4L3 10',cream,4),'translate('+(i*17-22)+' '+(i===1?-17:-12)+')')));
layer('shell',
  group(path('M-43 18L-53 -8L-26 -32L9 -42L46 -22L50 10L32 35L-18 40Z','@iced'),'rotate(0)',.44)+
  path('M-43 18L-53 -8L-37 -22L-43 -7L-29 22L5 34L31 26L44 5L40 -23L51 -16L53 12L32 36L-16 42Z','@iced','#dfffff',2.6)+
  path('M-49 -12L-26 -34L13 -42L45 -23L19 -27L-2 -22L-21 -23L-24 -6L-30 -19Z','#edffff','#68cff5',2.5)+
  pen('M-45 -8L-28 23L-13 31M27 29L37 15',white,3.3)+sparkle(-37,-28,10)+sparkle(40,5,8));
const syrup=
  path('M-31 -13Q-18 -29 -7 -22Q-3 -23 8 -25Q33 -23 35 -8C35 11 25 20 21 5Q17 -14 11 -3Q5 7 -1 0Q-9 -6 -11 10C-12 22 -24 19 -24 7Q-21 -5 -31 -13Z','@glaze','#7d351d',2.6)+
  pen('M-23 -13Q-15 -19 -7 -16M17 -18Q24 -17 27 -12M-18 5L-18 9','#fff0a1',3.5);
layer('glaze',syrup);
layer('ringGlaze',clip(ringD,group(syrup,'translate(0 -7) scale(1.13)')));
layer('wet',bead(-29,-4,6.6)+bead(-14,-21,4.5)+bead(18,-12,5.5));
layer('blister',oval(-21,6,8,7,'@gold','#a13f1f',2)+oval(-23,4,3.5,2,white));
const foods={
  // painter, scorch mask, display scale, foot height, face x, face y, face scale
  corn:[corn,cob,.46,32,22,3,1.05], kernel:[kernel,popcorn,.215,37,1,1,1.58],
  steak:[steak,steakD,.46,42,16,6,1.15], sausage:[sausage,linkD,.45,19,17,-1,.99],
  onion:[onion,ringD,.46,42,0,25,.86], pepper:[pepper,pepperD,.48,39,14,4,1.09],
  mushroom:[mushroom,mushroomD,.46,43,1,23,.93], potato:[potato,spud,.47,36,12,1,1.11],
  shrimp:[shrimp,shrimpD,.48,35,-25,-2,.94], kebab:[kebab,cube,.72,27,0,4,.9],
  roast:[roast,roastD,.73,36,-14,5,1.05]
};
// A narrow edge of reflected light keeps even heavily charred food readable
// over the nearly black bars. The bottom of a steak sits below its fat cap.
for(const [kind,[draw,shape]] of Object.entries(foods)){
  const edge=pen(shape,'#ffe7a4',kind==='kernel'?18:kind==='kebab'?6:8.6);
  const rim=kind==='steak'?edge+group(edge,'translate(0 7)'):edge;
  layer(kind,rim+draw(false)); layer(kind+'Cooked',draw(true));
  layer(kind+'Char',clip(shape,repeat(5,i=>group(
    pen('M-6 -30C-8 -14 3 -8 4 4Q10 25 20 30','#ed8a38',10)+
    pen('M-6 -30C-8 -14 3 -8 4 4Q10 25 20 30','#55201b',7)+
    pen('M-5 -19L-3 -11M3 -1L8 10','#36111c',3.5),'translate('+(i*19-45)+' '+(i%2*13-6)+') rotate(-7)'))));
}
layer('foot',path('M-5 -4L5 -4L6 0Q20 0 15 8Q9 12 -5 9Q-11 5 -5 -4Z','#512321',ink,3)+pen('M7 3L11 4','#ca7553',2));
layer('eyes',[-10,10].map(x=>oval(x,0,6,8,'#2d1516','#ffebb3',2.4)+oval(x-1.6,-2.5,2.4,2.7,white)).join('')+
  pen('M-3 7Q0 4 3 7',ink,3));
layer('wince',pen('M-15 -6L-7 -1L-14 3M16 -6L8 -1L14 3M-3 7Q0 3 3 7','#ffefc7',7)+pen('M-15 -6L-7 -1L-14 3M16 -6L8 -1L14 3M-3 7Q0 3 3 7',ink,4));
layer('brows',pen('M-16 -11L-6 -6M16 -11L6 -6',ink,4));


// Carving fork. The cylinder is fixed. The coil scales from its left stop,
// and the steel carriage and tines slide as one piece.
const teal='@teal', steel='@steel', brass='@brass', iron='@iron';
const handles={fork:teal,pan:'@ruby',fire:'@chili',brush:'@glaze',salt:'@blue',tongs:'@jade'};
for(const [kind,color] of Object.entries(handles)){
  layer(kind+'Foot',
    oval(0,7,40,37,'#401919',ink,4)+oval(0,4,40,37,iron,ink,4)+
    oval(0,-2,40,37,color,ink,4)+oval(0,-2,33,30,'@iron',ink,3)+
    pen('M-34 -12Q-28 -31 -7 -35M1 -35L5 -35',white,2.5)+
    [-1,1].map(side=>roundel(0,side*27-2,4.7)).join(''));
}
layer('upgrade',repeat(4,i=>group(
  path('M-12 -32L-9 -44Q0 -48 9 -44L12 -32Z',brass,ink,3.8)+
  pen('M-5 -43L4 -43',white,2.6)+roundel(0,-37.5,4.4,brass),'rotate('+(i*90+45)+')')));
layer('master',group(oval(0,4,43,41,'#864123',ink,4)+oval(0,0,45,43,brass,ink,4)+
  pen('M-38 -14Q-31 -32 -11 -37M2 -39L12 -38',white,3),'translate(0 0)'));
layer('forkSleeve',
  path('M-43 -17L-34 -21H-17L-9 -12H13L18 0L13 12H-9L-17 21H-34L-43 17Z',teal,ink,4)+
  path('M-39 -11H8V11H-39Z',iron,ink,2.5)+
  path('M-53 -10Q-53 -16 -46 -16H-35V16H-46Q-53 16 -53 10Z','@wood',ink,3.6)+
  path('M-40 -20H-33V20H-40Z',steel,ink,3)+
  pen('M-48 -9L-48 -5M-26 -17L-19 -17',white,3));
for(const up of [false,true])layer(up?'coilUp':'coil',path('M0 -6H30V6H0Z',steel,ink,2)+repeat(up?5:3,i=>group(
  path('M-2 -10L1 -14L4 -11L9 10L6 15L2 12Z',up?brass:steel,ink,2)+pen('M1 -10L3 -4',white,2),'translate('+(i*(up?6:11))+' 0) scale(1 '+(up?1.26:1)+')')));
function tines(branch){
  const reach=branch==='a'?68:55;
  const metal=branch?brass:steel;
  const lock=branch==='b';
  return path('M-10 -8H6Q7 -18 15 -18H'+(reach-16)+'L'+reach+' -14L'+(reach-17)+' -9H22Q16 -9 16 0Q16 9 22 9H'+(reach-17)+'L'+reach+' 14L'+(reach-16)+' 18H15Q7 18 6 8H-10Z',steel,ink,3.8)+
    (lock?path('M18 -4H45L58 0L45 4H18Z',metal,ink,2.6)+path('M44 -10L38 -5L33 -10M44 10L38 5L33 10',metal,ink,2):'')+
    path('M-8 -14L0 -16L5 -12V12L0 16L-8 14Z',metal,ink,3.5)+
    pen('M14 -14H'+(reach-14)+'M21 13H'+(reach-18),white,3)+
    (branch==='a'?path('M30 -18H39V-10H30ZM30 18H39V10H30Z',brass,ink,2):'')+
    roundel(0,0,5,branch?teal:brass);
}
for(const b of ['','a','b'])layer('tines'+b,tines(b));

// Plancha: insulated handle, ridged plate and a separate incandescent grate.
const panD='M-38 -28Q-38 -36 -30 -36H26Q36 -36 38 -26L42 25Q42 35 33 35H-33Q-42 35 -42 25Z';
const panIn='M-30 -21Q-30 -26 -24 -26H25Q30 -26 30 -21L33 21Q33 26 28 26H-27Q-33 26 -33 20Z';
layer('panBase',
  path('M-42 -19H-50Q-58 -19 -58 -10V12Q-58 20 -50 20H-40L-41 10H-49V-9H-40Z','@ruby',ink,3.5)+
  path('M42 -19H49Q57 -19 57 -10V12Q57 20 49 20H40L41 10H48V-9H40Z','@ruby',ink,3.5)+
  group(path(panD,'@ruby',ink,4),'translate(0 7)')+
  path(panD,'@iron',ink,4)+path(panIn,'#271d24','#171321',3)+
  pen('M-35 -20L-34 -28Q-33 -32 -27 -32H9M18 -32L23 -32M-53 -10L-53 -4','#dde8d2',3.2));
layer('insulator',group(path(panD,brass,ink,4),'translate(0 13) scale(1.14 1.05)')+repeat(5,i=>roundel(i*13-26,44,3,steel)));
layer('panRails',[-1,1].map(s=>group(path('M38 -21H48L50 21H40Z',brass,ink,3.5)+roundel(44,0,4.2),'scale('+s+' 1)')).join('')+
  path('M-22 28H22V40Q0 47 -22 40Z',iron,ink,3)+repeat(3,i=>oval(i*12-12,35,4,4,'@gold',ink,1.4)));
layer('hotIron',path(panIn,'@chili')+
  repeat(6,i=>pen('M'+(-25+i*10)+' -19l-1 35','#ffb438',4)));
for(const branch of ['','b'])layer('ridges'+branch,
  repeat(branch?4:6,i=>group(
    path('M-3 -18Q-1 -24 3 -18L4 18Q0 24 -4 18Z',branch?brass:iron,ink,1.8)+
    pen('M-1 -17V12',branch?cream:'#96b7bf',1.8),'translate('+(branch?i*14-21:i*10-25)+' 0)'))+
  (branch?pen('M-29 1L0 0L28 -1','#591d17',5)+pen('M-29 -2L0 -3L28 -4',brass,3):''));
layer('oil',oval(-11,-9,4,2.5,cream)+oval(-16,-4,1.6,1.6,white)+oval(16,16,3,1.5,cream)+sparkle(14,-13,6));

// Leather bellows fold into the mouth of a glowing coal bucket.
layer('bellows',
  path('M-55 -6L-48 -24L-10 -10L-10 10L-48 24L-55 6Z','@wood',ink,4)+
  repeat(3,i=>group(path('M-41 -18L-29 -13V13L-41 18Q-48 1 -41 -18Z','@ruby',ink,2.8)+pen('M-40 -11L-40 -5',cream,2.6),'translate('+(i*10-5)+' 0) scale(1 '+(1-i*.15)+')'))+
  path('M-54 -26L-47 -27L-43 -20V19L-47 27L-54 25Z',brass,ink,3.5));
layer('bucket',
  path('M-24 -20Q-11 -33 12 -30Q32 -30 42 -18L39 26Q25 37 -9 31L-21 25Z',iron,ink,4)+
  path('M-15 -19Q9 -12 32 -21L30 19Q7 26 -14 18Z','@chili',ink,3)+
  repeat(3,i=>group(path('M-12 -12L-7 -16L-5 19H-10Z',iron,ink,2),'translate('+(i*15)+' 0)'))+
  pen('M-15 25Q10 32 30 25',brass,4)+roundel(-12,23,4,brass)+roundel(30,22,4,brass));
for(const [id,d] of [
  ['','M-16 21Q-36 -3 -12 -32Q-16 -14 -3 -12Q5 -25 0 -49Q21 -43 26 -17Q35 -20 36 -29Q57 5 29 22Q14 32 -16 21Z'],
  ['a','M-14 17Q-30 3 -16 -20L-4 -12Q-7 -24 10 -37Q15 -15 30 -18Q50 -17 61 -30Q64 -8 42 -1Q46 6 57 7C44 24 6 29 -14 17Z'],
  ['b','M-21 21Q-44 4 -29 -31L-19 -14Q-3 -27 -11 -46Q10 -38 12 -19Q27 -25 25 -45Q43 -38 38 -12Q51 -14 52 -28Q68 10 27 23Q2 35 -21 21Z']
]){
  layer('flame'+id,path(d,'@chili',ink,4.2)+
    path('M-6 18Q-16 3 0 -17Q-1 -5 10 -3Q15 -13 14 -26Q31 -15 33 3L39 -4Q34 24 12 23Z','@gold')+
    path('M6 17Q-1 12 10 1L12 8L19 -5Q29 19 13 20Z',white)+
    (id==='a'?path('M24 -7L54 -13L35 -2L44 0L22 7Z','#ffdf49'):id==='b'?path('M-6 10L-21 -10Q-24 13 0 16M28 0L48 -12Q46 13 29 15','#ffc73d'):''));
}
layer('coals',repeat(5,i=>group(path('M-9 -3L-4 -8L6 -6L10 3L3 7L-8 6Z',i%2?'@iron':'@toast',ink,3)+pen('M-5 -2L-2 -4L4 -3','#ff9e1d',2),'translate('+(i*12-16)+' '+(i%2*4+18)+') rotate('+(i*46)+')')));
layer('bellowsGrip',path('M-42 -24Q-36 -30 -21 -21L-20 21Q-36 29 -42 24Z',brass,ink,3.4)+
  repeat(3,i=>pen('M-35 '+(i*11-10)+'h7',ink,3.8)));
layer('nozzle',path('M28 -22L45 -14V14L28 22L33 10V-13Z',brass,ink,3)+roundel(36,0,4));
layer('wings',[-1,1].map(s=>group(path('M16 -21L27 -35L43 -39L43 -24L30 -17Z',brass,ink,3)+roundel(35,-29,4),'scale(1 '+s+')')).join(''));

// Thick liquid hangs from flexible bristles. The handle swings around its pin.
layer('brushHandle',
  path('M-49 -12Q-59 -11 -58 2Q-57 14 -45 12L-14 8Q0 10 4 22H19V-22H4Q1 -10 -15 -9Z','@wood',ink,4)+
  pen('M-47 -7L-26 -6M-19 -5L-9 -5',cream,3.2)+roundel(-46,0,5.2,brass));
for(const b of ['','a','b']){
  const n=b==='a'?10:8;
  const h=n*3;
  const band='M4 -'+h+'H20V'+h+'H4Z';
  layer('ferrule'+b,path(band,b?brass:steel,ink,3.6)+pen('M8 -'+(h-5)+'V'+(h-6),white,2.2)+roundel(13,0,5));
  layer('silk'+b,
    path('M15 -'+(h-1)+'Q29 -'+(h-1)+' 45 -'+(h+3)+'Q54 0 44 '+(h+3)+'Q28 '+h+' 15 '+(h-1)+'Z','@ivory',ink,3.5)+
    repeat(n,i=>group(pen('M20 0L44 -1','#945023',2.2),'translate(0 '+(6*i-h+3)+')'))+
    group(path('M35 -25Q50 -31 52 -22L51 -7Q55 0 51 9L54 21Q52 32 39 25Q24 21 34 14Q41 10 32 6Q23 3 29 -3Q40 -8 32 -14Q24 -21 35 -25Z',b==='b'?'@chili':'@glaze',ink,3)+
      pen('M35 -20Q45 -24 47 -18M32 0L43 -2M45 16L48 21',cream,3.2),'scale(1 '+(n/8)+')'));
}
layer('reservoir',path('M-33 -14Q-21 -19 -7 -14V14Q-21 19 -33 14Z',brass,ink,3.2)+
  path('M-27 -12H-13V12H-27Z','@toast',ink,2.5)+pen('M-22 -8V1',cream,3.6));
layer('drip',path('M43 14Q53 19 53 24Q52 32 46 32Q39 30 42 21Z','@glaze',ink,3)+oval(46,25,2,3,cream));

// Glass mill, salt facets, metal collar and crank on separate pivots.
layer('mill',
  path('M-23 -29Q-19 -15 -25 2L-30 26Q-1 42 29 26L26 8Q19 -12 23 -29Z','@saltglass',ink,4.5)+
  path('M-19 -5L-4 -2L16 -11L25 22Q0 34 -25 23Z','#f0ffff','#79acd4',2.7)+
  repeat(12,i=>group(path('M-4 -3L4 -3V3H-4Z',i%2?white:'#beeaff','#7bacd3',1.4),'translate('+(i%4*10-15)+' '+(i%3*8+2)+') rotate('+(i*31)+')'))+
  pen('M-15 -18L-17 0M-18 6L-19 10',white,4.3)+
  path('M-30 21Q3 31 30 21L31 35Q0 48 -31 35Z','@blue',ink,4)+pen('M-23 27L-12 30',white,3)+
  path('M-26 -29Q0 -20 26 -29V-19Q0 -10 -26 -19Z','@steel',ink,3.6));
layer('millTop',
  path('M-27 -25Q-31 -46 0 -49Q32 -47 27 -25Q0 -14 -27 -25Z','@blue',ink,4)+
  pen('M-19 -33Q-15 -41 -5 -41M5 -41L10 -40',white,3.6)+
  path('M-7 -43V-51Q-1 -55 6 -51V-43Z',brass,ink,3)+
  oval(0,-28,3,2,cream));
layer('crank',path('M0 4H34L42 -7L40 -18H31V-5H0Z',brass,ink,3.3)+roundel(0,0,5)+oval(36,-14,8,7,'@ruby',ink,3));
layer('grinder',repeat(4,i=>group(path('M-6 28L0 52L6 28Z',steel,ink,2.9),'translate('+(i*13-19.5)+' 0)'))+
  path('M-31 22Q0 31 31 22V32Q0 44 -31 32Z',brass,ink,3));
layer('dryer',repeat(2,i=>group(path('M18 -11Q37 -36 47 -9L40 17L25 14Z',brass,ink,3)+
    pen('M31 -7L43 -5M30 0L41 3M28 7L39 10','#743a26',2.5),'scale('+(i*2-1)+' 1)')));
layer('crystal',path('M-3 -4H4V3H-3Z',white,'#4889b0',1.5));

// The jaws share one hinge. Fast tongs hook, slow tongs cradle.
for(const b of ['','a','b']){
  const end=b==='b'?'M27 1Q38 -13 58 -3L55 12L46 4L37 10L27 8Z':
    b==='a'?'M23 -3Q41 -16 57 -3Q66 8 55 15L49 11L43 15L38 11L33 15L22 10Z':
    'M27 -4Q39 -11 49 -6Q61 1 50 10L45 6L40 11L34 7L29 10L26 4Z';
  layer('jaw'+b,
    path('M-44 -5L30 -4L36 5L-45 6Z',steel,ink,3.6)+
    path('M-51 -10H-10Q-5 -10 -5 -4V5Q-5 11 -10 11H-51Q-61 0 -51 -10Z','@jade',ink,3.8)+
    pen('M-46 -5H-24M-18 -5H-13',white,3)+roundel(-46,1,4,brass)+
    path(end,b?brass:steel,ink,3.8)+pen('M32 -3L42 -4',white,2.8));
}
layer('lock',path('M-10 -20H4L13 -12L4 13H-7Z',brass,ink,3.3)+roundel(2,-13,4,steel)+
  path('M-37 -14L-28 -11V11L-37 14Z',brass,ink,2.6));
layer('pivot',roundel(0,0,10,brass)+roundel(0,0,5,steel));
layer('spring',path('M-15 -14Q-38 0 -15 14L-8 8Q-21 -1 -8 -9Z',steel,ink,3));


layer('salty',repeat(5,i=>group(path('M-3 -3H3V3H-3Z',white,'#5295bb',1.8),'translate('+(i*11-21)+' '+(-18+i%2*4)+') rotate('+(i*54)+')')));
layer('curl',pen('M-39 -25Q-53 -17 -53 -2M-58 -19L-62 -11M36 17Q48 14 51 3','#fff7ae',4));
layer('cast',oval(3,3,44,21,'#2d12207a')+oval(2,1,39,16,'#2d121b66'));
layer('castTool',oval(4,11,45,38,'#27141c78')+oval(2,10,42,37,'#27131b7a'));

// Rasterize directly from editable paths. Use a few small pages to stay
// within mobile texture limits and avoid any SVG parsing during animation.
const side=144, pixels=288, rows=6;
let ready;
export function loadSprites(){
  return ready??=(async()=>{
    const entries=[...layerTree];
    for(let i=0;i<entries.length;i+=rows*rows){
      const page=entries.slice(i,i+rows*rows);
      const canvas=document.createElement('canvas');
      canvas.width=pixels*rows;
      canvas.height=pixels*Math.ceil(page.length/rows);
      const body=page.map(([id,svg],j)=>{
        const x=j%rows*pixels, y=Math.floor(j/rows)*pixels;
        tiles.set(id,{canvas,x,y});
        const sprite=svg.replaceAll('inside','inside'+j);
        return group(sprite,'translate('+(x+pixels/2)+' '+(y+pixels/2)+') scale('+(pixels/side)+')');
      }).join('');
      const src='<svg xmlns="http://www.w3.org/2000/svg" width="'+canvas.width+'" height="'+canvas.height+'" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+body+'</svg>';
      const img=new Image();
      img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src);
      await img.decode();
      canvas.getContext('2d').drawImage(img,0,0);
    }
  })();
}
function stamp(c,id,x=0,y=0,alpha=1,sx=1,sy=sx){
  const tile=tiles.get(id);
  if(!tile||alpha<=0)return;
  const old=c.globalAlpha;
  if(alpha<1)c.globalAlpha=old*alpha;
  const w=side*sx,h=side*sy;
  c.drawImage(tile.canvas,tile.x,tile.y,pixels,pixels,x-w/2,y-h/2,w,h);
  if(alpha<1)c.globalAlpha=old;
}
const sizeByKind={fork:.56,pan:.55,fire:.56,salt:.58,tongs:.55,brush:.55};
export function drawTool(c,s,t=0){
  const k=s.kind, scale=sizeByKind[k];
  if(!scale)return;
  const action=s.fire||0, wind=s.wind||0, b=s.branch||'', angle=s.angle||0;
  c.save();
  c.imageSmoothingQuality='medium';
  c.scale(scale,scale);
  stamp(c,'castTool');
  if(b)stamp(c,'master');
  stamp(c,k+'Foot');
  if(s.level>1)stamp(c,'upgrade');
  switch(k){
    case 'fork':{
      c.rotate(angle);
      stamp(c,'forkSleeve');
      const thrust=b==='b'?Math.max(0,Math.cos(action*7))*action+Math.sin(action*6)**2*.67:action;
      const shift=thrust*19-12*wind;
      c.save();
      c.translate(-33,0);
      c.scale((29+shift)/29,1);
      stamp(c,s.level>1?'coilUp':'coil');
      c.restore();
      stamp(c,'tines'+b,shift);
      break;
    }
    case 'pan':{
      c.rotate(-.16);
      c.translate(0,-2*action);
      if(b==='a')stamp(c,'insulator');
      stamp(c,'panBase');
      stamp(c,'hotIron',0,0,s.heat??1);
      stamp(c,b==='b'?'ridgesb':'ridges');
      if(s.level>1)stamp(c,'panRails');
      stamp(c,'oil',0,0,(s.heat??1)*(.78+Math.sin(t*7)*.2));
      break;
    }
    case 'fire':{
      c.rotate(angle);
      stamp(c,'bellows',action*11-wind*7,0,1,1,.95+.11*wind-.16*action);
      stamp(c,'bucket');
      if(b)stamp(c,b==='a'?'nozzle':'wings');
      stamp(c,'flame'+b,action*9,0,1,1+.32*action+.056*Math.sin(13*t),1+.061*Math.cos(21*t)+.18*wind);
      stamp(c,'coals');
      if(s.level>1)stamp(c,'bellowsGrip',action*11-wind*7);
      break;
    }
    case 'brush':{
      c.rotate(angle+wind*.47-Math.sin(action*2.35)*.48);
      c.translate(action*6,0);
      stamp(c,'brushHandle');
      if(s.level>1)stamp(c,'reservoir');
      c.save();
      c.transform(1,wind*-.29+.3*action,0,1,0,0);
      stamp(c,'silk'+b);
      if(!wind)stamp(c,'drip',0,Math.cos(t*2)*3+action*5,.9);
      c.restore();
      stamp(c,'ferrule'+b);
      break;
    }
    case 'salt':{
      c.rotate(-.24+wind*.12-action*.26);
      if(b==='b')stamp(c,'dryer');
      stamp(c,'mill');
      if(b==='a')stamp(c,'grinder');
      stamp(c,'millTop',0,-2*wind+2*action);
      if(s.level>1){
        c.save(); c.translate(0,-44); c.scale(Math.cos(.4+wind*1.5+action*4),1); stamp(c,'crank'); c.restore();
      }
      if(action)for(let i=0;i<6;i++)stamp(c,'crystal',i*8-21,40+(1-action)*(i%3*13+17),action);
      break;
    }
    case 'tongs':{
      c.rotate(angle);
      c.translate(action*7,0);
      stamp(c,'spring');
      for(const sign of [-1,1]){
        c.save();
        c.scale(1,sign);
        c.rotate(-.43-wind*.16+action*.28);
        stamp(c,'jaw'+b);
        c.restore();
      }
      if(s.level>1)stamp(c,'lock');
      stamp(c,'pivot');
    }
  }
  c.restore();
}
export function drawFood(c,f,t=0){
  const kind=f.kind, cfg=foods[kind];
  if(!cfg)return;
  const [, ,size,feet,fx,fy,faceScale]=cfg;
  const progress=f.progress||0, hit=f.hit||0, heat=f.heat||0;
  const direction=Math.cos(f.angle||0)<0?-1:1;
  const isSmall=kind==='kernel', skewer=kind==='kebab', boss=skewer||kind==='roast';
  const airborne=f.air>0, animate=!!f.id&&!f.done&&!airborne, held=f.hold>0;
  const phase=animate?(f.d??(t*90))*.158+f.id*2.1:0, hop=held?0:Math.sin(phase);
  const a=kind==='mushroom'?1-progress*.23:1;
  const curl=kind==='shrimp'&&heat>.19;
  c.save();
  c.imageSmoothingQuality='medium';
  c.scale(size*a,size*a);
  if(!airborne){
    stamp(c,'cast',0,feet,1,kind==='sausage'?1.1:1,.7);
    if(animate&&!f.rolling&&!skewer){
      c.save();
      c.scale(direction,1);
      for(const sign of [-1,1])stamp(c,'foot',sign*(17+hop*7),feet-4-Math.max(sign*hop,0)*7);
      c.restore();
    }
  }
  const impact=.18*hit;
  c.translate(0,impact*17-Math.abs(hop)*5);
  c.scale(1+impact*.77,1-impact);
  const roll=f.rolling?(f.d??t*110)*.045*direction:0;
  const yaw=skewer?-.3+Math.sin(phase*.42)*.18:kind==='corn'?-.28:kind==='sausage'?-.22:kind==='shrimp'?-.35:0;
  c.rotate(yaw+hop*.089*direction+(airborne?t*9:roll)+(curl?Math.sin(phase)*.42:0));
  if(f.turn>0)c.scale(1,.93+.1*Math.cos(f.turn*10));
  if(skewer){
    const shed=f.stage??Number(progress>=.22)+Number(progress>=.48)+Number(progress>=.72);
    stamp(c,kind); stamp(c,kind+'Cooked',0,0,progress);
    for(let i=2;i>=shed;i--)stamp(c,'shed'+i,i===1&&shed===0?8:0,0,1,i===1&&shed===0?.8:1,1+.07*Math.sin(phase+i));
  }else{
    stamp(c,kind);
    stamp(c,kind+'Cooked',0,0,progress);
  }
  if(progress>.16)stamp(c,kind+'Char',0,0,Math.min(.86,(progress-.16)*1.5));
  if(f.armor)stamp(c,'rind');
  if(f.wet>0)stamp(c,'wet',0,0,Math.min(1,f.wet));
  if(f.glaze>0)stamp(c,kind==='onion'?'ringGlaze':'glaze',0,0,f.sugar===0?.46:.93);
  if(f.soft>0&&f.salt>0)stamp(c,'salty');
  if(heat>.26&&!isSmall&&kind!=='onion'&&!f.armor)stamp(c,'blister',0,0,heat,.76+Math.sin(t*6)*.08+hit*.51);
  if(f.pierced&&!isSmall&&kind!=='onion'){
    if(kind==='corn'){
      stamp(c,'cornHoles');
      stamp(c,'cornVent',0,-2*Math.cos(t*7),.76+.18*Math.sin(t*8));
    }else if(kind==='pepper')stamp(c,'scored');
    else if(kind==='sausage')stamp(c,'slashes');
    else if(kind==='shrimp')stamp(c,'pierced',18,-6);
    else stamp(c,'pierced');
  }
  if(f.rolling||curl)stamp(c,'curl');
  if(f.frozen>0)stamp(c,'shell',0,0,.37+.63*f.frozen);
  const blink=(t+(f.id||0)*.47)%3.21>3.1;
  stamp(c,hit>.52||blink?'wince':'eyes',fx,fy,1,faceScale);
  if(boss)stamp(c,'brows',fx,fy,1,faceScale);
  c.restore();
}
