// Чёткий пиксельный рендер. Симуляция остаётся сеткой 160x160,
// а изображение рисуется в повышенном разрешении, чтобы регулировать
// размер каждой частицы независимо от физической сетки.
import { TYPE, ELEMENTS } from '../data/elements.js';
import { extPixel } from '../core/labPhysics.js';
import { app } from '../core/runtime.js';
import { preferences } from './preferences.js';

export const canvas = document.getElementById('sim-canvas');
export const W = 160, H = 160;
const RENDER_SCALE = 4;
const RW = W * RENDER_SCALE, RH = H * RENDER_SCALE;
canvas.width = RW;
canvas.height = RH;
export const ctx = canvas.getContext('2d');
const imgData = ctx.createImageData(RW, RH);
const pixelBuffer = new Uint32Array(imgData.data.buffer);
const glowCanvas = document.createElement('canvas');
glowCanvas.width = RW;
glowCanvas.height = RH;
const gctx = glowCanvas.getContext('2d');
const glowData = gctx.createImageData(RW, RH);
const glowBuf = new Uint32Array(glowData.data.buffer);

let animTick = 0;
export const floatingTexts = [], beams = [];

export function getAnimTick() { return animTick; }

function fastHash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) & 0xFF;
}
const clamp = (v) => v < 0 ? 0 : v > 255 ? 255 : v | 0;
const COL = []; Object.values(ELEMENTS).forEach(e => COL[e.id] = e.color);
const pack = (r, g, b) => (255 << 24) | (clamp(b) << 16) | (clamp(g) << 8) | clamp(r);

// Фон заполняет всю ячейку, а сама частица занимает только её центральную
// часть. Поэтому частицы становятся визуально меньше, но остаются резкими.
function drawCell(x, y, color, glow = null, background = [7, 6 + (y >> 5), 14 + (y >> 4)], forcedSize = 0) {
  const left = x * RENDER_SCALE;
  const top = y * RENDER_SCALE;
  const bg = pack(background[0], background[1], background[2]);

  for (let dy = 0; dy < RENDER_SCALE; dy++) {
    const row = (top + dy) * RW + left;
    pixelBuffer[row] = bg;
    pixelBuffer[row + 1] = bg;
    pixelBuffer[row + 2] = bg;
    pixelBuffer[row + 3] = bg;
  }

  if (!color) return;
  const size = forcedSize || Math.max(1, Math.min(RENDER_SCALE, Math.round(RENDER_SCALE * preferences.particleSize / 100)));
  const inset = Math.floor((RENDER_SCALE - size) / 2);
  const particle = pack(color[0], color[1], color[2]);
  const light = glow ? pack(glow[0], glow[1], glow[2]) : 0;

  for (let dy = 0; dy < size; dy++) {
    const row = (top + inset + dy) * RW + left + inset;
    for (let dx = 0; dx < size; dx++) {
      pixelBuffer[row + dx] = particle;
      if (light) glowBuf[row + dx] = light;
    }
  }
}

function softenSaturation(r, g, b) {
  if (!preferences.mutedPalette) return [r, g, b];
  const average = (r + g + b) / 3;
  const strength = 0.52;
  return [
    average + (r - average) * strength,
    average + (g - average) * strength,
    average + (b - average) * strength
  ];
}

