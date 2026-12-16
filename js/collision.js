/* Grid collision helpers. The game state shape (built in main.js):
   {
     grid: string[]            original tile rows from levels.js
     width, height: number
     player: { x, y, ... }     grid position
     blocks: [{ x, y, ... }]   pushable blocks
     collected: Set<"x,y">     diamonds / treasures / keys / hearts taken
     openedDoors: Set<"x,y">
     filled: Set<"x,y">        water tiles filled by a block
     collapsed: Set<"x,y">     collapsed bridge tiles
     revealed: Set<"x,y">      discovered hidden passages
     gateOpen: boolean
     diamonds, goldKeys, silverKeys, required: number
   } */
"use strict";
const JTQCollision = (() => {
  const key = (x, y) => x + "," + y;

  function inBounds(state, x, y) {
    return x >= 0 && y >= 0 && x < state.width && y < state.height;
  }

  function tileAt(state, x, y) {
    if (!inBounds(state, x, y)) return "#";
    return state.grid[y][x];
  }

  function blockAt(state, x, y) {
    return state.blocks.find(b => b.x === x && b.y === y) || null;
  }

  /* Why the player cannot enter (x,y), or null if they can.
     Doors the player has a key for and a locked exit report a reason so
     the caller can react (open the door / show a hint). */
  function playerBlockReason(state, x, y) {
    if (!inBounds(state, x, y)) return "wall";
    if (state.collapsed.has(key(x, y))) return "pit";
    if (state.rubble && state.rubble.has(key(x, y))) return "rubble";
    const t = tileAt(state, x, y);
    switch (t) {
      case "#": return "wall";
      case "~": return state.filled.has(key(x, y)) ? null : "water";
      case "G": return state.gateOpen ? null : "gate";
      case "D":
        if (state.openedDoors.has(key(x, y))) return null;
        return state.goldKeys > 0 ? "goldDoor" : "lockedGoldDoor";
      case "d":
        if (state.openedDoors.has(key(x, y))) return null;
        return state.silverKeys > 0 ? "silverDoor" : "lockedSilverDoor";
      case "X":
        return state.diamonds >= state.required ? null : "exitLocked";
      default:
        return null; // floor, diamonds, keys, traps, bridges, hidden, treasure...
    }
  }

  /* Can a pushed block move into (x,y)? Returns "floor", "water" (the block
     fills the water and is consumed), or null. */
  function blockDestination(state, x, y) {
    if (!inBounds(state, x, y)) return null;
    if (blockAt(state, x, y)) return null;
    if (state.collapsed.has(key(x, y))) return null;
    const t = tileAt(state, x, y);
    if (t === "~") return state.filled.has(key(x, y)) ? "floor" : "water";
    if (t === "G") return state.gateOpen ? "floor" : null;
    if (t === "D" || t === "d") {
      return state.openedDoors.has(key(x, y)) ? "floor" : null;
    }
    if (t === "." || t === "_" || t === "*" || t === "K" || t === "k" ||
        t === "+" || t === "P" || t === "r") return "floor";
    return null; // walls, exit, treasure, hidden, spikes, fire, bridges
  }

  return { key, inBounds, tileAt, blockAt, playerBlockReason, blockDestination };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQCollision;
