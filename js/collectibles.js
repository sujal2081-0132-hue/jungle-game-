/* Pickups: diamonds, treasure chests (+3), keys and hearts. */
"use strict";
const JTQCollectibles = (() => {
  const C = (typeof JTQCollision !== "undefined")
    ? JTQCollision
    : (typeof require !== "undefined" ? require("./collision.js") : null);

  /* Check the tile the player just stepped on. Mutates counts/collected.
     Returns an event { type, amount } or null. */
  function checkPickup(state) {
    const { x, y } = state.player;
    const k = C.key(x, y);
    if (state.collected.has(k)) return null;
    const t = C.tileAt(state, x, y);
    switch (t) {
      case "*":
        state.collected.add(k); state.diamonds += 1;
        return { type: "diamond", amount: 1 };
      case "T":
        state.collected.add(k); state.diamonds += 3;
        return { type: "treasure", amount: 3 };
      case "K":
        state.collected.add(k); state.goldKeys += 1;
        return { type: "goldKey", amount: 1 };
      case "k":
        state.collected.add(k); state.silverKeys += 1;
        return { type: "silverKey", amount: 1 };
      case "U":
        state.collected.add(k); state.diamonds += 5;
        return { type: "ultimate", amount: 5 };
      case "+":
        state.collected.add(k);
        state.health = Math.min(state.maxHealth, state.health + 1);
        return { type: "heart", amount: 1 };
      default:
        return null;
    }
  }

  return { checkPickup };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQCollectibles;
