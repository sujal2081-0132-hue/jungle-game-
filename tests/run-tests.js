/* Automated verification for Jungle Treasure Quest.
   Run with:  node tests/run-tests.js
   - Validates every level's structure
   - Solves every level with a best-first search over the full puzzle
     state (player, blocks, keys, doors, gate, filled water, collapsed
     bridges, collected diamonds) to prove each level is completable
   - Unit-tests the core mechanics */
"use strict";
const assert = require("assert");
const LEVELS = require("../js/levels.js");
const Collision = require("../js/collision.js");
const Player = require("../js/player.js");
const Collectibles = require("../js/collectibles.js");
const Traps = require("../js/traps.js");
const Enemies = require("../js/enemies.js");
const Boss = require("../js/boss.js");
const Storage = require("../js/storage.js");

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log("  ✓ " + name);
}

/* ---------------- Level structure ---------------- */
console.log("Level structure:");
check("exactly 11 levels across 3 worlds/themes + boss arena", () => {
  assert.strictEqual(LEVELS.length, 11);
  const themes = LEVELS.map(l => l.theme);
  assert.deepStrictEqual(themes,
    ["jungle", "jungle", "jungle", "cave", "cave", "cave",
     "ruins", "ruins", "ruins", "ruins", "ruins"]);
  assert.strictEqual(LEVELS[10].boss, true, "final level is the boss arena");
});

