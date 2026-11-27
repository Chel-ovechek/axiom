// Дополнительные игровые системы: журнал реакций, аномалии, слоты и расширенные контракты.
import { TYPE, ELEMENTS } from '../data/elements.js';
import { REACTIONS } from '../data/reactions.js';
import { QUESTS_DATA, CAMPAIGN, has } from '../data/quests.js';
import { CONDUCTORS } from '../core/physics.js';
import { CS, persistContentState } from './contentState.js';
import { BLUEPRINTS, bpScan } from './blueprints.js';
import { achCheck } from './achievements.js';
import { economy, earn } from './economy.js';
import { sfx } from '../audio/audio.js';
import { app } from '../core/runtime.js';

const keys = (object) => Object.keys(object).length;
const nm = (type) => `${ELEMENTS[type].icon} ${ELEMENTS[type].name}`;
const rnd = (min, max) => min + ((Math.random() * (max - min + 1)) | 0);

function injectContentStyles() {
  if (document.getElementById('extended-content-styles')) return;
  const style = document.createElement('style');
  style.id = 'extended-content-styles';
  style.textContent = `
    .bp-card{border-color:var(--border)}.bp-card.active{border-color:var(--accent-cyan);box-shadow:0 0 12px rgba(0,242,254,.25)}
    .bp-hint{font-size:.7rem;color:#c8d6e5;background:rgba(0,242,254,.07);padding:4px 6px;border-radius:5px}
    .jr{padding:7px 10px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;font-size:.8rem;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
    .jr.found{border-color:rgba(29,209,161,.5);background:rgba(29,209,161,.06)}.jr.secret{border-color:rgba(165,94,234,.5)}.jr small{color:var(--text-muted);width:100%}
    .jr button,.ach button{background:rgba(255,255,255,.08);border:1px solid var(--border);color:#fff;border-radius:5px;font-size:.7rem;padding:2px 8px;cursor:pointer}
    .ach{padding:8px 10px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;font-size:.8rem}.ach.done{border-color:var(--accent-gold);background:rgba(254,202,87,.07)}
    .slot-ctl{display:flex;gap:4px;align-items:center;font-size:.72rem;color:var(--text-muted)}.slot-ctl select{background:#0d111d;color:#fff;border:1px solid var(--border);border-radius:5px;padding:2px}
  `;
  document.head.appendChild(style);
}

export function openExt(title, html) {
  let modal = document.getElementById('ext-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'ext-modal';
    modal.className = 'modal-overlay hidden';
    modal.innerHTML = '<div class="modal-window"><div class="modal-header"><h2 id="ext-title"></h2><button class="close-btn" data-action="close-ext">✕</button></div><div id="ext-body" style="overflow-y:auto"></div></div>';
    document.body.appendChild(modal);
  }
  document.getElementById('ext-title').textContent = title;
  document.getElementById('ext-body').innerHTML = html;
  modal.classList.remove('hidden');
}

export function closeExt() {
  document.getElementById('ext-modal')?.classList.add('hidden');
}

export function openJournal() {
  const secrets = REACTIONS.filter((reaction) => reaction.secret);
  const foundSecrets = secrets.filter((reaction) => CS.rx[reaction.id]).length;
  openExt('🧪 Журнал реакций',
    `<div class="quest-summary">Найдено ${keys(CS.rx)} / ${REACTIONS.length} · секретов ${foundSecrets} / ${secrets.length}. Подводите вещества вплотную друг к другу и наблюдайте.</div>` +
    REACTIONS.map((reaction) => {
      if (CS.rx[reaction.id]) {
        const result = [reaction.ra, reaction.rb].filter((value) => value).map(nm).join(' + ') || 'без видимых изменений';
        return `<div class="jr found ${reaction.secret ? 'secret' : ''}">${nm(reaction.a)} + ${nm(reaction.b)} → ${result}<small>${reaction.secret ? '🔮 ' : ''}${reaction.name}</small></div>`;
      }
      const cost = reaction.secret ? 60 : 30;
      return `<div class="jr ${reaction.secret ? 'secret' : ''}">❔ ??? + ??? ${reaction.secret ? '🔮 секрет' : ''}${CS.hint[reaction.id] ? `<small>💡 ${reaction.hint}</small>` : `<button data-action="buy-reaction-hint" data-id="${reaction.id}">🔍 Намёк −${cost} QC</button>`}</div>`;
    }).join('')
  );
}

