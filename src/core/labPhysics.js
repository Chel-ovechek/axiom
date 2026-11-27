// Дополнительная физика: реакции, электроника, порталы, биология и особые вещества.
import { TYPE, ELEMENTS } from '../data/elements.js';
import { REACTIONS } from '../data/reactions.js';
import { PhysicsEngine, CONDUCTORS, N4 } from './physics.js';
import { sfx } from '../audio/audio.js';

const T = TYPE;

  const RXM = new Array(4096).fill(null), HAS = new Uint8Array(64);
  REACTIONS.forEach(r => { RXM[(r.a << 6) | r.b] = r; RXM[(r.b << 6) | r.a] = r; HAS[r.a] = 1; HAS[r.b] = 1; });

  const FX = {
    sizzle: () => sfx.hiss(),
    feed: (p, ax, ay, bx, by) => { p.life[by * p.w + bx] = 255; },
    drunk: (p, ax, ay) => { const i = ay * p.w + ax; p.gene[i] = p.mutateGene(p.mutateGene(p.gene[i])); p.life[i] = Math.min(255, p.life[i] + 80); },
    aurora: (p, ax, ay) => {
      for (let i = 0; i < 16; i++) {
        const x = ax + ((Math.random() * 25) | 0) - 12, y = ay - ((Math.random() * 9) | 0) - 1;
        if (p.get(x, y) === 0) { p.set(x, y, T.NEON); p.glow[y * p.w + x] = 24; }
      }
    },
    bigboom: (p, ax, ay) => {
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++)
        if (dx * dx + dy * dy <= 64 && p.get(ax + dx, ay + dy) !== T.WALL && Math.random() < 0.6) p.set(ax + dx, ay + dy, T.EXPLOSION);
      p.reactorHeat += 60; sfx.explosion(); p.ev('onChallengeEvent', 'explosions', 3);
    }
  };

  const SAFE = new Set([T.COPPER, T.METAL, T.GOLD, T.DIODE, T.NEURON, T.BATTERY, T.LAMP, T.PORTAL, T.FAN]);
  // ---------- Расширенная физика ----------
  export class LabPhysics extends PhysicsEngine {
    constructor(w, h, ev) { super(w, h, ev); this.portals = []; }

    step() {
      super.step();
      if (this.tickN % 2 === 0) this.reactPass();
      if (this.tickN % 30 === 0) {
        this.portals.length = 0;
        for (let i = 0; i < this.grid.length; i++) if (this.grid[i] === T.PORTAL) this.portals.push(i);
      }
    }

    reactPass() {
      const w = this.w, g = this.grid;
      for (let y = 1; y < this.h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x, t = g[i];
        if (!HAS[t]) continue;
        for (let d = 0; d < 4; d++) {
          const nx = x + N4[d][0], ny = y + N4[d][1], n = g[ny * w + nx];
          if (!HAS[n]) continue;
          const r = RXM[(t << 6) | n];
          if (r && Math.random() < r.p) { this.applyRx(r, x, y, nx, ny, t); break; }
        }
      }
    }

    applyRx(r, x, y, nx, ny, t) {
      const aHere = t === r.a;
      const ax = aHere ? x : nx, ay = aHere ? y : ny, bx = aHere ? nx : x, by = aHere ? ny : y;
      if (r.ra !== null) this.set(ax, ay, r.ra, 0, true);
      if (r.rb !== null) this.set(bx, by, r.rb, 0, true);
      if (r.fx) FX[r.fx](this, ax, ay, bx, by);
      this.ev('onReact', r);
    }

    // Проводимость с диодом (только вправо) и нейроном-вентилем «И»
    handleConductor(x, y, idx) {
      const c = this.life[idx];
      if (c === 0) return;
      if (c === 1) {
        const tt = this.grid[idx], pr = tt === T.WATER ? 0.7 : tt === T.BRINE ? 0.95 : 1;
        if ((tt === T.WATER || tt === T.BRINE) && Math.random() < 0.08 && this.emptyAround(x, y)) { this.set(x, y, T.HYDROGEN, 0, true); return; }
        for (const [dx, dy] of N4) {
          const nx = x + dx, ny = y + dy, t = this.get(nx, ny);
          if (CONDUCTORS.has(t)) {
            if ((tt === T.DIODE || t === T.DIODE) && !(dx === 1 && dy === 0)) continue;
            if (t === T.NEURON) {
              const ni = ny * this.w + nx;
              if (this.glow[ni] > 0) { this.glow[ni] = 0; if (this.energize(nx, ny)) this.ev('onChallengeEvent', 'gate', 1); }
              else this.glow[ni] = 9;
            } else if (Math.random() < pr) this.energize(nx, ny);
          } else if (t === T.GUNPOWDER || t === T.NITRO || t === T.OIL) { if (Math.random() < 0.5) this.explode(nx, ny); }
          else if (t === T.NEON) this.lightNeon(nx, ny, true);
          else if (t === T.LAMP) this.glow[ny * this.w + nx] = 24;
        }
        sfx.spark();
      }
      this.life[idx] = c >= 6 ? 0 : c + 1;
    }

    // взрывы не уничтожают металлы и детали схем: контуры переживают хлопок
    handleExplosion(x, y, idx) {
      this.life[idx]++;
      this.reactorHeat += 0.8;
      if (this.life[idx] > 6) { this.set(x, y, T.FIRE); return; }
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy, t = this.get(nx, ny);
        if (t === T.WALL || t === T.EMPTY || t === T.AEROGEL || t === T.DIAMOND || t === T.EXPLOSION || t === T.TNT || SAFE.has(t)) continue;
        this.set(nx, ny, t === T.WATER ? T.STEAM : Math.random() < 0.4 ? T.FIRE : T.SMOKE);
      }
    }

    // водород: заряженный провод поджигает его редко (иначе электролизёр не накопит газ)
    handleHydrogen(x, y, gDir) {
      let boom = false;
      this.touchNeighbors(x, y, (nx, ny, t) => {
        if (t === T.FIRE || t === T.SPARK || t === T.PLASMA || t === T.LAVA || t === T.EXPLOSION) boom = true;
        else if (CONDUCTORS.has(t) && this.life[ny * this.w + nx] === 1 && Math.random() < 0.01) boom = true;
      });
      if (boom && Math.random() < 0.6) { this.explode(x, y); return; }
      const up = -gDir, dir = Math.random() < 0.5 ? -1 : 1;
      if (this.get(x, y + up) === T.EMPTY) this.swap(x, y, x, y + up);
      else if (this.get(x + dir, y + up) === T.EMPTY) this.swap(x, y, x + dir, y + up);
      else if (Math.random() < 0.5 && this.get(x + dir, y) === T.EMPTY) this.swap(x, y, x + dir, y);
    }

    handleExt(x, y, idx, type, gDir) {
      const w = this.w;
      switch (type) {
        case T.BATTERY:
          if (this.tickN % 100 === 0) for (const [dx, dy] of N4) this.energize(x + dx, y + dy);
          break;
        case T.SAPLING: {
          if (this.tickN % 12 !== x % 12) break;
          const up = -gDir, g = this.life[idx], below = this.get(x, y + gDir);
          if (g === 0 && !(below === T.MUD || below === T.SAND || below === T.PLANT || below === T.WOOD || below === T.STONE)) break;
          if (g >= 9 + ((x * 7) % 6) || this.get(x, y + up) !== T.EMPTY) {
            for (let dy = -1; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++)
              if (dx * dx + dy * dy <= 10 && this.get(x + dx, y + up * dy) === T.EMPTY) this.set(x + dx, y + up * dy, T.PLANT);
            this.set(x, y, T.WOOD);
            this.ev('onChallengeEvent', 'trees', 1);
            break;
          }
          this.set(x, y, T.WOOD);
          this.set(x, y + up, T.SAPLING, g + 1);
          this.updated[(y + up) * w + x] = 1;
          break;
        }
        case T.TNT: {
          let hot = false;
          this.touchNeighbors(x, y, (nx, ny, t) => {
            if (t === T.FIRE || t === T.SPARK || t === T.EXPLOSION || t === T.PLASMA || t === T.LAVA) hot = true;
            else if (CONDUCTORS.has(t) && this.life[ny * w + nx] === 1) hot = true;
          });
          if (!hot) break;
          for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++)
            if (dx * dx + dy * dy <= 25 && this.get(x + dx, y + dy) !== T.WALL && this.get(x + dx, y + dy) !== T.TNT && Math.random() < 0.55) this.set(x + dx, y + dy, T.EXPLOSION);
          this.explode(x, y); this.reactorHeat += 20;
          break;
        }
        case T.PORTAL: {
          if (this.portals.length < 2) break;
          for (const [dx, dy] of N4) {
            const nx = x + dx, ny = y + dy, t = this.get(nx, ny), st = ELEMENTS[t].state;
            if (t === T.EMPTY || t === T.WALL || t === T.PORTAL || st === 'solid' || Math.random() < 0.5) continue;
            const di = this.portals[(Math.random() * this.portals.length) | 0];
            if (di === idx) continue;
            const px = di % w, py = (di / w) | 0, nd = N4[(Math.random() * 4) | 0];
            if (this.get(px + nd[0], py + nd[1]) !== T.EMPTY) continue;
            const si = ny * w + nx, ti = (py + nd[1]) * w + px + nd[0];
            this.grid[ti] = this.grid[si]; this.life[ti] = this.life[si]; this.gene[ti] = this.gene[si]; this.glow[ti] = this.glow[si]; this.updated[ti] = 1;
            this.grid[si] = 0; this.life[si] = 0; this.gene[si] = 0; this.glow[si] = 0;
            this.ev('onChallengeEvent', 'portal_moves', 1);
            break;
          }
          break;
        }
        case T.FAN:
          for (let k = 0; k < 5; k++) {
            const tx = x + 1 + ((Math.random() * 14) | 0), ty = y + ((Math.random() * 3) | 0) - 1, t = this.get(tx, ty), st = ELEMENTS[t].state;
            if (t !== T.EMPTY && t !== T.WALL && (st === 'powder' || st === 'liquid' || st === 'gas' || st === 'energy' || st === 'bio') && this.get(tx + 1, ty) === T.EMPTY) this.swap(tx, ty, tx + 1, ty);
          }
          break;
      }
    }
  };

  // ---------- Внешний вид новых веществ (вызывается из main.render) ----------

  export function extPixel(t, x, y, i, h, physics, animTick) {
    const P = physics, lit = P.life[i] > 0 && P.life[i] < 4, gl = P.glow[i] > 0;
    switch (t) {
      case T.BATTERY: return P.tickN % 100 < 8 ? { c: [255, 255, 130], g: [255, 220, 60] } : ((x + y) % 2 ? { c: [170, 150, 40] } : null);
      case T.LAMP: return gl ? { c: [255, 250, 200], g: [255, 225, 110] } : null;
      case T.DIODE: return lit ? { c: [150, 255, 255], g: [0, 230, 255] } : (x % 3 === 0 ? { c: [235, 120, 190] } : null);
      case T.NEURON: return lit ? { c: [150, 255, 255], g: [0, 230, 255] } : gl ? { c: [255, 255, 255], g: [160, 120, 255] } : null;
      case T.CRYO: return h % 4 === 0 ? { c: [255, 255, 255] } : null;
      case T.SAPLING: return { c: [140, 230, 70], g: [40, 90, 20] };
      case T.ELIXIR: return { g: [150, 120, 30] };
      case T.PORTAL: { const s = 0.5 + 0.5 * Math.sin(animTick * 0.15 + x + y); return { c: [90 + s * 100, 40 + s * 60, 255], g: [120, 60, 255] }; }
      case T.FAN: return ((x + (animTick >> 1)) % 4 < 2) ? { c: [190, 200, 220] } : null;
      case T.TNT: return y % 4 === 0 ? { c: [255, 240, 230] } : null;
      case T.SUGAR: return h % 3 === 0 ? { c: [255, 255, 255] } : null;
      case T.ALCOHOL: return { g: [30, 60, 110] };
    }
    return null;
  }
