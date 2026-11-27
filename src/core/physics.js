import { TYPE, ELEMENTS } from '../data/elements.js';
import { sfx } from '../audio/audio.js';

// physics.js v2 - клеточный автомат: проводники с зарядом (как Wireworld), горение, новые вещества
export const CONDUCTORS = new Set([TYPE.COPPER, TYPE.METAL, TYPE.MERCURY, TYPE.WATER, TYPE.CRYSTAL, TYPE.BRINE, TYPE.GOLD]);
export const N4 = [[0, 1], [0, -1], [1, 0], [-1, 0]];
export const N8 = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]];

export class PhysicsEngine {
  constructor(w, h, events) {
    this.w = w; this.h = h; this.events = events;
    const n = w * h;
    this.grid = new Uint8Array(n);
    this.life = new Uint8Array(n);   // таймер / заряд проводника / память клонера
    this.glow = new Uint8Array(n);   // свечение неона
    this.gene = new Uint8Array(n);   // гены агентов: зрение<<4 | скорость
    this.stats = { plants: 0, bots: 0, hunters: 0, vis: 0, spd: 0 };
    this.tickN = 0;
    this.updated = new Uint8Array(n);
    this.gravityReversed = false;
    this.drainOpen = false;
    this.bottomPlate = 'off';
    this.reactorHeat = 22.0;
  }

  ev(name, ...a) { const f = this.events[name]; if (f) f(...a); }

  init() {
    this.grid.fill(0); this.life.fill(0); this.glow.fill(0); this.gene.fill(0);
    this.reactorHeat = 22.0;
    this.buildBorders();
  }

  buildBorders() {
    const mid = this.w / 2;
    for (let x = 0; x < this.w; x++) {
      this.set(x, 0, TYPE.WALL);
      const hole = this.drainOpen && x >= mid - 14 && x <= mid + 14;
      this.set(x, this.h - 1, hole ? TYPE.EMPTY : TYPE.WALL);
    }
    for (let y = 0; y < this.h; y++) { this.set(0, y, TYPE.WALL); this.set(this.w - 1, y, TYPE.WALL); }
  }

