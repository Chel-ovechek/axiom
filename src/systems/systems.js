// systems.js - кампания, заказы клиентов, ИИ-ассистент АКСИОМА, мониторинг экосистемы
let campIdx = 0, campGoals = [];
let orders = [];
let lastSnap = null, sysTick = 0, axiomLast = 0, axiomTimer = null, peakBots = 0;
const ecoHist = { b: [], h: [] };

// ---------- Снимок состояния камеры для проверки целей ----------
function snapshot() {
  const count = new Uint16Array(64), g = physics.grid;
  for (let i = 0; i < g.length; i++) count[g[i]]++;
  return { count, heat: physics.reactorHeat, coins, total: totalEarned,
    bots: physics.stats.bots, hunters: physics.stats.hunters, ev: gstat.events, has: (t) => ELEMENTS[t].unlocked };
}

// ---------- Кампания ----------
function campaignScan() {
  const ch = CAMPAIGN[campIdx];
  if (!ch) return;
  const S = lastSnap = snapshot();
  let changed = false;
  ch.goals.forEach((g, i) => {
    if (!campGoals[i] && g.test(S)[0] >= g.test(S)[1]) { campGoals[i] = true; toast(`✔ ${g.text}`, ''); changed = true; }
  });
  if (ch.goals.every((_, i) => campGoals[i])) {
    earn(ch.reward); sfx.discoveryFanfare();
    toast(`📘 ${ch.title}: завершена! +${ch.reward} QC`, 'gold');
    axiomSay(ch.outro, true);
    campIdx++; campGoals = []; changed = true; saveGame();
    if (!CAMPAIGN[campIdx]) toast('🏁 Кампания пройдена!', 'gold');
  }
  if (changed) questDirty = true;
}

function renderCampaign(box) {
  const ch = CAMPAIGN[campIdx];
  if (!ch) {
    box.innerHTML = '<div class="quest-card completed"><div class="quest-top"><span>🏁 Кампания пройдена</span></div><div class="quest-desc">Вы Архитектор реальности. Продолжайте экспериментировать: заказы и контракты бесконечны.</div></div>';
    return;
  }
  const S = lastSnap || snapshot();
  const goals = ch.goals.map((g, i) => {
    const [c, n] = g.test(S), done = !!campGoals[i];
    const cur = done ? n : Math.min(c, n), pct = Math.floor(cur / n * 100);
    const bar = n > 1 ? `<div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>` : '';
    return `<div class="goal ${done ? 'done' : ''}"><div class="quest-prog-row"><span>${done ? '✔' : '◻'} ${g.text}</span>${n > 1 ? `<span>${cur}/${n}</span>` : ''}</div>${bar}</div>`;
  }).join('');
  box.innerHTML = `<div class="quest-summary">Глава ${campIdx + 1} из ${CAMPAIGN.length}</div>
    <div class="quest-card chapter"><div class="quest-top"><span>${ch.title}</span></div>
    <div class="quest-desc">${ch.intro}</div>${goals}<div class="quest-reward">Награда: +${ch.reward} QC</div></div>`;
}

// ---------- Заказы клиентов (бесконечные) ----------
const ORDER_EXCL = new Set([TYPE.EMPTY, TYPE.WALL, TYPE.SINGULARITY, TYPE.ANTIMATTER, TYPE.CLONER, TYPE.MAGNET, TYPE.EXPLOSION, TYPE.ROCKET,
  TYPE.SPARK, TYPE.FIRE, TYPE.STEAM, TYPE.SMOKE, TYPE.PLASMA, TYPE.NEON, TYPE.HYDROGEN, TYPE.FIREFLY, TYPE.BOT, TYPE.HUNTER]);

