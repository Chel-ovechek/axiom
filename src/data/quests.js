// quests.js - сюжетные главы, ранги, контракты и условия открытия.
import { TYPE } from './elements.js';
import './reactions.js'; // регистрирует дополнительные типы до создания контрактов

export const QUESTS_DATA = [
  // --- ТИР 1: Базовый синтез ---
  {
    id: 'steam', category: 'synthesis', title: 'Паровой котел',
    desc: 'Заставьте воду закипеть и превратиться в газообразный Пар.',
    target: TYPE.STEAM, prereqs: [], rewardQC: 150,
    hint: 'Нагрейте воду огнем или нижней термоплитой.', done: false
  },
  {
    id: 'mud', category: 'synthesis', title: 'Первичный ил',
    desc: 'Смешайте сыпучий песок с каплями воды.',
    target: TYPE.MUD, prereqs: [], rewardQC: 150,
    hint: 'Насыпьте песок прямо в воду.', done: false
  },
  {
    id: 'glass', category: 'synthesis', title: 'Кварцевое стекло',
    desc: 'Прокалите песок мощным огнем до состояния прозрачного стекла.',
    target: TYPE.GLASS, prereqs: [], rewardQC: 200,
    hint: 'Подайте огонь прямо на песчинки.', done: false
  },
  {
    id: 'spore', category: 'synthesis', title: 'Культивация спор',
    desc: 'Вырастите мицелий грибов в стоячей воде на подушке из ила.',
    target: TYPE.SPORE, prereqs: [TYPE.MUD], rewardQC: 250,
    hint: 'Оставьте ил настаиваться в стоячей воде.', done: false
  },
  {
    id: 'acid', category: 'synthesis', title: 'Экстракция кислоты',
    desc: 'Получите ядовитую концентрированную кислоту из спор.',
    target: TYPE.ACID, prereqs: [TYPE.SPORE], rewardQC: 350,
    hint: 'Налейте воду прямо на скопление фиолетового мицелия!', done: false
  },
  {
    id: 'oil', category: 'synthesis', title: 'Синтез углеводородов',
    desc: 'Получите горючую Нефть путем разложения биомассы.',
    target: TYPE.OIL, prereqs: [TYPE.MUD], rewardQC: 300,
    hint: 'Поместите растение на слой влажного ила.', done: false
  },
  {
    id: 'metal', category: 'synthesis', title: 'Металлургия',
    desc: 'Выплавьте Титановый сплав из кремния лавовым жаром.',
    target: TYPE.METAL, prereqs: [], rewardQC: 400,
    hint: 'Залейте песок раскаленной текучей лавой.', done: false
  },
  {
    id: 'gunpowder', category: 'synthesis', title: 'Черный порох',
    desc: 'Спеките порох из пепла и песка.',
    target: TYPE.GUNPOWDER, prereqs: [TYPE.ASH], rewardQC: 350,
    hint: 'Смешайте пепел с песком и прогрейте пламенем.', done: false
  },
  {
    id: 'nitro', category: 'synthesis', title: 'Нестабильное нитро',
    desc: 'Синтезируйте жидкий нитроглицерин соединением кислоты и нефти.',
    target: TYPE.NITRO, prereqs: [TYPE.OIL], rewardQC: 500,
    hint: 'Капните полученную кислоту прямо в слой нефти!', done: false
  },
  {
    id: 'plasma', category: 'synthesis', title: 'Квантовая плазма',
    desc: 'Добейтесь ионизации плазмы воздействием импульса на уран.',
    target: TYPE.PLASMA, prereqs: [], rewardQC: 650,
    hint: 'Пропустите ток по проводу к Урану-238 или ударьте его лазером.', done: false
  },
  {
    id: 'snow', category: 'synthesis', title: 'Первый снегопад',
    desc: 'Получите снег из пара и холода.',
    target: TYPE.SNOW, prereqs: [TYPE.STEAM], rewardQC: 200,
    hint: 'Включите плиту «Мороз», когда над ней поднимается пар. Или соедините пар со льдом.', done: false
  },
  {
    id: 'coal', category: 'synthesis', title: 'Каменноугольный период',
    desc: 'Превратите древесину в уголь жаром лавы.',
    target: TYPE.COAL, prereqs: [TYPE.METAL], rewardQC: 300,
    hint: 'Положите брус дерева рядом с лавой.', done: false
  },
  {
    id: 'neon', category: 'synthesis', title: 'Холодный свет',
    desc: 'Дождитесь, пока остывающая плазма породит инертный неон.',
    target: TYPE.NEON, prereqs: [TYPE.PLASMA], rewardQC: 500,
    hint: 'Плазма иногда остывает в неон. Нужно много плазмы: поддерживайте разряд на уране.', done: false
  },
  {
    id: 'firefly', category: 'synthesis', title: 'Искра жизни',
    desc: 'Выведите светлячков из мицелия и флоры.',
    target: TYPE.FIREFLY, prereqs: [TYPE.SPORE], rewardQC: 400,
    hint: 'Насыпьте мицелий прямо на растения. Не заливайте водой: он станет кислотой.', done: false
  },
  {
    id: 'diamond', category: 'synthesis', title: 'Под давлением',
    desc: 'Выращивайте алмаз из угля в кольце лавы.',
    target: TYPE.DIAMOND, prereqs: [TYPE.COAL], rewardQC: 900,
    hint: 'Уголь должен быть окружён плотным веществом со всех сторон и касаться лавы. Зажмите его в колбе.', done: false
  },

  // --- ИНЖЕНЕРНЫЕ ИСПЫТАНИЯ ---
  {
    id: 'eng_sparks', category: 'engineering', title: 'Замкнутая электроцепь',
    desc: 'Сгенерируйте 60 импульсов тока, текущих по металлу или воде.',
    type: 'counter', eventType: 'sparks', current: 0, goal: 60, rewardQC: 300,
    hint: 'Постройте провод из меди или титана и коснитесь его огнём или лазером.', done: false
  },
  {
    id: 'eng_blast', category: 'engineering', title: 'Сейсмоудар',
    desc: 'Произведите серию из 20 детонаций пороха или нитро.',
    type: 'counter', eventType: 'explosions', current: 0, goal: 20, rewardQC: 400,
    hint: 'Взрывайте нитро или порох огнём, лазером или током по проводу.', done: false
  },
  {
    id: 'eng_freeze', category: 'engineering', title: 'Крио-консервация',
    desc: 'Заморозьте 100 пикселей льда с помощью морозной термоплиты.',
    type: 'counter', eventType: 'freeze_water', current: 0, goal: 100, rewardQC: 350,
    hint: 'Залейте дно водой и включите режим "❄️ Мороз".', done: false
  },
  {
    id: 'eng_annihilate', category: 'engineering', title: 'Аннигилятор',
    desc: 'Уничтожьте 60 пикселей материи в сингулярности антивещества.',
    type: 'counter', eventType: 'annihilation', current: 0, goal: 60, rewardQC: 500,
    hint: 'Сбросьте щепотку антиматерии на любое вещество.', done: false
  },
  {
    id: 'eng_sell', category: 'engineering', title: 'Лабораторный бизнес',
    desc: 'Продайте 300 пикселей вещества через люк-утилизатор.',
    type: 'counter', eventType: 'sold', current: 0, goal: 300, rewardQC: 300,
    hint: 'Откройте «Люк» и подавайте форсункой то, что выгодно продавать. Спрос падает, если продавать одно и то же.', done: false
  },
  {
    id: 'eng_neon', category: 'engineering', title: 'Неоновая вывеска',
    desc: 'Зажгите 80 раз неоновый газ током.',
    type: 'counter', eventType: 'neon_lit', current: 0, goal: 80, rewardQC: 600,
    hint: 'Заполните неоном колбу, проложите рядом медный провод и запустите по нему импульс.', done: false
  },
  {
    id: 'eng_overheat', category: 'engineering', title: 'На грани плавления',
    desc: 'Разгоните ядро реактора до 1000 °C.',
    type: 'counter', eventType: 'overheat', current: 0, goal: 1, rewardQC: 450,
    hint: 'Нагрев плитой, лава, уран и серия взрывов. Следите за температурой.', done: false
  },
  {
    id: 'eng_clone', category: 'engineering', title: 'Конвейер',
    desc: 'Клонер должен произвести 1500 копий вещества.',
    type: 'counter', eventType: 'cloned', current: 0, goal: 1500, rewardQC: 700,
    hint: 'Купите Клонер в магазине и коснитесь им любого вещества.', done: false
  },
  { id: 'bot', category: 'synthesis', title: 'Искра разума', desc: 'Оживите флору электричеством и получите нанобота.',
    target: TYPE.BOT, prereqs: [TYPE.PLANT], rewardQC: 500, hint: 'Коснитесь растения лазером, искрой или заряженным проводом.', done: false },
  { id: 'hunter', category: 'synthesis', title: 'Мутация', desc: 'Облучите нанобота плазмой и получите хищника-дрона.',
    target: TYPE.HUNTER, prereqs: [TYPE.BOT, TYPE.PLASMA], rewardQC: 700, hint: 'У плазмы шанс мутировать бота ~30%. Остальные погибнут.', done: false },
  { id: 'salt', category: 'synthesis', title: 'Соль земли', desc: 'Выделите соль, растворяя базальт кислотой.',
    target: TYPE.SALT, prereqs: [TYPE.ACID], rewardQC: 350, hint: 'Капайте кислоту на камень. Иногда рождается соль.', done: false },
  { id: 'hydrogen', category: 'synthesis', title: 'Электролиз', desc: 'Разложите воду током на водород.',
    target: TYPE.HYDROGEN, prereqs: [TYPE.METAL], rewardQC: 450, hint: 'Проведите импульс по проводу, опущенному в воду.', done: false },
  { id: 'gold', category: 'synthesis', title: 'Философский камень', desc: 'Превратите ртуть в золото.',
    target: TYPE.GOLD, prereqs: [TYPE.PLASMA, TYPE.MERCURY], rewardQC: 800, hint: 'Ртуть покупается. Подведите к ней плазму.', done: false },
  { id: 'thermite', category: 'synthesis', title: 'Горячая смесь', desc: 'Смешайте ржавчину и пепел.',
    target: TYPE.THERMITE, prereqs: [TYPE.RUST, TYPE.ASH], rewardQC: 450, hint: 'Нужны ржавчина (титан в воде) и пепел (сгоревшая флора).', done: false },
  { id: 'mold', category: 'synthesis', title: 'Биологическая угроза', desc: 'Заразите дерево мицелием.',
    target: TYPE.MOLD, prereqs: [TYPE.SPORE], rewardQC: 350, hint: 'Насыпьте мицелий на древесину.', done: false },
  { id: 'eng_births', category: 'engineering', title: 'Демография', desc: 'Колония должна дать 150 рождений.',
    type: 'counter', eventType: 'births', current: 0, goal: 150, rewardQC: 500, hint: 'Кормите ботов: выращивайте флору поливом.', done: false },
  { id: 'eng_fireworks', category: 'engineering', title: 'Праздник на станции', desc: 'Запустите 10 салютов.',
    type: 'counter', eventType: 'fireworks', current: 0, goal: 10, rewardQC: 600, hint: 'Порох рядом с неоном даёт салютный заряд. Подожгите его.', done: false }
];

