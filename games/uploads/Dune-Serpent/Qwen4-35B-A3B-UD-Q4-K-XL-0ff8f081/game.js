"use strict";

const COLS = 21;
const ROWS = 21;
const CELL = 30;
const CANVAS_PX = COLS * CELL;

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const overlayBtn = document.getElementById("overlayBtn");
const pauseBtn = document.getElementById("pauseBtn");

const TICK_START = 140;
const TICK_MIN = 85;

let snake, dir, dirQueue, food, score, best, status, tickMs, acc, lastTime;
let decorations = [];
let manual = false;
let pops = [];
let countdownUntil = 0;
let lastScoreShown = 0;
let prevSnake = [];
let particles = [];
let shakeUntil = 0;
let lastCount = 4;

best = Number(localStorage.getItem("duneSerpentBest") || 0);

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildDecorations() {
  const rnd = mulberry32(20261204);
  decorations = [];
  for (let i = 0; i < 10; i++) {
    decorations.push({
      type: "dune",
      x: rnd() * CANVAS_PX,
      y: rnd() * CANVAS_PX,
      w: 90 + rnd() * 160,
      h: 16 + rnd() * 22,
      a: 0.10 + rnd() * 0.08,
    });
  }
  for (let i = 0; i < 7; i++) {
    decorations.push({
      type: "pebble",
      x: rnd() * CANVAS_PX,
      y: rnd() * CANVAS_PX,
      r: 2 + rnd() * 3.5,
      a: 0.18 + rnd() * 0.14,
    });
  }
  for (let i = 0; i < 4; i++) {
    decorations.push({
      type: "cactus",
      x: 20 + rnd() * (CANVAS_PX - 40),
      y: 20 + rnd() * (CANVAS_PX - 40),
      s: 0.7 + rnd() * 0.5,
      a: 0.22 + rnd() * 0.1,
    });
  }
}

function reset() {
  const cx = Math.floor(COLS / 2);
  const cy = Math.floor(ROWS / 2);
  snake = [
    { x: cx, y: cy },
    { x: cx - 1, y: cy },
    { x: cx - 2, y: cy },
  ];
  dir = { x: 1, y: 0 };
  dirQueue = [];
  score = 0;
  tickMs = TICK_START;
  acc = 0;
  status = "ready";
  pops = [];
  particles = [];
  prevSnake = snake.map((s) => ({ ...s }));
  placeFood();
  updateHud();
  showOverlay("DUNE SERPENT", "Steer with WASD or arrows. Eat the desert fruit, avoid the walls and your tail.", "START", "ready");
}

function placeFood() {
  const free = [];
  const taken = new Set(snake.map((s) => s.x + "," + s.y));
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!taken.has(x + "," + y)) free.push({ x, y });
    }
  }
  food = free[Math.floor(Math.random() * free.length)];
}

let overlayFadeTimer = 0;

function showOverlay(title, text, btnLabel, mode) {
  clearTimeout(overlayFadeTimer);
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlayBtn.textContent = btnLabel;
  overlayBtn.dataset.mode = mode;
  overlay.hidden = false;
  overlay.classList.add("fading");
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.remove("fading")));
}

function hideOverlay() {
  clearTimeout(overlayFadeTimer);
  overlay.classList.add("fading");
  overlayFadeTimer = setTimeout(() => {
    overlay.hidden = true;
    overlay.classList.remove("fading");
  }, 190);
}

function updateHud() {
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
  if (score > lastScoreShown) {
    scoreEl.classList.remove("bump");
    void scoreEl.offsetWidth;
    scoreEl.classList.add("bump");
  }
  lastScoreShown = score;
}

function startPlaying() {
  if (status !== "ready") return;
  status = "playing";
  hideOverlay();
  lastTime = performance.now();
}

function beginCountdown() {
  status = "countdown";
  countdownUntil = performance.now() + 1200;
  lastCount = 4;
  sfx.resume();
  hideOverlay();
}

