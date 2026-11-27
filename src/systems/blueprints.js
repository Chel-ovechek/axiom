// Чертежи: схемы, прогресс сборки, подсказки и проверка целей.
import { TYPE, ELEMENTS } from '../data/elements.js';
import { CS, persistContentState } from './contentState.js';
import { economy, earn } from './economy.js';
import { saveState } from './save.js';
import { sfx } from '../audio/audio.js';
import { app } from '../core/runtime.js';

const T = TYPE;
const keys = (object) => Object.keys(object).length;
const D = (snapshot, base, key) => (snapshot.ev[key] || 0) - (base[key] || 0);

const R = (x, y, w, h, t, soft) => ({ x, y, w, h, t, soft });
export const BLUEPRINTS = [
  { id: 'bowl', title: 'Чаша', reward: 150, desc: 'Простой резервуар. Основа любой установки.',
    shapes: [R(45, 140, 71, 2, T.WALL), R(45, 110, 2, 32, T.WALL), R(114, 110, 2, 32, T.WALL), R(47, 118, 67, 22, T.WATER, 1)],
    goalText: 'Налейте 200+ воды', goal: (S) => [S.count[T.WATER], 200],
    hints: ['Рисуйте стены материалом «Барьер»: дно и два борта.', 'Воду лейте внутрь (форсунка A подойдёт).', 'Следите, чтобы в углах не было щелей.'] },
  { id: 'nursery', title: 'Питомник', reward: 250, desc: 'Ил, борта и саженцы. Выращиваем настоящие деревья.',
    shapes: [R(45, 140, 71, 3, T.MUD), R(45, 143, 71, 1, T.WALL), R(45, 120, 2, 24, T.WALL), R(114, 120, 2, 24, T.WALL), R(60, 139, 1, 1, T.SAPLING, 1), R(75, 139, 1, 1, T.SAPLING, 1), R(90, 139, 1, 1, T.SAPLING, 1), R(105, 139, 1, 1, T.SAPLING, 1)],
    goalText: 'Вырастите 3 дерева', goal: (S, B) => [D(S, B, 'trees'), 3],
    hints: ['Саженец: Флора + Древесина рядом друг с другом (долго) или найдите иначе.', 'Саженцы кладите на ил. Им нужна опора снизу.', 'Подождите: дереву нужно ~3 секунды на рост.'] },
  { id: 'electro', title: 'Электролизёр', reward: 350, desc: 'Бак с двумя электродами. Ток разлагает воду на водород.',
    shapes: [R(50, 135, 61, 2, T.WALL), R(50, 105, 2, 32, T.WALL), R(109, 105, 2, 32, T.WALL), R(60, 107, 40, 1, T.COPPER), R(60, 108, 2, 26, T.COPPER), R(98, 108, 2, 26, T.COPPER), R(53, 112, 56, 23, T.WATER, 1)],
    goalText: 'Получите 10+ водорода', goal: (S) => [S.count[T.HYDROGEN], 10],
    hints: ['Электроды из меди: два стержня и перемычка сверху.', 'Налейте воду между стержнями.', 'Импульс лазером на перемычку. Или опустите Батарею в воду: она сама разложит воду.'] },
  { id: 'neon', title: 'Неоновая вывеска', reward: 400, desc: 'Стеклянная трубка с неоном и проводом снизу.',
    shapes: [R(50, 128, 60, 1, T.GLASS), R(50, 128, 1, 7, T.GLASS), R(109, 128, 1, 7, T.GLASS), R(50, 134, 60, 1, T.COPPER), R(51, 129, 58, 5, T.NEON, 1), R(49, 134, 1, 1, T.BATTERY, 1)],
    goalText: 'Зажгите 25+ клеток неона', goal: (S) => [S.neonLit, 25],
    hints: ['Трубка: стекло сверху и по краям, снизу медный провод.', 'Неон получается из остывающей плазмы. Заполните трубку.', 'Поставьте Батарею вплотную к концу провода: импульсы зажгут неон.'] },
  { id: 'clock', title: 'Кольцевые часы', reward: 600, desc: 'Медное кольцо с диодом: импульс бежит по кругу, не затухая.',
    shapes: [R(60, 110, 20, 1, T.COPPER), R(80, 110, 1, 1, T.DIODE), R(81, 110, 20, 1, T.COPPER), R(60, 130, 41, 1, T.COPPER), R(60, 111, 1, 19, T.COPPER), R(100, 111, 1, 19, T.COPPER), R(59, 120, 1, 1, T.BATTERY, 1)],
    goalText: 'Накопите 300 импульсов', goal: (S, B) => [D(S, B, 'sparks'), 300],
    hints: ['Замкните медный прямоугольник 41×21.', 'В верхнюю сторону поставьте Диод: он пропускает только вправо.', 'Батарея слева запускает импульс. Диод не даёт ему вернуться.'] },
  { id: 'greenhouse', title: 'Теплица', reward: 600, desc: 'Стеклянный купол с илом, растениями и колонией ботов.',
    shapes: [R(50, 110, 60, 1, T.GLASS), R(50, 110, 1, 31, T.GLASS), R(109, 110, 1, 31, T.GLASS), R(50, 141, 60, 3, T.MUD), R(50, 144, 60, 1, T.WALL), R(55, 136, 50, 5, T.PLANT, 1), R(70, 138, 20, 3, T.WATER, 1)],
    goalText: 'Колония из 12+ ботов', goal: (S) => [S.bots, 12],
    hints: ['Купол из стекла: крыша и две стены на иле.', 'Внутри посадите флору и налейте воду.', 'Запустите нескольких ботов. Размножатся сами, пока хватает еды.'] },
  { id: 'forge', title: 'Кузница', reward: 700, desc: 'Лавовая ванна и титановая болванка. Расплавляем металл.',
    shapes: [R(45, 120, 2, 23, T.WALL), R(113, 120, 2, 23, T.WALL), R(45, 142, 69, 2, T.WALL), R(47, 134, 30, 8, T.LAVA, 1), R(78, 139, 12, 3, T.METAL, 1)],
    goalText: 'Получите 15+ жидкой стали', goal: (S) => [S.count[T.MOLTEN_METAL], 15],
    hints: ['Пол и стены по бокам из «Барьера» (камень плавится от лавы).', 'Лава слева, титановая болванка вплотную к ней.', 'Лава плавит титан. Подождите несколько секунд.'] },
  { id: 'launch', title: 'Пусковая площадка', reward: 800, desc: 'Узкая шахта и салютный заряд на дне.',
    shapes: [R(78, 100, 1, 46, T.WALL), R(82, 100, 1, 46, T.WALL), R(78, 146, 5, 1, T.WALL), R(79, 141, 3, 5, T.FIREWORK, 1)],
    goalText: 'Запустите 3 салюта', goal: (S, B) => [D(S, B, 'fireworks'), 3],
    hints: ['Две вертикальные стены и дно: шахта шириной 3.', 'Засыпьте салютный заряд (Порох + Неон) на дно.', 'Подожгите огнём или искрой. Ракета взлетит и разорвётся.'] },
  { id: 'and', title: 'Вентиль «И»', reward: 1000, desc: 'Две батареи, два провода одной длины и нейрон. Лампа загорится, только если импульсы придут вместе.',
    shapes: [R(50, 120, 29, 1, T.COPPER), R(79, 120, 1, 5, T.COPPER), R(50, 130, 29, 1, T.COPPER), R(79, 126, 1, 5, T.COPPER), R(79, 125, 1, 1, T.NEURON), R(80, 125, 20, 1, T.COPPER), R(100, 125, 1, 1, T.LAMP), R(49, 120, 1, 1, T.BATTERY, 1), R(49, 130, 1, 1, T.BATTERY, 1)],
    goalText: 'Вентиль сработает 3 раза', goal: (S, B) => [D(S, B, 'gate'), 3],
    hints: ['Два провода (верхний и нижний) должны быть одинаковой длины.', 'Они сходятся с двух сторон в Нейрон-вентиль. Дальше провод к Лампе.', 'Батареи синхронны, поэтому импульсы придут одновременно.'] },
  { id: 'gate', title: 'Врата', reward: 800, desc: 'Пара порталов: сыпьте песок в один, получайте из другого.',
    shapes: [R(60, 112, 2, 2, T.PORTAL), R(100, 138, 2, 2, T.PORTAL), R(60, 100, 2, 10, T.SAND, 1)],
    goalText: 'Переправьте 40 частиц', goal: (S, B) => [D(S, B, 'portal_moves'), 40],
    hints: ['Портал продаётся в магазине экзотики.', 'Нужно два портала 2×2, один высоко, другой внизу.', 'Сыпьте песок на верхний портал: он выйдет из нижнего.'] },
  { id: 'reactor', title: 'Реактор «Феникс»', reward: 1500, desc: 'Урановые стержни в баке с водой. Греем, но не выпариваем.',
    shapes: [R(40, 100, 2, 45, T.WALL), R(119, 100, 2, 45, T.WALL), R(40, 145, 81, 2, T.WALL), R(60, 115, 3, 28, T.URANIUM), R(78, 115, 3, 28, T.URANIUM), R(96, 115, 3, 28, T.URANIUM), R(42, 108, 77, 1, T.COPPER), R(42, 110, 77, 35, T.WATER, 1)],
    goalText: '800 °C при 100+ воды в баке', goal: (S) => [(S.heat >= 800 && S.count[T.WATER] >= 100) ? 1 : 0, 1],
    hints: ['Бак из стен, три урановых стержня внутри.', 'Вода как охладитель. Включите форсунку, чтобы она не заканчивалась.', 'Уран греет воду, пар уходит вверх. Держите баланс подпитки.'] }
];
let activeBP = null, bpCells = [], bpBase = {}, bpRatio = 0;
const ghost = document.createElement('canvas'); ghost.width = 160; ghost.height = 160;
const gg = ghost.getContext('2d');