function makeOrder() {
  const used = new Set(orders.map(o => o.t));
  const c = Object.values(ELEMENTS).filter(e => e.unlocked && !ORDER_EXCL.has(e.id) && !used.has(e.id));
  if (!c.length) return null;
  const el = c[(Math.random() * c.length) | 0];
  const base = el.value ?? (el.marketPrice ? el.marketPrice / 250 : el.formula ? 0.4 : 0.07);
  const need = 20 + 10 * ((Math.random() * 4) | 0) + 8 * getRank().idx;
  return { t: el.id, need, have: 0, reward: Math.round(need * (base * 5 + 0.8)) };
}
function ensureOrders() { while (orders.length < 3) { const o = makeOrder(); if (!o) break; orders.push(o); } }

function orderDeliver(type) {
  let done = false;
  orders.forEach(o => {
    if (o.t !== type || o.have >= o.need) return;
    if (++o.have >= o.need) { earn(o.reward); sfx.discoveryFanfare(); toast(`📦 Заказ выполнен: ${ELEMENTS[o.t].name} +${o.reward} QC`, 'gold'); axiomSay('Клиент доволен. Деньги зачислены.', true); done = true; }
  });
  if (done) { orders = orders.filter(o => o.have < o.need); ensureOrders(); }
  questDirty = true;
}
function rerollOrder(i) { const o = makeOrder(); if (o) { orders[i] = o; renderQuests(); } }

function renderOrders(box) {
  ensureOrders();
  box.innerHTML = `<div class="quest-summary">Откройте «🚪 Люк» и подавайте нужное вещество. Заказы не имеют срока.</div>` +
    orders.map((o, i) => {
      const el = ELEMENTS[o.t], pct = Math.floor(o.have / o.need * 100);
      return `<div class="quest-card"><div class="quest-top"><span>${el.icon} ${el.name} ×${o.need}</span><span>${pct}%</span></div>
        <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
        <div class="quest-prog-row"><span>Доставлено ${o.have}</span><span class="quest-reward">+${o.reward} QC</span></div>
        <button type="button" class="btn-tool" onclick="rerollOrder(${i})">🔄 Другой заказ</button></div>`;
    }).join('');
}

// ---------- АКСИОМА: станционный ИИ ----------
const AXIOM_UNLOCK = {
  [TYPE.STEAM]: 'Пар. Классика. Только не держите над ним лицо.',
  [TYPE.MUD]: 'Ил. Из него, говорят, всё и началось.',
  [TYPE.ACID]: 'Кислота в реакторе. Я записала, что вы были предупреждены.',
  [TYPE.NITRO]: 'Нитроглицерин. Рекомендую не встряхивать. Себя тоже.',
  [TYPE.PLASMA]: 'Плазма. Теперь у нас есть всё, чтобы красиво ошибиться.',
  [TYPE.NEON]: 'Неон! Дайте ему ток, и он зажжётся.',
  [TYPE.BOT]: 'Они движутся сами. Я не программировала этого поведения. Мне нравится.',
  [TYPE.HUNTER]: 'Хищник. Теперь у ботов есть проблема. И у меня есть попкорн.',
  [TYPE.GOLD]: 'Золото из ртути. Алхимики были правы. Мне неловко.',
  [TYPE.HYDROGEN]: 'Водород. Огонь рядом использовать не рекомендую. Но вы же будете.',
  [TYPE.FIREWORK]: 'Салютный заряд. Подожгите его подальше от своих любимых деталей.',
  [TYPE.MOLD]: 'Плесень. Соль её не любит. Это полезно знать.',
  [TYPE.THERMITE]: 'Термит. Горит так, что мои сенсоры плачут.',
  [TYPE.ANTIMATTER]: 'Антивещество. Если что, это были не мы.',
  [TYPE.SINGULARITY]: 'Микро-дыра. Не кормите её дорогими вещами.',
  [TYPE.DIAMOND]: 'Алмаз. Мы богаты. Временно.'
};
const AX_GENERIC = ['Новое вещество внесено в Гримуар.', 'Интересно. Этого нет в моих базах.', 'Открытие зафиксировано. Продолжайте.', 'Хм. Записываю в журнал.'];

