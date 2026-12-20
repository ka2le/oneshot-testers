;(function (T) {
  'use strict'

  // Parts are sculpted at rest in creature space, then merged around their pivots.
  // Only immutable geometry and rig definitions are shared between instances.
  const cache = new Map()
  const paint = new T.Color()
  const solids = [0, 1].map((n) => new T.IcosahedronGeometry(1, n).getAttribute('position'))
  const { sin, cos, PI } = Math
  const v = (a) => new T.Vector3(...a)
  const sides = [-1, 1]
  const white = 0xfff9d3,
    ink = 0x141121,
    brass = 0xda9b46
  const spells = {
    hare: 0xff4917,
    squirrel: 0x43dfff,
    owl: 0xc063ff,
    stag: 0xb1ff36,
    druid: 0xff3352,
    fox: 0xff49ce,
    boar: 0xff841b,
    moth: 0x68ffcb,
  }
  const jointCount = 22
  const smooth = (x) => x * x * (3 - 2 * x)

  class Part {
    constructor(center, index, batch) {
      this.center = v(center)
      this.index = index
      this.batch = batch
    }
    face(color, a, b, c, light = 0) {
      const t = paint.setHex(color)
      for (const pt of [a, b, c]) {
        this.batch.p.push(pt[0] - this.center.x, pt[1] - this.center.y, pt[2] - this.center.z)
        this.batch.rgb.push(t.r, t.g, t.b)
        this.batch.light.push(light)
        this.batch.joint.push(this.index)
      }
    }
    fold(c, a, b, tip, d, ridge, light = 0) {
      this.face(c, a, b, ridge, light)
      this.face(c, b, tip, ridge, light)
      this.face(c, tip, d, ridge, light)
      this.face(c, d, a, ridge, light)
    }
    gem(c, pos, size, rz = 0, light = 0, detail = 0, rx = 0, ry = 0) {
      const s = solids[detail],
        pt = new T.Vector3()
      const m = new T.Matrix4().compose(v(pos), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), v(size))
      const read = (i) => pt.fromBufferAttribute(s, i).applyMatrix4(m).toArray()
      for (let i = 0; i < s.count; i += 3) this.face(c, read(i), read(i + 1), read(i + 2), light)
    }
    // A continuous tapered branch. Radii can vary independently across the two axes.
    spine(color, path, light = 0, count = 6) {
      let normal, prev
      for (let j = 0; j < path.length; j++) {
        const node = path[j]
        const axis = v(path[Math.min(j + 1, path.length - 1)])
          .sub(v(path[Math.max(0, j - 1)]))
          .normalize()
        if (!normal) normal = Math.abs(axis.x) > 0.85 ? v([0, 0, 1]) : v([1, 0, 0])
        const tangent = axis.clone().cross(normal).normalize()
        normal = tangent.clone().cross(axis).normalize()
        const ring = []
        for (let i = 0; i < count; i++) {
          const a = (i * 2 * PI) / count
          ring.push(
            v(node)
              .addScaledVector(normal, cos(a) * node[3])
              .addScaledVector(tangent, sin(a) * (node[4] ?? node[3]))
              .toArray(),
          )
        }
        if (prev) {
          const c = Array.isArray(color) ? color[j - 1] : color
          const e = Array.isArray(light) ? light[j - 1] : light
          for (let i = 0; i < count; i++) {
            const k = (i + 1) % count
            if (path[j - 1][3]) this.face(c, prev[i], prev[k], ring[i], e)
            if (node[3]) this.face(c, prev[k], ring[k], ring[i], e)
          }
        }
        prev = ring
      }
    }
    thorn(c, base, tip, r, light = 0, n = 5) {
      this.spine(
        c,
        [
          [...base, r],
          [...tip, 0],
        ],
        light,
        n,
      )
    }
  }

  // Every triangle moves with exactly one joint. One mesh for all solid parts,
  // one points buffer for highlights and dust, regardless of skeleton size.
  function build(kind) {
    const batch = { p: [], rgb: [], light: [], joint: [] },
      parts = {},
      joints = [],
      anchors = [],
      drift = [],
      points = [],
      light = [],
      radius = []
    const rig = {
      part(key, center, parent) {
        if (joints.length === jointCount) throw Error('Too many joints for ' + kind)
        const index = joints.length
        const offset = v(center)
        if (parent) offset.sub(parts[parent].center)
        joints.push({ key, offset, parent })
        return (parts[key] = new Part(center, index, batch))
      },
      spark(key, pos, size, strength = 0.8, fall = 0) {
        anchors.push(parts[key].index)
        drift.push(fall)
        points.push(...v(pos).sub(parts[key].center).toArray())
        radius.push(size)
        light.push(strength)
      },
    }
    const pose = { hare, squirrel, owl, stag, druid, fox, boar, moth }[kind](rig)
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(batch.p, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(batch.rgb, 3))
    geo.setAttribute('glow', new T.Float32BufferAttribute(batch.light, 1))
    geo.setAttribute('joint', new T.Uint8BufferAttribute(batch.joint, 1))
    geo.computeVertexNormals()
    const sparks = new T.BufferGeometry()
    sparks.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    sparks.setAttribute('joint', new T.Uint8BufferAttribute(anchors, 1))
    sparks.setAttribute('drift', new T.Float32BufferAttribute(drift, 1))
    sparks.setAttribute('intensity', new T.Float32BufferAttribute(light, 1))
    sparks.setAttribute('radius', new T.Float32BufferAttribute(radius, 1))
    // Positions are relative to the joints. Bound the full range of motion.
    geo.boundingSphere = sparks.boundingSphere = new T.Sphere(v([0, 1.4, 0]), kind === 'druid' ? 4.1 : 2.9)
    return { geo, joints, pose, sparks }
  }

  const rigShader = `attribute float joint; uniform mat4 joints[${jointCount}];\n`
  function material(uniforms) {
    const skin = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
    skin.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader =
        rigShader +
        'attribute float glow; varying float magic;\n' +
        shader.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            'mat4 bone = joints[int(joint)]; vec3 objectNormal = mat3(bone) * normal;',
          )
          .replace('#include <begin_vertex>', 'vec3 transformed = (bone * vec4(position,1.)).xyz; magic = glow;')
      shader.fragmentShader =
        'varying float magic; uniform float power; uniform vec3 spell;\n' +
        shader.fragmentShader.replace(
          '#include <emissivemap_fragment>',
          `
          float edge = 1.0 - clamp(abs(dot(normal,normalize(vViewPosition))),0.0,1.0);
          totalEmissiveRadiance += vColor.rgb * (0.13 + magic * (1.0 + power * 1.25))
            + spell * edge * edge * (0.095 + power * 0.19);
        `,
        )
    }
    return skin
  }

  // Tiny halos for the eyes, crest and casting point share one transparent draw.
  function halo(uniforms) {
    return new T.ShaderMaterial({
      uniforms: { ...uniforms, scale: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader:
        rigShader +
        `
        attribute float radius, intensity, drift;
        uniform float power, scale, clock;
        varying float strength;
        void main(){
          vec3 pos = position;
          strength = intensity;
          if(drift != 0.){
            float phase = position.x*14. + position.z*23.;
            float t = fract(clock*(.63 + .11*sin(phase)) + phase);
            pos.y -= drift*t;
            pos.x += .13*sin(phase+4.*t);
            pos.z -= t*.42;
            strength *= 4.*t*(1.-t);
          }
          gl_Position = projectionMatrix * modelViewMatrix * joints[int(joint)] * vec4(pos,1.);
          float size = scale * length(modelMatrix[0].xyz) * projectionMatrix[1][1] / max(.05, gl_Position.w);
          gl_PointSize = min(320., radius * (1.+power*(drift == 0. ? .92 : .24)) * size);
          strength *= (1.+power*.45) * (1.-smoothstep(14.,42.,gl_Position.w));
        }
      `,
      fragmentShader: `
        uniform vec3 spell;
        varying float strength;
        void main(){
          float t = max(0.,1.0-2.*length(gl_PointCoord-.5));
          gl_FragColor = vec4(spell, strength*t*t*t);
          #include <colorspace_fragment>
        }
      `,
    })
  }
  const screenSize = new T.Vector2()
  window.makeCritter = (kind) => {
    if (!cache.has(kind)) cache.set(kind, build(kind))
    const { geo, joints, pose, sparks } = cache.get(kind)
    const root = new T.Group(),
      skeleton = new T.Group(),
      bones = {}
    const transforms = []
    for (const { key, offset, parent } of joints) {
      const node = new T.Object3D()
      bones[key] = node
      transforms.push(node.matrixWorld)
      node.position.copy(offset)
      ;(bones[parent] || skeleton).add(node)
    }
    while (transforms.length < jointCount) transforms.push(skeleton.matrix)
    const uniforms = {
      joints: { value: transforms },
      spell: { value: new T.Color(spells[kind]) },
      power: { value: 0 },
      clock: { value: 0 },
    }
    const skin = material(uniforms)
    const points = new T.Points(sparks, halo(uniforms))
    points.onBeforeRender = (renderer) => {
      points.material.uniforms.scale.value = renderer.getDrawingBufferSize(screenSize).y / 2
    }
    root.add(new T.Mesh(geo, skin), points)
    let last = 0,
      step = 0,
      move = 0,
      phase,
      tension = 0
    function animate(time, speed = 0, charge = 0, hurt = 0, seed = 0, action = 0, death = 0) {
      // The view pools complete creatures between encounters.
      if (seed !== phase || time < last) {
        phase = seed
        last = time
        step = 0
        move = speed
        tension = 0
      }
      const dt = Math.max(0, time - last)
      last = time
      move += (speed - move) * (1 - Math.exp(-dt * 16))
      step += dt * (0.52 + move * 0.48)
      // Draw back, spring forward in the first tenth of a second, then settle.
      const windup = smooth(Math.max(0, action * 5 - 4))
      const strike = (1 - windup) * smooth(Math.min(1, action * 1.32))
      const hit = sin(PI * (1 - hurt) ** 0.68) * hurt
      const fall = smooth(death),
        alive = 1 - fall
      if (death === 0) tension = smooth(charge) + windup
      const wind = tension * alive
      uniforms.power.value = wind + 0.62 * strike * alive + 0.42 * sin(PI * death)
      uniforms.clock.value = time + seed
      skin.emissive.setRGB(1, 0.74, 0.56).multiplyScalar(hurt ** 3 * 0.59 * alive)
      pose(bones, time + seed, move * alive, wind, hit, strike * alive, fall, step + seed)
      skeleton.rotation.z = Math.sign(sin(seed + 1)) * (0.093 * hit + 0.36 * fall)
      skeleton.position.z = -0.13 * hit - 0.27 * sin(PI * death)
      skeleton.updateMatrixWorld()
    }
    animate(0)
    return {
      root,
      animate,
      dispose() {
        skin.dispose()
        points.material.dispose()
      },
    }
  }

  // Two-link legs. Keep the planted hoof level with the ground as shoulders
  // rise and pitch. Front knees and hind hocks bend in opposite directions.
  function legs(rig, color, hip, width, length, radius, foot, mark) {
    const upper = hip * 0.53,
      lower = hip * 0.47
    const limbs = []
    for (const f of sides)
      for (const side of sides) {
        const x = width * side,
          z = length * f
        const id = 'leg' + limbs.length,
          knee = id + 'knee',
          ankle = id + 'ankle'
        const thigh = rig.part(id, [x, hip, z])
        const shin = rig.part(knee, [x, lower, z], id)
        const r = radius * (f > 0 ? 1 : 1.15)
        const paw = rig.part(ankle, [x, r * 0.53, z], knee)
        thigh.gem(color, [x, hip, z], [r * 1.26, r * 1.49, r * 1.5], 0, 0, 1)
        thigh.spine(color, [
          [x, hip, z, r * 1.27],
          [x, hip - upper * 0.58, z + f * r * 0.18, r],
          [x, lower, z, r * 0.59],
        ])
        thigh.thorn(color, [x, hip - upper * 0.41, z], [x, lower + 0.012, z - r * 1.33], r * 0.78)
        shin.gem(color, [x, lower, z], [r * 0.69, r * 0.85, r * 0.79])
        shin.spine(
          [color, ink, mark, ink],
          [
            [x, lower, z, r * 0.69],
            [x, lower * 0.62, z, r * 0.51],
            [x, lower * 0.45, z, r * 0.5],
            [x, lower * 0.36, z, r * 0.53],
            [x, r * 0.43, z, r * 0.52],
          ],
          [0, 0, 0.93, 0],
        )
        for (const j of sides) {
          paw.gem(foot, [x + j * r * 0.31, r * 0.49, z + r * 0.28], [r * 0.48, r * 0.57, r * 0.89])
          paw.thorn(ink, [x + j * r * 0.33, r * 0.59, z + r * 0.6], [x + j * r * 0.4, 0.02, z + r * 1.33], r * 0.24)
        }
        limbs.push({ id, knee, ankle, z, f, side, height: r * 0.53 })
      }
    return (bones, phase, stride, lift, reach, air, bound = false) => {
      const { body } = bones
      for (const { id, knee, ankle, z, f, side, height } of limbs) {
        const leg = bones[id]
        const beat = phase + (bound ? side * 0.37 + f * 1.5 : side * f * PI * 0.5)
        const swing = -sin(beat) * stride + f * reach
        const raise = Math.max(0, -cos(beat)) ** 2 * lift
        leg.position.y = body.position.y - z * sin(body.rotation.x) + side * width * sin(body.rotation.z)
        leg.position.z = body.position.z + z * cos(body.rotation.x)
        const down = Math.max(0.16, leg.position.y - height - raise - air)
        const range = Math.min(hip - height, Math.hypot(swing, down))
        const shin = lower - height
        const bend = Math.acos(
          Math.min(1, Math.max(-1, (range * range - upper * upper - shin * shin) / (2 * upper * shin))),
        )
        leg.rotation.x = f * Math.atan2(shin * sin(bend), upper + shin * cos(bend)) - Math.atan2(swing, down)
        bones[knee].rotation.x = -f * bend
        bones[ankle].rotation.x = f * bend - leg.rotation.x + raise * 1.32
      }
    }
  }

  function fox(rig) {
    const plum = 0x321f54,
      violet = 0x6945ac,
      lilac = 0xbc88ed,
      fire = 0xff3ea8,
      frost = 0xffdfef
    const body = rig.part('body', [0, 0.646, 0])
    body.spine(
      [plum, violet, plum, violet, lilac],
      [
        [0, 0.646, -0.59, 0],
        [0, 0.634, -0.363, 0.236, 0.259],
        [0, 0.648, -0.057, 0.165, 0.181],
        [0, 0.681, 0.305, 0.256, 0.294],
        [0, 0.84, 0.476, 0.205],
        [0, 0.93, 0.578, 0.122],
      ],
      0,
      9,
    )
    const trot = legs(rig, plum, 0.74, 0.164, 0.331, 0.102, lilac, fire)
    const head = rig.part('head', [0, 0.857, 0.443], 'body')
    head.gem(violet, [0, 0.944, 0.576], [0.303, 0.255, 0.291], 0, 0, 1)
    head.spine(
      [lilac, frost, frost],
      [
        [0, 0.891, 0.586, 0.249, 0.18],
        [0, 0.871, 0.727, 0.185, 0.141],
        [0, 0.81, 0.921, 0.078, 0.066],
        [0, 0.82, 0.96, 0],
      ],
      0.11,
      8,
    )
    head.gem(ink, [0, 0.837, 0.929], [0.071, 0.055, 0.059])
    head.gem(plum, [0, 0.751, 0.773], [0.123, 0.043, 0.156], 0, 0, 1, 0.09)
    head.gem(plum, [0, 1.084, 0.811], [0.078, 0.132, 0.04])
    head.gem(fire, [0, 1.088, 0.832], [0.04, 0.098, 0.031], 0, 1.14)
    for (const s of sides) {
      body.fold(
        frost,
        [0, 0.825, 0.629],
        [s * 0.238, 0.775, 0.548],
        [0, 0.411, 0.543],
        [0, 0.668, 0.616],
        [s * 0.102, 0.668, 0.611],
        0.14,
      )
      for (let i = 0; i < 4; i++) {
        body.thorn(
          [lilac, frost, lilac, violet][i],
          [s * 0.111, 0.816, 0.395],
          [s * (0.157 + i * 0.095), 0.342 + i * 0.128, 0.475 - i * 0.072],
          0.142,
        )
        head.thorn(
          [lilac, frost, violet, plum][i],
          [s * 0.147, 0.856 + 0.043 * i, 0.618],
          [s * (0.373 + 0.041 * i), 0.686 + 0.118 * i, 0.517 - 0.029 * i],
          0.112,
        )
      }
      head.thorn(white, [s * 0.077, 0.818, 0.847], [s * 0.061, 0.709, 0.857], 0.026)
      head.gem(ink, [s * 0.15, 0.967, 0.774], [0.155, 0.093, 0.063], s * 0.44, 0, 1, 0, s * 0.29)
      head.gem(fire, [s * 0.143, 0.967, 0.806], [0.123, 0.05, 0.05], s * 0.44, 1.55, 1, 0, s * 0.29)
      head.gem(white, [s * 0.128, 0.968, 0.859], [0.014, 0.039, 0.012], 0, 1.32)
      head.thorn(plum, [s * 0.123, 1.035, 0.774], [s * 0.373, 1.147, 0.591], 0.066)
      head.thorn(fire, [s * 0.225, 0.92, 0.715], [s * 0.342, 0.938, 0.658], 0.018, 0.83)
      rig.spark('head', [s * 0.141, 0.982, 0.882], 0.52, 0.71)
      const ear = rig.part(s < 0 ? 'left' : 'right', [s * 0.182, 1.076, 0.536], 'head')
      ear.spine(
        [plum, plum, ink],
        [
          [s * 0.176, 1, 0.514, 0.131],
          [s * 0.247, 1.189, 0.502, 0.15, 0.105],
          [s * 0.347, 1.37, 0.433, 0.081, 0.07],
          [s * 0.409, 1.563, 0.325, 0],
        ],
      )
      ear.fold(
        lilac,
        [s * 0.173, 1.094, 0.637],
        [s * 0.155, 1.25, 0.572],
        [s * 0.39, 1.502, 0.388],
        [s * 0.354, 1.188, 0.599],
        [s * 0.255, 1.184, 0.641],
        0.26,
      )
      ear.thorn(fire, [s * 0.247, 1.137, 0.625], [s * 0.342, 1.365, 0.499], 0.042, 0.83)
    }
    // Three flames, each with a separate root and trailing tip.
    for (let i = 0; i < 3; i++) {
      const s = i - 1
      const root = rig.part('brush' + i, [0, 0.646, -0.421], 'body')
      const y = s ? 0.798 : 1.164
      root.spine(
        [plum, violet, violet],
        [
          [0, 0.646, -0.428, 0.084],
          [s * 0.35, 0.583, -0.772, 0.123],
          [s * 0.617, y - 0.165, -1.038, 0.167],
          [s * 0.786, y, -1.145, 0.151],
        ],
      )
      const tip = rig.part('flame' + i, [s * 0.762, y, -1.145], 'brush' + i)
      tip.spine(
        [violet, 0xb24edc, fire, 0xff99dd, frost],
        [
          [s * 0.685, y - 0.093, -1.117, 0.166],
          [s * 0.84, y + 0.127, -1.232, 0.207],
          [s * 0.881, y + 0.331, -1.175, 0.181],
          [s * 0.827, y + 0.504, -1.04, 0.119],
          [s * 0.811, y + 0.64, -0.98, 0.071],
          [s * 0.958, y + 0.819, -1.056, 0],
        ],
        [0.05, 0.22, 0.77, 0.86, 0.89],
        7,
      )
      for (const j of sides) {
        tip.spine(
          [fire, 0xff9ddf],
          [
            [s * 0.839 + j * 0.11, y + 0.195, -1.161, 0.089],
            [s * 0.879 + j * 0.22, y + 0.371, -1.024, 0.063],
            [s * 0.899 + j * 0.213, y + 0.587, -1.06, 0],
          ],
          0.59,
        )
      }
      rig.spark('flame' + i, [s * 0.816, y + 0.533, -0.902], 1.02, 0.52)
      for (let j = 0; j < 5; j++) {
        rig.spark('flame' + i, [s * 0.841 + 0.18 * cos(j * 3), y + 0.455, -1.016 + j * 0.06], 0.109, 2.45, -0.559)
      }
    }
    return (bones, t, s, c, h, a, d, gait) => {
      const { body, head, left, right } = bones
      const beat = gait * 12.5,
        rise = s * (0.5 - 0.5 * cos(beat * 2)) * 0.082
      body.position.y = 0.642 + 0.014 * sin(t * 3.8) + rise - 0.143 * c + 0.166 * a - 0.427 * d
      body.position.z = -0.093 * c + 0.121 * a
      body.rotation.x = 0.095 * s * sin(beat) + 0.263 * c - 0.205 * h - 0.051 * a
      body.rotation.z = 0.052 * sin(t * 4.1) - 0.32 * d
      head.rotation.x = -0.098 - 0.063 * sin(t * 2.7) - 0.17 * c + 0.061 * a + 0.92 * d
      head.rotation.z = 0.114 * sin(t * 2) * (1 - s)
      left.rotation.z = 0.066 + 0.087 * sin(t * 3.5) + 0.54 * (c + d)
      right.rotation.z = -0.075 + 0.083 * cos(t * 5.2) - 0.54 * (c + d)
      left.rotation.x = right.rotation.x = -0.33 * s - 0.37 * a
      trot(bones, beat, 0.315 * s * (1 - a), 0.117 * s, 0.32 * a - 0.105 * c, 0.235 * a + rise, true)
      for (let i = 0; i < 3; i++) {
        const stream = bones['brush' + i].rotation,
          flame = bones['flame' + i].rotation
        stream.y = 0.132 * sin(t * 3.7 + i) + (i - 1) * (0.32 * s - 0.27 * c)
        stream.x = 0.099 * sin(t * 4.3 + i * 0.7) - 0.118 * s - 0.316 * a
        flame.z = 0.285 * sin(t * 3.7 + i - 0.93) + (i - 1) * (0.235 * c - d)
        flame.x = 0.227 * sin(t * 4.3 + i - 1.126) - 0.462 * (s + a) - 1.35 * d
      }
    }
  }

  function boar(rig) {
    const hide = 0x4a2623,
      iron = 0x312937,
      copper = 0xb05826,
      fire = 0xff5210,
      hot = 0xffb92d
    const body = rig.part('body', [0, 0.879, 0])
    body.gem(hide, [0, 0.899, -0.164], [0.535, 0.596, 0.842], 0, 0, 1)
    body.gem(iron, [0, 1.046, 0.313], [0.671, 0.649, 0.649], 0, 0, 1)
    body.spine(hide, [
      [0, 1.136, -0.837, 0.05],
      [0, 1.292, -1.087, 0.033],
      [0.164, 1.333, -1.102, 0],
    ])
    const trot = legs(rig, hide, 0.982, 0.34, 0.473, 0.18, iron, hot)
    const head = rig.part('head', [0, 1.09, 0.562], 'body')
    head.gem(hide, [0, 0.989, 0.743], [0.507, 0.493, 0.464], 0, 0, 1)
    head.spine(
      [hide, 0x783c2b, copper, 0x702d24],
      [
        [0, 1.117, 0.751, 0.37],
        [0, 0.969, 1.048, 0.279],
        [0, 0.859, 1.25, 0.211, 0.143],
        [0, 0.856, 1.34, 0.25, 0.15],
        [0, 0.856, 1.395, 0],
      ],
      0,
      10,
    )
    head.gem(iron, [0, 0.657, 1.055], [0.245, 0.144, 0.214], 0, 0, 1, -0.21)
    head.gem(ink, [0, 0.686, 1.141], [0.201, 0.061, 0.172])
    for (const s of sides) {
      // Overlapping burnished plates with a bright break between them.
      for (let j = 0; j < 5; j++) {
        const z = 0.537 - j * 0.267,
          y = 1.266 - 0.035 * j * j,
          x = 0.645 - j * 0.036
        const ridge = [s * x, y, z],
          peak = [s * (x + 0.089), y - 0.289, z - 0.156]
        body.fold(
          j % 2 ? 0x503337 : iron,
          [s * 0.081, y + 0.442, z],
          [s * x, y + 0.085, z - 0.314],
          peak,
          [s * (x - 0.152), y - 0.031, z + 0.182],
          ridge,
        )
        body.spine(
          [copper, fire, copper],
          [
            [s * 0.071, y + 0.441, z, 0.012],
            [s * (x - 0.141), y + 0.242, z + 0.048, 0.041],
            [s * (x + 0.022), y + 0.01, z + 0.03, 0.035],
            [...peak, 0],
          ],
          [0.11, 0.72, 0.1],
        )
        body.thorn(iron, ridge, [s * (x + 0.233), y + 0.272, z - 0.223], 0.152)
        body.thorn(
          copper,
          [s * (x + 0.11), y + 0.125, z - 0.103],
          [s * (x + 0.241), y + 0.291, z - 0.227],
          0.088,
          0.22,
        )
      }
      head.thorn(hide, [s * 0.341, 1.273, 0.731], [s * 0.741, 1.522, 0.566], 0.163)
      head.thorn(copper, [s * 0.368, 1.282, 0.812], [s * 0.677, 1.473, 0.677], 0.089)
      head.gem(ink, [s * 0.101, 0.864, 1.367], [0.055, 0.079, 0.048], s * -0.28)
      head.gem(fire, [s * 0.101, 0.86, 1.402], [0.027, 0.047, 0.014], s * -0.28, 1)
      head.gem(ink, [s * 0.261, 1.113, 1.073], [0.179, 0.117, 0.098], s * 0.36, 0, 1)
      head.gem(fire, [s * 0.256, 1.116, 1.106], [0.145, 0.081, 0.084], s * 0.36, 1.34)
      head.gem(hot, [s * 0.247, 1.115, 1.157], [0.093, 0.046, 0.047], s * 0.36, 1.61)
      rig.spark('head', [s * 0.249, 1.117, 1.204], 0.628, 0.85)
      rig.spark('head', [s * 0.122, 0.853, 1.427], 0.497, 0.39)
      head.fold(
        iron,
        [0, 1.025, 1.24],
        [s * 0.286, 1.184, 1.168],
        [s * 0.596, 1.363, 0.859],
        [0, 1.567, 0.816],
        [s * 0.159, 1.324, 1.131],
      )
      head.spine(
        copper,
        [
          [0, 1.058, 1.241, 0.033],
          [s * 0.293, 1.205, 1.178, 0.031],
          [s * 0.603, 1.358, 0.863, 0],
        ],
        0.23,
      )
      for (let i = 0; i < 3; i++) {
        head.thorn(
          i % 2 ? copper : hide,
          [s * 0.334, 0.847 + i * 0.083, 0.908],
          [s * (0.454 + i * 0.072), 0.441 + i * 0.193, 0.749],
          0.124,
        )
        head.gem(brass, [s * (0.138 + i * 0.093), 1.291 + i * 0.023, 1.145 - i * 0.074], [0.033, 0.034, 0.031])
      }
      head.spine(
        [copper, brass, 0xeecc8c, white, white],
        [
          [s * 0.156, 0.704, 1.071, 0.125],
          [s * 0.266, 0.728, 1.19, 0.112],
          [s * 0.35, 0.764, 1.244, 0.104],
          [s * 0.518, 0.862, 1.27, 0.087],
          [s * 0.623, 1.039, 1.238, 0.048],
          [s * 0.634, 1.252, 1.181, 0],
        ],
        0.13,
        8,
      )
      head.thorn(0xe4bf8b, [s * 0.373, 0.859, 1.032], [s * 0.533, 1.08, 1.101], 0.078)
    }
    const mane = rig.part('mane', [0, 1.423, 0.284], 'body')
    for (let i = 0; i < 9; i++) {
      const z = 0.689 - i * 0.164,
        y = 1.597 - 0.012 * (i - 2) ** 2
      mane.spine(
        [iron, fire, hot],
        [
          [0, y - 0.244, z, 0.231],
          [0, y + 0.075, z - 0.016, 0.151],
          [0, y + 0.185, z - 0.097, 0.083],
          [0.061 * sin(i * 3.8), y + 0.359, z - 0.291, 0],
        ],
        [0.03, 0.67, 1],
      )
      rig.spark('mane', [0.227 * sin(i * 4.7), y + 0.11, z], 0.149, 2.58, -0.581)
    }
    head.gem(copper, [0, 1.31, 1.124], [0.122, 0.224, 0.087], 0, 0.15, 0, -0.614)
    head.gem(fire, [0, 1.308, 1.174], [0.061, 0.156, 0.059], 0, 1.16, 0, -0.614)
    return (bones, t, s, c, h, a, d, gait) => {
      const { body, head, mane } = bones
      const beat = gait * 9.8
      body.position.y = 0.872 + 0.019 * sin(t * 3) + 0.051 * s * cos(beat * 2) - 0.144 * c - 0.509 * d
      body.position.z = -0.145 * c + 0.138 * a
      body.rotation.x = 0.063 * s * sin(beat) + 0.112 * c - 0.098 * h + 0.084 * a
      body.rotation.z = 0.074 * s * cos(beat) - 0.252 * d
      head.rotation.x = 0.026 * sin(t * 3) - 0.21 * h + 0.218 * c + a * (0.26 - 0.49 * (1 - a)) + 0.511 * d
      head.rotation.y = 0.071 * sin(t * 2.8) + 0.124 * c * sin(t * 25)
      mane.rotation.x = 0.091 * sin(beat * 2 - 0.46) + 0.234 * c - 0.172 * a
      trot(bones, beat, 0.374 * s, 0.17 * s, 0.091 * c, 0)
    }
  }

  function moth(rig) {
    const jade = 0x156c63,
      deep = 0x103538,
      mint = 0x70ffbc,
      gold = 0xffc867,
      pearl = 0xf2ffe1
    const body = rig.part('body', [0, 2, 0])
    body.spine(
      [jade, deep, brass, deep, jade, deep, gold],
      [
        [0, 2.237, 0.045, 0.092],
        [0, 2.145, 0.062, 0.217],
        [0, 1.913, 0, 0.181],
        [0, 1.85, -0.024, 0.143],
        [0, 1.729, -0.104, 0.139],
        [0, 1.544, -0.206, 0.089],
        [0, 1.418, -0.282, 0.059],
        [0, 1.286, -0.311, 0],
      ],
      [0.07, 0.04, 0.5, 0, 0.03, 0, 0.63],
      9,
    )
    const head = rig.part('head', [0, 2.13, 0.128], 'body')
    head.gem(deep, [0, 2.197, 0.181], [0.233, 0.207, 0.201], 0, 0, 1)
    head.gem(gold, [0, 2.242, 0.364], [0.049, 0.133, 0.037], 0, 0.74)
    body.gem(brass, [0, 1.974, 0.207], [0.128, 0.191, 0.073], 0, 0.25)
    body.gem(mint, [0, 1.974, 0.247], [0.081, 0.132, 0.072], 0, 1.35)
    rig.spark('body', [0, 1.969, 0.336], 0.875, 0.72)
    for (const s of sides) {
      head.gem(mint, [s * 0.134, 2.195, 0.321], [0.09, 0.097, 0.058], s * 0.39, 0.91, 1)
      head.gem(ink, [s * 0.134, 2.195, 0.376], [0.028, 0.065, 0.015], s * 0.3)
      rig.spark('head', [s * 0.133, 2.203, 0.404], 0.435, 0.51)
      head.spine(
        [deep, brass, gold],
        [
          [s * 0.104, 2.293, 0.203, 0.033],
          [s * 0.147, 2.523, 0.22, 0.025],
          [s * 0.366, 2.748, 0.194, 0.018],
          [s * 0.567, 2.799, 0.153, 0],
        ],
        0.43,
      )
      for (let i = 0; i < 6; i++) {
        head.thorn(
          i % 2 ? brass : gold,
          [s * (0.157 + i * 0.046), 2.525 + i * 0.045, 0.217],
          [s * (0.148 + i * 0.063), 2.677 + i * 0.038, 0.126],
          0.021,
          0.41,
        )
        head.thorn(
          i % 2 ? pearl : mint,
          [s * 0.067, 2.119, 0.136],
          [s * (0.119 + i * 0.052), 1.845 + i * 0.077, 0.219 - 0.031 * i],
          0.083,
          0.17,
        )
      }
      for (let i = 0; i < 3; i++) {
        body.spine(
          [deep, brass, gold],
          [
            [s * 0.114, 2.087 - i * 0.114, 0.008, 0.033],
            [s * (0.357 - i * 0.06), 1.968 - 0.131 * i, 0.164, 0.026],
            [s * (0.448 - i * 0.106), 1.826 - i * 0.172, 0.312, 0.019],
            [s * (0.395 - i * 0.094), 1.735 - i * 0.151, 0.436, 0],
          ],
          0.16,
          5,
        )
      }
      // Scalloped silk panels sharing a sweep of inlaid gold along their edge.
      function fan(key, y, z, outline, eyeX, eyeY, size) {
        const wing = rig.part(key, [s * 0.134, y, z], 'body')
        const root = [s * 0.093, y, z]
        const point = ([x, h], t, depth) => [s * (0.093 + t * (x - 0.093)), y + h * t, z + depth]
        for (let i = 1; i < outline.length; i++) {
          const a = outline[i - 1],
            b = outline[i]
          const u = point(a, 0.69, -0.078),
            w = point(b, 0.69, -0.078)
          const tip = point(a, 1, -0.173),
            next = point(b, 1, -0.173)
          wing.face(i % 2 ? 0x2cab85 : jade, root, u, w, 0.37)
          wing.face(i % 2 ? 0x72e49f : 0x48cb9f, u, w, tip, 0.39)
          wing.face(i % 2 ? jade : 0x237966, tip, w, next, 0.28)
          wing.spine(
            [deep, i % 2 ? brass : deep],
            [
              [...root, 0.016],
              [...u, 0.013],
              [...tip, 0.011],
            ],
            0.13,
            4,
          )
          wing.spine(
            deep,
            [
              [...tip, 0.042],
              [...next, 0.039],
            ],
            0.03,
            5,
          )
          wing.spine(
            gold,
            [
              [...point(a, 0.946, -0.124), 0.012],
              [...point(b, 0.946, -0.124), 0.011],
            ],
            0.45,
            4,
          )
          wing.gem(pearl, point(a, 0.856, -0.112), [0.034, 0.031, 0.023], 0, 0.68)
          rig.spark(key, point(a, 0.868, -0.126), 0.159, 2.32, 1.275)
          rig.spark(key, point(b, 0.595, -0.121), 0.136, 2.01, 0.993)
        }
        for (const [c, r, depth, glow] of [
          [deep, 1, 0, 0],
          [gold, 0.832, 0.016, 0.48],
          [deep, 0.721, 0.033, 0],
          [mint, 0.404, 0.055, 0.9],
          [pearl, 0.205, 0.073, 1.13],
        ]) {
          wing.gem(
            c,
            [s * eyeX, eyeY, z - 0.038 + depth],
            [size * r, size * 0.759 * r, 0.045],
            s * 0.512,
            glow,
            r > 0.5 ? 1 : 0,
          )
        }
        rig.spark(key, [s * eyeX, eyeY, z + 0.111], size * 3, 0.63)
        return wing
      }
      fan(
        s < 0 ? 'left' : 'right',
        2.069,
        0,
        [
          [0.456, 0.611],
          [0.789, 0.847],
          [1.209, 1.038],
          [1.581, 1.087],
          [1.469, 0.792],
          [1.502, 0.649],
          [1.343, 0.497],
          [1.357, 0.306],
          [1.149, 0.24],
          [1.106, 0.074],
          [0.819, 0.011],
        ],
        0.936,
        2.596,
        0.282,
      )
      const lower = fan(
        s < 0 ? 'backL' : 'backR',
        1.962,
        -0.147,
        [
          [0.862, 0.254],
          [1.19, 0.118],
          [1.243, -0.141],
          [1.102, -0.248],
          [1.168, -0.391],
          [0.953, -0.43],
          [0.871, -0.634],
          [0.637, -0.569],
          [0.522, -0.654],
          [0.343, -0.429],
        ],
        0.773,
        1.719,
        0.173,
      )
      lower.spine(
        [deep, jade, mint, gold],
        [
          [s * 0.686, 1.684, -0.386, 0.114, 0.052],
          [s * 0.821, 1.307, -0.372, 0.067, 0.045],
          [s * 0.791, 1.049, -0.398, 0.041, 0.037],
          [s * 0.914, 0.828, -0.517, 0.077, 0.029],
          [s * 1.112, 0.759, -0.549, 0],
        ],
        [0.04, 0.11, 0.39, 0.6],
      )
    }
    return ({ body, head, left, right, backL, backR }, t, s, c, h, a, d) => {
      const beat = t * 10.1 + 0.407 * sin(t * 3.13)
      body.position.y = 2 + 0.122 * sin(t * 2.9) + 0.048 * sin(beat - 0.7) + c * 0.232 - a * 0.15 - d * 1.46
      body.rotation.x = 0.176 * s - 0.181 * h + 0.161 * a - 0.087 * c + 0.73 * d
      body.rotation.z = 0.147 * sin(t * 2.39) + 1.037 * d
      body.rotation.y = 0.12 * sin(t * 3.167) + 1.38 * d
      head.rotation.z = -body.rotation.z * 0.44
      head.rotation.x = 0.147 + 0.111 * sin(t * 4) - 0.293 * c + 0.296 * a
      const sweep = 0.347 + (0.677 - 0.418 * c) * sin(beat) + a * 0.628 + 1.189 * d
      right.rotation.y = sweep
      left.rotation.y = -sweep
      right.rotation.z = 0.226 * cos(beat) + c * 0.173 - 0.224 * a
      left.rotation.z = -right.rotation.z
      backR.rotation.y = 0.253 + 0.537 * sin(beat - 0.792) + 0.502 * a + d
      backL.rotation.y = -backR.rotation.y
      backR.rotation.z = 0.124 * cos(beat - 0.603) - 0.183 * c + 0.259 * a
      backL.rotation.z = -backR.rotation.z
    }
  }

  function animalFace(rig, head, frost) {
    const glow = frost ? 0x079dff : 0xff4116
    const gem = frost ? 0x68eaff : 0xffbe38
    const fur = frost ? 0xe7fbff : 0xdaa27e
    const brow = frost ? 0x183365 : 0x4d1825
    const y = frost ? 0.89 : 0.77,
      z = frost ? 0.43 : 0.52
    for (const s of sides) {
      head.gem(ink, [s * 0.137, y, z], [0.142, 0.107, 0.079], s * 0.34)
      head.gem(glow, [s * 0.139, y, z + 0.031], [0.122, 0.086, 0.073], s * 0.38, 1.35)
      head.gem(gem, [s * 0.138, y, z + 0.072], [0.091, 0.055, 0.046], s * 0.34, 1.5)
      head.gem(ink, [s * 0.133, y, z + 0.116], [0.017, 0.047, 0.013])
      head.gem(white, [s * 0.122, y + 0.021, z + 0.13], [0.011, 0.013, 0.01], 0, 1.35)
      rig.spark('head', [s * 0.14, y, z + 0.125], 0.51, 0.67)
      head.fold(
        brow,
        [s * 0.008, y + 0.015, z + 0.097],
        [s * 0.188, y + 0.097, z + 0.081],
        [s * 0.32, y + 0.192, z - 0.06],
        [s * 0.115, y + 0.16, z + 0.035],
        [s * 0.069, y + 0.106, z + 0.119],
      )
      head.gem(fur, [s * 0.061, y - 0.108, z + 0.05], [0.096, 0.076, 0.095], s * 0.22, 0, 1)
      head.thorn(white, [s * 0.058, y - 0.142, z + 0.107], [s * 0.047, y - 0.231, z + 0.122], 0.023)
      for (let j = 0; j < 2; j++) {
        head.thorn(
          fur,
          [s * 0.104, y - 0.095 + j * 0.024, z + 0.11],
          [s * (0.33 + j * 0.045), y - 0.115 + j * 0.078, z + 0.103],
          0.006,
        )
      }
    }
    head.gem(ink, [0, y - 0.062, z + 0.14], [0.067, 0.042, 0.042])
    head.gem(glow, [0, y + 0.142, z + 0.09], [0.04, 0.086, 0.035], 0, 1)
    head.gem(gem, [0, y + 0.147, z + 0.116], [0.021, 0.057, 0.014], 0, 1.8)
    rig.spark('head', [0, y + 0.152, z + 0.13], 0.37, 0.6)
    rig.spark('head', [0, y - 0.168, z + 0.165], 0.5, 0.24)
  }

  function hare(rig) {
    const ash = 0x211c29,
      coal = 0x40252d,
      rust = 0x8e3724,
      red = 0xff3913,
      hot = 0xff9a22
    const body = rig.part('body', [0, 0.36, 0])
    body.gem(ash, [0, 0.385, -0.082], [0.36, 0.34, 0.482], 0, 0, 1)
    body.gem(coal, [0, 0.477, 0.12], [0.29, 0.34, 0.294], 0, 0, 1)
    body.gem(0x9a5837, [0, 0.418, 0.269], [0.181, 0.218, 0.193], 0, 0, 1)
    body.gem(red, [0, 0.381, 0.449], [0.049, 0.101, 0.032], 0, 1.45)
    body.gem(hot, [0, 0.395, 0.473], [0.024, 0.065, 0.019], 0, 1.32)
    body.gem(rust, [0, 0.465, -0.545], [0.19, 0.176, 0.18], 0, 0.15, 1)
    body.spine(
      [red, hot],
      [
        [0, 0.44, -0.58, 0.103],
        [0, 0.591, -0.657, 0.098],
        [0.048, 0.81, -0.626, 0],
      ],
      1.3,
    )
    const head = rig.part('head', [0, 0.621, 0.222], 'body')
    head.gem(ash, [0, 0.77, 0.312], [0.316, 0.289, 0.302], 0, 0, 1)
    head.gem(rust, [0, 0.86, 0.297], [0.269, 0.224, 0.24], 0, 0, 1)
    for (const s of sides) {
      const rear = rig.part(s < 0 ? 'hipL' : 'hipR', [s * 0.264, 0.336, -0.127], 'body')
      const front = rig.part(s < 0 ? 'pawL' : 'pawR', [s * 0.136, 0.378, 0.253], 'body')
      rear.gem(coal, [s * 0.276, 0.287, -0.165], [0.174, 0.282, 0.299], s * -0.17, 0, 1)
      rear.gem(ash, [s * 0.267, 0.093, 0.062], [0.144, 0.101, 0.242], 0, 0, 1)
      front.gem(ash, [s * 0.128, 0.241, 0.287], [0.107, 0.197, 0.082], s * 0.125, 0, 1)
      front.gem(coal, [s * 0.137, 0.094, 0.36], [0.108, 0.082, 0.14], 0, 0, 1)
      body.spine(
        red,
        [
          [s * 0.244, 0.512, 0.265, 0.014],
          [s * 0.165, 0.449, 0.345, 0.013],
          [s * 0.194, 0.354, 0.301, 0.009],
          [s * 0.271, 0.28, 0.234, 0],
        ],
        1.21,
        4,
      )
      rear.spine(
        red,
        [
          [s * 0.34, 0.341, 0.088, 0.012],
          [s * 0.384, 0.404, -0.025, 0.016],
          [s * 0.424, 0.348, -0.102, 0.015],
          [s * 0.438, 0.253, -0.21, 0],
        ],
        1.26,
        4,
      )
      rear.spine(
        hot,
        [
          [s * 0.423, 0.388, -0.102, 0.011],
          [s * 0.408, 0.424, -0.181, 0.008],
          [s * 0.42, 0.365, -0.305, 0],
        ],
        1.12,
        4,
      )
      for (let i = -1; i <= 1; i++) {
        front.thorn(0xe4c090, [s * 0.136 + i * 0.051, 0.089, 0.455], [s * 0.14 + i * 0.053, 0.052, 0.517], 0.024)
        body.thorn(
          i ? rust : 0xdda06c,
          [s * 0.089, 0.516, 0.334],
          [s * (0.217 + i * 0.077), 0.203 + i * 0.066, 0.347 - i * 0.028],
          0.079,
        )
      }
      for (let i = 0; i < 3; i++) {
        rear.thorn(
          i ? rust : red,
          [s * 0.321, 0.318 + i * 0.068, -0.099],
          [s * 0.459, 0.417 + i * 0.072, -0.293],
          0.062,
          i ? 0 : 0.8,
        )
        head.thorn(
          [0xfeb069, 0xb73820, 0x672031][i],
          [s * 0.2, 0.689 + i * 0.057, 0.374],
          [s * (0.376 + i * 0.032), 0.59 + i * 0.119, 0.354],
          0.095,
        )
      }
      head.gem(red, [s * 0.28, 0.759, 0.47], [0.118, 0.017, 0.024], s * 0.522, 0.97)
      head.thorn(ash, [s * 0.199, 0.898, 0.303], [s * 0.405, 1.02, 0.261], 0.114)
      const ear = rig.part(s < 0 ? 'left' : 'right', [s * 0.132, 0.937, 0.265], 'head')
      ear.spine(
        [ash, coal, ash],
        [
          [s * 0.122, 0.886, 0.245, 0.066],
          [s * 0.204, 1.13, 0.221, 0.127, 0.071],
          [s * 0.281, 1.417, 0.181, 0.091, 0.052],
          [s * 0.344, 1.627, 0.098, 0],
        ],
        0,
        7,
      )
      ear.fold(
        red,
        [s * 0.139, 0.995, 0.326],
        [s * 0.124, 1.207, 0.267],
        [s * 0.34, 1.583, 0.139],
        [s * 0.307, 1.263, 0.242],
        [s * 0.233, 1.29, 0.303],
        1.22,
      )
      ear.fold(
        hot,
        [s * 0.149, 1.006, 0.335],
        [s * 0.18, 1.184, 0.312],
        [s * 0.31, 1.493, 0.19],
        [s * 0.268, 1.286, 0.29],
        [s * 0.22, 1.25, 0.331],
        1.6,
      )
      ear.thorn(coal, [s * 0.28, 1.25, 0.209], [s * 0.42, 1.469, 0.136], 0.067)
      ear.gem(brass, [s * 0.153, 0.993, 0.266], [0.108, 0.043, 0.09], -s * 0.293, 0.26)
      for (let i = 0; i < 4; i++) {
        rig.spark(
          s < 0 ? 'left' : 'right',
          [s * (0.22 + 0.022 * i), 1.25 + 0.072 * i, 0.315],
          0.09 + 0.018 * sin(i * 3.6),
          2.11,
          -0.438,
        )
      }
    }
    animalFace(rig, head, false)
    return ({ body, head, left, right, hipL, hipR, pawL, pawR }, t, s, c, h, a, d, gait) => {
      const beat = gait * 13.7
      const jump = (0.5 - 0.5 * cos(beat)) ** 1.35 * s
      const compress = Math.max(0, cos(beat)) * s
      body.position.y =
        0.362 + 0.01 * sin(t * 4) + 0.243 * jump - 0.034 * compress - 0.082 * c + 0.148 * a - 0.173 * d
      body.rotation.x = -0.165 * s * sin(beat) + 0.136 * c - 0.217 * h - 0.258 * a + 0.631 * d
      body.rotation.z = 0.029 * sin(t * 6) + 0.733 * d
      head.rotation.x = -0.092 - 0.05 * sin(t * 3) - 0.27 * c - 0.13 * h + 0.199 * a + 0.44 * d
      head.rotation.z = 0.079 * sin(t * 2.7)
      left.rotation.z = 0.045 + 0.127 * sin(t * 3.1) + 0.52 * c + 0.77 * d
      right.rotation.z = -0.04 + 0.085 * sin(t * 4) - 0.52 * c - 0.35 * d
      left.rotation.x = -0.214 * s * sin(beat - 0.47) - 0.294 * c + 0.206 * a - 1.17 * d
      right.rotation.x = left.rotation.x + 0.23 * Math.max(0, sin(t * 4.77)) ** 12
      hipL.rotation.x = hipR.rotation.x = 0.98 * jump - 0.2 * compress - 0.29 * c + 0.5 * a
      hipL.position.y = hipR.position.y = -0.024 + 0.031 * c
      pawL.rotation.x = -0.871 * jump + 0.268 * s * sin(beat) - 0.672 * c - 1.16 * a
      pawR.rotation.x = pawL.rotation.x + 0.247 * jump
      pawR.rotation.z = 0.36 * (c + a)
      pawL.rotation.z = -pawR.rotation.z
    }
  }

  function squirrel(rig) {
    const teal = 0x1870a1,
      navy = 0x193254,
      sky = 0x4ab3d7,
      cold = 0x37edff,
      frost = 0xcef9ff
    const body = rig.part('body', [0, 0.36, 0])
    body.gem(navy, [0, 0.36, -0.082], [0.293, 0.33, 0.352], 0, 0, 1)
    body.gem(teal, [0, 0.549, 0.067], [0.262, 0.327, 0.265], 0, 0, 1, -0.28)
    body.gem(frost, [0, 0.485, 0.201], [0.182, 0.296, 0.14], 0, 0, 1, -0.31)
    const head = rig.part('head', [0, 0.704, 0.174], 'body')
    head.gem(navy, [0, 0.888, 0.235], [0.318, 0.275, 0.27], 0, 0, 1)
    head.gem(teal, [0, 1.005, 0.217], [0.284, 0.218, 0.204], 0, 0, 1)
    for (const s of sides) {
      const paw = rig.part(s < 0 ? 'pawL' : 'pawR', [s * 0.21, 0.669, 0.117], 'body')
      const hip = rig.part(s < 0 ? 'hipL' : 'hipR', [s * 0.224, 0.319, -0.093], 'body')
      hip.gem(teal, [s * 0.235, 0.284, -0.055], [0.14, 0.245, 0.26], s * -0.16, 0, 1)
      hip.gem(navy, [s * 0.209, 0.079, 0.049], [0.135, 0.083, 0.251], 0, 0, 1)
      paw.spine(
        [navy, teal, navy],
        [
          [s * 0.21, 0.707, 0.117, 0.086],
          [s * 0.219, 0.461, 0.219, 0.08],
          [s * 0.117, 0.47, 0.334, 0.071],
          [s * 0.086, 0.384, 0.365, 0],
        ],
      )
      for (let j = 0; j < 3; j++) {
        paw.thorn(
          cold,
          [s * 0.21, 0.633 - j * 0.06, 0.135],
          [s * (0.344 - j * 0.025), 0.745 - j * 0.1, 0.16],
          0.051,
          0.65,
        )
        paw.thorn(frost, [s * (0.119 + j * 0.027), 0.461, 0.33], [s * (0.069 + j * 0.025), 0.394, 0.419], 0.022)
        hip.thorn(frost, [s * (0.159 + j * 0.052), 0.099, 0.207], [s * (0.14 + j * 0.061), 0.046, 0.306], 0.023)
        head.thorn(
          j === 1 ? sky : frost,
          [s * 0.204, 0.793 + j * 0.048, 0.284],
          [s * (0.344 + j * 0.029), 0.71 + j * 0.114, 0.259],
          0.089,
        )
      }
      head.gem(navy, [s * 0.198, 1.09, 0.169], [0.11, 0.163, 0.096], -s * 0.4, 0, 1)
      head.gem(cold, [s * 0.204, 1.121, 0.202], [0.072, 0.106, 0.064], -s * 0.4, 0.65)
      head.thorn(navy, [s * 0.218, 1.114, 0.159], [s * 0.32, 1.338, 0.12], 0.086)
      head.thorn(sky, [s * 0.241, 1.11, 0.149], [s * 0.37, 1.266, 0.106], 0.063)
      head.thorn(cold, [s * 0.055, 1.109, 0.261], [s * 0.14, 1.313, 0.236], 0.064, 0.7)
    }
    animalFace(rig, head, true)
    const tail = rig.part('tail', [0, 0.3, -0.228], 'body')
    const curl = [
      [0, 0.22, -0.206, 0.095],
      [0.126, 0.285, -0.494, 0.154],
      [0.323, 0.523, -0.634, 0.198],
      [0.461, 0.875, -0.678, 0.243],
      [0.452, 1.196, -0.678, 0.284],
      [0.282, 1.426, -0.651, 0.253],
      [0.03, 1.504, -0.619, 0.191],
      [-0.188, 1.434, -0.569, 0.154],
      [-0.248, 1.301, -0.548, 0.122],
      [-0.157, 1.224, -0.53, 0.088],
      [-0.066, 1.281, -0.52, 0],
    ]
    tail.spine([navy, navy, teal, teal], curl.slice(0, 5), 0, 9)
    const tuft = rig.part('tuft', [0.452, 1.196, -0.678], 'tail')
    tuft.gem(teal, [0.452, 1.196, -0.678], [0.292, 0.279, 0.281], 0, 0, 1)
    tuft.spine([teal, sky, sky, frost, frost, cold], curl.slice(4), [0.03, 0.18, 0.27, 0.39, 0.61, 1.3], 9)
    for (let i = 0; i < 9; i++) {
      rig.spark(
        'tuft',
        [0.19 + 0.41 * cos(i * 3.79), 1.61 + 0.139 * sin(i * 3.79), -0.49 + 0.38 * sin(i * 1.9)],
        0.106,
        2.01,
        0.469,
      )
    }
    for (let i = 2; i < 8; i++) {
      const plume = i > 3 ? tuft : tail
      const [x, y, z, r] = curl[i]
      const a = i * 0.44 - 1.09
      const x2 = x + cos(a) * r * 1.52,
        y2 = y + sin(a) * r * 1.52
      plume.thorn(
        i > 4 ? frost : sky,
        [x + 0.06 * cos(a), y + 0.06 * sin(a), z + 0.04],
        [x2, y2, z + 0.02],
        r * 0.73,
        0.13,
      )
      plume.thorn(cold, [x + 0.09 * cos(a), y + 0.09 * sin(a), z + 0.12], [x2, y2, z + 0.14], r * 0.42, 0.85)
      plume.thorn(sky, [x, y, z - 0.084], [x2, y2, z - 0.24], r * 0.58, 0.15)
    }
    const shard = rig.part('shard', [0, 0.47, 0.385], 'body')
    shard.gem(0x186cbb, [0, 0.47, 0.385], [0.113, 0.159, 0.107], 0, 0.41)
    shard.gem(cold, [0, 0.47, 0.427], [0.076, 0.126, 0.083], 0, 0.96)
    rig.spark('shard', [0, 0.482, 0.508], 0.447, 0.69)
    return ({ body, head, tail, tuft, pawL, pawR, hipL, hipR, shard }, t, s, c, h, a, d, gait) => {
      const beat = gait * 15.6,
        bounce = s * (0.5 - 0.5 * cos(beat * 2))
      body.position.y = 0.36 + 0.013 * sin(t * 4.8) + 0.072 * bounce - 0.056 * c + 0.106 * a - 0.111 * d
      body.rotation.x = 0.17 * s - 0.097 * bounce - 0.184 * c - 0.218 * h + 0.287 * a - 1.29 * d
      body.rotation.z = 0.099 * sin(beat) * s + 0.391 * d
      head.rotation.x = -0.09 - 0.044 * sin(t * 3) + 0.108 * c - 0.11 * h - 0.129 * a
      head.rotation.z = 0.122 * sin(t * 3.1) - 0.115 * c
      tail.rotation.x = -0.133 + 0.133 * sin(t * 5) - 0.334 * s + 0.301 * c - 0.54 * a
      tail.rotation.z = 0.171 * sin(t * 3.7) - 0.271 - c * 0.207 - d
      tuft.rotation.z = 0.217 * sin(t * 3.7 - 1.4) + 0.111 * s * sin(beat) + c * 0.361
      tuft.rotation.y = 0.244 * sin(t * 2.24) + 0.381 * c
      hipL.rotation.x = 0.53 * s * sin(beat) - 0.211 * c
      hipR.rotation.x = -0.53 * s * sin(beat) - 0.211 * c
      // Draw the planted paw under the haunch as it rocks forward.
      hipL.position.y = -0.041 + 0.038 * s + 0.114 * Math.max(0, hipL.rotation.x)
      hipR.position.y = -0.041 + 0.038 * s + 0.114 * Math.max(0, hipR.rotation.x)
      pawL.rotation.z = -0.632 * c - 1.273 * a - 0.113 * sin(t * 4)
      pawR.rotation.z = -pawL.rotation.z
      pawL.rotation.x = -0.43 * c - 0.967 * a + 0.341 * s * sin(beat)
      pawR.rotation.x = -0.43 * c - 0.967 * a - 0.341 * s * sin(beat)
      shard.position.y = 0.11 + 0.073 * c + 0.016 * sin(t * 5)
      shard.position.z = 0.391 + 0.118 * c + 0.226 * a
      shard.rotation.y = t * 3.6
    }
  }

  function owl(rig) {
    const black = 0x221836,
      purple = 0x502e7e,
      violet = 0xbf47ff,
      pale = 0xffc7ff
    const body = rig.part('body', [0, 2.25, 0])
    body.gem(black, [0, 2.218, -0.122], [0.367, 0.451, 0.463], 0, 0, 1, 0.34)
    body.gem(purple, [0, 2.208, 0.081], [0.339, 0.396, 0.251], 0, 0, 1)
    const head = rig.part('head', [0, 2.356, 0.132], 'body')
    head.gem(black, [0, 2.433, 0.233], [0.416, 0.339, 0.33], 0, 0, 1)
    const tail = rig.part('tail', [0, 2.087, -0.307], 'body')
    for (let j = -2; j <= 2; j++) {
      tail.spine(
        [purple, 0x9560d2],
        [
          [j * 0.057, 2.113, -0.292, 0.063],
          [j * 0.133, 1.933, -0.606, 0.104, 0.057],
          [j * 0.185, 1.739 + Math.abs(j) * 0.048, -0.893, 0],
        ],
        0.04,
      )
    }
    for (const s of sides) {
      const talon = rig.part(s < 0 ? 'footL' : 'footR', [s * 0.136, 2.022, -0.023], 'body')
      talon.gem(brass, [s * 0.136, 1.949, 0.024], [0.085, 0.106, 0.106])
      for (let i = 0; i < 3; i++) {
        talon.spine(0xe4c091, [
          [s * (0.051 + i * 0.071), 1.96, 0.041, 0.046],
          [s * (0.07 + i * 0.071), 1.878, 0.16, 0.03],
          [s * (0.077 + i * 0.071), 1.799, 0.155, 0],
        ])
      }
      for (let i = 0; i < 3; i++) {
        body.thorn(
          i === 1 ? violet : 0xaa85d0,
          [s * 0.15, 2.247 - 0.105 * i, 0.246],
          [0, 2.117 - 0.093 * i, 0.352 - i * 0.033],
          0.066,
          i === 1 ? 0.75 : 0,
        )
      }
      head.thorn(black, [s * 0.237, 2.544, 0.221], [s * 0.547, 2.91, 0.068], 0.151)
      head.thorn(violet, [s * 0.26, 2.61, 0.274], [s * 0.54, 2.881, 0.108], 0.088, 0.73)
      head.gem(0x9162bb, [s * 0.176, 2.437, 0.42], [0.226, 0.215, 0.132], s * 0.34, 0, 1)
      head.gem(black, [s * 0.166, 2.448, 0.485], [0.173, 0.177, 0.102], 0, 0, 1)
      head.gem(violet, [s * 0.164, 2.442, 0.535], [0.14, 0.136, 0.071], 0, 1.42, 1)
      head.gem(pale, [s * 0.164, 2.442, 0.557], [0.1, 0.105, 0.065], 0, 1.5, 1)
      head.gem(black, [s * 0.164, 2.442, 0.614], [0.026, 0.082, 0.022])
      rig.spark('head', [s * 0.165, 2.447, 0.641], 0.649, 0.72)
      head.fold(
        purple,
        [0, 2.44, 0.603],
        [s * 0.221, 2.532, 0.615],
        [s * 0.496, 2.739, 0.339],
        [s * 0.146, 2.692, 0.47],
        [s * 0.128, 2.596, 0.623],
      )
      head.thorn(violet, [s * 0.107, 2.503, 0.622], [s * 0.379, 2.634, 0.484], 0.022, 1)
      head.thorn(0xa178d3, [s * 0.123, 2.612, 0.523], [s * 0.398, 2.806, 0.261], 0.069, 0.09)
      for (let i = 0; i < 3; i++) {
        head.thorn(
          i % 2 ? 0x996cbb : purple,
          [s * 0.318, 2.433 - 0.031 * i, 0.384],
          [s * (0.541 - i * 0.07), 2.403 - i * 0.091, 0.241],
          0.084,
        )
      }
      const shoulder = s < 0 ? 'left' : 'right',
        wrist = s < 0 ? 'tipL' : 'tipR'
      const wing = rig.part(shoulder, [s * 0.235, 2.337, 0.009], 'body')
      const tipWing = rig.part(wrist, [s * 0.759, 2.423, -0.063], shoulder)
      wing.spine(black, [
        [s * 0.214, 2.352, -0.01, 0.11],
        [s * 0.616, 2.472, -0.082, 0.18],
        [s * 0.769, 2.434, -0.047, 0.151],
      ])
      tipWing.spine(
        [black, purple],
        [
          [s * 0.701, 2.41, -0.061, 0.145],
          [s * 1.014, 2.456, -0.019, 0.13],
          [s * 1.499, 2.61, 0.032, 0],
        ],
      )
      for (let j = 0; j < 9; j++) {
        const x = 0.307 + j * 0.093,
          tip = 0.57 + j * 0.142,
          y = 1.75 + j * 0.06 + 0.005 * j * j,
          feather = j < 5 ? wing : tipWing
        feather.spine(
          [black, j % 2 ? 0x543979 : 0x432461, violet],
          [
            [s * x, 2.463, -0.054, 0.051],
            [s * (x + 0.175), 2.307 + j * 0.016, -0.155, 0.123, 0.111],
            [s * (tip - 0.114), y + 0.116, -0.32 + 0.027 * j, 0.078, 0.071],
            [s * tip, y, -0.492 + 0.044 * j, 0],
          ],
          [0, 0.03, 0.8],
          5,
        )
        feather.fold(
          j % 2 ? purple : 0x76569a,
          [s * x, 2.485, 0.084],
          [s * (x + 0.137), 2.462, 0.09],
          [s * (tip - 0.013), 2.025 + j * 0.062, 0.008],
          [s * (x - 0.151), 2.286, 0.004],
          [s * (x + 0.051), 2.357, 0.141],
        )
        feather.thorn(
          j % 3 ? 0xcfadfc : violet,
          [s * (x + 0.029), 2.395 + j * 0.007, 0.134],
          [s * (x + 0.232), 2.289 + j * 0.029, 0.057],
          0.034,
          j % 3 ? 0.18 : 0.68,
        )
        if (j % 2) rig.spark(j < 5 ? shoulder : wrist, [s * tip, y, -0.316], 0.302, 0.49)
      }
    }
    head.spine(
      [brass, 0xf6c991],
      [
        [0, 2.494, 0.549, 0.073],
        [0, 2.354, 0.64, 0.085],
        [0, 2.213, 0.628, 0],
      ],
    )
    head.gem(pale, [0, 2.67, 0.531], [0.056, 0.095, 0.049], 0, 0.88)
    rig.spark('head', [0, 2.36, 0.651], 0.638, 0.45)
    return ({ body, head, left, right, tipL, tipR, tail, footL, footR }, t, s, c, h, a, d) => {
      const beat = t * 7.28 + 0.32 * sin(t * 3.2)
      body.position.y = 2.25 + 0.134 * cos(beat) + 0.061 * sin(t * 2.7) + 0.239 * c - 0.271 * a - 1.36 * d
      body.rotation.x = 0.159 * s - 0.167 * h + 0.263 * a - 0.197 * c + 1.112 * d
      body.rotation.z = 0.084 * sin(t * 4.8) - 0.674 * d
      head.rotation.x = 0.142 + 0.055 * sin(t * 2.6) - body.rotation.x * 0.56 - 0.093 * c
      head.rotation.z = 0.206 * sin(t * 2.32) - body.rotation.z * 0.72
      head.rotation.y = 0.154 * sin(t * 2.81) ** 5 * (1 - c)
      right.rotation.z = (0.54 + 0.114 * s - 0.364 * c) * sin(beat) + 0.736 * c - 0.468 * a - 1.184 * d
      left.rotation.z = -right.rotation.z
      left.rotation.y = -0.17 * cos(beat) - 0.232 * s + 0.37 * a
      right.rotation.y = -left.rotation.y
      tipR.rotation.z = 0.434 * sin(beat - 1.314) - 0.322 * s - 0.209 * c - 0.39 * d
      tipL.rotation.z = -tipR.rotation.z
      tipR.rotation.y = 0.214 + 0.161 * cos(beat - 0.83) - 0.533 * a + 0.689 * d
      tipL.rotation.y = -tipR.rotation.y
      tail.rotation.x = 0.168 * sin(beat - 1.276) - 0.197 * c + 0.147 * a
      tail.rotation.y = -body.rotation.z
      footL.rotation.x = footR.rotation.x = 0.338 * s - 0.881 * a + 0.11 * sin(beat - 1.2)
    }
  }

  // The druid wears a gilded version of the same skull as the blighted stags.
  function mask(rig, head, x, y, z, size, boss) {
    const bone = 0xe5d1a3,
      beige = 0xad885f,
      tip = boss ? 0xff6132 : 0xb9ff28
    const bark = boss ? 0x43332a : 0x55452f,
      wood = boss ? 0x755137 : 0x877344
    const pt = (a, b, c) => [x + a * size, y + b * size, z + c * size]
    const dim = (a, b, c) => [size * a, size * b, size * c]
    const branch = (color, points, light = 0, n = 6) =>
      head.spine(
        color,
        points.map(([a, b, c, r]) => [...pt(a, b, c), r * size]),
        light,
        n,
      )
    head.gem(beige, pt(0, 0.026, -0.074), dim(0.249, 0.238, 0.209), 0, 0, 1)
    head.gem(bone, pt(0, 0.074, -0.008), dim(0.234, 0.193, 0.166), 0, 0.09, 1)
    branch(
      [bone, beige, bone],
      [
        [0, 0.087, 0.05, 0.142],
        [0, -0.116, 0.111, 0.117],
        [0, -0.327, 0.149, 0.083],
        [0, -0.456, 0.15, 0.043],
      ],
      0.06,
      8,
    )
    head.gem(ink, pt(0, -0.303, 0.215), dim(0.069, 0.113, 0.034), 0, 0, 1, -0.153)
    for (const s of sides) {
      head.gem(beige, pt(s * 0.147, -0.053, 0.066), dim(0.091, 0.123, 0.085), s * -0.185, 0, 1)
      head.gem(ink, pt(s * 0.135, -0.004, 0.145), dim(0.103, 0.087, 0.056), s * 0.32, 0, 1)
      head.gem(tip, pt(s * 0.134, -0.003, 0.18), dim(0.061, 0.047, 0.03), s * 0.31, 2, 1)
      head.gem(boss ? 0xffbe26 : 0xebff78, pt(s * 0.131, -0.005, 0.202), dim(0.028, 0.039, 0.013), 0, 2.1)
      head.gem(white, pt(s * 0.131, -0.003, 0.213), dim(0.011, 0.026, 0.008), 0, 1.8)
      rig.spark('head', pt(s * 0.132, -0.003, 0.226), 0.338 * size, 1.05)
      head.fold(
        bone,
        pt(0, -0.008, 0.247),
        pt(s * 0.155, 0.059, 0.203),
        pt(s * 0.266, 0.154, 0.034),
        pt(s * 0.068, 0.233, 0.087),
        pt(s * 0.099, 0.109, 0.21),
        0.085,
      )
      head.thorn(bone, pt(s * 0.173, -0.088, 0.094), pt(s * 0.093, -0.239, 0.14), 0.054 * size, 0.08)
      head.thorn(bone, pt(s * 0.077, -0.212, 0.189), pt(s * 0.054, -0.481, 0.199), 0.036 * size, 0.12)
      head.thorn(beige, pt(s * 0.057, -0.123, 0.215), pt(s * 0.021, -0.327, 0.254), 0.025 * size)
      head.thorn(boss ? brass : tip, pt(s * 0.098, 0.153, 0.187), pt(0, 0.073, 0.245), 0.019 * size, 0.42)
      const dir = boss ? 1.24 : 0.96
      const horn = (cs, pts, e = 0, n = 6) =>
        branch(
          cs,
          pts.map(([a, b, c, r]) => [s * a * dir, b, c, r]),
          e,
          n,
        )
      horn(
        [bark, wood, bark, bark, wood, wood, boss ? beige : tip],
        [
          [0.166, 0.145, -0.097, 0.072],
          [0.411, 0.337, -0.139, 0.093],
          [0.727, 0.415, -0.166, 0.084],
          [1.035, 0.518, -0.121, 0.064],
          [1.191, 0.685, -0.079, 0.041],
          [1.233, 0.851, 0.032, 0.029],
          [1.198, 0.944, 0.054, 0.018],
          [1.132, 1.029, 0.056, 0],
        ],
        boss ? 0 : [0, 0, 0, 0, 0.1, 0.36, 1.3],
        7,
      )
      horn(
        [wood, bark, wood, boss ? beige : tip],
        [
          [0.399, 0.329, -0.133, 0.063],
          [0.549, 0.528, -0.125, 0.064],
          [0.565, 0.702, -0.079, 0.039],
          [0.534, 0.81, 0.039, 0.025],
          [0.612, 0.999, 0.122, 0],
        ],
        boss ? 0 : [0, 0.08, 0.28, 1],
      )
      horn(
        [wood, bark, boss ? beige : tip],
        [
          [0.752, 0.403, -0.155, 0.054],
          [0.91, 0.612, -0.182, 0.041],
          [0.927, 0.792, -0.12, 0.029],
          [0.838, 0.945, -0.092, 0],
        ],
        boss ? 0 : [0, 0.22, 1],
      )
      horn(
        [wood, boss ? beige : tip],
        [
          [0.887, 0.574, -0.168, 0.034],
          [1.035, 0.726, -0.123, 0.021],
          [1.084, 0.85, -0.129, 0],
        ],
        boss ? 0 : [0.18, 1],
      )
      horn(
        [bark, wood],
        [
          [0.534, 0.502, -0.122, 0.048],
          [0.425, 0.626, -0.21, 0.028],
          [0.394, 0.822, -0.132, 0],
        ],
      )
      horn(
        [bark, wood, boss ? beige : tip],
        [
          [0.901, 0.476, -0.129, 0.052],
          [1.095, 0.438, -0.119, 0.038],
          [1.259, 0.493, -0.01, 0.028],
          [1.383, 0.651, 0.047, 0],
        ],
        boss ? 0 : [0, 0.24, 1],
      )
      // Small drooping branches sway from the antler as the skull turns.
      const charm = rig.part(s < 0 ? 'sprigL' : 'sprigR', pt(s * 0.68 * dir, 0.397, -0.162), 'head')
      const hanging = (u, h, z) => pt(s * (0.68 + u) * dir, 0.397 - h, z)
      charm.spine(
        boss ? brass : bark,
        [
          [...hanging(0, 0, -0.159), 0.022 * size],
          [...hanging(0.054, 0.132, -0.083), 0.014 * size],
          [...hanging(-0.027, 0.276, -0.041), 0.011 * size],
        ],
        0.15,
      )
      for (let j = 0; j < 4; j++) {
        const k = j % 2 ? 1 : -1,
          h = j * 0.047
        charm.fold(
          boss ? (j % 2 ? 0x7d3634 : 0x536638) : j % 2 ? 0x679338 : 0x48804a,
          hanging(0.028, h, -0.077),
          hanging(k * 0.084, h + 0.061, -0.099),
          hanging(k * 0.163, h + 0.134, -0.058),
          hanging(k * 0.087, h + 0.127, 0),
          hanging(k * 0.07, h + 0.082, -0.036),
          0.09,
        )
      }
      charm.gem(boss ? brass : wood, hanging(-0.027, 0.291, -0.043), dim(0.053, 0.096, 0.039), 0, 0.21)
      charm.gem(tip, hanging(-0.027, 0.296, -0.003), dim(0.03, 0.062, 0.03), 0, 0.92)
      rig.spark(s < 0 ? 'sprigL' : 'sprigR', hanging(-0.027, 0.296, 0.039), 0.297 * size, 0.49)
      if (boss) {
        horn(
          [bark, wood, beige],
          [
            [0.704, 0.391, -0.164, 0.052],
            [0.819, 0.25, -0.167, 0.036],
            [0.929, 0.21, -0.064, 0.023],
            [1.009, 0.231, 0.075, 0],
          ],
        )
        horn(
          [wood, beige],
          [
            [0.815, 0.244, -0.137, 0.034],
            [0.831, 0.103, -0.026, 0.018],
            [0.775, 0.021, 0.029, 0],
          ],
        )
        for (let i = 0; i < 6; i++) {
          const a = 0.597 + i * 0.077,
            b = 0.268 + 0.23 * a
          const length = 0.145 + 0.249 * (0.5 + 0.5 * cos(i * 27.1))
          horn(
            0x596331,
            [
              [a, b, -0.138, 0.028],
              [a - 0.02, b - 0.124, -0.144, 0.022],
              [a + 0.009, b - length, -0.109, 0],
            ],
            0,
            4,
          )
        }
      } else {
        horn(
          tip,
          [
            [0.458, 0.343, -0.053, 0.019],
            [0.68, 0.388, -0.075, 0.012],
            [0.936, 0.456, -0.019, 0],
          ],
          0.95,
          4,
        )
        rig.spark('head', pt(s * 1.155, 0.929, 0.067), 0.379 * size, 0.55)
      }
    }
    head.gem(boss ? brass : bark, pt(0, 0.162, 0.178), dim(0.065, 0.139, 0.043), 0, 0.27)
    head.gem(tip, pt(0, 0.158, 0.209), dim(0.028, 0.073, 0.036), 0, 1.23)
    head.thorn(bone, pt(0, -0.061, 0.222), pt(0, -0.474, 0.237), 0.031 * size, 0.1)
  }

  function swayCharms(bones, t, swing) {
    const lean = -bones.head.rotation.z - bones.body.rotation.z
    bones.sprigL.rotation.z = lean + 0.243 * sin(t * 3.6)
    bones.sprigR.rotation.z = lean + 0.211 * sin(t * 3.86)
    bones.sprigL.rotation.x = bones.sprigR.rotation.x = swing - 0.67 * bones.head.rotation.x
  }

  function stag(rig) {
    const bark = 0x392f2a,
      chest = 0x63533d,
      green = 0xa7fb26,
      leaf = 0x667835
    const body = rig.part('body', [0, 1.136, 0])
    body.gem(bark, [0, 1.11, 0], [0.438, 0.444, 0.826], 0, 0, 1)
    body.gem(chest, [0, 1.234, 0.372], [0.412, 0.538, 0.414], 0, 0, 1)
    body.spine(
      [bark, chest, bark],
      [
        [0, 1.082, 0.275, 0.382],
        [0, 1.397, 0.461, 0.361],
        [0, 1.73, 0.657, 0.242],
        [0, 1.954, 0.761, 0.164],
      ],
      0,
      9,
    )
    body.thorn(0xe4c49b, [0, 1.339, -0.655], [0, 1.639, -0.929], 0.128)
    const head = rig.part('head', [0, 1.761, 0.673], 'body')
    mask(rig, head, 0, 1.834, 0.896, 0.934, false)
    for (const s of sides) {
      head.thorn(chest, [s * 0.167, 1.888, 0.752], [s * 0.531, 2.003, 0.646], 0.109)
      head.thorn(green, [s * 0.198, 1.89, 0.781], [s * 0.513, 1.989, 0.709], 0.069, 0.3)
      for (let j = 0; j < 5; j++) {
        const y = 1.28 + j * 0.083
        body.thorn(
          j % 2 ? leaf : bark,
          [s * 0.207, y, 0.453],
          [s * (0.595 - j * 0.053), y + 0.113, 0.131 - j * 0.011],
          0.14,
        )
        body.thorn(
          j % 2 ? green : chest,
          [s * 0.211, y - 0.12, 0.582],
          [s * (0.538 - j * 0.055), y + 0.017, 0.451],
          0.066,
          j % 2 ? 0.72 : 0,
        )
        body.thorn(leaf, [s * 0.134, 1.399, 0.366 - j * 0.245], [s * 0.277, 1.672, 0.028 - j * 0.205], 0.112)
      }
      body.spine(
        green,
        [
          [s * 0.113, 1.617, 0.843, 0.028],
          [s * 0.247, 1.418, 0.702, 0.03],
          [s * 0.141, 1.32, 0.782, 0.019],
          [s * 0.291, 1.174, 0.661, 0],
        ],
        1.15,
        4,
      )
      for (let i = 0; i < 4; i++) {
        const y = 1.305 - 0.072 * i
        body.fold(
          i % 2 ? chest : 0x799446,
          [s * 0.034, y, 0.724],
          [s * 0.183, y + 0.036, 0.747],
          [s * (0.347 - 0.063 * i), y - 0.287, 0.689],
          [s * 0.046, y - 0.156, 0.724],
          [s * 0.151, y - 0.092, 0.802],
        )
      }
    }
    body.gem(ink, [0, 1.223, 0.762], [0.151, 0.201, 0.072])
    body.gem(green, [0, 1.223, 0.803], [0.111, 0.173, 0.061], 0, 0.91)
    body.gem(0xf4ffae, [0, 1.221, 0.844], [0.03, 0.121, 0.039], 0, 1.09)
    rig.spark('body', [0, 1.221, 0.891], 0.574, 0.56)
    const trot = legs(rig, chest, 1.24, 0.267, 0.446, 0.129, ink, green)
    return (bones, t, s, c, h, a, d, gait) => {
      const { body, head } = bones
      const beat = gait * 9.83
      body.position.y = 1.127 + 0.019 * sin(t * 3) + 0.051 * s * cos(beat * 2) - 0.167 * c + 0.097 * a - 0.689 * d
      body.rotation.x = 0.038 * s * sin(beat) + 0.171 * c - 0.18 * h - 0.18 * a + 0.241 * d
      body.rotation.z = 0.042 * s * cos(beat) - 0.181 * d
      head.rotation.x = 0.041 * sin(t * 4) + 0.328 * c - 0.19 * h - 0.146 * a + 0.952 * d
      head.rotation.y = 0.117 * sin(t * 2.7) + 0.094 * c * sin(t * 14)
      head.rotation.z = 0.049 * sin(t * 2.163) + 0.578 * d
      swayCharms(bones, t, 0.127 * s * sin(beat - 0.683) + 0.26 * a)
      trot(bones, beat, 0.484 * s, 0.212 * s, 0.115 * c + 0.213 * a, 0.043 * a)
    }
  }

  function druid(rig) {
    const robe = 0x171728,
      lapel = 0x25303a,
      glow = 0xff243d,
      feather = 0x243b3d,
      moss = 0x677135
    const body = rig.part('body', [0, 1.725, 0])
    body.spine(
      [robe, lapel, robe, robe],
      [
        [0, 0.312, -0.158, 0.693, 0.495],
        [0, 1.109, -0.051, 0.543, 0.389],
        [0, 1.65, 0, 0.378, 0.285],
        [0, 2.273, 0, 0.54, 0.34],
        [0, 2.626, -0.101, 0.272, 0.219],
      ],
      0,
      11,
    )
    // Tattered train with layered pleats and fine gold edging.
    const train = rig.part('train', [0, 1.651, 0], 'body')
    const hem = (a, y, r) => [r * sin(a), y, r * 0.627 * cos(a) - 0.094 * (1.9 - y)]
    for (let i = 0; i < 17; i++) {
      const a = (i / 17) * PI * 2,
        y = 0.06 + 0.232 * (1 + sin(7.7 * i))
      const tip = hem(a, y, 0.873 + 0.132 * cos(i * 13.9))
      const edge = hem(a + 0.218, 0.744, 0.714),
        hip = hem(a, 1.729, 0.415),
        knee = hem(a, 1.029, 0.674)
      train.fold(i % 2 ? robe : lapel, hip, edge, tip, hem(a - 0.22, 0.744, 0.714), knee)
      if (i % 3 === 0) {
        train.spine(
          brass,
          [
            [...hip, 0.012],
            [...knee, 0.009],
            [...tip, 0],
          ],
          0.28,
          4,
        )
        train.gem(brass, hem(a, 1.11, 0.677), [0.047, 0.139, 0.029], 0, 0.23, 0, 0, a)
      }
    }
    body.gem(brass, [0, 1.691, 0.021], [0.459, 0.094, 0.341], 0, 0.14, 1)
    body.gem(brass, [0, 2.281, 0.414], [0.223, 0.281, 0.115], 0, 0.29)
    body.gem(glow, [0, 2.281, 0.504], [0.145, 0.187, 0.109], 0, 1.48)
    body.gem(0xffb538, [0, 2.291, 0.575], [0.064, 0.122, 0.052], 0, 1.4)
    for (const s of sides) {
      body.gem(lapel, [s * 0.365, 2.354, -0.038], [0.438, 0.276, 0.419], s * -0.401, 0, 1)
      const cape = rig.part(s < 0 ? 'cloakL' : 'cloakR', [s * 0.397, 2.354, -0.228], 'body')
      for (let i = 0; i < 8; i++) {
        const x = 0.453 + 0.112 * i,
          y = 0.109 + 0.144 * i + 0.218 * cos(i * 3.9)
        const mid = [s * (x + 0.053), y + 0.826, -0.488]
        const tip = [s * (x + 0.189), y, -0.751 + 0.076 * sin(i * 3.88)]
        cape.fold(
          i % 2 ? 0x411c32 : robe,
          [s * 0.419, 2.456, -0.063],
          [s * (x + 0.121), 1.774 + 0.053 * i, -0.326],
          tip,
          [s * (x - 0.206), y + 0.575, -0.606],
          mid,
        )
        cape.thorn(i % 3 ? 0x913035 : brass, mid, tip, 0.024, 0.25)
      }
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 6; i++) {
          const a = i * 0.416 - 0.167,
            y = 2.314 + j * 0.111,
            x = 0.174 + 0.361 * sin(a)
          const b = 0.36 * cos(a)
          const base = [s * x, y, b],
            tip = [s * (x + 0.347 + 0.13 * sin(i * 7)), y - 0.55 + j * 0.047, b + 0.184 * cos(a) - 0.083]
          body.fold(
            [robe, feather, i % 2 ? lapel : moss][j],
            base,
            [s * (x + 0.284), y - 0.058, b - 0.081],
            tip,
            [s * (x + 0.025), y - 0.213, b + 0.131],
            [s * (x + 0.235), y - 0.184, b + 0.1],
          )
        }
      }
      body.spine(
        brass,
        [
          [s * 0.064, 2.356, 0.481, 0.024],
          [s * 0.383, 2.423, 0.371, 0.025],
          [s * 0.622, 2.389, 0.27, 0.022],
          [s * 0.738, 2.185, 0.151, 0],
        ],
        0.31,
      )
      body.spine(
        brass,
        [
          [s * 0.134, 2.17, 0.411, 0.013],
          [s * 0.246, 1.796, 0.312, 0.019],
          [s * 0.232, 1.287, 0.351, 0.019],
          [s * 0.243, 0.785, 0.409, 0.013],
          [s * 0.149, 0.35, 0.482, 0],
        ],
        0.24,
      )
      const arm = rig.part(s < 0 ? 'left' : 'right', [s * 0.541, 2.276, 0.004], 'body')
      arm.spine(
        [lapel, robe, brass],
        [
          [s * 0.464, 2.37, 0, 0.199],
          [s * 0.771, 1.79, 0.187, 0.239],
          [s * 0.955, 1.938, 0.488, 0.277],
          [s * 0.992, 1.968, 0.512, 0.265],
        ],
        0.04,
        8,
      )
      arm.gem(robe, [s * 0.966, 1.921, 0.48], [0.261, 0.267, 0.228], 0, 0, 1)
      arm.gem(0xaf926d, [s * 1.038, 1.984, 0.616], [0.123, 0.12, 0.143], 0, 0, 1)
      arm.thorn(0xddbf82, [s * 0.973, 2.042, 0.662], [s * 0.897, 2.128, 0.799], 0.042)
      for (let j = 0; j < 4; j++) {
        const y = 1.896 + j * 0.056
        const curl = s < 0 ? 0.211 * (j - 1.38) : 0
        arm.spine(
          [0xd7bf8c, 0x92755e, 0xffd697],
          [
            [s * 1.012, y, 0.662, 0.029],
            [s * 1.077, y + 0.012 + curl * 0.13, 0.788, 0.03],
            [s * 1.154, y - 0.012 + curl * 0.31, s < 0 ? 0.864 : 0.77, 0.022],
            [s * (s < 0 ? 1.132 : 1.159), y - 0.02 + curl * 0.26, s < 0 ? 0.941 : 0.708, 0],
          ],
          0,
          4,
        )
        arm.thorn(
          robe,
          [s * (0.746 + j * 0.057), 1.826, 0.305],
          [s * (0.844 + j * 0.112), 0.917 + 0.341 * sin(j * 4), 0.088],
          0.142,
        )
      }
    }
    const orb = rig.part('orb', [-1.025, 1.997, 0.911], 'left')
    orb.gem(glow, [-1.025, 1.997, 0.911], [0.112, 0.122, 0.105], 0, 1.23)
    for (let j = 0; j < 6; j++) {
      const angle = (j * PI) / 3
      orb.gem(
        brass,
        [-1.025 + cos(angle) * 0.168, 1.997 + sin(angle) * 0.168, 0.946],
        [0.028, 0.064, 0.022],
        angle,
        0.61,
      )
    }
    rig.spark('orb', [-1.024, 1.997, 1.027], 0.836, 0.72)
    const head = rig.part('head', [0, 2.537, 0], 'body')
    head.spine(
      [robe, lapel, robe],
      [
        [0, 2.322, -0.047, 0.547, 0.46],
        [0, 2.836, 0.009, 0.467, 0.474],
        [0, 3.192, 0.012, 0.34, 0.363],
        [0, 3.483, 0.049, 0],
      ],
      0,
      9,
    )
    head.gem(0x0d0e17, [0, 2.855, 0.247], [0.392, 0.519, 0.378], 0, 0, 1)
    for (const s of sides) {
      head.spine(
        brass,
        [
          [0, 3.389, 0.253, 0.023],
          [s * 0.313, 3.14, 0.431, 0.032],
          [s * 0.439, 2.619, 0.362, 0.024],
          [s * 0.315, 2.402, 0.416, 0],
        ],
        0.22,
      )
    }
    mask(rig, head, 0, 2.913, 0.487, 1.19, true)
    rig.spark('head', [0, 2.321, 0.682], 0.985, 0.66)
    const staff = rig.part('staff', [1.088, 1.984, 0.681], 'right')
    staff.spine(
      [0x523e2f, brass, 0x623528, 0x443329],
      [
        [0.857, 0.289, 0.461, 0],
        [0.953, 0.723, 0.508, 0.062],
        [1.01, 1.052, 0.541, 0.041],
        [1.091, 1.987, 0.683, 0.064],
        [1.239, 2.794, 0.739, 0.073],
      ],
    )
    for (const s of sides) {
      staff.spine(
        [0x443329, brass, 0x653525],
        [
          [1.192, 2.536, 0.725, 0.055],
          [1.261 + s * 0.22, 2.919, 0.773, 0.072],
          [1.299 + s * 0.163, 3.194, 0.813, 0.035],
          [1.395 + s * 0.091, 3.512, 0.836, 0],
        ],
      )
    }
    staff.gem(glow, [1.303, 3.069, 0.809], [0.114, 0.242, 0.112], -0.13, 1.55)
    staff.gem(0xffb83f, [1.301, 3.072, 0.903], [0.045, 0.139, 0.052], -0.13, 1.15)
    rig.spark('staff', [1.301, 3.081, 0.974], 1.332, 0.84)
    for (let i = 0; i < 13; i++) {
      rig.spark(
        'staff',
        [1.3 + 0.18 * cos(i * 2.33), 3.025 + 0.147 * sin(i * 7.24), 0.887 + i * 0.017],
        0.107 + 0.069 * cos(i * 3.12),
        2.61,
        -0.819,
      )
    }
    return (bones, t, s, c, h, a, d) => {
      const { body, head, left, right, staff, train, cloakL, cloakR, orb } = bones
      body.position.y = 1.725 + 0.097 * sin(t * 2.7) + 0.353 * c - 0.138 * a - 0.941 * d
      body.rotation.x = 0.114 * s - 0.16 * h - 0.126 * c + 0.23 * a + 0.628 * d
      body.rotation.z = 0.037 * sin(t * 1.7) - 0.188 * d
      body.rotation.y = 0.094 * sin(t * 2.2) - 0.189 * c + 0.219 * a + 0.494 * d
      train.rotation.y = -0.178 * sin(t * 2.2 - 0.551) + 0.183 * c - 0.324 * a
      train.rotation.z = 0.074 * sin(t * 3.8) - body.rotation.z
      cloakL.rotation.z = -0.135 - 0.094 * sin(t * 3.3) - 0.373 * c + 0.18 * a
      cloakR.rotation.z = 0.133 + 0.082 * sin(t * 3.5) + 0.392 * c - 0.21 * a
      cloakL.rotation.x = cloakR.rotation.x = 0.102 * sin(t * 4.12) + 0.24 * s + 0.49 * d
      head.rotation.x = 0.17 + 0.052 * sin(t * 3) - 0.127 * c - 0.14 * h + 0.647 * d
      head.rotation.y = 0.076 * cos(t * 2.17) - 0.78 * body.rotation.y
      swayCharms(bones, t, 0.12 * sin(t * 3.67) - 0.18 * c + 0.32 * a)
      left.rotation.x = -0.302 - 0.073 * sin(t * 3) - 0.379 * c - 0.581 * a + 1.16 * d
      left.rotation.y = 0.16 + 0.393 * a - 0.181 * c
      left.rotation.z = -0.149 - 0.422 * c + 0.093 * cos(t * 3.1) + 0.548 * d
      orb.position.z = 0.907 + 0.118 * c + 0.33 * a
      orb.rotation.z = t * 2.76 + 3.15 * c
      right.rotation.z = 0.083 + 0.054 * sin(t * 2.7) + 0.463 * c - 0.157 * a - 0.217 * d
      right.rotation.x = -0.219 * c + 0.132 * a
      staff.rotation.z = -0.149 - 0.416 * c - 0.043 * sin(t * 2.3) + 0.113 * a + 1.533 * d
      staff.rotation.x = 0.26 * c + 0.461 * a
    }
  }
})(THREE)
