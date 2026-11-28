import { TYPE, ELEMENTS } from './data/elements.js';
import { QUESTS_DATA, STORY_LOGS, RANKS } from './data/quests.js';
import { sfx } from './audio/audio.js';
import { LabPhysics } from './core/labPhysics.js';
import { app } from './core/runtime.js';
import { canvas, W, H, render, floatingTexts, beams, getAnimTick } from './ui/render.js';
import { economy, earn, getRank, economyTick, setLastRank } from './systems/economy.js';
import { saveGame, loadGame, resetProgress, saveState } from './systems/save.js';
import {
  snapshot, renderCampaign, renderOrders, orderDeliver, rerollOrder,
  axiomSay, axiomOnUnlock, systemsTick, systemsSave, systemsLoad, ORDER_EXCL
} from './systems/systems.js';
import { renderBlueprints, selectBP, buyBPHint, drawBlueprintOverlay } from './systems/blueprints.js';
import { openAch } from './systems/achievements.js';
import { preferences, loadPreferences, updatePreference } from './ui/preferences.js';
import {
  initContentExtras, contentTick, openJournal, closeExt, buyRxHint, saveSlot, loadSlot
} from './systems/contentExtras.js';

// main.js - bootstrap: создание движка, игровой цикл, ввод, палитра, модальные окна
// Рендер вынесен в ui/render.js, экономика - в systems/economy.js, сохранения - в systems/save.js
let selectedElement = TYPE.SAND, brushRadius = 2, brushMode = 'circle';
let isMouseDown = false, lastPt = null;
let currentQuestTab = 'campaign', simSpeed = 1, simStepCarry = 0, thermalVision = false;
let categoryFilter = 'all', searchQuery = '';
let injectorA = false, injectorB = false;
let questDirty = true, overheatFired = false;
const openHints = new Set();

const physics = new LabPhysics(W, H, {
  onDiscovery: (type) => {
    const el = ELEMENTS[type];
    if (el && !el.unlocked) {
      el.unlocked = true;
      sfx.discoveryFanfare();
      showUnlockBanner(el);
      axiomOnUnlock(type);
      renderPalette(); populateInjectors(); evaluateQuests(); updateStats(); saveGame();
    }
  },
  onFloatText: (x, y, text) => floatingTexts.push({ x, y, text, alpha: 1, life: 40 }),
  onRecycle: (type) => {
    const el = ELEMENTS[type];
    const base = el.value ?? (el.marketPrice ? el.marketPrice / 250 : el.formula ? 0.4 : 0.07);
    const d = economy.demand[type] ?? 1;
    economy.demand[type] = Math.max(0.01, d - 0.02);
    economy.coinFrac += base * d;
    economy.recycleBatch++;
    checkChallengeEvent('sold', 1);
    orderDeliver(type);
  },
  onChallengeEvent: (type, amt) => checkChallengeEvent(type, amt)
});

// ---------- Уведомления ----------
function toast(msg, cls = '') {
  const box = document.getElementById('toasts');
  if (!box) return;
  const t = document.createElement('div');
  t.className = `toast ${cls}`;
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3200);
  setTimeout(() => t.remove(), 3700);
  while (box.children.length > 4) box.firstChild.remove();
}

function showUnlockBanner(elem) {
  const b = document.getElementById('unlock-banner');
  if (!b) return;
  b.innerHTML = `✨ ОТКРЫТИЕ: ${elem.icon} ${elem.name}! Добавлено в меню.`;
  b.classList.remove('hidden');
  clearTimeout(b._timer);
  b._timer = setTimeout(() => b.classList.add('hidden'), 2600);
}

// ---------- Игровой цикл с фиксированным шагом (60 шагов/с на любом мониторе) ----------
let lastTime = 0, acc = 0;
const STEP_MS = 1000 / 60;

