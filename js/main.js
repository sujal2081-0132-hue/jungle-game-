/* Jungle Treasure Quest — game loop, input, audio and screen flow.
   All artwork and sound are generated in code: no external assets. */
"use strict";
(() => {
  const TILE = 48;                 // logical pixels per tile
  const COLS = 15, ROWS = 11;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  let save = JTQStorage.load();
  let state = null;                // current level state (see collision.js)
  let enemies = [];
  let screen = "menu";             // menu | playing | paused | complete | gameover
  let fx = freshFx();
  let heldDirs = [];               // stack of held directions, last = active
  let moveCooldown = 0;
  let lastBumpAt = 0;
  let lastTime = performance.now();

  function freshFx() {
    return { particles: [], floaters: [], doorAnims: new Map(), gateAnim: 0, shake: 0 };
  }

  /* ---------------- Audio (synthesised, original) ---------------- */
  const AudioFX = (() => {
    let ac = null, musicTimer = null, noteIndex = 0;
    function ensure() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ac = new AC();
      }
      if (ac && ac.state === "suspended") ac.resume();
      return ac;
    }
    function tone(freq, dur, type, vol, delay, slideTo) {
      if (!save.settings.sound || !ensure()) return;
      const t = ac.currentTime + (delay || 0);
      const osc = ac.createOscillator(), gain = ac.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    }
    const sounds = {
      step: () => tone(180 + Math.random() * 40, 0.05, "triangle", 0.018),
      bump: () => tone(90, 0.09, "square", 0.04, 0, 60),
      push: () => tone(70, 0.16, "sawtooth", 0.03, 0, 50),
      diamond: () => { tone(1318, 0.09, "sine", 0.07); tone(1760, 0.14, "sine", 0.07, 0.06); },
      treasure: () => [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, 0.16, "sine", 0.07, i * 0.08)),
      key: () => { tone(987, 0.1, "triangle", 0.08); tone(1480, 0.18, "triangle", 0.08, 0.08); },
      door: () => { tone(140, 0.4, "sawtooth", 0.05, 0, 70); tone(523, 0.2, "triangle", 0.06, 0.25); },
      gate: () => { tone(98, 0.6, "sawtooth", 0.06, 0, 65); tone(784, 0.25, "sine", 0.06, 0.4); },
      switchClick: () => tone(660, 0.07, "square", 0.05),
      splash: () => tone(400, 0.3, "sine", 0.07, 0, 120),
      secret: () => [784, 1046, 1318].forEach((f, i) => tone(f, 0.18, "sine", 0.06, i * 0.09)),
      hurt: () => tone(392, 0.28, "square", 0.07, 0, 130),
      heart: () => { tone(659, 0.12, "sine", 0.07); tone(988, 0.2, "sine", 0.07, 0.1); },
      exitReady: () => [880, 1108, 1318].forEach((f, i) => tone(f, 0.2, "triangle", 0.07, i * 0.1)),
      complete: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.28, "triangle", 0.08, i * 0.13)),
      gameover: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.35, "triangle", 0.08, i * 0.22)),
      collapse: () => tone(220, 0.35, "sawtooth", 0.04, 0, 55)
    };
    // Gentle original pentatonic loop.
    const MELODY = [523, 587, 659, 784, 659, 587, 523, 440, 523, 659, 784, 880, 784, 659, 587, 659];
    const BASS = [131, 131, 175, 196];
    function startMusic() {
      if (musicTimer || !save.settings.music || !ensure()) return;
      musicTimer = setInterval(() => {
        if (!save.settings.music) return;
        const i = noteIndex++;
        const keepSound = save.settings.sound;
        save.settings.sound = true; // music has its own toggle
        tone(MELODY[i % MELODY.length], 0.34, "triangle", 0.028);
        if (i % 4 === 0) tone(BASS[(i / 4) % BASS.length], 1.1, "sine", 0.04);
        save.settings.sound = keepSound;
      }, 300);
    }
    function stopMusic() {
      if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
    }
    return { ensure, sounds, startMusic, stopMusic };
  })();

  /* ---------------- Particles & floating text ---------------- */
  function burst(x, y, colors, count, speed) {
    for (let i = 0; i < (count || 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.4 + Math.random()) * (speed || 2.2);
      fx.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2,
        life: 0.55 + Math.random() * 0.4, maxLife: 0.95,
        size: 3 + Math.random() * 5,
        color: colors[i % colors.length]
      });
    }
  }
  function floater(x, y, text, color) {
    fx.floaters.push({ x, y, text, color: color || "#fff", life: 1.1, maxLife: 1.1 });
  }
  function updateFx(dt) {
    fx.particles = fx.particles.filter(p => {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 5.5 * dt;
      return p.life > 0;
    });
    fx.floaters = fx.floaters.filter(f => {
      f.life -= dt; f.y -= dt * 0.85;
      return f.life > 0;
    });
    if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - dt * 26);
    if (state && state.gateOpen && fx.gateAnim < 1) {
      fx.gateAnim = Math.min(1, fx.gateAnim + dt * 1.6);
    }
  }

  /* ---------------- Level flow ---------------- */
  function loadLevel(index, showBanner) {
    const level = LEVELS[index];
    state = JTQPlayer.createState(level, index);
    enemies = JTQEnemies.create(level.enemies);
    fx = freshFx();
    heldDirs = [];
    moveCooldown = 0;
    JTQUI.updateHUD(state, level, index);
    if (showBanner) {
      JTQUI.banner("Level " + (index + 1) + " · " + level.name,
                   level.world + " — " + level.hint);
    }
  }

  function startLevel(index) {
    loadLevel(index, true);
    screen = "playing";
    JTQUI.showScreen(null);
    save.currentLevel = index;
    JTQStorage.save(save);
    AudioFX.ensure(); AudioFX.startMusic();
  }

  function toMenu() {
    screen = "menu";
    loadLevel(Math.min(save.currentLevel, LEVELS.length - 1), false);
    JTQUI.refreshMenu(save, LEVELS.length);
    JTQUI.showScreen("menu");
  }

  function completeLevel() {
    screen = "complete";
    const i = state.levelIndex;
    save.completed[i] = true;
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
    save.bestDiamonds[i] = Math.max(save.bestDiamonds[i] || 0, state.diamonds);
    save.currentLevel = Math.min(LEVELS.length - 1, i + 1);
    JTQStorage.save(save);
    AudioFX.sounds.complete();
    burst(state.player.x + 0.5, state.player.y + 0.4,
          ["#54e0ff", "#ffd75e", "#54ffb0", "#ff8cc6"], 60, 3.4);
    const isLast = i === LEVELS.length - 1;
    document.getElementById("complete-title").textContent =
      isLast ? "👑 You Conquered the Ruins!" : "Level Complete!";
    document.getElementById("complete-stats").innerHTML =
      "💎 Diamonds: <strong>" + state.diamonds + " / " + state.totalDiamonds + "</strong>" +
      " &nbsp;·&nbsp; ❤️ Health left: <strong>" + state.health + "</strong>" +
      (isLast ? "<br>You found the Heart of the Ruins. Every level is now open in Level Select!"
              : "<br>Level " + (i + 2) + " unlocked!");
    document.getElementById("btn-next").style.display = isLast ? "none" : "";
    setTimeout(() => { if (screen === "complete") JTQUI.showScreen("complete"); }, 650);
  }

  function gameOver() {
    screen = "gameover";
    AudioFX.sounds.gameover();
    document.getElementById("gameover-stats").textContent =
      "You collected 💎 " + state.diamonds + " / " + state.required +
      " on Level " + (state.levelIndex + 1) + ". The temple claims another explorer…";
    JTQUI.showScreen("gameover");
  }

  function pauseGame() {
    if (screen !== "playing") return;
    screen = "paused";
    JTQUI.showScreen("pause");
  }
  function resumeGame() {
    if (screen !== "paused") return;
    screen = "playing";
    JTQUI.showScreen(null);
  }

  /* ---------------- Damage ---------------- */
  function damage(source) {
    const now = performance.now();
    if (screen !== "playing" || state.player.invulnerableUntil > now) return;
    state.health -= 1;
    state.player.invulnerableUntil = now + 1500;
    fx.shake = 9;
    AudioFX.sounds.hurt();
    burst(state.player.x + 0.5, state.player.y + 0.5, ["#ff5470", "#ffb3c0"], 16, 2.4);
    JTQUI.updateHUD(state, LEVELS[state.levelIndex], state.levelIndex);
    if (state.health <= 0) { gameOver(); return; }
    if (source === "trap") {
      // knocked back to the last safe tile
      state.player.x = state.lastSafe.x;
      state.player.y = state.lastSafe.y;
      state.player.px = state.player.x;
      state.player.py = state.player.y;
      JTQUI.toast("Ouch! ❤️ " + state.health + " left");
    } else {
      JTQUI.toast("Ouch! ❤️ " + state.health + " left");
    }
  }

  /* ---------------- Movement & interactions ---------------- */
  const BLOCK_MESSAGES = {
    lockedGoldDoor: "🔒 Locked! You need a gold key 🗝️",
    lockedSilverDoor: "🔒 Locked! You need a silver key 🔑",
    gate: "⛓️ The gate is shut. A stone block on the switch might open it…",
    blockStuck: "🪨 The block won't budge that way.",
    water: "🌊 Too deep to swim. Push a block in to cross!",
    pit: "🕳️ The bridge collapsed!"
  };

  function handleMoveResult(result, time) {
    const p = state.player;
    if (!result.moved) {
      if (time - lastBumpAt > 450) {
        lastBumpAt = time;
        AudioFX.sounds.bump();
        if (result.reason === "exitLocked") {
          JTQUI.toast("🚪 The exit needs 💎 " + state.required +
                      " — you have " + state.diamonds + ". Keep exploring!");
        } else if (BLOCK_MESSAGES[result.reason]) {
          JTQUI.toast(BLOCK_MESSAGES[result.reason]);
        }
      }
      return;
    }
    if (result.pushed) AudioFX.sounds.push(); else AudioFX.sounds.step();
    if (result.openedDoor) {
      fx.doorAnims.set(result.openedDoor.x + "," + result.openedDoor.y, time);
      AudioFX.sounds.door();
      JTQUI.toast(result.openedDoor.kind === "goldDoor"
        ? "🗝️ Gold door opened!" : "🔑 Silver door opened!");
      burst(result.openedDoor.x + 0.5, result.openedDoor.y + 0.5, ["#ffd75e", "#c9a35c"], 12, 1.8);
    }
    if (result.filledWater) {
      AudioFX.sounds.splash();
      burst(result.filledWater.x + 0.5, result.filledWater.y + 0.5,
            ["#54c8ff", "#bdf3ff", "#ffffff"], 22, 2.4);
      JTQUI.toast("🪨 Splash! The block makes a stepping stone.");
    }
    if (result.gateOpened) {
      AudioFX.sounds.switchClick();
      setTimeout(() => AudioFX.sounds.gate(), 120);
      fx.shake = Math.max(fx.shake, 5);
      JTQUI.toast("⛓️ The gate rumbles open!");
    }
    if (result.revealedSecret) {
      AudioFX.sounds.secret();
      JTQUI.toast("✨ A secret passage!");
      burst(p.x + 0.5, p.y + 0.5, ["#ffd75e", "#fff3c4"], 18, 2);
    }
    if (result.collapsedBridge) {
      AudioFX.sounds.collapse();
      burst(result.collapsedBridge.x + 0.5, result.collapsedBridge.y + 0.7,
            ["#9a6f40", "#6e4f2a"], 12, 1.6);
    }

    // Pickups
    const before = state.diamonds;
    const pickup = JTQCollectibles.checkPickup(state);
    if (pickup) {
      const cx = p.x + 0.5, cy = p.y + 0.35;
      if (pickup.type === "diamond") {
        AudioFX.sounds.diamond();
        burst(cx, cy, ["#54e0ff", "#bdf3ff", "#ffffff"], 12, 1.9);
        floater(cx, cy - 0.3, "+1 💎", "#8cecff");
      } else if (pickup.type === "treasure") {
        AudioFX.sounds.treasure();
        burst(cx, cy, ["#ffd75e", "#54e0ff", "#fff3c4"], 30, 2.8);
        floater(cx, cy - 0.4, "+3 💎 Treasure!", "#ffd75e");
        JTQUI.toast("🎁 Treasure chest! +3 diamonds");
      } else if (pickup.type === "goldKey" || pickup.type === "silverKey") {
        AudioFX.sounds.key();
        floater(cx, cy - 0.3, pickup.type === "goldKey" ? "🗝️ Gold key!" : "🔑 Silver key!",
                pickup.type === "goldKey" ? "#ffd75e" : "#dfe8f2");
      } else if (pickup.type === "heart") {
        AudioFX.sounds.heart();
        floater(cx, cy - 0.3, "+1 ❤️", "#ff8ca0");
      }
      if (before < state.required && state.diamonds >= state.required) {
        AudioFX.sounds.exitReady();
        JTQUI.toast("🚪 Enough diamonds — the exit is open! Find the glowing doorway.");
      }
    }

    // Landing on spikes hurts immediately.
    if (JTQCollision.tileAt(state, p.x, p.y) === "!") damage("trap");

    JTQUI.updateHUD(state, LEVELS[state.levelIndex], state.levelIndex);
    if (result.enteredExit && screen === "playing") completeLevel();
  }

  function interact() {
    if (screen !== "playing") return;
    const r = JTQPlayer.interact(state);
    if (r.type === "secret") {
      AudioFX.sounds.secret();
      JTQUI.toast("✨ A secret passage hides behind this wall!");
    } else if (r.type === "exit") {
      JTQUI.toast(state.diamonds >= state.required
        ? "🚪 The way out is open. Step through!"
        : "🚪 Sealed. Collect 💎 " + state.required + " (you have " + state.diamonds + ") to open it.");
    } else if (r.type === "door") {
      const has = r.kind === "D" ? state.goldKeys > 0 : state.silverKeys > 0;
      JTQUI.toast(has ? "Walk into the door to unlock it."
        : "🔒 Locked. Find the " + (r.kind === "D" ? "gold 🗝️" : "silver 🔑") + " key.");
    } else if (r.type === "gate") {
      JTQUI.toast(state.gateOpen ? "The gate is open."
        : "⛓️ Push a stone block onto the round switch to open this gate.");
    } else if (r.type === "block") {
      JTQUI.toast("🪨 A pushable stone block. Walk into it to push.");
    } else {
      JTQUI.toast("Nothing interesting here… keep exploring!");
    }
  }

  /* ---------------- Update loop ---------------- */
  function update(dt, time) {
    updateFx(dt);
    if (!state) return;

    // Smooth pixel movement towards grid positions.
    const ease = Math.min(1, dt * 13);
    const p = state.player;
    p.px += (p.x - p.px) * ease;
    p.py += (p.y - p.py) * ease;
    if (Math.abs(p.x - p.px) < 0.01) p.px = p.x;
    if (Math.abs(p.y - p.py) < 0.01) p.py = p.y;
    p.moving = Math.abs(p.x - p.px) > 0.02 || Math.abs(p.y - p.py) > 0.02;
    state.blocks.forEach(b => {
      b.px += (b.x - b.px) * ease;
      b.py += (b.y - b.py) * ease;
      if (Math.abs(b.x - b.px) < 0.01) b.px = b.x;
      if (Math.abs(b.y - b.py) < 0.01) b.py = b.y;
    });

    if (screen !== "playing") return;

    moveCooldown -= dt;
    const dir = heldDirs[heldDirs.length - 1];
    if (dir && moveCooldown <= 0) {
      const result = JTQPlayer.tryMove(state, dir);
      moveCooldown = result.moved ? 0.155 : 0.11;
      handleMoveResult(result, time);
    }

    JTQEnemies.updateAll(enemies, dt);
    for (const e of enemies) {
      if (JTQEnemies.touchesPlayer(e, p) && p.invulnerableUntil <= time) {
        damage("enemy");
        // knock the player one tile away from the enemy, if free
        const dx = Math.sign(p.x - Math.round(e.px));
        const dy = Math.sign(p.y - Math.round(e.py));
        const kx = p.x + (dx !== 0 ? dx : 0), ky = p.y + (dx === 0 ? dy : 0);
        if (!JTQCollision.playerBlockReason(state, kx, ky) &&
            !JTQCollision.blockAt(state, kx, ky)) {
          p.x = kx; p.y = ky;
          if (!"!FrB".includes(JTQCollision.tileAt(state, kx, ky))) {
            state.lastSafe = { x: kx, y: ky };
          }
          const pickup = JTQCollectibles.checkPickup(state);
          if (pickup) JTQUI.updateHUD(state, LEVELS[state.levelIndex], state.levelIndex);
        }
        break;
      }
    }

    // Timed traps on the player's tile.
    const t = JTQCollision.tileAt(state, p.x, p.y);
    if (t === "!") damage("trap");
    else if (t === "F" && JTQTraps.fireActive(time, p.x, p.y)) damage("trap");
    else if (t === "r" && JTQTraps.rockDanger(time, p.x, p.y)) damage("trap");
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt, now);
    if (state) {
      ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
      JTQMap.draw(ctx, state, LEVELS[state.levelIndex], enemies, now, TILE, fx);
    }
    requestAnimationFrame(frame);
  }

  /* ---------------- Canvas sizing (crisp on retina) ---------------- */
  function fitCanvas() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = COLS * TILE * dpr;
    canvas.height = ROWS * TILE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", fitCanvas);
  fitCanvas();

  /* ---------------- Input: keyboard ---------------- */
  const KEY_DIRS = {
    ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
    w: "up", s: "down", a: "left", d: "right",
    W: "up", S: "down", A: "left", D: "right"
  };
  function pressDir(dir) {
    heldDirs = heldDirs.filter(d => d !== dir);
    heldDirs.push(dir);
  }
  function releaseDir(dir) {
    heldDirs = heldDirs.filter(d => d !== dir);
  }

  window.addEventListener("keydown", e => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "Enter"].includes(e.key)) {
      e.preventDefault();
    }
    AudioFX.ensure();
    if (KEY_DIRS[e.key]) {
      if (!e.repeat) pressDir(KEY_DIRS[e.key]);
      return;
    }
    if (e.repeat) return;
    if (e.key === " " || e.key === "Enter") {
      if (screen === "playing") interact();
    } else if (e.key === "Escape" || e.key === "p" || e.key === "P") {
      if (screen === "playing") pauseGame();
      else if (screen === "paused") resumeGame();
    } else if (e.key === "r" || e.key === "R") {
      if (screen === "playing" || screen === "paused" || screen === "gameover") {
        startLevel(state.levelIndex);
      }
    }
  });
  window.addEventListener("keyup", e => {
    if (KEY_DIRS[e.key]) releaseDir(KEY_DIRS[e.key]);
  });
  window.addEventListener("blur", () => { heldDirs = []; });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseGame();
  });

  /* ---------------- Input: touch pad + swipe ---------------- */
  document.querySelectorAll(".dpad-btn").forEach(btn => {
    const dir = btn.dataset.dir;
    const start = e => { e.preventDefault(); AudioFX.ensure(); pressDir(dir); };
    const end = e => { e.preventDefault(); releaseDir(dir); };
    btn.addEventListener("pointerdown", start);
    btn.addEventListener("pointerup", end);
    btn.addEventListener("pointerleave", end);
    btn.addEventListener("pointercancel", end);
    btn.addEventListener("contextmenu", e => e.preventDefault());
  });
  document.getElementById("btn-interact").addEventListener("click", e => {
    if (e.currentTarget) e.currentTarget.blur();
    AudioFX.ensure(); interact();
  });

  let touchStart = null;
  canvas.addEventListener("touchstart", e => {
    const t = e.changedTouches[0];
    touchStart = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  canvas.addEventListener("touchend", e => {
    if (!touchStart || screen !== "playing") return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x, dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    const dir = Math.abs(dx) > Math.abs(dy)
      ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up");
    pressDir(dir);
    setTimeout(() => releaseDir(dir), 180);
  }, { passive: true });

  /* ---------------- Buttons & screens ---------------- */
  const on = (id, fn) => document.getElementById(id).addEventListener("click", e => {
    if (e.currentTarget) e.currentTarget.blur();
    AudioFX.ensure(); fn();
  });

  on("btn-new", () => {
    const hasProgress = save.unlocked > 1 || Object.keys(save.completed).length > 0;
    if (hasProgress &&
        !window.confirm("Start a new game? Your saved progress will be reset.")) return;
    const settings = save.settings;
    save = JTQStorage.reset();
    save.settings = settings;
    JTQStorage.save(save);
    startLevel(0);
  });
  on("btn-continue", () => {
    let target = Math.min(save.currentLevel, save.unlocked - 1);
    if (save.completed[target]) {
      const next = LEVELS.findIndex((_, i) => i < save.unlocked && !save.completed[i]);
      if (next >= 0) target = next;
    }
    startLevel(Math.max(0, target));
  });
  on("btn-levels", () => {
    JTQUI.buildLevelSelect(save, LEVELS, i => startLevel(i));
    JTQUI.showScreen("levels");
  });
  on("btn-how", () => JTQUI.showScreen("how"));
  on("btn-settings", () => { refreshSettings(); JTQUI.showScreen("settings"); });
  document.querySelectorAll("[data-back]").forEach(btn =>
    btn.addEventListener("click", () => {
      btn.blur();
      JTQUI.refreshMenu(save, LEVELS.length);
      JTQUI.showScreen("menu");
      screen = "menu";
    }));

  on("btn-pause", () => { if (screen === "playing") pauseGame(); });
  on("btn-restart", () => {
    if (screen === "playing" || screen === "paused") startLevel(state.levelIndex);
  });
  on("btn-menu", () => toMenu());
  on("btn-resume", resumeGame);
  on("btn-pause-restart", () => startLevel(state.levelIndex));
  on("btn-pause-menu", toMenu);
  on("btn-next", () => startLevel(Math.min(LEVELS.length - 1, state.levelIndex + 1)));
  on("btn-replay", () => startLevel(state.levelIndex));
  on("btn-complete-menu", toMenu);
  on("btn-retry", () => startLevel(state.levelIndex));
  on("btn-gameover-menu", toMenu);

  function refreshSettings() {
    document.getElementById("toggle-sound").textContent = save.settings.sound ? "On" : "Off";
    document.getElementById("toggle-music").textContent = save.settings.music ? "On" : "Off";
  }
  on("toggle-sound", () => {
    save.settings.sound = !save.settings.sound;
    JTQStorage.save(save); refreshSettings();
    if (save.settings.sound) AudioFX.sounds.diamond();
  });
  on("toggle-music", () => {
    save.settings.music = !save.settings.music;
    JTQStorage.save(save); refreshSettings();
    if (save.settings.music) AudioFX.startMusic(); else AudioFX.stopMusic();
  });
  on("btn-reset", () => {
    if (!window.confirm("Reset all saved progress?")) return;
    const settings = save.settings;
    save = JTQStorage.reset();
    save.settings = settings;
    JTQStorage.save(save);
    JTQUI.toast("Progress reset. Fresh adventure awaits!");
    toMenu();
  });

  /* ---------------- Boot ---------------- */
  loadLevel(Math.min(save.currentLevel, LEVELS.length - 1), false);
  JTQUI.refreshMenu(save, LEVELS.length);
  JTQUI.showScreen("menu");
  requestAnimationFrame(frame);
})();
