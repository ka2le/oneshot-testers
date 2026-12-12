'use strict'
// Retain Bloomwake’s landing, including its original sight lines and cut banks.
function landing(seed) {
  const r = { x: 0, z: 0, id: 0, bio: 0, radius: 10.55, seed, dir: -0.696, props: [], paths: [] }
  const coast = { ...offset(r, r.dir, 27), bio: 0, seed: seed + 1, radius: 8.6 }
  r.edges = [coast]
  r.paths = [offset(r, r.dir, 10.95), offset(r, r.dir + Math.PI, 11.05)]
  const prop = (p, kind, size) => r.props.push({ ...p, kind, size })
  r.paths.push(point(-5.4, -4.5))
  for (const [x, z, k, s, d] of [
    [-8.75, -1.7, 'cherry', 1.22, 0.93],
    [-9.1, 1.8, 'pine', 0.95, 0.6],
    [-6.1, -7.2, 'pine', 1.13, 0.7],
    [-2.8, -8.7, 'cherry', 1.02, 1],
    [0.5, -8.8, 'pine', 1.15, 0.7],
    [2, -7.7, 'pine', 0.76, 0.6],
    [-8.7, 5.5, 'cherry', 1.04, 1],
    [-5.65, 8.28, 'pine', 1.1, 0.7],
    [-0.72, 10.36, 'cherry', 0.73, 1],
    [9.9, -1.2, 'cherry', 0.87, 1],
    [9.6, 2.4, 'pine', 0.82, 0.65],
    [7.4, 7.23, 'cherry', 0.86, 1],
    [-2.5, -5.7, 'pillar', 1.07, 0.6],
    [-1.15, -6, 'pillar', 0.59, 0.66],
    [-5.65, 1, 'pillar', 0.7, 0.64],
    [-5.2, 4.3, 'lamp', 1, 0.4],
    [3.3, 5.6, 'crystal', 1.16, 0.65],
    [-6, -1.75, 'crystal', 0.92, 0.55],
    [6.9, -0.35, 'lamp', 1.15, 0.4],
    [0.4, 6.8, 'pillar', 0.69, 0.55],
    [-3, 6.65, 'lamp', 1, 0.4],
  ])
    prop(point(x, z), k, s, d)
  const gate = offset(r, r.dir, 7.15)
  prop(gate, 'arch', 1)
  return r
}
