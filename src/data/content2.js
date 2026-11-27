// content2.js - чертежи со схемой-призраком, журнал реакций, достижения, аномалии, слоты, новые квесты и главы
(function () {
  const T = TYPE, KEY = 'chimera_content_v1';
  const CS = { rx: {}, hint: {}, bp: {}, bph: {}, ach: {} };
  try { Object.assign(CS, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* нет сохранения */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(CS)); } catch (e) { /* ок */ } };
  const nm = (t) => `${ELEMENTS[t].icon} ${ELEMENTS[t].name}`;
  const keys = (o) => Object.keys(o).length;
  const D = (S, B, k) => (S.ev[k] || 0) - (B[k] || 0);   // прирост события с момента выбора чертежа

  // ---------- Стили ----------
  const st = document.createElement('style');
  st.textContent = `.bp-card{border-color:var(--border)}.bp-card.active{border-color:var(--accent-cyan);box-shadow:0 0 12px rgba(0,242,254,.25)}
  .bp-hint{font-size:.7rem;color:#c8d6e5;background:rgba(0,242,254,.07);padding:4px 6px;border-radius:5px}
  .jr{padding:7px 10px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;font-size:.8rem;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
  .jr.found{border-color:rgba(29,209,161,.5);background:rgba(29,209,161,.06)}.jr.secret{border-color:rgba(165,94,234,.5)}.jr small{color:var(--text-muted);width:100%}
  .jr button,.ach button{background:rgba(255,255,255,.08);border:1px solid var(--border);color:#fff;border-radius:5px;font-size:.7rem;padding:2px 8px;cursor:pointer}
  .ach{padding:8px 10px;border:1px solid var(--border);border-radius:8px;margin-bottom:6px;font-size:.8rem}.ach.done{border-color:var(--accent-gold);background:rgba(254,202,87,.07)}
  .slot-ctl{display:flex;gap:4px;align-items:center;font-size:.72rem;color:var(--text-muted)}.slot-ctl select{background:#0d111d;color:#fff;border:1px solid var(--border);border-radius:5px;padding:2px}`;
  document.head.appendChild(st);

  // ---------- Чертежи ----------
  const R = (x, y, w, h, t, soft) => ({ x, y, w, h, t, soft });
  const BLUEPRINTS = [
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

  function selectBP(id) {
    activeBP = activeBP === id ? null : id;
    bpCells = []; bpRatio = 0; bpBase = Object.assign({}, gstat.events);
    if (activeBP) BLUEPRINTS.find(b => b.id === id).shapes.forEach(s => { if (!s.soft) for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) bpCells.push({ i: y * 160 + x, t: s.t }); });
    bpScan(); renderQuests();
  }
  function drawGhost() {
    gg.clearRect(0, 0, 160, 160);
    if (!activeBP) return;
    BLUEPRINTS.find(b => b.id === activeBP).shapes.slice().sort((p, q) => (q.soft ? 1 : 0) - (p.soft ? 1 : 0)).forEach(s => {
      const c = ELEMENTS[s.t].color;
      for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) {
        if (!s.soft && physics.grid[y * 160 + x] === s.t) continue;   // уже на месте
        gg.fillStyle = `rgba(${c[0]},${c[1]},${c[2]},${s.soft ? 0.22 : 0.8})`;
        gg.fillRect(x, y, 1, 1);
      }
    });
  }
  function bpScan() {
    if (!activeBP) return;
    let ok = 0; bpCells.forEach(c => { if (physics.grid[c.i] === c.t) ok++; });
    bpRatio = bpCells.length ? ok / bpCells.length : 0;
    drawGhost();
    const bp = BLUEPRINTS.find(b => b.id === activeBP), [cur, need] = bp.goal(snapshot(), bpBase);
    if (bpRatio >= 0.9 && cur >= need && !CS.bp[bp.id]) {
      CS.bp[bp.id] = 1; earn(bp.reward); sfx.discoveryFanfare(); persist();
      toast(`📐 Чертёж «${bp.title}» выполнен! +${bp.reward} QC`, 'gold');
      axiomSay(`Конструкция «${bp.title}» работает. Вы мыслите как инженер.`, true);
      checkChallengeEvent('blueprints', 1); activeBP = null; drawGhost(); questDirty = true;
    }
  }
  window.selectBP = selectBP;
  window.buyBPHint = (id) => { const n = CS.bph[id] || 0; if (n >= 2 || coins < 25) return; coins -= 25; CS.bph[id] = n + 1; updateStats(); persist(); renderQuests(); };
  function renderBlueprints(box) {
    const done = keys(CS.bp);
    box.innerHTML = `<div class="quest-summary">Чертежи: ${done} / ${BLUEPRINTS.length}. Нажмите «Показать схему»: контур появится на камере. Достаточно собрать форму на 90% и добиться цели.</div>` +
      BLUEPRINTS.map(bp => {
        const act = activeBP === bp.id, fin = CS.bp[bp.id], k = CS.bph[bp.id] || 0;
        let extra = '';
        if (act) {
          const [cur, need] = bp.goal(snapshot(), bpBase), pct = Math.min(100, Math.floor(bpRatio * 100)), g = Math.min(100, Math.floor(cur / need * 100));
          extra = `<div class="quest-prog-row"><span>Форма</span><span>${pct}%</span></div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${pct}%"></div></div>
            <div class="quest-prog-row"><span>${bp.goalText}</span><span>${Math.min(cur, need)}/${need}</span></div><div class="progress-bar-bg"><div class="progress-bar-fill" style="width:${g}%"></div></div>`
            + bp.hints.slice(0, 1 + k).map(h => `<div class="bp-hint">💡 ${h}</div>`).join('')
            + (k < 2 ? `<button type="button" class="btn-tool" onclick="buyBPHint('${bp.id}')">💡 Ещё подсказка (−25 QC)</button>` : '');
        }
        return `<div class="quest-card bp-card ${act ? 'active' : ''} ${fin ? 'completed' : ''}"><div class="quest-top"><span>${bp.title}</span><span>${fin ? '✓' : '📐'}</span></div>
          <div class="quest-desc">${bp.desc}</div><div class="quest-reward">+${bp.reward} QC</div>${extra}
          <button type="button" class="btn-tool" onclick="selectBP('${bp.id}')">${act ? '🙈 Скрыть схему' : '📐 Показать схему'}</button></div>`;
      }).join('');
  }

  // ---------- Журнал реакций ----------
  function openExt(title, html) {
    let m = document.getElementById('ext-modal');
    if (!m) {
      m = document.createElement('div'); m.id = 'ext-modal'; m.className = 'modal-overlay hidden';
      m.innerHTML = '<div class="modal-window"><div class="modal-header"><h2 id="ext-title"></h2><button class="close-btn" onclick="closeExt()">✕</button></div><div id="ext-body" style="overflow-y:auto"></div></div>';
      document.body.appendChild(m);
    }
    document.getElementById('ext-title').textContent = title;
    document.getElementById('ext-body').innerHTML = html;
    m.classList.remove('hidden');
  }
  window.closeExt = () => document.getElementById('ext-modal').classList.add('hidden');
  window.openJournal = () => {
    const sec = REACTIONS.filter(r => r.secret), foundSec = sec.filter(r => CS.rx[r.id]).length;
    openExt('🧪 Журнал реакций', `<div class="quest-summary">Найдено ${keys(CS.rx)} / ${REACTIONS.length} · секретов ${foundSec} / ${sec.length}. Подводите вещества вплотную друг к другу и наблюдайте.</div>` +
      REACTIONS.map(r => {
        if (CS.rx[r.id]) {
          const res = [r.ra, r.rb].filter(v => v).map(nm).join(' + ') || 'без видимых изменений';
          return `<div class="jr found ${r.secret ? 'secret' : ''}">${nm(r.a)} + ${nm(r.b)} → ${res}<small>${r.secret ? '🔮 ' : ''}${r.name}</small></div>`;
        }
        const cost = r.secret ? 60 : 30;
        return `<div class="jr ${r.secret ? 'secret' : ''}">❔ ??? + ??? ${r.secret ? '🔮 секрет' : ''}${CS.hint[r.id] ? `<small>💡 ${r.hint}</small>` : `<button onclick="buyRxHint(${r.id})">🔍 Намёк −${cost} QC</button>`}</div>`;
      }).join(''));
  };
  window.buyRxHint = (id) => {
    const cost = REACTIONS[id].secret ? 60 : 30;
    if (coins < cost) { toast('Не хватает QC', 'red'); return; }
    coins -= cost; CS.hint[id] = 1; updateStats(); persist(); openJournal();
  };
  function onReact(r) {
    if (CS.rx[r.id]) return;
    CS.rx[r.id] = 1;
    const n = keys(CS.rx), reward = r.secret ? 150 : 25;
    earn(reward); persist();
    toast(`${r.secret ? '🔮 Секрет' : '🧪 Реакция'}: ${r.name} (+${reward} QC)`, r.secret ? 'purple' : '');
    checkChallengeEvent('reactions', 1);
    if (r.secret) { checkChallengeEvent('secrets', 1); axiomSay(`«${r.name}»... Я не знала, что так бывает. Записываю.`, true); }
    if (n % 10 === 0) { earn(200); toast(`📘 Журнал: ${n} реакций, бонус +200 QC`, 'gold'); }
  }

  // ---------- Достижения ----------
  const U = (S, k) => S.ev[k] || 0;
  const ACH = [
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
  function achCheck() {
    const S = snapshot();
    ACH.forEach(a => {
      if (CS.ach[a[0]]) return;
      const [c, n] = a[5](S);
      if (c >= n) { CS.ach[a[0]] = 1; earn(a[4]); persist(); sfx.discoveryFanfare(); toast(`🏆 ${a[2]}: +${a[4]} QC`, 'gold'); axiomSay(`Достижение «${a[2]}». Впечатляет.`); }
    });
  }
  window.openAch = () => {
    const S = snapshot();
    openExt('🏆 Достижения', `<div class="quest-summary">Получено ${keys(CS.ach)} / ${ACH.length}</div>` + ACH.map(a => {
      const done = CS.ach[a[0]], [c, n] = a[5](S);
      return `<div class="ach ${done ? 'done' : ''}"><b>${a[1]} ${a[2]}</b> · +${a[4]} QC<br><span style="color:var(--text-muted)">${a[3]} ${done ? '✓' : `(${Math.min(c, n)}/${n})`}</span></div>`;
    }).join(''));
  };

  // ---------- Аномалии: случайные события ----------
  const rnd = (a, b) => a + ((Math.random() * (b - a + 1)) | 0);
  const drop = (t, n) => { for (let i = 0; i < n; i++) physics.set(rnd(5, 154), rnd(2, 6), t); };
  const ANOMALIES = [
    ['☄️ Метеоритный дождь', 'Датчики фиксируют метеориты. Обломки могут оказаться ценными.', () => { drop(T.STONE, 10); drop(T.METAL, 6); const r = Math.random(); physics.set(rnd(20, 140), 3, r < 0.35 ? T.GOLD : r < 0.55 ? T.URANIUM : r < 0.65 ? T.DIAMOND : T.METAL); }],
    ['🌩️ Магнитная буря', 'Магнитная буря! Все проводники под напряжением.', () => { for (let i = 0; i < physics.grid.length; i++) if (CONDUCTORS.has(physics.grid[i]) && physics.life[i] === 0 && Math.random() < 0.2) physics.energize(i % 160, (i / 160) | 0); }],
    ['🔥 Тепловая волна', 'Температура растёт. Держитесь.', () => { physics.reactorHeat += 250; for (let i = 0; i < 25; i++) physics.set(rnd(5, 154), 150, T.FIRE); }],
    ['❄️ Холодная волна', 'Мороз. Хорошее время для льда.', () => { physics.reactorHeat -= 80; drop(T.SNOW, 40); }],
    ['🍄 Споровый дождь', 'С потолка сыплются споры. Не уверена, что это безопасно.', () => drop(T.SPORE, 25)],
    ['🧪 Кислотный туман', 'Кислота конденсируется из воздуха. Закройте ценное.', () => drop(T.ACID, 15)],
    ['✨ Ночь светлячков', 'В камере появились светлячки. Они не опасны.', () => { for (let i = 0; i < 14; i++) physics.set(rnd(10, 150), rnd(20, 120), T.FIREFLY); }],
    ['💎 Кристаллический шторм', 'Кристаллы выросли из ниоткуда. Продавайте быстрее.', () => drop(T.CRYSTAL, 6)]
  ];
  let nextAnomaly = rnd(5400, 9000), ct = 0;
  function runAnomaly() {
    const a = ANOMALIES[(Math.random() * ANOMALIES.length) | 0];
    a[2](); toast(`${a[0]}`, 'purple'); axiomSay(a[1], true); sfx.discoveryFanfare();
    nextAnomaly = rnd(9000, 15000);
  }

  // ---------- Слоты сохранения построек ----------
  function slotUI() {
    const bar = document.querySelector('.chamber-tools');
    if (!bar) return;
    const d = document.createElement('div'); d.className = 'slot-ctl';
    d.innerHTML = 'Слот: <select id="slot-sel"><option>1</option><option>2</option><option>3</option></select><button class="btn secondary" onclick="saveSlot()">💾</button><button class="btn secondary" onclick="loadSlot()">📂</button>';
    bar.appendChild(d);
  }
  window.saveSlot = () => {
    try {
      let bin = ''; for (let i = 0; i < physics.grid.length; i += 8192) bin += String.fromCharCode.apply(null, physics.grid.subarray(i, i + 8192));
      localStorage.setItem('chimera_slot_' + document.getElementById('slot-sel').value, btoa(bin)); toast('💾 Конструкция сохранена', '');
    } catch (e) { toast('Не удалось сохранить', 'red'); }
  };
  window.loadSlot = () => {
    const raw = localStorage.getItem('chimera_slot_' + document.getElementById('slot-sel').value);
    if (!raw) { toast('Слот пуст', 'red'); return; }
    const bin = atob(raw);
    physics.init();
    for (let i = 0; i < bin.length && i < physics.grid.length; i++) { const t = bin.charCodeAt(i); if (!ELEMENTS[t] || ELEMENTS[t].unlocked || t === 0 || t === 1) physics.grid[i] = t; }
    toast('📂 Конструкция загружена (неоткрытые вещества пропущены)', '');
  };

  // ---------- Новые контракты и главы ----------
  const Q = (id, cat, title, desc, target, prereqs, rewardQC, hint) => QUESTS_DATA.push({ id, category: cat, title, desc, target, prereqs, rewardQC, hint, done: false });
  const QC = (id, title, desc, eventType, goal, rewardQC, hint) => QUESTS_DATA.push({ id, category: 'engineering', title, desc, type: 'counter', eventType, current: 0, goal, rewardQC, hint, done: false });
  Q('x_cryo', 'synthesis', 'Холоднее льда', 'Создайте криосмесь.', T.CRYO, [T.SNOW, T.SALT], 350, 'Посолите снег. Соль снижает температуру плавления.');
  Q('x_sapling', 'synthesis', 'Всходы', 'Получите саженец.', T.SAPLING, [T.PLANT, T.WOOD], 250, 'Рядом друг с другом флора и древесина. Нужно терпение.');
  Q('x_sugar', 'synthesis', 'Сладкая химия', 'Получите сахар из растений.', T.SUGAR, [T.ACID], 300, 'Кислота расщепляет флору.');
  Q('x_alcohol', 'synthesis', 'Брожение', 'Получите спирт.', T.ALCOHOL, [T.SUGAR, T.SPORE], 450, 'Сахар + грибы.');
  Q('x_elixir', 'synthesis', 'Жидкий свет', 'Получите эликсир жизни.', T.ELIXIR, [T.FIREFLY], 500, 'Светлячки растворяются в воде. Очень медленно.');
  Q('x_tnt', 'synthesis', 'Динамит', 'Соберите динамит.', T.TNT, [T.GUNPOWDER], 400, 'Порох и древесина вплотную.');
  Q('x_lamp', 'synthesis', 'Да будет свет', 'Получите лампу.', T.LAMP, [T.NEON], 400, 'Неон за стеклом.');
  Q('x_battery', 'synthesis', 'Автономное питание', 'Создайте батарею.', T.BATTERY, [T.GOLD, T.CRYSTAL], 600, 'Кристалл вплотную к золоту.');
  Q('x_diode', 'synthesis', 'Одна сторона', 'Получите диод.', T.DIODE, [T.GOLD, T.METAL], 500, 'Золото и титан рядом.');
  Q('x_neuron', 'synthesis', 'Мыслящий металл', 'Получите нейрон-вентиль.', T.NEURON, [T.BOT], 600, 'Нанобот в контакте с медью.');
  QC('x_trees', 'Лесничий', 'Вырастите 10 деревьев.', 'trees', 10, 500, 'Саженцы на ил. Растут сами.');
  QC('x_gate', 'Логик', 'Вентиль «И» должен сработать 30 раз.', 'gate', 30, 600, 'Постройте чертёж «Вентиль И».');
  QC('x_portal', 'Грузоперевозки', 'Переправьте 150 частиц порталами.', 'portal_moves', 150, 500, 'Купите портал, поставьте два.');
  QC('x_rx', 'Полевые испытания', 'Откройте 15 реакций.', 'reactions', 15, 700, 'Подводите вещества друг к другу. Журнал подскажет.');
  QC('x_sec', 'Тайны реактора', 'Откройте 5 секретных реакций.', 'secrets', 5, 1000, 'Секреты скрыты. Намёки можно купить в журнале.');
  QC('x_bp', 'Чертёжник', 'Выполните 5 чертежей.', 'blueprints', 5, 1500, 'Вкладка «Чертежи».');
  try { const sv = JSON.parse(localStorage.getItem('chimera_save_v2') || '{}').quests || {}; QUESTS_DATA.forEach(q => { if (q.id.startsWith('x_') && sv[q.id]) { q.done = !!sv[q.id][0]; q.current = sv[q.id][1]; } }); } catch (e) { /* ок */ }

  CAMPAIGN.push(
    { title: 'Глава 11. Электрическое сердце', reward: 1200, intro: 'Хватит лазеров. Постройте автономную цепь: источник, диод и свет.', outro: 'Часы идут. Теперь станция сама задаёт ритм.',
      goals: [{ text: 'Получите Батарею', test: has(T.BATTERY) }, { text: 'Получите Лампу', test: has(T.LAMP) }, { text: 'Получите Диод', test: has(T.DIODE) }, { text: 'Выполните чертёж «Кольцевые часы»', test: S => [S.x.bpDone.clock ? 1 : 0, 1] }] },
    { title: 'Глава 12. Логика и телепортация', reward: 1500, intro: 'Настоящие схемы: вентили и порталы. Научите реактор думать.', outro: 'Я наблюдаю собственное устройство со стороны. Странно.',
      goals: [{ text: 'Получите Нейрон-вентиль', test: has(T.NEURON) }, { text: 'Вентиль сработал 20 раз', test: S => [S.ev.gate || 0, 20] }, { text: 'Получите Портал', test: has(T.PORTAL) }, { text: 'Переправьте 100 частиц', test: S => [S.ev.portal_moves || 0, 100] }] },
    { title: 'Глава 13. Живой лес', reward: 1800, intro: 'Выращивайте деревья, колонии и эликсир жизни. Пусть реактор зазеленеет.', outro: 'Лес шумит. Я бы послушала, если бы у меня были уши.',
      goals: [{ text: 'Получите Саженец', test: has(T.SAPLING) }, { text: 'Вырастите 8 деревьев', test: S => [S.ev.trees || 0, 8] }, { text: 'Получите Эликсир жизни', test: has(T.ELIXIR) }, { text: 'Колония: 40 ботов', test: S => [S.bots, 40] }] },
    { title: 'Глава 14. Великий опыт', reward: 5000, intro: 'Последний экзамен. Журнал, секреты, чертежи, богатство.', outro: 'Вы прошли всё. Но реактор бесконечен. Продолжайте.',
      goals: [{ text: 'Откройте 20 реакций', test: S => [S.x.rx, 20] }, { text: 'Откройте 5 секретов', test: S => [S.x.sec, 5] }, { text: 'Выполните 6 чертежей', test: S => [S.x.bp, 6] }, { text: 'Заработайте 15 000 QC', test: S => [S.total, 15000] }] }
  );
  [T.PORTAL, T.FAN, T.TNT, T.BATTERY, T.LAMP, T.DIODE, T.NEURON, T.SAPLING].forEach(t => ORDER_EXCL.add(t));

  // ---------- Врезки в существующий код ----------
  const _snap = window.snapshot;
  window.snapshot = function () {
    const S = _snap(); let nl = 0, ll = 0;
    for (let i = 0; i < physics.grid.length; i++) { const t = physics.grid[i]; if (t === T.NEON && physics.glow[i] > 0) nl++; else if (t === T.LAMP && physics.glow[i] > 0) ll++; }
    S.neonLit = nl; S.lampsLit = ll;
    S.x = { rx: keys(CS.rx), sec: REACTIONS.filter(r => r.secret && CS.rx[r.id]).length, bp: keys(CS.bp), bpDone: CS.bp, unl: Object.values(ELEMENTS).filter(e => e.unlocked && e.id !== 0).length, allEl: Object.keys(ELEMENTS).length - 1 };
    return S;
  };
  const _st = window.systemsTick;
  window.systemsTick = function () {
    _st(); ct++;
    if (ct % 30 === 0) bpScan();
    if (ct % 90 === 0) achCheck();
    if (simSpeed > 0 && --nextAnomaly <= 0) runAnomaly();
  };
  const _rq = window.renderQuests;
  window.renderQuests = function () { if (currentQuestTab === 'blueprints') renderBlueprints(document.getElementById('quest-list')); else _rq(); };
  const _rd = window.render;
  window.render = function () {
    _rd();
    if (activeBP) { ctx.save(); ctx.globalAlpha = 0.5 + 0.25 * Math.sin(animTick * 0.1); ctx.drawImage(ghost, 0, 0); ctx.restore(); }
  };
  physics.events.onReact = onReact;

  // ---------- UI ----------
  const tabs = document.querySelector('.qtabs');
  if (tabs) { const b = document.createElement('button'); b.className = 'btn-tool qtab'; b.dataset.tab = 'blueprints'; b.textContent = '📐 Чертежи'; b.onclick = () => switchQuestTab('blueprints'); tabs.appendChild(b); }
  const top = document.querySelector('.top-actions');
  if (top) top.insertAdjacentHTML('afterbegin', '<button class="btn secondary" onclick="openJournal()">🧪 Журнал</button><button class="btn secondary" onclick="openAch()">🏆 Награды</button>');
  const chips = document.querySelector('.filter-chips');
  if (chips) { const c = document.createElement('button'); c.className = 'chip'; c.textContent = 'Техника'; c.onclick = function () { setCategoryFilter('tech', this); }; chips.appendChild(c); }
  slotUI();
  window.addEventListener('beforeunload', persist);
  renderPalette(); populateInjectors(); evaluateQuests(); renderQuests();
  window.__content2 = { CS, BLUEPRINTS, ACH, ANOMALIES, runAnomaly, selectBP, bpScan, achCheck, onReact };
})();
