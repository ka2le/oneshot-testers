// Distances run along the curved centreline. Lane numbers stay local to the
// track, including through a bend. Pickup heights are above the local surface.
function chart(info, compose) {
  const events = []
  function put(kind, s, lane = 0, y) {
    const event = { kind, s: +s.toFixed(2), lane }
    if (y != null) event.y = +y.toFixed(2)
    events.push(event)
  }
  function line(lane, start, end, kind = 'coin', y) {
    const n = Math.round((end - start) / (info.speed * .29))
    for (let i = 0; i <= n; i++) put(kind, start + (end - start) * i / n, lane, y)
  }
  function gate(s, ...blocked) {
    for (const lane of blocked) put('crate', s, lane)
  }
  function arc(s, lane, optional = false) {
    // The full arc spans .86s. A floating centre prize asks for a jump
    // even on the optional lines, where staying on the sand is safe.
    const d = info.speed * .34
    if (!optional) put('log', s)
    put('coin', s - d, lane, 1.38)
    put(optional ? 'relic' : 'coin', s, lane, 2.2)
    put('coin', s + d, lane, 1.38)
  }
  function duck(s, lane, kind = 'boom') {
    put(kind, s)
    line(lane, s - info.speed * .29, s + info.speed * .29, 'coin', .55)
  }
  function bend(s, direction, lane = 0) {
    put('turn', s, direction)
    // Stay on a single rail throughout the entire buffer, corner and exit.
    // The centreline itself sweeps this string around the headland.
    line(lane, s - info.speed * 1.64, s + 10)
  }
  compose({ put, line, gate, arc, duck, bend })
  return { ...info, events: events.sort((a, b) => a.s - b.s) }
}

export const routes = [
  chart({
    index: 0, name: 'Copper Strand', length: 296, speed: 8, deck: [],
    relic: 'Sun Compass',
    relicLore: 'Captain Vale filed away north. At sundown the needle points to the next scrap of her chart.'
  }, ({ put, line, gate, arc, duck, bend }) => {
    // A wide, harmless fan gives a thumb room to find the three lanes.
    line(0, 7, 14)
    line(-1, 21, 28)
    line(0, 34, 39)
    put('vista', 43)
    line(1, 45, 54)
    arc(64, 1)
    line(1, 71, 79)
    duck(88, 1)
    line(0, 97, 101)
    gate(112, 0)
    line(-1, 108, 121)
    arc(133, -1)
    line(0, 144, 151)
    bend(169, 1)

    // The compass floats between two stranded cargo crates. A runner who
    // keeps the middle lane can leave it for a return trip.
    line(1, 186, 194)
    gate(195, -1)
    duck(207, 1)
    line(0, 216, 223)
    gate(223, -1)
    arc(232, -1, true)
    gate(241, -1)
    line(0, 241, 247)
    arc(257, 0)
    duck(273, 0)
    line(1, 283, 292)
  }),

  chart({
    index: 1, name: 'The Broken Fleet', length: 396, speed: 9,
    deck: [[31, 100], [169, 251], [315, 385]],
    relic: 'Gale Pearl',
    relicLore: 'The fleet’s last diver brought this up in a storm. Inside the shell, all seven ships are still at anchor.'
  }, ({ line, gate, arc, duck, bend }) => {
    line(0, 7, 14)
    gate(23, 0)
    line(-1, 21, 35)
    duck(44, -1)
    gate(62, -1)
    line(0, 56, 68)
    arc(77, 0)
    line(0, 82, 92, 'gem')
    bend(117, -1)
    bend(153, 1)

    gate(183, -1, 0)
    line(1, 174, 190)
    arc(198, 1)
    duck(215, 1)
    // A long diagonal from starboard to the shell on the port rail.
    line(0, 222, 225, 'gem')
    arc(232, -1, true)
    gate(242, -1)
    line(0, 242, 253)
    bend(274, -1)
    bend(306, 1)

    arc(327, 0)
    line(0, 332, 338, 'gem')
    gate(346, 0, 1)
    line(-1, 344, 353)
    duck(362, -1)
    arc(376, -1)
    line(-1, 382, 392, 'gem')
  }),

  chart({
    index: 2, name: 'Claw Sound', length: 460, speed: 10, deck: [],
    relic: 'Admiral’s Fang',
    relicLore: 'The admiral set this tip in gold after losing his rudder. A living claw still bears the matching notch.'
  }, ({ put, line, gate, arc, duck, bend }) => {
    line(0, 8, 16)
    put('plant', 29, 0)
    line(1, 24, 35)
    line(0, 43, 48)
    duck(56, 0, 'claw')
    put('plant', 84, 1)
    line(-1, 73, 91)
    // See the sidestep in isolation before it guards a narrow gap.
    put('shift', 108, 1)
    line(0, 102, 114)
    bend(139, 1)
    bend(176, -1)

    duck(207, 0, 'claw')
    arc(224, 0)
    put('shift', 246, -1)
    gate(246, 0)
    line(-1, 241, 253, 'gem')
    duck(267, -1, 'claw')
    line(0, 277, 281)
    line(1, 287, 290, 'gem')
    arc(295, 1, true)
    put('plant', 306, 1)
    line(0, 305, 311)
    bend(332, 1)
    bend(364, -1)

    put('plant', 391, -1)
    gate(391, 1)
    line(0, 384, 396)
    put('shift', 411, 1)
    gate(411, 0)
    line(1, 406, 418)
    duck(433, 1, 'claw')
    line(1, 441, 454, 'gem')
  }),

  chart({
    index: 3, name: 'Lastlight Narrows', length: 594, speed: 11, deck: [],
    relic: 'Eclipse Key',
    relicLore: 'Vale’s quartermaster cut a crescent through the bow. Hold it to the last light and the missing sun returns.'
  }, ({ put, line, gate, arc, duck, bend }) => {
    line(0, 8, 15)
    gate(27, 0, 1)
    line(-1, 23, 34)
    arc(44, -1)
    duck(59, -1)
    gate(77, -1)
    line(0, 71, 80)
    bend(106, -1)
    bend(141, 1)

    put('plant', 174, 0)
    line(1, 167, 182)
    duck(193, 1, 'claw')
    arc(211, 1)
    put('shift', 230, -1)
    gate(230, 0)
    line(-1, 226, 236, 'gem')
    duck(246, -1)
    arc(263, -1)

    // Open water between two ridges. Nothing to dodge for nearly six seconds.
    line(0, 277, 290)
    bend(326, -1)
    line(0, 343, 350, 'gem')
    bend(376, 1)

    gate(405, -1, 0)
    line(1, 401, 413)
    arc(421, 1)
    duck(439, 1)
    line(0, 450, 456)
    gate(456, 1)
    arc(466, 1, true)
    put('plant', 476, 1)
    line(0, 476, 484)
    duck(495, 0, 'claw')
    arc(512, 0)
    put('shift', 532, 1)
    gate(532, 0)
    line(1, 527, 532, 'gem')
    // Leave the remaining 62m to silhouette, doorway, sailcloth and vault.
  })
]