export function buyRxHint(id) {
  const cost = REACTIONS[id].secret ? 60 : 30;
  if (economy.coins < cost) {
    app.toast('Не хватает QC', 'red');
    return;
  }
  economy.coins -= cost;
  CS.hint[id] = 1;
  app.updateStats();
  persistContentState();
  openJournal();
}

function onReact(reaction) {
  if (CS.rx[reaction.id]) return;
  CS.rx[reaction.id] = 1;
  const count = keys(CS.rx);
  const reward = reaction.secret ? 150 : 25;
  earn(reward);
  persistContentState();
  app.toast(`${reaction.secret ? '🔮 Секрет' : '🧪 Реакция'}: ${reaction.name} (+${reward} QC)`, reaction.secret ? 'purple' : '');
  app.checkChallengeEvent('reactions', 1);
  if (reaction.secret) {
    app.checkChallengeEvent('secrets', 1);
    app.axiomSay(`«${reaction.name}»... Я не знала, что так бывает. Записываю.`, true);
  }
  if (count % 10 === 0) {
    earn(200);
    app.toast(`📘 Журнал: ${count} реакций, бонус +200 QC`, 'gold');
  }
}

// ---------- Случайные аномалии ----------
const drop = (type, count) => {
  for (let i = 0; i < count; i++) app.physics.set(rnd(5, 154), rnd(2, 6), type);
};

export const ANOMALIES = [
  ['☄️ Метеоритный дождь', 'Датчики фиксируют метеориты. Обломки могут оказаться ценными.', () => {
    drop(TYPE.STONE, 10);
    drop(TYPE.METAL, 6);
    const roll = Math.random();
    app.physics.set(rnd(20, 140), 3, roll < 0.35 ? TYPE.GOLD : roll < 0.55 ? TYPE.URANIUM : roll < 0.65 ? TYPE.DIAMOND : TYPE.METAL);
  }],
  ['🌩️ Магнитная буря', 'Магнитная буря! Все проводники под напряжением.', () => {
    for (let i = 0; i < app.physics.grid.length; i++) {
      if (CONDUCTORS.has(app.physics.grid[i]) && app.physics.life[i] === 0 && Math.random() < 0.2) {
        app.physics.energize(i % 160, (i / 160) | 0);
      }
    }
  }],
  ['🔥 Тепловая волна', 'Температура растёт. Держитесь.', () => {
    app.physics.reactorHeat += 250;
    for (let i = 0; i < 25; i++) app.physics.set(rnd(5, 154), 150, TYPE.FIRE);
  }],
  ['❄️ Холодная волна', 'Мороз. Хорошее время для льда.', () => {
    app.physics.reactorHeat -= 80;
    drop(TYPE.SNOW, 40);
  }],
  ['🍄 Споровый дождь', 'С потолка сыплются споры. Не уверена, что это безопасно.', () => drop(TYPE.SPORE, 25)],
  ['🧪 Кислотный туман', 'Кислота конденсируется из воздуха. Закройте ценное.', () => drop(TYPE.ACID, 15)],
  ['✨ Ночь светлячков', 'В камере появились светлячки. Они не опасны.', () => {
    for (let i = 0; i < 14; i++) app.physics.set(rnd(10, 150), rnd(20, 120), TYPE.FIREFLY);
  }],
  ['💎 Кристаллический шторм', 'Кристаллы выросли из ниоткуда. Продавайте быстрее.', () => drop(TYPE.CRYSTAL, 6)]
];

let nextAnomaly = rnd(5400, 9000);
let contentTickCount = 0;

