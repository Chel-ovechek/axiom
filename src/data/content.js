// content.js - 12 новых веществ, таблица реакций (с секретами) и расширенная физика LabPhysics
(function () {
  const T = TYPE;
  Object.assign(T, { BATTERY: 50, LAMP: 51, DIODE: 52, NEURON: 53, CRYO: 54, SAPLING: 55, ELIXIR: 56, PORTAL: 57, FAN: 58, TNT: 59, SUGAR: 60, ALCOHOL: 61 });
  const E = (id, name, icon, state, category, density, color, extra) => {
    ELEMENTS[id] = Object.assign({ id, name, icon, state, category, density, color, unlocked: false }, extra);
  };
  E(T.BATTERY, 'Батарея', '🔋', 'solid', 'tech', 320, [215, 190, 60, 255], { formula: 'Квант-Кристалл + Золото', desc: 'Раз в ~1,7 с даёт импульс всем соседним проводникам. Все батареи синхронны. В воде разлагает её на водород.' });
  E(T.LAMP, 'Лампа', '💡', 'solid', 'tech', 90, [125, 118, 95, 255], { formula: 'Неон + Стекло', desc: 'Загорается, когда рядом проходит импульс.' });
  E(T.DIODE, 'Диод', '➡️', 'solid', 'tech', 330, [190, 85, 155, 255], { formula: 'Золото + Титан', desc: 'Проводник с односторонним движением: импульс идёт только слева направо.' });
  E(T.NEURON, 'Нейрон-вентиль', '🧠', 'solid', 'tech', 310, [140, 105, 220, 255], { formula: 'Нанобот + Медь', desc: 'Логика «И»: срабатывает, только если импульсы пришли с двух сторон почти одновременно (окно ~0,15 с).' });
  E(T.CRYO, 'Криосмесь', '🧊', 'powder', 'powders', 14, [140, 230, 255, 255], { formula: 'Снег + Соль', desc: 'Замораживает воду, гасит огонь, закаляет лаву.' });
  E(T.SAPLING, 'Саженец', '🌱', 'solid', 'life', 25, [120, 200, 60, 255], { formula: 'Флора + Древесина', desc: 'На ил, песок или камень пускает ствол и крону. Получается дерево.' });
  E(T.ELIXIR, 'Эликсир жизни', '🧪', 'liquid', 'life', 21, [255, 230, 120, 220], { formula: 'Светлячки + Вода', desc: 'Подкармливает ботов, оживляет пепел, нейтрализует кислоту, лечит плесень.' });
  E(T.PORTAL, 'Портал', '🌀', 'solid', 'tech', 800, [120, 60, 255, 255], { marketPrice: 900, desc: 'Парные врата: что коснулось одного портала, выходит из другого. Нужно минимум два.' });
  E(T.FAN, 'Вентилятор', '🌬️', 'solid', 'tech', 700, [150, 160, 180, 255], { marketPrice: 300, desc: 'Дует вправо: сдувает порошки, жидкости, газы и ботов.' });
  E(T.TNT, 'Динамит', '🧨', 'solid', 'tech', 150, [210, 50, 40, 255], { formula: 'Порох + Древесина', desc: 'От огня, искры или заряженного провода детонирует цепочкой с радиусом 5.' });
  E(T.SUGAR, 'Сахар', '🍬', 'powder', 'powders', 48, [250, 244, 235, 255], { formula: 'Флора + Кислота', desc: 'Сырьё для брожения.' });
  E(T.ALCOHOL, 'Спирт', '🍸', 'liquid', 'liquids', 16, [200, 230, 255, 200], { formula: 'Сахар + Мицелий', desc: 'Горючая жидкость. Боты от него «пьянеют».' });
  CONDUCTORS.add(T.DIODE); CONDUCTORS.add(T.NEURON);

  // ---------- Таблица реакций: данные вместо кода ----------
  // rx(A, B, шанс, во_что_превращается_A, во_что_B, название, намёк, {secret, fx}); null = не меняется, 0 = исчезает
  const REACTIONS = [];
  const rx = (a, b, p, ra, rb, name, hint, o) => REACTIONS.push(Object.assign({ id: REACTIONS.length, a, b, p, ra, rb, name, hint }, o));
  rx(T.SNOW, T.SALT, .05, T.CRYO, 0, 'Криосмесь', 'Посолите снег: соль снижает температуру плавления льда.');
  rx(T.CRYO, T.WATER, .2, 0, T.ICE, 'Мгновенная заморозка', 'Что будет, если криосмесь попадёт в воду?');
  rx(T.CRYO, T.FIRE, .5, 0, 0, 'Гашение огня', 'Холод против пламени.');
  rx(T.CRYO, T.LAVA, .3, 0, T.STONE, 'Закалка лавы', 'Охладите лаву чем-то очень холодным.');
  rx(T.CRYO, T.STEAM, .3, null, T.SNOW, 'Снегопад', 'Пар вблизи криосмеси оседает снегом.');
  rx(T.PLANT, T.ACID, .25, T.SUGAR, 0, 'Гидролиз', 'Кислота расщепляет органику на что-то сладкое.');
  rx(T.SUGAR, T.SPORE, .1, T.ALCOHOL, 0, 'Брожение', 'Грибы любят сахар.');
  rx(T.ALCOHOL, T.FIRE, .5, T.FIRE, null, 'Горение спирта', 'Спирт охотно горит.');
  rx(T.FIREFLY, T.WATER, .01, T.ELIXIR, null, 'Жидкий свет', 'Светлячки, оказавшись в воде, растворяются.');
  rx(T.ELIXIR, T.ACID, .3, T.WATER, 0, 'Нейтрализация', 'Живая вода против едкой кислоты.');
  rx(T.ELIXIR, T.BOT, .2, 0, null, 'Подкормка', 'Боты любят эликсир.', { fx: 'feed' });
  rx(T.ELIXIR, T.MOLD, .3, null, 0, 'Лечение', 'Эликсир против плесени.');
  rx(T.CRYSTAL, T.GOLD, .02, T.BATTERY, null, 'Батарея', 'Кристалл копит заряд, золото умеет отдавать.');
  rx(T.NEON, T.GLASS, .0002, 0, T.LAMP, 'Лампа', 'Неон за стеклом даёт свет.');
  rx(T.GUNPOWDER, T.WOOD, .02, 0, T.TNT, 'Динамит', 'Порох в деревянной оболочке.');
  rx(T.GOLD, T.METAL, .02, null, T.DIODE, 'Диод', 'Золото и титан вместе дают одностороннюю проводимость.');
  rx(T.BOT, T.COPPER, .05, 0, T.NEURON, 'Нейрон', 'Нанобот встраивается в проводник.');
  rx(T.PLANT, T.WOOD, .001, T.SAPLING, null, 'Всходы', 'Рядом с древесиной у флоры редко появляются всходы.');
  rx(T.ASH, T.WATER, .05, T.MUD, 0, 'Круговорот', 'Пепел размокает.');
  rx(T.BATTERY, T.WATER, .03, null, T.HYDROGEN, 'Батарея в воде', 'Что будет, если уронить батарейку в воду?');
  // секреты (скрыты в журнале, дают награду)
  const S = { secret: 1 };
  rx(T.ACID, T.GOLD, .05, null, null, 'Благородство', 'Некоторые металлы неуязвимы.', { secret: 1, fx: 'sizzle' });
  rx(T.STONE, T.CRYO, .1, T.SAND, 0, 'Термошок', 'Камень не любит резких перепадов температуры.', S);
  rx(T.ELIXIR, T.ASH, .1, null, T.PLANT, 'Воскрешение', 'Живая вода и мёртвый прах.', S);
  rx(T.NEON, T.FIREFLY, .05, null, 0, 'Северное сияние', 'Два вида света рядом.', { secret: 1, fx: 'aurora' });
  rx(T.BOT, T.ALCOHOL, .1, null, 0, 'Пьяный дрон', 'Что пьют нанороботы?', { secret: 1, fx: 'drunk' });
  rx(T.GOLD, T.PLASMA, .1, T.DIAMOND, 0, 'Трансмутация', 'Плазма меняет саму природу металла.', S);
  rx(T.URANIUM, T.CRYO, .08, null, T.PLASMA, 'Холодный синтез', 'Уран любит странное.', S);
  rx(T.TNT, T.HYDROGEN, .5, null, null, 'Гремучая смесь', 'Динамит и самый лёгкий газ.', { secret: 1, fx: 'bigboom' });
  rx(T.SPORE, T.ELIXIR, .05, T.BOT, 0, 'Сотворение', 'Споры и живая вода.', S);
  rx(T.DIAMOND, T.ACID, .05, null, null, 'Алмаз вечен', 'Самый твёрдый из всех.', { secret: 1, fx: 'sizzle' });
  rx(T.AEROGEL, T.LAVA, .05, null, null, 'Изолятор', 'Лучший термоизолятор против лавы.', S);
  window.REACTIONS = REACTIONS;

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
  window.LabPhysics = class LabPhysics extends PhysicsEngine {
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
  window.extPixel = function (t, x, y, i, h) {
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
  };
})();
