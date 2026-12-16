/* Save system: progress + settings in localStorage (with in-memory fallback
   for environments where localStorage is unavailable, e.g. some iframes). */
"use strict";
const JTQStorage = (() => {
  const KEY = "jungle-treasure-quest-save-v1";
  let memoryFallback = null;

  function defaults() {
    return {
      unlocked: 1,            // highest level number available (1-based)
      completed: {},          // levelIndex -> true
      bestDiamonds: {},       // levelIndex -> best diamond count
      currentLevel: 0,        // last level played (0-based) for Continue
      bossDefeated: false,    // Ancient Guardian beaten
      settings: { sound: true, music: true }
    };
  }

  function load() {
    try {
      const raw = (typeof localStorage !== "undefined")
        ? localStorage.getItem(KEY) : memoryFallback;
      if (!raw) return defaults();
      const data = JSON.parse(raw);
      const base = defaults();
      return {
        unlocked: Math.max(1, data.unlocked || 1),
        completed: data.completed || {},
        bestDiamonds: data.bestDiamonds || {},
        currentLevel: data.currentLevel || 0,
        bossDefeated: !!data.bossDefeated,
        settings: Object.assign(base.settings, data.settings || {})
      };
    } catch (e) {
      return defaults();
    }
  }

  function save(data) {
    try {
      const raw = JSON.stringify(data);
      if (typeof localStorage !== "undefined") localStorage.setItem(KEY, raw);
      else memoryFallback = raw;
    } catch (e) {
      try { memoryFallback = JSON.stringify(data); } catch (_) { /* ignore */ }
    }
  }

  function reset() {
    try {
      if (typeof localStorage !== "undefined") localStorage.removeItem(KEY);
    } catch (e) { /* ignore */ }
    memoryFallback = null;
    return defaults();
  }

  return { load, save, reset, defaults };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQStorage;