function tick() {
  if (simSpeed > 0) {
    // Дробный накопитель позволяет задавать спокойный темп без изменения правил реакций.
    simStepCarry += simSpeed;
    while (simStepCarry >= 1) {
      const y = physics.gravityReversed ? H - 5 : 4;
      if (injectorA) { const v = Number(document.getElementById('injector-a-select').value); if (v) { physics.set(45, y, v); physics.set(46, y, v); } }
      if (injectorB) { const v = Number(document.getElementById('injector-b-select').value); if (v) { physics.set(115, y, v); physics.set(116, y, v); } }
      physics.step();
      simStepCarry -= 1;
    }
  } else {
    simStepCarry = 0;
  }

  economyTick();

  const heat = physics.reactorHeat;
  const heatEl = document.getElementById('stat-heat');
  if (heatEl) { heatEl.innerText = `${heat.toFixed(1)} °C`; heatEl.parentElement.classList.toggle('danger', heat > 700); }
  document.getElementById('viewport-box').style.borderColor = heat > 700 ? '#ff4757' : heat < 0 ? '#4aa8ff' : '#1a223a';
  if (heat >= 1000 && !overheatFired) { overheatFired = true; checkChallengeEvent('overheat', 1); toast('🔥 Ядро перегрето: 1000 °C!', 'red'); axiomSay('Ядро перегрето! Рекомендую охлаждение. Или фейерверк, как хотите.', true); }
  if (heat < 600) overheatFired = false;

  systemsTick();
  contentTick();
  if (questDirty && getAnimTick() % 15 === 0) { renderQuests(); questDirty = false; }
}

function gameLoop(now) {
  acc += Math.min(100, now - lastTime); lastTime = now;
  let n = 0;
  while (acc >= STEP_MS && n++ < 4) { tick(); acc -= STEP_MS; }
  render(physics, thermalVision);
  requestAnimationFrame(gameLoop);
}

// ---------- Ввод ----------
function getCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const p = (e.touches && e.touches.length) ? e.touches[0] : e;
  return {
    cx: Math.max(0, Math.min(W - 1, Math.floor((p.clientX - rect.left) * (W / rect.width)))),
    cy: Math.max(0, Math.min(H - 1, Math.floor((p.clientY - rect.top) * (H / rect.height))))
  };
}

function paintAt(cx, cy, erase) {
  const elem = erase ? TYPE.EMPTY : selectedElement;
  for (let dy = -brushRadius; dy <= brushRadius; dy++) {
    for (let dx = -brushRadius; dx <= brushRadius; dx++) {
      if (dx * dx + dy * dy > brushRadius * brushRadius) continue;
      const nx = cx + dx, ny = cy + dy;
      if (nx < 1 || nx > W - 2 || ny < 1 || ny > H - 2) continue;
      if (brushMode === 'spray' && !erase && Math.random() > 0.28) continue;
      physics.set(nx, ny, elem);
    }
  }
}

function applyBrush(e) {
  const { cx, cy } = getCoords(e);

  if (brushMode === 'pipette') {
    const picked = physics.get(cx, cy);
    if (picked !== TYPE.WALL && picked !== TYPE.EMPTY && ELEMENTS[picked].unlocked) {
      selectedElement = picked; renderPalette(); setBrushMode('circle'); sfx.coin();
    }
    return;
  }
  if (brushMode === 'vortex') { physics.applyForce(cx, cy, brushRadius * 3); return; }
  if (brushMode === 'laser') {
    const y1 = physics.laser(cx);
    beams.push({ x: cx, y1, ttl: 6 });
    sfx.laser();
    return;
  }

  const erase = brushMode === 'erase' || e.buttons === 2 || e.button === 2;
  // Интерполяция между точками, чтобы быстрый мазок не оставлял дыр
  if (lastPt) {
    const steps = Math.max(Math.abs(cx - lastPt.cx), Math.abs(cy - lastPt.cy));
    for (let s = 1; s < steps; s++) paintAt(Math.round(lastPt.cx + (cx - lastPt.cx) * s / steps), Math.round(lastPt.cy + (cy - lastPt.cy) * s / steps), erase);
  }
  paintAt(cx, cy, erase);
  lastPt = { cx, cy };
}

