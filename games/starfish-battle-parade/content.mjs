import {stats} from './combat.mjs'
// Starfish Battle Parade — deterministic parade route and level drafts.
// Each fight and each shop has its own random stream. Looking ahead at a rival,
// previewing a draft or recalling a save can't change the dice on a later stop.
export const markets = [4, 8, 12, 16, 20, 24, 28]
export const levels = [1, 3, 6, 9, 11, 14, 17, 19, 22, 25, 27, 29]

function roll(seed, n, channel) {
  let x = (seed ^ Math.imul(n, 0x9e3779b9) ^ channel) >>> 0
  return () => {
    x = (x + 0x6d2b79f5) >>> 0
    let y = Math.imul(x ^ x >>> 15, 1 | x)
    y ^= y + Math.imul(y ^ y >>> 7, 61 | y)
    return ((y ^ y >>> 14) >>> 0) / 4294967296
  }
}

// Braces mark only damage values that Hot Ink can increase.
function spell(name, ...text) {
  const describe = (rank, bonus = 0) => text[rank].replace(/\{(\d+)\}/g, (_,n)=>String(+n+bonus))
  return {name, desc:text.map((_,i)=>describe(i)), describe, market:false}
}
function item(name, ...desc) { return {name, desc, market: true} }

export const perks = {
  wave: spell('Riptide', 'Every 3rd punch sends a wave for {16} to all.', '{16} to all every 3rd → 2nd punch.'),
  pearl: spell('Pearl Bell', 'Burst for {24} every 3 seconds.', 'Pearl bursts every 3 → 2 seconds.'),
  upper: spell('Uppercut', 'Every 3rd punch adds {28}. Ignores armor, 2× vs guard.', 'Uppercut every 3rd → 2nd punch.'),
  dart: spell('Sea Dart', 'Each cast fires {10} at a new foe or the lone target.', 'Dart after each cast deals {10} → {18}.'),
  radius: spell('Big Bell', 'Pearl hits one → all and deals {24} → {30}.'),
  chip: spell('Acid Rain', 'Each spell hit strips 2 armor before damage.', 'Spells strip 2 → 4 armor per hit.'),
  fifth: spell('Thunder', 'A bolt hits for {38} every 5th punch.', 'Every 5th punch, bolt deals {38} → {60}.'),
  ink: spell('Hot Ink', 'Add 5 damage to every spell hit.', 'Spell damage +5 → +10 per hit.'),
  echo: spell('Deep Gong', 'Every 6 seconds deal {16} to all foes.', 'Gong every 6 seconds hits all for {16} → {27}.'),
  foam: spell('Sea Foam', 'Each cast adds 2 guard up to 20.', 'Each cast adds 2 → 3 guard up to 20.'),
  hook: spell('Fish Hook', 'Punches add 6 vs foes below half health.', 'Below half health, punch bonus +6 → +12.'),
  bounce: {...spell('Ricochet', 'Every 4 seconds bounce 3 hits for {10} each.', 'Three hits every 4 seconds, {10} → {16} each.'), rare:true},

  rush: {...item('Jet Fins', 'Double punch speed for the rest of the run.'), rare:true},
  smash: item('Anchor', '+12 punch, +1× vs guard. +0.3s before speed.', 'Punch bonus +12 → +24. Same speed.'),
  crit: {...item('Lucky Star', '40% chance to deal double punch damage.', 'Double punch chance 40% → 70%.'), rare:true},
  mend: item('Kelp Wrap', 'Heal 8 per guard break or knockout.', 'Guard break or knockout heals 8 → 14.'),
  cleave: item('Sawtooth', 'Guard break or KO hits all for 15. No chains.', 'Guard break or KO splash 15 → 24.'),
  shell: item('Scallop', 'Start each fight with 12 guard.', 'Starting guard 12 → 22 each fight.'),
  gloves: item('Brass Tips', 'Every punch hits 3 harder.', 'Punch bonus +3 → +6.'),
  tonic: item('Sea Tonic', 'Gain 25 health and raise max by 25.', 'Gain 25 health. Max bonus +25 → +50.')
}