export function runAnomaly() {
  const anomaly = ANOMALIES[(Math.random() * ANOMALIES.length) | 0];
  anomaly[2]();
  app.toast(anomaly[0], 'purple');
  app.axiomSay(anomaly[1], true);
  sfx.discoveryFanfare();
  nextAnomaly = rnd(9000, 15000);
}

export function contentTick() {
  contentTickCount++;
  if (contentTickCount % 30 === 0) bpScan();
  if (contentTickCount % 90 === 0) achCheck();
  if (app.getSimSpeed() > 0 && --nextAnomaly <= 0) runAnomaly();
}

// ---------- Слоты сохранения построек ----------
function slotUI() {
  const bar = document.querySelector('.chamber-tools');
  if (!bar || document.getElementById('slot-sel')) return;
  const control = document.createElement('div');
  control.className = 'slot-ctl';
  control.innerHTML = 'Слот: <select id="slot-sel"><option>1</option><option>2</option><option>3</option></select><button class="btn secondary" data-action="save-slot">💾</button><button class="btn secondary" data-action="load-slot">📂</button>';
  bar.appendChild(control);
}

export function saveSlot() {
  try {
    let bin = '';
    for (let i = 0; i < app.physics.grid.length; i += 8192) {
      bin += String.fromCharCode.apply(null, app.physics.grid.subarray(i, i + 8192));
    }
    localStorage.setItem(`chimera_slot_${document.getElementById('slot-sel').value}`, btoa(bin));
    app.toast('💾 Конструкция сохранена', '');
  } catch {
    app.toast('Не удалось сохранить', 'red');
  }
}

export function loadSlot() {
  const raw = localStorage.getItem(`chimera_slot_${document.getElementById('slot-sel').value}`);
  if (!raw) {
    app.toast('Слот пуст', 'red');
    return;
  }
  const bin = atob(raw);
  app.physics.init();
  for (let i = 0; i < bin.length && i < app.physics.grid.length; i++) {
    const type = bin.charCodeAt(i);
    if (!ELEMENTS[type] || ELEMENTS[type].unlocked || type === 0 || type === 1) app.physics.grid[i] = type;
  }
  app.toast('📂 Конструкция загружена (неоткрытые вещества пропущены)', '');
}

// ---------- Дополнительные контракты и главы ----------
function addQuest(id, category, title, desc, target, prereqs, rewardQC, hint) {
  QUESTS_DATA.push({ id, category, title, desc, target, prereqs, rewardQC, hint, done: false });
}
function addCounterQuest(id, title, desc, eventType, goal, rewardQC, hint) {
  QUESTS_DATA.push({ id, category: 'engineering', title, desc, type: 'counter', eventType, current: 0, goal, rewardQC, hint, done: false });
}

