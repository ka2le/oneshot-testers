'use strict'
// A small batch builder. Bake local transforms and facet colour into a single draw.
const T = THREE,
  V = T.Vector3,
  rgb = (c) => new T.Color(c),
  mix = (a, b, t) => rgb(a).lerp(rgb(b), clamp(t)),
  shade = (c, f) => rgb(c).multiplyScalar(f)
const shapes = new Map()
function shape(id) {
  if (!shapes.has(id)) {
    let g =
      id === 'box'
        ? new T.BoxGeometry()
        : id === 'gem'
          ? new T.OctahedronGeometry(1)
          : id[0] === 'i'
            ? new T.IcosahedronGeometry(1, +id[1])
            : new T.CylinderGeometry(id[0] === 'c' ? 0 : 1, 1, 1, +id.slice(1))
    if (g.index) g = g.toNonIndexed()
    shapes.set(id, g.attributes.position.array)
  }
  return shapes.get(id)
}
const matte = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide })
const veiled = matte.clone()
Object.assign(veiled, { transparent: true, opacity: 0.135, side: 0, depthWrite: false })
const unlit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
const quaternion = new T.Quaternion(),
  rotation = new T.Euler(),
  mx = new T.Matrix4(),
  v0 = new V(),
  v1 = new V()
class Batch {
  constructor(rand = Math.random) {
    this.pos = []
    this.col = []
    this.rand = rand
  }
  put(id, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, variation = 0) {
    const verts = shape(id),
      base = rgb(c),
      e = mx.compose(
        v0.set(x, y, z),
        quaternion.setFromEuler(rotation.set(rx, ry, rz, 'YXZ')),
        v1.set(w, h, d),
      ).elements
    let f = 1
    for (let i = 0; i < verts.length; i += 3) {
      const a = verts[i],
        b = verts[i + 1],
        l = verts[i + 2]
      if (variation && i % 9 === 0) f = 1 + (this.rand() - 0.5) * variation
      const k = variation ? f * (1 + variation * b * 0.62) : 1
      this.pos.push(
        e[0] * a + e[4] * b + e[8] * l + x,
        e[1] * a + e[5] * b + e[9] * l + y,
        e[2] * a + e[6] * b + e[10] * l + z,
      )
      this.col.push(base.r * k, base.g * k, base.b * k)
    }
  }
  box(...args) {
    this.put('box', ...args)
  }
  rock(c, x, y, z, w, h, d, detail = 0, variation = 0.27) {
    this.put('i' + detail, c, x, y, z, w, h, d, this.rand() * 0.5, this.rand() * TAU, 0.18, variation)
  }
  drum(n, c, x, y, z, r, h, rot = 0) {
    this.put('d' + n, c, x, y, z, r, h, r, 0, rot)
  }
  rod(c, x, y, z, X, Y, Z, r, n = 6, taper = false) {
    const w = X - x,
      h = Y - y,
      d = Z - z,
      len = Math.hypot(w, h, d)
    this.put(
      (taper ? 'c' : 'd') + n,
      c,
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      len,
      r,
      Math.acos(clamp(h / len, -1, 1)),
      Math.atan2(w, d),
      0,
    )
  }
  tri(c, ...p) {
    this.pos.push(...p)
    const v = rgb(c)
    for (let i = 0; i < 3; i++) this.col.push(v.r, v.g, v.b)
  }
  mesh(parent, mat = matte, shadow = true) {
    if (!this.pos.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3))
    g.computeVertexNormals()
    const m = new T.Mesh(g, mat)
    m.castShadow = shadow
    m.receiveShadow = true
    parent.add(m)
    return m
  }
}
function group(parent, x = 0, y = 0, z = 0) {
  const o = new T.Group()
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
function gradient(stops) {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 128
  const ctx = cv.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  stops.forEach(([p, a]) => g.addColorStop(p, 'rgba(255,255,255,' + a + ')'))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(cv)
}
const haloTex = gradient([
  [0, 1],
  [0.12, 0.8],
  [0.34, 0.32],
  [0.64, 0.09],
  [1, 0],
])
const shadowTex = gradient([
  [0, 1],
  [0.32, 0.82],
  [0.64, 0.32],
  [1, 0],
])
const plane = new T.PlaneGeometry(1, 1)
function glow(parent, x, y, z, size, color = 0xffd26e, opacity = 0.68) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map: haloTex,
      transparent: true,
      color,
      opacity,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  parent.add(s)
  return s
}
const shadeMat = new T.MeshBasicMaterial({
  map: shadowTex,
  transparent: true,
  color: 0x382350,
  opacity: 0.46,
  depthWrite: false,
})
function shadow(parent, x, z, w, d = w, y = 0.08) {
  const s = new T.Mesh(plane, shadeMat)
  s.position.set(x, y, z)
  s.rotation.x = -Math.PI / 2
  s.scale.set(w, d, 1)
  parent.add(s)
  return s
}
function circle(parent, r, width, c, alpha = 1) {
  const o = new T.Mesh(
    new T.RingGeometry(r - width, r, 64),
    new T.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  )
  parent.add(o)
  o.rotation.x = -Math.PI / 2
  return o
}
function dispose(root) {
  const materials = new Set([matte, unlit, veiled, shadeMat])
  root.traverse((o) => {
    if (o.geometry && o.geometry !== plane && !o.isSprite) o.geometry.dispose()
    if (o.material && !materials.has(o.material)) {
      o.material.dispose()
      materials.add(o.material)
    }
    if (o.isInstancedMesh) o.dispose()
  })
  root.removeFromParent()
}
