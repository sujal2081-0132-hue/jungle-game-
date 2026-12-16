/* DOM user interface: screens, HUD, toasts and the level-select grid. */
"use strict";
const JTQUI = (() => {
  const $ = id => document.getElementById(id);
  let toastTimer = null;
  let bannerTimer = null;

  function showScreen(name) {
    document.querySelectorAll(".overlay").forEach(el => {
      el.classList.toggle("visible", el.id === "screen-" + name);
    });
  }

  function toast(message, ms) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("visible"), ms || 2400);
  }

  function banner(title, subtitle) {
    const el = $("level-banner");
    $("banner-title").textContent = title;
    $("banner-subtitle").textContent = subtitle || "";
    el.classList.add("visible");
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => el.classList.remove("visible"), 3000);
  }

  let lastDiamonds = null;
  function updateHUD(state, level, levelIndex) {
    $("hud-level").textContent = "Level " + (levelIndex + 1) + " · " + level.name;
    const dia = $("hud-diamonds");
    dia.textContent = "💎 " + state.diamonds + " / " + state.required;
    dia.classList.toggle("ready", state.diamonds >= state.required);
    if (lastDiamonds !== null && state.diamonds > lastDiamonds) {
      dia.classList.remove("pop");
      void dia.offsetWidth; // restart the animation
      dia.classList.add("pop");
    }
    lastDiamonds = state.diamonds;
    $("hud-keys").textContent =
      "🗝️ " + state.goldKeys + (state.silverKeys ? "   🔑 " + state.silverKeys : "");
    let hearts = "";
    for (let i = 0; i < state.maxHealth; i++) hearts += i < state.health ? "❤️" : "🖤";
    $("hud-health").textContent = hearts;
  }

  function buildLevelSelect(save, levels, onPick) {
    const wrap = $("level-grid");
    wrap.innerHTML = "";
    let lastWorld = null;
    levels.forEach((level, i) => {
      if (level.world !== lastWorld) {
        lastWorld = level.world;
        const h = document.createElement("h3");
        h.className = "world-heading";
        h.textContent = level.world;
        wrap.appendChild(h);
      }
      const locked = i + 1 > save.unlocked;
      const done = !!save.completed[i];
      const btn = document.createElement("button");
      btn.className = "level-btn" + (locked ? " locked" : "") + (done ? " done" : "");
      btn.disabled = locked;
      const best = save.bestDiamonds[i];
      btn.innerHTML = "";
      const num = document.createElement("span");
      num.className = "level-num";
      num.textContent = locked ? "🔒" : String(i + 1);
      const name = document.createElement("span");
      name.className = "level-name";
      name.textContent = level.name;
      const meta = document.createElement("span");
      meta.className = "level-meta";
      meta.textContent = locked ? "Locked"
        : done ? "✓ Done" + (best ? " · 💎 " + best : "")
        : level.boss ? "🗿 Final boss battle!"
        : "💎 " + level.required + " needed";
      btn.append(num, name, meta);
      if (!locked) btn.addEventListener("click", () => { btn.blur(); onPick(i); });
      wrap.appendChild(btn);
    });
  }

  function showBossBar(boss) {
    const bar = $("boss-bar");
    if (!boss) { bar.classList.remove("visible"); return; }
    $("boss-name").textContent = boss.name;
    $("boss-health-fill").style.width =
      Math.max(0, boss.health / boss.maxHealth * 100) + "%";
    bar.classList.add("visible");
  }
  function hideBossBar() { $("boss-bar").classList.remove("visible"); }

  function refreshMenu(save, totalLevels) {
    const doneCount = Object.keys(save.completed).length;
    $("menu-progress").textContent = doneCount
      ? "Progress: " + doneCount + " / " + totalLevels + " levels completed"
      : totalLevels + " levels · 3 worlds · a troll & a boss";
    $("btn-continue").disabled = save.unlocked <= 1 && doneCount === 0;
  }

  return { $, showScreen, toast, banner, updateHUD, buildLevelSelect, refreshMenu, showBossBar, hideBossBar };
})();
