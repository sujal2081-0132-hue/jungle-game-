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

  function drawFloor(ctx, theme, x, y, T, themeName, time) {
    rect(ctx, x * T, y * T, T, T, (x + y) % 2 ? theme.floor : theme.floorAlt);
    const h = hash(x, y);
    const px = x * T, py = y * T;
    rect(ctx, px + (h % 60) / 100 * T, py + ((h >> 6) % 60) / 100 * T,
         T * 0.14, T * 0.1, theme.speck);
    rect(ctx, px + ((h >> 12) % 70) / 100 * T, py + ((h >> 18) % 70) / 100 * T,
         T * 0.1, T * 0.08, theme.speck);
    if (themeName === "jungle") {
      // grass tufts, leaves and the odd flower
      if (h % 3 !== 0) {
        const gx = px + ((h >> 4) % 70 + 8) / 100 * T;
        const gy = py + T * 0.92;
        ctx.strokeStyle = h % 2 ? "#3f7d3a" : "#4c8f42";
        ctx.lineWidth = Math.max(1.5, T * 0.045);
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(gx, gy);
          ctx.quadraticCurveTo(gx + i * T * 0.07, gy - T * 0.16,
                               gx + i * T * 0.13, gy - T * 0.26);
          ctx.stroke();
        }
      }
      if (h % 11 === 0) { // flower
        const fx = px + T * 0.72, fy = py + T * 0.3;
        ctx.fillStyle = "#ff8cc6";
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(fx + Math.cos(i * 1.57) * T * 0.07,
                  fy + Math.sin(i * 1.57) * T * 0.07, T * 0.055, 0, Math.PI * 2);
          ctx.fill();
        }
        rect(ctx, fx - T * 0.03, fy - T * 0.03, T * 0.06, T * 0.06, "#ffd75e");
      }
      if (h % 7 === 0) { // fallen leaves
        rect(ctx, px + T * 0.18, py + T * 0.62, T * 0.16, T * 0.08, "#7a9a3a");
        rect(ctx, px + T * 0.3, py + T * 0.7, T * 0.12, T * 0.07, "#5d7d2e");
      }
    } else if (themeName === "cave") {
      if (h % 6 === 0) { // glowing crystal cluster
        const cx = px + T * 0.78, cy = py + T * 0.86;
        const glow = 0.55 + 0.45 * Math.sin(time / 700 + x * 2 + y);
        ctx.fillStyle = "rgba(126,231,255," + (0.16 * glow) + ")";
        ctx.beginPath(); ctx.arc(cx, cy - T * 0.14, T * 0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#7ee7ff";
        ctx.beginPath();
        ctx.moveTo(cx - T * 0.09, cy); ctx.lineTo(cx, cy - T * 0.34);
        ctx.lineTo(cx + T * 0.09, cy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#c9f6ff";
        ctx.beginPath();
        ctx.moveTo(cx + T * 0.05, cy); ctx.lineTo(cx + T * 0.14, cy - T * 0.2);
        ctx.lineTo(cx + T * 0.2, cy); ctx.closePath(); ctx.fill();
      }
      if (h % 5 === 0) { // pebbles
        rect(ctx, px + T * 0.16, py + T * 0.78, T * 0.14, T * 0.09, "#3a3a4a");
        rect(ctx, px + T * 0.34, py + T * 0.84, T * 0.1, T * 0.07, "#44445a");
      }
    } else { // ruins: carved stone slabs and sand drifts
      ctx.strokeStyle = "rgba(70,52,30,0.35)";
      ctx.lineWidth = Math.max(1, T * 0.03);
      ctx.strokeRect(px + T * 0.06, py + T * 0.06, T * 0.88, T * 0.88);
      if (h % 8 === 0) { // ancient symbol
        ctx.strokeStyle = "rgba(255,184,77,0.55)";
        ctx.lineWidth = Math.max(1.5, T * 0.04);
        ctx.beginPath();
        ctx.arc(px + T * 0.5, py + T * 0.5, T * 0.16, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + T * 0.5, py + T * 0.34);
        ctx.lineTo(px + T * 0.5, py + T * 0.66);
        ctx.stroke();
      }
      if (h % 4 === 0) {
        ctx.fillStyle = "rgba(214,188,140,0.5)";
        ctx.beginPath();
        ctx.ellipse(px + T * 0.3, py + T * 0.88, T * 0.26, T * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawWall(ctx, theme, x, y, T, cracked, themeName, time, floorBelow) {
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
    if (themeName === "jungle" && h % 4 === 0) { // canopy leaves overhead
      ctx.fillStyle = "#2e6b34";
      ctx.beginPath(); ctx.arc(px + T * 0.24, py + T * 0.1, T * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(px + T * 0.72, py + T * 0.06, T * 0.28, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#3f8a44";
      ctx.beginPath(); ctx.arc(px + T * 0.5, py + T * 0.14, T * 0.2, 0, Math.PI * 2); ctx.fill();
    }
    if (themeName === "cave" && h % 5 === 0) { // stalactite
      ctx.fillStyle = "#4d4d6b";
      ctx.beginPath();
      ctx.moveTo(px + T * 0.34, py); ctx.lineTo(px + T * 0.66, py);
      ctx.lineTo(px + T * 0.5, py + T * 0.42); ctx.closePath(); ctx.fill();
    }
    if (themeName === "ruins" && h % 9 === 0) { // carved statue face
      rect(ctx, px + T * 0.3, py + T * 0.22, T * 0.4, T * 0.52, "#8a7350");
      rect(ctx, px + T * 0.38, py + T * 0.4, T * 0.07, T * 0.07, "#ffb84d");
      rect(ctx, px + T * 0.55, py + T * 0.4, T * 0.07, T * 0.07, "#ffb84d");
      rect(ctx, px + T * 0.42, py + T * 0.6, T * 0.16, T * 0.05, "#5c4c36");
      rect(ctx, px + T * 0.26, py + T * 0.14, T * 0.48, T * 0.1, "#a68a5f");
    }
    if (floorBelow && h % 6 === 2) { // animated wall torch
      const tx = px + T * 0.5, ty = py + T * 0.62;
      const flick = Math.sin(time / 90 + x * 7) * T * 0.03;
      const glow = ctx.createRadialGradient(tx, ty - T * 0.2, 2, tx, ty - T * 0.2, T * 1.15);
      glow.addColorStop(0, "rgba(255,170,60,0.34)");
      glow.addColorStop(1, "rgba(255,170,60,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px - T * 0.7, py - T * 0.5, T * 2.4, T * 2.2);
      rect(ctx, tx - T * 0.045, ty, T * 0.09, T * 0.3, "#6e4f2a");
      ctx.fillStyle = "#e6511d";
      ctx.beginPath();
      ctx.moveTo(tx - T * 0.11, ty + T * 0.02);
      ctx.quadraticCurveTo(tx - T * 0.05, ty - T * 0.24, tx + flick, ty - T * 0.38);
      ctx.quadraticCurveTo(tx + T * 0.06, ty - T * 0.22, tx + T * 0.11, ty + T * 0.02);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd75e";
      ctx.beginPath();
      ctx.moveTo(tx - T * 0.055, ty);
      ctx.quadraticCurveTo(tx, ty - T * 0.16, tx + flick * 0.6, ty - T * 0.24);
      ctx.quadraticCurveTo(tx + T * 0.04, ty - T * 0.13, tx + T * 0.055, ty);
      ctx.closePath(); ctx.fill();
    }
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
    const now = time;
    const jumping = player.jumpUntil && player.jumpUntil > now;
    const jumpH = jumping
      ? Math.sin(Math.min(1, 1 - (player.jumpUntil - now) / 420) * Math.PI) * T * 0.42
      : 0;
    const px = player.px * T, py = player.py * T - jumpH;
    const moving = player.moving;
    const pushing = player.pushUntil && player.pushUntil > now;
    const collecting = player.collectUntil && player.collectUntil > now;
    const damaged = player.damageUntil && player.damageUntil > now;
    const dead = player.deathAt && now >= player.deathAt;
    const step = moving ? Math.sin(time / 65) : 0;
    const bob = moving ? Math.abs(Math.sin(time / 65)) * T * 0.055
                       : Math.sin(time / 550) * T * 0.022; // idle breathing
    // shadow (shrinks while jumping)
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, player.py * T + T * 0.9,
                T * (0.3 - jumpH / T * 0.18), T * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    if (dead) { // death animation: spin, fall and fade
      const k = Math.min(1, (now - player.deathAt) / 900);
      ctx.translate(px + T / 2, py + T * 0.55);
      ctx.rotate(k * Math.PI * 1.5);
      ctx.globalAlpha = 1 - k * 0.55;
      ctx.translate(-(px + T / 2), -(py + T * 0.55) + k * T * 0.18);
    } else if (pushing) { // lean into the block
      const lean = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[player.dir];
      ctx.translate(lean[0] * T * 0.07, lean[1] * T * 0.05);
    }
    if (damaged && Math.floor(now / 70) % 2 === 0) ctx.globalAlpha = 0.45;

    const baseY = py + T * 0.92 - bob;
    const side = player.dir === "left" || player.dir === "right";
    const faceDir = player.dir === "left" ? -1 : 1;
    // legs (stride differs per direction)
    const legSwing = step * T * 0.13;
    if (side) {
      rect(ctx, px + T * 0.42 + legSwing, baseY - T * 0.3, T * 0.13, T * 0.3, "#5a4632");
      rect(ctx, px + T * 0.42 - legSwing, baseY - T * 0.3, T * 0.13, T * 0.3, "#4c3a29");
      rect(ctx, px + T * 0.4 + legSwing + faceDir * T * 0.03, baseY - T * 0.07, T * 0.18, T * 0.08, "#33261a");
      rect(ctx, px + T * 0.4 - legSwing + faceDir * T * 0.03, baseY - T * 0.07, T * 0.18, T * 0.08, "#33261a");
    } else {
      rect(ctx, px + T * 0.34 + legSwing * 0.35, baseY - T * 0.3, T * 0.13, T * 0.3, "#5a4632");
      rect(ctx, px + T * 0.53 - legSwing * 0.35, baseY - T * 0.3, T * 0.13, T * 0.3, "#4c3a29");
      rect(ctx, px + T * 0.32 + legSwing * 0.35, baseY - T * 0.07, T * 0.17, T * 0.08, "#33261a");
      rect(ctx, px + T * 0.51 - legSwing * 0.35, baseY - T * 0.07, T * 0.17, T * 0.08, "#33261a");
    }
    // backpack
    if (player.dir === "up") {
      rect(ctx, px + T * 0.27, baseY - T * 0.74, T * 0.46, T * 0.46, "#7a4a22");
      rect(ctx, px + T * 0.33, baseY - T * 0.66, T * 0.34, T * 0.2, "#96602e");
      drawDiamond(ctx, px + T * 0.5, baseY - T * 0.56, T * 0.3, 0);
    } else if (side) {
      rect(ctx, px + T * (faceDir > 0 ? 0.2 : 0.62), baseY - T * 0.72, T * 0.18, T * 0.4, "#7a4a22");
    }
    // torso
    const torsoX = side ? px + T * 0.34 : px + T * 0.3;
    const torsoW = side ? T * 0.32 : T * 0.4;
    rect(ctx, torsoX, baseY - T * 0.74, torsoW, T * 0.46, "#c2a15c");
    rect(ctx, torsoX, baseY - T * 0.74, torsoW, T * 0.1, "#d4b36e");
    rect(ctx, torsoX, baseY - T * 0.36, torsoW, T * 0.09, "#6e4f2a");
    rect(ctx, px + T * 0.46, baseY - T * 0.36, T * 0.09, T * 0.09, "#ffd75e");
    if (player.dir === "down") {
      rect(ctx, px + T * 0.47, baseY - T * 0.74, T * 0.06, T * 0.38, "#a8894a");
      rect(ctx, px + T * 0.34, baseY - T * 0.66, T * 0.1, T * 0.12, "#a8894a"); // pocket
    }
    // arms: swing while walking, reach forward while pushing,
    // raised in celebration while collecting
    const armSwing = step * T * 0.1;
    if (collecting) {
      rect(ctx, px + T * 0.16, baseY - T * 1.06, T * 0.12, T * 0.36, "#b08d4e");
      rect(ctx, px + T * 0.72, baseY - T * 1.06, T * 0.12, T * 0.36, "#b08d4e");
      rect(ctx, px + T * 0.16, baseY - T * 1.14, T * 0.12, T * 0.1, "#e8b088");
      rect(ctx, px + T * 0.72, baseY - T * 1.14, T * 0.12, T * 0.1, "#e8b088");
      drawDiamond(ctx, px + T * 0.5, baseY - T * 1.32, T * 0.55, now);
    } else if (pushing) {
      const reach = { up: [0, -0.34], down: [0, 0.3], left: [-0.34, 0], right: [0.34, 0] }[player.dir];
      rect(ctx, px + T * (0.2 + reach[0]), baseY - T * (0.72 - reach[1]), T * 0.12, T * 0.34, "#b08d4e");
      rect(ctx, px + T * (0.68 + reach[0]), baseY - T * (0.72 - reach[1]), T * 0.12, T * 0.34, "#b08d4e");
      rect(ctx, px + T * (0.2 + reach[0]), baseY - T * (0.42 - reach[1]), T * 0.12, T * 0.1, "#e8b088");
      rect(ctx, px + T * (0.68 + reach[0]), baseY - T * (0.42 - reach[1]), T * 0.12, T * 0.1, "#e8b088");
    } else if (side) {
      rect(ctx, px + T * 0.44 + armSwing, baseY - T * 0.72, T * 0.12, T * 0.38, "#b08d4e");
      rect(ctx, px + T * 0.44 + armSwing, baseY - T * 0.38, T * 0.12, T * 0.1, "#e8b088");
    } else {
      rect(ctx, px + T * 0.18, baseY - T * 0.72 + armSwing * 0.5, T * 0.12, T * 0.38, "#b08d4e");
      rect(ctx, px + T * 0.7, baseY - T * 0.72 - armSwing * 0.5, T * 0.12, T * 0.38, "#b08d4e");
      rect(ctx, px + T * 0.18, baseY - T * 0.38 + armSwing * 0.5, T * 0.12, T * 0.1, "#e8b088");
      rect(ctx, px + T * 0.7, baseY - T * 0.38 - armSwing * 0.5, T * 0.12, T * 0.1, "#e8b088");
    }
    // head + face per direction
    const headX = side ? px + T * 0.36 + faceDir * T * 0.03 : px + T * 0.34;
    rect(ctx, headX, baseY - T * 1.02, T * 0.32, T * 0.3, "#e8b088");
    rect(ctx, headX, baseY - T * 1.02, T * 0.32, T * 0.07, "#d49a6e");
    if (player.dir === "down") {
      const blink = Math.floor(now / 2600) % 12 === 0;
      if (blink) {
        rect(ctx, px + T * 0.4, baseY - T * 0.88, T * 0.07, T * 0.025, "#222");
        rect(ctx, px + T * 0.54, baseY - T * 0.88, T * 0.07, T * 0.025, "#222");
      } else {
        rect(ctx, px + T * 0.4, baseY - T * 0.91, T * 0.06, T * 0.09, "#222");
        rect(ctx, px + T * 0.54, baseY - T * 0.91, T * 0.06, T * 0.09, "#222");
        rect(ctx, px + T * 0.415, baseY - T * 0.9, T * 0.02, T * 0.03, "#fff");
        rect(ctx, px + T * 0.555, baseY - T * 0.9, T * 0.02, T * 0.03, "#fff");
      }
      rect(ctx, px + T * 0.45, baseY - T * 0.78, T * 0.1, T * 0.04, "#a86a4a");
      rect(ctx, px + T * 0.35, baseY - T * 0.84, T * 0.06, T * 0.05, "rgba(255,140,140,0.55)");
      rect(ctx, px + T * 0.59, baseY - T * 0.84, T * 0.06, T * 0.05, "rgba(255,140,140,0.55)");
    } else if (side) {
      rect(ctx, headX + T * (faceDir > 0 ? 0.2 : 0.06), baseY - T * 0.91, T * 0.06, T * 0.09, "#222");
      rect(ctx, headX + T * (faceDir > 0 ? 0.28 : -0.02), baseY - T * 0.84, T * 0.05, T * 0.06, "#d49a6e");
    }
    // explorer hat with feather
    rect(ctx, px + T * 0.2, baseY - T * 1.08, T * 0.6, T * 0.09, "#8a6238");
    rect(ctx, px + T * 0.2, baseY - T * 1.08, T * 0.6, T * 0.035, "#9a6f40");
    rect(ctx, px + T * 0.31, baseY - T * 1.26, T * 0.38, T * 0.2, "#9a6f40");
    rect(ctx, px + T * 0.31, baseY - T * 1.13, T * 0.38, T * 0.07, "#6e4f2a");
    ctx.fillStyle = "#54c86e";
    ctx.beginPath();
    ctx.moveTo(px + T * 0.66, baseY - T * 1.22);
    ctx.quadraticCurveTo(px + T * 0.82, baseY - T * 1.44, px + T * 0.78, baseY - T * 1.3);
    ctx.quadraticCurveTo(px + T * 0.72, baseY - T * 1.2, px + T * 0.66, baseY - T * 1.22);
    ctx.fill();
    ctx.restore();
  }

  function drawTroll(ctx, troll, T, time) {
    const px = troll.px * T, py = troll.py * T;
    const mode = troll.mode;
    const walking = mode === "patrol" || mode === "chase";
    const runSpeed = mode === "chase" ? 55 : 95;
    const step = walking && troll.stepT < 1 ? Math.sin(time / runSpeed) : 0;
    const bob = walking ? Math.abs(Math.sin(time / runSpeed)) * T * 0.06
                        : Math.sin(time / 700) * T * 0.02;
    let sink = 0, alpha = 1, shakeX = 0;
    if (mode === "defeated") {
      const k = Math.min(1, troll.modeTimer / 1.4);
      sink = k * T * 0.34;
      alpha = 1 - k * 0.75;
    }
    if (mode === "hurt") shakeX = Math.sin(time / 28) * T * 0.05;
    // smash warning ring
    if (mode === "telegraph") {
      const pulse = 0.5 + 0.5 * Math.sin(time / 70);
      ctx.fillStyle = "rgba(255,60,40," + (0.14 + pulse * 0.16) + ")";
      ctx.beginPath();
      ctx.ellipse(px + T / 2, py + T * 0.72, T * 1.85, T * 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,80,50," + (0.55 + pulse * 0.45) + ")";
      ctx.lineWidth = Math.max(2, T * 0.06);
      ctx.beginPath();
      ctx.ellipse(px + T / 2, py + T * 0.72, T * 1.85, T * 1.15, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(shakeX, sink);
    // shadow
    ctx.fillStyle = "rgba(0,0,0,0.38)";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * 1.02, T * 0.52, T * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    const baseY = py + T * 1.04 - bob;
    const cx = px + T / 2;
    const f = troll.facing;
    // thick legs + big feet
    const legSwing = step * T * 0.16;
    rect(ctx, cx - T * 0.34 + legSwing * 0.5, baseY - T * 0.42, T * 0.24, T * 0.42, "#3d6b35");
    rect(ctx, cx + T * 0.1 - legSwing * 0.5, baseY - T * 0.42, T * 0.24, T * 0.42, "#335c2c");
    rect(ctx, cx - T * 0.4 + legSwing * 0.5, baseY - T * 0.1, T * 0.34, T * 0.11, "#2c4f26");
    rect(ctx, cx + T * 0.06 - legSwing * 0.5, baseY - T * 0.1, T * 0.34, T * 0.11, "#2c4f26");
    // muscular torso with stone armor plates
    rect(ctx, cx - T * 0.46, baseY - T * 1.08, T * 0.92, T * 0.72, "#4c7d3f");
    rect(ctx, cx - T * 0.46, baseY - T * 1.08, T * 0.92, T * 0.16, "#5d944e");
    rect(ctx, cx - T * 0.3, baseY - T * 0.78, T * 0.6, T * 0.4, "#6e7d6a"); // belly plate
    rect(ctx, cx - T * 0.3, baseY - T * 0.78, T * 0.6, T * 0.09, "#8a9a84");
    rect(ctx, cx - T * 0.44, baseY - T * 1.02, T * 0.3, T * 0.26, "#5d6b5a"); // shoulder stone
    rect(ctx, cx + T * 0.14, baseY - T * 1.02, T * 0.3, T * 0.26, "#5d6b5a");
    rect(ctx, cx - T * 0.46, baseY - T * 0.44, T * 0.92, T * 0.12, "#5a4632"); // belt
    rect(ctx, cx - T * 0.09, baseY - T * 0.44, T * 0.18, T * 0.12, "#8a8f96");
    // huge arms: raised in telegraph, slammed down in smash, swinging else
    let armLift = step * T * 0.12;
    if (mode === "telegraph") armLift = -T * 0.62;
    else if (mode === "smash") armLift = T * 0.3;
    else if (mode === "stunned") armLift = T * 0.22;
    const armY = baseY - T * 1.02 + armLift;
    rect(ctx, cx - T * 0.72, armY, T * 0.27, T * 0.72, "#4c7d3f");
    rect(ctx, cx + T * 0.45, armY, T * 0.27, T * 0.72, "#437036");
    // giant fists
    rect(ctx, cx - T * 0.78, armY + T * 0.66, T * 0.38, T * 0.3, "#5d944e");
    rect(ctx, cx + T * 0.4, armY + T * 0.66, T * 0.38, T * 0.3, "#528546");
    rect(ctx, cx - T * 0.78, armY + T * 0.66, T * 0.38, T * 0.09, "#6eaa5e");
    rect(ctx, cx + T * 0.4, armY + T * 0.66, T * 0.38, T * 0.09, "#619a52");
    // head: angry brow, glowing eyes, tusks, ears, mohawk
    const headY = baseY - T * 1.52 + (mode === "stunned" ? T * 0.1 : 0);
    rect(ctx, cx - T * 0.52, headY + T * 0.12, T * 0.16, T * 0.2, "#4c7d3f"); // ears
    rect(ctx, cx + T * 0.36, headY + T * 0.12, T * 0.16, T * 0.2, "#4c7d3f");
    rect(ctx, cx - T * 0.38, headY, T * 0.76, T * 0.52, "#5d944e");
    rect(ctx, cx - T * 0.38, headY + T * 0.36, T * 0.76, T * 0.16, "#4c7d3f"); // jaw
    ctx.fillStyle = "#2c4f26"; // mohawk
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - T * 0.24 + i * T * 0.16, headY + T * 0.02);
      ctx.lineTo(cx - T * 0.16 + i * T * 0.16, headY - T * 0.22);
      ctx.lineTo(cx - T * 0.06 + i * T * 0.16, headY + T * 0.02);
      ctx.closePath(); ctx.fill();
    }
    // angry brow
    ctx.fillStyle = "#335c2c";
    ctx.beginPath();
    ctx.moveTo(cx - T * 0.36, headY + T * 0.1);
    ctx.lineTo(cx - T * 0.04, headY + T * 0.24);
    ctx.lineTo(cx - T * 0.36, headY + T * 0.28);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + T * 0.36, headY + T * 0.1);
    ctx.lineTo(cx + T * 0.04, headY + T * 0.24);
    ctx.lineTo(cx + T * 0.36, headY + T * 0.28);
    ctx.closePath(); ctx.fill();
    // glowing eyes (X X when stunned)
    if (mode === "stunned" || mode === "defeated") {
      ctx.strokeStyle = "#ffe27a";
      ctx.lineWidth = Math.max(2, T * 0.055);
      [[-0.2], [0.2]].forEach(([o]) => {
        ctx.beginPath();
        ctx.moveTo(cx + T * o - T * 0.07, headY + T * 0.24);
        ctx.lineTo(cx + T * o + T * 0.07, headY + T * 0.38);
        ctx.moveTo(cx + T * o + T * 0.07, headY + T * 0.24);
        ctx.lineTo(cx + T * o - T * 0.07, headY + T * 0.38);
        ctx.stroke();
      });
      // circling stars
      for (let i = 0; i < 3; i++) {
        const a = time / 320 + i * 2.1;
        drawDiamond(ctx, cx + Math.cos(a) * T * 0.42,
                    headY - T * 0.18 + Math.sin(a) * T * 0.1, T * 0.32, 0);
      }
    } else {
      const eyeGlow = mode === "chase" || mode === "telegraph" ? "#ffdd55" : "#ffb84d";
      ctx.fillStyle = "rgba(255,200,60,0.35)";
      ctx.beginPath(); ctx.arc(cx - T * 0.2, headY + T * 0.31, T * 0.13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + T * 0.2, headY + T * 0.31, T * 0.13, 0, Math.PI * 2); ctx.fill();
      rect(ctx, cx - T * 0.26 + f * T * 0.03, headY + T * 0.25, T * 0.12, T * 0.12, eyeGlow);
      rect(ctx, cx + T * 0.14 + f * T * 0.03, headY + T * 0.25, T * 0.12, T * 0.12, eyeGlow);
    }
    // nose ring + tusks + mouth
    rect(ctx, cx - T * 0.05, headY + T * 0.34, T * 0.1, T * 0.1, "#437036");
    ctx.strokeStyle = "#ffd75e"; ctx.lineWidth = Math.max(1.5, T * 0.04);
    ctx.beginPath(); ctx.arc(cx, headY + T * 0.46, T * 0.07, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#f3ead2";
    ctx.beginPath();
    ctx.moveTo(cx - T * 0.3, headY + T * 0.52);
    ctx.lineTo(cx - T * 0.22, headY + T * 0.34);
    ctx.lineTo(cx - T * 0.14, headY + T * 0.52);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + T * 0.3, headY + T * 0.52);
    ctx.lineTo(cx + T * 0.22, headY + T * 0.34);
    ctx.lineTo(cx + T * 0.14, headY + T * 0.52);
    ctx.closePath(); ctx.fill();
    if (mode === "chase" || mode === "telegraph") { // roaring mouth
      rect(ctx, cx - T * 0.14, headY + T * 0.42, T * 0.28, T * 0.1, "#5d1f1f");
    }
    ctx.restore();
    // health pips
    if (mode !== "defeated" && troll.health < troll.maxHealth) {
      for (let i = 0; i < troll.maxHealth; i++) {
        rect(ctx, cx - T * 0.36 + i * T * 0.28, py - T * 0.62, T * 0.22, T * 0.12,
             i < troll.health ? "#ff5470" : "rgba(0,0,0,0.45)");
      }
    }
    if (mode === "chase" && troll.noticeCooldown > 3.4) {
      ctx.fillStyle = "#ffd75e";
      ctx.font = "bold " + Math.round(T * 0.62) + "px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", cx, py - T * 0.66);
    }
  }

  function drawPlatform(ctx, enemy, T, time) {
    const px = enemy.px * T, py = enemy.py * T;
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(px + T / 2, py + T * 0.94, T * 0.44, T * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    const hover = Math.sin(time / 420 + enemy.px * 3) * T * 0.03;
    rect(ctx, px + T * 0.04, py + T * 0.3 + hover, T * 0.92, T * 0.5, "#6e6e78");
    rect(ctx, px + T * 0.04, py + T * 0.3 + hover, T * 0.92, T * 0.16, "#9a9aa6");
    rect(ctx, px + T * 0.04, py + T * 0.68 + hover, T * 0.92, T * 0.12, "#4c4c56");
    ctx.strokeStyle = "rgba(255,184,77,0.8)";
    ctx.lineWidth = Math.max(1.5, T * 0.04);
    ctx.beginPath();
    ctx.arc(px + T * 0.5, py + T * 0.55 + hover, T * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    // warning spikes underneath
    ctx.fillStyle = "#c8ccd2";
    for (let i = 0; i < 4; i++) {
      const sx = px + T * (0.12 + i * 0.22);
      ctx.beginPath();
      ctx.moveTo(sx, py + T * 0.8 + hover);
      ctx.lineTo(sx + T * 0.08, py + T * 0.98 + hover);
      ctx.lineTo(sx + T * 0.16, py + T * 0.8 + hover);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawAxe(ctx, px, py, T, phase) {
    // overhead beam + swinging pendulum blade
    rect(ctx, px - T * 0.1, py - T * 0.06, T * 1.2, T * 0.14, "#4a3826");
    const pivotX = px + T * 0.5, pivotY = py + T * 0.02;
    const angle = phase.swing * 0.95;
    const len = T * 0.92;
    const bx = pivotX + Math.sin(angle) * len;
    const by = pivotY + Math.cos(angle) * len;
    ctx.strokeStyle = "#8f959d";
    ctx.lineWidth = Math.max(2, T * 0.06);
    ctx.beginPath(); ctx.moveTo(pivotX, pivotY); ctx.lineTo(bx, by); ctx.stroke();
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(angle);
    ctx.fillStyle = phase.danger ? "#e8edf2" : "#c8ccd2";
    ctx.beginPath(); // crescent blade
    ctx.moveTo(-T * 0.34, -T * 0.1);
    ctx.quadraticCurveTo(0, T * 0.34, T * 0.34, -T * 0.1);
    ctx.quadraticCurveTo(0, T * 0.08, -T * 0.34, -T * 0.1);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8f959d";
    ctx.beginPath();
    ctx.moveTo(-T * 0.34, -T * 0.1);
    ctx.quadraticCurveTo(0, T * 0.2, T * 0.34, -T * 0.1);
    ctx.quadraticCurveTo(0, T * 0.02, -T * 0.34, -T * 0.1);
    ctx.closePath(); ctx.fill();
    rect(ctx, -T * 0.05, -T * 0.2, T * 0.1, T * 0.16, "#6e4f2a");
    ctx.restore();
    if (phase.danger) {
      ctx.fillStyle = "rgba(255,60,40,0.13)";
      ctx.fillRect(px, py + T * 0.55, T, T * 0.45);
    }
  }

  function drawPoisonPlant(ctx, px, py, T, phase, time) {
    const cx = px + T * 0.5, baseY = py + T * 0.94;
    // leaves
    ctx.fillStyle = "#2e6b34";
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(cx + i * T * 0.24, baseY - T * 0.08, T * 0.2, T * 0.09,
                  i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    rect(ctx, cx - T * 0.045, baseY - T * 0.42, T * 0.09, T * 0.4, "#3f7d3a");
    const swell = phase.phase === "warn" ? 1 + phase.progress * 0.45
                : phase.phase === "burst" ? 0.75 : 1;
    const budY = baseY - T * 0.58;
    ctx.fillStyle = "#7a3a8a";
    ctx.beginPath();
    ctx.ellipse(cx, budY, T * 0.24 * swell, T * 0.3 * swell, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#9a54b0";
    ctx.beginPath();
    ctx.ellipse(cx - T * 0.07, budY - T * 0.1, T * 0.12 * swell, T * 0.16 * swell, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c9f26e"; // toxic spots
    rect(ctx, cx - T * 0.12, budY - T * 0.04, T * 0.07, T * 0.07, "#c9f26e");
    rect(ctx, cx + T * 0.06, budY + T * 0.1, T * 0.06, T * 0.06, "#c9f26e");
    if (phase.phase === "burst") {
      const k = phase.progress;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.4;
        const r = T * (0.2 + k * 0.55);
        ctx.fillStyle = "rgba(150,220,90," + (0.5 * (1 - k)) + ")";
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * r, budY + Math.sin(a) * r * 0.75 - k * T * 0.2,
                T * (0.1 + k * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(120,200,70,0.16)";
      ctx.fillRect(px, py, T, T);
    } else if (phase.phase === "warn") {
      ctx.fillStyle = "rgba(201,242,110," + (0.4 + phase.progress * 0.6) + ")";
      ctx.font = "bold " + Math.round(T * 0.4) + "px 'Trebuchet MS', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", cx, budY - T * 0.42);
    }
  }

  function drawLava(ctx, px, py, T, time, x, y) {
    rect(ctx, px, py, T, T, "#7a1d08");
    rect(ctx, px, py, T, T * 0.55, "#a8320d");
    const h = hash(x, y);
    for (let i = 0; i < 3; i++) {
      const bx = px + ((h >> (i * 5)) % 70 + 12) / 100 * T;
      const by = py + ((h >> (i * 7 + 3)) % 65 + 15) / 100 * T;
      const pulse = 0.6 + 0.4 * Math.sin(time / 380 + x * 3 + y + i * 2);
      ctx.fillStyle = "rgba(255," + Math.round(120 + pulse * 80) + ",30,0.9)";
      ctx.beginPath();
      ctx.ellipse(bx, by, T * 0.17 * pulse + T * 0.06, T * 0.1 * pulse + T * 0.04, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,210,90,0.95)";
    rect(ctx, px + T * 0.2, py + T * 0.3, T * 0.22, T * 0.06, "rgba(255,210,90,0.9)");
    rect(ctx, px + T * 0.58, py + T * 0.66, T * 0.26, T * 0.06, "rgba(255,190,70,0.85)");
    // crust rocks
    rect(ctx, px + T * 0.06, py + T * 0.78, T * 0.2, T * 0.14, "#3a2a24");
    rect(ctx, px + T * 0.76, py + T * 0.1, T * 0.18, T * 0.12, "#3a2a24");
  }

  function drawAncientSwitch(ctx, px, py, T, lit, time) {
    // stone pedestal with a glowing rune crystal
    rect(ctx, px + T * 0.22, py + T * 0.62, T * 0.56, T * 0.3, "#6e5c3d");
    rect(ctx, px + T * 0.16, py + T * 0.86, T * 0.68, T * 0.1, "#57492e");
    rect(ctx, px + T * 0.3, py + T * 0.5, T * 0.4, T * 0.14, "#857148");
    const cx = px + T * 0.5, cy = py + T * 0.36;
    if (lit) {
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, T * 0.85);
      glow.addColorStop(0, "rgba(255,200,80,0.55)");
      glow.addColorStop(1, "rgba(255,200,80,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(px - T * 0.4, py - T * 0.5, T * 1.8, T * 1.7);
    }
    const bob = lit ? Math.sin(time / 300) * T * 0.04 : 0;
    ctx.fillStyle = lit ? "#ffd75e" : "#7d7466";
    ctx.beginPath();
    ctx.moveTo(cx, cy - T * 0.3 + bob);
    ctx.lineTo(cx + T * 0.17, cy + bob);
    ctx.lineTo(cx, cy + T * 0.3 + bob);
    ctx.lineTo(cx - T * 0.17, cy + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = lit ? "#fff3c4" : "#9a9182";
    ctx.beginPath();
    ctx.moveTo(cx, cy - T * 0.3 + bob);
    ctx.lineTo(cx + T * 0.17, cy + bob);
    ctx.lineTo(cx - T * 0.17, cy + bob);
    ctx.closePath(); ctx.fill();
  }

  function drawBoss(ctx, boss, T, time) {
    const px = boss.px * T, py = boss.py * T;
    const cx = px + T * 0.5;
    let rise = 0, sink = 0, alpha = 1, shakeX = 0, kneel = 0;
    if (boss.mode === "intro") {
      const k = 1 - Math.max(0, boss.modeTimer) / 2.8;
      rise = (1 - k) * T * 1.5;
      alpha = 0.25 + k * 0.75;
      shakeX = Math.sin(time / 45) * T * 0.03 * k;
    }
    if (boss.mode === "defeated" || boss.mode === "gone") {
      const k = Math.min(1, boss.modeTimer / 2.2);
      sink = k * T * 0.85;
      alpha = 1 - k * 0.8;
      shakeX = Math.sin(time / 40) * T * 0.05 * (1 - k);
    }
    if (boss.mode === "vulnerable") kneel = T * 0.34;
    if (boss.hurtTimer > 0) shakeX += Math.sin(time / 30) * T * 0.06;

    // telegraph warning for stone smash
    if (boss.mode === "telegraph" && boss.attackKind === "smash" && boss.target) {
      const tx = boss.target.x * T + T / 2, ty = boss.target.y * T + T / 2;
      const pulse = 0.5 + 0.5 * Math.sin(time / 65);
      ctx.fillStyle = "rgba(255,50,30," + (0.16 + pulse * 0.18) + ")";
      ctx.beginPath(); ctx.arc(tx, ty, T * 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(255,90,50," + (0.6 + pulse * 0.4) + ")";
      ctx.lineWidth = Math.max(2.5, T * 0.07);
      ctx.beginPath(); ctx.arc(tx, ty, T * 1.9, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(tx - T * 0.4, ty); ctx.lineTo(tx + T * 0.4, ty);
      ctx.moveTo(tx, ty - T * 0.4); ctx.lineTo(tx, ty + T * 0.4);
      ctx.stroke();
    }
    // shockwave ring
    if (boss.shockwave) {
      const sw = boss.shockwave;
      ctx.strokeStyle = "rgba(255,170,70,0.9)";
      ctx.lineWidth = Math.max(3, T * 0.16);
      ctx.beginPath();
      ctx.ellipse(sw.x * T + T / 2, sw.y * T + T * 0.8,
                  sw.radius * T, sw.radius * T * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,220,150,0.55)";
      ctx.lineWidth = Math.max(2, T * 0.08);
      ctx.beginPath();
      ctx.ellipse(sw.x * T + T / 2, sw.y * T + T * 0.8,
                  Math.max(0.1, sw.radius - 0.35) * T,
                  Math.max(0.1, sw.radius - 0.35) * T * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // thrown rocks (with landing shadows)
    boss.projectiles.forEach(rock => {
      if (rock.t < 0) return;
      const k = Math.min(1, rock.t);
      const rx = (rock.x + (rock.tx - rock.x) * k) * T + T / 2;
      const ry = (rock.y + (rock.ty - rock.y) * k) * T + T / 2
                 - Math.sin(k * Math.PI) * T * 1.5;
      ctx.fillStyle = "rgba(0,0,0," + (0.15 + k * 0.3) + ")";
      ctx.beginPath();
      ctx.ellipse(rock.tx * T + T / 2, rock.ty * T + T * 0.78,
                  T * (0.16 + k * 0.26), T * (0.08 + k * 0.12), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,80,50,0.75)";
      ctx.lineWidth = Math.max(2, T * 0.05);
      ctx.beginPath();
      ctx.ellipse(rock.tx * T + T / 2, rock.ty * T + T * 0.72, T * 0.46, T * 0.3, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawBoulder(ctx, rx, ry, T * 0.4);
    });

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(shakeX, rise + sink + kneel);
    // massive shadow
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(cx, py + T * 1.28, T * 1.05, T * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    const baseY = py + T * 1.3;
    const stomp = boss.mode === "stalk" ? Math.abs(Math.sin(time / 340)) * T * 0.05 : 0;
    // pillar legs
    rect(ctx, cx - T * 0.78, baseY - T * 0.85 + stomp, T * 0.5, T * 0.85, "#5d5648");
    rect(ctx, cx + T * 0.28, baseY - T * 0.85 + (T * 0.05 - stomp), T * 0.5, T * 0.85, "#524b3e");
    rect(ctx, cx - T * 0.88, baseY - T * 0.18 + stomp, T * 0.68, T * 0.2, "#453f33");
    rect(ctx, cx + T * 0.2, baseY - T * 0.18 + (T * 0.05 - stomp), T * 0.68, T * 0.2, "#3d372c");
    // colossal torso
    rect(ctx, cx - T * 0.95, baseY - T * 2.15, T * 1.9, T * 1.45, "#6e6552");
    rect(ctx, cx - T * 0.95, baseY - T * 2.15, T * 1.9, T * 0.3, "#857a63");
    rect(ctx, cx - T * 0.95, baseY - T * 1.28, T * 1.9, T * 0.12, "#524b3e");
    // moss patches
    rect(ctx, cx - T * 0.85, baseY - T * 2.05, T * 0.4, T * 0.18, "#4d7c3a");
    rect(ctx, cx + T * 0.5, baseY - T * 1.5, T * 0.34, T * 0.15, "#3f6b30");
    // cracks
    ctx.strokeStyle = "rgba(30,25,18,0.75)";
    ctx.lineWidth = Math.max(2, T * 0.05);
    ctx.beginPath();
    ctx.moveTo(cx - T * 0.6, baseY - T * 2.1);
    ctx.lineTo(cx - T * 0.42, baseY - T * 1.7);
    ctx.lineTo(cx - T * 0.58, baseY - T * 1.35);
    ctx.moveTo(cx + T * 0.66, baseY - T * 1.95);
    ctx.lineTo(cx + T * 0.5, baseY - T * 1.55);
    ctx.lineTo(cx + T * 0.68, baseY - T * 1.2);
    ctx.stroke();
    // glowing ancient symbols
    const runeGlow = 0.55 + 0.45 * Math.sin(time / 420);
    ctx.strokeStyle = "rgba(255,150,60," + runeGlow + ")";
    ctx.lineWidth = Math.max(2, T * 0.055);
    [[-0.62, -1.78], [0.62, -1.78]].forEach(([ox, oy]) => {
      ctx.beginPath();
      ctx.arc(cx + T * ox, baseY + T * oy, T * 0.17, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + T * ox, baseY + T * (oy - 0.17));
      ctx.lineTo(cx + T * ox, baseY + T * (oy + 0.17));
      ctx.stroke();
    });
    // the core: dim normally, blazing weak point when vulnerable
    const coreY = baseY - T * 1.62;
    if (boss.mode === "vulnerable") {
      const pulse = 0.7 + 0.3 * Math.sin(time / 130);
      const glow = ctx.createRadialGradient(cx, coreY, 2, cx, coreY, T * 1.25);
      glow.addColorStop(0, "rgba(255,90,60," + (0.65 * pulse) + ")");
      glow.addColorStop(1, "rgba(255,90,60,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - T * 1.3, coreY - T * 1.3, T * 2.6, T * 2.6);
      ctx.fillStyle = "#ff5a3c";
      ctx.beginPath(); ctx.arc(cx, coreY, T * 0.34 * pulse + T * 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffd75e";
      ctx.beginPath(); ctx.arc(cx, coreY, T * 0.19 * pulse + T * 0.04, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff3c4";
      ctx.beginPath(); ctx.arc(cx, coreY, T * 0.09, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "#3d372c";
      ctx.beginPath(); ctx.arc(cx, coreY, T * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,90,60," + (0.35 + runeGlow * 0.3) + ")";
      ctx.beginPath(); ctx.arc(cx, coreY, T * 0.15, 0, Math.PI * 2); ctx.fill();
    }
    // massive arms: raised to smash / throw, drooping when vulnerable
    let armLift = Math.sin(time / 500) * T * 0.05;
    if (boss.mode === "telegraph") armLift = -T * 0.85;
    else if (boss.mode === "attack" && boss.attackKind !== "rocks") armLift = T * 0.42;
    else if (boss.mode === "vulnerable") armLift = T * 0.55;
    else if (boss.mode === "intro") armLift = -T * 0.5;
    const armY = baseY - T * 2.05 + armLift;
    rect(ctx, cx - T * 1.42, armY, T * 0.52, T * 1.35, "#655c4a");
    rect(ctx, cx + T * 0.9, armY, T * 0.52, T * 1.35, "#5a5242");
    rect(ctx, cx - T * 1.5, armY - T * 0.14, T * 0.68, T * 0.34, "#857a63"); // shoulder boulders
    rect(ctx, cx + T * 0.82, armY - T * 0.14, T * 0.68, T * 0.34, "#776c56");
    // boulder fists
    drawBoulder(ctx, cx - T * 1.16, armY + T * 1.52, T * 0.46);
    drawBoulder(ctx, cx + T * 1.16, armY + T * 1.52, T * 0.46);
    // head: stone crown, glowing red eyes, carved mouth
    const headY = baseY - T * 2.78 + (boss.mode === "vulnerable" ? T * 0.16 : 0);
    rect(ctx, cx - T * 0.52, headY, T * 1.04, T * 0.72, "#776c56");
    rect(ctx, cx - T * 0.52, headY, T * 1.04, T * 0.16, "#8f8268");
    for (let i = 0; i < 5; i++) { // crown spikes
      ctx.fillStyle = "#655c4a";
      ctx.beginPath();
      ctx.moveTo(cx - T * 0.52 + i * T * 0.26, headY + T * 0.02);
      ctx.lineTo(cx - T * 0.39 + i * T * 0.26, headY - T * 0.3);
      ctx.lineTo(cx - T * 0.26 + i * T * 0.26, headY + T * 0.02);
      ctx.closePath(); ctx.fill();
    }
    rect(ctx, cx - T * 0.44, headY + T * 0.2, T * 0.34, T * 0.1, "#453f33"); // brow
    rect(ctx, cx + T * 0.1, headY + T * 0.2, T * 0.34, T * 0.1, "#453f33");
    const eyePulse = 0.65 + 0.35 * Math.sin(time / 260);
    ctx.fillStyle = "rgba(255,40,30," + (0.35 * eyePulse) + ")";
    ctx.beginPath(); ctx.arc(cx - T * 0.27, headY + T * 0.38, T * 0.2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + T * 0.27, headY + T * 0.38, T * 0.2, 0, Math.PI * 2); ctx.fill();
    if (boss.mode === "vulnerable" || boss.mode === "defeated") {
      ctx.strokeStyle = "#ffdd88";
      ctx.lineWidth = Math.max(2.5, T * 0.06);
      [[-0.27], [0.27]].forEach(([o]) => {
        ctx.beginPath();
        ctx.moveTo(cx + T * o - T * 0.1, headY + T * 0.3);
        ctx.lineTo(cx + T * o + T * 0.1, headY + T * 0.46);
        ctx.moveTo(cx + T * o + T * 0.1, headY + T * 0.3);
        ctx.lineTo(cx + T * o - T * 0.1, headY + T * 0.46);
        ctx.stroke();
      });
    } else {
      rect(ctx, cx - T * 0.36, headY + T * 0.32, T * 0.18, T * 0.13, "#ff2e1f");
      rect(ctx, cx + T * 0.18, headY + T * 0.32, T * 0.18, T * 0.13, "#ff2e1f");
      rect(ctx, cx - T * 0.31, headY + T * 0.345, T * 0.07, T * 0.06, "#ffb3a0");
      rect(ctx, cx + T * 0.23, headY + T * 0.345, T * 0.07, T * 0.06, "#ffb3a0");
    }
    rect(ctx, cx - T * 0.3, headY + T * 0.58, T * 0.6, T * 0.09, "#332c20"); // mouth
    for (let i = 0; i < 4; i++) {
      rect(ctx, cx - T * 0.26 + i * T * 0.15, headY + T * 0.58, T * 0.07, T * 0.12, "#cbbfa5");
    }
    ctx.restore();
  }

  function drawEnemy(ctx, enemy, themeName, T, time) {
    if (enemy.type === "troll") { drawTroll(ctx, enemy, T, time); return; }
    if (enemy.type === "platform") { drawPlatform(ctx, enemy, T, time); return; }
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
        if (t === "#") {
          const below = y + 1 < state.height ? state.grid[y + 1][x] : "#";
          drawWall(ctx, theme, x, y, T, false, level.theme, time,
                   below !== "#" && below !== "~");
          continue;
        }
        if (t === "H" && !state.revealed.has(k)) { drawWall(ctx, theme, x, y, T, true, level.theme, time, false); continue; }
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
        drawFloor(ctx, theme, x, y, T, level.theme, time);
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
        if (t === "A") drawAxe(ctx, px, py, T, Traps.axePhase(time, x, y));
        if (t === "p") drawPoisonPlant(ctx, px, py, T, Traps.poisonPhase(time, x, y), time);
        if (t === "L") drawLava(ctx, px, py, T, time, x, y);
        if (t === "S") {
          const lit = !!(state.boss && state.boss.switchesLit.has(k));
          drawAncientSwitch(ctx, px, py, T, lit, time);
        }
        if (state.rubble && state.rubble.has(k)) {
          drawBoulder(ctx, px + T * 0.5, py + T * 0.62, T * 0.42);
          drawBoulder(ctx, px + T * 0.28, py + T * 0.78, T * 0.22);
        }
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
          else if (t === "U") {
            const glow = ctx.createRadialGradient(px + T / 2, py + T / 2, 2,
                                                  px + T / 2, py + T / 2, T * 1.1);
            glow.addColorStop(0, "rgba(84,224,255,0.5)");
            glow.addColorStop(1, "rgba(84,224,255,0)");
            ctx.fillStyle = glow;
            ctx.fillRect(px - T * 0.6, py - T * 0.6, T * 2.2, T * 2.2);
            rect(ctx, px + T * 0.24, py + T * 0.78, T * 0.52, T * 0.14, "#6e5c3d");
            drawDiamond(ctx, px + T / 2, py + T * 0.44, T * 1.25, time);
          }
        } else if (t === "T") {
          drawChest(ctx, px, py, T, true);
        }
      }
    }

    // entities, roughly sorted by depth
    const drawables = [];
    state.blocks.forEach(b => drawables.push({ y: b.py, fn: () => drawBlock(ctx, b.px * T, b.py * T, T) }));
    enemies.forEach(e => drawables.push({ y: e.py, fn: () => drawEnemy(ctx, e, level.theme, T, time) }));
    if (state.boss && state.boss.mode !== "gone") {
      drawables.push({ y: state.boss.py + 0.4, fn: () => drawBoss(ctx, state.boss, T, time) });
    }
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

    { // cinematic lighting: soft vignette, deeper underground
      const w = state.width * T, h = state.height * T;
      const dark = level.theme === "cave" ? 0.45 : level.boss ? 0.38 : 0.2;
      const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42,
                                            w / 2, h / 2, Math.max(w, h) * 0.72);
      grad.addColorStop(0, "rgba(0,0,10,0)");
      grad.addColorStop(1, "rgba(0,0,10," + dark + ")");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (level.boss) { // dramatic warm glow from the lava / core
        const warm = ctx.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, w * 0.55);
        warm.addColorStop(0, "rgba(255,140,60,0.13)");
        warm.addColorStop(1, "rgba(255,140,60,0)");
        ctx.fillStyle = warm;
        ctx.fillRect(0, 0, w, h);
      }
    }
  }

  return { draw, THEMES };
})();
if (typeof module !== "undefined" && module.exports) module.exports = JTQMap;