LEVELS.forEach((level, i) => {
  check("level " + (i + 1) + " (" + level.name + ") is well-formed", () => {
    const rows = level.map;
    assert.strictEqual(rows.length, 11);
    rows.forEach(r => assert.strictEqual(r.length, 15, "row width: " + r));
    const flat = rows.join("");
    assert.strictEqual((flat.match(/P/g) || []).length, 1, "one player start");
    if (level.boss) {
      assert.strictEqual((flat.match(/U/g) || []).length, 1, "ultimate diamond");
      assert.strictEqual((flat.match(/S/g) || []).length, 2, "two ancient switches");
      assert.ok(flat.includes("G"), "treasure door gate");
      assert.ok(flat.includes("L"), "lava in the arena");
    } else {
      assert.strictEqual((flat.match(/X/g) || []).length, 1, "one exit");
    }
    const total = (flat.match(/\*/g) || []).length +
                  3 * (flat.match(/T/g) || []).length;
    assert.ok(level.required <= total,
      "required " + level.required + " <= total diamonds " + total);
    if (!level.boss) assert.ok(level.required >= 5, "meaningful diamond requirement");
    // every door colour present has at least one matching key
    if (flat.includes("D")) assert.ok(flat.includes("K"), "gold door needs gold key");
    if (flat.includes("d")) assert.ok(flat.includes("k"), "silver door needs silver key");
    // gates need a switch and a block (boss gate opens on boss defeat)
    if (flat.includes("G") && !level.boss) {
      assert.ok(flat.includes("_"), "gate needs a switch");
      assert.ok(flat.includes("O"), "gate needs a pushable block");
    }
    // enemy patrol endpoints must be on walkable tiles
    (level.enemies || []).forEach(e => {
      e.path.forEach(([x, y]) => {
        assert.ok(!"#~".includes(rows[y][x]),
          "enemy path tile " + x + "," + y + " is walkable");
      });
    });
    // border is fully walled so the player can never leave the map
    assert.ok(/^#+$/.test(rows[0]) && /^#+$/.test(rows[10]), "walled top/bottom");
    rows.forEach(r => assert.ok(r[0] === "#" && r[14] === "#", "walled sides"));
  });
});

/* ---------------- Level solver ---------------- */
function solve(level) {
  const m = level.map, W = 15, H = 11, req = level.required;
  let start, exit;
  const diamonds = new Map(), treasures = new Map(), switches = new Set();
  const blocks0 = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const ch = m[y][x], k = x + "," + y;
    if (ch === "P") start = [x, y];
    else if (ch === "X") exit = [x, y];
    else if (ch === "*") diamonds.set(k, diamonds.size);
    else if (ch === "T") treasures.set(k, treasures.size);
    else if (ch === "O") blocks0.push(k);
    else if (ch === "_") switches.add(k);
  }
  const dcount = s =>
    s.dm.toString(2).replace(/0/g, "").length +
    3 * s.tm.toString(2).replace(/0/g, "").length;
  const heur = s => {
    if (dcount(s) >= req) return Math.abs(s.x - exit[0]) + Math.abs(s.y - exit[1]);
    let best = 999;
    diamonds.forEach((i, k) => {
      if (!(s.dm >> i & 1)) {
        const [x, y] = k.split(",").map(Number);
        best = Math.min(best, Math.abs(s.x - x) + Math.abs(s.y - y));
      }
    });
    treasures.forEach((i, k) => {
      if (!(s.tm >> i & 1)) {
        const [x, y] = k.split(",").map(Number);
        best = Math.min(best, Math.abs(s.x - x) + Math.abs(s.y - y));
      }
    });
    return best;
  };
  const encode = s => [s.x, s.y, [...s.blocks].sort().join(";"), s.dm, s.tm,
    [...s.gt].sort().join(";"), [...s.st].sort().join(";"),
    [...s.gd].sort().join(";"), [...s.sd].sort().join(";"),
    s.gate ? 1 : 0, [...s.filled].sort().join(";"),
    [...s.collapsed].sort().join(";")].join("|");

  const init = { x: start[0], y: start[1], blocks: new Set(blocks0), dm: 0, tm: 0,
    gt: new Set(), st: new Set(), gd: new Set(), sd: new Set(),
    gate: false, filled: new Set(), collapsed: new Set(), g: 0 };
  // simple binary heap on priority
  const heap = [[heur(init), init]];
  const push = item => {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent][0] <= heap[i][0]) break;
      [heap[parent], heap[i]] = [heap[i], heap[parent]];
      i = parent;
    }
  };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let smallest = i;
        if (l < heap.length && heap[l][0] < heap[smallest][0]) smallest = l;
        if (r < heap.length && heap[r][0] < heap[smallest][0]) smallest = r;
        if (smallest === i) break;
        [heap[smallest], heap[i]] = [heap[i], heap[smallest]];
        i = smallest;
      }
    }
    return top;
  };
  const seen = new Map([[encode(init), 0]]);
  let states = 0;
  while (heap.length) {
    const [, s] = pop();
    states++;
    if (states > 600000) return null;
    if (s.x === exit[0] && s.y === exit[1] && dcount(s) >= req) {
      return { moves: s.g, states };
    }
    if (seen.get(encode(s)) < s.g) continue;
    const goldHeld = s.gt.size - s.gd.size;
    const silverHeld = s.st.size - s.sd.size;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = s.x + dx, ny = s.y + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
      const ch = m[ny][nx], nk = nx + "," + ny;
      const ns = { x: nx, y: ny, blocks: new Set(s.blocks), dm: s.dm, tm: s.tm,
        gt: new Set(s.gt), st: new Set(s.st), gd: new Set(s.gd), sd: new Set(s.sd),
        gate: s.gate, filled: new Set(s.filled), collapsed: new Set(s.collapsed),
        g: s.g + 1 };
      if (ns.blocks.has(nk)) {
        const bx = nx + dx, by = ny + dy, bk = bx + "," + by;
        if (bx < 0 || by < 0 || bx >= W || by >= H || ns.blocks.has(bk)) continue;
        const bch = m[by][bx];
        if (bch === "~" && !ns.filled.has(bk)) {
          ns.blocks.delete(nk); ns.filled.add(bk);
        } else if ("._*kKPr".includes(bch) || (bch === "G" && ns.gate) ||
                   (bch === "~" && ns.filled.has(bk))) {
          ns.blocks.delete(nk); ns.blocks.add(bk);
        } else continue;
      } else if (ch === "#" || (ch === "~" && !ns.filled.has(nk)) ||
                 ns.collapsed.has(nk)) {
        continue;
      } else if (ch === "D" && !ns.gd.has(nk)) {
        if (goldHeld <= 0) continue;
        ns.gd.add(nk);
      } else if (ch === "d" && !ns.sd.has(nk)) {
        if (silverHeld <= 0) continue;
        ns.sd.add(nk);
      } else if (ch === "G" && !ns.gate) {
        continue;
      } else if (ch === "X" && dcount(s) < req) {
        continue;
      }
      if (ch === "*" && diamonds.has(nk)) ns.dm |= 1 << diamonds.get(nk);
      if (ch === "T" && treasures.has(nk)) ns.tm |= 1 << treasures.get(nk);
      if (ch === "K") ns.gt.add(nk);
      if (ch === "k") ns.st.add(nk);
      if (!ns.gate) for (const b of ns.blocks) if (switches.has(b)) ns.gate = true;
      if (m[s.y][s.x] === "B") ns.collapsed.add(s.x + "," + s.y);
      const code = encode(ns);
      if (seen.has(code) && seen.get(code) <= ns.g) continue;
      seen.set(code, ns.g);
      push([heur(ns) * 3 + ns.g * 0.05 - dcount(ns) * 2, ns]);
    }
  }
  return null;
}