export const STORY_LOGS = [
  { id: 1, reqQC: 200, title: 'Запись 01: Инициация протокола',
    text: 'Лаборатория реактора вышла на стабильную орбиту. Доступны базовые силикаты и теплоносители. Совет ожидает синтеза органических соединений.' },
  { id: 2, reqQC: 600, title: 'Запись 02: Кислотная вытяжка',
    text: 'Получен мицелий грибов. При гидролизе он выделяет едкую кислоту, способную растворять даже базальт. Не допускайте контакта с обшивкой!' },
  { id: 3, reqQC: 1200, title: 'Запись 03: Взрывной катализ',
    text: 'Кислота и нефть дали нестабильное нитро. Детонационная волна разрушает любые органические связи. Курьерам запрещено трясти контейнеры.' },
  { id: 4, reqQC: 2000, title: 'Запись 04: Тихий свет',
    text: 'В лаборатории замечены светлящиеся точки. Они не числятся в реестре, но реагируют на тепло и избегают огня. Совет решил оставить их под наблюдением.' },
  { id: 5, reqQC: 3200, title: 'Запись 05: Квантовый барьер',
    text: 'Плазменный синтез открыл путь к антиматерии. Мы прикоснулись к первичной сингулярности Вселенной.' },
  { id: 6, reqQC: 5000, title: 'Запись 06: Давление и время',
    text: 'Алмазные кристаллы растут там, где лава сжимает уголь. Станция «Аксиома-9» теперь экспортирует их по всей системе.' },
  { id: 7, reqQC: 8000, title: 'Запись 07: Эхо Аксиомы',
    text: 'Сенсоры ловят сигнал из пустоты, похожий на стук в обшивку. Система ответила нашим же кодом. Возможно, реактор тоже наблюдает за нами.' },
  { id: 8, reqQC: 12000, title: 'Запись 08: Протокол «Химера»',
    text: 'Вы стали архитектором реальности. Станция отныне подчиняется вашим формулам. Что вы построите дальше?' }
];