canvas.addEventListener('mousedown', (e) => { e.preventDefault(); isMouseDown = true; lastPt = null; applyBrush(e); });
window.addEventListener('mouseup', () => { isMouseDown = false; lastPt = null; });
canvas.addEventListener('mousemove', (e) => { updateScanner(e); if (isMouseDown) applyBrush(e); });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('touchstart', (e) => { e.preventDefault(); isMouseDown = true; lastPt = null; applyBrush(e); }, { passive: false });
window.addEventListener('touchend', () => { isMouseDown = false; lastPt = null; });
canvas.addEventListener('touchmove', (e) => { e.preventDefault(); if (isMouseDown) applyBrush(e); }, { passive: false });

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closeMenu(); closeDrawers(); return; }
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); setSimSpeed(simSpeed === 0 ? 1 : 0); }
  else if (k === 'e') setBrushMode('erase');
  else if (k === 'p') setBrushMode('pipette');
  else if (k === 'b') setBrushMode('circle');
  else if (k === 'l') setBrushMode('laser');
  else if (k === 'v') setBrushMode('vortex');
  else if (k === 't') toggleThermalVision();
  else if (k === '[' || k === ']') {
    const s = document.getElementById('brush-slider');
    s.value = Math.max(1, Math.min(6, Number(s.value) + (k === ']' ? 1 : -1)));
    s.dispatchEvent(new Event('input'));
  }
});

function setBrushMode(mode) {
  brushMode = mode;
  document.querySelectorAll('.btn-mode').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById(`mode-${mode}`);
  if (btn) btn.classList.add('active');
}

function updateScanner(e) {
  const { cx, cy } = getCoords(e);
  const t = physics.get(cx, cy);
  const hud = document.getElementById('scanner-hud');
  const mat = ELEMENTS[t];
  let extra = '';
  if (t !== TYPE.EMPTY && t !== TYPE.WALL && mat.unlocked) {
    const el = mat, v = el.value ?? (el.marketPrice ? el.marketPrice / 250 : el.formula ? 0.4 : 0.07);
    extra = ` | цена ~${(v * (economy.demand[t] ?? 1)).toFixed(2)} QC`;
  }
  hud.innerText = `[${cx}, ${cy}] ${mat.name} (${mat.state.toUpperCase()})${extra}`;
}

// ---------- Палитра ----------
function setCategoryFilter(cat, btn) {
  categoryFilter = cat;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  btn.classList.add('active');
  renderPalette();
}
function filterElements() { searchQuery = document.getElementById('elem-search').value.toLowerCase().trim(); renderPalette(); }

