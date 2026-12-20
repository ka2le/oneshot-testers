'use strict'
// Painted foliage cutouts shared by all the trees, vines and understory.
function textureCanvas(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  return map
}
function plantAtlas() {
  const rand = randomSequence(345),
    r = (a, b) => mix(a, b, rand())
  return textureCanvas(1024, 1024, (ctx) => {
    function leaf(x, y, angle, len, w, light) {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(angle)
      const l = Math.round(light)
      ctx.fillStyle = 'rgb(' + [l, l, l] + ')'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(len * 0.42, -w, len, 0)
      ctx.quadraticCurveTo(len * 0.4, w * 0.94, 0, 0)
      ctx.fill()
      ctx.fillStyle = '#0003'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.quadraticCurveTo(len * 0.52, w * 0.16, len, 0)
      ctx.quadraticCurveTo(len * 0.4, w * 0.94, 0, 0)
      ctx.fill()
      ctx.restore()
    }
    const stroke = (x, y, b, d, w, col) => {
      ctx.lineWidth = w
      ctx.strokeStyle = col
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(b, d)
      ctx.stroke()
    }
    // A fan of eleven individually curved fern fronds.
    for (let i = 0; i < 11; i++) {
      const a = (i / 10) * 2.9 - 1.45,
        length = r(290, 412)
      let x = 256,
        y = 504
      for (let j = 0; j < 20; j++) {
        const t = j / 20,
          angle = a * (0.55 + t * 0.65) + Math.sign(a) * t * t * 0.33
        const nx = x + Math.sin(angle) * length * 0.041,
          ny = y - Math.cos(angle) * length * 0.056
        stroke(x, y, nx, ny, (1 - t) * 5 + 0.6, '#888')
        if (j > 2)
          for (const side of [-1, 1]) {
            const len = length * (1 - t) * 0.16 + 5
            leaf(nx, ny, angle - Math.PI / 2 + side * (0.6 + t * 0.43), len, len * 0.31, r(126, 182) + t * 74)
          }
        x = nx
        y = ny
      }
    }
    // Hanging moss and sprays of dagger-shaped leaves.
    for (let i = 0; i < 24; i++) {
      const sx = 545 + rand() * 434,
        h = r(60, 459),
        wave = r(6, 23)
      let x = sx,
        y = 2
      for (let j = 0; j <= h; j += 11) {
        let nx = sx + Math.sin(j * 0.026 + i) * wave
        stroke(x, y, nx, j, 3 - (j / h) * 2, '#aaa')
        leaf(nx, j, Math.PI * 0.5 + r(-1.3, 1.3), r(15, 51) * (1 - (0.4 * j) / h), r(6, 19), r(145, 255))
        x = nx
        y = j
      }
    }
    for (let i = 0; i < 70; i++) {
      const angle = r(-Math.PI, Math.PI),
        d = r(0, 172)
      const x = 256 + Math.cos(angle) * d,
        y = 767 + Math.sin(angle) * d * 0.75
      for (let j = 0; j < 15; j++) {
        const a = r(-Math.PI, Math.PI)
        leaf(x + r(-19, 19), y + r(-24, 24), a, r(27, 65), r(12, 35), r(154, 225) + (0.5 - (y - 512) / 512) * 60)
      }
    }
    for (let i = 0; i < 145; i++) {
      const x = r(575, 960),
        h = r(65, 449) * (1 - (0.45 * Math.abs(x - 768)) / 192),
        dx = r(-96, 96)
      const grad = ctx.createLinearGradient(0, 1022, 0, 1022 - h)
      grad.addColorStop(0, '#383838')
      grad.addColorStop(1, rand() < 0.3 ? '#ffe' : '#ccc')
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.moveTo(x - 9, 1022)
      ctx.quadraticCurveTo(x - 4, 1022 - h * 0.57, x + dx, 1022 - h)
      ctx.quadraticCurveTo(x + 15, 1022 - h * 0.55, x + 8, 1022)
      ctx.fill()
    }
  })
}
function makeGlowTexture() {
  return textureCanvas(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    for (const [a, b] of [
      [0, 1],
      [0.09, 0.72],
      [0.23, 0.38],
      [0.52, 0.11],
      [1, 0],
    ])
      g.addColorStop(a, 'rgba(255,255,255,' + b + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
  })
}
function makeForest(scene) {
  const T = THREE,
    V = T.Vector3,
    color = (c) => new T.Color(c),
    tau = Math.PI * 2
  const foliage = plantAtlas(),
    glow = makeGlowTexture()
  // Tileable mottled stone and wood grain. Generate the small texture once,
  // with separate scales for mineral flecks, striations and broad shadows.
  const grain = textureCanvas(256, 256, (ctx, w, h) => {
    const rng = randomSequence(529)
    const field = Float32Array.from({ length: w * h }, () => rng() - 0.5)
    const at = (x, y) => field[(x & 255) + (y & 255) * w]
    function sample(x, y) {
      const i = x | 0,
        j = y | 0
      return mix(mix(at(i, j), at(i + 1, j), x - i), mix(at(i, j + 1), at(i + 1, j + 1), x - i), y - j)
    }
    const pixels = ctx.createImageData(w, h)
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const k = 4 * (y * w + x)
        const broad = sample(x / 16, y / 16)
        const fine = at(x, y) * 44 + sample(x / 4, y / 4) * 56
        const stripe = x + 24 * sample(x / 32, y / 64) + 3 * broad
        const ridge = sample((256 + stripe) / 4, y / 32)
        pixels.data[k] = 207 + broad * 54 + fine
        pixels.data[k + 1] = 194 + fine * 0.61 + ridge * 119 + sample(stripe + 256, y / 8) * 70
        pixels.data[k + 2] = 218 + broad * 40 + fine * 0.5
        pixels.data[k + 3] = 255
      }
    }
    ctx.putImageData(pixels, 0, 0)
  })
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.colorSpace = foliage.colorSpace = T.NoColorSpace
  const breeze = { value: 0 },
    distances = { value: new T.Vector2() },
    dawn = { value: 0 }
  const mist = { value: color(0x619c9c) },
    density = { value: 0.037 }
  // These unlit batches go straight to the sRGB canvas. Compute light
  // and haze at vertices, leaving one texture lookup per fragment.
  function forestMaterial(plants) {
    return new T.ShaderMaterial({
      uniforms: { mist, density, breeze, distances, dawn, atlas: { value: plants ? foliage : grain } },
      defines: plants ? { PLANTS: 1 } : {},
      vertexColors: true,
      side: T.DoubleSide,
      vertexShader: `
        uniform float breeze, density, dawn;
        uniform vec2 distances;
        attribute float detail;
        varying vec3 tint;
        varying vec2 coord;
        varying float haze, wood;
        void main(){
          vec3 pos=position;
          coord=uv;
          wood=0.;
          #ifdef PLANTS
            // The atlas has hanging moss anchored at the top, and
            // grass, branches and ferns anchored at the bottom.
            float tip=fract(uv.y*2.);
            if(uv.x>.5 && uv.y>.5) tip=1.-tip;
            // Sink short plants into the ground in the last few metres
            // before a section drops that level of detail.
            float cutoff=detail>1.5 ? distances.y : distances.x;
            float d=abs(position.z-cameraPosition.z);
            pos.y-=step(.5,detail)*1.3*smoothstep(cutoff-4.,cutoff,d);
            float phase=position.x*.61+position.z*.32;
            pos.x+=tip*(.056*sin(breeze*1.35+phase)+.022*cos(breeze*2.7+phase*.6));
          #else
            wood=detail;
          #endif
          vec4 view=modelViewMatrix*vec4(pos,1.);
          float z=max(0.,-view.z)*density;
          haze=1.-exp2(-1.4427*z*z);
          tint=max(vec3(0.), 1.07*sqrt(max(vec3(0.),color))-.016);
          #ifdef PLANTS
            // The Black Crown's scorched foliage comes back to life.
            float glow=max(tint.r,max(tint.g,tint.b));
            vec3 spring=glow*mix(vec3(.29,1.12,.86),vec3(1.47,1.93,.74),tip*tip);
            tint=mix(tint,spring,dawn);
          #else
            vec3 sunlit=mix(tint*vec3(1.35,1.69,1.26), tint.gbr*vec3(.68,1.34,.9),wood);
            tint=mix(tint,sunlit+vec3(.07,.12,.08),dawn);
          #endif
          gl_Position=projectionMatrix*view;
        }
      `,
      fragmentShader: `
        uniform sampler2D atlas;
        uniform vec3 mist;
        varying vec3 tint;
        varying vec2 coord;
        varying float haze, wood;
        void main(){
          vec4 texel=texture2D(atlas,coord);
          #ifdef PLANTS
            if(texel.a<.43) discard;
            vec3 c=tint*texel.rgb;
          #else
            vec3 c=tint*mix(texel.r,texel.g,wood);
          #endif
          gl_FragColor=vec4(mix(c,mist,haze),1.);
        }
      `,
    })
  }
  const bark = forestMaterial(false),
    leaves = forestMaterial(true)
  const light = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const soft = new T.MeshBasicMaterial({
    vertexColors: true,
    map: glow,
    side: T.DoubleSide,
    forceSinglePass: true,
    depthWrite: false,
    transparent: true,
    fog: false,
    blending: T.AdditiveBlending,
    opacity: 0.49,
  })
  const sky = new T.Mesh(
    new T.SphereGeometry(76, 20, 12),
    new T.ShaderMaterial({
      uniforms: { mist, dawn },
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;
        uniform vec3 mist;
        uniform float dawn;
        void main(){
          vec3 v=normalize(dir);
          float r=distance(v,normalize(vec3(.24,.43,-1.)));
          vec3 col=mix(mist,vec3(.034,.091,.156),smoothstep(.10,.82,v.y));
          col+=smoothstep(.10,.36,v.y)*vec3(.70,.96,.85)*(.53*exp(-r*4.8)+.53*exp(-r*15.)+1.-smoothstep(.061,.063,r));
          col+=vec3(.09,.15,.13)*(1.-smoothstep(.0,.004,abs(r-.126)));
          vec3 sunrise=mix(mist,vec3(.29,.72,.95),smoothstep(.0,.93,v.y));
          sunrise+=vec3(1.,.79,.32)*exp(-r*3.1);
          gl_FragColor=vec4(mix(col,sunrise,dawn),1.);
        }`,
    }),
  )
  // Only shade the sky in the gaps left by the cliffs and canopy.
  sky.renderOrder = 8
  scene.add(sky)
  const hemi = new T.HemisphereLight(0xddffff, 0x598480, 1.83)
  const sun = new T.DirectionalLight(0xffefd0, 2.1)
  sun.position.set(6, 12, 4)
  scene.add(hemi, sun)
  const nightSky = hemi.color.clone(),
    daySky = color(0xfff9cd)
  const moonlight = sun.color.clone(),
    sunlight = color(0xffdb94),
    clearMist = color(0x71c8b9)
  scene.fog = new T.FogExp2(0x619c9c, 0.037)
  let rand,
    r = (a, b) => mix(a, b, rand())
  let geo, leafBatch, lit, halo
  let active,
    stage,
    job,
    quality = 2
  // Each forest section is built from the ground up. For every material
  // the first range contains the silhouettes, then more layers of detail.
  const palettes = [
    [0x0d3031, 0x306142, 0x246e60, 0x77ae4c, 0x4c3f40, 0xa58461],
    [0x13263e, 0x376389, 0x358995, 0xa6dad0, 0x3b4051, 0x93b3b7],
    [0x163537, 0x587535, 0x467c4a, 0xc3b64c, 0x443335, 0xb48f53],
    [0x151d36, 0x643a73, 0x335978, 0x9582b8, 0x412f46, 0x966d68],
    [0x1e1c32, 0x742833, 0x405043, 0xb05136, 0x322c34, 0x90503d],
  ].map((row) => row.map(color))
  class Batch {
    constructor(mat) {
      this.mat = mat
      this.levels = []
      this.detail = []
      this.v = []
      this.c = []
      this.uv = []
      this.indices = []
    }
    vert(x, y, s, c, l = 1, u = x * 0.32 + s * 0.062, v = s * 0.32 + y * 0.18, wood = 0) {
      this.v.push(x, y, -s)
      this.c.push(c.r * l, c.g * l, c.b * l)
      this.uv.push(u, v)
      if (this.mat === leaves || this.mat === bark)
        this.detail.push(this.mat === leaves ? this.levels.length : wood)
    }
    quad(a, b, c, d) {
      this.indices.push(a, b, d, b, c, d)
    }
    record() {
      this.levels.push(this.indices.length)
    }
    finish(parent = stage.group) {
      if (!this.v.length) return
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(this.v, 3))
      geometry.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
      geometry.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
      if (this.detail.length) geometry.setAttribute('detail', new T.BufferAttribute(new Uint8Array(this.detail), 1))
      geometry.setIndex(this.indices)
      geometry.computeBoundingSphere()
      const mesh = new T.Mesh(geometry, this.mat)
      mesh.userData.levels = this.levels
      parent.add(mesh)
      return mesh
    }
  }
  function batches() {
    geo = new Batch(bark)
    leafBatch = new Batch(leaves)
    lit = new Batch(light)
    halo = new Batch(soft)
  }
  function bake(parent) {
    geo.finish(parent)
    leafBatch.finish(parent)
    lit.finish(parent)
    halo.finish(parent)
  }
  function quad(b, x, y, s, w, h, a, c, type = -1, tilt = 0) {
    const j = b.v.length / 3,
      dx = Math.cos(a) * w * 0.5,
      ds = Math.sin(a) * w * 0.5
    const u = type < 0 ? 0 : (type % 2) * 0.5,
      v = type < 0 ? 0 : type < 2 ? 0.5 : 0,
      size = type < 0 ? 1 : 0.5
    const off = tilt * h,
      shade = type < 0 ? 1 : type === 1 ? 1.18 : type === 2 ? 0.44 : 0.21
    b.vert(x - dx + off, y + h, s - ds, c, 1, u + 0.003, v + size - 0.003)
    b.vert(x + dx + off, y + h, s + ds, c, 1, u + size - 0.003, v + size - 0.003)
    b.vert(x + dx, y, s + ds, c, shade, u + size - 0.003, v + 0.003)
    b.vert(x - dx, y, s - ds, c, shade, u + 0.003, v + 0.003)
    b.quad(j, j + 1, j + 2, j + 3)
  }
  // Polygon sweeps with bark ridges, sloping boughs and flared roots.
  function limb(b, points, c, n = 7, rough = 0) {
    const axis = new V(),
      a = new V(),
      side = new V(),
      last = new V(0, 0, 1)
    const phase = r(0, 1.5)
    let j = b.v.length / 3
    for (let k = 0; k < points.length; k++) {
      const [x, y, s, radius] = points[k],
        f = points[Math.min(k + 1, points.length - 1)],
        p = points[Math.max(k - 1, 0)]
      axis.set(f[0] - p[0], f[1] - p[1], f[2] - p[2]).normalize()
      if (k === 0 && Math.abs(axis.z) > 0.92) last.set(1, 0, 0)
      a.crossVectors(axis, last).normalize()
      side.crossVectors(a, axis).normalize()
      last.copy(side)
      // A pointed tip only needs one vertex.
      if (radius === 0 && k === points.length - 1) {
        b.vert(x, y, s, c, 0.93)
        for (let i = 0; i < n; i++) b.indices.push(j - n + i, j - n + ((i + 1) % n), j)
        return
      }
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n + phase + k * rough * 0.36,
          cs = Math.cos(t),
          sn = Math.sin(t)
        const rad = radius * (1 + rough * Math.sin(i * 17 + k * 0.8))
        const xx = a.x * cs + side.x * sn,
          yy = a.y * cs + side.y * sn,
          ss = a.z * cs + side.z * sn
        const shade =
          b === lit
            ? 0.86 + 0.26 * yy + 0.18 * xx
            : Math.max(0.18, 0.68 + 0.31 * xx + 0.5 * yy + 0.18 * ss + 0.25 * Math.sin(i * 17))
        const px = x + rad * xx,
          py = y + rad * yy,
          ps = s + rad * ss
        if (rough >= 0.15) {
          // Follow the grain as the trunk twists.
          const u = (i / n) * 2 + k * 0.043 + phase
          const v = 0.16 * py + 0.032 * ps
          const rim = Math.max(0, xx * 0.52 + ss * 0.76 + yy * 0.55)
          b.vert(px, py, ps, c, shade + 1.67 * rim * rim, u, v, 1)
        } else b.vert(px, py, ps, c, shade)
        if (k) {
          let m = j + ((i + 1) % n)
          b.quad(j + i - n, m - n, m, j + i)
        }
      }
      j += n
    }
  }
  function stone(x, y, s, rx, h, rs, base, moss = true) {
    const n = 7,
      start = r(0, 2),
      kx = r(-0.22, 0.22),
      ks = r(-0.22, 0.22),
      m = palettes[region(s).i][1]
    let j = geo.v.length / 3
    for (let k = 0; k < 4; k++) {
      const radius = [0.88, 1, 0.76, 0][k]
      for (let i = 0; i < n; i++) {
        const t = (i * tau) / n + start,
          dx = Math.cos(t),
          ds = Math.sin(t)
        const z = [-0.39, 0.44, 0.84, 1][k] + (k === 3 ? 0 : r(-0.12, 0.1))
        const c = moss && k >= 2 ? base.clone().lerp(m, k === 3 ? 0.92 : 0.36) : base
        geo.vert(
          x + (dx * radius + z * kx) * rx,
          y + z * h,
          s + (ds * radius + z * ks) * rs,
          c,
          (0.19 + k * 0.34 + 0.21 * dx + 0.19 * ds) * r(0.76, 1.13),
        )
        if (k) {
          const next = j + ((i + 1) % n)
          geo.quad(j + i - n, next - n, next, j + i)
        }
      }
      j += n
    }
  }
  function tree(x, s, rad, detail) {
    const y = ground(x, s) - 0.34,
      a = r(0, tau),
      h = r(12, 20)
    const [shade, tint, moss] = palettes[region(s).i]
    const dark = color(0x291e2d).lerp(shade, r(0.17, 0.94))
    const lean = -Math.sign(x - center(s)) * r(0.3, 2.5),
      bend = r(-0.99, 0.99)
    const trunk = [
      [x, y - rad * (detail ? 0.99 : 2.4), s, rad * 1.65],
      [x, y + 1.25, s, rad],
      [x + 0.21 * Math.cos(a), y + 3.6, s + 0.26 * Math.sin(a), rad * 0.84],
      [x + lean * 0.52, y + h * 0.43, s + bend, rad * 0.8],
      [x + lean * 1.6, y + h * 0.7, s - bend, rad * 0.55],
      [x + lean, y + h, s + 2 * bend, 0],
    ]
    if (!detail) {
      limb(geo, [trunk[0], trunk[2], trunk[4], trunk[5]], dark, 4)
      quad(leafBatch, trunk[4][0], trunk[4][1] - 3, trunk[4][2], r(6, 9), 6, a, shade, 2)
      return
    }
    limb(geo, trunk, dark, 10, 0.18)
    const lichen = dark.clone().lerp(moss, 0.28)
    for (let i = 0; i < 5; i++) {
      const t = (i * tau) / 5 + a,
        dx = Math.cos(t) * rad,
        ds = Math.sin(t) * rad
      const ex = x + dx * r(1.7, 3.5),
        es = s + ds * r(1.7, 3.5)
      limb(
        geo,
        [
          [x + dx * 0.46, y + rad * r(1.6, 2.6), s + ds * 0.46, 0.24 * rad],
          [x + dx, y + 0.78, s + ds, 0.44 * rad],
          [mix(x, ex, 0.64), y + 0.42, mix(s, es, 0.64), 0.22 * rad],
          [ex, ground(ex, es) - 0.37, es, 0],
        ],
        i % 3 ? dark : lichen,
        4,
        0.16,
      )
    }
    // A creeping vine follows the narrowing trunk. Broad sprays grow
    // out of the wood at its nodes, with tiny climbing ferns below.
    const vine = []
    for (let j = 0; j < 11; j++) {
      const t = j * 0.53 + a,
        radius = rad * (1.22 - 0.044 * j)
      const vx = x + Math.cos(t) * radius + lean * j * 0.05
      const vs = s + Math.sin(t) * radius + bend * j * 0.08
      vine.push([vx, y + j * 0.69, vs, 0.15 - j * 0.009])
      if (j % 2) {
        const size = r(0.45, 1.1)
        quad(leafBatch, vx, y + j * 0.69 - size * 0.48, vs, size * 1.4, size, t + 1.57, moss, j > 1 ? 2 : 0)
      }
    }
    limb(geo, vine, lichen, 3)
    for (let j = 0; j < 5; j++) {
      const t = a + j * 2.4,
        dx = Math.cos(t),
        ds = Math.sin(t)
      const k = j < 2 ? 2 : 3
      const f = j === 0 ? 0.32 : r(0.2, 0.93)
      const bx = mix(trunk[k][0], trunk[k + 1][0], f),
        by = mix(trunk[k][1], trunk[k + 1][1], f),
        bs = mix(trunk[k][2], trunk[k + 1][2], f)
      const len = r(3.2, 7),
        cx = bx + dx * len,
        cs = bs + ds * len,
        cy = by + r(1.5, 4)
      const fork = [cx - dx * 1.4, cy - 0.92, cs - ds * 1.4, rad * 0.22]
      limb(
        geo,
        [
          [bx, by, bs, rad * 0.54],
          [bx + dx * len * 0.33, by + 1.47, bs + ds * len * 0.4, rad * 0.37],
          fork,
          [cx, cy, cs, 0],
        ],
        dark,
        4,
        0.15,
      )
      if (j < 3) {
        limb(
          geo,
          [fork, [cx + ds * 0.75, cy + 0.2, cs - dx * 0.75, 0.12], [cx + ds * 2, cy + 1.4, cs - dx * 2, 0]],
          dark,
          4,
        )
        const drop = Math.min(r(2.4, 5.2), cy - y - 2.9)
        quad(leafBatch, fork[0], cy - drop - 0.55, fork[2], r(1.8, 3.8), drop, t, tint, 1)
      }
      const green = shade.clone().lerp(tint, rand())
      const w = r(5.5, 8)
      quad(leafBatch, cx, cy - w * 0.28, cs, w, w * 0.61, t, green, 2)
      quad(leafBatch, cx, cy - w * 0.17, cs, w * 0.92, w * 0.68, t + 1.56, green, 2)
    }
    quad(leafBatch, trunk[5][0], y + h - 4, trunk[5][2], 8, 6, a, shade, 2)
  }
  function bank(x, s) {
    const y = ground(center(s), s) - 0.8,
      h = r(4.5, 9.5)
    const tint = palettes[region(s).i][1]
    stone(x, y, s, r(2.7, 4.5), h, r(2.6, 5.6), color(0x42565a))
    for (let i = 0; i < 2; i++) quad(leafBatch, x + r(-2, 2), y + h * 0.55, s + r(-2, 2), 5, 3, r(0, tau), tint, 2)
    // Slabs of the escarpment rising behind the tree line.
    const sign = Math.sign(x - center(s))
    for (let j = 0; j < 2; j++) {
      const px = x + sign * r(6, 11)
      const peak = r(10, 24)
      limb(
        geo,
        [
          [px, y - 8, s, 8],
          [px - sign, y + peak * 0.56, s, r(3, 6)],
          [px + sign, y + peak * 0.9, s + 1, r(1, 3)],
          [px + sign * 2, y + peak, s + r(-2, 3), 0],
        ],
        color(0x425468),
        6,
        0.14,
      )
    }
  }
  function dapple(x, s) {
    return (
      0.55 +
      0.23 * Math.cos(x * 1.1 + s * 0.56) +
      0.19 * Math.sin(s * 1.27 - x * 0.36) +
      0.11 * Math.cos(s * 2 + x * 3.2) +
      1.77 * ease((Math.sin(s * 0.42 + x * 0.18) + Math.cos(x * 0.85 - s * 0.66) - 1.04) * 1.3)
    )
  }
  function* land(lo) {
    // Follow the valley so vertices are concentrated on walkable ground.
    // The same transect at either end keeps neighbouring sections welded.
    const n = 43
    const local = obstacles.filter((o) => o.s >= lo - 6 && o.s < lo + 20)
    const moss = color(0x264f42),
      soil = color(0x092328)
    const c = color(0),
      path = color(0)
    for (let row = 0; row <= 16; row++) {
      const s = lo + row * 0.75,
        mid = center(s),
        w = width(s),
        line = trail(s)
      const palette = palettes[region(s).i]
      const tint = moss.clone().lerp(palette[1], 0.41)
      // Independent rows also keep the dappled colour continuous at a seam.
      const random = randomSequence(981 + Math.round(s * 3) * 461)
      for (let i = 0; i < n; i++) {
        const col = i - 21,
          t = col / 17
        const d =
          Math.abs(col) <= 17
            ? t * (0.78 + 0.22 * t * t) * (w + 0.45)
            : Math.sign(col) * (w + [2, 4, 8, 17][Math.abs(col) - 18])
        const x = mid + d,
          y = ground(x, s)
        const influence = ease((3.02 - Math.abs(line - x)) * 0.6 + random() * 0.46 - 0.23)
        path.copy(palette[4]).lerp(palette[5], random() * 0.71)
        c.copy(soil).lerp(tint, random()).lerp(path, influence)
        let l = dapple(x, s) * (0.77 + random() * 0.36)
        for (const o of local) {
          const ds = s - o.s,
            dx = x - o.x
          if (Math.abs(dx) > 5 || Math.abs(ds) > 6) continue
          // Soft contact and a lengthened shadow away from the moon.
          const radius = Math.sqrt((dx - ds * 0.29) ** 2 + (ds * (ds < 0 ? 0.6 : 1)) ** 2)
          l *= 0.18 + 0.82 * ease((radius - o.r * 0.64) / 2.1)
        }
        l *= 1 - 0.7 * ease((Math.abs(d) - w + 2.8) / 4.3)
        const j = geo.v.length / 3
        geo.vert(x, y, s, c, l)
        if (row && i) geo.quad(j - n - 1, j - n, j, j - 1)
      }
      if (row % 6 === 5) yield
    }
  }
  function mushroom(x, s, accent) {
    const y = ground(x, s) - 0.062,
      h = r(0.23, 0.54)
    const c = color(accent)
    const px = x + r(-0.09, 0.09)
    limb(
      geo,
      [
        [x, y, s, h * 0.124],
        [px, y + h, s, h * 0.068],
      ],
      color(0xf5c999),
      4,
    )
    // Cream gills, a luminous lip and a tilted cap.
    const ring = lit.v.length / 3
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7,
        dx = Math.sin(a) * h,
        dz = Math.cos(a) * h
      lit.vert(px + dx * 0.46, y + h + dz * 0.23, s + dz * 0.46, c, 2.17)
      lit.vert(px + dx * 0.27, y + h * 1.28 + dz * 0.14, s + dz * 0.27, c, 0.62)
      const j = ring + i * 2,
        next = ring + ((i + 1) % 7) * 2
      lit.quad(j, j + 1, next + 1, next)
      lit.indices.push(j + 1, next + 1, ring + 14, next, j, ring + 15)
    }
    lit.vert(px - h * 0.04, y + h * 1.37, s, c, 1.1)
    lit.vert(px, y + h * 0.84, s, color(0xffe6af))
  }
  function understory(s, count) {
    const c = center(s),
      w = width(s)
    const palette = palettes[region(s).i]
    for (let i = 0; i < count; i++) {
      const x = c + r(-w - 0.7, w + 0.7),
        z = s + rand(),
        d = Math.abs(x - trail(z)),
        y = ground(x, z)
      const b = dapple(x, z)
      if (d < 1.55 || (d < 2.12 && rand() > 0.42)) {
        const a = r(0, tau),
          dx = Math.cos(a) * 0.119,
          ds = Math.sin(a) * 0.119
        if (rand() < 0.23) {
          // A low, chipped pebble with a flat top.
          const j = geo.v.length / 3,
            tint = color(0x968671).lerp(palette[4], 0.43)
          const h = r(0.025, 0.08)
          for (let k = 0; k < 5; k++) {
            const t = a + (k * tau) / 5
            const px = x + 0.151 * Math.cos(t),
              pz = z + 0.097 * Math.sin(t)
            geo.vert(px, ground(px, pz) - 0.057, pz, tint, b * 0.28)
            geo.vert(mix(x, px, 0.6), y + h * (0.76 + 0.26 * Math.cos(t)), mix(z, pz, 0.6), tint, b)
            const a0 = j + 2 * k,
              a1 = j + 2 * ((k + 1) % 5)
            geo.quad(a0, a0 + 1, a1 + 1, a1)
          }
          geo.indices.push(j + 1, j + 3, j + 5, j + 1, j + 5, j + 7, j + 1, j + 7, j + 9)
        } else if (rand() < 0.32) {
          // Folded leaves, lying in the direction of the local slope.
          const j = geo.v.length / 3,
            leaf = color(0xe4b955).lerp(color(0x953824), rand())
          geo.vert(x - dx, ground(x - dx, z - ds) + 0.031, z - ds, leaf, b)
          geo.vert(x + ds * 0.37, y + 0.034, z - dx * 0.37, leaf, b * 0.29)
          geo.vert(x + dx, ground(x + dx, z + ds) + 0.067, z + ds, leaf, b)
          geo.vert(x - ds * 0.37, y + 0.032, z + dx * 0.37, leaf, b * 1.25)
          geo.indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
        }
        continue
      }
      const l = clamp(b, 0.49, 1.97),
        v = rand()
      if (v < 0.035) {
        stone(x, y - 0.12, z, r(0.13, 0.53), r(0.14, 0.41), r(0.12, 0.52), color(0x59665b).multiplyScalar(l))
      } else {
        const fern = v < 0.39
        const h = fern ? r(0.65, 1.24) : r(0.32, 0.85)
        const green = palette[2]
          .clone()
          .lerp(palette[3], rand())
          .multiplyScalar(l * (fern ? 1.2 : 0.71))
        const a = r(0, Math.PI)
        quad(leafBatch, x, y - 0.1, z, h * (fern ? 1.87 : 1.47), h, a, green, fern ? 0 : 3)
        if (fern || rand() < 0.46)
          quad(leafBatch, x, y - 0.1, z, h * (fern ? 1.6 : 1.24), h * 0.9, a + 1.57, green, fern ? 0 : 3)
      }
    }
  }
  function portal(s, final, closed) {
    const x = center(s),
      y = ground(x, s) - 0.35,
      base = color(0x465659),
      b = color(0x1c242c),
      gold = color(0xe5ad53)
    const rune = color(0xff4821).multiplyScalar(1.7)
    for (const dir of [-1, 1]) {
      const dx = x + 3.1 * dir
      limb(
        geo,
        [
          [dx, y - 1, s, 1.4],
          [dx, y + 1, s, 1.13],
          [dx, y + 1.55, s, 0.84],
          [dx, y + 5.9, s, 0.78],
          [dx, y + 6.6, s, 0.98],
          [dx, y + 7.5, s, 0.07],
        ],
        base,
        6,
        0.04,
      )
      for (const h of [1.32, 5.6, 6.33])
        limb(
          geo,
          [
            [dx, y + h, s, 0.95],
            [dx, y + h + 0.16, s, 0.95],
          ],
          gold,
          6,
        )
      const gx = dx - dir * 0.24,
        gy = y + 4.4
      for (const side of [-1, 1]) {
        limb(
          lit,
          [
            [gx, gy - 0.89, s - 0.91, 0.03],
            [gx + side * 0.36, gy, s - 0.91, 0.035],
            [gx, gy + 0.84, s - 0.91, 0.03],
          ],
          gold,
          4,
        )
      }
      limb(
        lit,
        [
          [gx, gy - 0.33, s - 0.92, 0],
          [gx, gy, s - 0.92, 0.147],
          [gx, gy + 0.33, s - 0.92, 0],
        ],
        gold,
      )
      quad(halo, gx, gy - 1.6, s - 1, 3.2, 3.2, 0, gold)
      for (let j = 0; j < 4; j++) {
        const d = dir * (2.5 + j * 0.66)
        limb(
          geo,
          [
            [dx, y + 4.7, s, 0.47],
            [x + d, y + 6.3, s + 0.6, 0.33],
            [x + d + dir * 1.6, y + 7 + j * 0.51, s, 0.18],
            [x + d + dir * 0.94, y + 8.8 + j * 0.42, s + 0.3, 0],
          ],
          b,
        )
      }
      limb(
        geo,
        [
          [dx, y + 3.8, s, 0.7],
          [x + 2.2 * dir, y + 5.8, s, 0.77],
          [x, y + 7.3, s, 0.44],
        ],
        base,
      )
      quad(leafBatch, dx, y + 2.4, s - 0.77, 3.7, 4.2, 0, color(0x527949), 1)
    }
    const vines = new Batch(bark)
    for (let i = 0; i < 15; i++) {
      const sign = i % 2 ? 1 : -1,
        z = s + r(-0.55, 0.55),
        h = r(1.6, 5.3),
        end = x - sign * r(0.3, 2.7)
      const x0 = x + sign * r(1, 3.3)
      limb(
        vines,
        [
          [x0, y - 0.45, z, 0.34],
          [x0 - sign * 0.6, y + h * 0.39, z + 0.24, 0.25],
          [end + sign * 0.64, y + h * 0.64, z, 0.17],
          [end, y + h, z - 0.17, 0],
        ],
        b,
        5,
      )
      for (let j = 0; j < 3; j++) {
        const t = r(0.37, 0.84),
          xx = mix(x0, end, t)
        limb(
          vines,
          [
            [xx, y + h * t, z, 0.136],
            [xx + sign * 0.4, y + h * t + 0.54, z - 0.22, 0],
          ],
          color(0x612f35),
          4,
        )
      }
    }
    const wall = vines.finish()
    if (closed) {
      stage.backWall = wall
      return
    }
    stage.thorns = wall
    const gem = new Batch(light)
    for (const sign of [-1, 1]) {
      limb(
        gem,
        [
          [x, y + 5.7, s - 1, 0],
          [x + sign * 0.7, y + 6.9, s - 1, 0.085],
          [x, y + 8.2, s - 1, 0],
        ],
        color(0xffc566),
      )
    }
    limb(
      gem,
      [
        [x, y + 6.1, s - 1, 0],
        [x, y + 6.9, s - 1, 0.39],
        [x, y + 7.75, s - 1, 0],
      ],
      rune,
    )
    gem.finish()
    const gateGlow = new T.Sprite(
      new T.SpriteMaterial({ map: glow, fog: false, blending: T.AdditiveBlending, color: rune, depthWrite: false }),
    )
    gateGlow.scale.setScalar(5)
    gateGlow.position.set(x, y + 6.9, -s + 1.6)
    stage.gateGlow = gateGlow
    stage.group.add(gateGlow)
    if (final) {
      tree(x, s + 6, 3.2, true)
      for (const k of [-1, 1, -2, 2, -3, 3]) {
        const v = x + Math.sign(k) * (6 + Math.abs(k) * 2),
          z = s - 4 * Math.abs(k)
        stone(v, ground(v, z), z, 1, 7 + Math.abs(k), 1.2, base, false)
      }
    }
  }
  function* landmarks(g) {
    const root = color(0x241527),
      stoneTint = color(0x394751)
    if (g.i === 1) {
      for (let d = 5; d < g.length; d += 3.8) {
        yield
        for (const sign of [-1, 1]) {
          const s = g.start + d,
            x = center(s) + sign * width(s)
          const y = ground(x, s) - 0.42
          for (let i = 0; i < 8; i++) {
            const px = x + r(-0.48, 0.48),
              ps = s + r(-0.88, 0.88),
              h = r(0.95, 4.7),
              v = r(-0.16, 0.33) * sign
            const c = color(0x345579).lerp(color(0x79deeb), rand())
            limb(
              geo,
              [
                [px, y, ps, 0.39],
                [px + v * h * 0.77, y + h * 0.78, ps, 0.24],
                [px + v * h, y + h, ps, 0],
              ],
              c,
              5,
            )
            if (i % 4 === 0) quad(halo, px, y + h - 1, ps, 2, 2, 0, c)
          }
        }
      }
    }
    if (g.i >= 2) {
      const tint = color(g.i === 2 ? 0xffdd88 : g.i === 3 ? 0xcb78ff : 0xff4b2f)
      const n = g.i === 4 ? 10 : 5
      for (let i = 0; i < n; i++) {
        yield
        const s = g.start + ((i + 1) * g.length) / (n + 1)
        for (const sign of [-1, 1]) {
          const x = center(s) + sign * (width(s) + 0.74),
            h = r(6.6, 10.6),
            y = ground(x, s) - 0.4
          if (g.i === 2 || g.i === 4) {
            // Fallen court and carved standing stones flanking the arena.
            limb(
              geo,
              [
                [x, y - 1, s, 1.52],
                [x, y + 1, s, 1.38],
                [x, y + h - 0.84, s, 1],
                [x + sign * 0.2, y + h, s, 0.1],
              ],
              stoneTint,
              6,
              0.12,
            )
            for (let j = 0; j < 3; j++) {
              const sy = y + h - 2 - j * 0.88,
                xx = x - sign * 1.08
              limb(
                lit,
                [
                  [xx, sy - 0.33, s - 0.5, 0],
                  [xx, sy, s - 0.5, 0.112],
                  [xx, sy + 0.33, s - 0.5, 0],
                ],
                tint,
                5,
              )
            }
            if (g.i === 4) {
              limb(
                lit,
                [
                  [x, y + h - 0.54, s, 0],
                  [x, y + h + 0.66, s, 0.38],
                  [x, y + h + 1.86, s, 0],
                ],
                tint,
                5,
              )
              quad(halo, x, y + h - 2.42, s, 6, 6, 0, tint)
            }
          }
          if (g.i === 3 || (g.i === 2 && i === 2)) {
            const edge = center(s),
              crown = ground(edge, s) + 10
            limb(
              geo,
              [
                [x, y - 0.85, s, 1.48],
                [mix(x, edge, 0.22), y + 5.88, s + 1, 1.31],
                [mix(x, edge, 0.57), crown - 1.6, s, 0.93],
                [edge, crown, s - 0.34, 0.61],
              ],
              g.i === 2 ? stoneTint : root,
              8,
              0.13,
            )
            for (let j = 0; j < 9; j++) {
              const t = r(0.24, 0.88),
                vx = mix(x, edge, t),
                vy = mix(y + 5.4, crown, t)
              if (j % 3 === 0) quad(leafBatch, vx, vy - 4.1, s - 0.64, 2.7, 3.8, r(-1, 1), color(0x34553f), 1)
              if (g.i === 3 && j % 2 === 0) {
                limb(
                  geo,
                  [
                    [vx, vy, s, 0.45],
                    [vx - sign * 0.5, vy - 1.6, s - 0.72, 0.29],
                    [vx - sign * 1.31, vy - 2.8, s - 0.5, 0],
                  ],
                  root,
                  5,
                )
                limb(
                  lit,
                  [
                    [vx, vy - 1, s - 0.99, 0],
                    [vx, vy - 1.72, s - 0.99, 0.16],
                    [vx, vy - 2.35, s - 0.99, 0],
                  ],
                  tint,
                  5,
                )
                quad(halo, vx, vy - 3, s - 1, 2.72, 2.72, 0, tint)
              }
            }
          }
        }
      }
    }
    // Knotted shoots race up the banks as the player comes into each grove.
    for (let d = 15; d < g.length - 3; d += 9) {
      yield
      const s = g.start + d,
        sign = rand() > 0.5 ? 1 : -1,
        x = center(s) + sign * (width(s) + 0.45)
      const y = ground(x, s),
        clump = new T.Group()
      clump.position.set(x, y, -s)
      const shoots = new Batch(bark),
        buds = new Batch(leaves)
      for (let j = 0; j < 5; j++) {
        const h = r(3.2, 8.2),
          dx = -sign * r(0.9, 4),
          ds = r(-2.2, 2.2)
        limb(
          shoots,
          [
            [0, -0.8, 0, 0.52],
            [dx * 0.21, h * 0.62, ds, 0.31],
            [dx, h, ds, 0.12],
            [dx - sign * 0.81, h + 0.57, ds + 0.44, 0],
          ],
          root,
          5,
        )
        quad(buds, dx, h - 1.3, ds, 3.5, 2.8, r(-1.5, 1.5), palettes[g.i][1], 2)
        quad(buds, dx, h - 1.7, ds, 2.8, 2.3, r(1.5, 3.2), palettes[g.i][0], 2)
      }
      const shootsMesh = shoots.finish(clump),
        budsMesh = buds.finish(clump)
      stage.saplings.push({ shoots: shootsMesh, buds: budsMesh, clump, s })
      stage.group.add(clump)
    }
  }
  // Paint several shafts into a single ribbon so the glow has texture
  // without stacking large additive sprites over the view.
  const airTexture = textureCanvas(256, 128, (ctx, w, h) => {
    const rng = randomSequence(683)
    for (let i = 0; i < 36; i++) {
      const x = 70 + rng() * 116,
        width = 4 + rng() * 62
      const ray = ctx.createLinearGradient(x - width, 0, x + width, 0)
      ray.addColorStop(0, '#ffffff00')
      ray.addColorStop(0.5, i < 10 ? '#ffffff44' : '#ffffff19')
      ray.addColorStop(1, '#ffffff00')
      ctx.fillStyle = ray
      ctx.fillRect(x - width, 0, width * 2, h)
    }
    const fade = ctx.createLinearGradient(0, 0, 0, h)
    fade.addColorStop(0, '#fff0')
    fade.addColorStop(0.47, '#ffff')
    fade.addColorStop(1, '#fff0')
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, w, h)
  })
  const air = new T.ShaderMaterial({
    uniforms: { rays: { value: airTexture }, cloud: { value: glow }, breeze, mist, dawn },
    vertexColors: true,
    side: T.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float breeze, dawn;
      varying vec2 coord;
      varying float strength, beam;
      void main(){
        coord=uv;
        beam=step(.5,color.r);
        vec3 pos=position;
        pos.x+=(1.-beam)*sin(breeze*.27+position.z)*1.5;
        vec4 v=modelViewMatrix*vec4(pos,1.);
        float d=-v.z;
        strength=smoothstep(2.,7.,d)*(1.-smoothstep(19.,33.,d));
        if(color.r>.5 && color.g<.5) strength*=dawn;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform sampler2D rays, cloud;
      uniform float dawn;
      uniform vec3 mist;
      varying vec2 coord;
      varying float strength, beam;
      void main(){
        float a=beam>.5 ? texture2D(rays,coord).a*.34 : texture2D(cloud,coord).a*.34;
        vec3 hue=mix(mist*.48+vec3(.39,.5,.5),vec3(1.,.81,.42),dawn);
        gl_FragColor=vec4(hue,a*strength*(1.+dawn*beam*.18));
      }`,
  })
  const fireflies = new T.PointsMaterial({
    vertexColors: true,
    size: 0.166,
    map: glow,
    depthWrite: false,
    transparent: true,
    fog: false,
    blending: T.AdditiveBlending,
  })
  fireflies.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      float phase=position.x*13.7+position.z*.81;
      vec3 transformed=position+vec3(.45*sin(phase+breeze*.6),.33*cos(breeze*.83+phase),.24*sin(breeze+phase));
      vColor.rgb *= (.64+.36*sin(breeze*1.72+phase))* (1.-smoothstep(18.,36.,abs(position.z-cameraPosition.z)));
    `,
      )
  }
  function atmosphere(g) {
    const drift = new Batch(air)
    for (let s = g.start + 10; s < g.end; s += r(9, 14)) {
      // Meet a pool of dappled moonlight on the forest floor.
      let x = trail(s)
      for (let j = -4; j <= 4; j++) {
        const sample = trail(s) + j
        if (dapple(sample, s) > dapple(x, s)) x = sample
      }
      quad(drift, x - 1.4, ground(x, s) - 3.2, s, 9.2, 20, 0, color(0xffffff), -1, 0.41)
    }
    if (g.i === 4) {
      // Only revealed once the crown breaks, above the druid's clearing.
      for (const sign of [-1, 1]) {
        const s = g.start + 39,
          x = center(s) + 4 * sign
        quad(drift, x - 1.4, ground(x, s) - 3.2, s, 11, 20, 0, color(0xff0000), -1, 0.41)
      }
    }
    drift.record()
    for (let i = 0; i < 15; i++) {
      const s = r(g.start, g.end + 4),
        x = center(s) + r(-9, 9)
      quad(drift, x, ground(x, s) - 1.1, s, r(9, 21), r(3.2, 5.3), r(-0.74, 0.74), color(0))
    }
    stage.drift = drift.finish()
    const points = [],
      lights = []
    for (let i = 0; i < 560; i++) {
      const s = r(g.start - 3, g.end + 6),
        x = center(s) + r(-width(s) - 1, width(s) + 1)
      const c = color(rand() < 0.74 ? 0xffc356 : 0xaaffdc).multiplyScalar(r(0.8, 2.2))
      points.push(x, ground(x, s) + r(0.23, 6), -s)
      lights.push(c.r, c.g, c.b)
    }
    const ps = new T.BufferGeometry()
    ps.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    ps.setAttribute('color', new T.Float32BufferAttribute(lights, 3))
    stage.spores = new T.Points(ps, fireflies)
    stage.group.add(stage.spores)
  }
  // A guide light travels ahead on the open path.
  const soul = new T.Group()
  const bead = new T.Mesh(new T.OctahedronGeometry(0.079), new T.MeshBasicMaterial({ color: 0xfdffb9 }))
  soul.add(bead)
  const flare = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      depthWrite: false,
      fog: false,
      blending: T.AdditiveBlending,
      color: 0xffe26b,
    }),
  )
  flare.scale.setScalar(2.4)
  soul.add(flare)
  scene.add(soul)
  function* section(lo) {
    // Reparent an overlapping section only once the player crosses the
    // gate. Until then the preparation pass must leave the live scene alone.
    const reuse = active?.sections.find((piece) => piece.lo === lo)
    if (reuse) return reuse
    const node = new T.Group()
    rand = randomSequence(6891 + lo * 151)
    batches()
    yield* land(lo)
    for (const o of obstacles) {
      if (o.s < lo || o.s >= lo + 12 || o.pillar) continue
      if (o.tree) tree(o.x, o.s, o.r, true)
      else stone(o.x, o.y, o.s, o.r, o.h, o.r, color(0x535b5e))
      yield
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        const s = lo + i * 6 + r(0.5, 3.5)
        tree(center(s) + sign * (width(s) + r(1.33, 2.21)), s, r(0.88, 1.42), true)
        const b = s + 1.74
        bank(center(b) + sign * (width(b) + r(4.61, 5.7)), b)
        yield
      }
      for (let i = 0; i < 7; i++) {
        const s = lo + r(0, 12),
          x = center(s) + sign * (width(s) + r(3.1, 10.1))
        tree(x, s, r(0.51, 1.53), false)
      }
    }
    const materials = [geo, leafBatch, lit, halo]
    for (const b of materials) b.record()
    for (const count of [22, 16, 19]) {
      for (let s = lo; s < lo + 12; s++) {
        if (s < -2 || s >= valleyLength + 2) continue
        understory(s, count)
        if (count === 22 && rand() < 0.62) {
          const x = trail(s) + (rand() > 0.5 ? 1 : -1) * r(1.87, Math.min(5.3, width(s) - 0.61))
          const hue = region(s).bloom
          const n = Math.floor(r(3, 6))
          for (let i = 0; i < n; i++) mushroom(x + r(-0.49, 0.49), s + r(-0.41, 0.41), hue)
          quad(halo, x, ground(x, s) - 0.91, s - 0.1, 2.8, 2.5, 0, color(hue))
        }
        if (s % 4 === 3) yield
      }
      for (const b of materials) b.record()
    }
    for (const b of materials) {
      b.finish(node)
      yield
    }
    return { lo, node, box: new T.Box3().setFromObject(node) }
  }
  function* grow(g) {
    for (let lo = Math.floor((g.start - 14) / 12) * 12; lo < g.end + 19; lo += 12)
      stage.sections.push(yield* section(lo))
    rand = randomSequence(815 + g.i * 661)
    batches()
    portal(g.end, g.i === 4, false)
    yield
    portal(g.start, false, true)
    yield
    yield* landmarks(g)
    bake()
    yield
    atmosphere(g)
    // The meshes now own their buffers.
    geo = leafBatch = lit = halo = null
  }
  function prepare(g, budgetMs = 1.5) {
    if (!g || active?.g === g) return true
    if (stage?.g !== g) {
      stage = { g, group: new T.Group(), sections: [], saplings: [] }
      job = grow(g)
    }
    if (!job) return true
    const stop = performance.now() + budgetMs
    do {
      if (job.next().done) {
        job = null
        return true
      }
    } while (performance.now() < stop)
    return false
  }
  function build(g) {
    if (active?.g === g) return
    prepare(g, Infinity)
    for (const { node } of stage.sections) stage.group.add(node)
    if (active) {
      scene.remove(active.group)
      active.group.traverse((o) => {
        if (!o.isSprite) o.geometry?.dispose()
      })
      active.gateGlow.material.dispose()
    }
    active = stage
    stage = null
    scene.add(active.group)
    setDawn(g, 0)
  }
  function setDawn(g, amount) {
    dawn.value = amount
    scene.fog.color.setHex(g.fog).lerp(clearMist, amount)
    mist.value.copy(scene.fog.color).convertLinearToSRGB()
    sun.color.copy(moonlight).lerp(sunlight, amount)
    sun.intensity = 2.1 + amount * 1.6
    hemi.color.copy(nightSky).lerp(daySky, amount)
    hemi.intensity = 1.83 + amount * 0.9
  }
  function setQuality(level) {
    quality = clamp(Math.round(level), 0, 2)
  }
  const frustum = new T.Frustum(),
    vp = new T.Matrix4()
  const near = [23, 26, 29],
    close = [14, 17, 20],
    far = [38, 46, 55],
    fog = [0.048, 0.041, 0.036]
  function update(run, camera) {
    const { p, g, time: t } = run
    const { sections, saplings, backWall, thorns, gateGlow, drift, spores } = active
    sky.position.copy(camera.position)
    const sunrise = g.i === 4 ? ease(run.ending || 0) : 0
    if (dawn.value !== sunrise) setDawn(g, sunrise)
    density.value = scene.fog.density = fog[quality] * (1 - 0.13 * sunrise)
    distances.value.set(near[quality] - 6, close[quality] - 6)
    breeze.value = t
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const { node, lo, box } of sections) {
      const d = Math.abs(lo + 6 - p.s)
      node.visible = d < far[quality] && frustum.intersectsBox(box)
      if (!node.visible) continue
      const level = d > near[quality] ? 0 : d > close[quality] ? 1 : 1 + quality
      for (const mesh of node.children) {
        const count = mesh.userData.levels[level]
        mesh.visible = count > 0
        mesh.geometry.setDrawRange(0, count)
      }
    }
    for (const { clump, shoots, buds, s } of saplings) {
      const progress = (g.start + run.furthest + 15 - s) / 8
      clump.visible = progress > 0.01 && Math.abs(p.s - s) < far[quality]
      if (!clump.visible) continue
      // The roots rise first, then the new leaves unfold at the tips.
      const rise = ease(progress)
      shoots.scale.set(0.56 + rise * 0.44, rise, 0.56 + rise * 0.44)
      buds.visible = progress > 0.17
      buds.scale.copy(shoots.scale)
      buds.scale.y *= 0.86 + ease((progress - 0.17) * 1.2) * 0.14
    }
    backWall.position.y = g.i === 0 ? 0 : -6 * (1 - ease(t / 1.6))
    drift.geometry.setDrawRange(0, quality ? Infinity : drift.userData.levels[0])
    spores.geometry.setDrawRange(0, quality === 0 ? 225 : quality === 1 ? 390 : 560)
    thorns.position.y = run.cleared ? -6 * ease((t - run.openTime) / 1.12) : 0
    gateGlow.material.color.setHex(run.cleared ? 0x32ffc4 : 0xff401b).lerp(sunlight, sunrise)
    gateGlow.material.opacity = 0.82 + 0.17 * Math.cos(t * 2.4)
    // When the player has turned away from the trail or lost the last
    // enemy, the guide wisp flies from the edge of vision towards it.
    const s = Math.min(p.s + 5, g.end + 1)
    let dest = { x: trail(s), s }
    const bearing = (o) => turn(Math.atan2(o.x - p.x, o.s - p.s) - p.yaw)
    const halfView = Math.atan(camera.aspect * Math.tan((camera.fov * Math.PI) / 360))
    const seeking = run.creatures.length > 0
    if (seeking) dest = run.creatures.reduce((a, b) => (Math.abs(bearing(a)) < Math.abs(bearing(b)) ? a : b))
    const angle = bearing(dest),
      lost = Math.abs(angle) > halfView * 0.92
    if (!lost || !run.started) run.lastSight = t
    soul.visible = !seeking || t - (run.lastSight || 0) > 1.65
    if (soul.visible) {
      if (lost) {
        const f = (t % 2.25) / 2.25
        const a = p.yaw + Math.sign(angle) * mix(halfView * 0.45, Math.abs(angle), ease(f))
        soul.position.set(p.x + Math.sin(a) * (2.1 + f), p.y - 0.34 + 0.25 * f, -p.s - Math.cos(a) * (2.1 + f))
        soul.scale.setScalar(0.52 * ease(f * 9))
      } else {
        soul.position.set(dest.x, ground(dest.x, s) + 1.2 + 0.22 * Math.sin(t * 3), -s)
        soul.scale.setScalar(1)
      }
      soul.rotation.y = t * 3
    }
  }
  return { build, prepare, setQuality, update, glow }
}
