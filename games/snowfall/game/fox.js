(() => {
  "use strict";
  // Source sheet, crop x/y/w/h, paw anchor in sheet pixels and scale.
  const atlas = {
    crouch: ["asher", 847, 58, 392, 215, 1088, 264, 1.22],
    launch: ["asher", 17, 307, 373, 326, 248, 623, 1.23],
    rise1: ["asher", 431, 299, 381, 301, 652, 591, 1.24],
    rise2: ["asher", 849, 314, 382, 242, 1081, 547, 1.26],
    apex: ["asher", 11, 630, 389, 222, 250, 843, 1.24],
    glide: ["asher", 417, 635, 415, 211, 649, 837, 1.22],
    fall: ["asher", 847, 658, 391, 230, 1065, 879, 1.24],
    brake: ["asher", 21, 925, 370, 310, 247, 1226, 1.24],
    touch: ["asher", 432, 924, 368, 307, 655, 1223, 1.25],
    land: ["asher", 860, 942, 361, 274, 1080, 1208, 1.25],
    rest0: ["rest", 0, 0, 512, 343, 319, 309, 1.105],
    rest1: ["rest", 512, 0, 512, 343, 831, 309, 1.105],
    rest2: ["rest", 1024, 0, 512, 343, 1343, 309, 1.105],
    rest3: ["rest", 0, 343, 512, 341, 319, 651, 1.105],
    rest4: ["rest", 512, 343, 512, 341, 831, 651, 1.105],
    rest5: ["rest", 1024, 343, 512, 341, 1343, 651, 1.105],
    rest6: ["rest", 0, 1024, 512, 340, 319, 1332, 1.105],
    rest7: ["rest", 512, 1024, 512, 340, 831, 1332, 1.105],
    rest8: ["rest", 1024, 684, 512, 340, 1343, 992, 1.105],
    rest9: ["rest", 0, 684, 512, 340, 319, 992, 1.105],
    rest10: ["rest", 512, 684, 512, 340, 831, 992, 1.105],
    compress: ["air", 13, 58, 388, 224, 249, 272, 1.22],
    push: ["air", 426, 37, 384, 245, 660, 272, 1.23],
    spring: ["air", 849, 5, 374, 297, 1084, 292, 1.24],
    climb: ["air", 17, 316, 372, 294, 239, 600, 1.24],
    gather: ["air", 423, 318, 392, 233, 663, 541, 1.25],
    float: ["air", 841, 331, 398, 199, 1087, 518, 1.24],
    unfold: ["air", 12, 639, 387, 216, 249, 845, 1.24],
    extend: ["air", 409, 639, 421, 200, 651, 829, 1.22],
    descend: ["air", 841, 625, 399, 262, 1066, 877, 1.24],
    dive: ["air", 19, 906, 369, 330, 242, 1226, 1.24],
    absorb: ["air", 421, 913, 374, 314, 648, 1217, 1.25],
    recover: ["air", 851, 949, 379, 269, 1084, 1208, 1.23]
  };
  // Use matched, open-eyed drawings on the return sweep so a blink is
  // a single short gesture, independent of the rate of the tail movement.
  const swish = [0,0,1,2,3,4,5,6,7,8,8,8,7,6,5,4,3,2,1,0];
  function idlePose(time) {
    const frame = Math.floor(time*9) % (swish.length * 2);
    if (frame === 7 || frame === 8) return frame === 7 ? "rest9" : "rest10";
    return "rest" + swish[frame % swish.length];
  }

  // Timed airborne drawings. Hold the dive on long falls. Only advance
  // into the last two drawings when a landing is actually within reach.
  const jump = [
    [.03, "land"], [.06, "recover"], [.091, "push"], [.129, "spring"],
    [.171, "launch"], [.218, "climb"], [.263, "rise1"], [.311, "rise2"],
    [.357, "gather"], [.405, "apex"], [.451, "unfold"], [.497, "float"],
    [.558, "glide"], [.632, "extend"], [.693, "fall"], [.77, "descend"],
    [.87, "brake"], [Infinity, "dive"]
  ];

  function flying(elapsed, first, landing, apexTime) {
    // The drawings were timed to a 650 ms ascent. Keep the stretch at the
    // top of the arc as the jump cadence changes.
    elapsed *= .65 / apexTime;
    if (elapsed < .06 && first) return elapsed < .025 ? "compress" : "crouch";
    if (landing < .023) return "absorb";
    if (landing < .048) return "touch";
    if (landing < .079) return "dive";
    if (landing < .104 && elapsed < .77) return "brake";
    return jump.find(([until]) => elapsed < until)[1];
  }

  // Register the chest and muzzle across sheets as the legs fold and
  // extend in flight. Keep the original paw anchors through contact.
  const lift = {spring:-16, launch:-19, climb:6, rise1:-12, rise2:24,
    gather:21, apex:34, unfold:28, float:45, glide:30, extend:32,
    fall:-6, descend:-5};
  const shift = {rise1:-8, glide:-11, extend:-10, fall:-17, descend:-13, dive:5};

  function draw(c, art, pose, t, x, y, width, facing) {
    if (!pose) pose = idlePose(t);
    const [sheet, sx, sy, sw, sh, ax, ay, size] = atlas[pose];
    const unit = width * size / 440;
    c.save();
    c.translate(x, y);
    c.scale(unit * facing, unit);
    c.drawImage(art[sheet], sx, sy, sw, sh, sx - ax + (shift[pose] || 0), sy - ay - (lift[pose] || 0), sw, sh);
    c.restore();
  }

  globalThis.Fox = { draw, flying };
})();