console.log("\nLevel solvability (automated solver):");
LEVELS.slice(0, 10).forEach((level, i) => {
  check("level " + (i + 1) + " (" + level.name + ") is completable", () => {
    const sol = solve(level);
    assert.ok(sol, "solver found a solution");
    console.log("      solution: " + sol.moves + " moves, " +
                sol.states + " states explored");
  });
});

/* ---------------- Mechanics ---------------- */
console.log("\nMechanics:");
function makeLevel(map, required) {
  return { name: "test", world: "test", theme: "jungle",
           required: required || 1, hint: "", enemies: [], map };
}

check("player cannot walk through walls", () => {
  const s = Player.createState(makeLevel([
    "#####",
    "#P#X#",
    "#.*.#",
    "#####"
  ]), 0);
  assert.strictEqual(Player.tryMove(s, "right").moved, false);
  assert.strictEqual(Player.tryMove(s, "up").moved, false);
  assert.strictEqual(Player.tryMove(s, "down").moved, true);
});

check("diamond, treasure, key and heart pickups", () => {
  const s = Player.createState(makeLevel([
    "########",
    "#P*TK+.#",
    "#......#",
    "#.....X#",
    "########"
  ], 4), 0);
  s.health = 2;
  Player.tryMove(s, "right");
  assert.strictEqual(Collectibles.checkPickup(s).type, "diamond");
  Player.tryMove(s, "right");
  assert.strictEqual(Collectibles.checkPickup(s).type, "treasure");
  assert.strictEqual(s.diamonds, 4);
  Player.tryMove(s, "right");
  assert.strictEqual(Collectibles.checkPickup(s).type, "goldKey");
  assert.strictEqual(s.goldKeys, 1);
  Player.tryMove(s, "right");
  assert.strictEqual(Collectibles.checkPickup(s).type, "heart");
  assert.strictEqual(s.health, 3);
  // stepping back over a collected tile gives nothing
  Player.tryMove(s, "left");
  assert.strictEqual(Collectibles.checkPickup(s), null);
});

check("gold door consumes a gold key; locked without one", () => {
  const s = Player.createState(makeLevel([
    "#######",
    "#P.D.X#",
    "#..*..#",
    "#######"
  ]), 0);
  Player.tryMove(s, "right");
  const blocked = Player.tryMove(s, "right");
  assert.strictEqual(blocked.moved, false);
  assert.strictEqual(blocked.reason, "lockedGoldDoor");
  s.goldKeys = 1;
  const opened = Player.tryMove(s, "right");
  assert.strictEqual(opened.moved, true);
  assert.ok(opened.openedDoor);
  assert.strictEqual(s.goldKeys, 0);
});

check("exit stays locked until enough diamonds", () => {
  const s = Player.createState(makeLevel([
    "######",
    "#P.*X#",
    "######"
  ], 1), 0);
  Player.tryMove(s, "right");
  const early = Player.tryMove(s, "right"); // onto diamond tile? no: '.' then '*'
  assert.strictEqual(early.moved, true);
  Collectibles.checkPickup(s);
  const done = Player.tryMove(s, "right");
  assert.strictEqual(done.enteredExit, true);

  const s2 = Player.createState(makeLevel([
    "#####",
    "#P.X#",
    "#####"
  ], 2), 0);
  Player.tryMove(s2, "right");
  const locked = Player.tryMove(s2, "right");
  assert.strictEqual(locked.moved, false);
  assert.strictEqual(locked.reason, "exitLocked");
});

check("pushing a block onto a switch opens the gate", () => {
  const s = Player.createState(makeLevel([
    "#########",
    "#P.O._GX#",
    "#...*...#",
    "#########"
  ]), 0);
  assert.strictEqual(Collision.playerBlockReason(s, 6, 1), "gate");
  Player.tryMove(s, "right");            // next to block
  let r = Player.tryMove(s, "right");    // push block right
  assert.ok(r.pushed);
  r = Player.tryMove(s, "right");        // push onto switch
  assert.ok(r.gateOpened);
  assert.strictEqual(s.gateOpen, true);
  assert.strictEqual(Collision.playerBlockReason(s, 6, 1), null);
});

