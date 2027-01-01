(() => {
  "use strict";
  const get = id => document.getElementById(id);
  const stage = get("stage"), canvas = get("world");
  const play = get("start"), pause = get("pause"), sound = get("sound");
  const score = get("score");
  const game = new Ascent();
  const scene = new SnowScene(canvas, game);
  const music = Number(new URLSearchParams(location.search).get("music")) || 2;
  const audio = globalThis.WinterSound ? new WinterSound(music - 1) : null;
  const arrows = new Set();
  let view = "loading", best = 0, muted = false, target = .5;
  let lastFrame, pointer = null, overAt = -Infinity, keyDownX = null;
  let fullscreenOnRelease = false;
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

  const fullscreen = get("fullscreen"), root = document.documentElement;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  let autoFullscreen = true, tipTimer;
  function syncFullscreen() {
    const active = isFullscreen();
    const label = active ? "Exit fullscreen" : "Enter fullscreen";
    fullscreen.classList.toggle("active", active);
    fullscreen.setAttribute("aria-label", label);
    fullscreen.dataset.tip = label;
    fullscreen.hidden = !request || !exit || !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);
  }
  syncFullscreen();
  async function setFullscreen(active, manual = false) {
    if (active === isFullscreen() || fullscreen.hidden) return;
    try {
      if (active) await request.call(root);
      else await exit.call(document);
    } catch (error) {
      if (!manual) return;
      console.warn("Fullscreen unavailable", error);
      fullscreen.dataset.tip = "Fullscreen unavailable";
      fullscreen.classList.add("show-tip");
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => {
        fullscreen.classList.remove("show-tip");
        syncFullscreen();
      }, 2500);
    }
  }
  fullscreen.addEventListener("click", () => setFullscreen(!isFullscreen(), true));

  function start(event) {
    if (view === "error") return location.reload();
    if (view === "playing" || view === "loading") return;
    audio?.unlock();
    if (view === "ready" && autoFullscreen) {
      // Touch and pen grant user activation on release. Start the jump immediately.
      fullscreenOnRelease = event?.type === "pointerdown" && event.pointerType !== "mouse";
      if (!fullscreenOnRelease) setFullscreen(true);
    }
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

  function coastTarget() {
    return view === "playing" ? game.x + game.vx * .04 : .5;
  }

  function freeze() {
    // Preserve an in-progress pointer sweep. Held keys are released on blur.
    if (arrows.size) target = coastTarget();
    arrows.clear();
    if (view !== "playing") return;
    pointer = null;
    fullscreenOnRelease = false;
    audio?.pause(true);
    show("paused");
  }

  function finish() {
    pointer = null;
    target = .5;
    fullscreenOnRelease = false;
    arrows.clear();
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
    // A queued frame can predate the start or resume event in this paint.
    lastFrame = Math.max(lastFrame, now);
    if (view === "playing") {
      const edge = scene.foxWidth * .38 / scene.w;
      const direction = Number(arrows.has("ArrowRight")) - Number(arrows.has("ArrowLeft"));
      if (direction) target = direction > 0 ? 1 - edge : edge;
      const aiming = Math.min(1 - edge, Math.max(edge, target));
      for (const event of game.step(dt, aiming, !!direction)) {
        if (event.type === "over") {
          finish();
          break;
        }
        const {x, y, gold, row, points} = event;
        scene.puff(x, y, gold, points, event.fromBelow, game.flightTime);
        // A fast chain can hit again before the previous pulse has finished.
        // Rewind that animation without forcing a synchronous layout.
        if (score.classList.contains("pop")) {
          for (const a of score.getAnimations()) if (a.animationName === "pop") a.currentTime = 0;
        }
        score.textContent = game.score.toLocaleString("en-US");
        score.classList.toggle("gold", gold);
        score.classList.toggle("long", game.score >= 10_000_000);
        if (!scene.reduced) score.classList.add("pop");
        audio?.bounce(row, gold);
      }
    }
    if (view !== "paused") scene.render(dt, view);
    requestAnimationFrame(tick);
  }

  function aim(e) {
    if (view === "paused" || view === "error") return;
    target = e.clientX / scene.w;
    arrows.clear();
  }

  stage.addEventListener("pointerdown", e => {
    if (e.target.closest("nav") || !e.isPrimary || e.button !== 0) return;
    if (view === "loading" || view === "error") return;
    // Guard stray landings on the canvas, but always honor Play again.
    if (view === "over" && !play.contains(e.target) && performance.now() - overAt < 350) return;
    e.preventDefault();
    // Capture on the stage so the drag survives the Play button hiding.
    pointer = e.pointerId;
    stage.setPointerCapture(pointer);
    aim(e);
    start(e);
  });
  stage.addEventListener("pointermove", e => {
    if (e.target.closest("nav")) return;
    if (pointer === e.pointerId || (pointer === null && e.pointerType === "mouse")) aim(e);
  });
  for (const name of ["pointercancel", "lostpointercapture", "pointerup"]) {
    stage.addEventListener(name, e => {
      if (e.pointerId !== pointer) return;
      pointer = null;
      // Some mobile browsers grant audio playback only on release.
      if (name === "pointerup" && view === "playing" && audio?.ctx?.state === "suspended") audio.unlock();
      if (fullscreenOnRelease && name === "pointerup" && view === "playing") setFullscreen(true);
      fullscreenOnRelease = false;
    });
  }
  play.addEventListener("click", start);
  pause.addEventListener("click", freeze);
  score.addEventListener("animationend", e => {
    if (e.animationName === "pop") score.classList.remove("pop");
  });
  sound.addEventListener("click", () => {
    muted = !muted;
    if (!muted) audio?.unlock();
    soundState();
    try { localStorage.setItem("snowfall.muted", muted ? "yes" : "no"); } catch {}
  });

  // Long press for touch help, without firing the button on release.
  for (const button of [pause, sound, fullscreen]) {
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
      if (e.detail) button.blur();
    }, true);
  }

  window.addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === "Space") {
      if (document.activeElement?.matches("nav button:focus-visible")) return;
      e.preventDefault();
      if (!e.repeat) start();
    } else if (e.code === "Escape" && !e.repeat) {
      if (view === "playing") freeze();
      else if (view === "paused") start();
    } else if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
      e.preventDefault();
      if (!e.repeat && view !== "paused") {
        keyDownX = !arrows.size && view === "playing" ? game.x : null;
        target = coastTarget();
        arrows.add(e.code);
      }
    }
  });
  window.addEventListener("keyup", e => {
    if (!arrows.delete(e.code)) return;
    target = coastTarget();
    // A precise tap can start and finish entirely between animation frames.
    // Keep at least a small nudge in that direction, even on a slow device.
    if (keyDownX !== null) {
      const step = Math.min(.025, scene.foxWidth * .25 / scene.w);
      target = e.code === "ArrowRight" ? Math.max(target, keyDownX + step) : Math.min(target, keyDownX - step);
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      freeze();
      audio?.pause(true);
    } else if (view !== "paused") audio?.pause(false);
  });
  window.addEventListener("blur", freeze);
  // Browsers can consume Escape to leave fullscreen before the game sees it.
  for (const name of ["fullscreenchange", "webkitfullscreenchange"]) {
    document.addEventListener(name, () => {
      syncFullscreen();
      if (!isFullscreen()) {
        autoFullscreen = false;
        freeze();
      }
    });
  }
  window.addEventListener("resize", () => {
    scene.resize();
    if (view === "paused") scene.render(0, view);
  });

  async function boot() {
    try {
      await Promise.all([scene.load(), document.fonts.ready]);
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
