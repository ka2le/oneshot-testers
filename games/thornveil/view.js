'use strict'
function makeView(canvas) {
  const T = THREE
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.autoClear = false
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(65, 1, 0.045, 100)
  const forest = makeForest(scene),
    focus = makeFocus(),
    up = new T.Vector3(0, 1, 0)
  const v = new T.Vector3()
  const gl = renderer.getContext()
  const driver = gl.getExtension('WEBGL_debug_renderer_info')
  const software =
    !!driver && /SwiftShader|llvmpipe|Software Renderer|WARP/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL))
  const touch = matchMedia('(pointer:coarse)').matches
  const sizes = [156000, 238000, 346000, 480000, 680000, 910000, 1280000, 1640000]
  let tier = software ? 1 : touch ? 4 : 6,
    quality = 0
  function qualityLevel() {
    quality = tier < 3 ? 0 : tier < 5 ? 1 : 2
    forest.setQuality?.(quality)
  }
  qualityLevel()
  const gem = new T.OctahedronGeometry(1)
  const floor = new T.PlaneGeometry(1, 1)
  const flat = new T.MeshBasicMaterial({
    color: 0x070512,
    transparent: true,
    map: forest.glow,
    depthWrite: false,
    opacity: 1,
  })
  const glowBase = { blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false }
  const trails = [],
    blasts = [],
    actors = new Map(),
    objects = new Map(),
    materials = new Map()
  const boltColors = {
    hare: 0xffe1ad,
    squirrel: 0xeeffff,
    stag: 0xe9ff86,
    owl: 0xf9d9ff,
    druid: 0xff9c4e,
    moth: 0xe6ffac,
  }
  const meshColor = (c) => {
    if (!materials.has(c)) materials.set(c, new T.MeshBasicMaterial({ color: c }))
    return materials.get(c)
  }
  function glow(c, size) {
    const spr = new T.Sprite(new T.SpriteMaterial({ ...glowBase, map: forest.glow, color: c }))
    spr.scale.setScalar(size)
    return spr
  }
  const pool = new Map()
  function acquire(kind) {
    const cached = pool.get(kind)
    if (cached?.length) return cached.pop()
    const m = makeCritter(kind)
    m.shadow = new T.Mesh(floor, flat)
    m.shadow.rotation.x = -Math.PI * 0.5
    m.cast = glow(species[kind][7], 1)
    return m
  }
  function actor(e, t, dt, death = 0) {
    if (!actors.has(e)) {
      const m = acquire(e.kind)
      scene.add(m.root, m.shadow, m.cast)
      actors.set(e, m)
    }
    const m = actors.get(e),
      y = ground(e.x, e.s),
      size = e.kind === 'druid' ? 1.9 : e.kind === 'stag' || e.kind === 'boar' ? 1.45 : 1
    m.root.position.set(e.x, y, -e.s)
    m.root.rotation.y = e.angle
    m.root.scale.setScalar((e.born === 0 ? 1 : ease((t - e.born) / 0.33)) * (1 - ease((death - 0.36) / 0.64)))
    m.animate(
      t,
      e.moving || 0,
      death ? 0 : e.charge,
      death ? Math.max(0, 1 - death * 5) : e.hurt,
      e.phase,
      e.action,
      death,
    )
    m.shadow.position.set(e.x, y + 0.055, -e.s)
    m.shadow.scale.set(3.2 * size * (1 - death), 2.4 * size * (1 - death), 1)
    m.shadow.rotation.x = -Math.PI * 0.5 - Math.atan(ground(e.x, e.s + 0.5) - ground(e.x, e.s - 0.5))
    m.shadow.rotation.y = -Math.atan(ground(e.x + 0.5, e.s) - ground(e.x - 0.5, e.s))
    m.cast.position.set(e.x + Math.sin(e.angle) * 0.57, e.y, -e.s + Math.cos(e.angle) * 0.57)
    m.cast.scale.setScalar(e.charge * 3.1 * size)
    m.cast.visible = !death && e.charge > 0
  }
  function discard(e, m) {
    scene.remove(m.root, m.shadow, m.cast)
    if (!pool.has(e.kind)) pool.set(e.kind, [])
    const spare = pool.get(e.kind)
    if (spare.length < 3) spare.push(m)
    else {
      m.dispose()
      m.cast.material.dispose()
    }
  }
  function visual(o, role) {
    if (objects.has(o)) return objects.get(o)
    const m = new T.Group()
    if (role === 'hazard') {
      // Conform the warning ring to the slope.
      const band = new T.RingGeometry(o.radius - 0.112, o.radius, 48)
      band.rotateX(-Math.PI * 0.5)
      const xyz = band.getAttribute('position')
      for (let i = 0; i < xyz.count; i++) xyz.setY(i, ground(o.x + xyz.getX(i), o.s - xyz.getZ(i)) - o.y + 0.085)
      const circle = new T.Mesh(band, new T.MeshBasicMaterial({ ...glowBase, color: o.color, side: T.DoubleSide }))
      // The second rune rises to knee height before detonation. Keep it
      // in view when the player looks level or down a steep hillside.
      const warning = circle.clone()
      warning.material = circle.material.clone()
      m.add(circle, warning)
      m.dispose = () => {
        band.dispose()
        circle.material.dispose()
        warning.material.dispose()
      }
      o.rim = Array.from({ length: 44 }, (_, k) => {
        const x = o.x + o.radius * Math.sin(k * 2.4),
          s = o.s + o.radius * Math.cos(k * 2.4)
        return { x, s, y: ground(x, s) + 0.1 }
      })
    } else {
      const inner = new T.Mesh(gem, meshColor(0x8affc7))
      inner.scale.set(0.19, 0.28, 0.19)
      const halo = glow(0x35ff9e, 2.38)
      m.add(inner, halo)
      m.dispose = () => halo.material.dispose()
    }
    objects.set(o, m)
    scene.add(m)
    return m
  }
  // Multi-shot volleys share their geometry and draw calls. A single
  // particle stream handles halos, streaks and warnings at different sizes.
  const spellBatch = new T.InstancedMesh(gem, new T.MeshBasicMaterial(), 96)
  spellBatch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  spellBatch.frustumCulled = false
  spellBatch.count = 0
  scene.add(spellBatch)
  const pose = new T.Object3D()
  const positions = new Float32Array(2000 * 3),
    colors = new Float32Array(positions.length)
  const diameters = new Float32Array(2000)
  const sparks = new T.BufferGeometry()
  sparks.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage))
  sparks.setAttribute('color', new T.BufferAttribute(colors, 3).setUsage(T.DynamicDrawUsage))
  sparks.setAttribute('diameter', new T.BufferAttribute(diameters, 1).setUsage(T.DynamicDrawUsage))
  const particles = new T.Points(
    sparks,
    new T.ShaderMaterial({
      ...glowBase,
      uniforms: { scale: { value: 300 }, glow: { value: forest.glow } },
      vertexShader: `attribute float diameter;
        attribute vec3 color;
        uniform float scale;
        varying vec3 tint;
        void main(){
          vec4 pos=modelViewMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*pos;
          gl_PointSize=clamp(scale*diameter/max(.34,-pos.z),1.,scale*.28);
          tint=color*smoothstep(.04,.44,-pos.z);
        }`,
      fragmentShader: `uniform sampler2D glow;
        varying vec3 tint;
        void main(){
          gl_FragColor=vec4(tint,texture2D(glow,gl_PointCoord).a);
          #include <colorspace_fragment>
        }`,
    }),
  )
  particles.frustumCulled = false
  scene.add(particles)
  function burst(o, c, n, r, spread = 0) {
    const hue = new T.Color(c)
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        dx = Math.sin(a),
        dz = Math.cos(a),
        speed = Math.random() * r
      const t = 0.28 + Math.random() * 0.42
      blasts.push({
        x: o.x + dx * spread,
        y: o.y,
        s: o.s + dz * spread,
        dx: dx * speed,
        dy: Math.random() * r * 1.6,
        dz: dz * speed,
        hue,
        life: t,
        t,
      })
    }
  }
  function magic(run, dt) {
    for (const [o, m] of objects)
      if (!run.seeds.includes(o) && !run.hazards.includes(o)) {
        scene.remove(m)
        m.dispose()
        objects.delete(o)
      }
    for (const seed of run.seeds) {
      const m = visual(seed, 'seed')
      m.position.set(seed.x, seed.y + Math.cos(run.time * 3) * 0.137, -seed.s)
      m.rotation.y = run.time * 2.5
    }
    for (const h of run.hazards) {
      const m = visual(h, 'hazard')
      m.position.set(h.x, h.y, -h.s)
      m.children[0].material.opacity = 0.8 + 0.23 * Math.sin(h.life * 15)
      m.children[1].position.y = 0.56 + 0.6 * ease(1.6 - h.life)
      m.children[1].material.opacity = 0.38 + 0.21 * Math.sin(h.life * 15)
    }
    let j = 0
    function add(x, y, z, c, strength, d = 0.224) {
      if (j >= positions.length) return
      diameters[j / 3] = d
      positions[j] = x
      positions[j + 1] = y
      positions[j + 2] = z
      colors[j++] = c.r * strength
      colors[j++] = c.g * strength
      colors[j++] = c.b * strength
    }
    for (let i = blasts.length - 1; i >= 0; i--) {
      const b = blasts[i]
      b.life -= dt
      if (b.life <= 0) {
        blasts.splice(i, 1)
        continue
      }
      b.x += b.dx * dt
      b.s += b.dz * dt
      b.y += b.dy * dt
      b.dy -= dt * 8
      add(b.x, b.y, -b.s, b.hue, (2.1 * b.life) / b.t)
    }
    spellBatch.count = 0
    for (const b of run.bolts) {
      const c = (b.tint ??= new T.Color(b.color))
      const k0 = spellBatch.count
      if (k0 < 96) {
        const narrow = b.kind === 'squirrel' || b.kind === 'stag'
        const radius = narrow ? 0.14 : b.kind === 'moth' ? 0.17 : 0.21
        pose.position.set(b.x, b.y, -b.s)
        pose.quaternion.setFromUnitVectors(up, v.set(b.vx, b.vy, -b.vs).normalize())
        pose.rotateY(run.time * 9)
        pose.scale.set(radius, narrow ? 0.47 : radius * 1.35, radius)
        pose.updateMatrix()
        spellBatch.setMatrixAt(k0, pose.matrix)
        spellBatch.setColorAt(k0, meshColor(boltColors[b.kind]).color)
        spellBatch.count++
      }
      add(b.x, b.y, -b.s, c, 1.4, 2.32 + 0.19 * Math.sin(run.time * 18))
      for (let k = 0; k < 15; k++) {
        const d = k * 0.0067
        add(
          b.x - d * b.vx + Math.cos(k * 5) * 0.084,
          b.y - d * b.vy + Math.sin(k * 5) * 0.084,
          -b.s + d * b.vs,
          c,
          (1 - k / 15) * 1.6,
          0.38 - k * 0.018,
        )
      }
    }
    if (spellBatch.count) {
      spellBatch.instanceMatrix.needsUpdate = true
      spellBatch.instanceColor.needsUpdate = true
    }
    for (const e of run.creatures) {
      if (!e.rushing || (!e.charge && !e.dash)) continue
      const hue = (e.tint ??= new T.Color(e.color))
      if (e.dash > 0) {
        for (let i = 0; i < 14; i++) {
          const d = i * 0.165,
            a = i * 2.4 + run.time * 17
          add(e.x - d * e.rx + 0.34 * Math.cos(a), e.y + 0.28 * Math.sin(a), d * e.rs - e.s, hue, 1 - i / 15, 0.61)
        }
      } else if (e.charge > 0.22) {
        const strength = ease((e.charge - 0.22) * 4)
        for (let i = 0; i < 30; i++) {
          const d = (e.rushLength * (i + ((run.time * 5) % 1))) / 30
          const x = e.x + e.rx * d,
            s = e.s + e.rs * d
          const y = ground(x, s) + 0.14
          add(x, y, -s, hue, strength, 0.38)
          if (i % 4 === 0) {
            for (const sign of [-0.47, 0.47]) add(x + sign * e.rs, y + 0.07, -s + sign * e.rx, hue, strength, 0.36)
          }
        }
      }
    }
    for (const h of run.hazards) {
      const c = new T.Color(h.color)
      for (let k = 0; k < h.rim.length; k++) {
        const { x, s, y: height } = h.rim[k]
        add(x, height + 0.12 + ((run.time + k * 0.57) % 1) * 1.62, -s, c, 1.3)
        add(x, height + 0.12 + ((run.time + k * 0.64) % 1) * 0.75, -s, c, 1)
      }
    }
    for (let i = trails.length - 1; i >= 0; i--) {
      const tr = trails[i]
      tr.life -= dt
      if (tr.life < 0) {
        trails.splice(i, 1)
        continue
      }
      if (!tr.from) tr.from = new T.Vector3(focus.tip.x, focus.tip.y, 0.865).unproject(camera)
      for (let k = 0; k < 72; k++) {
        const f = (k / 72) ** 1.85
        v.copy(tr.from).lerp(tr.to, f)
        v.y += 0.11 * Math.sin(f * 9 + tr.life * 7) * Math.sin(f * Math.PI)
        add(v.x, v.y, v.z, tr.color, ((0.31 + 0.8 * f) * tr.life) / 0.2, 0.059 + f * 0.23)
      }
    }
    sparks.setDrawRange(0, j / 3)
    particles.visible = j > 0
    for (const attr of Object.values(sparks.attributes)) {
      attr.clearUpdateRanges()
      if (j > 0) attr.addUpdateRange(0, (j / 3) * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  function effect(event, o, run) {
    if (event === 'cast') {
      trails.push({
        color: new T.Color(run.surge > 0 ? 0xffce52 : 0x71ffea),
        to: new T.Vector3(o.x, o.y, -o.s),
        life: 0.172,
      })
    }
    if (event === 'surge') burst(o, 0xffcb45, 66, 2, 0.75)
    if (event === 'dash') burst(o, o.color, 36, 1.25)
    if (event === 'gate')
      burst({ x: center(o.end), y: ground(center(o.end), o.end) + 2, s: o.end }, 0x9cffb1, 90, 3.8, 1.3)
    if (event === 'hit') burst(o, 0xa5ffee, 18, 1.75)
    if (event === 'heal') burst(o, 0x33ff99, 35, 2.7)
    if (event === 'kill') {
      o.fall = 0
      burst(o, o.color, 38, 2.33)
    }
    if (event === 'appear') burst(o, o.color, 32, 1.1, 0.52)
    if (event === 'shatter') burst(o, o.color, 14, 1.55)
    if (event === 'burst') {
      burst(o, o.color, 96, 3, o.radius * 0.65)
      for (let i = 0; i < 34; i++) {
        const x = o.x + 0.24 * Math.sin(i * 0.48) + 0.09 * Math.sin(i * 17)
        burst({ x, y: o.y + i * 0.22, s: o.s }, o.color, 3, 0.6)
      }
    }
  }
  let aspect = 1,
    lastYaw = 0,
    lastPitch = 0,
    frames = 0,
    total = 0,
    slow = 0,
    headroom = 0,
    warm = 0
  const warmKinds = []
  function frameTime(elapsed) {
    if (elapsed <= 0 || elapsed > 0.48 || warm++ < 3) return
    frames++
    total += elapsed
    if (elapsed > 0.027) slow++
    if (frames < 8 || total < 0.46) return
    const fps = frames / total,
      pressure = slow / frames
    const prior = tier
    if (fps < 42 && pressure > 0.38) {
      tier = Math.max(0, tier - (fps < 23 ? 2 : 1))
      headroom = 0
    } else if (fps >= 57 && pressure < 0.055) {
      headroom += total
      if (headroom >= 6) {
        tier = Math.min(touch ? 6 : 7, tier + 1)
        headroom = 0
      }
    } else headroom = 0
    frames = total = slow = 0
    if (prior !== tier) {
      qualityLevel()
      resize()
    }
  }
  function resize() {
    const width = Math.max(1, innerWidth),
      height = Math.max(1, innerHeight)
    aspect = width / height
    camera.aspect = aspect
    camera.fov = aspect < 1 ? Math.min(96, 65 + 48 * (1 - aspect)) : Math.max(58, 68 - (aspect - 1) * 5)
    camera.updateProjectionMatrix()
    const ratio = Math.min(2, devicePixelRatio, Math.sqrt(sizes[tier] / (width * height)))
    renderer.setDrawingBufferSize(width, height, ratio)
    particles.material.uniforms.scale.value = canvas.height * 0.51
  }
  function begin(run) {
    for (const [e, m] of actors) discard(e, m)
    actors.clear()
    forest.build(run.g)
    warmKinds.length = 0
    for (const [, pack] of run.g.packs)
      for (const spawn of pack.split(',')) {
        const kind = codeKind[spawn[0]]
        if (!pool.has(kind) && !warmKinds.includes(kind)) warmKinds.push(kind)
      }
    lastYaw = run.p.yaw
    lastPitch = run.p.pitch
    blasts.length = trails.length = 0
  }
  function draw(run, dt) {
    const { p, time } = run
    const bob = Math.sin(p.step) * 0.009 * p.move
    camera.position.set(p.x, p.y + bob, -p.s)
    camera.rotation.set(mix(p.pitch, 0.09, run.ending), -p.yaw, 0, 'YXZ')
    camera.updateMatrixWorld()
    forest.update(run, camera)
    for (const [e, m] of actors)
      if (!run.creatures.includes(e)) {
        if (e.fall !== undefined && e.fall < 1) {
          e.fall = clamp(e.fall + dt / (e.kind === 'druid' ? 0.75 : 0.45))
          actor(e, time, dt, e.fall)
          if (e.fall >= 1) burst(e, e.color, 36, 1.9)
        } else {
          discard(e, m)
          actors.delete(e)
        }
      }
    for (const e of run.creatures) actor(e, time, dt)
    focus.update(
      dt,
      time,
      aspect,
      p.move,
      run.shot,
      turn(p.yaw - lastYaw),
      p.pitch - lastPitch,
      !!run.locked,
      p.step,
      run.surge,
    )
    if (run.ending > 0) {
      focus.scene.position.y = -150 * run.ending
      if (run.ending < 0.92) {
        const x = p.x + Math.sin(p.yaw) * 6,
          s = p.s + Math.cos(p.yaw) * 6
        burst({ x, s, y: ground(x, s) + 0.72 }, 0xffed92, Math.ceil(dt * 127), 2.7, 3)
      }
    } else focus.scene.position.y = 0
    magic(run, dt)
    lastYaw = p.yaw
    lastPitch = p.pitch
    renderer.clear()
    renderer.render(scene, camera)
    renderer.clearDepth()
    if (run.ending < 0.86) renderer.render(focus.scene, focus.camera)
    if (warmKinds.length && time > 0.15 && dt > 0) {
      const kind = warmKinds.shift()
      if (!pool.has(kind) && !run.creatures.some((e) => e.kind === kind)) {
        pool.set(kind, [acquire(kind)])
      }
    } else if (run.g.i < glades.length - 1 && run.furthest > run.g.length * 0.34 && dt > 0) {
      forest.prepare?.(glades[run.g.i + 1], 1.45)
    }
  }
  resize()
  return { draw, resize, begin, effect, frameTime }
}
