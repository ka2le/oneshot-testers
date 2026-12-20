// Run with node qa/bloomwake.cjs. Exercise the same world and combat used in the browser.
const fs = require('node:fs'),
  vm = require('node:vm'),
  path = require('node:path')
const assert = require('node:assert/strict')
const code = ['world', 'game']
  .map((name) => fs.readFileSync(path.join(__dirname, '../games/bloomwake', name + '.js'), 'utf8'))
  .join('\n')
const test = `
let shake=0,hurt=0,popup,slot
const localStorage={getItem:()=>null,setItem:(key,v)=>{slot=v}}
function panel(type){popup=type;paused=true}
function closePanel(){paused=false;popup=null}
function flash(){}function label(){}function wave(){}function flowerSpell(){}function populate(){}function notify(){}
function advance(seconds){
  for(let i=0;i<60*seconds&&!paused;i++)tick(1/60)
}
function walkTo(p,desc){
  stopWalk();go(p)
  for(let i=0;i<60*75&&hero.route.length;i++)updateHero(1/60)
  assert.ok(dist(hero,p)<(p===world.exit?1.57:1.1),desc+' stuck '+JSON.stringify([point(hero.x,hero.z),point(p.x,p.z)]))
}
let errors=[]
for(let i=1;i<=32;i++){
  state=newState(i%6+1);state.seed=i*8357;start()
  assert.equal(new Set(world.rooms.map(r=>r.bio)).size,4)
  assert.equal(world.links.length,world.rooms.length-1)
  for(const p of [...world.mobs,...world.chests,world.exit]){
    if(!world.clear(p))errors.push([i,'blocked',p.type,p.x,p.z])
  }
  for(const r of world.rooms){
    try{walkTo(r,'Room '+r.id)}catch(e){errors.push([i,e.message])}
  }
  try{walkTo(world.exit,'Gate')}catch(e){errors.push([i,e.message])}
}
console.log(errors.length,'navigation failures',errors.slice(0,5))
state=newState();state.seed=31;start();begun=true
go(world.chests[0]);advance(1.5)
assert.equal(state.items[1].rare,true)
state.equip=1
for(const enemy of world.mobs.slice(0,4)){
  if(enemy.hp>0)go(enemy,enemy)
  advance(3)
}
assert.equal(state.fallen.length,4)
assert.equal(state.level,2)
assert.equal(points(),1)
state.learned.push(0)
assert.equal(points(),0)
save();state=JSON.parse(slot);start()
assert.equal(world.mobs.filter(e=>e.hp<=0).length,4)
assert.ok(world.chests[0].open&&weapon().rare&&has(0))
begun=true;act('bloom');assert.equal(hero.mp,36)
act('dash');advance(.3);assert.ok(hero.dodge>0)
advance(1);hurtHero(10000);assert.equal(popup,'fallen')
revive();closePanel();act('bloom')
assert.equal(hero.hp,maxHP())
const elder=world.mobs.find(e=>e.boss)
state.equip=0;hit(elder,Math.ceil(elder.max*.55))
assert.equal(hazards.length,6)
advance(1.3);assert.equal(hazards.length,0)
hit(elder,10000);assert.equal(state.boss,true)
walkTo(world.exit,'portal');advance(.15);assert.equal(popup,'gate')
const gear=state.items.length;descend()
assert.equal(state.depth,2);assert.equal(gear,state.items.length)
assert.equal(state.boss,false);assert.equal(state.fallen.length,0)
assert.equal(errors.length,0)
console.log('32 depths, loot, combat, progress, revival and descent passed')
`
vm.runInNewContext(code + '\n' + test, { assert, Math, console, window: {} })