function togglePause() {
  if (status === "playing") {
    status = "paused";
    sfx.pause();
    showOverlay("PAUSED", "Press P, Space or tap Resume to continue.", "RESUME", "resume");
  } else if (status === "paused") {
    beginCountdown();
  }
}

function queueDir(nx, ny) {
  const last = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
  if (nx === -last.x && ny === -last.y) return;
  if (nx === last.x && ny === last.y) return;
  if (dirQueue.length < 3) dirQueue.push({ x: nx, y: ny });
}

function gameOver() {
  status = "dying";
  shakeUntil = performance.now() + 380;
  sfx.die();
  buzz(70);
  setTimeout(endGame, 560);
}

function endGame() {
  if (status !== "dying") return;
  status = "over";
  const record = score > best && score > 0;
  if (score > best) {
    best = score;
    localStorage.setItem("duneSerpentBest", String(best));
  }
  updateHud();
  if (record) sfx.record();
  const msg = score > 0 && score >= best
    ? "A new desert record! " + score + " points."
    : "The serpent struck the sun-baked ground. Score: " + score + ".";
  showOverlay("GAME OVER", msg, "PLAY AGAIN", "restart");
}

function spawnBurst(cx, cy) {
  const now = performance.now();
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 60 + Math.random() * 150;
    particles.push({
      x: cx, y: cy,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp - 50,
      born: now,
      life: 420 + Math.random() * 280,
      c: i % 3 === 0 ? "#ff8a5c" : i % 3 === 1 ? "#f3dfb6" : "#c73e1d",
      r: 2 + Math.random() * 2.5,
    });
  }
}

function step() {
  if (dirQueue.length) dir = dirQueue.shift();
  prevSnake = snake.map((s) => ({ ...s }));
  const head = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };

  const eating = food && head.x === food.x && head.y === food.y;
  const body = eating ? snake : snake.slice(0, -1);
  if (
    head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS ||
    body.some((s) => s.x === head.x && s.y === head.y)
  ) {
    gameOver();
    return;
  }

  snake.unshift(head);
  if (eating) {
    score += 10;
    sfx.eat();
    buzz(15);
    pops.push({ x: head.x * CELL + CELL / 2, y: head.y * CELL, t: performance.now() });
    spawnBurst(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2);
    tickMs = Math.max(TICK_MIN, TICK_START - Math.floor(score / 50) * 8);
    if (score > best) {
      best = score;
      localStorage.setItem("duneSerpentBest", String(best));
      updateHud();
    }
    updateHud();
    placeFood();
  } else {
    snake.pop();
  }
}

/* ---------- rendering ---------- */

function drawBoard() {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_PX);
  g.addColorStop(0, "#f0d69b");
  g.addColorStop(1, "#e2bd77");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_PX, CANVAS_PX);

  ctx.strokeStyle = "#8a5a2b14";
  ctx.lineWidth = 1;
  for (let i = 1; i < COLS; i++) {
    ctx.beginPath();
    ctx.moveTo(i * CELL + 0.5, 0);
    ctx.lineTo(i * CELL + 0.5, CANVAS_PX);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i * CELL + 0.5);
    ctx.lineTo(CANVAS_PX, i * CELL + 0.5);
    ctx.stroke();
  }

  for (const d of decorations) {
    if (d.type === "dune") {
      ctx.fillStyle = "rgba(201,154,82," + d.a + ")";
      ctx.beginPath();
      ctx.ellipse(d.x, d.y, d.w, d.h, 0, Math.PI, 0);
      ctx.fill();
    } else if (d.type === "pebble") {
      ctx.fillStyle = "rgba(138,90,43," + d.a + ")";
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    } else if (d.type === "cactus") {
      drawCactus(d.x, d.y, d.s, d.a);
    }
  }
}

