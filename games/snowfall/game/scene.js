(() => {
  "use strict";
  const tau = 2 * Math.PI;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = x => clamp(x) ** 2 * (3 - 2 * clamp(x));
  const wrap = (n, max) => ((n % max) + max) % max;
  const rand = Math.random;
  const spriteScale = .9;

  function sparkle(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x, y - r);
    for (const [dx, dy, tx, ty] of [[1,-1,.76,0],[1,1,0,1],[-1,1,-.76,0],[-1,-1,0,-1]]) {
      c.quadraticCurveTo(x + r * dx * .09, y + r * dy * .12, x + r * tx, y + r * ty);
    }
    c.fill();
  }

  function glow(color) {
    const disk = document.createElement("canvas");
    disk.width = disk.height = 192;
    const c = disk.getContext("2d");
    const gradient = c.createRadialGradient(96, 96, 0, 96, 96, 96);
    for (const [at, alpha] of [[0, 1], [.25, .66], [.55, .22], [1, 0]]) {
      gradient.addColorStop(at, "rgba(" + color + "," + alpha + ")");
    }
    c.fillStyle = gradient;
    c.fillRect(0, 0, 192, 192);
    return disk;
  }

  class SnowScene {
    constructor(canvas, game) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.game = game;
      this.art = {};
      this.reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      this.clock = this.lift = 0;
      this.blue = glow("145,222,255");
      this.ice = glow("235,252,255");
      this.amber = glow("255,181,54");
      this.shadow = glow("38,69,136");
      this.snow = Array.from({length: 340}, () => ({
        x: rand(), y: rand(), z: rand() ** 2, phase: rand() * tau, rate: .8 + rand() * .6
      }));
      this.stars = Array.from({length: 46}, () => ({
        x: rand(), y: rand() * .59, s: rand(), phase: rand() * tau
      }));
      this.reset();
      this.resize();
    }

    async load() {
      const keys = ["silver-clouds", "silver-clouds-portrait", "spruce", "snow", "asher", "rest", "air", "turn"];
      await Promise.all(keys.map(async key => {
        const image = new Image();
        image.src = "art/" + key + ".webp";
        try { await image.decode(); }
        catch { throw new Error("Couldn’t load " + image.getAttribute("src")); }
        this.art[key] = image;
        // These sheets first appear in rapid succession just after Play.
        // Prepare the pixels during loading so takeoff doesn't stall on
        // each first draw. A decoded image also works on older browsers.
        if (globalThis.createImageBitmap && ["turn", "air", "asher"].includes(key)) {
          try { this.art[key] = await createImageBitmap(image); }
          catch { /* Use the decoded image. */ }
        }
      }));
    }

    resize() {
      const w = this.w = Math.max(1, this.canvas.clientWidth);
      const h = this.h = Math.max(1, this.canvas.clientHeight);
      const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(5000000 / (w * h)));
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.ctx.setTransform(this.canvas.width / w, 0, 0, this.canvas.height / h, 0, 0);
      this.ctx.imageSmoothingQuality = "high";
      this.backdrop = null;
      const g = this.game;
      this.gap = h / g.viewHeight;
      this.groundY = h + g.floor * this.gap;
      this.r = spriteScale * Math.min(w * .049, Math.max(11, this.gap * .2));
      this.foxWidth = spriteScale * Math.min(w * .175, Math.max(42, this.gap * .815));
      g.radius = this.r / this.gap;
      // Include the full snowball and a little room around the outstretched paws.
      g.pawReach = this.foxWidth * .22 / w;
      g.reach = this.r / w + g.pawReach;
      // Keep high undersides in reach as the balls shrink on later rows.
      g.riseReach = this.foxWidth * .72 / this.gap;
      g.margin = Math.max(.085, .75 * this.foxWidth / w);
      this.count = this.reduced ? 20 : clamp(Math.round(w * h / 5200), 76, this.snow.length);
    }

    reset() {
      this.returnAt = this.game.phase === "over" && !this.reduced ? this.clock : -Infinity;
      this.returnLift = this.lift;
      this.facing = 1;
      this.lastX = .5;
      this.puffs = [];
      this.points = [];
      this.lift = 0;
      this.ground = 1;
      this.lastPlane = 0;
      this.fromBelow = false;
    }

    screenY(y) {
      return this.h - (y - this.game.camera) * this.gap;
    }

    puff(x, y, gold = false, points = 0, fromBelow = false, age = 0) {
      const birth = this.game.time - age;
      const amount = this.reduced ? 5 : gold ? 54 : 26;
      const radius = this.r * this.game.sizeAt(y) / this.gap;
      // Start the powder across the surface being struck. The opening
      // jump kicks up a shallower spray from the snowbank.
      for (let i = 0; i < amount; i++) {
        const side = i % 2 ? 1 : -1;
        const offset = rand() * .85;
        const speed = this.reduced ? .35 : gold ? 1.24 : 1;
        this.puffs.push({
          x, y: y - (points ? radius * (fromBelow ? 1.8 - rand() : .2 + rand()) : 0),
          dx: side * radius * offset, gold, birth,
          life: .33 + rand() * .48, size: .008 + rand() ** 2 * .022,
          vx: speed * side * (.7 + rand() * 1.5),
          vy: speed * (.3 + rand() * 1.7 - offset) * (fromBelow ? -.62 : 1),
          glint: gold && i % 4 === 1
        });
      }
      this.lastPlane = y;
      this.fromBelow = fromBelow;
      if (points) this.points.push({ x, y, gold, birth, fromBelow, text: "+" + points.toLocaleString("en-US") });
    }

    prepareSky() {
      const {width:w, height:h} = this.canvas, {art} = this;
      const portrait = w < h * .86;
      const sky = portrait ? art["silver-clouds-portrait"] : art["silver-clouds"];
      const dw = portrait ? w : clamp(h * sky.width / sky.height, w, w * 1.31);
      const left = (w - dw) * .51;
      // Paint once per viewport. Only open sky and the empty snow below
      // the village take up the extra height for the camera's travelling shot.
      const pan = this.pan = portrait ? .135 : .1;
      const back = this.backdrop = document.createElement("canvas");
      back.width = w;
      back.height = Math.ceil(h * (1 + pan));
      const c = back.getContext("2d", {alpha:false});
      c.imageSmoothingQuality = "high";
      const bands = portrait
        ? [[.067,.157],[.43,.52],[.79,.79],[.966,.966],[1,1+pan]]
        : [[.94,.94],[1,1+pan]];
      let sy = 0, y = 0;
      for (const [source, target] of bands) {
        const bottom = Math.round(sky.height * source);
        const dest = Math.ceil(h * target);
        c.drawImage(sky, 0,sy,sky.width,bottom-sy, left,y,dw,dest-y);
        sy = bottom;
        y = dest;
      }
    }

    sky() {
      const {ctx:c, w, h, clock:t} = this;
      if (!this.backdrop) this.prepareSky();
      const pan = this.pan * (1 - this.lift);
      c.save();
      c.resetTransform();
      c.drawImage(this.backdrop, 0, -pan * this.canvas.height);
      c.restore();
      // Small pinpoints keep the sky quiet behind the lettering and make
      // the brighter flashes around a collectible easy to distinguish.
      for (const star of this.stars) {
        const x = star.x * w;
        const y = (star.y + (.1 - pan) * .45) * h;
        const size = .6 + star.s ** 3 * 1.2;
        c.globalAlpha = (.42 + .24 * Math.sin(t * (1.1 + star.s) + star.phase)) * Math.min(1, w / 700);
        c.fillStyle = "#def4ff";
        c.fillRect(x, y, size, size);
      }
      c.globalAlpha = 1;
    }

    bank() {
      const {ctx:c, art, w, h, ground} = this;
      if (ground <= 0) return;
      const base = this.groundY;
      const drop = (1 - ground) * h * .56;
      const bh = Math.min(h * .64, w * .62);
      const top = base + drop - bh * .81;
      const seam = top + bh * 650 / 793;
      c.globalAlpha = clamp(ground * 2.5);
      const side = Math.min(.26 * w, bh * .53);
      const snowDepth = Math.max(bh * 143/793, h - seam + drop + 1);
      // Stretch only the central drift. The firs keep their silhouettes.
      for (const [sx, sw, dx, dw] of [[0,440,0,side], [440,1103,side,w-2*side], [1543,440,w-side,side]]) {
        c.drawImage(art.spruce, sx, 0, sw, 650, dx, top, dw+.5, seam-top+.5);
        c.drawImage(art.spruce, sx, 650, sw, 143, dx, seam, dw+.5, snowDepth);
      }
      c.globalAlpha = 1;
    }

    flakes(front) {
      const {ctx:c, w, h, clock:t} = this;
      const wind = t * 7;
      const f = clamp(h / 800, .65, 1.45);
      for (let i = 0; i < this.count; i++) {
        const flake = this.snow[i], {z, phase, rate} = flake;
        if ((z > .83) !== front) continue;
        const x = wrap(flake.x * w + wind * (z + .25) + Math.sin(t * rate + phase) * (4 + z * 14), w + 20) - 10;
        const parallax = (this.game.camera - this.game.floor) * this.gap * (.16 + z * .64);
        const y = wrap(flake.y * h + t * (13 + z * 53) * rate * f + parallax, h + 24) - 12;
        const r = (.52 + z * 2.05) * f;
        c.globalAlpha = (.47 + .22 * Math.sin(phase + t * rate)) * (front ? .77 : 1);
        if (front || i % 7 === 0) {
          c.drawImage(this.ice, x - 3.2*r, y - 3.2*r, 6.4*r, 6.4*r);
        } else {
          c.fillStyle = "#f3fcff";
          c.beginPath();
          c.arc(x, y, r, 0, tau);
          c.fill();
        }
      }
      c.globalAlpha = 1;
    }

    balls(preview) {
      const {game:g, ctx:c, art, w, clock:t} = this;
      for (const ball of g.balls) {
        const {row, gold} = ball;
        const alpha = row > 2 ? (preview ? 0 : smooth(g.time / .38)) : 1;
        if (alpha <= 0) continue;
        const r = this.r * g.sizeAt(row);
        const y = this.screenY(ball.y) + r;
        if (y + r * 2 < 0 || y - r * 2 > this.h) continue;
        const x = w * ball.x;
        // Let the white silhouette read when passing up through snow.
        // The ball returns to full brightness before the descent.
        const crossing = !preview && g.vy > 0
          ? smooth(g.vy / 1.6) * smooth(1 - Math.abs(x - g.x*w) / (this.foxWidth*.7 + r)) *
            smooth(1 - Math.abs(y - this.screenY(g.y) + this.foxWidth*.36) / (this.foxWidth*.56 + r))
          : 0;
        const opacity = alpha * smooth((y - .045*this.h) / (.10*this.h)) * (1 - .5*crossing);
        const approach = !preview && g.vy < 0 && g.y >= ball.y
          ? smooth(1 - (g.y - ball.y) / .55) * smooth(1 - Math.abs(g.x - ball.x) / g.reachAt(row))
          : 0;
        const shine = .58 + Math.sin(t * 2 + row) * .12 + approach * .3;
        c.globalAlpha = opacity * (gold ? .95 : shine);
        c.drawImage(gold ? this.amber : this.blue, x - 2*r, y - 2*r, r*4, r*4);
        c.globalAlpha = opacity;
        if (gold) {
          c.drawImage(art.snow, 1532, 12, 550, 675, x-r*1.03, y-r*1.48, r*2.06, r*2.53);
        } else {
          const left = row % 2 ? 48 : 768;
          c.drawImage(art.snow, left, 45, 630, 636, x-r*1.04, y-r*1.05, r*2.08, r*2.1);
        }
        if (approach > 0) {
          c.globalAlpha = opacity * approach * .58;
          c.drawImage(this.shadow, x - r*.64 + (g.x - ball.x)*w*.45, y - r*1.08, r*1.28, r*.39);
        }
        for (let i = 0; i < (gold ? 5 : 3); i++) {
          const pulse = Math.sin(t * (1.8 + i*.27) + row * 7 + i * 2.3);
          const angle = i * 2.4 + row * 6.98;
          const sx = x + Math.sin(angle) * r * (1.01 + i*.12);
          const sy = y + Math.cos(angle) * r * (1.01 + i*.12);
          c.globalAlpha = opacity * clamp(pulse);
          if (gold) sparkle(c, sx, sy, r * (i % 2 ? .14 : .24), "#ffe8a6");
          else {
            c.fillStyle = "#f2fdff";
            c.beginPath();
            c.arc(sx, sy, r * (.036 + i * .014), 0, tau);
            c.fill();
          }
        }
      }
      c.globalAlpha = 1;
    }

    fox(preview) {
      const {ctx:c, game:g, art, w, h, clock:t} = this;
      const idleWidth = spriteScale * Math.min(.226*h, .385*w);
      const intro = preview ? 1 : 1 - smooth((g.time - .045) / .37);
      const width = this.foxWidth + (idleWidth - this.foxWidth) * intro;
      // On narrow screens leave a sliver of sky between the first
      // snowball and the muzzle or the high sweep of the tail.
      const near = g.balls[0];
      const bias = intro && g.phase !== "over" && near?.row === 1
        ? Math.sign(.5 - near.x) * clamp(.57 + (this.r + 5 - w*Math.abs(.5 - near.x)) / idleWidth, 0, .15) : 0;
      // Center the standing silhouette, then release its offset before the
      // first possible catch, independently of the longer camera pullback.
      const offset = preview ? 1 : 1 - smooth(g.time / .15);
      const x = (preview ? .5 : g.x) * w + offset * width * (.135 + bias);
      const base = this.groundY + (1 - this.ground) * h * .56;
      let y = preview ? base : this.screenY(g.y);
      if (y > h + width) return;
      let pose;
      if (!preview) {
        const elapsed = g.flightTime;
        const remaining = g.timeToLanding();
        // An underside catch renews the jump in midair, skipping the crouch.
        const flight = this.fromBelow ? elapsed + .17 * clamp(1 - elapsed/g.apexTime) : elapsed;
        pose = Fox.flying(flight, !g.score, remaining, g.apexTime, this.fromBelow ? elapsed : null);
        // Briefly plant the paws on contact, then ease back into the arc.
        if (!this.fromBelow && elapsed < .165) {
          // Leave enough time for the paws to compress before the push.
          const contact = this.lastPlane === 0 ? base : this.screenY(this.lastPlane);
          y = contact + (y - contact) * smooth((elapsed - .044) / .121);
        }
      }
      if (intro > 0) {
        c.globalAlpha = .68 * intro;
        c.drawImage(this.shadow, w*.5 - width*(.435 - bias), base - width*.051, width, width*.116);
        c.globalAlpha = 1;
      }
      Fox.draw(c, art, pose, t, x, y, width, this.facing, this.reduced ? null : g.time);
    }

    particles() {
      const {ctx:c, w, h, gap} = this;
      const time = this.game.time;
      this.points = this.points.filter(p => time - p.birth < .86);
      this.puffs = this.puffs.filter(p => time - p.birth < p.life);
      // A soft flash briefly holds the volume of the broken snowball.
      if (!this.reduced) for (const p of this.points) {
        const age = time - p.birth;
        if (age > .25) continue;
        const radius = this.r * this.game.sizeAt(p.y);
        const spread = smooth(age / .25);
        const size = radius * (1.45 + spread);
        c.globalAlpha = .8 * (1 - spread);
        c.drawImage(p.gold ? this.amber : this.ice,
          w*p.x - size, this.screenY(p.y) + radius*(p.fromBelow ? 1.36 : .64) - size*.66, size*2, size*1.32);
      }
      for (const p of this.puffs) {
        const age = time - p.birth;
        const k = 1 - age / p.life;
        const x = w * p.x + (p.dx + p.vx * age / (1 + age * 1.4)) * gap;
        const y = this.screenY(p.y + age * (p.vy - age * 2.45));
        const r = gap * p.size * (.4 + k);
        c.globalAlpha = smooth(k * 1.45);
        const color = p.gold ? "#ffe89c" : "#e4f9ff";
        if (p.glint) sparkle(c, x, y, r * (1.7 + Math.sin((1-k)*Math.PI)), color);
        else {
          c.fillStyle = color;
          c.beginPath();
          c.arc(x, y, r, 0, tau);
          c.fill();
        }
      }
      c.globalAlpha = 1;
      if (!this.points.length) return;
      c.save();
      c.textAlign = "center";
      c.lineJoin = "round";
      c.strokeStyle = "#0620479c";
      for (const p of this.points) {
        const age = time - p.birth;
        const radius = this.r * this.game.sizeAt(p.y);
        c.globalAlpha = smooth((age-.05)/.1) * smooth((.86-age)*3.1);
        const font = clamp(.04*h, 22, 44) * (p.gold ? 1.28 : 1);
        c.font = "650 " + font + "px 'Dancing Script', cursive";
        c.lineWidth = font * .12;
        c.fillStyle = p.gold ? "#ffe59d" : "#ffffff";
        const offset = c.measureText(p.text).width/2 + 5;
        // Let the fox clear the broken ball before the value floats up.
        const x = clamp(w*p.x, offset, w-offset);
        const y = this.screenY(p.y + age*.54) + radius + font*.4;
        c.strokeText(p.text, x, y);
        c.fillText(p.text, x, y);
      }
      c.restore();
      c.globalAlpha = 1;
    }

    render(dt, view) {
      const g = this.game;
      const preview = view === "ready" || view === "over";
      if (!this.reduced) this.clock += dt;
      this.lift = preview ? this.returnLift * (1 - smooth((this.clock - this.returnAt) / .42))
        : smooth((g.time - .08) / (g.apexTime - .08));
      this.ground = 1 - this.lift;
      if (!preview) {
        // Measure a turn from the furthest point travelled. Tiny steering
        // corrections around a landing should not flip the whole sprite.
        const travel = (g.x - this.lastX) * this.facing * this.w;
        if (travel < -this.foxWidth * .11) this.facing *= -1;
        if (travel > 0 || travel < -this.foxWidth * .11) this.lastX = g.x;
      }
      this.sky();
      this.flakes(false);
      this.bank();
      if (view !== "over") this.balls(preview);
      this.fox(preview);
      this.particles();
      this.flakes(true);
    }
  }

  globalThis.SnowScene = SnowScene;
})();
