(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const stage = get("stage"), canvas = get("world");
  const play = get("start"), pause = get("pause"), sound = get("sound");
  const score = get("score");
  const game = new Ascent();
  const scene = new SnowScene(canvas, game);
  const audio = globalThis.WinterSound ? new WinterSound() : null;
  let view = "loading", best = 0, muted = false, target = .5;
  let lastFrame, pointer = null, overAt = -Infinity, keyboard = 0;
  try {
    best = Number(localStorage.getItem("snowfall.best")) || 0;
    muted = localStorage.getItem("snowfall.muted") === "yes";
  } catch { /* Playable with storage disabled. */ }

  function soundState() {
    const label = muted ? "Enable sound" : "Mute sound";
    sound.dataset.tip = label;
    sound.setAttribute("aria-label", label);
    sound.classList.toggle("muted", muted);
    audio?.mute(muted);
  }

  function show(next) {
    view = stage.dataset.view = next;
    get("menu").hidden = next === "playing";
    get("brand").hidden = next !== "ready";
    get("result").hidden = next !== "over";
    get("guide").hidden = next !== "ready";
    get("paused").hidden = next !== "paused";
    get("status").hidden = next !== "error";
    play.hidden = next === "playing";
    pause.hidden = next !== "playing";
    sound.hidden = !audio || next === "error";
    score.hidden = !["playing", "paused"].includes(next);
    if (!play.hidden) {
      play.querySelector("span").textContent = {
        ready: "Play", over: "Play again", paused: "Resume", error: "Reload"
      }[next];
    }
    if (document.activeElement?.hidden) document.activeElement.blur();
  }

  function start() {
    if (view === "error") return location.reload();
    if (view === "playing" || view === "loading" || performance.now() - overAt < 350) return;
    audio?.unlock();
    if (view === "paused") {
      audio?.pause(false);
    } else {
      if (view === "over") {
        game.reset();
        scene.reset();
        audio?.restart();
      }
      score.textContent = "0";
      score.className = "";
      game.start();
      scene.puff(game.x, game.y);
      audio?.jump();
    }
    lastFrame = performance.now();
    show("playing");
  }

  function freeze() {
    if (view !== "playing") return;
    keyboard = 0;
    target = game.x;
    pointer = null;
    audio?.pause(true);
    show("paused");
  }

  function finish() {
    pointer = null;
    keyboard = 0;
    const record = game.score > best;
    best = Math.max(best, game.score);
    try { localStorage.setItem("snowfall.best", String(best)); } catch {}
    get("total").textContent = game.score.toLocaleString("en-US");
    get("record").textContent = record ? "New best" : "Best  " + best.toLocaleString("en-US");
    audio?.over();
    overAt = performance.now();
    scene.reset();
    show("over");
  }

  function tick(now) {
    const dt = Math.max(0, Math.min(.075, (now - lastFrame) / 1000));
    lastFrame = now;
    if (view === "playing") {
      const edge = scene.foxWidth * .38 / scene.w;
      if (keyboard) {
        target = Math.min(1 - edge, Math.max(edge, target + keyboard * dt * 1.35));
      }
      const aiming = Math.min(1 - edge, Math.max(edge, target));
      for (const event of game.step(dt, aiming)) {
        if (event.type === "over") {
          finish();
          break;
        }
        const {x, y, gold, row, points} = event;
        scene.puff(x, y, gold, points);
        score.textContent = game.score.toLocaleString("en-US");
        score.className = gold ? "gold" : "";
        void score.offsetWidth;
        score.classList.add("pop");
        audio?.bounce(row, gold);
      }
    }
    if (view !== "paused") scene.render(dt, view);
    requestAnimationFrame(tick);
  }

  function aim(e) {
    if (view === "paused" || view === "error") return;
    target = e.clientX / scene.w;
    keyboard = 0;
  }

  stage.addEventListener("pointerdown", e => {
    if (e.target.closest("button") || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    stage.setPointerCapture(pointer);
    aim(e);
    start();
  });
  stage.addEventListener("pointermove", e => {
    if (e.target.closest("nav")) return;
    if (e.isPrimary && (e.pointerType === "mouse" || pointer === e.pointerId)) aim(e);
  });
  for (const name of ["pointercancel", "lostpointercapture", "pointerup"]) {
    stage.addEventListener(name, e => {
      if (e.pointerId === pointer) pointer = null;
    });
  }
  play.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || view === "error") return;
    // Beginning a drag directly on Play must keep steering after Play hides.
    pointer = e.pointerId;
    stage.setPointerCapture(pointer);
    aim(e);
    start();
  });
  play.addEventListener("click", start);
  pause.addEventListener("click", freeze);
  sound.addEventListener("click", () => {
    muted = !muted;
    if (!muted) audio?.unlock();
    soundState();
    try { localStorage.setItem("snowfall.muted", muted ? "yes" : "no"); } catch {}
  });

  // Long press for touch help, without firing the button on release.
  for (const button of [pause, sound]) {
    let timer, held = false;
    button.addEventListener("pointerdown", e => {
      held = false;
      if (e.pointerType === "mouse") return;
      timer = setTimeout(() => {
        held = true;
        button.classList.add("show-tip");
      }, 450);
    });
    for (const event of ["pointerup", "pointercancel", "pointerleave"]) {
      button.addEventListener(event, () => {
        clearTimeout(timer);
        button.classList.remove("show-tip");
      });
    }
    button.addEventListener("click", e => {
      if (held && e.detail) e.stopImmediatePropagation();
      held = false;
      button.blur();
    }, true);
  }

  window.addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "Space") {
      if (document.activeElement?.matches("button:focus-visible")) return;
      e.preventDefault();
      if (!e.repeat) start();
    } else if (e.code === "Escape" && !e.repeat) {
      if (view === "playing") freeze();
      else if (view === "paused") start();
    } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      if (!e.repeat) target = game.x;
      keyboard = e.code === "ArrowLeft" ? -1 : 1;
    }
  });
  window.addEventListener("keyup", e => {
    if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      keyboard = 0;
      target = game.x;
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      freeze();
      audio?.pause(true);
    } else if (view !== "paused") audio?.pause(false);
  });
  window.addEventListener("blur", freeze);
  window.addEventListener("resize", () => {
    scene.resize();
    if (view === "paused") scene.render(0, view);
  });

  async function boot() {
    try {
      await Promise.all([scene.load(), get("brand").querySelector("img").decode()]);
    } catch (error) {
      get("status").textContent = error.message + ". Keep the art folder next to index.html.";
      show("error");
      return;
    }
    soundState();
    game.reset();
    if (best > 0) get("guide").classList.add("returning");
    show("ready");
    lastFrame = performance.now();
    tick(lastFrame);
  }
  boot();
})();
