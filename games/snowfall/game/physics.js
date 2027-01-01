(() => {
  "use strict";

  const HEIGHT = 2.16;
  const APEX = 0.76;
  const GRAVITY = 2 * HEIGHT / (APEX * APEX);
  const FLOOR = -0.99;
  const clamp = x => Math.max(0, Math.min(1, x));
  const ramp = (x, span) => x <= 0 ? 0 : x < span ? x * x / (2 * span) : x - span / 2;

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
      this.x = this._target = 0.5;
      this._driving = false;
      this._flight = 0;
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

    get flightTime() {
      return this._flight;
    }

    _launch() {
      this._flight = 0;
      this._peak = this.y + HEIGHT;
      // The fox can reverse in an instant. The camera coasts to a stop on a
      // landing and carries its upward velocity through chained underside hits.
      this._launchSpeed = this._cameraSpeed;
      this._brake = this._launchSpeed < 0
        ? Math.min(.12, 2 * (this.camera - FLOOR) / -this._launchSpeed) : 0;
      this._launchCamera = this.camera + this._launchSpeed * this._brake / 2;
      this._high = Math.max(this._launchCamera, this._peak - 0.60 * this.viewHeight);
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

    _planMove({ x, vx, _move }, rising) {
      const target = this._target;
      const dx = target - x;
      const distance = Math.abs(dx);
      const speed = Math.abs(vx);
      if (speed && vx * dx <= 0) {
        // On reversal, coast briefly to a stop before changing direction.
        // Keep this brake even if the pointer continues moving away.
        if (_move?.braking) return _move;
        const room = vx > 0 ? 1 - x : x;
        const duration = Math.min(.055, 2 * room / speed);
        const stop = x + vx * duration / 2;
        return { from: x, to: stop, velocity: vx, duration, age: 0, braking: true };
      }
      if (this._driving) {
        // A held arrow has a constant cruise speed between two short ramps.
        // Plan it once so steering is independent of keyboard repeat and FPS.
        const rate = rising ? 1.08 : .96;
        const ramp = Math.min(.12, distance / (rate + speed / 2));
        const duration = ramp + (distance - speed * ramp / 2) / rate;
        return { from: x, to: target, velocity: vx, duration, age: 0, rate: Math.sign(dx) * rate, ramp };
      }
      // Small corrections respond quickly. Long sweeps get time to accelerate.
      let duration = (.07 + .415 * distance ** .65) * (rising ? 1 : 1.32);
      if (speed) duration = Math.min(duration, 2.5 * distance / speed);
      return { from: x, to: target, velocity: vx, duration, age: 0 };
    }

    _steer(dt, rising, body = this) {
      while (dt > 0) {
        if (body.x === this._target && !body.vx) return;
        if (body._move?.to !== this._target || !!body._move?.rate !== this._driving) {
          body._move = this._planMove(body, rising);
        }
        const move = body._move;
        const remaining = move.duration - move.age;
        if (dt >= remaining) {
          body.x = move.to;
          body.vx = 0;
          body._move = null;
          dt -= remaining;
          continue;
        }
        move.age += dt;
        if (move.rate) {
          const { age, duration, ramp, rate, velocity } = move;
          if (age < ramp) {
            body.vx = velocity + (rate - velocity) * age / ramp;
            body.x = move.from + (velocity + body.vx) * age / 2;
          } else if (age > duration - ramp) {
            body.vx = rate * (duration - age) / ramp;
            body.x = move.to - body.vx * (duration - age) / 2;
          } else {
            body.vx = rate;
            body.x = move.from + (velocity - rate) * ramp / 2 + rate * age;
          }
          return;
        }
        // Cubic Hermite with current velocity at the start and zero at
        // the end. Rerouting mid-drag preserves both position and velocity.
        const t = move.age / move.duration;
        const dx = move.to - move.from;
        body.x = move.from + dx * t*t*(3 - 2*t) + move.velocity * move.duration * t*(1-t)**2;
        body.vx = (1-t) * (6*t*dx / move.duration + move.velocity * (1-3*t));
        return;
      }
    }

    _futureX(dt, rising) {
      const body = { x: this.x, vx: this.vx, _move: this._move && { ...this._move } };
      this._steer(dt, rising, body);
      return body.x;
    }

    _sideContact(ball, rising, start, limit) {
      // Check relative motion during the overlap, including a turn or a
      // moving ornament. Bracket the first touch, then refine its time.
      const reach = this.reachAt(ball.row);
      const offsetAt = t => t === 0 ? this.x - ball.x
        : this._futureX(t, rising) - this.ornamentX(ball, this.time + t);
      const offset = offsetAt(start);
      if (Math.abs(offset) <= reach + 1e-10) return start;
      const side = Math.sign(offset);
      const crossed = t => side * offsetAt(t) <= reach;
      let lo = start;
      while (lo < limit) {
        let hi = Math.min(limit, lo + 1/240);
        if (!crossed(hi)) {
          lo = hi;
          continue;
        }
        while (hi - lo > 1e-10) {
          const mid = (lo + hi) / 2;
          if (crossed(mid)) hi = mid;
          else lo = mid;
        }
        return hi;
      }
      return Infinity;
    }

    _nextLanding(limit) {
      // A late sideways catch still counts while the paws are within the
      // top half-radius. Use the same window for the animation and the hit.
      for (let i = this.balls.length - 1; i >= 0; i--) {
        const ball = this.balls[i];
        const drop = this._peak - ball.y;
        if (drop < 0) continue;
        const start = APEX + Math.sqrt(2 * drop / GRAVITY) - this._flight;
        if (start > limit + 1e-10) break;
        const depth = this.radius * this.sizeAt(ball.row) * .5;
        const end = APEX + Math.sqrt(2 * (drop + depth) / GRAVITY) - this._flight;
        if (end < 0) continue;
        const eta = this._sideContact(ball, false, Math.max(0, start), Math.min(limit, end));
        if (eta !== Infinity) return { ball, eta };
      }
      return null;
    }

    timeToLanding() {
      if (this.vy >= 0) return Infinity;
      return this._nextLanding(Infinity)?.eta ?? Infinity;
    }

    _place(row) {
      const m = this.margin;
      const width = 1 - 2 * m;
      if (row <= 2) {
        const left = row === 1 ? this.random() < 0.5 : this._lastX > 0.5;
        // The raised idle tail sweeps through row one on narrow screens.
        // Keep that ball farther out, leaving the next row free to vary.
        const outer = Math.max(.175, m);
        const inner = Math.max(outer, .31 - Math.max(0, m - .09) * (row === 1 ? 2 : 1.12));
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
      const speed = Math.max(0, this._launchSpeed);
      this.camera = this._launchCamera;
      this._cameraSpeed = 0;
      if (rise > 0) {
        // Delay a small pan only from rest. A moving camera must continue
        // immediately, even when a new jump begins before the previous apex.
        const duration = speed ? Math.min(APEX, 3 * rise / speed)
          : APEX * Math.sqrt(Math.min(1, (rise + 0.35) / HEIGHT));
        const p = clamp((this._flight - (speed ? 0 : APEX - duration)) / duration);
        this.camera += rise * p*p*(3 - 2*p) + speed * duration * p*(1-p)**2;
        this._cameraSpeed = (1-p) * (6*p*rise / duration + speed * (1-3*p));
      }
      if (this._flight < this._brake) {
        const remaining = this._brake - this._flight;
        const velocity = this._launchSpeed * remaining / this._brake;
        this.camera -= velocity * remaining / 2;
        this._cameraSpeed += velocity;
      }
      this._fill();
      if (this._flight === APEX) {
        // A retained ornament may be far below a long chain of consumed ones.
        // Track the fox down only as far as needed to show that last chance.
        this._low = Math.max(FLOOR, Math.min(this._high, this.balls[0].y - 0.22 * this.viewHeight));
        // Start braking sooner on deep drops. At the final reachable ball
        // the view has already come to rest, even at high fall speeds.
        const speedAtLow = Math.sqrt(2 * GRAVITY * (this._peak - this._low));
        this._span = Math.min(this._peak - this._high - .22 * this.viewHeight,
          Math.max(1, speedAtLow * .13));
      }
    }

    _descend() {
      const span = this._span;
      const edge = this.y - .22 * this.viewHeight - span;
      const start = this._high - edge, stop = this._low - edge;
      this.camera = this._high - ramp(start, span) + ramp(stop, span);
      this._cameraSpeed = this.vy * (clamp(start / span) - clamp(stop / span));
    }

    step(dt, targetX = this.x, driving = false) {
      const events = [];
      if (!Number.isFinite(dt)) return events;
      this._target = Number.isFinite(targetX) ? clamp(targetX) : this.x;
      this._driving = !!driving;

      // Split at exact contact heights and the apex, retaining leftover time.
      // Sweep sideways movement on both the rise and the landing.
      while (this.phase === "playing" && dt > 0) {
        const rising = this._flight < APEX;
        let ball;
        let end = APEX;
        if (rising && this.riseReach !== null) {
          for (const candidate of this.balls) {
            if (candidate.y <= this.y + 1e-9) continue;
            const contact = this._underside(candidate);
            if (contact > this._peak) break;
            if (contact > this.y + 1e-9) {
              end = APEX - Math.sqrt(2 * (this._peak - contact) / GRAVITY);
            } else {
              if (candidate.y < this._peak) {
                end = Math.min(end, APEX - Math.sqrt(2 * (this._peak - candidate.y) / GRAVITY));
              }
              const touch = this._sideContact(candidate, true, 0, Math.min(dt, end - this._flight));
              end = Math.min(end, this._flight + touch);
            }
            break;
          }
        } else if (!rising) {
          const landing = this._nextLanding(dt);
          ball = landing?.ball;
          end = landing ? this._flight + landing.eta
            : APEX + Math.sqrt(2 * (this._peak - (this._low - 2)) / GRAVITY);
        }

        const duration = end - this._flight;
        const crossing = dt >= duration - 1e-10;
        const elapsed = crossing ? duration : dt;
        this._flight = crossing ? end : this._flight + elapsed;
        this.time += elapsed;
        this._steer(elapsed, rising);
        const fall = this._flight - APEX;
        this.y = this._peak - GRAVITY * fall * fall / 2;
        this.vy = -GRAVITY * fall;
        if (rising) this._scroll();
        else this._descend();
        for (const b of this.balls) if (b.gold) b.x = this.ornamentX(b, this.time);
        dt -= elapsed;
        if (rising) {
          if (this.riseReach === null) continue;
          ball = this.balls.find(b => b.y >= this.y - 1e-9 &&
            this._underside(b) <= this.y + 1e-9 && Math.abs(this.x - b.x) <= this.reachAt(b.row) + 1e-10);
          if (!ball) continue;
        } else {
          if (!crossing) continue;
          // Plant the paws on the surface for a full rebound, even on a graze.
          this.y = ball ? ball.y : this._low - 2;
        }
        if (!ball) {
          this.phase = "over";
          events.push({ type: "over" });
        } else {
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