export function render(physics, thermalVision = false) {
  animTick++;
  glowBuf.fill(0);
  const g = physics.grid, L = physics.life, GL = physics.glow;
  const still = preferences.reducedMotion;
  const pulse = still ? 0 : Math.sin(animTick * 0.035);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x, t = g[i];
      const bg = [7, 6 + (y >> 5), 14 + (y >> 4)];

      if (thermalVision) {
        if (t === 0) drawCell(x, y, null, null, [5, 5, 16]);
        else if (t === TYPE.FIRE || t === TYPE.LAVA || t === TYPE.PLASMA || t === TYPE.EXPLOSION || t === TYPE.MOLTEN_METAL) drawCell(x, y, [255, 32, 32], null, [5, 5, 16]);
        else if (t === TYPE.ICE || t === TYPE.SNOW) drawCell(x, y, [32, 80, 255], null, [5, 5, 16]);
        else drawCell(x, y, [80, 170, 32], null, [5, 5, 16]);
        continue;
      }

      const h = fastHash(x, y);
      if (t === 0) {
        // Космический фон остаётся чистым, звёзды рисуются отдельными точками.
        if (h >= 253) {
          const tw = still ? 105 : 95 + 55 * Math.sin(animTick * 0.018 + h);
          drawCell(x, y, [tw, tw, tw + 28], null, bg, 1);
        } else {
          drawCell(x, y, null, null, bg);
        }
        continue;
      }

      const c = COL[t];
      let r = c[0], gg = c[1], b = c[2], a = c[3];
      let gl = null;
      const topFree = y > 0 && g[i - W] === 0;
      const lit = L[i] > 0 && L[i] < 4;

      switch (t) {
        case TYPE.SAND: { const k = (h % 30) - 15; r += k; gg += k; b += k; break; }
        case TYPE.WATER: case TYPE.BRINE: {
          const w = Math.sin(x * 0.2 + y * 0.1 + (still ? 0 : animTick * 0.08)) * 14;
          r += w * 0.4; gg += w; b += w;
          if (topFree) { r += 50; gg += 50; b += 10; }
          if (lit) { r = 200; gg = 255; b = 255; gl = [0, 200, 255]; }
          break;
        }
        case TYPE.LAVA:
          if (h % 4 === 0) { r = 160; gg = 35; b = 10; }
          else { r = 255; gg = 80 + (h % 50); b = 10; gl = [255, 90, 10]; }
          break;
        case TYPE.ACID: if ((h + (still ? 0 : animTick)) % 25 === 0) { r = 128; gg = 255; b = 160; } gl = [20, 120, 30]; break;
        case TYPE.ICE: { const f = ((x + y) % 4 === 0) ? 35 : 0; r += f; gg += f * 0.4; break; }
        case TYPE.SNOW: if (h % 5 === 0) { r = 255; gg = 255; b = 255; } else { r -= 12; gg -= 6; } break;
        case TYPE.METAL: case TYPE.COPPER: case TYPE.MERCURY: case TYPE.CRYSTAL: case TYPE.GOLD: {
          const sh = (t === TYPE.COPPER ? (y % 3 === 0) : (x % 3 === 0)) ? 22 : 0;
          r += sh; gg += sh; b += sh;
          if (t === TYPE.CRYSTAL) { gg += 20 * pulse; gl = [120, 30, 140]; }
          if (lit) { r = 150; gg = 255; b = 255; gl = [0, 230, 255]; }
          break;
        }
        case TYPE.URANIUM: gg = 215 + pulse * 35; r = 70; b = 50; gl = [20, 150, 40]; break;
        case TYPE.PLASMA: { const shimmer = still ? 0 : Math.sin(animTick * 0.025 + h) * 18; r = 195 + shimmer; gg = 65; b = 235; gl = [185, 70, 220]; break; }
        case TYPE.ANTIMATTER: if ((h + (still ? 0 : Math.floor(animTick / 7))) % 5 === 0) { r = 65; gg = 190; b = 205; } gl = [105, 145, 155]; break;
        case TYPE.FIRE: { const k = Math.min(1, L[i] / 28); const flicker = still ? 0 : Math.sin(animTick * 0.07 + h) * 9; r = 245; gg = 205 - k * 145 + flicker; b = 55 - k * 30; gl = [210, 115, 55]; break; }
        case TYPE.SPARK: r = 255; gg = 245; b = 0; gl = [255, 230, 0]; break;
        case TYPE.EXPLOSION: r = 255; gg = 245; b = 190; gl = [255, 200, 60]; break;
        case TYPE.COAL:
          if (L[i] > 0) { const f = still ? 24 : 30 + 22 * Math.sin(animTick * 0.035 + h); r = 205 + f * 0.45; gg = 65 + f; b = 22; gl = [175, 85, 35]; }
          else if (h % 6 === 0) { r += 25; gg += 25; b += 30; }
          break;
        case TYPE.NEON: {
          const on = GL[i];
          if (on > 0) { r = 255; gg = 60 + on * 3; b = 200; gl = [255, 40, 190]; } else { a = 120; }
          break;
        }
        case TYPE.FIREFLY: {
          const blink = still ? h % 3 !== 0 : Math.sin(animTick * 0.1 + h) > 0.2;
          if (blink) { gl = [160, 255, 60]; } else { r = 70; gg = 90; b = 20; }
          break;
        }
        case TYPE.DIAMOND: if ((h + (still ? 0 : animTick)) % 25 === 0) { r = gg = b = 235; gl = [155, 205, 215]; } break;
        case TYPE.SINGULARITY: if (h % 5 === 0) { r = 150; gg = 60; b = 220; gl = [100, 30, 160]; } break;
        case TYPE.CLONER: { const p = still ? 0.5 : 0.5 + 0.5 * Math.sin(animTick * 0.12 + x * 0.3); r = 200 + p * 55; gg = 80 + p * 70; b = 190; gl = [160, 50, 130]; break; }
        case TYPE.GUNPOWDER: case TYPE.ASH: case TYPE.MUD: case TYPE.RUST: case TYPE.STONE: { const k = (h % 14) - 7; r += k; gg += k; b += k; break; }
        case TYPE.MOLTEN_METAL: gl = [255, 150, 30]; break;
        case TYPE.SALT: if (h % 3 === 0) { r = gg = b = 255; } break;
        case TYPE.HYDROGEN: if ((h + (still ? 0 : animTick)) % 50 === 0) gl = [90, 120, 160]; break;
        case TYPE.THERMITE: if (h % 4 === 0) { r = 230; gg = 120; b = 40; } break;
        case TYPE.FIREWORK: if (h % 3 === 0) { r = 255; gg = 230; b = 240; } break;
        case TYPE.ROCKET: r = 255; gg = 240; b = 160; gl = [255, 200, 80]; break;
        case TYPE.MAGNET: if ((x + y) % 2) { r = 60; gg = 90; b = 230; } break;
        case TYPE.MOLD: gg += (still ? 0 : 40 * Math.sin(animTick * 0.05 + h)); r += h % 20; gl = [10, 60, 20]; break;
        case TYPE.BOT: gl = [30, 200, 130]; break;
        case TYPE.HUNTER: gl = [255, 30, 50]; break;
      }

      if (t >= 50) {
        const o = extPixel(t, x, y, i, h, physics, still ? 0 : animTick);
        if (o) { if (o.c) { r = o.c[0]; gg = o.c[1]; b = o.c[2]; } if (o.g) gl = o.g; }
      }
      if (topFree && ELEMENTS[t].state !== 'gas' && ELEMENTS[t].state !== 'energy' && t !== TYPE.WATER) { r += 20; gg += 20; b += 20; }
      if (a < 255) { const k = a / 255; r = r * k + bg[0] * (1 - k); gg = gg * k + bg[1] * (1 - k); b = b * k + bg[2] * (1 - k); }
      [r, gg, b] = softenSaturation(r, gg, b);
      drawCell(x, y, [r, gg, b], gl, bg);
    }
  }

  ctx.putImageData(imgData, 0, 0);

  // Свечение применяется отдельным слоем: оно может быть мягким, но сами
  // частицы и их границы никогда не размываются.
  if (!thermalVision && preferences.glow > 0) {
    gctx.putImageData(glowData, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.filter = 'blur(2px)';
    ctx.globalAlpha = preferences.glow / 100 * 0.65;
    ctx.drawImage(glowCanvas, 0, 0);
    ctx.restore();
  }

  // Вспомогательные эффекты рисуются в логических координатах симуляции.
  ctx.save();
  ctx.scale(RENDER_SCALE, RENDER_SCALE);
  for (let i = beams.length - 1; i >= 0; i--) {
    const bm = beams[i];
    ctx.fillStyle = `rgba(255, ${80 + bm.ttl * 20}, 120, ${bm.ttl / 6})`;
    ctx.fillRect(bm.x, 1, 1, bm.y1 - 1);
    ctx.fillStyle = `rgba(255, 255, 255, ${bm.ttl / 8})`;
    ctx.fillRect(bm.x, bm.y1 - 1, 1, 2);
    if (--bm.ttl <= 0) beams.splice(i, 1);
  }

  if (floatingTexts.length) {
    ctx.save();
    ctx.font = 'bold 8px monospace';
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ctx.fillStyle = `rgba(0, 242, 254, ${Math.max(0, ft.alpha)})`;
      ctx.fillText(ft.text, Math.min(ft.x, W - 60), ft.y);
      ft.y -= 0.5; ft.alpha -= 0.025;
      if (--ft.life <= 0) floatingTexts.splice(i, 1);
    }
    ctx.restore();
  }

  app.renderOverlay?.(ctx, animTick);
  ctx.restore();
}
