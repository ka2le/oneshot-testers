// Five Knuckles | combat clock
//
// The queue and RNG are part of the save. All due times are integer milliseconds.
// Equal-time order: plates refill, hero punch, flying hits, timed casts, enemy
// punches (front first). Each hit finishes its reactions before the next action.
// Spikes respond even to lethal contact, BEFORE break/KO healing. A draw is a loss.
// Only a cast can create a dart. A cleave can mend, but never start another cleave.

const CUT = 125
const DART = 130
const BOUNCE = 120
const priority = { refill: 0, punch: 1, spell: 2, dart: 2, cleave: 2, clock: 3, enemy: 4 }
const periods = p => ({ pearl: p.pearl > 1 ? 2000 : 3000, bounce: 4000, echo: 6000 })

export function stats(build) {
  const { power = 12, life = 100, perks: p = {}, style = 'basic' } = build
  const jab = style === 'jab', crack = style === 'crack'
  return {
    power: power + (jab ? -4 : crack ? 8 : 0) + (p.gloves || 0) * 3 + (p.smash || 0) * 12,
    interval: ((jab ? 800 : crack ? 1200 : 1000) + (p.smash ? 300 : 0)) / (p.rush ? 2 : 1),
    crit: p.crit ? p.crit === 1 ? .4 : .7 : 0,
    guard: p.shell ? p.shell === 1 ? 12 : 22 : 0,
    maxHp: life + 25 * (p.tonic || 0),
    pierce: crack ? 3 : 0,
    crush: 1 + Number(crack) + (p.smash ? 1 : 0)
  }
}

function schedule(f, kind, time, data, cause) {
  const job = { time, kind, ...data }
  if (cause) {
    job.id = cause.id
    job.root = cause.root
  }
  // Insert after equals. Attackers use pack order even with staggered first
  // swings. Flying hits use order of launch.
  let i = f.queue.length
  while (i) {
    const b = f.queue[i - 1]
    const laterInPack = kind === 'enemy' && b.kind === kind && b.index > job.index
    if (b.time < time || b.time === time && priority[b.kind] <= priority[kind] && !laterInPack) break
    i--
  }
  f.queue.splice(i, 0, job)
}

function enemy(spec, i) {
  const { kind, hp, power, interval, guard = 0, armor = 0 } = spec
  const first = spec.first ?? interval
  if (![hp, power, interval, first].every(Number.isInteger) ||
      hp < 1 || power < 0 || interval < 1 || first < 0) throw Error('Invalid opponent timing or stats')
  return {
    ...spec, id: 'e' + i, index: i, maxHp: hp, guard, maxGuard: guard, armor,
    next: first, attempted: 0, landed: 0, refillAt: 0, exposedUntil: 0,
    regen: spec.regen ?? (kind === 'limpet' ? 3000 : 0),
    thorns: kind === 'champ' ? 0 : (spec.thorns ?? (kind === 'urchin' ? 2 : 0)),
    drain: spec.drain ?? (kind === 'leech' ? 1 : 0),
    ...(kind === 'champ' ? { base: { guard, power, interval, thorns: spec.thorns ?? 2 } } : {})
  }
}

export function createFight(build, hp, enemies, seed = 1) {
  if (!enemies.length) throw Error('A bout needs an opponent')
  const perks = { ...build.perks }, s = stats(build)
  const hero = {
    ...s, id: 'hero', kind: 'hero', armor: 0, maxGuard: Math.max(s.guard, perks.foam ? 20 : 0),
    hp: Math.min(hp ?? s.maxHp, s.maxHp), next: s.interval, attempted: 0, landed: 0,
    special: Object.keys(perks).find(k => perks[k] && ['wave', 'upper', 'pearl'].includes(k)) || '',
    charge: 0, charges: {}
  }
  const f = {
    hero, enemies: enemies.map(enemy), time: 0, queue: [], rng: seed >>> 0, eventId: 0,
    perks, phase: 1, outcome: null, dealt: {}, taken: {}, lastHit: null
  }
  schedule(f, 'punch', hero.next)
  for (const e of f.enemies) schedule(f, 'enemy', e.next, { index: e.index })
  for (const [source, period] of Object.entries(periods(perks))) {
    if (perks[source]) schedule(f, 'clock', period, { source, period })
  }
  updateCharge(f)
  return f
}

function updateCharge(f) {
  const h = f.hero, p = f.perks
  const partial = 1 - (h.next - f.time) / h.interval
  for (const key of ['wave', 'upper', 'fifth']) {
    if (!p[key]) continue
    const every = key === 'fifth' ? 5 : p[key] === 1 ? 3 : 2
    const count = key === 'fifth' ? h.attempted : h.landed
    h.charges[key] = (count % every + partial) / every
  }
  for (const [key, period] of Object.entries(periods(p))) {
    if (p[key]) h.charges[key] = (f.time % period) / period
  }
  h.charge = h.charges[h.special] || 0
}

function front(f) {
  return f.enemies.find(e => e.hp > 0)
}