function drawCactus(x, y, s, a) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = "rgba(95,122,58," + a + ")";
  const w = 7, h = 26, arm = 5;
  roundRect(-w / 2, -h / 2, w, h, 3);
  ctx.fill();
  roundRect(-w / 2 - arm - 2, -h / 2 + 6, arm, 10, 2.5);
  ctx.fill();
  roundRect(w / 2 + 2, -h / 2 + 10, arm, 9, 2.5);
  ctx.fill();
  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawFood(t) {
  if (!food) return;
  const pulse = 1 + Math.sin(t / 220) * 0.07;
  const cx = food.x * CELL + CELL / 2;
  const cy = food.y * CELL + CELL / 2;
  const r = (CELL / 2 - 6) * pulse;

  ctx.fillStyle = "#00000022";
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.9, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.shadowColor = "rgba(255,138,92,0.75)";
  ctx.shadowBlur = 14 + Math.sin(t / 220) * 5;
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.2, cx, cy, r);
  g.addColorStop(0, "#ff8a5c");
  g.addColorStop(1, "#c73e1d");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = "#ffffff55";
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.35, cy - r * 0.4, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5f7a3a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + 3, cy - r - 5, cx + 6, cy - r - 6);
  ctx.stroke();
}

function snakePoints() {
  const p = (status === "playing" || status === "countdown") && !manual
    ? Math.min(1, Math.max(0, acc / tickMs))
    : 1;
  const pts = [];
  for (let i = 0; i < snake.length; i++) {
    const cur = snake[i];
    const prev = prevSnake[i] || cur;
    pts.push({
      x: (prev.x + (cur.x - prev.x) * p) * CELL + CELL / 2,
      y: (prev.y + (cur.y - prev.y) * p) * CELL + CELL / 2,
    });
  }
  return pts;
}

