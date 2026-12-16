/* Trap timing: fire jets and falling rocks run on deterministic cycles
   (offset per tile so neighbouring traps are not perfectly in sync). */
"use strict";
const JTQTraps = (() => {
  const offset = (x, y) => ((x * 7 + y * 13) % 10) / 10;

  /* Fire: 2.4s cycle, flames on for 1.2s. Returns 0..1 flame strength. */
  function fireStrength(time, x, y) {
    const phase = ((time / 1000 + offset(x, y) * 2.4) % 2.4) / 2.4;
    if (phase < 0.42) return 1;                    // burning
    if (phase < 0.5) return 1 - (phase - 0.42) / 0.08; // dying down
    if (phase > 0.92) return (phase - 0.92) / 0.08 * 0.4; // warning flicker
    return 0;                                      // safe to cross
  }
  const fireActive = (time, x, y) => fireStrength(time, x, y) > 0.55;

  /* Falling rock: 3s cycle. Shadow grows (warn), rock falls (danger
     instant), then rubble clears. Returns { phase, progress }. */
  function rockPhase(time, x, y) {
    const t = (time / 1000 + offset(x, y) * 3) % 3;
    if (t < 1.8) return { phase: "idle", progress: t / 1.8 };
    if (t < 2.5) return { phase: "warn", progress: (t - 1.8) / 0.7 };
    if (t < 2.75) return { phase: "fall", progress: (t - 2.5) / 0.25 };
    return { phase: "rubble", progress: (t - 2.75) / 0.25 };
  }
  const rockDanger = (time, x, y) => rockPhase(time, x, y).phase === "fall";

  /* Swinging axe: 2.2s pendulum. The blade sweeps through the tile centre
     twice per cycle; it is dangerous while crossing the middle, and the
     creaking wind-up at each end is the visible warning. Returns
     { swing: -1..1 blade position, danger: bool }. */
  function axePhase(time, x, y) {
    const t = (time / 1000 + offset(x, y) * 2.2) % 2.2;
    const swing = Math.sin((t / 2.2) * Math.PI * 2);
    return { swing, danger: Math.abs(swing) < 0.42 };
  }
  const axeDanger = (time, x, y) => axePhase(time, x, y).danger;

  /* Poison plant: 3.2s cycle. Bud swells (warning), then a poison cloud
     bursts out for ~1s. Returns { phase, progress }. */
  function poisonPhase(time, x, y) {
    const t = (time / 1000 + offset(x, y) * 3.2) % 3.2;
    if (t < 1.9) return { phase: "idle", progress: t / 1.9 };
    if (t < 2.4) return { phase: "warn", progress: (t - 1.9) / 0.5 };
    if (t < 3.2) return { phase: "burst", progress: (t - 2.4) / 0.8 };
    return { phase: "idle", progress: 0 };
  }
  const poisonDanger = (time, x, y) => poisonPhase(time, x, y).phase === "burst";

  return { fireStrength, fireActive, rockPhase, rockDanger,
           axePhase, axeDanger, poisonPhase, poisonDanger };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQTraps;