export function selectBP(id) {
  activeBP = activeBP === id ? null : id;
  bpCells = []; bpRatio = 0; bpBase = Object.assign({}, saveState.gstat.events);
  if (activeBP) BLUEPRINTS.find(b => b.id === id).shapes.forEach(s => { if (!s.soft) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) bpCells.push({ i: y * 160 + x, t: s.t }); });
  bpScan(); app.renderQuests();
}
function drawGhost() {
  gg.clearRect(0, 0, 160, 160);
  if (!activeBP) return;
  BLUEPRINTS.find(b => b.id === activeBP).shapes.slice().sort((p, q) => (q.soft ? 1 : 0) - (p.soft ? 1 : 0)).forEach(s => {
    const c = ELEMENTS[s.t].color;
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) {
      if (!s.soft && app.physics.grid[y * 160 + x] === s.t) continue;   // уже на месте
      gg.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${s.soft ? 0.22 : 0.8})`;
      gg.fillRect(x, y, 1, 1);
    }
  });
}
export function bpScan() {
  if (!activeBP) return;
  let ok = 0; bpCells.forEach(c => { if (app.physics.grid[c.i] === c.t) ok++; });
  bpRatio = bpCells.length ? ok / bpCells.length : 0;
  drawGhost();
  const bp = BLUEPRINTS.find(b => b.id === activeBP), [cur, need] = bp.goal(app.snapshot(), bpBase);
  if (bpRatio >= 0.9 && cur >= need && !CS.bp[bp.id]) {
    CS.bp[bp.id] = 1; earn(bp.reward); sfx.discoveryFanfare(); persistContentState();
    app.toast(`📐 Чертёж «${bp.title}» выполнен! +${bp.reward} QC`, 'gold');
    app.axiomSay(`Конструкция «${bp.title}» работает. Вы мыслите как инженер.`, true);
    app.checkChallengeEvent('blueprints', 1); activeBP = null; drawGhost(); app.markQuestDirty();
  }
}
  export function buyBPHint(id) {
const n = CS.bph[id] || 0;
if (n >= 2 || economy.coins < 25) return;
economy.coins -= 25;
CS.bph[id] = n + 1;
app.updateStats();
persistContentState();
app.renderQuests();
}
export function renderBlueprints(box) {
  const done = keys(CS.bp);
  box.innerHTML = `<div class="quest-summary">Чертежи: ${done} / ${BLUEPRINTS.length}. Нажмите «Показать схему»: контур появится на камере. Достаточно собрать форму на 90% и добиться цели.</div>` +
    BLUEPRINTS.map(bp => {
      const act = activeBP === bp.id, fin = CS.bp[bp.id], k = CS.bph[bp.id] || 0;
      let extra = '';
      if (act) {
        const [cur, need] = bp.goal(app.snapshot(), bpBase), pct = Math.min(100, Math.floor(bpRatio * 100)), g = Math.min(100, Math.floor(cur / need * 100));
        extra = `<div class="quest-prog-row"><span>Форма</span><span>${pct}%</span></div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
          <div class="quest-prog-row"><span>${bp.goalText}</span><span>${Math.min(cur, need)}/${need}</span></div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${g}%"></div></div>`
          + bp.hints.slice(0, 1 + k).map(h => `<div class="bp-hint">💡 ${h}</div>`).join('')
          + (k < 2 ? `<button type="button" class="btn-tool" data-action="buy-bp-hint" data-id="${bp.id}">💡 Ещё подсказка (−25 QC)</button>` : '');
      }
      return `<div class="quest-card bp-card ${act ? 'active' : ''} ${fin ? 'completed' : ''}"><div class="quest-top"><span>${bp.title}</span><span>${fin ? '✓' : '📐'}</span></div>
        <div class="quest-desc">${bp.desc}</div><div class="quest-reward">+${bp.reward} QC</div>${extra}
        <button type="button" class="btn-tool" data-action="select-blueprint" data-id="${bp.id}">${act ? '🙈 Скрыть схему' : '📐 Показать схему'}</button></div>`;
    }).join('');
}


export function drawBlueprintOverlay(context, tick) {
  if (!activeBP) return;
  context.save();
  context.globalAlpha = 0.5 + 0.25 * Math.sin(tick * 0.1);
  context.drawImage(ghost, 0, 0);
  context.restore();
}

export function isBlueprintActive() {
  return activeBP !== null;
}