function drawSnake(t) {
  const pts = snakePoints();
  const n = pts.length;

  for (let i = n - 1; i >= 0; i--) {
    const head = i === 0;
    const tailK = i / Math.max(n - 1, 1);
    const pad = head ? 1 : 2 + tailK * 4.5;
    const size = CELL - pad * 2;
    const x = pts[i].x - CELL / 2;
    const y = pts[i].y - CELL / 2;

    ctx.fillStyle = head ? "#e8752a" : i % 2 === 0 ? "#d2691e" : "#b8551a";
    roundRect(x + pad, y + pad, size, size, head ? 9 : 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(90,40,10,0.35)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    if (!head && i % 3 === 0) {
      ctx.fillStyle = "#8a4413aa";
      ctx.beginPath();
      ctx.arc(pts[i].x, pts[i].y, 4.5 * (1 - tailK * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    if (head) {
      const ex = dir.x, ey = dir.y;
      const px = -ey, py = ex;
      const cxp = pts[i].x + ex * 5;
      const cyp = pts[i].y + ey * 5;

      if ((status === "playing" || status === "ready") && Math.floor(t / 650) % 2 === 0) {
        ctx.strokeStyle = "#c0392b";
        ctx.lineWidth = 2;
        const tx = pts[i].x + ex * (CELL / 2 - 1);
        const ty = pts[i].y + ey * (CELL / 2 - 1);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + ex * 7, ty + ey * 7);
        ctx.moveTo(tx + ex * 7, ty + ey * 7);
        ctx.lineTo(tx + ex * 10 + px * 3, ty + ey * 10 + py * 3);
        ctx.moveTo(tx + ex * 7, ty + ey * 7);
        ctx.lineTo(tx + ex * 10 - px * 3, ty + ey * 10 - py * 3);
        ctx.stroke();
      }

      ctx.fillStyle = "#fff";
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cxp + px * sgn * 6, cyp + py * sgn * 6, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#2b1608";
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cxp + px * sgn * 6 + ex * 1.2, cyp + py * sgn * 6 + ey * 1.2, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawParticles(t) {
  particles = particles.filter((p) => t - p.born < p.life);
  for (const p of particles) {
    const age = (t - p.born) / 1000;
    const k = (t - p.born) / p.life;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + 220 * age * age;
    ctx.globalAlpha = Math.max(0, 1 - k);
    ctx.fillStyle = p.c;
    ctx.beginPath();
    ctx.arc(x, y, p.r * (1 - k * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function render(t) {
  ctx.save();
  if (t < shakeUntil) {
    const k = (shakeUntil - t) / 380;
    ctx.translate((Math.random() - 0.5) * 11 * k, (Math.random() - 0.5) * 11 * k);
  }
  drawBoard();
  drawFood(t);
  drawSnake(t);
  drawParticles(t);
  pops = pops.filter((p) => t - p.t < 700);
  for (const p of pops) {
    const k = (t - p.t) / 700;
    ctx.fillStyle = "rgba(255,248,232," + (1 - k) + ")";
    ctx.strokeStyle = "rgba(74,44,18," + (1 - k) + ")";
    ctx.lineWidth = 3;
    ctx.font = "700 16px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.strokeText("+10", p.x, p.y - k * 26);
    ctx.fillText("+10", p.x, p.y - k * 26);
  }
  if (status === "countdown") {
    const remain = Math.max(1, Math.ceil((countdownUntil - t) / 400));
    const k = 1 - ((countdownUntil - t) % 400) / 400;
    ctx.fillStyle = "rgba(74,44,18,0.35)";
    ctx.beginPath();
    ctx.arc(CANVAS_PX / 2, CANVAS_PX / 2, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(CANVAS_PX / 2, CANVAS_PX / 2);
    ctx.scale(1.25 - k * 0.25, 1.25 - k * 0.25);
    ctx.fillStyle = "#fff3d6";
    ctx.font = "700 44px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(remain), 0, 2);
    ctx.restore();
    ctx.textBaseline = "alphabetic";
  }
  ctx.restore();
}

function frame(now) {
  if (status === "countdown") {
    lastTime = now;
    const remain = Math.max(1, Math.ceil((countdownUntil - now) / 400));
    if (remain !== lastCount) {
      lastCount = remain;
      sfx.count(false);
      buzz(8);
    }
    if (now >= countdownUntil) {
      status = "playing";
      sfx.count(true);
    }
  } else if (status === "playing" && !manual) {
    acc += now - lastTime;
    lastTime = now;
    while (acc >= tickMs && status === "playing") {
      acc -= tickMs;
      step();
    }
  } else {
    lastTime = now;
  }
  render(now);
  requestAnimationFrame(frame);
}

/* ---------- sound & haptics ---------- */

let audioCtx = null;
let muted = localStorage.getItem("duneSerpentMuted") === "1";
const muteBtn = document.getElementById("muteBtn");
const muteIcon = document.getElementById("muteIcon");

function ensureAudio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { audioCtx = null; }
  }
  if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
}

function blip(freq, dur, type, gain, when, slideTo) {
  if (muted || !audioCtx || audioCtx.state !== "running") return;
  const t0 = audioCtx.currentTime + (when || 0);
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type || "sine";
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain || 0.12, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(audioCtx.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.03);
}

const sfx = {
  eat() { blip(540, 0.08, "triangle", 0.14); blip(810, 0.11, "triangle", 0.11, 0.055); },
  die() { blip(240, 0.34, "sawtooth", 0.15, 0, 70); },
  pause() { blip(330, 0.06, "sine", 0.09); },
  resume() { blip(520, 0.06, "sine", 0.09); },
  count(hi) { blip(hi ? 880 : 440, 0.07, "sine", 0.09); },
  record() { [660, 880, 1170].forEach((f, i) => blip(f, 0.11, "triangle", 0.11, i * 0.085)); },
};

function buzz(ms) {
  try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* unsupported */ }
}

function applyMuteUi() {
  muteBtn.classList.toggle("muted", muted);
  muteBtn.setAttribute("aria-pressed", String(muted));
  muteIcon.innerHTML = muted ? "&#9834;&#824;" : "&#9834;";
}

muteBtn.addEventListener("click", () => {
  muted = !muted;
  localStorage.setItem("duneSerpentMuted", muted ? "1" : "0");
  applyMuteUi();
  if (!muted) { ensureAudio(); sfx.resume(); }
});
applyMuteUi();

document.addEventListener("pointerdown", ensureAudio, { once: false });

/* ---------- input ---------- */

const KEY_DIRS = {
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
};

function handleDirInput(nx, ny) {
  if (status === "ready") startPlaying();
  if (status !== "playing") return;
  queueDir(nx, ny);
}

document.addEventListener("keydown", (e) => {
  ensureAudio();
  if (KEY_DIRS[e.code]) {
    e.preventDefault();
    handleDirInput(...KEY_DIRS[e.code]);
    return;
  }
  if (e.code === "KeyP" || e.code === "Space") {
    e.preventDefault();
    if (status === "over" || status === "dying") { reset(); startPlaying(); }
    else if (status === "ready") startPlaying();
    else togglePause();
    return;
  }
  if (e.code === "KeyR") {
    e.preventDefault();
    reset();
    startPlaying();
    return;
  }
  if (e.code === "Enter" && (status === "over" || status === "dying" || status === "ready")) {
    e.preventDefault();
    if (status !== "ready") reset();
    startPlaying();
  }
});

overlayBtn.addEventListener("click", () => {
  const mode = overlayBtn.dataset.mode;
  if (mode === "resume") togglePause();
  else if (mode === "ready" || mode === "restart") {
    if (mode === "restart") reset();
    startPlaying();
  }
});

overlay.addEventListener("click", (e) => {
  if (e.target !== overlayBtn) overlayBtn.click();
});

pauseBtn.addEventListener("click", () => {
  if (status === "ready") startPlaying();
  else togglePause();
});

let touchStart = null;
canvas.addEventListener("touchstart", (e) => {
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
canvas.addEventListener("touchmove", (e) => {
  if (!touchStart) return;
  const dx = e.touches[0].clientX - touchStart.x;
  const dy = e.touches[0].clientY - touchStart.y;
  if (Math.abs(dx) < 24 && Math.abs(dy) < 24) return;
  if (Math.abs(dx) > Math.abs(dy)) handleDirInput(Math.sign(dx), 0);
  else handleDirInput(0, Math.sign(dy));
  touchStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });

for (const btn of document.querySelectorAll(".dpad button")) {
  const dirs = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  btn.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    btn.classList.add("pressed");
    handleDirInput(...dirs[btn.dataset.dir]);
  });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) {
    btn.addEventListener(ev, () => btn.classList.remove("pressed"));
  }
}

canvas.addEventListener("contextmenu", (e) => e.preventDefault());

const boardWrap = document.querySelector(".board-wrap");
function fitCanvas() {
  const r = boardWrap.getBoundingClientRect();
  const s = Math.max(140, Math.floor(Math.min(r.width, r.height)) - 6);
  canvas.style.width = s + "px";
  canvas.style.height = s + "px";
}
new ResizeObserver(fitCanvas).observe(boardWrap);
window.addEventListener("resize", fitCanvas);
window.addEventListener("orientationchange", () => setTimeout(fitCanvas, 120));
fitCanvas();

window.addEventListener("blur", () => {
  if (status === "playing") togglePause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && status === "playing") togglePause();
});

/* ---------- test hooks ---------- */

window.__game = {
  state: () => ({
    status, score, best,
    snake: snake.map((s) => ({ ...s })),
    dir: { ...dir },
    food: food ? { ...food } : null,
    tickMs,
    particles: particles.length,
  }),
  start: () => { reset(); startPlaying(); },
  reset,
  pause: togglePause,
  setFood: (x, y) => { food = { x, y }; },
  tick: () => step(),
  setDir: (x, y) => queueDir(x, y),
  setManual: (v) => { manual = v; },
};

buildDecorations();
reset();
requestAnimationFrame(frame);