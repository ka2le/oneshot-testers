(() => {
  "use strict";

  const HEIGHT = 2.16;
  const APEX = 0.65;
  const GRAVITY = 2 * HEIGHT / (APEX * APEX);
  const FLOOR = -0.78;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ramp = x => x <= 0 ? 0 : x < 1 ? x * x / 2 : x - 0.5;

  class Ascent {
    constructor({ random = Math.random, radius = 0.19, reach = 0.025 } = {}) {
      this.random = random;
      this.radius = radius;
      this.reach = reach;
      this.margin = 0.09;
      this.viewHeight = 5.65;
      this.reset();
    }

    reset() {
      this.phase = "ready";
      this.score = this.time = this.y = this.vy = 0;
      this.x = 0.5;
      this.camera = FLOOR;
      this.balls = [];
      this._nextRow = 1;
      this._angles = new WeakMap();
      this._fill();
    }

    start() {
      if (this.phase !== "ready") return;
      this.phase = "playing";
      this._launch();
    }

    _launch() {
      this._flight = 0;
      this._peak = this.y + HEIGHT;
      this._launchCamera = this.camera;
      this._high = Math.max(this.camera, this._peak - 0.60 * this.viewHeight);
      this.vy = GRAVITY * APEX;
    }

    timeToLanding() {
      if (this.vy >= 0) return Infinity;
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.y <= this.y && Math.abs(this.x - b.x) <= this.reach) {
          return (this.vy + Math.sqrt(this.vy ** 2 + 2 * GRAVITY * (this.y - b.y))) / GRAVITY;
        }
      }
      return Infinity;
    }

    _place(row) {
      const m = this.margin;
      const width = 1 - 2 * m;
      if (row <= 2) {
        const left = row === 1 ? this.random() < 0.5 : this._lastX > 0.5;
        // Leave the central starting patch clear on small screens.
        const outer = Math.max(.175, m);
        const inner = Math.max(outer, .31 - Math.max(0, m - .09) * 1.12);
        const offset = outer + (inner - outer) * this.random();
        return left ? offset : 1 - offset;
      }

      // Sample the two remaining intervals directly, even with a constant RNG.
      const gap = Math.min(0.20, width * 0.30);
      const left = Math.min(width, Math.max(0, this._lastX - gap - m));
      const right = Math.min(width, Math.max(0, 1 - m - this._lastX - gap));
      const u = this.random() * (left + right);
      return u < left ? m + u : 1 - m - (u - left);
    }

    _fill() {
      while (this._nextRow <= this.camera + this.viewHeight + 1 + 2 * this.radius) {
        const row = this._nextRow++;
        const x = this._lastX = this._place(row);
        const ball = { row, x, y: row, gold: row % 50 === 0 };
        if (ball.gold) {
          const position = clamp((x - this.margin) / (1 - 2 * this.margin));
          this._angles.set(ball, Math.asin(2 * position - 1));
        }
        this.balls.push(ball);
      }
      // The top of an ornament is its landing plane. Keep one below the view.
      while (this.balls.length > 1 && this.balls[1].y < this.camera) this.balls.shift();
    }

    _scroll() {
      const rise = this._high - this._launchCamera;
      if (rise > 0) {
        const duration = APEX * Math.sqrt(Math.min(1, (rise + 0.35) / HEIGHT));
        const p = clamp(1 - (APEX - this._flight) / duration);
        this.camera = this._launchCamera + rise * p * p * (3 - 2 * p);
      }
      this._fill();
      if (this._flight === APEX) {
        // A retained ornament may be far below a long chain of consumed ones.
        // Track the fox down only as far as needed to show that last chance.
        this._low = Math.max(FLOOR, Math.min(this._high, this.balls[0].y - 0.22 * this.viewHeight));
      }
    }

    step(dt, targetX = this.x) {
      const events = [];
      if (!Number.isFinite(dt)) return events;
      const target = Number.isFinite(targetX) ? clamp(targetX) : this.x;

      // Split at the apex and descending row crossings, so even long frames
      // use the actual horizontal positions at contact and retain leftover time.
      while (this.phase === "playing" && dt > 0) {
        const rising = this._flight < APEX;
        let ball;
        let end = APEX;
        let plane;
        if (!rising) {
          for (let i = this.balls.length - 1; i >= 0; --i) {
            if (this.balls[i].y < this.y) {
              ball = this.balls[i];
              break;
            }
          }
          plane = ball ? ball.y : this._low - 2;
          end += Math.sqrt(2 * (this._peak - plane) / GRAVITY);
        }

        const duration = end - this._flight;
        const crossing = dt >= duration - 1e-10;
        const elapsed = crossing ? duration : dt;
        this._flight = crossing ? end : this._flight + elapsed;
        this.time += elapsed;
        this.x += (target - this.x) * (1 - Math.exp(-(rising ? 24 : 16) * elapsed));
        const fall = this._flight - APEX;
        this.y = this._peak - GRAVITY * fall * fall / 2;
        this.vy = -GRAVITY * fall;
        if (rising) {
          this._scroll();
        } else {
          const edge = this.y - 0.32 * this.viewHeight;
          this.camera = this._high - ramp(this._high - edge) + ramp(this._low - edge);
        }
        for (const ornament of this.balls) {
          if (ornament.gold) {
            const angle = this._angles.get(ornament) + 1.25 * this.time;
            ornament.x = 0.5 + (0.5 - this.margin) * Math.sin(angle);
          }
        }
        dt -= elapsed;
        if (rising || !crossing) continue;

        this.y = plane;
        if (!ball) {
          this.phase = "over";
          events.push({ type: "over" });
        } else if (Math.abs(this.x - ball.x) <= this.reach) {
          const points = ball.row * (ball.gold ? 100 : 10);
          this.score += points;
          this.balls.splice(this.balls.indexOf(ball), 1);
          events.push({ type: "bounce", ...ball, points });
          this._launch();
        }
      }
      return events;
    }
  }

  globalThis.Ascent = Ascent;
})();