  get(x, y) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return TYPE.WALL;
    return this.grid[y * this.w + x];
  }

  set(x, y, type, lifeVal = 0, triggerText = false) {
    if (x < 0 || x >= this.w || y < 0 || y >= this.h) return;
    const idx = y * this.w + x;
    let gn = 0;
    if ((type === TYPE.BOT || type === TYPE.HUNTER) && !lifeVal) { lifeVal = 150; gn = 0x55; }
    this.grid[idx] = type; this.life[idx] = lifeVal; this.glow[idx] = 0; this.gene[idx] = gn;
    if (type !== TYPE.EMPTY && type !== TYPE.WALL) {
      this.ev('onDiscovery', type);
      if (triggerText && Math.random() < 0.28) this.ev('onFloatText', x, y, `+${ELEMENTS[type].name.toUpperCase()}!`);
    }
  }

  swap(x1, y1, x2, y2) {
    const a = y1 * this.w + x1, b = y2 * this.w + x2;
    let t = this.grid[a]; this.grid[a] = this.grid[b]; this.grid[b] = t;
    t = this.life[a]; this.life[a] = this.life[b]; this.life[b] = t;
    t = this.glow[a]; this.glow[a] = this.glow[b]; this.glow[b] = t;
    t = this.gene[a]; this.gene[a] = this.gene[b]; this.gene[b] = t;
    this.updated[b] = 1;
  }

  emptyAround(x, y) {
    const s = (Math.random() * 8) | 0;
    for (let i = 0; i < 8; i++) {
      const d = N8[(i + s) & 7];
      if (this.get(x + d[0], y + d[1]) === TYPE.EMPTY) return d;
    }
    return null;
  }

  explode(x, y) {
    this.set(x, y, TYPE.EXPLOSION, 0, true);
    sfx.explosion();
    this.ev('onChallengeEvent', 'explosions', 1);
  }

  energize(x, y) {
    const i = y * this.w + x;
    if (this.life[i] !== 0 || !CONDUCTORS.has(this.grid[i])) return false;
    this.life[i] = 1; this.updated[i] = 1;
    this.ev('onChallengeEvent', 'sparks', 1);
    return true;
  }

  // Вихрь: закручивает вещество по касательной вокруг курсора
  applyForce(cx, cy, radius) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx === 0 && dy === 0 || dx * dx + dy * dy > radius * radius) continue;
        const x = cx + dx, y = cy + dy, t = this.get(x, y);
        if (t === TYPE.EMPTY || t === TYPE.WALL || t === TYPE.SINGULARITY || t === TYPE.CLONER) continue;
        const tx = -Math.sign(dy), ty = Math.sign(dx);
        if (this.get(x + tx, y + ty) === TYPE.EMPTY) this.swap(x, y, x + tx, y + ty);
      }
    }
  }

  // Лазер: бьёт сверху вниз до первой преграды, возвращает y попадания
  laser(cx) {
    for (let y = 1; y < this.h - 1; y++) {
      const t = this.get(cx, y);
      if (t === TYPE.EMPTY) continue;
      if (t === TYPE.WALL) return y;
      const st = ELEMENTS[t].state;
      if (st === 'gas' || st === 'energy') continue;
      switch (t) {
        case TYPE.SAND: this.set(cx, y, TYPE.GLASS, 0, true); break;
        case TYPE.WATER: this.set(cx, y, TYPE.STEAM, 0, true); break;
        case TYPE.ICE: case TYPE.SNOW: this.set(cx, y, TYPE.WATER); break;
        case TYPE.STONE: this.set(cx, y, TYPE.LAVA, 0, true); break;
        case TYPE.WOOD: case TYPE.PLANT: this.set(cx, y, TYPE.FIRE); break;
        case TYPE.GUNPOWDER: case TYPE.NITRO: case TYPE.OIL: this.explode(cx, y); break;
        case TYPE.METAL: case TYPE.COPPER: case TYPE.MERCURY: case TYPE.CRYSTAL:
          this.energize(cx, y);
          if (t === TYPE.METAL && Math.random() < 0.25) this.set(cx, y, TYPE.MOLTEN_METAL, 0, true);
          break;
        case TYPE.URANIUM: { const d = this.emptyAround(cx, y); if (d) this.set(cx + d[0], y + d[1], TYPE.PLASMA, 0, true); break; }
        case TYPE.AEROGEL: case TYPE.DIAMOND: break;
        default: { const d = this.emptyAround(cx, y); if (d) this.set(cx + d[0], y + d[1], TYPE.SPARK, 0, true); }
      }
      return y;
    }
    return this.h - 2;
  }

  step() {
    this.tickN++;
    this._nb = this._nh = this._sv = this._ss = this._np = 0;
    this._stepCore();
    const nb = this._nb;
    this.stats = { plants: this._np, bots: nb, hunters: this._nh, vis: nb ? this._sv / nb : 0, spd: nb ? this._ss / nb : 0 };
  }

  _stepCore() {
    this.updated.fill(0);
    const gDir = this.gravityReversed ? -1 : 1;
    this.reactorHeat += (22 - this.reactorHeat) * 0.003;

    if (this.bottomPlate !== 'off') {
      const py = this.gravityReversed ? 1 : this.h - 2;
      for (let px = 1; px < this.w - 1; px++) {
        const pt = this.get(px, py);
        if (this.bottomPlate === 'heat') {
          this.reactorHeat = Math.min(3000, this.reactorHeat + 0.08);
          if (pt === TYPE.WATER) { this.set(px, py, TYPE.STEAM, 0, true); sfx.hiss(); }
          else if (pt === TYPE.ICE || pt === TYPE.SNOW) this.set(px, py, TYPE.WATER);
          else if (pt === TYPE.METAL && Math.random() < 0.04) this.set(px, py, TYPE.MOLTEN_METAL, 0, true);
          else if (pt === TYPE.EMPTY && Math.random() < 0.04) this.set(px, py, TYPE.FIRE);
        } else {
          this.reactorHeat = Math.max(-50, this.reactorHeat - 0.12);
          if (pt === TYPE.WATER) { this.set(px, py, TYPE.ICE, 0, true); this.ev('onChallengeEvent', 'freeze_water', 1); }
          else if (pt === TYPE.FIRE) this.set(px, py, TYPE.SMOKE);
          else if (pt === TYPE.MOLTEN_METAL) this.set(px, py, TYPE.METAL, 0, true);
          else if (pt === TYPE.STEAM) this.set(px, py, TYPE.SNOW, 0, true);
        }
      }
    }
    if (this.reactorHeat > 3000) this.reactorHeat = 3000;

    const yStart = this.gravityReversed ? 1 : this.h - 2;
    const yEnd = this.gravityReversed ? this.h - 1 : 0;
    const yStep = this.gravityReversed ? 1 : -1;
    const mid = this.w / 2;

    for (let y = yStart; y !== yEnd; y += yStep) {
      const xStart = Math.random() < 0.5 ? 1 : this.w - 2;
      const xDelta = xStart === 1 ? 1 : -1;
      for (let c = 0; c < this.w - 2; c++) {
        const x = xStart + c * xDelta;
        const idx = y * this.w + x;
        const type = this.grid[idx];
        if (type === TYPE.EMPTY || type === TYPE.WALL || this.updated[idx]) continue;

        if (this.drainOpen && y >= this.h - 2 && x >= mid - 14 && x <= mid + 14) {
          this.set(x, y, TYPE.EMPTY);
          this.ev('onRecycle', type);
          continue;
        }
        if (this.glow[idx] > 0) this.glow[idx]--;
        if (CONDUCTORS.has(type)) this.handleConductor(x, y, idx);

        if (type === TYPE.ANTIMATTER) {
          let hit = false;
          this.touchNeighbors(x, y, (nx, ny, nt) => {
            if (nt !== TYPE.EMPTY && nt !== TYPE.WALL && nt !== TYPE.ANTIMATTER) { this.set(nx, ny, TYPE.EXPLOSION, 0, true); hit = true; }
          });
          if (hit) {
            this.set(x, y, TYPE.SPARK);
            sfx.explosion();
            this.ev('onChallengeEvent', 'annihilation', 1);
            continue;
          }
        }

        if (type === TYPE.SINGULARITY) { this.handleSingularity(x, y); continue; }

        const st = ELEMENTS[type].state;
        if (st === 'powder') {
          if (this.powderReactions(x, y, idx, type)) continue;
          this.handlePowder(x, y, type, gDir);
        } else if (st === 'liquid') {
          this.handleLiquid(x, y, type, gDir);
        } else {
          switch (type) {
            case TYPE.FIRE: this.handleFire(x, y, idx); break;
            case TYPE.STEAM: case TYPE.SMOKE: this.handleGas(x, y, idx, gDir); break;
            case TYPE.NEON: this.handleNeon(x, y, idx, gDir); break;
            case TYPE.FIREFLY: this.handleFirefly(x, y); break;
            case TYPE.SPARK: this.handleSpark(x, y, idx); break;
            case TYPE.PLASMA: this.handlePlasma(x, y, idx); break;
            case TYPE.EXPLOSION: this.handleExplosion(x, y, idx); break;
            case TYPE.PLANT: case TYPE.WOOD: this.handleWoodPlant(x, y, type); break;
            case TYPE.STONE:
              this.touchNeighbors(x, y, (nx, ny, t) => {
                if ((t === TYPE.FIRE || t === TYPE.LAVA) && Math.random() < 0.015) this.set(x, y, TYPE.LAVA, 0, true);
              });
              break;
            case TYPE.ICE:
              this.touchNeighbors(x, y, (nx, ny, t) => {
                if (t === TYPE.STEAM && Math.random() < 0.05) this.set(nx, ny, TYPE.SNOW, 0, true);
              });
              if (this.reactorHeat > 60 && Math.random() < 0.004) this.set(x, y, TYPE.WATER);
              break;
            case TYPE.METAL: case TYPE.COPPER:
              this.touchNeighbors(x, y, (nx, ny, t) => {
                if (type === TYPE.METAL && t === TYPE.WATER && Math.random() < 0.004) this.set(x, y, TYPE.RUST, 0, true);
                else if (t === TYPE.LAVA && Math.random() < 0.02) this.set(x, y, TYPE.MOLTEN_METAL, 0, true);
              });
              break;
            case TYPE.URANIUM: this.handleUranium(x, y); break;
            case TYPE.CRYSTAL:
              this.touchNeighbors(x, y, (nx, ny, t) => {
                if (t === TYPE.ACID && Math.random() < 0.03) this.set(nx, ny, TYPE.CRYSTAL, 0, true);
              });
              break;
            case TYPE.CLONER: this.handleCloner(x, y, idx); break;
            case TYPE.HYDROGEN: this.handleHydrogen(x, y, gDir); break;
            case TYPE.ROCKET: this.handleRocket(x, y, idx); break;
            case TYPE.MAGNET: this.handleMagnet(x, y); break;
            case TYPE.MOLD: this.handleMold(x, y); break;
            case TYPE.BOT: case TYPE.HUNTER: this.handleAgent(x, y, idx, type); break;
            default: if (this.handleExt) this.handleExt(x, y, idx, type, gDir); break;
          }
        }
      }
    }
  }

  // --- Проводимость: импульс идёт 1 клетка/тик, затем 5 тиков "перезарядки" ---
  handleConductor(x, y, idx) {
    const c = this.life[idx];
    if (c === 0) return;
    if (c === 1) {
      const tt = this.grid[idx];
      const pr = tt === TYPE.WATER ? 0.7 : tt === TYPE.BRINE ? 0.95 : 1;
      if ((tt === TYPE.WATER || tt === TYPE.BRINE) && Math.random() < 0.08 && this.emptyAround(x, y)) { this.set(x, y, TYPE.HYDROGEN, 0, true); return; }  // электролиз
      for (const [dx, dy] of N4) {
        const nx = x + dx, ny = y + dy, t = this.get(nx, ny);
        if (CONDUCTORS.has(t)) { if (Math.random() < pr) this.energize(nx, ny); }
        else if (t === TYPE.GUNPOWDER || t === TYPE.NITRO || t === TYPE.OIL) { if (Math.random() < 0.5) this.explode(nx, ny); }
        else if (t === TYPE.NEON) this.lightNeon(nx, ny, true);
      }
      sfx.spark();
    }
    this.life[idx] = c >= 6 ? 0 : c + 1;
  }

  lightNeon(x, y, fromWire) {
    const i = y * this.w + x;
    if (this.glow[i] === 0 && fromWire) this.ev('onChallengeEvent', 'neon_lit', 1);
    this.glow[i] = 20;
  }

  handleNeon(x, y, idx, gDir) {
    const g = this.glow[idx];
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t === TYPE.NEON && this.glow[ny * this.w + nx] > g + 2 && this.glow[idx] < 18) this.glow[idx] = this.glow[ny * this.w + nx] - 1;
    });
    if (Math.random() < 0.3) {
      const d = N8[(Math.random() * 8) | 0];
      if (this.get(x + d[0], y + d[1]) === TYPE.EMPTY) this.swap(x, y, x + d[0], y + d[1]);
    }
  }

  handleFirefly(x, y) {
    let doom = false;
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t === TYPE.FIRE || t === TYPE.LAVA || t === TYPE.ACID || t === TYPE.PLASMA || t === TYPE.EXPLOSION) doom = true;
    });
    if (doom) { this.set(x, y, TYPE.SMOKE); return; }
    if (Math.random() < 0.6) {
      const d = N8[(Math.random() * 8) | 0];
      if (this.get(x + d[0], y + d[1]) === TYPE.EMPTY) this.swap(x, y, x + d[0], y + d[1]);
    }
  }

  handleCloner(x, y, idx) {
    let stored = this.life[idx];
    if (!stored) {
      this.touchNeighbors(x, y, (nx, ny, t) => {
        if (!stored && t !== TYPE.EMPTY && t !== TYPE.WALL && t !== TYPE.CLONER) stored = t;
      });
      this.life[idx] = stored;
    } else if (Math.random() < 0.25) {
      const [dx, dy] = N4[(Math.random() * 4) | 0];
      if (this.get(x + dx, y + dy) === TYPE.EMPTY) {
        this.set(x + dx, y + dy, stored);
        this.ev('onChallengeEvent', 'cloned', 1);
      }
    }
  }

  handleSingularity(x, y) {
    const r = 5;
    for (let sy = -r; sy <= r; sy++) {
      for (let sx = -r; sx <= r; sx++) {
        if (sx === 0 && sy === 0) continue;
        const tx = x + sx, ty = y + sy, t = this.get(tx, ty);
        if (t === TYPE.EMPTY || t === TYPE.WALL || t === TYPE.SINGULARITY) continue;
        if (Math.hypot(sx, sy) <= 2.2) this.set(tx, ty, TYPE.EMPTY);
        else if (Math.random() < 0.15) {
          const stX = sx > 0 ? -1 : sx < 0 ? 1 : 0, stY = sy > 0 ? -1 : sy < 0 ? 1 : 0;
          if (this.get(tx + stX, ty + stY) === TYPE.EMPTY) this.swap(tx, ty, tx + stX, ty + stY);
        }
      }
    }
  }

  handleUranium(x, y) {
    this.reactorHeat += 0.04;
    let trigger = false;
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t === TYPE.WATER) { if (Math.random() < 0.5) { this.set(nx, ny, TYPE.STEAM, 0, true); sfx.hiss(); } }
      else if (t === TYPE.ICE || t === TYPE.SNOW) this.set(nx, ny, TYPE.WATER);
      else if (t === TYPE.SPARK || t === TYPE.PLASMA) trigger = true;
      else if (CONDUCTORS.has(t) && t !== TYPE.WATER) { const l = this.life[ny * this.w + nx]; if (l === 1 || l === 2) trigger = true; }
    });
    if (trigger && Math.random() < 0.3) {
      const d = this.emptyAround(x, y);
      if (d) { this.set(x + d[0], y + d[1], TYPE.PLASMA, 0, true); sfx.laser(); }
    }
  }

  powderReactions(x, y, idx, type) {
    const R = Math.random();
    switch (type) {
      case TYPE.SAND:
        if (R < 0.12 && this.touch(x, y, TYPE.WATER, () => this.set(x, y, TYPE.MUD, 0, true))) return true;
        break;
      case TYPE.MUD:
        if (R < 0.008 && this.touch(x, y, TYPE.WATER, () => this.set(x, y, TYPE.SPORE, 0, true))) return true;
        break;
      case TYPE.SPORE:
        if (R < 0.03 && this.touch(x, y, TYPE.WATER, (nx, ny) => { this.set(x, y, TYPE.ACID, 0, true); this.set(nx, ny, TYPE.SMOKE); sfx.hiss(); })) return true;
        if (R < 0.01 && this.touch(x, y, TYPE.PLANT, () => this.set(x, y, TYPE.FIREFLY, 0, true))) return true;
        if (R < 0.02 && this.touch(x, y, TYPE.WOOD, () => this.set(x, y, TYPE.MOLD, 0, true))) return true;
        break;
      case TYPE.ASH:
        if (R < 0.3 && this.hasNear(x, y, TYPE.SAND) && this.hasNear(x, y, TYPE.FIRE)) { this.set(x, y, TYPE.GUNPOWDER, 0, true); return true; }
        break;
      case TYPE.SALT:
        if (R < 0.1 && this.touch(x, y, TYPE.WATER, (nx, ny) => { this.set(nx, ny, TYPE.BRINE, 0, true); this.set(x, y, TYPE.EMPTY); })) return true;
        break;
      case TYPE.RUST:
        if (R < 0.03 && this.hasNear(x, y, TYPE.ASH)) { this.set(x, y, TYPE.THERMITE, 0, true); return true; }
        break;
      case TYPE.GUNPOWDER:
        if (R < 0.03 && this.hasNear(x, y, TYPE.NEON)) { this.set(x, y, TYPE.FIREWORK, 0, true); return true; }
        break;
      case TYPE.FIREWORK:
        if (R < 0.4 && (this.hasNear(x, y, TYPE.FIRE) || this.hasNear(x, y, TYPE.SPARK))) { this.set(x, y, TYPE.ROCKET, 0, true); return true; }
        break;
      case TYPE.THERMITE:
        if (R < 0.5 && (this.hasNear(x, y, TYPE.FIRE) || this.hasNear(x, y, TYPE.SPARK) || this.hasNear(x, y, TYPE.LAVA))) {
          this.reactorHeat += 4;
          this.set(x, y, TYPE.MOLTEN_METAL, 0, true);
          this.touchNeighbors(x, y, (nx, ny, t) => {
            if (Math.random() > 0.4) return;
            if (t === TYPE.EMPTY) this.set(nx, ny, TYPE.FIRE);
            else if (t === TYPE.STONE || t === TYPE.GLASS) this.set(nx, ny, TYPE.LAVA);
            else if (t === TYPE.SAND) this.set(nx, ny, TYPE.GLASS);
            else if (t === TYPE.METAL) this.set(nx, ny, TYPE.MOLTEN_METAL);
          });
          sfx.hiss(); return true;
        }
        break;
      case TYPE.SNOW:
        if (this.hasNear(x, y, TYPE.FIRE) || this.hasNear(x, y, TYPE.LAVA) || this.hasNear(x, y, TYPE.PLASMA) || this.hasNear(x, y, TYPE.URANIUM)
          || (this.reactorHeat > 30 && R < 0.004)) { this.set(x, y, TYPE.WATER); return true; }
        break;
      case TYPE.COAL: {
        const burning = this.life[idx] > 0;
        if (!burning) {
          if (this.hasNear(x, y, TYPE.FIRE) && R < 0.1) this.life[idx] = 1;
          else if (R < 0.01 && this.hasNear(x, y, TYPE.LAVA)) {
            let n = 0; this.touchNeighbors(x, y, (a, b, t) => { if (t !== TYPE.EMPTY && t !== TYPE.STEAM && t !== TYPE.SMOKE) n++; });
            if (n >= 7) { this.set(x, y, TYPE.DIAMOND, 0, true); return true; }
          }
        } else {
          this.life[idx]++;
          this.reactorHeat += 0.02;
          if (R < 0.08) { const d = this.emptyAround(x, y); if (d) this.set(x + d[0], y + d[1], TYPE.FIRE); }
          if (this.hasNear(x, y, TYPE.WATER)) { this.life[idx] = 0; }
          else if (this.life[idx] > 220) { this.set(x, y, TYPE.ASH, 0, true); return true; }
        }
        break;
      }
    }
    return false;
  }

  handlePowder(x, y, type, gDir) {
    const dens = ELEMENTS[type].density;
    const can = (t) => t === TYPE.EMPTY || (ELEMENTS[t].state === 'liquid' && dens > ELEMENTS[t].density);
    if (can(this.get(x, y + gDir))) { this.swap(x, y, x, y + gDir); return; }
    const dir = Math.random() < 0.5 ? -1 : 1;
    if (can(this.get(x + dir, y + gDir))) this.swap(x, y, x + dir, y + gDir);
    else if (can(this.get(x - dir, y + gDir))) this.swap(x, y, x - dir, y + gDir);
  }

  handleLiquid(x, y, type, gDir) {
    switch (type) {
      case TYPE.ACID: {
        if (this.touch(x, y, TYPE.OIL, (nx, ny) => { this.set(x, y, TYPE.NITRO, 0, true); this.set(nx, ny, TYPE.SMOKE); sfx.hiss(); })) return;
        for (const tg of [TYPE.STONE, TYPE.PLANT, TYPE.WOOD, TYPE.SAND, TYPE.RUST, TYPE.MUD, TYPE.METAL, TYPE.COPPER, TYPE.ICE, TYPE.COAL]) {
          if (this.touch(x, y, tg, (nx, ny) => { this.set(nx, ny, tg === TYPE.STONE && Math.random() < 0.25 ? TYPE.SALT : TYPE.SMOKE, 0, true); this.set(x, y, TYPE.EMPTY); sfx.hiss(); })) return;
        }
        break;
      }
      case TYPE.MOLTEN_METAL:
        if (this.touch(x, y, TYPE.WATER, (nx, ny) => { this.set(x, y, TYPE.METAL, 0, true); this.set(nx, ny, TYPE.STEAM); sfx.hiss(); })) return;
        break;
      case TYPE.LAVA:
        this.reactorHeat += 0.04;
        if (this.touch(x, y, TYPE.WATER, (nx, ny) => { this.set(x, y, TYPE.STONE, 0, true); this.set(nx, ny, TYPE.STEAM); sfx.hiss(); })) return;
        if (this.touch(x, y, TYPE.SAND, () => this.set(x, y, TYPE.METAL, 0, true))) return;
        this.touchNeighbors(x, y, (nx, ny, t) => {
          if ((t === TYPE.WOOD || t === TYPE.PLANT || t === TYPE.OIL) && Math.random() < 0.04) this.set(nx, ny, TYPE.FIRE);
          else if ((t === TYPE.GUNPOWDER || t === TYPE.NITRO) && Math.random() < 0.5) this.explode(nx, ny);
          else if (t === TYPE.ICE || t === TYPE.SNOW) this.set(nx, ny, TYPE.WATER);
        });
        break;
      case TYPE.WATER:
        if (this.reactorHeat < 5 && Math.random() < 0.02 && this.hasNear(x, y, TYPE.ICE)) {
          this.set(x, y, TYPE.ICE, 0, true); this.ev('onChallengeEvent', 'freeze_water', 1); return;
        }
        break;
      case TYPE.MERCURY:
        if (Math.random() < 0.2 && this.hasNear(x, y, TYPE.PLASMA)) { this.set(x, y, TYPE.GOLD, 0, true); return; }
        break;
      case TYPE.NITRO:
        if (Math.random() < 0.02 && this.get(x, y + gDir) === TYPE.WALL) { this.explode(x, y); return; }
        break;
    }
    const dens = ELEMENTS[type].density;
    const below = this.get(x, y + gDir);
    if (below === TYPE.EMPTY || (ELEMENTS[below].state === 'liquid' && dens > ELEMENTS[below].density)) { this.swap(x, y, x, y + gDir); return; }
    const dir = Math.random() < 0.5 ? -1 : 1;
    if (this.get(x + dir, y + gDir) === TYPE.EMPTY) this.swap(x, y, x + dir, y + gDir);
    else if (this.get(x - dir, y + gDir) === TYPE.EMPTY) this.swap(x, y, x - dir, y + gDir);
    else if (this.get(x + dir, y) === TYPE.EMPTY) this.swap(x, y, x + dir, y);
    else if (this.get(x - dir, y) === TYPE.EMPTY) this.swap(x, y, x - dir, y);
  }

  handleFire(x, y, idx) {
    this.life[idx]++;
    if (this.life[idx] > 20 + Math.random() * 10) { this.set(x, y, Math.random() < 0.2 ? TYPE.SMOKE : TYPE.EMPTY); return; }
    let out = false;
    this.touchNeighbors(x, y, (nx, ny, t) => {
      switch (t) {
        case TYPE.WATER: if (!out) { this.set(nx, ny, TYPE.STEAM, 0, true); out = true; sfx.hiss(); } break;
        case TYPE.PLANT: case TYPE.WOOD:
          if (Math.random() < (t === TYPE.PLANT ? 0.2 : 0.1)) this.set(nx, ny, Math.random() < 0.55 ? TYPE.FIRE : TYPE.ASH, 0, true);
          break;
        case TYPE.SAND: if (Math.random() < 0.09) this.set(nx, ny, TYPE.GLASS, 0, true); break;
        case TYPE.MUD: if (Math.random() < 0.09) this.set(nx, ny, TYPE.STONE, 0, true); break;
        case TYPE.OIL: if (Math.random() < 0.3) this.set(nx, ny, TYPE.FIRE); break;
        case TYPE.GUNPOWDER: case TYPE.NITRO: case TYPE.HYDROGEN: this.explode(nx, ny); break;
        case TYPE.BRINE: if (!out) { this.set(nx, ny, Math.random() < 0.5 ? TYPE.SALT : TYPE.STEAM, 0, true); out = true; sfx.hiss(); } break;
        case TYPE.ICE: case TYPE.SNOW: this.set(nx, ny, TYPE.WATER); break;
        case TYPE.METAL: case TYPE.COPPER: if (Math.random() < 0.4) this.energize(nx, ny); break;
      }
    });
    if (out) { this.set(x, y, TYPE.EMPTY); return; }
    const up = y - 1, dir = Math.random() < 0.5 ? -1 : 1;
    if (this.get(x, up) === TYPE.EMPTY) this.swap(x, y, x, up);
    else if (this.get(x + dir, up) === TYPE.EMPTY) this.swap(x, y, x + dir, up);
  }

  handleGas(x, y, idx, gDir) {
    this.life[idx]++;
    const type = this.grid[idx], upY = y - gDir;
    if (this.life[idx] > 140 || (type === TYPE.STEAM && this.get(x, upY) === TYPE.WALL && Math.random() < 0.02)) {
      this.set(x, y, type === TYPE.STEAM && Math.random() < 0.4 ? TYPE.WATER : TYPE.EMPTY);
      return;
    }
    const dir = Math.random() < 0.5 ? -1 : 1;
    if (this.get(x, upY) === TYPE.EMPTY) this.swap(x, y, x, upY);
    else if (this.get(x + dir, upY) === TYPE.EMPTY) this.swap(x, y, x + dir, upY);
    else if (this.get(x + dir, y) === TYPE.EMPTY) this.swap(x, y, x + dir, y);
  }

  handleSpark(x, y, idx) {
    if (++this.life[idx] > 3) { this.set(x, y, TYPE.EMPTY); return; }
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (CONDUCTORS.has(t)) this.energize(nx, ny);
      else if (t === TYPE.GUNPOWDER || t === TYPE.OIL || t === TYPE.NITRO) this.explode(nx, ny);
      else if (t === TYPE.NEON) this.lightNeon(nx, ny, false);
    });
  }

  handlePlasma(x, y, idx) {
    if (++this.life[idx] > 18) { this.set(x, y, Math.random() < 0.18 ? TYPE.NEON : TYPE.FIRE, 0, true); return; }
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t !== TYPE.EMPTY && t !== TYPE.WALL && t !== TYPE.PLASMA && t !== TYPE.AEROGEL && t !== TYPE.DIAMOND && t !== TYPE.NEON && t !== TYPE.MERCURY && t !== TYPE.GOLD) {
        if (Math.random() < 0.35) this.set(nx, ny, TYPE.FIRE);
      }
    });
    if (Math.random() < 0.4) {
      const d = N8[(Math.random() * 8) | 0];
      if (this.get(x + d[0], y + d[1]) === TYPE.EMPTY) this.swap(x, y, x + d[0], y + d[1]);
    }
  }

  handleExplosion(x, y, idx) {
    this.life[idx]++;
    this.reactorHeat += 0.8;
    if (this.life[idx] > 6) { this.set(x, y, TYPE.FIRE); return; }
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx, ny = y + dy, t = this.get(nx, ny);
        if (t === TYPE.WALL || t === TYPE.EMPTY || t === TYPE.AEROGEL || t === TYPE.DIAMOND || t === TYPE.EXPLOSION) continue;
        this.set(nx, ny, t === TYPE.WATER ? TYPE.STEAM : Math.random() < 0.4 ? TYPE.FIRE : TYPE.SMOKE);
      }
    }
  }

  handleWoodPlant(x, y, type) {
    if (type === TYPE.PLANT) {
      this._np++;
      // флора медленно разрастается на твёрдой опоре (до лимита), чтобы экосистема могла жить
      if (Math.random() < 0.01 && this.stats.plants < 500 && this.reactorHeat < 150) {
        const d = this.emptyAround(x, y);
        if (d) {
          const nx = x + d[0], ny = y + d[1], sup = this.get(nx, ny + (this.gravityReversed ? -1 : 1)), ss = ELEMENTS[sup].state;
          if (ss === 'solid' || ss === 'powder') this.set(nx, ny, TYPE.PLANT);
        }
      }
    }
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (type === TYPE.PLANT) {
        if (t === TYPE.WATER && Math.random() < 0.06) this.set(nx, ny, TYPE.PLANT);
        else if (t === TYPE.MUD && Math.random() < 0.003) { const d = this.emptyAround(x, y); if (d) this.set(x + d[0], y + d[1], TYPE.PLANT); }
        else if ((t === TYPE.SPARK || (CONDUCTORS.has(t) && t !== TYPE.WATER && t !== TYPE.BRINE && this.life[ny * this.w + nx] === 1)) && Math.random() < 0.15) this.set(x, y, TYPE.BOT, 0, true);
      } else if (t === TYPE.LAVA && Math.random() < 0.06) this.set(x, y, TYPE.COAL, 0, true);
    });
    if (type === TYPE.PLANT && Math.random() < 0.004 && this.hasNear(x, y, TYPE.MUD) && !this.emptyAround(x, y)) this.set(x, y, TYPE.OIL, 0, true);
  }

  // ---------- ИИ-агенты: Нанобот (травоядный) и Хищник-дрон ----------
  mutateGene(g) {
    let v = g >> 4, s = g & 15;
    if (Math.random() < 0.35) v = Math.max(0, Math.min(10, v + (Math.random() < 0.5 ? -1 : 1)));
    if (Math.random() < 0.35) s = Math.max(0, Math.min(10, s + (Math.random() < 0.5 ? -1 : 1)));
    return (v << 4) | s;
  }

  // Агент парит как дрон: ищет цель в радиусе зрения, иначе патрулирует; обходит препятствия
  handleAgent(x, y, idx, type) {
    const hunter = type === TYPE.HUNTER;
    const gene = this.gene[idx];
    const vis = 2 + Math.min(10, gene >> 4), spd = gene & 15;
    if (hunter) this._nh++; else { this._nb++; this._sv += gene >> 4; this._ss += spd; }
    let e = this.life[idx];

    let doom = false, mutate = false;
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t === TYPE.FIRE || t === TYPE.LAVA || t === TYPE.ACID || t === TYPE.EXPLOSION || t === TYPE.MOLTEN_METAL) doom = true;
      else if (t === TYPE.PLASMA) { if (!hunter && Math.random() < 0.3) mutate = true; else doom = true; }
    });
    if (mutate) { this.set(x, y, TYPE.HUNTER, e, true); this.gene[idx] = gene; return; }
    if (doom) { this.set(x, y, TYPE.SMOKE); return; }

    if (this.tickN % 8 === 0) e -= 1 + ((gene >> 4) >> 3) + (spd >> 3) + (hunter ? 2 : 0);   // умные и быстрые едят больше
    if (e <= 0) { this.set(x, y, hunter ? TYPE.SMOKE : TYPE.ASH); return; }

    const period = Math.max(1, 6 - (spd >> 1)) + (hunter ? 1 : 0);
    if ((this.tickN + x + y) % period !== 0) { this.life[idx] = e; return; }

    // размножение: нужна энергия, место и достаточно еды вокруг экосистемы
    const pop = hunter ? this.stats.hunters : this.stats.bots;
    const foodOk = hunter ? this.stats.bots > pop * 3 : this.stats.plants > pop * 6;
    if (foodOk && e > (hunter ? 200 : 190) && pop < (hunter ? 30 : 120)) {
      let crowd = 0;
      for (let cy = -4; cy <= 4; cy++) for (let cx = -4; cx <= 4; cx++) if (this.get(x + cx, y + cy) === type) crowd++;
      const d = crowd > (hunter ? 3 : 6) ? null : this.emptyAround(x, y);
      if (d) {
        const nx = x + d[0], ny = y + d[1], ni = ny * this.w + nx, cost = hunter ? 110 : 90;
        this.set(nx, ny, type, cost);
        this.gene[ni] = this.mutateGene(gene); this.updated[ni] = 1;
        e -= cost;
        this.ev('onChallengeEvent', 'births', 1);
      }
    }

    // поиск ближайшей еды в радиусе зрения
    const food = hunter ? TYPE.BOT : TYPE.PLANT;
    let bx = 0, by = 0, bd = 1e9;
    for (let dy = -vis; dy <= vis; dy++) for (let dx = -vis; dx <= vis; dx++) {
      if (this.get(x + dx, y + dy) !== food) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; bx = dx; by = dy; }
    }
    const full = hunter ? 170 : 215;
    if (bd <= 2 && e < full) {   // сытый не ест
      this.set(x + bx, y + by, TYPE.EMPTY);
      this.life[idx] = Math.min(255, e + (hunter ? 70 : 45));
      return;
    }
    this.life[idx] = e;

    // курс: к цели или патруль (смена раз в ~1 сек); при препятствии пробуем обходные варианты
    let mx, my;
    if (bd < 1e9 && e < full) { mx = Math.sign(bx); my = Math.sign(by); }
    else { const hd = N8[(((this.tickN >> 6) + (gene & 3) + (y >> 3) + (x >> 4)) & 7)]; mx = hd[0]; my = hd[1]; }
    if (Math.random() < 0.06) { const r = N8[(Math.random() * 8) | 0]; mx = r[0]; my = r[1]; }
    const pass = (t) => t === type || t === TYPE.EMPTY || t === TYPE.STEAM || t === TYPE.SMOKE || ELEMENTS[t].state === 'liquid';
    const tries = [[mx, my], [mx, 0], [0, my], [my, mx], [-my, -mx], [-mx, 0], [0, -my]];
    for (const [tx, ty] of tries) {
      if ((tx || ty) && pass(this.get(x + tx, y + ty))) { this.swap(x, y, x + tx, y + ty); return; }
    }
  }

  handleHydrogen(x, y, gDir) {
    let boom = false;
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t === TYPE.FIRE || t === TYPE.SPARK || t === TYPE.PLASMA || t === TYPE.LAVA || t === TYPE.EXPLOSION) boom = true;
      else if (CONDUCTORS.has(t) && this.life[ny * this.w + nx] === 1 && Math.random() < 0.1) boom = true;
    });
    if (boom && Math.random() < 0.6) { this.explode(x, y); return; }
    const up = -gDir, dir = Math.random() < 0.5 ? -1 : 1;
    if (this.get(x, y + up) === TYPE.EMPTY) this.swap(x, y, x, y + up);
    else if (this.get(x + dir, y + up) === TYPE.EMPTY) this.swap(x, y, x + dir, y + up);
    else if (Math.random() < 0.5 && this.get(x + dir, y) === TYPE.EMPTY) this.swap(x, y, x + dir, y);
  }

  handleRocket(x, y, idx) {
    const fuel = ++this.life[idx];
    const up = this.gravityReversed ? 1 : -1;
    const dx = Math.random() < 0.2 ? (Math.random() < 0.5 ? -1 : 1) : 0;
    if (fuel > 30 + (x % 9)) { this.burst(x, y); return; }
    if (this.get(x + dx, y + up) === TYPE.EMPTY) {
      this.swap(x, y, x + dx, y + up);
      this.set(x, y, Math.random() < 0.6 ? TYPE.SPARK : TYPE.EMPTY);
    } else this.burst(x, y);
  }

  burst(x, y) {
    this.set(x, y, TYPE.EMPTY);
    const kinds = [TYPE.SPARK, TYPE.PLASMA, TYPE.NEON, TYPE.FIRE, TYPE.SPARK];
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * 6.283, r = 2 + Math.random() * 4;
      const nx = Math.round(x + Math.cos(a) * r), ny = Math.round(y + Math.sin(a) * r);
      if (this.get(nx, ny) !== TYPE.EMPTY) continue;
      let k = kinds[(Math.random() * 5) | 0];
      if (k === TYPE.PLASMA && !ELEMENTS[TYPE.PLASMA].unlocked) k = TYPE.SPARK;
      this.set(nx, ny, k);
      if (k === TYPE.NEON) this.glow[ny * this.w + nx] = 20;
    }
    sfx.explosion();
    this.ev('onChallengeEvent', 'fireworks', 1);
  }

  handleMagnet(x, y) {
    for (let k = 0; k < 6; k++) {
      const dx = ((Math.random() * 15) | 0) - 7, dy = ((Math.random() * 15) | 0) - 7;
      const t = this.get(x + dx, y + dy);
      if (t === TYPE.METAL || t === TYPE.RUST || t === TYPE.MOLTEN_METAL) {
        const sx = -Math.sign(dx), sy = -Math.sign(dy);
        if (this.get(x + dx + sx, y + dy + sy) === TYPE.EMPTY) this.swap(x + dx, y + dy, x + dx + sx, y + dy + sy);
      }
    }
  }

  handleMold(x, y) {
    let dies = false;
    this.touchNeighbors(x, y, (nx, ny, t) => {
      if (t === TYPE.WOOD || t === TYPE.PLANT || t === TYPE.MUD) { if (Math.random() < 0.01) this.set(nx, ny, TYPE.MOLD); }
      else if (t === TYPE.SALT || t === TYPE.BRINE || t === TYPE.FIRE || t === TYPE.ACID || t === TYPE.LAVA) { if (Math.random() < 0.3) dies = true; }
    });
    if (dies) this.set(x, y, Math.random() < 0.5 ? TYPE.SMOKE : TYPE.EMPTY);
  }

  hasNear(x, y, type) {
    for (const [dx, dy] of N8) if (this.get(x + dx, y + dy) === type) return true;
    return false;
  }

  touch(x, y, targetType, cb) {
    for (const [dx, dy] of N4) if (this.get(x + dx, y + dy) === targetType) { cb(x + dx, y + dy); return true; }
    return false;
  }

  touchNeighbors(x, y, cb) {
    for (const [dx, dy] of N8) cb(x + dx, y + dy, this.get(x + dx, y + dy));
  }
}

