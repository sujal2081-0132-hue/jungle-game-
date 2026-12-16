/* THE ANCIENT STONE GUARDIAN — final boss.
   Three attack phases by remaining health:
     Phase 1 (health 5-6): Stone Smash — telegraphed AoE around a target.
     Phase 2 (health 3-4): Rock Throw — lobbed rocks that land as rubble.
     Phase 3 (health 1-2): Ground Shockwave — expanding ring; hop (Space)
                            or get far away.
   Weakness: light both ancient switches (S tiles) to expose the glowing
   core for a few seconds, then strike it with Space. Each strike deals 2.
   Pure logic; main.js supplies hooks for damage/sound/particles/banner. */
"use strict";
const JTQBoss = (() => {
  const C = (typeof JTQCollision !== "undefined")
    ? JTQCollision
    : (typeof require !== "undefined" ? require("./collision.js") : null);

  function create() {
    return {
      name: "THE ANCIENT STONE GUARDIAN",
      x: 7, y: 4, px: 7, py: 4,       // centre tile (sprite is ~2.4 tiles)
      health: 6, maxHealth: 6,
      mode: "intro",                  // intro|stalk|telegraph|attack|vulnerable|hurt|defeated|gone
      modeTimer: 2.8,
      attackCooldown: 1.6,
      attackKind: null,               // smash|rocks|shockwave
      target: null,                   // telegraphed smash centre {x,y}
      projectiles: [],                // thrown rocks
      shockwave: null,                // {x,y,radius,hitDone}
      switchesLit: new Set(),         // "x,y" of lit ancient switches
      switchTimers: {},               // "x,y" -> seconds remaining
      vulnerableTimer: 0,
      hurtTimer: 0,
      facing: 1,
      announcedPhase: 1
    };
  }

  const phaseOf = boss => boss.health > 4 ? 1 : boss.health > 2 ? 2 : 3;
  const distToPlayer = (boss, p) => Math.hypot(boss.px - p.px, boss.py - p.py);

  function lightSwitch(boss, x, y, hooks) {
    const k = C.key(x, y);
    if (boss.mode === "vulnerable" || boss.mode === "defeated" ||
        boss.mode === "gone" || boss.mode === "intro") return false;
    if (boss.switchesLit.has(k)) { boss.switchTimers[k] = 14; return false; }
    boss.switchesLit.add(k);
    boss.switchTimers[k] = 14;
    if (hooks && hooks.onSwitchLit) {
      hooks.onSwitchLit(boss, x, y, boss.switchesLit.size);
    }
    if (boss.switchesLit.size >= 2) {
      boss.switchesLit.clear();
      boss.switchTimers = {};
      boss.mode = "vulnerable";
      boss.vulnerableTimer = 7;
      boss.projectiles = [];
      boss.shockwave = null;
      if (hooks && hooks.onVulnerable) hooks.onVulnerable(boss);
    }
    return true;
  }

  /* Player strikes the exposed core. Returns true if it connected. */
  function strike(boss, hooks) {
    if (boss.mode !== "vulnerable") return false;
    boss.health -= 2;
    boss.hurtTimer = 0.7;
    if (hooks && hooks.onBossHurt) hooks.onBossHurt(boss);
    if (boss.health <= 0) {
      boss.health = 0;
      boss.mode = "defeated";
      boss.modeTimer = 0;
      boss.projectiles = [];
      boss.shockwave = null;
      if (hooks && hooks.onBossDefeated) hooks.onBossDefeated(boss);
    } else {
      boss.mode = "stalk";
      boss.attackCooldown = 2.2;
      const phase = phaseOf(boss);
      if (phase !== boss.announcedPhase) {
        boss.announcedPhase = phase;
        if (hooks && hooks.onPhaseChange) hooks.onPhaseChange(boss, phase);
      }
    }
    return true;
  }

  function beginAttack(boss, state, hooks) {
    const phase = phaseOf(boss);
    boss.attackKind = phase === 1 ? "smash" : phase === 2 ? "rocks" : "shockwave";
    boss.mode = "telegraph";
    boss.modeTimer = boss.attackKind === "rocks" ? 0.8 : 1.0;
    boss.target = { x: state.player.x, y: state.player.y };
    if (hooks && hooks.onTelegraph) hooks.onTelegraph(boss, boss.attackKind);
  }

  function launchAttack(boss, state, hooks) {
    const p = state.player;
    boss.mode = "attack";
    if (boss.attackKind === "smash") {
      boss.modeTimer = 0.55;
      const hit = Math.hypot(p.px - boss.target.x, p.py - boss.target.y) <= 1.9;
      if (hooks && hooks.onSmash) hooks.onSmash(boss, boss.target, hit);
    } else if (boss.attackKind === "rocks") {
      boss.modeTimer = 1.5;
      for (let i = 0; i < 3; i++) {
        const tx = Math.max(1, Math.min(state.width - 2,
          p.x + (i === 0 ? 0 : (i === 1 ? -2 : 2))));
        const ty = Math.max(1, Math.min(state.height - 2,
          p.y + (i === 0 ? 0 : (i === 1 ? 1 : -1))));
        boss.projectiles.push({
          x: boss.px, y: boss.py - 0.6, tx, ty,
          t: -i * 0.45, duration: 0.95, landed: false
        });
      }
      if (hooks && hooks.onRockThrow) hooks.onRockThrow(boss);
    } else { // shockwave
      boss.modeTimer = 1.6;
      boss.shockwave = { x: boss.px, y: boss.py, radius: 0.4, hitDone: false };
      if (hooks && hooks.onShockwave) hooks.onShockwave(boss);
    }
  }

  function update(boss, dt, state, hooks) {
    const p = state.player;
    boss.hurtTimer = Math.max(0, boss.hurtTimer - dt);
    if (p.px !== boss.px) boss.facing = p.px > boss.px ? 1 : -1;

    // ancient switches stay lit for a while, then fade
    for (const k of Object.keys(boss.switchTimers)) {
      boss.switchTimers[k] -= dt;
      if (boss.switchTimers[k] <= 0) {
        delete boss.switchTimers[k];
        boss.switchesLit.delete(k);
        if (hooks && hooks.onSwitchFaded) hooks.onSwitchFaded(boss, k);
      }
    }

    // rubble from landed rocks crumbles away
    if (state.rubbleTimers) {
      for (const k of Object.keys(state.rubbleTimers)) {
        state.rubbleTimers[k] -= dt;
        if (state.rubbleTimers[k] <= 0) {
          delete state.rubbleTimers[k];
          state.rubble.delete(k);
        }
      }
    }

    switch (boss.mode) {
      case "gone":
        return;
      case "defeated":
        boss.modeTimer += dt;
        if (boss.modeTimer > 2.6 && hooks && hooks.onDefeatFinished) {
          boss.mode = "gone";
          hooks.onDefeatFinished(boss);
        }
        return;
      case "intro":
        boss.modeTimer -= dt;
        if (boss.modeTimer <= 0) {
          boss.mode = "stalk";
          if (hooks && hooks.onIntroDone) hooks.onIntroDone(boss);
        }
        return;
      case "vulnerable":
        boss.vulnerableTimer -= dt;
        if (boss.vulnerableTimer <= 0) {
          boss.mode = "stalk";
          boss.attackCooldown = 1.4;
          if (hooks && hooks.onVulnerableEnd) hooks.onVulnerableEnd(boss);
        }
        return;
      case "telegraph":
        boss.modeTimer -= dt;
        if (boss.modeTimer <= 0) launchAttack(boss, state, hooks);
        return;
      case "attack": {
        boss.modeTimer -= dt;
        // projectiles in flight
        boss.projectiles.forEach(rock => {
          if (rock.landed) return;
          rock.t += dt / rock.duration;
          if (rock.t >= 1) {
            rock.landed = true;
            const hit = p.x === rock.tx && p.y === rock.ty;
            if (!hit && C.tileAt(state, rock.tx, rock.ty) !== "#") {
              if (!state.rubbleTimers) state.rubbleTimers = {};
              state.rubble.add(C.key(rock.tx, rock.ty));
              state.rubbleTimers[C.key(rock.tx, rock.ty)] = 7;
            }
            if (hooks && hooks.onRockLand) hooks.onRockLand(boss, rock, hit);
          }
        });
        boss.projectiles = boss.projectiles.filter(r => !r.landed);
        // expanding shockwave ring
        if (boss.shockwave) {
          boss.shockwave.radius += dt * 4.6;
          const d = distToPlayer(boss, p);
          if (!boss.shockwave.hitDone &&
              Math.abs(d - boss.shockwave.radius) < 0.55) {
            boss.shockwave.hitDone = true;
            const jumping = p.jumpUntil && p.jumpUntil > performance.now();
            if (hooks && hooks.onShockwaveHit) {
              hooks.onShockwaveHit(boss, !jumping);
            }
          }
          if (boss.shockwave.radius > 9) boss.shockwave = null;
        }
        if (boss.modeTimer <= 0 && boss.projectiles.length === 0 &&
            !boss.shockwave) {
          boss.mode = "stalk";
          boss.attackCooldown = phaseOf(boss) === 3 ? 2.4 : 2.9;
        }
        return;
      }
      case "stalk":
      default: {
        // lumber slowly toward the player, keeping a menacing distance
        const d = distToPlayer(boss, p);
        if (d > 2.6) {
          const speed = 0.85;
          boss.px += ((p.px - boss.px) / d) * speed * dt;
          boss.py += ((p.py - boss.py) / d) * speed * dt;
          boss.px = Math.max(1.6, Math.min(state.width - 2.6, boss.px));
          boss.py = Math.max(2.2, Math.min(state.height - 2.4, boss.py));
          boss.x = Math.round(boss.px);
          boss.y = Math.round(boss.py);
        }
        boss.attackCooldown -= dt;
        if (boss.attackCooldown <= 0) beginAttack(boss, state, hooks);
      }
    }
  }

  function isDangerous(boss) {
    return boss.mode === "stalk" || boss.mode === "telegraph" ||
           boss.mode === "attack";
  }

  return { create, update, lightSwitch, strike, phaseOf, isDangerous,
           distToPlayer };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQBoss;
