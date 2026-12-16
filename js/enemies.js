/* Patrol enemies: walk a fixed waypoint path back and forth (ping-pong),
   moving smoothly tile to tile. Touching one costs a heart. */
"use strict";
const JTQEnemies = (() => {
  function create(defs) {
    return (defs || []).map(def => {
      const path = def.path.map(p => ({ x: p[0], y: p[1] }));
      return {
        path,
        speed: def.speed || 1,     // tiles per second
        segment: 0,                // index of waypoint we are leaving
        direction: 1,              // +1 forward, -1 back along the path
        t: 0,                      // 0..1 progress along current segment
        px: path[0].x, py: path[0].y,
        facing: 1
      };
    });
  }

  function update(enemy, dt) {
    if (enemy.path.length < 2) return;
    const from = enemy.path[enemy.segment];
    const to = enemy.path[enemy.segment + enemy.direction];
    const dist = Math.abs(to.x - from.x) + Math.abs(to.y - from.y);
    enemy.t += (enemy.speed * dt) / Math.max(1, dist);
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
    if (b.x !== a.x) enemy.facing = b.x > a.x ? 1 : -1;
  }

  function updateAll(enemies, dt) { enemies.forEach(e => update(e, dt)); }

  /* Player pixel position is in tile units too. */
  function touchesPlayer(enemy, player) {
    const dx = enemy.px - player.px, dy = enemy.py - player.py;
    return dx * dx + dy * dy < 0.36; // within 0.6 tiles
  }

  return { create, update, updateAll, touchesPlayer };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQEnemies;
