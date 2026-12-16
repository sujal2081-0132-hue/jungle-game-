/* Canvas rendering: original pixel-art style sprites drawn with code
   (no external assets). Tiles are drawn in tile units scaled by `T`. */
"use strict";
const JTQMap = (() => {
  const THEMES = {
    jungle: {
      floor: "#2f5d33", floorAlt: "#35683a", speck: "#2a5230",
      wall: "#5d5648", wallTop: "#857a63", wallEdge: "#453f33", moss: "#4d7c3a",
      accent: "#ffd75e"
    },
    cave: {
      floor: "#24242f", floorAlt: "#2a2a37", speck: "#1d1d27",
      wall: "#34344a", wallTop: "#4d4d6b", wallEdge: "#23233a", moss: "#3d6b7a",
      accent: "#7ee7ff"
    },
    ruins: {
      floor: "#9a7f57", floorAlt: "#a3895f", speck: "#8a704c",
      wall: "#77644a", wallTop: "#a68a5f", wallEdge: "#5c4c36", moss: "#7a8a4a",
      accent: "#ffb84d"
    }
  };

  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  function rect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawFloor(ctx, theme, x, y, T) {
    rect(ctx, x * T, y * T, T, T, (x + y) % 2 ? theme.floor : theme.floorAlt);
    const h = hash(x, y);
    rect(ctx, x * T + (h % 60) / 100 * T, y * T + ((h >> 6) % 60) / 100 * T,
         T * 0.14, T * 0.1, theme.speck);
    rect(ctx, x * T + ((h >> 12) % 70) / 100 * T, y * T + ((h >> 18) % 70) / 100 * T,
         T * 0.1, T * 0.08, theme.speck);
  }

  function drawWall(ctx, theme, x, y, T, cracked) {
    const px = x * T, py = y * T;
    rect(ctx, px, py, T, T, theme.wall);
    rect(ctx, px, py, T, T * 0.34, theme.wallTop);
    rect(ctx, px, py + T * 0.34, T, T * 0.07, theme.wallEdge);
    rect(ctx, px, py + T * 0.68, T, T * 0.06, theme.wallEdge);
    const off = (y % 2) * T * 0.5;
    rect(ctx, px + ((off + T * 0.25) % T), py + T * 0.4, T * 0.06, T * 0.28, theme.wallEdge);
    rect(ctx, px + ((off + T * 0.75) % T), py + T * 0.74, T * 0.06, T * 0.26, theme.wallEdge);
    const h = hash(x, y);
    if (h % 3 === 0) rect(ctx, px + (h % 50) / 100 * T, py, T * 0.3, T * 0.14, theme.moss);
    if (cracked) { // hint that this wall hides a passage
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      ctx.lineWidth = Math.max(1.5, T * 0.045);
      ctx.beginPath();
      ctx.moveTo(px + T * 0.35, py + T * 0.1);
      ctx.lineTo(px + T * 0.5, py + T * 0.38);
      ctx.lineTo(px + T * 0.38, py + T * 0.62);
      ctx.lineTo(px + T * 0.55, py + T * 0.9);
      ctx.stroke();
    }
  }

  function drawDiamond(ctx, cx, cy, s, time) {
    const bob = Math.sin(time / 350 + cx) * s * 0.08;
    cy += bob;
    ctx.fillStyle = "#54e0ff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.42);
    ctx.lineTo(cx + s * 0.32, cy - s * 0.05);
    ctx.lineTo(cx, cy + s * 0.45);
    ctx.lineTo(cx - s * 0.32, cy - s * 0.05);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#bdf3ff";
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.42);
    ctx.lineTo(cx + s * 0.32, cy - s * 0.05);
    ctx.lineTo(cx - s * 0.32, cy - s * 0.05);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    const tw = 0.5 + 0.5 * Math.sin(time / 180 + cx * 3);
    rect(ctx, cx - s * 0.05, cy - s * 0.3, s * 0.1 * tw + 1, s * 0.1 * tw + 1, "#ffffff");
  }

  function drawKey(ctx, cx, cy, s, color, time) {
    const bob = Math.sin(time / 400 + cx) * s * 0.06;
    cy += bob;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, s * 0.11);
    ctx.beginPath(); ctx.arc(cx - s * 0.16, cy - s * 0.16, s * 0.17, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.05, cy - s * 0.05);
    ctx.lineTo(cx + s * 0.3, cy + s * 0.3);
    ctx.stroke();
    rect(ctx, cx + s * 0.16, cy + s * 0.1, s * 0.16, s * 0.1, color);
    rect(ctx, cx + s * 0.26, cy + s * 0.2, s * 0.1, s * 0.16, color);
  }

  function drawChest(ctx, px, py, T, opened) {
    rect(ctx, px + T * 0.14, py + T * 0.38, T * 0.72, T * 0.46, "#7a4a22");
    rect(ctx, px + T * 0.14, py + T * 0.26, T * 0.72, T * 0.2, opened ? "#5d3717" : "#96602e");
    rect(ctx, px + T * 0.14, py + T * 0.44, T * 0.72, T * 0.08, "#54320f");
    rect(ctx, px + T * 0.44, py + T * 0.4, T * 0.12, T * 0.2, "#ffd75e");
    if (!opened) drawDiamond(ctx, px + T * 0.5, py + T * 0.18, T * 0.45, performance.now());
  }

  function drawHeart(ctx, cx, cy, s, time) {
    const bob = Math.sin(time / 380 + cx) * s * 0.07;
    cy += bob;
    ctx.fillStyle = "#ff5470";
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.36);
    ctx.bezierCurveTo(cx - s * 0.55, cy - s * 0.05, cx - s * 0.3, cy - s * 0.45, cx, cy - s * 0.16);
    ctx.bezierCurveTo(cx + s * 0.3, cy - s * 0.45, cx + s * 0.55, cy - s * 0.05, cx, cy + s * 0.36);
    ctx.fill();
    rect(ctx, cx - s * 0.22, cy - s * 0.28, s * 0.12, s * 0.12, "#ffd3dc");
  }

  function drawDoor(ctx, px, py, T, kind, openProgress) {
    const gold = kind === "D";
    rect(ctx, px, py, T, T, "#3d3325");
    const slide = openProgress * T * 0.92;
    const dx = px + T * 0.08, dw = T * 0.84;
    rect(ctx, dx, py + T * 0.04 - slide, dw, T * 0.96, gold ? "#8a5a2a" : "#5d6470");
    for (let i = 1; i < 4; i++) {
      rect(ctx, dx + dw * i / 4, py + T * 0.04 - slide, T * 0.04, T * 0.96,
           gold ? "#6e451d" : "#454b55");
    }
    rect(ctx, dx, py + T * 0.3 - slide, dw, T * 0.09, gold ? "#ffd75e" : "#cfd8e3");
    rect(ctx, dx, py + T * 0.72 - slide, dw, T * 0.09, gold ? "#ffd75e" : "#cfd8e3");
    const kx = px + T * 0.5, ky = py + T * 0.52 - slide;
    ctx.fillStyle = "#1c1c1c";
    ctx.beginPath(); ctx.arc(kx, ky, T * 0.09, 0, Math.PI * 2); ctx.fill();
    rect(ctx, kx - T * 0.035, ky, T * 0.07, T * 0.14, "#1c1c1c");
  }

  function drawGate(ctx, px, py, T, openAmount) {
    rect(ctx, px, py, T, T, "#2c2c34");
    const lift = openAmount * T * 0.95;
    for (let i = 0; i < 4; i++) {
      const bx = px + T * (0.1 + i * 0.23);
      rect(ctx, bx, py - lift, T * 0.11, T * 0.92, "#9aa3ad");
      ctx.fillStyle = "#9aa3ad";
      ctx.beginPath();
      ctx.moveTo(bx, py + T * 0.92 - lift);
      ctx.lineTo(bx + T * 0.11, py + T * 0.92 - lift);
      ctx.lineTo(bx + T * 0.055, py + T - lift);
      ctx.closePath(); ctx.fill();
    }
    rect(ctx, px + T * 0.04, py + T * 0.16 - lift, T * 0.92, T * 0.1, "#6e767f");
    rect(ctx, px + T * 0.04, py + T * 0.62 - lift, T * 0.92, T * 0.1, "#6e767f");
  }

  function drawExit(ctx, px, py, T, unlocked, time) {
    rect(ctx, px, py, T, T, "#241f16");
    rect(ctx, px + T * 0.06, py + T * 0.02, T * 0.16, T * 0.98, "#6e5c3d");
    rect(ctx, px + T * 0.78, py + T * 0.02, T * 0.16, T * 0.98, "#6e5c3d");
    rect(ctx, px + T * 0.02, py, T * 0.96, T * 0.16, "#857148");
    const glow = unlocked ? 0.65 + 0.35 * Math.sin(time / 300) : 0.12;
    ctx.fillStyle = unlocked
      ? "rgba(84,255,170," + (0.35 + glow * 0.4) + ")"
      : "rgba(120,120,130,0.35)";
    ctx.fillRect(px + T * 0.22, py + T * 0.16, T * 0.56, T * 0.84);
    // steps
    rect(ctx, px + T * 0.26, py + T * 0.78, T * 0.48, T * 0.1, "#57492e");
    rect(ctx, px + T * 0.3, py + T * 0.58, T * 0.4, T * 0.1, "#655638");
    if (unlocked) {
      drawDiamond(ctx, px + T * 0.5, py + T * 0.36, T * 0.55, time);
    } else {
      ctx.strokeStyle = "#c8ccd2"; ctx.lineWidth = Math.max(2, T * 0.07);
      ctx.beginPath();
      ctx.moveTo(px + T * 0.2, py + T * 0.25); ctx.lineTo(px + T * 0.8, py + T * 0.75);
      ctx.moveTo(px + T * 0.8, py + T * 0.25); ctx.lineTo(px + T * 0.2, py + T * 0.75);
      ctx.stroke();
      rect(ctx, px + T * 0.42, py + T * 0.42, T * 0.16, T * 0.18, "#ffd75e");
    }
  }

  function drawWater(ctx, px, py, T, time, x, y) {
    rect(ctx, px, py, T, T, "#14506e");
    rect(ctx, px, py, T, T * 0.5, "#1a628a");
    ctx.strokeStyle = "rgba(160,225,255,0.8)";
    ctx.lineWidth = Math.max(1.5, T * 0.045);
    for (let i = 0; i < 2; i++) {
      const wy = py + T * (0.3 + i * 0.38) + Math.sin(time / 500 + x + y + i) * T * 0.04;
      ctx.beginPath();
      ctx.moveTo(px + T * 0.12, wy);
      ctx.quadraticCurveTo(px + T * 0.3, wy - T * 0.09, px + T * 0.48, wy);
      ctx.quadraticCurveTo(px + T * 0.66, wy + T * 0.09, px + T * 0.86, wy);
      ctx.stroke();
    }
  }

  function drawBridge(ctx, px, py, T, cracked) {
    rect(ctx, px, py, T, T, "#0f3d55");
    for (let i = 0; i < 3; i++) {
      rect(ctx, px + T * 0.04, py + T * (0.08 + i * 0.32), T * 0.92, T * 0.24,
           i === 1 ? "#8a6238" : "#9a6f40");
    }
    rect(ctx, px + T * 0.06, py, T * 0.07, T, "#6e4f2a");
    rect(ctx, px + T * 0.87, py, T * 0.07, T, "#6e4f2a");
    if (cracked) {
      ctx.strokeStyle = "rgba(40,20,5,0.8)";
      ctx.lineWidth = Math.max(1.5, T * 0.04);
      ctx.beginPath();
      ctx.moveTo(px + T * 0.2, py + T * 0.45);
      ctx.lineTo(px + T * 0.5, py + T * 0.58);
      ctx.lineTo(px + T * 0.8, py + T * 0.42);
      ctx.stroke();
    }
  }

  function drawSpikes(ctx, px, py, T) {
    rect(ctx, px + T * 0.06, py + T * 0.78, T * 0.88, T * 0.16, "#4a4a52");
    ctx.fillStyle = "#c8ccd2";
    for (let i = 0; i < 4; i++) {
      const sx = px + T * (0.1 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx, py + T * 0.82);
      ctx.lineTo(sx + T * 0.09, py + T * 0.24);
      ctx.lineTo(sx + T * 0.18, py + T * 0.82);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#8f959d";
    for (let i = 0; i < 4; i++) {
      const sx = px + T * (0.1 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx + T * 0.09, py + T * 0.24);
      ctx.lineTo(sx + T * 0.18, py + T * 0.82);
      ctx.lineTo(sx + T * 0.09, py + T * 0.82);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawFire(ctx, px, py, T, strength, time, x) {
    rect(ctx, px + T * 0.18, py + T * 0.8, T * 0.64, T * 0.14, "#3a3a3a");
    rect(ctx, px + T * 0.3, py + T * 0.72, T * 0.4, T * 0.12, "#555");
    if (strength <= 0.02) {
      // embers warn that flames will return
      const blink = 0.4 + 0.6 * Math.abs(Math.sin(time / 260 + x));
      ctx.fillStyle = "rgba(255,120,40," + blink + ")";
      ctx.fillRect(px + T * 0.38, py + T * 0.76, T * 0.08, T * 0.06);
      ctx.fillRect(px + T * 0.56, py + T * 0.78, T * 0.07, T * 0.05);
      return;
    }
    const h = T * 0.72 * strength;
    const flick = Math.sin(time / 70 + x * 5) * T * 0.05;
    const flame = (w, hh, color, sway) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(px + T * 0.5 - w, py + T * 0.82);
      ctx.quadraticCurveTo(px + T * 0.5 - w * 0.4, py + T * 0.82 - hh * 0.55,
                           px + T * 0.5 + sway, py + T * 0.82 - hh);
      ctx.quadraticCurveTo(px + T * 0.5 + w * 0.4, py + T * 0.82 - hh * 0.55,
                           px + T * 0.5 + w, py + T * 0.82);
      ctx.closePath(); ctx.fill();
    };
    flame(T * 0.3, h, "#e6511d", flick);
    flame(T * 0.2, h * 0.75, "#ff8c2e", -flick);
    flame(T * 0.11, h * 0.48, "#ffd75e", flick * 0.5);
  }

  function drawRockTrap(ctx, px, py, T, phaseInfo) {
    // cracked floor marking
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = Math.max(1, T * 0.035);
    ctx.strokeRect(px + T * 0.14, py + T * 0.14, T * 0.72, T * 0.72);
    if (phaseInfo.phase === "warn") {
      const r = T * (0.12 + phaseInfo.progress * 0.3);
      ctx.fillStyle = "rgba(0,0,0," + (0.15 + phaseInfo.progress * 0.35) + ")";
      ctx.beginPath();
      ctx.ellipse(px + T / 2, py + T * 0.72, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (phaseInfo.phase === "fall") {
      const drop = phaseInfo.progress;
      const ry = py - T * 0.6 + drop * T * 1.05;
      ctx.fillStyle = "rgba(0,0,0,0.4)";
      ctx.beginPath();
      ctx.ellipse(px + T / 2, py + T * 0.74, T * 0.36, T * 0.15, 0, 0, Math.PI * 2);
      ctx.fill();
      drawBoulder(ctx, px + T / 2, ry, T * 0.42);
    } else if (phaseInfo.phase === "rubble") {
      drawBoulder(ctx, px + T * 0.38, py + T * 0.66, T * 0.2);
      drawBoulder(ctx, px + T * 0.62, py + T * 0.7, T * 0.16);
    }
  }

  function drawBoulder(ctx, cx, cy, r) {
    ctx.fillStyle = "#6e6e78";
    ctx.beginPath();
    ctx.moveTo(cx - r, cy + r * 0.5);
    ctx.lineTo(cx - r * 0.6, cy - r * 0.7);
    ctx.lineTo(cx + r * 0.3, cy - r);
    ctx.lineTo(cx + r, cy - r * 0.2);
    ctx.lineTo(cx + r * 0.8, cy + r * 0.6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8f8f9a";
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.6, cy - r * 0.7);
    ctx.lineTo(cx + r * 0.3, cy - r);
    ctx.lineTo(cx + r * 0.1, cy - r * 0.1);
    ctx.lineTo(cx - r * 0.5, cy);
    ctx.closePath(); ctx.fill();
  }

  function drawBlock(ctx, px, py, T) {
    const x = px + T * 0.07, y = py + T * 0.07, s = T * 0.86;
    rect(ctx, x, y + s * 0.12, s, s * 0.88, "#7d7d88");
    rect(ctx, x, y, s, s * 0.2, "#a8a8b4");
    rect(ctx, x, y + s * 0.2, s, s * 0.06, "#5a5a64");
    ctx.strokeStyle = "#4c4c56";
    ctx.lineWidth = Math.max(1.5, T * 0.04);
    ctx.strokeRect(x + s * 0.16, y + s * 0.36, s * 0.68, s * 0.5);
    drawDiamond(ctx, x + s / 2, y + s * 0.6, s * 0.42, 0);
  }

  function drawSwitch(ctx, px, py, T, pressed) {
    ctx.fillStyle = pressed ? "#3f9e57" : "#b03a3a";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * 0.62, T * 0.34, T * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pressed ? "#57c773" : "#d15454";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * (pressed ? 0.6 : 0.54), T * 0.27, T * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.4)";
    ctx.lineWidth = Math.max(1.5, T * 0.04);
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * 0.62, T * 0.34, T * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawPlayer(ctx, player, T, time) {
    const px = player.px * T, py = player.py * T;
    const moving = player.moving;
    const step = moving ? Math.sin(time / 70) : 0;
    const bob = moving ? Math.abs(Math.sin(time / 70)) * T * 0.05
                       : Math.sin(time / 600) * T * 0.02;
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * 0.9, T * 0.3, T * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    const baseY = py + T * 0.92 - bob;
    // legs
    const legSwing = step * T * 0.12;
    rect(ctx, px + T * 0.34 + legSwing * 0.4, baseY - T * 0.3, T * 0.13, T * 0.3, "#5a4632");
    rect(ctx, px + T * 0.53 - legSwing * 0.4, baseY - T * 0.3, T * 0.13, T * 0.3, "#4c3a29");
    rect(ctx, px + T * 0.32 + legSwing * 0.4, baseY - T * 0.07, T * 0.17, T * 0.08, "#33261a");
    rect(ctx, px + T * 0.51 - legSwing * 0.4, baseY - T * 0.07, T * 0.17, T * 0.08, "#33261a");
    // backpack (visible from front as side straps, full from behind)
    if (player.dir === "up") rect(ctx, px + T * 0.28, baseY - T * 0.72, T * 0.44, T * 0.44, "#7a4a22");
    // torso: khaki explorer shirt + belt
    rect(ctx, px + T * 0.3, baseY - T * 0.74, T * 0.4, T * 0.46, "#c2a15c");
    rect(ctx, px + T * 0.3, baseY - T * 0.36, T * 0.4, T * 0.09, "#6e4f2a");
    rect(ctx, px + T * 0.46, baseY - T * 0.36, T * 0.09, T * 0.09, "#ffd75e");
    if (player.dir !== "up") rect(ctx, px + T * 0.47, baseY - T * 0.74, T * 0.06, T * 0.38, "#a8894a");
    // arms
    const armSwing = step * T * 0.1;
    rect(ctx, px + T * 0.18, baseY - T * 0.72 + armSwing * 0.5, T * 0.12, T * 0.38, "#b08d4e");
    rect(ctx, px + T * 0.7, baseY - T * 0.72 - armSwing * 0.5, T * 0.12, T * 0.38, "#b08d4e");
    rect(ctx, px + T * 0.18, baseY - T * 0.38 + armSwing * 0.5, T * 0.12, T * 0.1, "#e8b088");
    rect(ctx, px + T * 0.7, baseY - T * 0.38 - armSwing * 0.5, T * 0.12, T * 0.1, "#e8b088");
    // head
    rect(ctx, px + T * 0.34, baseY - T * 1.02, T * 0.32, T * 0.3, "#e8b088");
    if (player.dir === "down") {
      rect(ctx, px + T * 0.4, baseY - T * 0.9, T * 0.06, T * 0.08, "#222");
      rect(ctx, px + T * 0.54, baseY - T * 0.9, T * 0.06, T * 0.08, "#222");
      rect(ctx, px + T * 0.45, baseY - T * 0.78, T * 0.1, T * 0.04, "#a86a4a");
    } else if (player.dir === "left") {
      rect(ctx, px + T * 0.38, baseY - T * 0.9, T * 0.06, T * 0.08, "#222");
    } else if (player.dir === "right") {
      rect(ctx, px + T * 0.56, baseY - T * 0.9, T * 0.06, T * 0.08, "#222");
    }
    // explorer hat
    rect(ctx, px + T * 0.22, baseY - T * 1.08, T * 0.56, T * 0.09, "#8a6238");
    rect(ctx, px + T * 0.32, baseY - T * 1.24, T * 0.36, T * 0.18, "#9a6f40");
    rect(ctx, px + T * 0.32, baseY - T * 1.12, T * 0.36, T * 0.06, "#6e4f2a");
  }

  function drawEnemy(ctx, enemy, themeName, T, time) {
    const px = enemy.px * T, py = enemy.py * T;
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * 0.88, T * 0.3, T * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    if (themeName === "cave") {
      // bat
      const flap = Math.sin(time / 90 + enemy.px * 4) * T * 0.22;
      const cy = py + T * (0.42 + Math.sin(time / 300) * 0.05);
      ctx.fillStyle = "#4a3a6b";
      ctx.beginPath();
      ctx.moveTo(px + T * 0.5, cy);
      ctx.lineTo(px + T * 0.05, cy - T * 0.12 - flap);
      ctx.lineTo(px + T * 0.18, cy + T * 0.14);
      ctx.lineTo(px + T * 0.34, cy + T * 0.02);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(px + T * 0.5, cy);
      ctx.lineTo(px + T * 0.95, cy - T * 0.12 - flap);
      ctx.lineTo(px + T * 0.82, cy + T * 0.14);
      ctx.lineTo(px + T * 0.66, cy + T * 0.02);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#5d4a85";
      ctx.beginPath(); ctx.ellipse(px + T * 0.5, cy, T * 0.17, T * 0.2, 0, 0, Math.PI * 2); ctx.fill();
      rect(ctx, px + T * 0.38, cy - T * 0.3, T * 0.07, T * 0.14, "#5d4a85");
      rect(ctx, px + T * 0.55, cy - T * 0.3, T * 0.07, T * 0.14, "#5d4a85");
      rect(ctx, px + T * 0.42, cy - T * 0.08, T * 0.06, T * 0.07, "#ff5470");
      rect(ctx, px + T * 0.53, cy - T * 0.08, T * 0.06, T * 0.07, "#ff5470");
      rect(ctx, px + T * 0.45, cy + T * 0.08, T * 0.04, T * 0.09, "#fff");
      rect(ctx, px + T * 0.52, cy + T * 0.08, T * 0.04, T * 0.09, "#fff");
    } else if (themeName === "ruins") {
      // scorpion
      const wig = Math.sin(time / 120 + enemy.px * 6) * T * 0.03;
      ctx.strokeStyle = "#8a4a1d";
      ctx.lineWidth = Math.max(2, T * 0.07);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(px + T * (0.36 + i * 0.13), py + T * 0.66);
        ctx.lineTo(px + T * (0.24 + i * 0.13), py + T * 0.86 + wig);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + T * (0.4 + i * 0.13), py + T * 0.6);
        ctx.lineTo(px + T * (0.3 + i * 0.13), py + T * 0.42 - wig);
        ctx.stroke();
      }
      ctx.fillStyle = "#b05e24";
      ctx.beginPath(); ctx.ellipse(px + T * 0.5, py + T * 0.62, T * 0.3, T * 0.19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8a4a1d";
      ctx.beginPath(); ctx.ellipse(px + T * 0.5, py + T * 0.58, T * 0.2, T * 0.12, 0, 0, Math.PI * 2); ctx.fill();
      // tail with stinger
      ctx.strokeStyle = "#b05e24"; ctx.lineWidth = Math.max(2.5, T * 0.1);
      ctx.beginPath();
      ctx.moveTo(px + T * (enemy.facing > 0 ? 0.24 : 0.76), py + T * 0.6);
      ctx.quadraticCurveTo(px + T * (enemy.facing > 0 ? 0.05 : 0.95), py + T * 0.3,
                           px + T * (enemy.facing > 0 ? 0.28 : 0.72), py + T * 0.18);
      ctx.stroke();
      ctx.fillStyle = "#ffd75e";
      ctx.beginPath();
      ctx.arc(px + T * (enemy.facing > 0 ? 0.28 : 0.72), py + T * 0.16, T * 0.07, 0, Math.PI * 2);
      ctx.fill();
      // claws
      const cx = px + T * (enemy.facing > 0 ? 0.84 : 0.16);
      ctx.fillStyle = "#b05e24";
      ctx.beginPath(); ctx.arc(cx, py + T * 0.5, T * 0.11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx, py + T * 0.74, T * 0.11, 0, Math.PI * 2); ctx.fill();
      rect(ctx, px + T * 0.44, py + T * 0.52, T * 0.05, T * 0.06, "#1c1c1c");
      rect(ctx, px + T * 0.52, py + T * 0.52, T * 0.05, T * 0.06, "#1c1c1c");
    } else {
      // jungle spider
      const wig = Math.sin(time / 100 + enemy.px * 6) * T * 0.04;
      ctx.strokeStyle = "#2e2438";
      ctx.lineWidth = Math.max(2, T * 0.06);
      for (let i = 0; i < 4; i++) {
        const ly = py + T * (0.42 + i * 0.13);
        ctx.beginPath();
        ctx.moveTo(px + T * 0.42, ly);
        ctx.lineTo(px + T * 0.16, ly - T * 0.1 + (i % 2 ? wig : -wig));
        ctx.lineTo(px + T * 0.08, ly + T * 0.16 + (i % 2 ? -wig : wig));
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + T * 0.58, ly);
        ctx.lineTo(px + T * 0.84, ly - T * 0.1 + (i % 2 ? -wig : wig));
        ctx.lineTo(px + T * 0.92, ly + T * 0.16 + (i % 2 ? wig : -wig));
        ctx.stroke();
      }
      ctx.fillStyle = "#3d2f4d";
      ctx.beginPath(); ctx.ellipse(px + T * 0.5, py + T * 0.62, T * 0.24, T * 0.26, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#54386b";
      ctx.beginPath(); ctx.arc(px + T * 0.5, py + T * 0.4, T * 0.16, 0, Math.PI * 2); ctx.fill();
      rect(ctx, px + T * 0.42, py + T * 0.34, T * 0.06, T * 0.07, "#ff5470");
      rect(ctx, px + T * 0.53, py + T * 0.34, T * 0.06, T * 0.07, "#ff5470");
      rect(ctx, px + T * 0.46, py + T * 0.5, T * 0.035, T * 0.08, "#fff");
      rect(ctx, px + T * 0.52, py + T * 0.5, T * 0.035, T * 0.08, "#fff");
      drawDiamond(ctx, px + T * 0.5, py + T * 0.66, T * 0.3, 0);
    }
  }

  /* Main draw. fx: { particles, floaters, doorAnims:Map, gateAnim, shake } */
  function draw(ctx, state, level, enemies, time, T, fx) {
    const theme = THEMES[level.theme] || THEMES.jungle;
    const C = JTQCollision, Traps = JTQTraps;
    ctx.save();
    if (fx.shake > 0) {
      ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
    }
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        const t = state.grid[y][x];
        const px = x * T, py = y * T;
        const k = C.key(x, y);
        if (t === "#") { drawWall(ctx, theme, x, y, T, false); continue; }
        if (t === "H" && !state.revealed.has(k)) { drawWall(ctx, theme, x, y, T, true); continue; }
        if (t === "~" && !state.filled.has(k)) { drawWater(ctx, px, py, T, time, x, y); continue; }
        if (t === "B") {
          if (state.collapsed.has(k)) {
            rect(ctx, px, py, T, T, "#0a2c40");
            rect(ctx, px + T * 0.1, py + T * 0.7, T * 0.3, T * 0.12, "#6e4f2a");
            rect(ctx, px + T * 0.55, py + T * 0.25, T * 0.28, T * 0.1, "#6e4f2a");
          } else {
            const standing = state.player.x === x && state.player.y === y;
            drawBridge(ctx, px, py, T, standing);
          }
          continue;
        }
        drawFloor(ctx, theme, x, y, T);
        if (t === "~" && state.filled.has(k)) { // block-filled water
          drawBoulder(ctx, px + T * 0.5, py + T * 0.55, T * 0.4);
          rect(ctx, px + T * 0.16, py + T * 0.78, T * 0.68, T * 0.1, "rgba(20,80,110,0.7)");
        }
        if (t === "H") { // revealed passage rubble
          rect(ctx, px + T * 0.12, py + T * 0.74, T * 0.24, T * 0.14, theme.wallTop);
          rect(ctx, px + T * 0.62, py + T * 0.8, T * 0.2, T * 0.12, theme.wall);
        }
        if (t === "_") {
          const pressed = state.gateOpen ||
            state.blocks.some(b => b.x === x && b.y === y) ||
            (state.player.x === x && state.player.y === y);
          drawSwitch(ctx, px, py, T, pressed);
        }
        if (t === "!") drawSpikes(ctx, px, py, T);
        if (t === "F") drawFire(ctx, px, py, T, Traps.fireStrength(time, x, y), time, x);
        if (t === "r") drawRockTrap(ctx, px, py, T, Traps.rockPhase(time, x, y));
        if (t === "D" || t === "d") {
          const started = fx.doorAnims.get(k);
          const progress = state.openedDoors.has(k)
            ? Math.min(1, started ? (time - started) / 450 : 1) : 0;
          if (progress < 1) drawDoor(ctx, px, py, T, t, progress);
        }
        if (t === "G") drawGate(ctx, px, py, T, fx.gateAnim);
        if (t === "X") drawExit(ctx, px, py, T, state.diamonds >= state.required, time);
        if (!state.collected.has(k)) {
          if (t === "*") drawDiamond(ctx, px + T / 2, py + T / 2, T * 0.85, time + x * 130);
          else if (t === "K") drawKey(ctx, px + T / 2, py + T / 2, T * 0.9, "#ffd75e", time);
          else if (t === "k") drawKey(ctx, px + T / 2, py + T / 2, T * 0.9, "#cfd8e3", time);
          else if (t === "+") drawHeart(ctx, px + T / 2, py + T / 2, T * 0.8, time);
          else if (t === "T") drawChest(ctx, px, py, T, false);
        } else if (t === "T") {
          drawChest(ctx, px, py, T, true);
        }
      }
    }

    // entities, roughly sorted by depth
    const drawables = [];
    state.blocks.forEach(b => drawables.push({ y: b.py, fn: () => drawBlock(ctx, b.px * T, b.py * T, T) }));
    enemies.forEach(e => drawables.push({ y: e.py, fn: () => drawEnemy(ctx, e, level.theme, T, time) }));
    const blink = state.player.invulnerableUntil > time &&
                  Math.floor(time / 110) % 2 === 0;
    if (!blink) {
      drawables.push({ y: state.player.py, fn: () => drawPlayer(ctx, state.player, T, time) });
    }
    drawables.sort((a, b) => a.y - b.y).forEach(d => d.fn());

    // particles
    fx.particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      rect(ctx, p.x * T - p.size / 2, p.y * T - p.size / 2, p.size, p.size, p.color);
    });
    ctx.globalAlpha = 1;
    // floating texts
    ctx.textAlign = "center";
    ctx.font = "bold " + Math.round(T * 0.42) + "px 'Trebuchet MS', sans-serif";
    fx.floaters.forEach(f => {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = "#000";
      ctx.fillText(f.text, f.x * T + 2, f.y * T + 2);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x * T, f.y * T);
    });
    ctx.globalAlpha = 1;
    ctx.restore();

    if (level.theme === "cave") { // darkness at the edges
      const w = state.width * T, h = state.height * T;
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42,
                                            w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(0,0,10,0)");
      grad.addColorStop(1, "rgba(0,0,10,0.45)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }
  }

  return { draw, THEMES };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQMap;
