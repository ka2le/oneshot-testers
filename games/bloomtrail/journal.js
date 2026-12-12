'use strict'
// Use the same slot and portrait images in the pack, guide and field actions.
let packChoice = null,
  bookPage = 0,
  selected = {}
const pinIcon =
  '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="13" fill="#326c68" stroke="#f8d37a" stroke-width="2"/><path d="M7 25L12 12 25 7 20 20Z" fill="#fff3ba"/><path d="M7 25L12 12 20 20Z" fill="#eb7452"/><circle cx="16" cy="16" r="2" fill="#724331"/></svg>'
const lockIcon =
  '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12V8C6 0 18 0 18 8V12" fill="none" stroke="#ffe2a1" stroke-width="3"/><rect x="3" y="9" width="18" height="13" rx="4" fill="#efb561" stroke="#603c30" stroke-width="1.5"/><path d="M12 13v5" stroke="#67332e" stroke-width="3"/></svg>'
function trailButton(action, k, label) {
  const match =
    state.target?.kind === { gear: 'gear', food: 'fruit', seen: 'animal' }[action] && state.target.key === k
  return (
    '<button class="trailBtn" data-do="' +
    (match ? 'unpin' : action + '-' + k) +
    '">' +
    pinIcon +
    (match ? 'Clear pin' : label) +
    '</button>'
  )
}
function selectEntry(action, k, btn) {
  if (action === 'item' || action === 'relic') packChoice = { action, k }
  else if (action === 'species') bookPage = k
  else selected[k >> 2] = k % 4
  const id = btn.dataset.do
  panel(mode, true)
  const next = content.querySelector('[data-do="' + id + '"]')
  next?.focus({ preventScroll: true })
  if (content.scrollHeight > content.clientHeight) {
    const details = content.querySelector(mode === 'pack' ? '.tag' : '.pageRight')
    if (details.getBoundingClientRect().bottom > content.getBoundingClientRect().bottom)
      details.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
}
function pack() {
  const ids = Object.keys(state.bag)
    .map(Number)
    .filter((k) => state.bag[k])
  if (!packChoice || (packChoice.action === 'item' && !state.bag[packChoice.k]))
    packChoice = ids.length ? { action: 'item', k: ids[0] } : { action: 'relic', k: state.gear.at(-1) ?? 0 }
  const { action, k } = packChoice,
    item = action === 'item'
  const fruitSlots = ids
    .map(
      (id) =>
        '<button class="socket fruitSlot" data-do="item-' +
        id +
        '" aria-pressed="' +
        (item && k === id) +
        '" aria-label="' +
        foodName(id) +
        ', ' +
        state.bag[id] +
        '">' +
        fruitIcon(id) +
        '<b>' +
        state.bag[id] +
        '</b></button>',
    )
    .join('')
  const openSlots = Math.max(12, Math.ceil(ids.length / 6) * 6) - ids.length
  const belt = equipment
    .map(
      ([name], i) =>
        '<button data-do="relic-' +
        i +
        '" aria-pressed="' +
        (!item && k === i) +
        '" class="socket relic ' +
        (has(i) ? 'owned' : 'missing') +
        '" aria-label="' +
        name +
        (has(i) ? ', equipped' : ', not found') +
        '">' +
        portraitOf('gear', i) +
        (has(i) ? '' : lockIcon) +
        '</button>',
    )
    .join('')
  const f = fruits[k % fruits.length],
    gear = equipment[k]
  const detail = item
    ? '<h3>' + foodName(k) + '</h3><div>' + biomes[f.bio].name + '</div><p>' + f.lore + '</p>'
    : '<h3>' +
      gear[0] +
      '</h3><div>' +
      (has(k) ? 'Equipped · ' : '') +
      gear[1] +
      '</div>' +
      (has(k) ? '' : '<p>' + gear[2] + '</p>')
  return (
    '<div class="bedroll" aria-hidden="true"><i></i><i></i></div>' +
    '<div class="satchel"><div class="packFlap"><span></span></div>' +
    '<div class="pocketLabel">Fruit</div><div class="pocket">' +
    fruitSlots +
    '<span class="socket"></span>'.repeat(openSlots) +
    (!ids.length ? '<div class="emptyFruit">Pick sparkling fruit on the trail</div>' : '') +
    '</div>' +
    '<div class="pocketLabel">Travel gear</div><div class="pocket belt">' +
    belt +
    '</div></div>' +
    '<div class="tag" aria-live="polite">' +
    portraitOf(item ? 'fruit' : 'gear', k) +
    '<div>' +
    detail +
    '</div>' +
    (!item && !has(k) ? trailButton('gear', k, 'Track') : '') +
    '</div>'
  )
}
function guide() {
  const type = bookPage,
    s = species[type]
  const rarity = ['Common', 'Rare', 'Very rare', 'Golden']
  const sighted = (v) => state.seen[type * 4 + v]
  const v = selected[type] ?? [0, 1, 2, 3].find(sighted) ?? 0
  const k = type * 4 + v,
    id = diet(k)
  const index = species
    .map((a, i) => {
      const seen = [0, 1, 2, 3].find((n) => state.seen[i * 4 + n]),
        count = [0, 1, 2, 3].filter((n) => befriended(i * 4 + n)).length
      return (
        '<button class="stamp ' +
        (seen === undefined ? 'unknown' : '') +
        '" data-do="species-' +
        i +
        '" aria-pressed="' +
        (i === type) +
        '" aria-label="' +
        a.name +
        ', ' +
        count +
        ' of 4">' +
        portraitOf('animal', i * 4 + (seen ?? 0)) +
        '<span>' +
        a.name +
        '</span>' +
        (count ? '<b>' + '♥'.repeat(count) + '</b>' : '') +
        '</button>'
      )
    })
    .join('')
  const coats = s.colors
    .map((color, n) => {
      const key = type * 4 + n,
        found = befriended(key)
      const cls = [sighted(n) ? '' : 'unknown', n === 3 ? 'gilded' : ''].join(' ')
      return (
        '<button class="' +
        cls +
        '" data-do="coat-' +
        key +
        '" aria-pressed="' +
        (v === n) +
        '" aria-label="' +
        animalName(key) +
        ', ' +
        rarity[n] +
        (found ? ', following' : sighted(n) ? ', spotted' : ', undiscovered') +
        '">' +
        portraitOf('animal', key) +
        '<span>' +
        color +
        '</span>' +
        (found ? '<b>♥</b>' : '') +
        '</button>'
      )
    })
    .join('')
  let status
  if (befriended(k))
    status = '<div class="companionship"><b>♥</b> ' + animalName(k) + ' is following you</div>'
  else if (!sighted(v)) {
    const clue = [
      outerSpecies(type)
        ? 'Follow the trail past the stone arch.'
        : 'Look along the trails in ' + biomes[s.bio].name + '.',
      'Follow this season into another part of the Hollow.',
      'Seek distant patches of this season, away from the trails.',
      'Explore the farthest reaches of this season. Bring shiny fruit.',
    ][v]
    status = '<div class="companionship">' + clue + '</div>'
  } else
    status =
      '<div class="diet">' +
      fruitIcon(id) +
      '<div>' +
      foodName(id) +
      '<small>' +
      biomes[fruits[id % fruits.length].bio].name +
      ' · ' +
      (state.bag[id] || 0) +
      ' in pack</small></div></div>' +
      '<div class="paths">' +
      (state.bag[id] ? '' : trailButton('food', k, 'Find fruit')) +
      trailButton('seen', k, 'Track animal') +
      '</div>'
  return (
    '<div class="book"><div class="pageLeft"><div class="stamps">' +
    index +
    '</div></div>' +
    '<div class="pageRight"><div class="plate ' +
    (!sighted(v) ? 'unknown' : '') +
    '" style="--wash:' +
    biomes[s.bio].tint +
    '">' +
    portraitOf('animal', k) +
    '</div><h3>' +
    s.name +
    '</h3><small>' +
    biomes[s.bio].name +
    ' · ' +
    rarity[v] +
    '</small>' +
    '<p>' +
    s.lore +
    '</p><div class="coats">' +
    coats +
    '</div><div class="status" aria-live="polite">' +
    status +
    '</div></div></div>'
  )
}