check("block pushed into water fills it and is consumed", () => {
  const s = Player.createState(makeLevel([
    "########",
    "#P.O~.X#",
    "#..*...#",
    "########"
  ]), 0);
  Player.tryMove(s, "right");
  const r = Player.tryMove(s, "right");
  assert.ok(r.filledWater);
  assert.strictEqual(s.blocks.length, 0);
  assert.strictEqual(Collision.playerBlockReason(s, 4, 1), null);
  // and the player can now cross
  assert.strictEqual(Player.tryMove(s, "right").moved, true);
});

check("block cannot be pushed through walls or other blocks", () => {
  const s = Player.createState(makeLevel([
    "#######",
    "#P.O#X#",
    "#..*..#",
    "#######"
  ]), 0);
  Player.tryMove(s, "right");
  const r = Player.tryMove(s, "right");
  assert.strictEqual(r.moved, false);
  assert.strictEqual(r.reason, "blockStuck");
});

check("hidden passage is walkable and reveals itself", () => {
  const s = Player.createState(makeLevel([
    "#######",
    "#P.H.T#",
    "#..*X.#",
    "#######"
  ]), 0);
  Player.tryMove(s, "right");
  const r = Player.tryMove(s, "right");
  assert.strictEqual(r.moved, true);
  assert.ok(r.revealedSecret);
});

check("collapsing bridge falls after you leave it", () => {
  const s = Player.createState(makeLevel([
    "########",
    "#P.B..X#",
    "#..*...#",
    "########"
  ]), 0);
  Player.tryMove(s, "right");
  Player.tryMove(s, "right");            // onto bridge
  const r = Player.tryMove(s, "right");  // off the bridge
  assert.ok(r.collapsedBridge);
  const back = Player.tryMove(s, "left");
  assert.strictEqual(back.moved, false);
  assert.strictEqual(back.reason, "pit");
});

check("enemy patrols ping-pong along its path", () => {
  const [e] = Enemies.create([{ path: [[1, 1], [4, 1]], speed: 1 }]);
  for (let i = 0; i < 35; i++) Enemies.update(e, 0.1);  // 3.5s -> past the end
  assert.ok(e.px < 4 && e.px > 2.5, "turned around, px=" + e.px.toFixed(2));
  assert.strictEqual(e.py, 1);
  assert.ok(Enemies.touchesPlayer(e, { px: e.px, py: e.py }));
  assert.ok(!Enemies.touchesPlayer(e, { px: e.px + 2, py: e.py }));
});

check("fire and falling-rock traps cycle on and off", () => {
  let fireOn = false, fireOff = false, rockFall = false, rockSafe = false;
  for (let t = 0; t < 6000; t += 50) {
    if (Traps.fireActive(t, 3, 3)) fireOn = true; else fireOff = true;
    if (Traps.rockDanger(t, 3, 3)) rockFall = true; else rockSafe = true;
  }
  assert.ok(fireOn && fireOff, "fire has dangerous and safe phases");
  assert.ok(rockFall && rockSafe, "rock has dangerous and safe phases");
});

check("save system round-trips progress and settings", () => {
  const data = Storage.defaults();
  data.unlocked = 5;
  data.completed = { 0: true, 1: true };
  data.bestDiamonds = { 0: 9 };
  data.settings.music = false;
  Storage.save(data);
  const loaded = Storage.load();
  assert.strictEqual(loaded.unlocked, 5);
  assert.deepStrictEqual(loaded.completed, { 0: true, 1: true });
  assert.strictEqual(loaded.bestDiamonds[0], 9);
  assert.strictEqual(loaded.settings.music, false);
  assert.strictEqual(loaded.settings.sound, true);
  const fresh = Storage.reset();
  assert.strictEqual(fresh.unlocked, 1);
});


/* ---------------- Upgrade: troll, new traps, boss ---------------- */
console.log("\nUpgrade mechanics:");