// Circular targeting, including the original if it's the sole survivor.
function across(f, start) {
  const count = f.enemies.length
  for (let i = 1; i <= count; i++) {
    const e = f.enemies[(start + i) % count]
    if (e.hp) return e
  }
}

function emit(f, log, type, source, actor, target, amount, cause) {
  const id = ++f.eventId
  const event = {
    id, root: cause?.root ?? id, cause: cause?.id ?? 0, time: f.time,
    type, source, actor: actor.id, target: target.id, amount
  }
  log.push(event)
  return event
}

function champion(f, log, target, cause) {
  if (target.kind !== 'champ' || !target.hp) return
  const phase = target.hp * 3 <= target.maxHp ? 3 : target.hp * 3 <= target.maxHp * 2 ? 2 : 1
  if (phase <= f.phase) return
  const a = target.base, heavy = phase === 3
  f.phase = phase
  target.armor = target.regen = target.refillAt = 0
  target.thorns = heavy ? 0 : a.thorns
  target.guard = target.maxGuard = heavy ? Math.ceil(a.guard / 2) : 0
  target.interval = Math.max(1, Math.round(a.interval * (heavy ? 1.4 : .7)))
  target.power = heavy ? a.power * 2 : a.power
  // Give the spikes a visible beat. Announce a shorter first slam so that
  // fast builds still get to punish the recovery before the bell.
  target.next = f.time + (heavy ? 2100 : 1000 + target.interval)
  const change = emit(f, log, 'phase', 'champ', target, target, phase, cause)
  if (target.guard) emit(f, log, 'guard', 'champ', target, target, target.guard, change)
  schedule(f, 'enemy', target.next, { index: target.index })
}

function heal(f, log, actor, source, power, cause) {
  if (actor.hp <= 0) return
  const amount = Math.min(power, actor.maxHp - actor.hp)
  if (amount <= 0) return
  actor.hp += amount
  emit(f, log, 'heal', source, actor, actor, amount, cause)
}

function hit(f, log, actor, target, source, power, cause, spell = false) {
  const p = f.perks
  let parent = cause
  if (spell && p.chip && target.armor > 0) {
    const chipped = Math.min(target.armor, 2 * p.chip)
    target.armor -= chipped
    parent = emit(f, log, 'chip', 'chip', actor, target, chipped, cause)
  }
  const contact = source === 'punch'
  const thorns = contact && target.thorns
  const armor = source === 'upper' ? 0 : Math.max(0, target.armor - (contact ? actor.pierce || 0 : 0))
  const crush = source === 'upper' ? 2 : contact ? actor.crush || 1 : 1
  const raw = power + (spell ? (p.ink || 0) * 5 : 0)
  const open = target.exposedUntil > f.time
  const net = Math.floor(Math.max(raw > 0 ? 1 : 0, raw - armor) * (open ? 1.5 : 1))
  // Crush multiplies damage spent on the plate only. No bonus on spillover.
  const absorbed = Math.min(target.guard, net * crush)
  const amount = Math.min(target.hp, net - Math.ceil(absorbed / crush))
  target.guard -= absorbed
  target.hp -= amount
  const damage = emit(f, log, 'damage', source, actor, target, amount, parent)
  damage.absorbed = absorbed
  damage.open = open
  const tally = actor === f.hero ? f.dealt : f.taken
  tally[source] = (tally[source] || 0) + absorbed + amount
  if (target === f.hero && amount) f.lastHit = damage

  let trigger
  if (absorbed && !target.guard) {
    trigger = emit(f, log, 'break', source, actor, target, absorbed, damage)
    if (target.hp && target.regen) {
      target.refillAt = f.time + target.regen
      schedule(f, 'refill', target.refillAt, { index: target.index }, trigger)
    }
  }
  if (!target.hp) trigger = emit(f, log, 'defeat', source, actor, target, 0, damage)

  if (thorns) {
    const reflect = emit(f, log, 'reflect', 'thorns', target, actor, thorns, damage)
    hit(f, log, target, actor, 'thorns', thorns, reflect)
  }
  if (contact && actor.drain && amount) {
    heal(f, log, actor, 'drain', Math.round(actor.drain * amount), damage)
  }
  if (trigger && actor === f.hero && actor.hp) {
    if (p.mend) heal(f, log, actor, 'mend', p.mend === 1 ? 8 : 14, trigger)
    if (p.cleave && source !== 'cleave' && front(f)) schedule(f, 'cleave', f.time + 100, {}, trigger)
  }
  champion(f, log, target, damage)
}

function cast(f, log, source, cause) {
  const target = front(f), p = f.perks, h = f.hero
  if (!target || !h.hp) return
  const event = emit(f, log, 'cast', source, h, target, 0, cause)
  schedule(f, 'spell', f.time + CUT, { source, index: target.index, hop: 0 }, event)
  if (p.foam && h.guard < 20) {
    const amount = Math.min(20 - h.guard, p.foam + 1)
    h.guard += amount
    emit(f, log, 'guard', 'foam', h, h, amount, event)
  }
}