function addExtendedQuests() {
  if (QUESTS_DATA.some((quest) => quest.id === 'x_cryo')) return;
  addQuest('x_cryo', 'synthesis', 'Холоднее льда', 'Создайте криосмесь.', TYPE.CRYO, [TYPE.SNOW, TYPE.SALT], 350, 'Посолите снег. Соль снижает температуру плавления.');
  addQuest('x_sapling', 'synthesis', 'Всходы', 'Получите саженец.', TYPE.SAPLING, [TYPE.PLANT, TYPE.WOOD], 250, 'Рядом друг с другом флора и древесина. Нужно терпение.');
  addQuest('x_sugar', 'synthesis', 'Сладкая химия', 'Получите сахар из растений.', TYPE.SUGAR, [TYPE.ACID], 300, 'Кислота расщепляет флору.');
  addQuest('x_alcohol', 'synthesis', 'Брожение', 'Получите спирт.', TYPE.ALCOHOL, [TYPE.SUGAR, TYPE.SPORE], 450, 'Сахар + грибы.');
  addQuest('x_elixir', 'synthesis', 'Жидкий свет', 'Получите эликсир жизни.', TYPE.ELIXIR, [TYPE.FIREFLY], 500, 'Светлячки растворяются в воде. Очень медленно.');
  addQuest('x_tnt', 'synthesis', 'Динамит', 'Соберите динамит.', TYPE.TNT, [TYPE.GUNPOWDER], 400, 'Порох и древесина вплотную.');
  addQuest('x_lamp', 'synthesis', 'Да будет свет', 'Получите лампу.', TYPE.LAMP, [TYPE.NEON], 400, 'Неон за стеклом.');
  addQuest('x_battery', 'synthesis', 'Автономное питание', 'Создайте батарею.', TYPE.BATTERY, [TYPE.GOLD, TYPE.CRYSTAL], 600, 'Кристалл вплотную к золоту.');
  addQuest('x_diode', 'synthesis', 'Одна сторона', 'Получите диод.', TYPE.DIODE, [TYPE.GOLD, TYPE.METAL], 500, 'Золото и титан рядом.');
  addQuest('x_neuron', 'synthesis', 'Мыслящий металл', 'Получите нейрон-вентиль.', TYPE.NEURON, [TYPE.BOT], 600, 'Нанобот в контакте с медью.');
  addCounterQuest('x_trees', 'Лесничий', 'Вырастите 10 деревьев.', 'trees', 10, 500, 'Саженцы на ил. Растут сами.');
  addCounterQuest('x_gate', 'Логик', 'Вентиль «И» должен сработать 30 раз.', 'gate', 30, 600, 'Постройте чертёж «Вентиль И».');
  addCounterQuest('x_portal', 'Грузоперевозки', 'Переправьте 150 частиц порталами.', 'portal_moves', 150, 500, 'Купите портал, поставьте два.');
  addCounterQuest('x_rx', 'Полевые испытания', 'Откройте 15 реакций.', 'reactions', 15, 700, 'Подводите вещества друг к другу. Журнал подскажет.');
  addCounterQuest('x_sec', 'Тайны реактора', 'Откройте 5 секретных реакций.', 'secrets', 5, 1000, 'Секреты скрыты. Намёки можно купить в журнале.');
  addCounterQuest('x_bp', 'Чертёжник', 'Выполните 5 чертежей.', 'blueprints', 5, 1500, 'Вкладка «Чертежи».');

  try {
    const savedQuests = JSON.parse(localStorage.getItem('chimera_save_v2') || '{}').quests || {};
    QUESTS_DATA.forEach((quest) => {
      if (quest.id.startsWith('x_') && savedQuests[quest.id]) {
        quest.done = !!savedQuests[quest.id][0];
        quest.current = savedQuests[quest.id][1];
      }
    });
  } catch {
    // Игровые квесты остаются доступны без чтения старого сохранения.
  }
}

