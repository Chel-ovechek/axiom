// Пиксельный рендер со свечением и дополнительными визуальными слоями.
import { TYPE, ELEMENTS } from '../data/elements.js';
import { extPixel } from '../core/labPhysics.js';
import { app } from '../core/runtime.js';

export const canvas = document.getElementById('sim-canvas');
export const ctx = canvas.getContext('2d');
export const W = 160, H = 160;
const imgData = ctx.createImageData(W, H);
const pixelBuffer = new Uint32Array(imgData.data.buffer);
const glowCanvas = document.createElement('canvas');
glowCanvas.width = W; glowCanvas.height = H;
const gctx = glowCanvas.getContext('2d');
const glowData = gctx.createImageData(W, H);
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

export function render(physics, thermalVision = false) {
  animTick++;
  glowBuf.fill(0);
  const g = physics.grid, L = physics.life, GL = physics.glow;
  const pulse = Math.sin(animTick * 0.08);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x, t = g[i];

      if (thermalVision) {
        if (t === 0) pixelBuffer[i] = 0xFF050510;
        else if (t === TYPE.FIRE || t === TYPE.LAVA || t === TYPE.PLASMA || t === TYPE.EXPLOSION || t === TYPE.MOLTEN_METAL) pixelBuffer[i] = 0xFF2020FF;
        else if (t === TYPE.ICE || t === TYPE.SNOW) pixelBuffer[i] = 0xFFFF5020;
        else pixelBuffer[i] = 0xFF20AA50;
        continue;
      }

      const h = fastHash(x, y);
      if (t === 0) {
        // Глубокий космос: градиент и мерцающие звёзды
        let r = 7, gg = 6 + (y >> 5), b = 14 + (y >> 4);
        if (h >= 253) { const tw = 90 + 90 * Math.sin(animTick * 0.04 + h); r = gg = tw; b = tw + 40; }
        pixelBuffer[i] = (255 << 24) | (clamp(b) << 16) | (clamp(gg) << 8) | clamp(r);
        continue;
      }

      const c = COL[t];
      let r = c[0], gg = c[1], b = c[2], a = c[3];
      let gl = null;
      const topFree = y > 0 && g[i - W] === 0;
      const lit = L[i] > 0 && L[i] < 4;   // заряженный проводник

      switch (t) {
        case TYPE.SAND: { const k = (h % 30) - 15; r += k; gg += k; b += k; break; }
        case TYPE.WATER: case TYPE.BRINE: {
          const w = Math.sin(x * 0.2 + y * 0.1 + animTick * 0.08) * 14;
          r += w * 0.4; gg += w; b += w;
          if (topFree) { r += 50; gg += 50; b += 10; }
          if (lit) { r = 200; gg = 255; b = 255; gl = [0, 200, 255]; }
          break;
        }
        case TYPE.LAVA:
          if (h % 4 === 0) { r = 160; gg = 35; b = 10; }
          else { r = 255; gg = 80 + (h % 50); b = 10; gl = [255, 90, 10]; }
          break;
        case TYPE.ACID: if ((h + animTick) % 25 === 0) { r = 128; gg = 255; b = 160; } gl = [20, 120, 30]; break;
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
        case TYPE.PLASMA: r = 175 + Math.random() * 80; gg = 40; b = 255; gl = [200, 40, 255]; break;
        case TYPE.ANTIMATTER: if (Math.random() < 0.2) { r = 0; gg = 242; b = 254; } gl = [120, 120, 160]; break;
        case TYPE.FIRE: { const k = Math.min(1, L[i] / 28); r = 255; gg = 220 - k * 170 + Math.random() * 30; b = 40 - k * 40; gl = [255, 100, 15]; break; }
        case TYPE.SPARK: r = 255; gg = 245; b = 0; gl = [255, 230, 0]; break;
        case TYPE.EXPLOSION: r = 255; gg = 245; b = 190; gl = [255, 200, 60]; break;
        case TYPE.COAL:
          if (L[i] > 0) { const f = Math.random() * 90; r = 200 + f * 0.6; gg = 60 + f; b = 10; gl = [200, 60, 0]; }
          else if (h % 6 === 0) { r += 25; gg += 25; b += 30; }
          break;
        case TYPE.NEON: {
          const on = GL[i];
          if (on > 0) { r = 255; gg = 60 + on * 3; b = 200; gl = [255, 40, 190]; } else { a = 120; }
          break;
        }
        case TYPE.FIREFLY: {
          const blink = Math.sin(animTick * 0.1 + h) > 0.2;
          if (blink) { gl = [160, 255, 60]; } else { r = 70; gg = 90; b = 20; }
          break;
        }
        case TYPE.DIAMOND: if (Math.random() < 0.04) { r = gg = b = 255; gl = [180, 240, 255]; } break;
        case TYPE.SINGULARITY: if (h % 5 === 0) { r = 150; gg = 60; b = 220; gl = [100, 30, 160]; } break;
        case TYPE.CLONER: { const p = 0.5 + 0.5 * Math.sin(animTick * 0.12 + x * 0.3); r = 200 + p * 55; gg = 80 + p * 70; b = 190; gl = [160, 50, 130]; break; }
        case TYPE.GUNPOWDER: case TYPE.ASH: case TYPE.MUD: case TYPE.RUST: case TYPE.STONE: { const k = (h % 14) - 7; r += k; gg += k; b += k; break; }
        case TYPE.MOLTEN_METAL: gl = [255, 150, 30]; break;
        case TYPE.SALT: if (h % 3 === 0) { r = gg = b = 255; } break;
        case TYPE.HYDROGEN: if (Math.random() < 0.02) gl = [90, 120, 160]; break;
        case TYPE.THERMITE: if (h % 4 === 0) { r = 230; gg = 120; b = 40; } break;
        case TYPE.FIREWORK: if (h % 3 === 0) { r = 255; gg = 230; b = 240; } break;
        case TYPE.ROCKET: r = 255; gg = 240; b = 160; gl = [255, 200, 80]; break;
        case TYPE.MAGNET: if ((x + y) % 2) { r = 60; gg = 90; b = 230; } break;
        case TYPE.MOLD: gg += 40 * Math.sin(animTick * 0.05 + h); r += h % 20; gl = [10, 60, 20]; break;
        case TYPE.BOT: gl = [30, 200, 130]; break;
        case TYPE.HUNTER: gl = [255, 30, 50]; break;
      }

      if (t >= 50) { const o = extPixel(t, x, y, i, h, physics, animTick); if (o) { if (o.c) { r = o.c[0]; gg = o.c[1]; b = o.c[2]; } if (o.g) gl = o.g; } }
      if (topFree && ELEMENTS[t].state !== 'gas' && ELEMENTS[t].state !== 'energy' && t !== TYPE.WATER) { r += 20; gg += 20; b += 20; }
      if (a < 255) { const k = a / 255; r = r * k + 7 * (1 - k); gg = gg * k + 6 * (1 - k); b = b * k + 14 * (1 - k); }
      pixelBuffer[i] = (255 << 24) | (clamp(b) << 16) | (clamp(gg) << 8) | clamp(r);
      if (gl) glowBuf[i] = (255 << 24) | (gl[2] << 16) | (gl[1] << 8) | gl[0];
    }
  }

  ctx.putImageData(imgData, 0, 0);

  if (!thermalVision) {
    gctx.putImageData(glowData, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(2px)'; ctx.globalAlpha = 0.9;
    ctx.drawImage(glowCanvas, 0, 0);
    ctx.restore();
  }

  // Лучи лазера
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
}
