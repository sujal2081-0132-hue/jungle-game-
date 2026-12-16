/* Player movement rules: grid steps, block pushing, doors, switches,
   hidden passages, collapsing bridges and the exit. Pure logic (no DOM),
   so tests/ can exercise it directly in Node. Animation lives in main.js:
   grid x/y change instantly, px/py ease towards them. */
"use strict";
const JTQPlayer = (() => {
  const C = (typeof JTQCollision !== "undefined")
    ? JTQCollision
    : (typeof require !== "undefined" ? require("./collision.js") : null);

  const DIRS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };

  function create(x, y) {
    return {
      x, y, px: x, py: y,
      dir: "down", moving: false, moveTimer: 0,
      walkFrame: 0, invulnerableUntil: 0
    };
  }

  /* Build a fresh state for a level definition from levels.js. */
  function createState(level, levelIndex) {
    const grid = level.map;
    const state = {
      levelIndex,
      grid,
      width: grid[0].length,
      height: grid.length,
      required: level.required,
      player: null,
      blocks: [],
      collected: new Set(),
      openedDoors: new Set(),
      filled: new Set(),
      collapsed: new Set(),
      rubble: new Set(),       // temporary boss-rock obstacles
      revealed: new Set(),
      gateOpen: false,
      diamonds: 0, goldKeys: 0, silverKeys: 0,
      health: 3, maxHealth: 3,
      lastSafe: null,
      totalDiamonds: 0
    };
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        const t = grid[y][x];
        if (t === "P") { state.player = create(x, y); state.lastSafe = { x, y }; }
        else if (t === "O") state.blocks.push({ x, y, px: x, py: y });
        else if (t === "*") state.totalDiamonds += 1;
        else if (t === "T") state.totalDiamonds += 3;
        else if (t === "U") state.totalDiamonds += 5;
      }
    }
    return state;
  }

  /* Attempt one grid step. Returns a result describing what happened:
     { moved, reason, pushed, filledWater, openedDoor, gateOpened,
       revealedSecret, collapsedBridge, enteredExit } */
  function tryMove(state, dirName) {
    const dir = DIRS[dirName];
    const p = state.player;
    p.dir = dirName;
    const result = { moved: false, reason: null };
    const nx = p.x + dir.x, ny = p.y + dir.y;

    const block = C.blockAt(state, nx, ny);
    if (block) {
      const bx = nx + dir.x, by = ny + dir.y;
      const dest = C.blockDestination(state, bx, by);
      if (!dest) { result.reason = "blockStuck"; return result; }
      if (dest === "water") {
        state.blocks = state.blocks.filter(b => b !== block);
        state.filled.add(C.key(bx, by));
        result.filledWater = { x: bx, y: by };
      } else {
        block.x = bx; block.y = by;
        result.pushed = block;
        if (C.tileAt(state, bx, by) === "_" && !state.gateOpen) {
          state.gateOpen = true;
          result.gateOpened = true;
        }
      }
    } else {
      const reason = C.playerBlockReason(state, nx, ny);
      if (reason === "goldDoor" || reason === "silverDoor") {
        if (reason === "goldDoor") state.goldKeys -= 1;
        else state.silverKeys -= 1;
        state.openedDoors.add(C.key(nx, ny));
        result.openedDoor = { x: nx, y: ny, kind: reason };
      } else if (reason) {
        result.reason = reason;
        return result;
      }
    }

    // Leaving a collapsing bridge makes it fall.
    if (C.tileAt(state, p.x, p.y) === "B" && !state.collapsed.has(C.key(p.x, p.y))) {
      state.collapsed.add(C.key(p.x, p.y));
      result.collapsedBridge = { x: p.x, y: p.y };
    }

    p.x = nx; p.y = ny;
    result.moved = true;

    const landed = C.tileAt(state, nx, ny);
    if (landed === "H" && !state.revealed.has(C.key(nx, ny))) {
      state.revealed.add(C.key(nx, ny));
      result.revealedSecret = { x: nx, y: ny };
    }
    if (landed === "X") result.enteredExit = true;
    // Remember the last tile that was safe to stand on (for trap knockback).
    if (!"!FrBApL".includes(landed)) state.lastSafe = { x: nx, y: ny };
    return result;
  }

  /* Space / interact button: examine the tile the player is facing. */
  function interact(state) {
    const dir = DIRS[state.player.dir];
    const x = state.player.x + dir.x, y = state.player.y + dir.y;
    const t = C.tileAt(state, x, y);
    if (t === "H" && !state.revealed.has(C.key(x, y))) {
      state.revealed.add(C.key(x, y));
      return { type: "secret", x, y };
    }
    if (t === "X") return { type: "exit", x, y };
    if (t === "D" || t === "d") return { type: "door", x, y, kind: t };
    if (t === "G") return { type: "gate", x, y };
    if (C.blockAt(state, x, y)) return { type: "block", x, y };
    return { type: "nothing", x, y };
  }

  return { DIRS, create, createState, tryMove, interact };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQPlayer;
