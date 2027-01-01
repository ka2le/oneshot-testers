(() => {
  "use strict";
  const radians = Math.PI / 180;
  const mix = (a, b, amount) => a + (b - a) * amount;
  const smooth = t => t * t * (3 - 2 * t);

  // The paw position changes drastically as the legs tuck. Register each
  // drawing on the spine instead. After each crop comes its local pivot
  // (56% of the way from hip to eye), pitch and native scale. Pitch is
  // measured along the same axis, then tuned for the sweep of the tail.
  function cel(sheet, x, y, w, h, px, py, pitch, scale = 1.24) {
    return {sheet, x, y, w, h, px, py, pitch, scale};
  }

  const kneel = cel("turn", 0,1344,416,251, 296,107,-26,1.17);
  const compress = cel("air", 13,58,388,224, 283,99,-20,1.22);
  const crouch = cel("asher", 847,58,392,215, 288,101,-15,1.22);
  const push = cel("air", 426,37,384,245, 285,103,-32,1.23);
  const spring = cel("air", 849,5,374,297, 275,117,-43);
  const launch = cel("asher", 17,307,373,326, 280,116,-49,1.23);
  const climb = cel("air", 17,316,372,294, 273,112,-40);
  const rise = cel("asher", 431,299,381,301, 277,101,-40);
  const fold = cel("turn", 0,1714,407,270, 295,118,-31,1.20);
  const tuck = cel("asher", 849,314,382,242, 283,100,-31,1.26);
  const gather = cel("air", 423,318,392,233, 290,100,-30,1.25);
  const apex = cel("asher", 11,630,389,222, 290,98,-29);
  const float = cel("air", 841,331,398,199, 295,87,-28);
  const unfold = cel("air", 12,639,387,216, 288,90,-22);
  const reach = cel("turn", 410,1714,414,270, 296,112,-27,1.20);
  const bound = cel("turn", 825,1714,429,270, 302,111,-25,1.20);
  const glide = cel("asher", 417,635,415,211, 294,96,-22,1.22);
  const extend = cel("air", 409,639,421,200, 298,88,-15,1.22);
  const fall = cel("asher", 847,658,391,230, 284,92,-5);
  const descend = cel("air", 841,625,399,262, 289,114,-4);
  const dip = cel("turn", 0,2080,400,383, 276,216,16,1.17);
  const brake = cel("asher", 21,925,370,310, 263,152,5);
  const dive = cel("air", 19,906,369,330, 261,172,11);
  const touch = cel("asher", 432,924,368,307, 262,176,9,1.25);
  const absorb = cel("air", 421,913,374,314, 262,190,4,1.25);
  const brace = cel("turn", 415,2104,390,355, 263,218,2,1.17);
  const settle = cel("turn", 837,2136,407,322, 267,190,-9,1.17);
  const land = cel("asher", 860,942,361,274, 251,175,-7,1.25);
  const recover = cel("air", 851,949,379,269, 262,151,-15,1.23);
  const recoil = cel("turn", 424,1350,400,251, 281,95,-32,1.18);
  const vault = cel("turn", 840,1305,389,300, 276,121,-30,1.22);

  // Seconds in a 760 ms ascent, cel, pivot height above the paw plane,
  // pitch, and horizontal offset. The tail follows the body through a
  // rebound, so a standing start and a snowball bounce have separate keys.
  const start = [
    [0, kneel, 160,-26,51], [.029, compress, 140,-20,55],
    [.053, crouch, 128,-15,57], [.083, push, 162,-32,60]
  ];
  const bounce = [
    [0, brace, 133,-2,43], [.022, land, 113,-5,43],
    [.046, recover, 132,-17,43], [.073, recoil, 157,-27,49],
    [.102, vault, 185,-37,54]
  ];
  const diveTime = 1.035, contactTime = 1.12;
  const arc = [
    [.128, spring, 202,-43,57], [.166, launch, 219,-48,59],
    [.211, climb, 223,-44,60], [.264, rise, 217,-38,61],
    [.308, fold, 206,-34,61], [.349, tuck, 199,-32,61],
    [.395, gather, 191,-30,61], [.445, apex, 185,-28,61],
    [.5, float, 182,-26,61], [.55, unfold, 179,-25,61],
    [.595, reach, 176,-24,61], [.642, bound, 173,-23,61],
    [.693, glide, 170,-21,61], [.754, extend, 166,-15,60],
    [.813, fall, 161,-6,59], [.866, descend, 164,1,57],
    [.914, dip, 173,6,54], [.966, brake, 180,9,51],
    [diveTime, dive, 183,11,49], [1.079, touch, 154,9,47],
    [1.105, absorb, 143,4,45], [contactTime, ...bounce[0].slice(1)]
  ];
  const rebound = bounce.concat(arc);
  const lowStart = start.concat(arc);
  const highStart = [
    [0, recoil, 157,-27,49], [.024, recover, 132,-17,46],
    [.046, settle, 123,-10,46], ...rebound.slice(3)
  ];

  function flying(elapsed, first, landing = Infinity, apexTime = .76, boostAge = null) {
    const age = elapsed * .76 / apexTime;
    let phase = Math.min(diveTime, age);
    landing = Math.max(0, landing);
    // Bring out the forepaws earlier for a short jump onto the second
    // row. A missed ledge leaves Asher in a dive, ready to catch the next.
    if (landing < .17) {
      phase += smooth(1 - landing / .17) * Math.max(0, contactTime - phase - landing);
    }
    // Let the tail rise with the air on a long drop, easing out at contact.
    const lean = age > diveTime
      ? 5 * (1 - Math.exp(-5 * (age - diveTime))) * smooth(Math.min(1, landing / .17)) : 0;
    return {first, phase: Math.min(contactTime, phase), boostAge, landing, lean};
  }

  // Continuous placement and rotation between drawings. Always show a
  // single intact silhouette, even at the midpoint between two poses.
  function sample(keys, phase) {
    let i = 1;
    while (keys[i][0] < phase) i++;
    const [ta, a, ha, pa, xa] = keys[i - 1];
    const [tb, b, hb, pb, xb] = keys[i];
    const f = (phase - ta) / (tb - ta);
    return {frame: f < .5 ? a : b, height: mix(ha,hb,f), pitch: mix(pa,pb,f), x: mix(xa,xb,f)};
  }

  // The three rows face the viewer during ascent, suspension and descent.
  // Read each row in reverse on the other side of a turn.
  const turns = [
    [cel("turn", 8,8,445,405, 324,158,-45,.97),
     cel("turn", 454,8,358,405, 257,162,-45,.96),
     cel("turn", 950,8,256,405, 133,171,0,.94)],
    [cel("turn", 8,429,445,296, 318,138,-26,.97),
     cel("turn", 454,429,365,286, 248,148,-26,.96),
     cel("turn", 920,429,285,286, 153,156,0,.94)],
    [cel("turn", 8,748,437,485, 292,259,8,.95),
     cel("turn", 446,748,386,486, 250,269,8,.94),
     cel("turn", 935,748,270,492, 149,280,0,.93)]
  ];

  const motion = new WeakMap();
  function track(c, pose, facing, time) {
    const state = motion.get(c) || {yaw: 1, time: 0};
    const dt = Math.max(0, time - state.time);
    state.time = time;
    // Reverse through the same intermediate views if the player steers
    // back mid-turn. Leave the feet planted through the initial crouch.
    if (dt && (Math.abs(state.yaw) < 1 || (pose.phase > .08 && pose.landing > .11))) {
      // Finish an active bank before the paws reach the landing plane.
      const gap = facing - state.yaw;
      const step = Math.max(dt * 17, Math.abs(gap) * dt / (pose.landing + dt));
      state.yaw += Math.max(-step, Math.min(step, gap));
    }
    // A catch from below can arrive at any point in the rise. Pull the
    // legs back in from the pose that was visible at the instant of impact.
    let {phase, boostAge: age} = pose;
    if (age != null && age < .155) {
      if (state.boostAge == null || state.boostAge > age) state.from = state.phase;
      if (state.from != null) phase = mix(state.from, phase, smooth(age / .155));
    }
    state.boostAge = age;
    state.phase = phase;
    motion.set(c, state);
    return state;
  }

  function airborne(c, art, keys, phase, yaw, lean) {
    let {frame, height, pitch, x} = sample(keys, phase);
    pitch += lean;
    const side = Math.abs(yaw);
    let angle = pitch - frame.pitch;
    if (side < .84) {
      const row = pitch < -34 ? 0 : pitch < 1 ? 1 : 2;
      const column = side > .56 ? 0 : side > .19 ? 1 : 2;
      frame = turns[row][column];
      angle = (pitch - frame.pitch) * side;
      x *= side;
    }
    c.scale(yaw < 0 ? -1 : 1, 1);
    c.translate(x, -height);
    c.rotate(angle * radians);
    c.scale(frame.scale, frame.scale);
    c.drawImage(art[frame.sheet], frame.x,frame.y,frame.w,frame.h, -frame.px,-frame.py,frame.w,frame.h);
  }

  // Tail angles measured around the hip on the nine idle drawings. Carry
  // each painted plume to the handoff angle so its weight travels smoothly
  // on both sweeps. The paws and the bell remain in their own fixed layer.
  const angles = [-31,-22,-11,-5,5,17,18,24,37];
  const tailAngle = t => 3 - 34 * Math.cos(t * 2.4 + .22 * Math.sin(t * 3.2));
  function idle(c, rest, t, facing) {
    const breath = Math.sin(t * 2.45);
    const tail = tailAngle(t);
    let i = 0;
    while (i < 8 && tail > (angles[i] + angles[i+1]) * .5) i++;
    const row = i < 3 ? 0 : i < 6 ? 343 : i < 8 ? 1024 : 684;
    c.scale(1.105 * facing, 1.105);
    c.translate(-319, -309);

    c.save();
    c.translate(248,179);
    c.rotate((tail - angles[i]) * radians);
    c.translate(-248,-179);
    c.beginPath();
    c.moveTo(0,0);
    c.lineTo(270,0);
    c.bezierCurveTo(270,155,285,192,226,232);
    c.bezierCurveTo(214,248,213,286,186,334);
    c.lineTo(0,334);
    c.clip();
    c.drawImage(rest, (i%3)*512,row,286,338, 0,row ? 1 : 0,286,338);
    c.restore();

    c.save();
    c.beginPath();
    c.moveTo(264,94);
    c.lineTo(327,128);
    c.lineTo(458,128);
    c.lineTo(458,338);
    c.lineTo(180,338);
    c.lineTo(180,272);
    c.quadraticCurveTo(180,244,238,218);
    c.bezierCurveTo(257,199,260,150,264,94);
    c.clip();
    c.drawImage(rest, 512,343,512,340, 0,1,512,340);
    c.restore();

    const blink = (t + .42) % 4.7;
    const closed = blink < .13;
    c.translate(380,132);
    c.rotate((breath * 1.6 + Math.sin(t*1.07) * 1.8) * radians);
    c.translate(-380,-132);
    c.drawImage(rest, closed && blink >= .05 ? 787 : 275,
      closed ? 684 : 0, 205,130, 275,closed ? 1 : 0,205,130);
  }

  function draw(c, art, pose, t, x, y, width, facing, time = null) {
    c.save();
    c.translate(x, y);
    c.scale(width / 440, width / 440);
    if (!pose) {
      motion.delete(c);
      idle(c, art.rest, t, facing);
    } else {
      const state = time == null ? {yaw: facing, phase: pose.phase} : track(c, pose, facing, time);
      // Match the opening crouch to the tail position when Play was pressed.
      const raised = pose.first && tailAngle(t - (time ?? 0)) > 0;
      const keys = raised ? highStart : pose.first ? lowStart : rebound;
      airborne(c, art, keys, state.phase, state.yaw, time == null ? 0 : pose.lean);
    }
    c.restore();
  }

  globalThis.Fox = { draw, flying };
})();