function renderPalette() {
  const grid = document.getElementById('elements-palette');
  if (!grid) return;
  grid.innerHTML = '';
  Object.values(ELEMENTS).forEach(el => {
    if (!el.unlocked || el.id === TYPE.EMPTY) return;
    if (categoryFilter !== 'all' && el.category !== categoryFilter) return;
    if (searchQuery && !el.name.toLowerCase().includes(searchQuery)) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `elem-btn ${el.id === selectedElement ? 'active' : ''}`;
    btn.title = el.desc;
    const c = el.color;
    btn.innerHTML = `<span class="swatch" style="background:rgb(${c[0]},${c[1]},${c[2]})"></span><span>${el.icon} ${el.name}</span>`;
    btn.onclick = () => {
      document.querySelectorAll('.elem-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedElement = el.id;
      if (brushMode === 'erase' || brushMode === 'pipette') setBrushMode('circle');
    };
    grid.appendChild(btn);
  });
}

function populateInjectors() {
  const selA = document.getElementById('injector-a-select'), selB = document.getElementById('injector-b-select');
  const curA = selA.value, curB = selB.value;
  selA.innerHTML = ''; selB.innerHTML = '';
  Object.values(ELEMENTS).forEach(el => {
    if (!el.unlocked || el.id === TYPE.EMPTY || el.id === TYPE.WALL) return;
    selA.add(new Option(`${el.icon} ${el.name}`, el.id));
    selB.add(new Option(`${el.icon} ${el.name}`, el.id));
  });
  if (curA) selA.value = curA;
  if (curB) selB.value = curB;
}

// ---------- Пресеты ----------
function loadChamberPreset(type) {
  physics.init();
  const S = (x, y, t) => physics.set(x, y, t);
  if (type === 'utube') {
    for (let y = 30; y < 140; y++) { S(79, y, TYPE.WALL); S(80, y, TYPE.WALL); }
  } else if (type === 'distill') {
    for (let x = 20; x < 140; x++) if (x < 75 || x > 85) S(x, 90, TYPE.WALL);
  } else if (type === 'flask') {
    for (let y = 40; y <= 140; y++) {
      const hw = y < 75 ? 7 : Math.min(55, 7 + (y - 75) * 0.9);
      S(Math.round(80 - hw), y, TYPE.WALL); S(Math.round(80 + hw), y, TYPE.WALL);
      S(Math.round(80 - hw) - 1, y, TYPE.WALL); S(Math.round(80 + hw) + 1, y, TYPE.WALL);
      if (y >= 139) for (let x = 80 - hw; x <= 80 + hw; x++) S(Math.round(x), y, TYPE.WALL);
    }
  } else if (type === 'garden') {
    for (let x = 1; x < W - 1; x++) {
      const top = 128 + Math.round(Math.sin(x * 0.09) * 5);
      for (let y = top; y < H - 1; y++) S(x, y, y < top + 3 ? TYPE.MUD : TYPE.SAND);
      if (x > 60 && x < 100) for (let y = top - 7; y < top; y++) S(x, y, TYPE.WATER);
      if (x % 9 === 0 && (x < 55 || x > 105)) for (let y = top - 1 - (x % 5) * 2; y < top; y++) S(x, y, TYPE.PLANT);
    }
    for (let i = 0; i < 12; i++) S(20 + i * 10, 100 - (i % 3) * 8, TYPE.FIREFLY);
  } else if (type === 'forge') {
    for (let x = 10; x < 150; x++) for (let y = 120; y < 135; y++) S(x, y, TYPE.STONE);
    for (let x = 20; x < 70; x++) for (let y = 112; y < 120; y++) S(x, y, TYPE.LAVA);
    for (let y = 100; y < 120; y++) { S(19, y, TYPE.WALL); S(70, y, TYPE.WALL); }
    for (let x = 90; x < 130; x++) for (let y = 105; y < 120; y++) S(x, y, TYPE.SAND);
    for (let x = 75; x < 88; x++) for (let y = 100; y < 120; y++) S(x, y, TYPE.WOOD);
  }
}

// ---------- Управление временем / инструменты ----------
function setSimSpeed(spd) {
  simSpeed = spd;
  simStepCarry = 0;
  document.getElementById('spd-slow').classList.toggle('active', spd === 0.5);
  document.getElementById('spd-play').classList.toggle('active', spd === 1);
  document.getElementById('spd-pause').classList.toggle('active', spd === 0);
  document.getElementById('spd-fast').classList.toggle('active', spd === 2);
}
function stepSimOnce() { physics.step(); }
function toggleThermalVision() { thermalVision = !thermalVision; document.getElementById('btn-thermal').classList.toggle('active', thermalVision); }

function setBottomPlate(mode) {
  physics.bottomPlate = mode;
  document.querySelectorAll('.btn-plate').forEach(b => b.classList.remove('active'));
  document.getElementById(`plate-${mode}`).classList.add('active');
}
function toggleGravity() {
  physics.gravityReversed = !physics.gravityReversed;
  const btn = document.getElementById('btn-grav');
  btn.classList.toggle('active', physics.gravityReversed);
  btn.innerText = physics.gravityReversed ? '🌌 Гравитация: -1G' : '🌌 Гравитация: 1G';
}
function toggleDrain() {
  physics.drainOpen = !physics.drainOpen;
  physics.buildBorders();
  const btn = document.getElementById('btn-valve');
  btn.classList.toggle('active', physics.drainOpen);
  btn.innerText = physics.drainOpen ? '🚪 Люк: ПРОДАЖА' : '🚪 Люк-утилизатор';
}
function toggleInjector(id) {
  if (id === 'A') { injectorA = !injectorA; document.getElementById('btn-inj-a').classList.toggle('active', injectorA); }
  else { injectorB = !injectorB; document.getElementById('btn-inj-b').classList.toggle('active', injectorB); }
}
function toggleSound() {
  sfx.enabled = !sfx.enabled;
  const label = `🔊 Звук: ${sfx.enabled ? 'ВКЛ' : 'ВЫКЛ'}`;
  const menuButton = document.getElementById('menu-sound-btn');
  if (menuButton) menuButton.innerText = label;
}
function clearChamber() { physics.init(); }

// ---------- Контракты ----------
function switchQuestTab(tab) {
  currentQuestTab = tab;
  document.querySelectorAll('.qtab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  renderQuests();
}

function renderQuests() {
  const box = document.getElementById('quest-list');
  if (!box) return;
  box.innerHTML = '';
  if (currentQuestTab === 'campaign') { renderCampaign(box); return; }
  if (currentQuestTab === 'orders') { renderOrders(box); return; }
  if (currentQuestTab === 'blueprints') { renderBlueprints(box); return; }
  const tabQ = QUESTS_DATA.filter(q => q.category === currentQuestTab);
  const doneCnt = tabQ.filter(q => q.done).length;
  const head = document.createElement('div');
  head.className = 'quest-summary';
  head.textContent = `Выполнено: ${doneCnt} / ${tabQ.length}`;
  box.appendChild(head);

  tabQ.slice().sort((a, b) => a.done - b.done).forEach(q => {
    const locked = !q.done && (q.prereqs || []).some(p => !ELEMENTS[p].unlocked);
    const card = document.createElement('div');
    card.className = `quest-card ${q.done ? 'completed' : ''} ${locked ? 'locked' : ''}`;
    let progress = '';
    if (q.type === 'counter') {
      const cur = Math.min(q.current || 0, q.goal), pct = Math.floor(cur / q.goal * 100);
      progress = `<div class="quest-prog-row"><span>${cur} / ${q.goal}</span><span>${pct}%</span></div>
        <div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>`;
    }
    const need = locked ? `<div class="quest-hint-text">🔒 Сначала откройте: ${q.prereqs.filter(p => !ELEMENTS[p].unlocked).map(p => ELEMENTS[p].name).join(', ')}</div>` : '';
    card.innerHTML = `
      <div class="quest-top"><span>${q.title}</span><span>${q.done ? '✓' : locked ? '🔒' : '⏳'}</span></div>
      <div class="quest-desc">${q.desc}</div>
      ${progress}
      <div class="quest-reward">+${q.rewardQC} QC</div>
      ${need}
      <div class="quest-hint-text" style="display:${openHints.has(q.id) ? 'block' : 'none'}">💡 ${q.hint}</div>
      ${!q.done && !locked ? `<button type="button" class="btn-tool" data-action="toggle-quest-hint" data-id="${q.id}">💡 Подсказка</button>` : ''}`;
    box.appendChild(card);
  });
}

function toggleQuestHint(id) { openHints.has(id) ? openHints.delete(id) : openHints.add(id); renderQuests(); }

function evaluateQuests() {
  QUESTS_DATA.forEach(q => {
    if (q.done) return;
    const pre = (q.prereqs || []).every(p => ELEMENTS[p].unlocked);
    const ok = q.type === 'counter' ? (q.current || 0) >= q.goal : pre && ELEMENTS[q.target].unlocked;
    if (ok) completeQuest(q);
  });
  questDirty = true;
}

function completeQuest(q) {
  q.done = true;
  earn(q.rewardQC);
  sfx.discoveryFanfare();
  toast(`🏆 Контракт «${q.title}» выполнен: +${q.rewardQC} QC`, 'gold');
  saveGame();
}

function checkChallengeEvent(eventType, amount = 1) {
  saveState.gstat.events[eventType] = (saveState.gstat.events[eventType] || 0) + amount;
  QUESTS_DATA.forEach(q => {
    if (q.done || q.eventType !== eventType) return;
    q.current = (q.current || 0) + amount;
    if (q.current >= q.goal) completeQuest(q);
  });
  questDirty = true;
}

function updateStats() {
  const total = Object.keys(ELEMENTS).length - 1;
  const open = Object.values(ELEMENTS).filter(e => e.unlocked && e.id !== TYPE.EMPTY).length;
  document.getElementById('stat-elements').innerText = `${open} / ${total}`;
  document.getElementById('stat-coins').innerText = `${economy.coins}`;
  const r = getRank();
  document.getElementById('stat-rank').innerText = RANKS[r.idx].name;
  document.getElementById('xp-fill').style.width = `${Math.round(r.pct * 100)}%`;
}

// ---------- Панели интерфейса и главное меню ----------
function openMenu() {
  closeDrawers(false);
  const modal = document.getElementById('menu-modal');
  modal.classList.remove('hidden');
  syncSettingsControls();
  document.getElementById('menu-sound-btn').innerText = `🔊 Звук: ${sfx.enabled ? 'ВКЛ' : 'ВЫКЛ'}`;
}
function closeMenu() { document.getElementById('menu-modal').classList.add('hidden'); }

function toggleMaterials() {
  const panel = document.getElementById('materials-panel');
  const workspace = document.getElementById('workspace');
  if (window.matchMedia('(max-width: 980px)').matches) {
    panel.classList.toggle('is-open');
    document.getElementById('btn-materials').setAttribute('aria-expanded', String(panel.classList.contains('is-open')));
  } else {
    workspace.classList.toggle('materials-collapsed');
    document.getElementById('btn-materials').setAttribute('aria-expanded', String(!workspace.classList.contains('materials-collapsed')));
  }
  updateDrawerBackdrop();
}
function toggleQuests() {
  const panel = document.getElementById('quest-panel');
  panel.classList.toggle('is-open');
  const opened = panel.classList.contains('is-open');
  panel.setAttribute('aria-hidden', String(!opened));
  document.getElementById('btn-quests').setAttribute('aria-expanded', String(opened));
  updateDrawerBackdrop();
}
function closeDrawers(restoreMaterials = true) {
  const materials = document.getElementById('materials-panel');
  const quests = document.getElementById('quest-panel');
  materials.classList.remove('is-open');
  if (restoreMaterials) document.getElementById('workspace').classList.remove('materials-collapsed');
  quests.classList.remove('is-open');
  quests.setAttribute('aria-hidden', 'true');
  document.getElementById('btn-materials').setAttribute('aria-expanded', 'true');
  document.getElementById('btn-quests').setAttribute('aria-expanded', 'false');
  updateDrawerBackdrop();
}
function updateDrawerBackdrop() {
  const mobile = window.matchMedia('(max-width: 980px)').matches;
  const materialsOpen = mobile
    ? document.getElementById('materials-panel').classList.contains('is-open')
    : !document.getElementById('workspace').classList.contains('materials-collapsed');
  document.getElementById('btn-materials').setAttribute('aria-expanded', String(materialsOpen));
  const open = mobile && (document.getElementById('materials-panel').classList.contains('is-open') || document.getElementById('quest-panel').classList.contains('is-open'));
  const backdrop = document.getElementById('drawer-backdrop');
  backdrop.classList.toggle('is-visible', open);
  backdrop.setAttribute('aria-hidden', String(!open));
}

function syncSettingsControls() {
  document.getElementById('setting-particle-size').value = preferences.particleSize;
  document.getElementById('setting-particle-size-value').textContent = `${preferences.particleSize}%`;
  document.getElementById('setting-muted-palette').checked = preferences.mutedPalette;
  document.getElementById('setting-reduced-motion').checked = preferences.reducedMotion;
  document.getElementById('setting-glow').value = preferences.glow;
  document.getElementById('setting-glow-value').textContent = `${preferences.glow}%`;
  document.body.classList.toggle('reduced-motion', preferences.reducedMotion);
}
function changeSetting(input) {
  const name = input.dataset.setting;
  updatePreference(name, input.type === 'range' ? Number(input.value) : input.checked);
  syncSettingsControls();
}

// ---------- Модальные окна ----------
function openShop() {
  const grid = document.getElementById('shop-items');
  grid.innerHTML = '';
  Object.values(ELEMENTS).forEach(el => {
    if (!el.marketPrice) return;
    const card = document.createElement('div');
    card.className = 'shop-card';
    card.innerHTML = `
      <div style="display:flex; align-items:center; gap:8px; font-weight:bold;"><span style="font-size:1.4rem;">${el.icon}</span><span>${el.name}</span></div>
      <div style="font-size:0.72rem; color:var(--text-muted);">${el.desc}</div>
      <button class="shop-buy-btn" ${el.unlocked || economy.coins < el.marketPrice ? 'disabled' : ''} data-action="buy-element" data-id="${el.id}">
        <span>${el.unlocked ? 'Куплено ✓' : 'Купить'}</span><span>${el.marketPrice} QC</span>
      </button>`;
    grid.appendChild(card);
  });
  document.getElementById('shop-modal').classList.remove('hidden');
}
function closeShop() { document.getElementById('shop-modal').classList.add('hidden'); }

function buyElement(id) {
  const el = ELEMENTS[id];
  if (economy.coins >= el.marketPrice && !el.unlocked) {
    economy.coins -= el.marketPrice;
    el.unlocked = true;
    sfx.coin();
    renderPalette(); populateInjectors(); evaluateQuests(); updateStats(); saveGame();
    openShop(); showUnlockBanner(el);
  }
}

function openCodex() {
  const body = document.getElementById('codex-content');
  body.innerHTML = '';
  Object.values(ELEMENTS).forEach(el => {
    if (el.id === TYPE.EMPTY) return;
    const item = document.createElement('div');
    item.className = `codex-item ${el.unlocked ? '' : 'locked'}`;
    item.innerHTML = `
      <div class="codex-name">${el.unlocked ? el.icon : '❔'} ${el.unlocked ? el.name : '??? Засекречено'}</div>
      <div class="codex-desc">${el.unlocked ? el.desc : 'Синтезируйте в реакторе.'}</div>
      ${el.unlocked && el.formula ? `<div class="codex-formula">🧪 Рецепт: ${el.formula}</div>` : ''}`;
    body.appendChild(item);
  });
  document.getElementById('codex-modal').classList.remove('hidden');
}
function closeCodex() { document.getElementById('codex-modal').classList.add('hidden'); }

function openStory() {
  const list = document.getElementById('story-list');
  list.innerHTML = `<div class="quest-summary">Заработано за всё время: ${economy.totalEarned} QC</div>`;
  STORY_LOGS.forEach(log => {
    const open = economy.totalEarned >= log.reqQC;
    const card = document.createElement('div');
    card.className = 'story-log-card';
    card.innerHTML = `
      <div class="story-log-title">${log.title} ${open ? '🔓' : '🔒 (нужно заработать ' + log.reqQC + ' QC)'}</div>
      <div class="story-log-text">${open ? log.text : 'Данные зашифрованы протоколом безопасности.'}</div>`;
    list.appendChild(card);
  });
  document.getElementById('story-modal').classList.remove('hidden');
}
function closeStory() { document.getElementById('story-modal').classList.add('hidden'); }

document.getElementById('brush-slider').addEventListener('input', (e) => {
  brushRadius = Number(e.target.value);
  document.getElementById('brush-display').innerText = `${brushRadius}px`;
});

// Один делегированный обработчик обслуживает статическую и динамически создаваемую разметку.
const clickActions = {
  'open-menu': () => openMenu(),
  'close-menu': () => closeMenu(),
  'toggle-materials': () => toggleMaterials(),
  'toggle-quests': () => toggleQuests(),
  'close-drawers': () => closeDrawers(),
  'menu-open-story': () => { closeMenu(); openStory(); },
  'menu-open-shop': () => { closeMenu(); openShop(); },
  'menu-open-codex': () => { closeMenu(); openCodex(); },
  'menu-open-journal': () => { closeMenu(); openJournal(); },
  'menu-open-achievements': () => { closeMenu(); openAch(); },
  'open-story': () => openStory(),
  'open-shop': () => openShop(),
  'open-codex': () => openCodex(),
  'toggle-sound': () => toggleSound(),
  'reset-progress': () => resetProgress(),
  'category-filter': (button) => setCategoryFilter(button.dataset.value, button),
  'filter-tech': (button) => setCategoryFilter('tech', button),
  'brush-mode': (button) => setBrushMode(button.dataset.value),
  'injector-toggle': (button) => toggleInjector(button.dataset.value),
  'sim-speed': (button) => setSimSpeed(Number(button.dataset.value)),
  'sim-step': () => stepSimOnce(),
  'clear-chamber': () => clearChamber(),
  'load-preset': (button) => loadChamberPreset(button.dataset.value),
  'toggle-gravity': () => toggleGravity(),
  'toggle-thermal': () => toggleThermalVision(),
  'toggle-drain': () => toggleDrain(),
  'bottom-plate': (button) => setBottomPlate(button.dataset.value),
  'switch-quest-tab': (button) => switchQuestTab(button.dataset.value),
  'close-shop': () => closeShop(),
  'close-story': () => closeStory(),
  'close-codex': () => closeCodex(),
  'toggle-quest-hint': (button) => toggleQuestHint(button.dataset.id),
  'buy-element': (button) => buyElement(Number(button.dataset.id)),
  'reroll-order': (button) => rerollOrder(Number(button.dataset.index)),
  'select-blueprint': (button) => selectBP(button.dataset.id),
  'buy-bp-hint': (button) => buyBPHint(button.dataset.id),
  'open-journal': () => openJournal(),
  'open-achievements': () => openAch(),
  'close-ext': () => closeExt(),
  'buy-reaction-hint': (button) => buyRxHint(Number(button.dataset.id)),
  'save-slot': () => saveSlot(),
  'load-slot': () => loadSlot()
};

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  const action = clickActions[button.dataset.action];
  if (!action) return;
  event.preventDefault();
  action(button, event);
});

