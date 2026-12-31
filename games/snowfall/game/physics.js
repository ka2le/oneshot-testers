(() => {
  "use strict";

  const HEIGHT = 2.16;
  const APEX = 0.76;
  const GRAVITY = 2 * HEIGHT / (APEX * APEX);
  const FLOOR = -0.99;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ramp = x => x <= 0 ? 0 : x < 1 ? x * x / 2 : x - 0.5;

  class Ascent {
    constructor({ random = Math.random, radius = 0.19, reach = 0.025 } = {}) {
      this.random = random;
      this.radius = radius;
      this.reach = reach;
      this.margin = 0.09;
      this.viewHeight = 7.5;
      this.apexTime = APEX;
      this.floor = FLOOR;
      this.pawReach = 0;
      this.riseReach = .5;
      this.reset();
    }

    reset() {
      this.phase = "ready";
      this.score = this.time = this.y = this.vy = this.vx = 0;
      this.x = 0.5;
      this._move = null;
      this.camera = FLOOR;
      this._cameraSpeed = 0;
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
      // Keep tracking smoothly when multiple underside hits chain mid-jump.
      this._launchSpeed = this.vy > 0 ? this._cameraSpeed : 0;
      this._high = Math.max(this.camera, this._peak - 0.60 * this.viewHeight);
      this.vy = GRAVITY * APEX;
    }

    sizeAt(row) {
      // Tie size to the row so a skipped ball never changes under the player.
      return .82 + .18 * Math.exp(-Math.max(0, row - 1) / 100);
    }

    reachAt(row) {
      return this.pawReach + (this.reach - this.pawReach) * this.sizeAt(row);
    }

    ornamentX(ball, atTime) {
      if (!ball.gold) return ball.x;
      return .5 + (.5 - this.margin) * Math.sin(this._angles.get(ball) + 1.25 * atTime);
    }

    _underside(ball) {
      return ball.y - 2 * this.radius * this.sizeAt(ball.row) - this.riseReach;
    }

    _planMove(target, rising) {
      const dx = target - this.x;
      const distance = Math.abs(dx);
      const speed = Math.abs(this.vx);
      if (speed && this.vx * dx <= 0) {
        // On reversal, coast briefly to a stop before changing direction.
        // Keep this brake even if the pointer continues moving away.
        if (this._move?.braking) return this._move;
        const room = this.vx > 0 ? 1 - this.x : this.x;
        const duration = Math.min(.055, 2 * room / speed);
        const stop = this.x + this.vx * duration / 2;
        return { from: this.x, to: stop, velocity: this.vx, duration, age: 0, braking: true };
      }
      // Small corrections respond quickly. Long sweeps get time to accelerate.
      let duration = (.07 + .415 * distance ** .65) * (rising ? 1 : 1.32);
      if (speed) duration = Math.min(duration, 2.5 * distance / speed);
      return { from: this.x, to: target, velocity: this.vx, duration, age: 0 };
    }

    _steer(dt, target, rising) {
      while (dt > 0) {
        if (this.x === target && !this.vx) return;
        if (this._move?.to !== target) this._move = this._planMove(target, rising);
        const move = this._move;
        const remaining = move.duration - move.age;
        if (dt >= remaining) {
          this.x = move.to;
          this.vx = 0;
          this._move = null;
          dt -= remaining;
          continue;
        }
        // Cubic Hermite with current velocity at the start and zero at
        // the end. Rerouting mid-drag preserves both position and velocity.
        move.age += dt;
        const t = move.age / move.duration;
        const dx = move.to - move.from;
        this.x = move.from + dx * t*t*(3 - 2*t) + move.velocity * move.duration * t*(1-t)**2;
        this.vx = (1-t) * (6*t*dx / move.duration + move.velocity * (1-3*t));
        return;
      }
    }

    timeToLanding() {
      if (this.vy >= 0) return Infinity;
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const b = this.balls[i];
        if (b.y <= this.y) {
          const eta = (this.vy + Math.sqrt(this.vy ** 2 + 2 * GRAVITY * (this.y - b.y))) / GRAVITY;
          if (Math.abs(this.x - this.ornamentX(b, this.time + eta)) <= this.reachAt(b.row)) return eta;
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
        const speed = this._launchSpeed;
        this.camera = this._launchCamera + rise * p*p*(3 - 2*p) + speed * duration * p*(1-p)**2;
        this._cameraSpeed = (1-p) * (6*p*rise / duration + speed * (1-3*p));
      } else {
        this._cameraSpeed = 0;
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

      // Split at exact contact heights and the apex, retaining leftover time.
      // While passing through a row, also catch sideways movement into the
      // underside, including a moving ornament crossing Asher's path.
      while (this.phase === "playing" && dt > 0) {
        const rising = this._flight < APEX;
        let ball;
        let end = APEX;
        let plane;
        if (rising && this.riseReach !== null) {
          for (const candidate of this.balls) {
            if (candidate.y <= this.y + 1e-9) continue;
            const contact = this._underside(candidate);
            if (contact > this._peak) break;
            if (contact > this.y + 1e-9) {
              end = APEX - Math.sqrt(2 * (this._peak - contact) / GRAVITY);
            } else {
              end = Math.min(end, this._flight + 1/240);
              if (candidate.y < this._peak) {
                end = Math.min(end, APEX - Math.sqrt(2 * (this._peak - candidate.y) / GRAVITY));
              }
            }
            break;
          }
        } else if (!rising) {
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
        this._steer(elapsed, target, rising);
        const fall = this._flight - APEX;
        this.y = this._peak - GRAVITY * fall * fall / 2;
        this.vy = -GRAVITY * fall;
        if (rising) {
          this._scroll();
        } else {
          const edge = this.y - 0.32 * this.viewHeight;
          this.camera = this._high - ramp(this._high - edge) + ramp(this._low - edge);
        }
        for (const b of this.balls) if (b.gold) b.x = this.ornamentX(b, this.time);
        dt -= elapsed;
        if (rising) {
          if (this.riseReach === null) continue;
          ball = this.balls.find(b => b.y >= this.y - 1e-9 &&
            this._underside(b) <= this.y + 1e-9 && Math.abs(this.x - b.x) <= this.reachAt(b.row));
          if (!ball) continue;
        } else {
          if (!crossing) continue;
          this.y = plane;
        }
        if (!ball) {
          this.phase = "over";
          events.push({ type: "over" });
        } else if (Math.abs(this.x - ball.x) <= this.reachAt(ball.row)) {
          const points = ball.row * (ball.gold ? 100 : 10);
          this.score += points;
          this.balls.splice(this.balls.indexOf(ball), 1);
          const event = { type: "bounce", ...ball, points };
          if (rising) event.fromBelow = true;
          events.push(event);
          this._launch();
        }
      }
      return events;
    }
  }

  globalThis.Ascent = Ascent;
})();