// Show the numbers the new action will actually use on an unarmored target.
// In particular, Jet Fins halves Anchor's delay and Ink stacks with each spell.
export function detail(id,build,owned=false) {
  const p = build.perks
  const rank = (p[id] || 0) - Number(owned)
  const perk = perks[id]
  if (!perk?.desc[rank]) return ''
  if (id === 'rush' && !owned) {
    const period=stats(build).interval
    return 'Double speed. '+period/1000+'s → '+period/2000+'s per punch.'
  }
  if (id === 'smash' && (!rank || owned)) {
    const mult = build.style === 'crack' ? 3 : 2
    return (rank ? '+24' : '+12')+' punch, '+mult+'× vs guard. +'+(p.rush ? '0.15' : '0.3')+'s per swing.'
  }
  const bonus = 5 * (p.ink || 0)
  if (owned) {
    if (id === 'upper' || id === 'wave')
      return perk.describe(0,bonus).replace('3rd',rank ? '2nd' : '3rd')
    if (id === 'pearl') return 'Burst for '+((p.radius ? 30 : 24)+bonus)+' every '+(3-rank)+' seconds.'
    if (id === 'radius') return 'Pearl hits all foes for '+(30+bonus)+' each.'
    if (id === 'tonic') return 'Max health +'+((rank+1)*25)+'.'
  }
  const text = perk.describe ? perk.describe(rank,bonus) : perk.desc[rank]
  return owned ? text.replace(/[+\d%]+ → /g,'') : text
}

// Tilt the draft toward one owned upgrade and relevant counters, but let
// players branch out. New rolls use unseen options before showing repeats.
export function offers(seed, n, build, unlocks = {}, reroll = false) {
  if (n === 1) return ['wave', 'pearl', 'upper']
  const market = markets.includes(n)
  const {perks: have} = build
  const rng = roll(seed, n, reroll ? 0x27f1e4 : 0xbc313)
  const count = market && unlocks.stall ? 4 : 3
  const seen = reroll ? offers(seed,n,build,unlocks) : []
  const foes = encounter(seed,n+1).enemies
  const armored = foes.some(e => e.armor > 0)
  const shielded = foes.some(e => e.guard > 0)
  const pack = foes.length > 1

  const weights = {
    rush: n < 8 ? 0 : .35, crit: .72,
    chip: armored ? 2 : .4, smash: shielded ? 1.6 : .68,
    wave: pack ? 1.7 : 1, radius: have.pearl ? 1.8 : 0,
    upper: shielded ? 1.6 : 1, cleave: pack || shielded ? 1.45 : .48,
    dart: have.wave ? 1.85 : 1,
    bounce: unlocks.teacher ? 1.15 : 0
  }
  const pool = []
  for (const [id,p] of Object.entries(perks)) {
    const rank = have[id] || 0
    const weight = weights[id] ?? 1
    if (p.market !== market || !weight || rank >= p.desc.length) continue
    pool.push({id, rank, seen:seen.includes(id), key:-Math.log(1-rng())/weight})
  }
  pool.sort((a,b) => a.seen-b.seen || a.key-b.key)
  const upgrade = pool.find(p => p.rank && !p.seen)
  const row = pool.slice(0,count)
  if (upgrade && !row.includes(upgrade)) row[count-1] = upgrade
  // Put the improved option in a varied slot.
  for (let i=row.length-1;i>0;i--) {
    const j = Math.floor(rng()*(i+1))
    ;[row[i], row[j]] = [row[j], row[i]]
  }
  return row.map(p=>p.id)
}

export function recovery(n, build) {
  if (n === 10 || n === 20) return 32
  if (n === 9 || n === 18 || n === 27) return 18
  return n < 10 ? 6 : n < 20 ? 8 : 10
}