document.addEventListener('input', (event) => {
  if (event.target.dataset.inputAction === 'filter-elements') filterElements();
  if (event.target.dataset.setting && event.target.type === 'range') changeSetting(event.target);
});
document.addEventListener('change', (event) => {
  if (event.target.dataset.setting && event.target.type === 'checkbox') changeSetting(event.target);
});
window.addEventListener('resize', updateDrawerBackdrop);
updateDrawerBackdrop();

// Связываем модули через явный контейнер зависимостей.
Object.assign(app, {
  physics, W, H,
  toast,
  updateStats,
  saveGame,
  systemsSave,
  systemsLoad,
  orderDeliver,
  axiomSay,
  axiomOnUnlock,
  checkChallengeEvent,
  renderQuests,
  snapshot,
  evaluateQuests,
  populateInjectors,
  renderPalette,
  orderExclusions: ORDER_EXCL,
  getSimSpeed: () => simSpeed,
  markQuestDirty: () => { questDirty = true; }
});
app.renderOverlay = drawBlueprintOverlay;

// Настройки отделены от игрового сохранения и переживают сброс прогресса.
loadPreferences();
syncSettingsControls();

// Дополнительные контракты добавляются до загрузки сохранения,
// чтобы их прогресс тоже восстановился.
initContentExtras();
physics.init();
loadGame();
systemsLoad(saveState.pendingSys);
setLastRank(getRank().idx);

document.getElementById('menu-sound-btn').innerText = `🔊 Звук: ${sfx.enabled ? 'ВКЛ' : 'ВЫКЛ'}`;
renderPalette();
populateInjectors();
evaluateQuests();
renderQuests();
updateStats();
axiomSay(
  'Системы в норме. Я АКСИОМА, ИИ станции. Начнём с первой главы: загляните во вкладку «Кампания».',
  true
);
requestAnimationFrame(gameLoop);
