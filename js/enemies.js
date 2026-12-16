/* Enemies:
   - Patrol enemies (spider / bat / scorpion) walk a fixed waypoint path.
   - The Jungle Troll patrols, notices the player, chases (BFS pathfinding),
     telegraphs and performs a ground smash, then sits stunned in recovery.
     Strike it while stunned (interact), or bait its smash onto a trap tile,
     to hurt it. Three hits defeat it.
   - Moving stone platforms slide along a path as a moving trap.
   Pure logic (no DOM); main.js supplies hooks for damage/sound/particles. */
"use strict";
const JTQEnemies = (() => {
  const C = (typeof JTQCollision !== "undefined")
    ? JTQCollision
    : (typeof require !== "undefined" ? require("./collision.js") : null);

  function create(defs) {
    return (defs || []).map(def => {
      const path = def.path.map(p => ({ x: p[0], y: p[1] }));
      const base = {
        type: def.type || "patrol",
        path,
        speed: def.speed || 1,
        segment: 0,
        direction: 1,
        t: 0,
        px: path[0].x, py: path[0].y,
        x: path[0].x, y: path[0].y,
        facing: 1
      };
      if (base.type === "troll") {
        Object.assign(base, {
          health: 3, maxHealth: 3,
          mode: "patrol",        // patrol|chase|telegraph|smash|stunned|hurt|defeated
          modeTimer: 0,
          stepFrom: { x: base.x, y: base.y },
          stepTo: { x: base.x, y: base.y },
          stepT: 1,
          noticeCooldown: 0,
          defeatedAt: 0
        });
      }
      return base;
    });
  }

  /* --- patrol + platform: smooth ping-pong along waypoints --- */
  function updatePatrol(enemy, dt) {
    if (enemy.path.length < 2) return;
    const from = enemy.path[enemy.segment];
    const to = enemy.path[enemy.segment + enemy.direction];
    const dist = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    const speed = enemy.type === "platform" ? enemy.speed : enemy.speed;
    enemy.t += (speed * dt) / Math.max(1, dist);
    if (enemy.t >= 1) {
      enemy.t = 0;
      enemy.segment += enemy.direction;
      if (enemy.segment >= enemy.path.length - 1) enemy.direction = -1;
      if (enemy.segment <= 0) enemy.direction = 1;
    }
    const a = enemy.path[enemy.segment];
    const b = enemy.path[enemy.segment + enemy.direction];
    enemy.px = a.x + (b.x - a.x) * enemy.t;
    enemy.py = a.y + (b.y - a.y) * enemy.t;
    enemy.x = Math.round(enemy.px);
    enemy.y = Math.round(enemy.py);
    if (b.x !== a.x) enemy.facing = b.x > a.x ? 1 : -1;
  }

  /* --- troll helpers --- */
  function walkableForTroll(state, x, y) {
    if (!C.inBounds(state, x, y)) return false;
    const t = C.tileAt(state, x, y);
    if (t === "#" || t === "G" || t === "D" || t === "d" || t === "X" ||
        t === "H" || t === "T" || t === "U") return false;
    if (t === "~" && !state.filled.has(C.key(x, y))) return false;
    if (state.collapsed.has(C.key(x, y))) return false;
    if (C.blockAt(state, x, y)) return false;
    return true;
  }

  /* BFS next step from (sx,sy) toward (tx,ty); null if unreachable. */
  function nextStepToward(state, sx, sy, tx, ty) {
    if (sx === tx && sy === ty) return null;
    const queue = [[sx, sy]];
    const prev = new Map([[sx + "," + sy, null]]);
    while (queue.length) {
      const [x, y] = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = nx + "," + ny;
        if (prev.has(k)) continue;
        const isTarget = nx === tx && ny === ty;
        if (!isTarget && !walkableForTroll(state, nx, ny)) continue;
        prev.set(k, [x, y]);
        if (isTarget) {
          let cur = [nx, ny];
          while (prev.get(cur[0] + "," + cur[1]) &&
                 !(prev.get(cur[0] + "," + cur[1])[0] === sx &&
                   prev.get(cur[0] + "," + cur[1])[1] === sy)) {
            cur = prev.get(cur[0] + "," + cur[1]);
          }
          return { x: cur[0], y: cur[1] };
        }
        queue.push([nx, ny]);
      }
    }
    return null;
  }

  const distToPlayer = (e, p) => Math.hypot(e.px - p.px, e.py - p.py);

  function startStep(troll, to) {
    troll.stepFrom = { x: troll.x, y: troll.y };
    troll.stepTo = to;
    troll.stepT = 0;
    if (to.x !== troll.x) troll.facing = to.x > troll.x ? 1 : -1;
  }

  /* Advance tile-to-tile movement; returns true when a step completes. */
  function advanceStep(troll, dt, tilesPerSecond) {
    if (troll.stepT >= 1) return true;
    troll.stepT = Math.min(1, troll.stepT + dt * tilesPerSecond);
    troll.px = troll.stepFrom.x + (troll.stepTo.x - troll.stepFrom.x) * troll.stepT;
    troll.py = troll.stepFrom.y + (troll.stepTo.y - troll.stepFrom.y) * troll.stepT;
    if (troll.stepT >= 1) {
      troll.x = troll.stepTo.x;
      troll.y = troll.stepTo.y;
      troll.px = troll.x; troll.py = troll.y;
      return true;
    }
    return false;
  }

  function hurtTroll(troll, hooks, cause) {
    if (troll.mode === "defeated") return false;
    troll.health -= 1;
    if (hooks && hooks.onTrollHurt) hooks.onTrollHurt(troll, cause);
    if (troll.health <= 0) {
      troll.mode = "defeated";
      troll.modeTimer = 0;
      if (hooks && hooks.onTrollDefeated) hooks.onTrollDefeated(troll);
    } else {
      troll.mode = "hurt";
      troll.modeTimer = 0.55;
    }
    return true;
  }

  function updateTroll(troll, dt, state, hooks) {
    const player = state.player;
    troll.modeTimer -= dt;
    troll.noticeCooldown = Math.max(0, troll.noticeCooldown - dt);
    const dist = distToPlayer(troll, player);

    switch (troll.mode) {
      case "defeated":
        return; // main.js animates/removes via modeTimer counting up below
      case "hurt":
        if (troll.modeTimer <= 0) { troll.mode = "chase"; }
        return;
      case "stunned": // recovery after a smash: the moment to strike!
        if (troll.modeTimer <= 0) troll.mode = dist < 5 ? "chase" : "patrol";
        return;
      case "telegraph": // arms raised, ground warning showing
        if (troll.modeTimer <= 0) {
          troll.mode = "smash";
          troll.modeTimer = 0.38;
          const hitPlayer = dist <= 1.85;
          if (hooks && hooks.onTrollSmash) hooks.onTrollSmash(troll, hitPlayer);
          // Environmental weakness: smashing on a trap hurts the troll.
          const tile = C.tileAt(state, troll.x, troll.y);
          if ("!FApr".includes(tile)) {
            hurtTroll(troll, hooks, "trap");
          }
        }
        return;
      case "smash":
        if (troll.modeTimer <= 0) {
          troll.mode = "stunned";
          troll.modeTimer = 2.4;
          if (hooks && hooks.onTrollStunned) hooks.onTrollStunned(troll);
        }
        return;
      case "patrol": {
        if (dist < 4.6) {
          troll.mode = "chase";
          if (troll.noticeCooldown <= 0) {
            troll.noticeCooldown = 4;
            if (hooks && hooks.onTrollNotice) hooks.onTrollNotice(troll);
          }
          return;
        }
        if (advanceStep(troll, dt, 1.35 * troll.speed)) {
          const target = troll.path[troll.segment + troll.direction] ||
                         troll.path[0];
          if (troll.x === target.x && troll.y === target.y) {
            troll.segment += troll.direction;
            if (troll.segment >= troll.path.length - 1) troll.direction = -1;
            if (troll.segment <= 0) troll.direction = 1;
          }
          const next = nextStepToward(state, troll.x, troll.y,
            troll.path[troll.segment + troll.direction].x,
            troll.path[troll.segment + troll.direction].y);
          if (next) startStep(troll, next);
        }
        return;
      }
      case "chase": {
        if (dist > 7) { troll.mode = "patrol"; return; }
        if (dist <= 1.55 && troll.stepT >= 1) {
          troll.mode = "telegraph";
          troll.modeTimer = 0.72;
          if (player.px !== troll.px) {
            troll.facing = player.px > troll.px ? 1 : -1;
          }
          if (hooks && hooks.onTrollTelegraph) hooks.onTrollTelegraph(troll);
          return;
        }
        if (advanceStep(troll, dt, 2.55 * troll.speed)) { // running
          const next = nextStepToward(state, troll.x, troll.y,
                                      player.x, player.y);
          if (next && !(next.x === player.x && next.y === player.y)) {
            startStep(troll, next);
          } else if (next) {
            // adjacent: step right up to the player then smash next tick
            troll.mode = "telegraph";
            troll.modeTimer = 0.72;
            if (hooks && hooks.onTrollTelegraph) hooks.onTrollTelegraph(troll);
          }
        }
        return;
      }
      default:
        troll.mode = "patrol";
    }
  }

  function update(enemy, dt, state, hooks) {
    if (enemy.type === "troll") {
      if (enemy.mode === "defeated") enemy.modeTimer += dt;
      else updateTroll(enemy, dt, state, hooks);
    } else {
      updatePatrol(enemy, dt);
    }
  }

  function updateAll(enemies, dt, state, hooks) {
    enemies.forEach(e => update(e, dt, state, hooks));
  }

  function touchesPlayer(enemy, player) {
    const dx = enemy.px - player.px, dy = enemy.py - player.py;
    const radius = enemy.type === "troll" ? 0.85 : 0.6;
    return dx * dx + dy * dy < radius * radius;
  }

  /* Is this enemy currently dangerous to touch? */
  function isDangerous(enemy) {
    if (enemy.type === "troll") {
      return enemy.mode === "patrol" || enemy.mode === "chase";
    }
    return true;
  }

  return { create, update, updateAll, touchesPlayer, isDangerous,
           hurtTroll, nextStepToward };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQEnemies;