function addExtendedCampaign() {
  if (CAMPAIGN.some((chapter) => chapter.title === 'Глава 11. Электрическое сердце')) return;
  CAMPAIGN.push(
    {
      title: 'Глава 11. Электрическое сердце', reward: 1200,
      intro: 'Хватит лазеров. Постройте автономную цепь: источник, диод и свет.',
      outro: 'Часы идут. Теперь станция сама задаёт ритм.',
      goals: [
        { text: 'Получите Батарею', test: has(TYPE.BATTERY) },
        { text: 'Получите Лампу', test: has(TYPE.LAMP) },
        { text: 'Получите Диод', test: has(TYPE.DIODE) },
        { text: 'Выполните чертёж «Кольцевые часы»', test: (S) => [S.x.bpDone.clock ? 1 : 0, 1] }
      ]
    },
    {
      title: 'Глава 12. Логика и телепортация', reward: 1500,
      intro: 'Настоящие схемы: вентили и порталы. Научите реактор думать.',
      outro: 'Я наблюдаю собственное устройство со стороны. Странно.',
      goals: [
        { text: 'Получите Нейрон-вентиль', test: has(TYPE.NEURON) },
        { text: 'Вентиль сработал 20 раз', test: (S) => [S.ev.gate || 0, 20] },
        { text: 'Получите Портал', test: has(TYPE.PORTAL) },
        { text: 'Переправьте 100 частиц', test: (S) => [S.ev.portal_moves || 0, 100] }
      ]
    },
    {
      title: 'Глава 13. Живой лес', reward: 1800,
      intro: 'Выращивайте деревья, колонии и эликсир жизни. Пусть реактор зазеленеет.',
      outro: 'Лес шумит. Я бы послушала, если бы у меня были уши.',
      goals: [
        { text: 'Получите Саженец', test: has(TYPE.SAPLING) },
        { text: 'Вырастите 8 деревьев', test: (S) => [S.ev.trees || 0, 8] },
        { text: 'Получите Эликсир жизни', test: has(TYPE.ELIXIR) },
        { text: 'Колония: 40 ботов', test: (S) => [S.bots, 40] }
      ]
    },
    {
      title: 'Глава 14. Великий опыт', reward: 5000,
      intro: 'Последний экзамен. Журнал, секреты, чертежи, богатство.',
      outro: 'Вы прошли всё. Но реактор бесконечен. Продолжайте.',
      goals: [
        { text: 'Откройте 20 реакций', test: (S) => [S.x.rx, 20] },
        { text: 'Откройте 5 секретов', test: (S) => [S.x.sec, 5] },
        { text: 'Выполните 6 чертежей', test: (S) => [S.x.bp, 6] },
        { text: 'Заработайте 15 000 QC', test: (S) => [S.total, 15000] }
      ]
    }
  );
}

export function extendSnapshot(snapshot) {
  let neonLit = 0;
  let lampsLit = 0;
  for (let i = 0; i < app.physics.grid.length; i++) {
    const type = app.physics.grid[i];
    if (type === TYPE.NEON && app.physics.glow[i] > 0) neonLit++;
    else if (type === TYPE.LAMP && app.physics.glow[i] > 0) lampsLit++;
  }
  snapshot.neonLit = neonLit;
  snapshot.lampsLit = lampsLit;
  snapshot.x = {
    rx: keys(CS.rx),
    sec: REACTIONS.filter((reaction) => reaction.secret && CS.rx[reaction.id]).length,
    bp: keys(CS.bp),
    bpDone: CS.bp,
    unl: Object.values(ELEMENTS).filter((element) => element.unlocked && element.id !== 0).length,
    allEl: Object.keys(ELEMENTS).length - 1
  };
  return snapshot;
}

export function initContentExtras() {
  injectContentStyles();
  addExtendedQuests();
  addExtendedCampaign();
  [TYPE.PORTAL, TYPE.FAN, TYPE.TNT, TYPE.BATTERY, TYPE.LAMP, TYPE.DIODE, TYPE.NEURON, TYPE.SAPLING]
    .forEach((type) => app.orderExclusions.add(type));

  const tabs = document.querySelector('.qtabs');
  if (tabs && !tabs.querySelector('[data-tab="blueprints"]')) {
    const button = document.createElement('button');
    button.className = 'btn-tool qtab';
    button.dataset.tab = 'blueprints';
    button.textContent = '📐 Чертежи';
    button.dataset.action = 'switch-quest-tab';
    button.dataset.value = 'blueprints';
    tabs.appendChild(button);
  }

  const top = document.querySelector('.top-actions');
  if (top && !top.querySelector('[data-action="open-journal"]')) {
    top.insertAdjacentHTML('afterbegin',
      '<button class="btn secondary" data-action="open-journal">🧪 Журнал</button><button class="btn secondary" data-action="open-achievements">🏆 Награды</button>');
  }

  const chips = document.querySelector('.filter-chips');
  if (chips && !chips.querySelector('[data-action="filter-tech"]')) {
    const chip = document.createElement('button');
    chip.className = 'chip';
    chip.textContent = 'Техника';
    chip.dataset.action = 'filter-tech';
    chips.appendChild(chip);
  }

  slotUI();
  app.openExt = openExt;
  app.extendSnapshot = extendSnapshot;
  app.physics.events.onReact = onReact;
  window.addEventListener('beforeunload', persistContentState);
}