check("axe and poison traps cycle with warning phases", () => {
  let axeDanger = false, axeSafe = false;
  let poisonWarn = false, poisonBurst = false, poisonIdle = false;
  for (let t = 0; t < 8000; t += 40) {
    if (Traps.axeDanger(t, 2, 2)) axeDanger = true; else axeSafe = true;
    const ph = Traps.poisonPhase(t, 2, 2).phase;
    if (ph === "warn") poisonWarn = true;
    if (ph === "burst") poisonBurst = true;
    if (ph === "idle") poisonIdle = true;
  }
  assert.ok(axeDanger && axeSafe);
  assert.ok(poisonWarn && poisonBurst && poisonIdle);
});

check("ultimate diamond pickup", () => {
  const s = Player.createState(makeLevel([
    "######",
    "#P.U.#",
    "######"
  ], 0), 0);
  Player.tryMove(s, "right");
  Player.tryMove(s, "right");
  const ev = Collectibles.checkPickup(s);
  assert.strictEqual(ev.type, "ultimate");
  assert.strictEqual(s.diamonds, 5);
});

check("jungle troll patrols, chases, smashes, stuns and can be defeated", () => {
  const s = Player.createState(makeLevel([
    "###########",
    "#.........#",
    "#.P.......#",
    "#.........#",
    "#.........#",
    "###########"
  ], 0), 0);
  const [troll] = Enemies.create([{ type: "troll", path: [[8, 2], [9, 2]], speed: 1 }]);
  const events = [];
  const hooks = {
    onTrollNotice: () => events.push("notice"),
    onTrollSmash: (t, hit) => events.push(hit ? "smash-hit" : "smash"),
    onTrollStunned: () => events.push("stunned"),
    onTrollHurt: () => events.push("hurt"),
    onTrollDefeated: () => events.push("defeated")
  };
  // far away: patrols
  for (let i = 0; i < 30; i++) Enemies.update(troll, 0.1, s, hooks);
  assert.strictEqual(troll.mode, "patrol");
  // player approaches: detection + chase
  s.player.x = 6; s.player.y = 2; s.player.px = 6; s.player.py = 2;
  for (let i = 0; i < 10 && troll.mode === "patrol"; i++) {
    Enemies.update(troll, 0.1, s, hooks);
  }
  assert.ok(events.includes("notice"), "troll noticed the player");
  assert.strictEqual(troll.mode, "chase");
  // chase -> telegraph -> smash -> stunned
  let guard = 0;
  while (troll.mode !== "stunned" && guard++ < 300) {
    Enemies.update(troll, 0.05, s, hooks);
  }
  assert.strictEqual(troll.mode, "stunned", "troll stunned after smash");
  assert.ok(events.some(e => e.startsWith("smash")), "smash happened");
  assert.strictEqual(Enemies.isDangerous(troll), false, "stunned troll is safe to approach");
  // strike it three times (with recovery between) to defeat it
  Enemies.hurtTroll(troll, hooks, "strike");
  assert.strictEqual(troll.health, 2);
  for (let i = 0; i < 20; i++) Enemies.update(troll, 0.1, s, hooks);
  Enemies.hurtTroll(troll, hooks, "strike");
  for (let i = 0; i < 20; i++) Enemies.update(troll, 0.1, s, hooks);
  Enemies.hurtTroll(troll, hooks, "strike");
  assert.strictEqual(troll.mode, "defeated");
  assert.ok(events.includes("defeated"));
});

check("troll smashing on a trap tile hurts itself (environmental weakness)", () => {
  const s = Player.createState(makeLevel([
    "#########",
    "#P..!...#",
    "#.......#",
    "#########"
  ], 0), 0);
  const [troll] = Enemies.create([{ type: "troll", path: [[4, 1], [5, 1]], speed: 1 }]);
  troll.x = 4; troll.y = 1; troll.px = 4; troll.py = 1; // standing on spikes
  troll.mode = "telegraph"; troll.modeTimer = 0.01;
  s.player.x = 3; s.player.y = 1; s.player.px = 3; s.player.py = 1;
  Enemies.update(troll, 0.05, s, {});
  assert.strictEqual(troll.health, 2, "trap smash damaged the troll");
});

check("moving stone platform patrols its path", () => {
  const [plat] = Enemies.create([{ type: "platform", path: [[1, 1], [4, 1]], speed: 1.3 }]);
  const s = Player.createState(makeLevel(["######", "#P...#", "######"], 0), 0);
  for (let i = 0; i < 20; i++) Enemies.update(plat, 0.1, s, {});
  assert.ok(plat.px > 1.5, "platform moved, px=" + plat.px.toFixed(2));
});