export function payout(wins, build) {
  const belts = Math.floor(wins/10)
  const title = wins === 30
  return {
    shells: Math.max(5,wins + belts*3 + (title ? 6 : 0)),
    pearls: Math.max(1,Math.floor(wins/5)) + (title ? 1 : 0)
  }
}

// The same three regulars turn up with new tricks as the route descends.
// first controls the opening tell separately from the rhythm that follows.
function enemy(kind,name,hp,power,interval,traits) {
  return {kind,name,hp,power,interval,guard:0,armor:0,...traits}
}
const crab = (...args) => enemy('crab',...args)
const limpet = (...args) => enemy('limpet',...args)
const leech = (...args) => enemy('leech',...args)
const fish = (...args) => enemy('fish',...args)
const urchin = (...args) => enemy('urchin',...args)
function bout(name,hint,...enemies) { return {name,hint,enemies} }
function solo(foe,hint) { return bout(foe.name,hint,foe) }

export function encounter(seed,n) {
  const alt = roll(seed,n,0x4141)() < .5
  switch(n) {
    // Sunbeam Shoals. Isolate each mechanic before combining them.
    case 1: return solo(crab('Lefty',36,2,1900),'One big claw. A very slow first swing.')
    case 2: return solo(fish('Skip',54,5,1700),'Quick jabs. Let your first special charge.')
    case 3: return alt
      ? bout('Double Dip','Two quick fish. Waves can hit both.',
        fish('Flip',32,3,2000),fish('Flop',36,4,2300,{first:2800}))
      : bout('The Odd Pair','A fast fish under a heavy claw.',
        fish('Skip',28,3,1800),crab('Scoop',42,6,2650))
    case 4: return solo(limpet('Barnaby',56,6,1700,{guard:14,armor:1}),
      'Guard grows back 3s after it breaks.')
    case 5: return solo(urchin('Pincushion',70,6,2000,{thorns:2}),
      '2 thorns per punch. Spells slip past.')
    case 6: return alt
      ? bout('Sunset Club','Two claws wind up in sync.',
        crab('Mittens',52,8,2100),crab('Snips',54,7,2100))
      : bout('The Hitchers','The little one drains health.',
        crab('Scoop',52,7,2200),leech('Pip',39,4,1800))
    case 7: return solo(leech('Scarlet',88,8,1900),'Heals for every HP stolen. Guard stops it.')
    case 8: return bout('The Slipstream','Three quick jabs in a row. Hit the whole school.',
      fish('Skip',46,4,2100,{first:1400}),fish('Flip',44,5,2100,{first:1700}),
      fish('Flop',50,5,2100))
    case 9: return solo(crab('Old Buoy',64,4,2750),'Slow and sleepy. Rest up before Lefty.')
    case 10: return solo(crab('Lefty',180,20,1550,{armor:4,guard:30}),
      '20 damage per hit. Break his guard early.')

    // Jellylight Gardens. Hiding a dangerous back line behind a tank
    // makes radius, Riptide and Sea Dart much more useful than raw power.
    case 11: return alt
      ? bout('Bodyguards','Break the shell to reach the leech.',
        limpet('Dot',82,7,2100,{guard:22,armor:2}),leech('Pip',70,6,1900))
      : bout('Needle Point','Thorns in front. Fast fish behind.',
        urchin('Needles',70,6,2000,{thorns:2}),fish('Skip',84,6,1700))
    case 12: return solo(urchin('Bramble',154,8,2100,{guard:20,thorns:3}),
      '3 thorns per punch, even through guard.')
    case 13: return bout('Lockjaw','Regrowing guard covers a big hitter.',
      limpet('Barnaby',83,6,2400,{guard:32,armor:3}),crab('Mittens',104,12,2300))
    case 14: return alt
      ? solo(leech('Ruby',176,11,1550,{armor:2}),'Rapid bites. Heal or hit back faster.')
      : solo(crab('Knuckle',212,19,2200,{guard:24}),'Hits hard but leaves long openings.')
    case 15: return bout('Box of Pins','3 thorns up front. Spells can skip the spikes.',
      urchin('Pincushion',94,7,2350,{thorns:3}),urchin('Pin',72,6,2600,{thorns:2}),
      fish('Skip',69,6,1850))
    case 16: return solo(limpet('Gibraltar',180,12,1700,{guard:50,armor:6}),
      'Guard grows back 3s after it breaks.')
    case 17: return alt
      ? bout('Red Tide','Two leeches in rhythm. Guard blocks both bites.',
        leech('Scarlet',112,10,2050),leech('Ruby',112,9,2050))
      : bout('Pinch Hitters','Crack the claws before their double swing.',
        crab('Mittens',119,14,2300,{guard:14}),crab('Knuckle',125,13,2300,{guard:14}))
    case 18: return solo(fish('Flop',108,6,2400),'A stray from the school. Catch your breath.')
    case 19: return bout('Hot Pot','Staggered jabs behind a regrowing plate.',
      limpet('Dot',104,7,2300,{guard:35,armor:3}),
      fish('Flip',87,6,1900,{first:1550}),fish('Flop',72,7,2050))
    case 20: return solo(leech('Scarlet',295,17,1500,{guard:35,armor:4}),
      'Armored leech. Stop the drain or outrun it.')

    // Crown Trench. Partners punish long duels. Recovery at 27 sets up
    // three distinct final tests of coverage, armor and sustained power.
    case 21: return alt
      ? bout('Bottom Feeders','Thorns in front of a hungry leech.',
        urchin('Pin',132,9,2050,{thorns:3}),leech('Ruby',158,10,1800))
      : bout('Claw & Order','A bruiser tanks for a quick leech.',
        crab('Mittens',162,14,2400,{guard:25}),leech('Pip',127,9,1750))
    case 22: return solo(limpet('Barnaby',272,16,1750,{armor:7,guard:62}),
      'A thick plate grows back in 3 seconds.')
    case 23: return bout('Triple Threat','3 thorns, a drain and a heavy claw.',
      urchin('Pincushion',104,7,2500,{thorns:3}),leech('Ruby',89,8,2150),
      crab('Mittens',113,12,2350))
    case 24: return solo(urchin('Bramble',315,12,1700,{armor:4,guard:35,thorns:6}),
      '6 thorns per punch. Let spells do the work.')
    case 25: return alt
      ? bout('Safe Deposit','Two plates. Breaks can chain into splashes.',
        limpet('Dot',156,11,2050,{armor:5,guard:39}),
        limpet('Dash',146,12,1900,{armor:4,guard:45}))
      : bout('Scarlet Guard','A thick plate shields a fast drain.',
        limpet('Gibraltar',172,11,2200,{armor:5,guard:58}),
        leech('Scarlet',139,10,1750))
    case 26: return solo(crab('Lefty',352,24,1850,{guard:64,armor:6}),
      'Last grudge match. Lefty hits for 24.')
    case 27: return solo(crab('Old Buoy',151,9,2450),'A friendly spar before the final three.')
    case 28: return bout('Rip Current','Three fast jabs. Sweep the school early.',
      fish('Skip',126,9,1700,{first:1400}),fish('Flip',115,9,1750),
      fish('Flop',118,10,1800,{first:2100}))
    case 29: return bout('The Doormen','Break the plate while the leech feeds.',
      limpet('Barnaby',211,12,2100,{guard:66,armor:7}),
      leech('Scarlet',185,12,1800,{armor:3}))
    case 30: return solo(enemy('champ','King Clack',950,17,1750,{guard:115,armor:7,thorns:6}),
      'Plate, then thorns, then openings after slams.')
    default: throw new RangeError('Fight must be from 1 through 30')
  }
}