function impact(f, log, job) {
  const { source, hop } = job, h = f.hero, p = f.perks
  const target = f.enemies[job.index].hp ? f.enemies[job.index] : front(f)
  let power
  switch (source) {
    case 'wave': power = 16; break
    case 'upper': power = 28; break
    case 'pearl': power = p.radius ? 30 : 24; break
    case 'fifth': power = p.fifth === 1 ? 38 : 60; break
    case 'echo': power = p.echo === 1 ? 16 : 27; break
    case 'bounce': power = p.bounce === 1 ? 10 : 16; break
    default: throw Error('Unknown spell ' + source)
  }
  if (source === 'wave' || source === 'echo' || (source === 'pearl' && p.radius)) {
    for (const e of f.enemies) if (e.hp) hit(f, log, h, e, source, power, job, true)
  } else {
    hit(f, log, h, target, source, power, job, true)
  }
  const next = across(f, target.index)
  if (!next) return
  if (source === 'bounce' && hop < 2) {
    const link = emit(f, log, 'bounce', source, h, next, hop + 1, job)
    schedule(f, 'spell', f.time + BOUNCE, { source, index: next.index, hop: hop + 1 }, link)
  }
  if (p.dart && !hop) {
    const dart = emit(f, log, 'dart', 'dart', h, next, 0, job)
    schedule(f, 'dart', f.time + DART, { index: next.index }, dart)
  }
}

function punch(f, log, actor) {
  const hero = actor === f.hero
  const target = hero ? front(f) : f.hero
  const p = f.perks
  actor.next = f.time + actor.interval
  schedule(f, hero ? 'punch' : 'enemy', actor.next, hero ? {} : { index: actor.index })
  const attempt = emit(f, log, 'attempt', 'punch', actor, target, ++actor.attempted)
  const land = emit(f, log, 'land', 'punch', actor, target, ++actor.landed, attempt)
  let power = actor.power
  let parent = land
  if (hero && p.hook && target.hp * 2 < target.maxHp) {
    const bonus = p.hook * 6
    power += bonus
    parent = emit(f, log, 'hook', 'hook', actor, target, bonus, parent)
  }
  if (actor.crit) {
    f.rng = (Math.imul(f.rng, 1664525) + 1013904223) >>> 0
    if (f.rng / 4294967296 < actor.crit) {
      power *= 2
      parent = emit(f, log, 'crit', 'punch', actor, target, power, parent)
    }
  }
  hit(f, log, actor, target, 'punch', power, parent)
  if (hero) {
    for (const key of ['wave', 'upper']) {
      if (p[key] && actor.landed % (p[key] === 1 ? 3 : 2) === 0) cast(f, log, key, land)
    }
    if (p.fifth && actor.attempted % 5 === 0) cast(f, log, 'fifth', attempt)
  } else if (actor.kind === 'champ' && f.phase === 3 && target.hp) {
    actor.exposedUntil = f.time + 1200
    emit(f, log, 'expose', 'champ', actor, actor, 1200, land)
  }
}

function resolve(f, log, job) {
  const e = f.enemies[job.index]
  switch (job.kind) {
    case 'refill':
      if (e.hp && e.refillAt === job.time && e.regen) {
        e.guard = e.maxGuard
        e.refillAt = 0
        emit(f, log, 'guard', 'regen', e, e, e.guard, job)
      }
      break
    case 'punch': punch(f, log, f.hero); break
    case 'enemy':
      if (e.hp && e.next === job.time) punch(f, log, e)
      break
    case 'clock':
      cast(f, log, job.source)
      schedule(f, 'clock', job.time + job.period, { source: job.source, period: job.period })
      break
    case 'spell': impact(f, log, job); break
    case 'dart':
      hit(f, log, f.hero, e.hp ? e : front(f), 'dart', f.perks.dart === 1 ? 10 : 18, job, true)
      break
    case 'cleave':
      for (const target of f.enemies) {
        if (target.hp) hit(f, log, f.hero, target, 'cleave', f.perks.cleave === 1 ? 15 : 24, job)
      }
      break
    default: throw Error('Unknown combat event ' + job.kind)
  }
}

export function advance(f, ms) {
  if (f.outcome) return []
  if (!Number.isFinite(ms) || ms < 0) throw Error('Invalid clock step')
  const log = [], end = f.time + ms
  let sameTime = 0
  while (f.queue.length && f.queue[0].time <= end) {
    const job = f.queue.shift()
    sameTime = f.time === job.time ? sameTime + 1 : 0
    if (sameTime > 256 || job.time < f.time) throw Error('Combat clock stalled at ' + f.time)
    f.time = job.time
    resolve(f, log, job)
    if (f.hero.hp <= 0 || !front(f)) {
      f.outcome = f.hero.hp > 0 ? 'win' : 'loss'
      f.queue.length = 0
      break
    }
  }
  if (!f.outcome) f.time = end
  updateCharge(f)
  return log
}