export const RANKS = [
  { at: 0, name: 'Стажёр' },
  { at: 300, name: 'Лаборант' },
  { at: 900, name: 'Химик' },
  { at: 2000, name: 'Алхимик' },
  { at: 4000, name: 'Квантовый инженер' },
  { at: 8000, name: 'Главный технолог' },
  { at: 12000, name: 'Архитектор реальности' }
];

// ===== Кампания: главы с многошаговыми целями (test возвращает [текущее, нужное]) =====
export const has = (t) => (S) => [S.has(t) ? 1 : 0, 1];
export const CAMPAIGN = [
  { title: 'Глава 1. Холодный старт', reward: 200,
    intro: 'Станция «Аксиома-9» пробуждается. Нужно проверить подачу сырья: заполните камеру и получите первую реакцию.',
    outro: 'Первая реакция есть. Системы жизнеобеспечения стабильны.',
    goals: [{ text: 'Держите в камере 120 воды', test: S => [S.count[TYPE.WATER], 120] },
            { text: 'Держите в камере 80 песка', test: S => [S.count[TYPE.SAND], 80] },
            { text: 'Получите Ил', test: has(TYPE.MUD) }] },
  { title: 'Глава 2. Пар и стекло', reward: 250,
    intro: 'Совет требует энергии. Разогрейте реактор, получите пар и прозрачный диэлектрик.',
    outro: 'Температурные контуры калиброваны.',
    goals: [{ text: 'Получите Пар', test: has(TYPE.STEAM) }, { text: 'Получите Стекло', test: has(TYPE.GLASS) },
            { text: 'Разогрейте ядро до 150 °C', test: S => [Math.floor(S.heat), 150] }] },
  { title: 'Глава 3. Токи', reward: 350,
    intro: 'Для следующего этапа нужна электросеть. Выплавьте титан и проложите по нему импульсы.',
    outro: 'Сеть работает. Слышите, как гудит?',
    goals: [{ text: 'Получите Титан', test: has(TYPE.METAL) },
            { text: 'Держите в камере 25 пикселей титана или меди', test: S => [S.count[TYPE.METAL] + S.count[TYPE.COPPER], 25] },
            { text: 'Пропустите 100 импульсов по проводам', test: S => [S.ev.sparks || 0, 100] }] },
  { title: 'Глава 4. Искра разума', reward: 500,
    intro: 'Эксперимент «Химера»: оживите флору током. Получившихся нанобот питаются растениями. Дайте им пищу и воду.',
    outro: 'Колония жива. Я начинаю им завидовать.',
    goals: [{ text: 'Получите Нанобота', test: has(TYPE.BOT) }, { text: 'Колония: 20 ботов одновременно', test: S => [S.bots, 20] },
            { text: 'Добейтесь 60 рождений', test: S => [S.ev.births || 0, 60] }] },
  { title: 'Глава 5. Естественный отбор', reward: 700,
    intro: 'Плазма мутирует ботов в хищников. Создайте экосистему, где выживают сильнейшие. Следите за графиком под камерой.',
    outro: 'Эволюция идёт быстрее, чем я предполагала.',
    goals: [{ text: 'Получите Хищника-дрона', test: has(TYPE.HUNTER) }, { text: 'Хищники: 3 одновременно', test: S => [S.hunters, 3] },
            { text: 'Добейтесь 250 рождений', test: S => [S.ev.births || 0, 250] }] },
  { title: 'Глава 6. Тяжёлая химия', reward: 600,
    intro: 'Совет заказал взрывчатку. Работайте осторожно: любая искра может стать последней.',
    outro: 'Обшивка уцелела. Почти.',
    goals: [{ text: 'Получите Кислоту', test: has(TYPE.ACID) }, { text: 'Получите Нитроглицерин', test: has(TYPE.NITRO) },
            { text: 'Получите Порох', test: has(TYPE.GUNPOWDER) }, { text: 'Совершите 30 детонаций', test: S => [S.ev.explosions || 0, 30] }] },
  { title: 'Глава 7. Алхимия', reward: 800,
    intro: 'Древняя мечта. Добудьте соль и превратите ртуть в золото.',
    outro: 'Золото. Я пересчитала дважды.',
    goals: [{ text: 'Получите Соль', test: has(TYPE.SALT) }, { text: 'Получите Рассол', test: has(TYPE.BRINE) }, { text: 'Получите Золото', test: has(TYPE.GOLD) }] },
  { title: 'Глава 8. Водородная эра', reward: 900,
    intro: 'Время чистой энергии. Разложите воду током и пустите газ в дело.',
    outro: 'Мы летим на воде. Почти буквально.',
    goals: [{ text: 'Получите Водород', test: has(TYPE.HYDROGEN) }, { text: 'Получите Термит', test: has(TYPE.THERMITE) },
            { text: 'Зажгите неон 40 раз', test: S => [S.ev.neon_lit || 0, 40] }] },
  { title: 'Глава 9. Небесный салют', reward: 1000,
    intro: 'Станции исполняется год. Устройте праздник: неон, порох и ракеты.',
    outro: 'Лучший день рождения в моей короткой жизни.',
    goals: [{ text: 'Получите Неон', test: has(TYPE.NEON) }, { text: 'Получите Салютный заряд', test: has(TYPE.FIREWORK) },
            { text: 'Запустите 8 салютов', test: S => [S.ev.fireworks || 0, 8] }] },
  { title: 'Глава 10. Сингулярность', reward: 2500,
    intro: 'Финал протокола. Антиматерия, микро-дыра и алмаз. Покажите, на что способен Архитектор.',
    outro: 'Протокол «Химера» завершён. Реактор ваш.',
    goals: [{ text: 'Получите Антивещество', test: has(TYPE.ANTIMATTER) }, { text: 'Получите Микро-Дыру', test: has(TYPE.SINGULARITY) },
            { text: 'Получите Алмаз', test: has(TYPE.DIAMOND) }, { text: 'Заработайте 6000 QC за всё время', test: S => [S.total, 6000] }] }
];