check("boss: intro, switches expose core, strikes advance phases to defeat", () => {
  const level = LEVELS[10];
  const s = Player.createState(level, 10);
  const boss = Boss.create();
  s.boss = boss;
  const events = [];
  const hooks = {
    onVulnerable: () => events.push("vulnerable"),
    onBossHurt: () => events.push("hurt"),
    onPhaseChange: (b, ph) => events.push("phase" + ph),
    onBossDefeated: () => events.push("defeated"),
    onDefeatFinished: () => events.push("finished")
  };
  assert.strictEqual(boss.mode, "intro");
  assert.strictEqual(Boss.phaseOf(boss), 1);
  for (let i = 0; i < 40; i++) Boss.update(boss, 0.1, s, hooks);
  assert.strictEqual(boss.mode, "stalk");
  // striking a shielded boss does nothing
  assert.strictEqual(Boss.strike(boss, hooks), false);
  assert.strictEqual(boss.health, 6);
  // light both switches -> vulnerable -> strike
  Boss.lightSwitch(boss, 2, 5, hooks);
  assert.notStrictEqual(boss.mode, "vulnerable");
  Boss.lightSwitch(boss, 12, 5, hooks);
  assert.strictEqual(boss.mode, "vulnerable");
  assert.strictEqual(Boss.strike(boss, hooks), true);
  assert.strictEqual(boss.health, 4);
  assert.strictEqual(Boss.phaseOf(boss), 2);
  // phase 2 + 3 the same way
  Boss.lightSwitch(boss, 2, 5, hooks);
  Boss.lightSwitch(boss, 12, 5, hooks);
  Boss.strike(boss, hooks);
  assert.strictEqual(boss.health, 2);
  assert.strictEqual(Boss.phaseOf(boss), 3);
  Boss.lightSwitch(boss, 2, 5, hooks);
  Boss.lightSwitch(boss, 12, 5, hooks);
  Boss.strike(boss, hooks);
  assert.strictEqual(boss.health, 0);
  assert.strictEqual(boss.mode, "defeated");
  for (let i = 0; i < 40; i++) Boss.update(boss, 0.1, s, hooks);
  assert.strictEqual(boss.mode, "gone");
  assert.ok(events.includes("defeated") && events.includes("finished"));
  assert.ok(events.includes("phase2") && events.includes("phase3"));
});

check("boss attacks: smash telegraph, rocks leave rubble, shockwave ring", () => {
  const level = LEVELS[10];
  const s = Player.createState(level, 10);
  const boss = Boss.create();
  s.boss = boss;
  boss.mode = "stalk"; boss.attackCooldown = 0;
  const seen = [];
  const hooks = {
    onTelegraph: (b, kind) => seen.push("telegraph:" + kind),
    onSmash: () => seen.push("smash"),
    onRockLand: () => seen.push("rockland"),
    onShockwave: () => seen.push("shockwave")
  };
  // phase 1 smash
  Boss.update(boss, 0.05, s, hooks);
  assert.strictEqual(boss.mode, "telegraph");
  assert.strictEqual(boss.attackKind, "smash");
  for (let i = 0; i < 60 && boss.mode !== "stalk"; i++) Boss.update(boss, 0.05, s, hooks);
  assert.ok(seen.includes("smash"));
  // phase 2 rocks
  boss.health = 4; boss.attackCooldown = 0;
  Boss.update(boss, 0.05, s, hooks);
  assert.strictEqual(boss.attackKind, "rocks");
  for (let i = 0; i < 120 && boss.mode !== "stalk"; i++) Boss.update(boss, 0.05, s, hooks);
  assert.ok(seen.includes("rockland"), "rocks landed");
  assert.ok(s.rubble.size > 0, "landed rocks left rubble obstacles");
  // phase 3 shockwave
  boss.health = 2; boss.attackCooldown = 0;
  Boss.update(boss, 0.05, s, hooks);
  assert.strictEqual(boss.attackKind, "shockwave");
  for (let i = 0; i < 60 && !boss.shockwave; i++) Boss.update(boss, 0.05, s, hooks);
  assert.ok(seen.includes("shockwave"));
  for (let i = 0; i < 10; i++) Boss.update(boss, 0.05, s, hooks);
  assert.ok(boss.shockwave && boss.shockwave.radius > 0.4, "ring expanding");
});

console.log("\nUpgrade checks done.");

console.log("\nAll " + passed + " checks passed ✔");
