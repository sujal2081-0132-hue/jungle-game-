/* Jungle Treasure Quest — game loop, input, audio and screen flow.
   All artwork and sound are generated in code: no external assets. */
"use strict";
(() => {
  const TILE = 48;                 // logical pixels per tile
  const COLS = 15, ROWS = 11;
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");

  let save = JTQStorage.load();
  // Migration: players who finished level 10 before the boss update
  // should find the new final level unlocked.
  if ((save.completed[9] || save.bossDefeated) && save.unlocked < LEVELS.length) {
    save.unlocked = LEVELS.length;
    JTQStorage.save(save);
  }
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
      collapse: () => tone(220, 0.35, "sawtooth", 0.04, 0, 55),
      roar: () => { tone(110, 0.5, "sawtooth", 0.09, 0, 65); tone(82, 0.55, "square", 0.06, 0.05, 55); },
      smash: () => { tone(65, 0.4, "sine", 0.14, 0, 38); tone(180, 0.18, "square", 0.05, 0, 70); },
      hop: () => tone(420, 0.16, "sine", 0.05, 0, 760),
      strike: () => { tone(240, 0.14, "square", 0.08, 0, 90); tone(880, 0.2, "triangle", 0.06, 0.05); },
      switchOn: () => { tone(740, 0.12, "sine", 0.07); tone(1108, 0.22, "sine", 0.07, 0.09); },
      ultimate: () => [1046, 1318, 1568, 2093, 2637].forEach((f, i) => tone(f, 0.34, "sine", 0.08, i * 0.11)),
      bossAwaken: () => { tone(55, 1.1, "sawtooth", 0.1, 0, 42); tone(110, 0.9, "square", 0.06, 0.15, 73); }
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
    state.boss = level.boss ? JTQBoss.create() : null;
    enemies = JTQEnemies.create(level.enemies);
    fx = freshFx();
    heldDirs = [];
    moveCooldown = 0;
    JTQUI.updateHUD(state, level, index);
    if (state.boss) JTQUI.showBossBar(state.boss); else JTQUI.hideBossBar();
    if (showBanner && level.boss) {
      JTQUI.banner("🗿 THE ANCIENT GUARDIAN HAS AWAKENED!", level.hint);
      fx.shake = 10;
      setTimeout(() => AudioFX.sounds.bossAwaken(), 60);
    } else if (showBanner) {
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
    JTQUI.hideBossBar();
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
    document.getElementById("btn-next").textContent =
      LEVELS[i + 1] && LEVELS[i + 1].boss ? "🗿 Face the Final Boss" : "▶ Next Level";
    setTimeout(() => { if (screen === "complete") JTQUI.showScreen("complete"); }, 650);
  }

  function victory() {
    screen = "complete";
    const i = state.levelIndex;
    save.completed[i] = true;
    save.bossDefeated = true;
    save.unlocked = LEVELS.length;
    save.bestDiamonds[i] = Math.max(save.bestDiamonds[i] || 0, state.diamonds);
    save.currentLevel = i;
    JTQStorage.save(save);
    JTQUI.hideBossBar();
    AudioFX.sounds.ultimate();
    setTimeout(() => AudioFX.sounds.complete(), 450);
    for (let n = 0; n < 4; n++) {
      setTimeout(() => burst(2 + Math.random() * 11, 2 + Math.random() * 6,
        ["#54e0ff", "#ffd75e", "#54ffb0", "#ff8cc6", "#ffb84d"], 42, 3.2), n * 260);
    }
    const totalDiamonds = Object.values(save.bestDiamonds)
      .reduce((a, b) => a + b, 0);
    const levelsDone = Object.keys(save.completed).length;
    document.getElementById("victory-stats").innerHTML =
      "💎 Total diamonds collected: <strong>" + totalDiamonds + "</strong><br>" +
      "🗺️ Levels completed: <strong>" + levelsDone + " / " + LEVELS.length + "</strong><br>" +
      "🗿 Boss defeated: <strong>✅ The Ancient Stone Guardian</strong>";
    setTimeout(() => { if (screen === "complete") JTQUI.showScreen("victory"); }, 900);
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
    state.player.damageUntil = now + 650;
    fx.shake = 9;
    AudioFX.sounds.hurt();
    burst(state.player.x + 0.5, state.player.y + 0.5, ["#ff5470", "#ffb3c0"], 16, 2.4);
    JTQUI.updateHUD(state, LEVELS[state.levelIndex], state.levelIndex);
    if (state.health <= 0) {
      screen = "dying";
      state.player.deathAt = now;
      JTQUI.hideBossBar();
      setTimeout(() => { if (screen === "dying") gameOver(); }, 1150);
      return;
    }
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
    if (result.pushed) {
      AudioFX.sounds.push();
      p.pushUntil = performance.now() + 240;
    } else AudioFX.sounds.step();
    if (state.boss && JTQCollision.tileAt(state, p.x, p.y) === "S") {
      JTQBoss.lightSwitch(state.boss, p.x, p.y, bossHooks);
    }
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
      if (pickup.type === "diamond" || pickup.type === "treasure") {
        p.collectUntil = performance.now() + 520;
      }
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
      } else if (pickup.type === "ultimate") {
        p.collectUntil = performance.now() + 700;
        burst(cx, cy, ["#54e0ff", "#ffd75e", "#ffffff"], 46, 3.2);
        floater(cx, cy - 0.5, "👑 ULTIMATE DIAMOND!", "#ffd75e");
      } else if (pickup.type === "heart") {
        AudioFX.sounds.heart();
        floater(cx, cy - 0.3, "+1 ❤️", "#ff8ca0");
      }
      if (before < state.required && state.diamonds >= state.required) {
        AudioFX.sounds.exitReady();
        JTQUI.toast("🚪 Enough diamonds — the exit is open! Find the glowing doorway.");
      }
    }

    // Landing on spikes / lava hurts immediately.
    const landedTile = JTQCollision.tileAt(state, p.x, p.y);
    if (landedTile === "!" || landedTile === "L") damage("trap");

    JTQUI.updateHUD(state, LEVELS[state.levelIndex], state.levelIndex);
    if (pickup && pickup.type === "ultimate" && screen === "playing") {
      victory();
      return;
    }
    if (result.enteredExit && screen === "playing") completeLevel();
  }

  /* ---------------- Troll & boss event hooks ---------------- */
  const trollHooks = {
    onTrollNotice(troll) {
      AudioFX.sounds.roar();
      JTQUI.toast("👹 The Jungle Troll spotted you! Dodge its smash!");
      floater(troll.px + 0.5, troll.py - 0.4, "👹 ROAR!", "#ffb84d");
    },
    onTrollTelegraph() { AudioFX.sounds.roar(); },
    onTrollSmash(troll, hitPlayer) {
      AudioFX.sounds.smash();
      fx.shake = Math.max(fx.shake, 11);
      burst(troll.px + 0.5, troll.py + 0.85, ["#8a7a5c", "#c9b896", "#5d944e"], 26, 2.8);
      if (hitPlayer) damage("enemy");
    },
    onTrollStunned(troll) {
      JTQUI.toast("💫 The troll is stunned — strike it with Space!");
      floater(troll.px + 0.5, troll.py - 0.4, "💫 STUNNED!", "#ffe27a");
    },
    onTrollHurt(troll, cause) {
      AudioFX.sounds.strike();
      burst(troll.px + 0.5, troll.py + 0.3, ["#ff5470", "#ffd75e"], 20, 2.4);
      floater(troll.px + 0.5, troll.py - 0.5,
              cause === "trap" ? "💥 Trap hit! " + troll.health + " HP" : "💥 Hit! " + troll.health + " HP",
              "#ff8ca0");
    },
    onTrollDefeated(troll) {
      AudioFX.sounds.treasure();
      fx.shake = Math.max(fx.shake, 8);
      burst(troll.px + 0.5, troll.py + 0.4,
            ["#5d944e", "#ffd75e", "#54e0ff"], 44, 3.2);
      state.diamonds += 2;
      state.player.collectUntil = performance.now() + 600;
      floater(troll.px + 0.5, troll.py - 0.6, "👹 Troll defeated! +2 💎", "#ffd75e");
      JTQUI.toast("🏆 Jungle Troll defeated! +2 diamonds");
      if (state.diamonds >= state.required) {
        JTQUI.toast("🚪 Enough diamonds — the exit is open!");
      }
      JTQUI.updateHUD(state, LEVELS[state.levelIndex], state.levelIndex);
    }
  };

  const bossHooks = {
    onIntroDone() {
      JTQUI.toast("🗿 Light both ancient switches to expose its core!");
    },
    onTelegraph(boss, kind) {
      if (kind === "smash") JTQUI.toast("⚠️ Stone Smash — move out of the red circle!");
      else if (kind === "rocks") JTQUI.toast("🪨 Rock Throw — keep moving!");
      else JTQUI.toast("🌊 Ground Shockwave — hop with Space!");
    },
    onSmash(boss, target, hit) {
      AudioFX.sounds.smash();
      fx.shake = Math.max(fx.shake, 14);
      burst(target.x + 0.5, target.y + 0.7, ["#8a7a5c", "#c9b896", "#ffb84d"], 38, 3.4);
      if (hit) damage("enemy");
    },
    onRockThrow() { AudioFX.sounds.roar(); },
    onRockLand(boss, rock, hit) {
      AudioFX.sounds.smash();
      fx.shake = Math.max(fx.shake, 6);
      burst(rock.tx + 0.5, rock.ty + 0.7, ["#8a7a5c", "#c9b896"], 16, 2.2);
      if (hit) damage("enemy");
    },
    onShockwave() {
      AudioFX.sounds.smash();
      fx.shake = Math.max(fx.shake, 12);
    },
    onShockwaveHit(boss, hit) {
      if (hit) damage("enemy");
      else JTQUI.toast("✨ You hopped the shockwave!");
    },
    onSwitchLit(boss, x, y, count) {
      AudioFX.sounds.switchOn();
      burst(x + 0.5, y + 0.3, ["#ffd75e", "#fff3c4"], 18, 2);
      JTQUI.toast(count >= 2
        ? "🔥 Both switches lit — the core is exposed!"
        : "✨ Ancient switch lit (" + count + "/2) — light the other one!");
    },
    onSwitchFaded() { JTQUI.toast("🕯️ An ancient switch faded…"); },
    onVulnerable(boss) {
      AudioFX.sounds.exitReady();
      JTQUI.banner("🔥 THE CORE IS EXPOSED!", "Strike the glowing weak point with Space!");
      JTQUI.showBossBar(boss);
    },
    onVulnerableEnd() { JTQUI.toast("🗿 The Guardian shields its core again…"); },
    onBossHurt(boss) {
      AudioFX.sounds.strike();
      fx.shake = Math.max(fx.shake, 10);
      burst(boss.px + 0.5, boss.py - 0.4, ["#ff5a3c", "#ffd75e", "#fff3c4"], 36, 3);
      floater(boss.px + 0.5, boss.py - 1.6, "💥 CORE HIT!", "#ffb84d");
      JTQUI.showBossBar(boss);
    },
    onPhaseChange(boss, phase) {
      AudioFX.sounds.roar();
      fx.shake = Math.max(fx.shake, 9);
      JTQUI.banner("🗿 PHASE " + phase + "!",
        phase === 2 ? "The Guardian hurls boulders — keep moving!"
                    : "The Guardian shakes the earth — hop the shockwaves!");
    },
    onBossDefeated(boss) {
      AudioFX.sounds.bossAwaken();
      fx.shake = 16;
      JTQUI.banner("💥 THE GUARDIAN FALLS!", "The giant treasure door is opening…");
      burst(boss.px + 0.5, boss.py, ["#8a7a5c", "#ffb84d", "#ff5a3c"], 60, 3.6);
      JTQUI.showBossBar(boss);
    },
    onDefeatFinished() {
      state.gateOpen = true;
      fx.gateAnim = 0;
      AudioFX.sounds.gate();
      JTQUI.hideBossBar();
      JTQUI.toast("🚪 The treasure door rumbles open — claim the Ultimate Diamond!");
    }
  };

  function interact() {
    if (screen !== "playing") return;
    const p = state.player;
    // Strike a stunned troll
    const troll = enemies.find(e => e.type === "troll" && e.mode === "stunned" &&
      Math.hypot(e.px - p.px, e.py - p.py) <= 1.9);
    if (troll) {
      JTQEnemies.hurtTroll(troll, trollHooks, "strike");
      return;
    }
    // Boss arena: strike the exposed core, otherwise hop
    if (state.boss && state.boss.mode !== "gone" &&
        state.boss.mode !== "defeated") {
      const d = JTQBoss.distToPlayer(state.boss, p);
      if (state.boss.mode === "vulnerable" && d <= 2.6) {
        JTQBoss.strike(state.boss, bossHooks);
        return;
      }
      if (state.boss.mode === "vulnerable") {
        JTQUI.toast("🔥 Get close to the glowing core and strike with Space!");
        return;
      }
      if (!p.jumpUntil || p.jumpUntil <= performance.now()) {
        p.jumpUntil = performance.now() + 420;
        AudioFX.sounds.hop();
      }
      return;
    }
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

    JTQEnemies.updateAll(enemies, dt, state, trollHooks);
    enemies = enemies.filter(e =>
      !(e.type === "troll" && e.mode === "defeated" && e.modeTimer > 1.6));
    if (state.boss) {
      JTQBoss.update(state.boss, dt, state, bossHooks);
      if (state.boss.mode !== "gone" && state.boss.mode !== "defeated") {
        JTQUI.showBossBar(state.boss);
      }
      if (JTQBoss.isDangerous(state.boss) &&
          JTQBoss.distToPlayer(state.boss, p) < 1.25 &&
          p.invulnerableUntil <= time) {
        damage("enemy");
      }
    }
    for (const e of enemies) {
      if (JTQEnemies.isDangerous(e) && JTQEnemies.touchesPlayer(e, p) &&
          p.invulnerableUntil <= time) {
        damage("enemy");
        // knock the player one tile away from the enemy, if free
        const dx = Math.sign(p.x - Math.round(e.px));
        const dy = Math.sign(p.y - Math.round(e.py));
        const kx = p.x + (dx !== 0 ? dx : 0), ky = p.y + (dx === 0 ? dy : 0);
        if (!JTQCollision.playerBlockReason(state, kx, ky) &&
            !JTQCollision.blockAt(state, kx, ky)) {
          p.x = kx; p.y = ky;
          if (!"!FrBApL".includes(JTQCollision.tileAt(state, kx, ky))) {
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
    if (t === "!" || t === "L") damage("trap");
    else if (t === "F" && JTQTraps.fireActive(time, p.x, p.y)) damage("trap");
    else if (t === "r" && JTQTraps.rockDanger(time, p.x, p.y)) damage("trap");
    else if (t === "A" && JTQTraps.axeDanger(time, p.x, p.y)) damage("trap");
    else if (t === "p" && JTQTraps.poisonDanger(time, p.x, p.y)) damage("trap");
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
  on("btn-victory-again", () => startLevel(0));
  on("btn-victory-menu", toMenu);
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