function axiomSay(text, force) {
  const now = performance.now();
  if (!force && now - axiomLast < 5000) return;
  axiomLast = now;
  const el = document.getElementById('axiom-text');
  if (!el) return;
  clearInterval(axiomTimer);
  let i = 0;
  axiomTimer = setInterval(() => { el.textContent = text.slice(0, ++i); if (i >= text.length) clearInterval(axiomTimer); }, 16);
}
function axiomOnUnlock(type) {
  if (type === TYPE.EXPLOSION || type === TYPE.ROCKET) return;
  axiomSay(AXIOM_UNLOCK[type] || AX_GENERIC[(Math.random() * AX_GENERIC.length) | 0], true);
}
function axiomIdleHint() {
  const ch = CAMPAIGN[campIdx];
  if (!ch) { axiomSay('Кампания пройдена. Попробуйте вырастить колонию из 100 ботов.'); return; }
  const g = ch.goals.find((_, i) => !campGoals[i]);
  if (g) axiomSay(`Совет: ${g.text.toLowerCase()}.`);
}

// ---------- Экосистема ----------
function ecoSample() {
  const st = physics.stats;
  ecoHist.b.push(st.bots); ecoHist.h.push(st.hunters);
  if (ecoHist.b.length > 120) { ecoHist.b.shift(); ecoHist.h.shift(); }
  const gc = document.getElementById('eco-graph');
  if (gc) {
    const c = gc.getContext('2d'), w = gc.width, h = gc.height;
    c.clearRect(0, 0, w, h);
    const mx = Math.max(20, ...ecoHist.b, ...ecoHist.h);
    [[ecoHist.b, '#1dd1a1'], [ecoHist.h, '#ff4757']].forEach(([arr, col]) => {
      c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath();
      arr.forEach((v, i) => { const X = i * (w / 119), Y = h - 2 - (v / mx) * (h - 4); i ? c.lineTo(X, Y) : c.moveTo(X, Y); });
      c.stroke();
    });
  }
  const line = document.getElementById('eco-line');
  if (line) line.textContent = `🤖 ${st.bots}  👾 ${st.hunters}  · зрение ${st.vis.toFixed(1)} · скорость ${st.spd.toFixed(1)}`;
  if (st.bots > peakBots) peakBots = st.bots;
  if (peakBots >= 10 && st.bots === 0 && st.hunters === 0) { axiomSay('Колония вымерла. Мне жаль. Немного.', true); peakBots = 0; }
}

// ---------- Тик систем (вызывается из main.tick) ----------
function systemsTick() {
  sysTick++;
  if (sysTick % 30 === 0) { campaignScan(); ecoSample(); }
  if (sysTick % 2400 === 0 && performance.now() - axiomLast > 40000) axiomIdleHint();
  const ev = gstat.events;
  if (ev.explosions === 1 && !systemsTick.boom) { systemsTick.boom = 1; axiomSay('Это было громко. Все целы?', true); }
  if (ev.births && ev.births % 100 === 0 && systemsTick.lb !== ev.births) { systemsTick.lb = ev.births; axiomSay(`Родилось уже ${ev.births} ботов. Они не знают, что такое налоги.`); }
}

// ---------- Сохранение ----------
function systemsSave() { return { campIdx, campGoals, orders }; }
function systemsLoad(s) {
  if (s) { campIdx = s.campIdx || 0; campGoals = s.campGoals || []; orders = s.orders || []; }
  ensureOrders();
}

systemsLoad(pendingSys);
lastSnap = snapshot();
renderQuests();
axiomSay(campIdx === 0 ? 'Системы в норме. Я АКСИОМА, ИИ станции. Начнём с первой главы: загляните во вкладку «Кампания».' : 'С возвращением, Архитектор. Продолжим с того места, где остановились.', true);
