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

function showOverlay(title, text, btnLabel, mode) {
  overlayTitle.textContent = title;
  overlayText.textContent = text;
  overlayBtn.textContent = btnLabel;
  overlayBtn.dataset.mode = mode;
  overlay.hidden = false;
}

function hideOverlay() { overlay.hidden = true; }

function updateHud() {
  scoreEl.textContent = String(score);
  bestEl.textContent = String(best);
}

function startPlaying() {
  if (status !== "ready") return;
  status = "playing";
  hideOverlay();
  lastTime = performance.now();
}

function togglePause() {
  if (status === "playing") {
    status = "paused";
    showOverlay("PAUSED", "Press P, Space or tap Resume to continue.", "RESUME", "resume");
  } else if (status === "paused") {
    status = "playing";
    hideOverlay();
    lastTime = performance.now();
  }
}

function gameOver() {
  status = "over";
  if (score > best) {
    best = score;
    localStorage.setItem("duneSerpentBest", String(best));
  }
  updateHud();
  const msg = score > 0 && score >= best
    ? "A new desert record! " + score + " points."
    : "The serpent struck the sun-baked ground. Score: " + score + ".";
  showOverlay("GAME OVER", msg, "PLAY AGAIN", "restart");
}

function queueDir(nx, ny) {
  const last = dirQueue.length ? dirQueue[dirQueue.length - 1] : dir;
  if (nx === -last.x && ny === -last.y) return;
  if (nx === last.x && ny === last.y) return;
  if (dirQueue.length < 3) dirQueue.push({ x: nx, y: ny });
}

function step() {
  if (dirQueue.length) dir = dirQueue.shift();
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
    pops.push({ x: head.x * CELL + CELL / 2, y: head.y * CELL, t: performance.now() });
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

  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.2, cx, cy, r);
  g.addColorStop(0, "#ff8a5c");
  g.addColorStop(1, "#c73e1d");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#5f7a3a";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + 3, cy - r - 5, cx + 6, cy - r - 6);
  ctx.stroke();
}

function drawSnake() {
  for (let i = snake.length - 1; i >= 0; i--) {
    const s = snake[i];
    const x = s.x * CELL;
    const y = s.y * CELL;
    const head = i === 0;
    const pad = head ? 1 : 2.5;

    ctx.fillStyle = head ? "#e8752a" : i % 2 === 0 ? "#d2691e" : "#b8551a";
    roundRect(x + pad, y + pad, CELL - pad * 2, CELL - pad * 2, head ? 9 : 7);
    ctx.fill();

    if (!head && i % 3 === 0) {
      ctx.fillStyle = "#8a4413aa";
      ctx.beginPath();
      ctx.arc(x + CELL / 2, y + CELL / 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (head) {
      const ex = dir.x, ey = dir.y;
      const px = -ey, py = ex;
      const cxp = x + CELL / 2 + ex * 5;
      const cyp = y + CELL / 2 + ey * 5;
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

function render(t) {
  drawBoard();
  drawFood(t);
  drawSnake();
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
}

function frame(now) {
  if (status === "playing" && !manual) {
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
  if (KEY_DIRS[e.code]) {
    e.preventDefault();
    handleDirInput(...KEY_DIRS[e.code]);
    return;
  }
  if (e.code === "KeyP" || e.code === "Space") {
    e.preventDefault();
    if (status === "over") { reset(); startPlaying(); }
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
  if (e.code === "Enter" && (status === "over" || status === "ready")) {
    e.preventDefault();
    if (status === "over") reset();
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
    handleDirInput(...dirs[btn.dataset.dir]);
  });
}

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