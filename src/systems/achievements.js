// Достижения и автоматическая проверка условий наград.
import { TYPE } from '../data/elements.js';
import { REACTIONS } from '../data/reactions.js';
import { CS, persistContentState } from './contentState.js';
import { BLUEPRINTS } from './blueprints.js';
import { earn } from './economy.js';
import { sfx } from '../audio/audio.js';
import { app } from '../core/runtime.js';

const U = (snapshot, key) => snapshot.ev[key] || 0;
const keys = (object) => Object.keys(object).length;
export const ACH = [
  ['pyro', '🔥', 'Пироман', '100 детонаций', 300, S => [U(S, 'explosions'), 100]],
  ['pyro2', '☄️', 'Апокалипсис', '500 детонаций', 800, S => [U(S, 'explosions'), 500]],
  ['garden', '🌳', 'Садовник', 'Вырастить 5 деревьев', 300, S => [U(S, 'trees'), 5]],
  ['forest', '🌲', 'Лесной король', 'Вырастить 30 деревьев', 800, S => [U(S, 'trees'), 30]],
  ['colony', '🤖', 'Колонист', '60 ботов одновременно', 400, S => [S.bots, 60]],
  ['pred', '👾', 'Хищная цепь', '10 хищников одновременно', 400, S => [S.hunters, 10]],
  ['volt', '⚡', 'Электрик', '1000 импульсов', 300, S => [U(S, 'sparks'), 1000]],
  ['tesla', '🌩️', 'Тесла', '10000 импульсов', 900, S => [U(S, 'sparks'), 10000]],
  ['dj', '🪩', 'Диджей', 'Зажечь неон 300 раз', 400, S => [U(S, 'neon_lit'), 300]],
  ['coll', '📚', 'Коллекционер', 'Открыть 40 веществ', 600, S => [S.x.unl, 40]],
  ['allel', '📖', 'Полный Гримуар', 'Открыть все вещества', 2000, S => [S.x.unl, S.x.allEl]],
  ['rsch', '🧪', 'Исследователь', '20 реакций в журнале', 500, S => [S.x.rx, 20]],
  ['allrx', '🏅', 'Химик-универсал', 'Все реакции', 1500, S => [S.x.rx, REACTIONS.length]],
  ['sec', '🔮', 'Хранитель тайн', '5 секретов', 700, S => [S.x.sec, 5]],
  ['sec2', '🗝️', 'Мастер тайн', 'Все секреты', 1500, S => [S.x.sec, REACTIONS.filter(r => r.secret).length]],
  ['arch', '📐', 'Архитектор', '5 чертежей', 800, S => [S.x.bp, 5]],
  ['arch2', '🏗️', 'Главный инженер', 'Все чертежи', 2500, S => [S.x.bp, BLUEPRINTS.length]],
  ['rich', '💰', 'Магнат', '10 000 QC за всё время', 600, S => [S.total, 10000]],
  ['rich2', '🏦', 'Олигарх', '30 000 QC за всё время', 1500, S => [S.total, 30000]],
  ['cold', '❄️', 'Нулевой градус', 'Охладить ядро ниже −20 °C', 300, S => [S.heat <= -20 ? 1 : 0, 1]],
  ['hot', '🌋', 'Адское пекло', 'Разогнать ядро до 2000 °C', 500, S => [S.heat >= 2000 ? 1 : 0, 1]],
  ['port', '🌀', 'Телепортатор', 'Переправить 300 частиц порталами', 500, S => [U(S, 'portal_moves'), 300]],
  ['logic', '🧠', 'Логик', 'Вентиль сработал 100 раз', 600, S => [U(S, 'gate'), 100]],
  ['light', '💡', 'Иллюминация', '10 горящих ламп одновременно', 400, S => [S.lampsLit, 10]],
  ['party', '🎆', 'Праздник', '40 салютов', 500, S => [U(S, 'fireworks'), 40]],
  ['anni', '🌌', 'Аннигилятор', '200 аннигиляций', 500, S => [U(S, 'annihilation'), 200]]
];
export function achCheck() {
  const S = app.snapshot();
  ACH.forEach(a => {
    if (CS.ach[a[0]]) return;
    const [c, n] = a[5](S);
    if (c >= n) { CS.ach[a[0]] = 1; earn(a[4]); persistContentState(); sfx.discoveryFanfare(); app.toast(`🏆 ${a[2]}: +${a[4]} QC`, 'gold'); app.axiomSay(`Достижение «${a[2]}». Впечатляет.`); }
  });
}
export function openAch() {
  const S = app.snapshot();
  app.openExt('🏆 Достижения', `<div class="quest-summary">Получено ${keys(CS.ach)} / ${ACH.length}</div>` + ACH.map(a => {
    const done = CS.ach[a[0]], [c, n] = a[5](S);
    return `<div class="ach ${done ? 'done' : ''}"><b>${a[1]} ${a[2]}</b> · +${a[4]} QC<br><span style="color:var(--text-muted)">${a[3]} ${done ? '✓' : `(${Math.min(c, n)}/${n})`}</span></div>`;
  }).join(''));
}
