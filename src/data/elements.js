// elements.js - Каталог веществ с категориями для поиска и текстурирования
const TYPE = {
  EMPTY: 0,
  WALL: 1,
  SAND: 2,
  WATER: 3,
  FIRE: 4,
  STEAM: 5,
  SMOKE: 6,
  PLANT: 7,
  WOOD: 8,
  ASH: 9,
  GLASS: 10,
  MUD: 11,
  STONE: 12,
  ICE: 13,
  OIL: 14,
  LAVA: 15,
  ACID: 16,
  GUNPOWDER: 17,
  NITRO: 18,
  METAL: 19,
  COPPER: 20,
  SPARK: 21,
  MOLTEN_METAL: 22,
  RUST: 23,
  SPORE: 24,
  URANIUM: 25,
  CRYSTAL: 26,
  EXPLOSION: 27,
  PLASMA: 28,
  ANTIMATTER: 29,
  SINGULARITY: 30,
  MERCURY: 31,
  AEROGEL: 32,
  SNOW: 33,
  COAL: 34,
  NEON: 35,
  FIREFLY: 36,
  DIAMOND: 37,
  CLONER: 38,
  SALT: 39,
  BRINE: 40,
  GOLD: 41,
  HYDROGEN: 42,
  THERMITE: 43,
  FIREWORK: 44,
  ROCKET: 45,
  MAGNET: 46,
  MOLD: 47,
  BOT: 48,
  HUNTER: 49
};

const ELEMENTS = {
  [TYPE.EMPTY]: {
    id: TYPE.EMPTY, name: 'Вакуум', icon: '🌌', state: 'vacuum', category: 'basic', density: 0,
    color: [0, 0, 0, 0], unlocked: true, desc: 'Пустое квантовое пространство реактора.'
  },
  [TYPE.WALL]: {
    id: TYPE.WALL, name: 'Барьер', icon: '🧱', state: 'solid', category: 'solids', density: 9999,
    color: [75, 85, 105, 255], unlocked: true, desc: 'Неразрушимый защитный каркас реактора.'
  },
  [TYPE.SAND]: {
    id: TYPE.SAND, name: 'Песок', icon: '⏳', state: 'powder', category: 'powders', density: 50,
    color: [225, 185, 95, 255], unlocked: true, desc: 'Кварцевый гранулят. Плавится в стекло при сильном огне.'
  },
  [TYPE.WATER]: {
    id: TYPE.WATER, name: 'Вода', icon: '💧', state: 'liquid', category: 'liquids', density: 20,
    color: [35, 145, 245, 220], unlocked: true, desc: 'Универсальный растворитель. Замерзает и испаряется.'
  },
  [TYPE.FIRE]: {
    id: TYPE.FIRE, name: 'Огонь', icon: '🔥', state: 'energy', category: 'energy', density: -10,
    color: [255, 95, 20, 240], unlocked: true, desc: 'Высокотемпературное пламя. Вызывает горение и пиролиз.'
  },
  [TYPE.STEAM]: {
    id: TYPE.STEAM, name: 'Пар', icon: '💨', state: 'gas', category: 'energy', density: -5,
    color: [210, 230, 250, 160], unlocked: false, formula: 'Вода + Огонь / Нагрев',
    desc: 'Нагретый водяной газ. Конденсируется обратно в капли при остывании.'
  },
  [TYPE.SMOKE]: {
    id: TYPE.SMOKE, name: 'Дым', icon: '🌫️', state: 'gas', category: 'energy', density: -3,
    color: [115, 120, 130, 180], unlocked: false, formula: 'Пиролиз древесины или флоры',
    desc: 'Летучая взвесь углерода, поднимающаяся вверх.'
  },
  [TYPE.PLANT]: {
    id: TYPE.PLANT, name: 'Флора', icon: '🌿', state: 'solid', category: 'solids', density: 30,
    color: [46, 204, 113, 255], unlocked: true, desc: 'Живая органика. Стремительно разрастается при контакте с водой.'
  },
  [TYPE.WOOD]: {
    id: TYPE.WOOD, name: 'Древесина', icon: '🪵', state: 'solid', category: 'solids', density: 40,
    color: [140, 85, 35, 255], unlocked: true, desc: 'Плотный органический каркас. Отличный горючий материал.'
  },
  [TYPE.ASH]: {
    id: TYPE.ASH, name: 'Пепел', icon: '📉', state: 'powder', category: 'powders', density: 25,
    color: [155, 155, 155, 240], unlocked: false, formula: 'Сгорание древесины или флоры',
    desc: 'Легкий минеральный остаток органики. Компонент пороха.'
  },
  [TYPE.GLASS]: {
    id: TYPE.GLASS, name: 'Кварц-Стекло', icon: '🪟', state: 'solid', category: 'solids', density: 80,
    color: [190, 245, 255, 160], unlocked: false, formula: 'Песок + Прямое пламя / Лазер',
    desc: 'Прозрачный диэлектрик. Устойчив к воздействию концентрированной кислоты.'
  },
  [TYPE.MUD]: {
    id: TYPE.MUD, name: 'Ил', icon: '💩', state: 'powder', category: 'powders', density: 45,
    color: [105, 70, 35, 255], unlocked: false, formula: 'Песок + Вода',
    desc: 'Вязкая почва. В стоячей воде порождает мицелий грибов.'
  },
  [TYPE.STONE]: {
    id: TYPE.STONE, name: 'Базальт', icon: '🪨', state: 'solid', category: 'solids', density: 120,
    color: [120, 130, 140, 255], unlocked: false, formula: 'Обжиг Ила ИЛИ Лава + Вода',
    desc: 'Прочный природный камень. При экстремальном нагреве превращается в лаву.'
  },
  [TYPE.ICE]: {
    id: TYPE.ICE, name: 'Лед', icon: '❄️', state: 'solid', category: 'solids', density: 18,
    color: [160, 225, 255, 220], unlocked: false, formula: 'Вода + Охлаждающая плита',
    desc: 'Кристаллическая фаза воды. Тает при соприкосновении с огнем.'
  },
  [TYPE.OIL]: {
    id: TYPE.OIL, name: 'Нефть', icon: '🛢️', state: 'liquid', category: 'liquids', density: 15,
    color: [40, 38, 35, 255], unlocked: false, formula: 'Флора под слоем Ила',
    desc: 'Горючий углеводород. Всплывает на поверхности воды.'
  },
  [TYPE.LAVA]: {
    id: TYPE.LAVA, name: 'Лава', icon: '🌋', state: 'liquid', category: 'liquids', density: 85,
    color: [255, 80, 0, 255], unlocked: false, formula: 'Сверхнагрев Базальта',
    desc: 'Расплавленная магма высокой температуры. Выплавляет титан из песка.'
  },
  [TYPE.ACID]: {
    id: TYPE.ACID, name: 'Кислота', icon: '🧪', state: 'liquid', category: 'liquids', density: 22,
    color: [45, 255, 65, 230], unlocked: false, formula: 'Мицелий + Вода',
    desc: 'Химический реагент. Растворяет минералы, металл и породу с шипением.'
  },
  [TYPE.GUNPOWDER]: {
    id: TYPE.GUNPOWDER, name: 'Порох', icon: '💣', state: 'powder', category: 'powders', density: 35,
    color: [75, 75, 80, 255], unlocked: false, formula: 'Пепел + Песок + Огонь',
    desc: 'Взрывчатый порошок. Детонирует от малейшей искры или лазера.'
  },
  [TYPE.NITRO]: {
    id: TYPE.NITRO, name: 'Нитроглицерин', icon: '💥', state: 'liquid', category: 'liquids', density: 24,
    color: [25, 225, 165, 230], unlocked: false, formula: 'Кислота + Нефть', marketPrice: 350,
    desc: 'Сверхнестабильное жидкое вещество. Взрывается от падения или искры.'
  },
  [TYPE.METAL]: {
    id: TYPE.METAL, name: 'Титан', icon: '🔩', state: 'solid', category: 'solids', density: 200,
    color: [175, 190, 210, 255], unlocked: false, formula: 'Песок + Лава',
    desc: 'Тугоплавкий проводник. Нагрев пламенем запускает по нему электроимпульс.'
  },
  [TYPE.COPPER]: {
    id: TYPE.COPPER, name: 'Медь-Кабель', icon: '🪢', state: 'solid', category: 'solids', density: 190,
    color: [215, 120, 65, 255], unlocked: false, marketPrice: 200,
    desc: 'Сверхпроводящий металл. Моментально проводит электрические импульсы.'
  },
  [TYPE.SPARK]: {
    id: TYPE.SPARK, name: 'Электро-искра', icon: '⚡', state: 'energy', category: 'energy', density: 0,
    color: [0, 245, 255, 255], unlocked: false, formula: 'Лазер по Титану / Огонь по проводнику',
    desc: 'Электрический импульс. Пробегает по проводникам и зажигает горючее.'
  },
  [TYPE.MOLTEN_METAL]: {
    id: TYPE.MOLTEN_METAL, name: 'Жидкая Сталь', icon: '🥄', state: 'liquid', category: 'liquids', density: 160,
    color: [255, 175, 45, 255], unlocked: false, formula: 'Титан + Лава / Нагрев',
    desc: 'Текучий раскаленный металл. Мгновенно застывает от воды в титан.'
  },
  [TYPE.RUST]: {
    id: TYPE.RUST, name: 'Ржавчина', icon: '🟤', state: 'powder', category: 'powders', density: 48,
    color: [165, 70, 35, 255], unlocked: false, formula: 'Титан + Вода (коррозия)',
    desc: 'Окислившийся разрушенный металл. Хрупкий порошок.'
  },
  [TYPE.SPORE]: {
    id: TYPE.SPORE, name: 'Мицелий', icon: '🍄', state: 'powder', category: 'powders', density: 28,
    color: [185, 55, 225, 255], unlocked: false, formula: 'Ил в воде (инкубация)',
    desc: 'Биолюминесцентные споры грибов. При смешивании с водой дают кислоту!'
  },
  [TYPE.URANIUM]: {
    id: TYPE.URANIUM, name: 'Уран-238', icon: '☢️', state: 'solid', category: 'exotic', density: 300,
    color: [60, 255, 80, 255], unlocked: false, marketPrice: 500,
    desc: 'Радиоактивный металл. Кипятит воду и выделяет плазму при ударе током.'
  },
  [TYPE.CRYSTAL]: {
    id: TYPE.CRYSTAL, name: 'Квант-Кристалл', icon: '💎', state: 'solid', category: 'exotic', density: 110,
    color: [240, 85, 255, 230], unlocked: false, marketPrice: 420,
    desc: 'Пьезокристалл. Разрастается в кислоте и накапливает электрический заряд.'
  },
  [TYPE.EXPLOSION]: {
    id: TYPE.EXPLOSION, name: 'Взрыв', icon: '💥', state: 'energy', category: 'energy', density: -99,
    color: [255, 235, 160, 255], unlocked: false, desc: 'Фронт разрушительной кинетической волны.'
  },
  [TYPE.PLASMA]: {
    id: TYPE.PLASMA, name: 'Плазма-4G', icon: '🔮', state: 'energy', category: 'energy', density: -8,
    color: [225, 50, 255, 255], unlocked: false, formula: 'Уран + Электро-искра',
    desc: 'Ионизированный высокоэнергетический газ. Расщепляет связи веществ.'
  },
  [TYPE.ANTIMATTER]: {
    id: TYPE.ANTIMATTER, name: 'Антивещество', icon: '🌌', state: 'powder', category: 'exotic', density: 1,
    color: [255, 255, 255, 255], unlocked: false, marketPrice: 850,
    desc: 'Античастицы с обратным спином. Аннигилируют любую барионную материю.'
  },
  [TYPE.SINGULARITY]: {
    id: TYPE.SINGULARITY, name: 'Микро-Дыра', icon: '⚫', state: 'solid', category: 'exotic', density: 99999,
    color: [15, 8, 30, 255], unlocked: false, marketPrice: 1200,
    desc: 'Коллапсирующая гравитационная точка. Притягивает и поглощает окружающие частицы.'
  },
  [TYPE.MERCURY]: {
    id: TYPE.MERCURY, name: 'Ртуть', icon: '🪙', state: 'liquid', category: 'liquids', density: 250,
    color: [195, 205, 215, 255], unlocked: false, marketPrice: 480,
    desc: 'Сверхтяжелая жидкая металлическая ртуть. Проводит электричество.'
  },
  [TYPE.AEROGEL]: {
    id: TYPE.AEROGEL, name: 'Аэрогель', icon: '🧊', state: 'solid', category: 'solids', density: 5,
    color: [120, 210, 255, 140], unlocked: false, marketPrice: 320,
    desc: 'Абсолютный термоизолятор. Не пропускает огонь, плазму и тепло лавы.'
  },
  [TYPE.SNOW]: {
    id: TYPE.SNOW, name: 'Снег', icon: '☃️', state: 'powder', category: 'powders', density: 12,
    color: [238, 246, 255, 255], unlocked: false, formula: 'Пар + Лёд / Пар у плиты «Мороз»',
    desc: 'Лёгкие кристаллики льда. Тают от тепла, пушистой шапкой ложатся на всё.'
  },
  [TYPE.COAL]: {
    id: TYPE.COAL, name: 'Уголь', icon: '⚫', state: 'powder', category: 'powders', density: 38,
    color: [38, 36, 42, 255], unlocked: false, formula: 'Древесина + Лава',
    desc: 'Тлеет долго и жарко. В тисках лавы и давления рождает алмаз.'
  },
  [TYPE.NEON]: {
    id: TYPE.NEON, name: 'Неон', icon: '🪩', state: 'gas', category: 'energy', density: -4,
    color: [120, 40, 110, 200], unlocked: false, formula: 'Остывающая Плазма',
    desc: 'Инертный газ. Вспыхивает розовым от тока, свечение расходится по облаку.'
  },
  [TYPE.FIREFLY]: {
    id: TYPE.FIREFLY, name: 'Светлячки', icon: '✨', state: 'gas', category: 'life', density: -2,
    color: [190, 255, 90, 255], unlocked: false, formula: 'Мицелий + Флора',
    desc: 'Биолюминесцентные существа. Мерцают, блуждают и боятся огня.'
  },
  [TYPE.DIAMOND]: {
    id: TYPE.DIAMOND, name: 'Алмаз', icon: '💠', state: 'solid', category: 'exotic', density: 400,
    color: [185, 245, 255, 255], unlocked: false, value: 6, formula: 'Уголь в кольце Лавы (давление)',
    desc: 'Абсолютно твёрдый. Кислота и плазма бессильны. Самый дорогой товар на рынке.'
  },
  [TYPE.CLONER]: {
    id: TYPE.CLONER, name: 'Клонер', icon: '🧬', state: 'solid', category: 'exotic', density: 500,
    color: [255, 120, 210, 255], unlocked: false, marketPrice: 700,
    desc: 'Запоминает первое коснувшееся вещество и бесконечно его копирует.'
  },
  [TYPE.SALT]: {
    id: TYPE.SALT, name: 'Соль', icon: '🧂', state: 'powder', category: 'powders', density: 52,
    color: [240, 242, 248, 255], unlocked: false, formula: 'Кислота + Базальт',
    desc: 'Растворяется в воде, давая рассол. Убивает плесень.'
  },
  [TYPE.BRINE]: {
    id: TYPE.BRINE, name: 'Рассол', icon: '🫗', state: 'liquid', category: 'liquids', density: 24,
    color: [80, 165, 215, 225], unlocked: false, formula: 'Соль + Вода',
    desc: 'Отлично проводит ток, не замерзает. При кипячении выпадает соль (дистилляция).'
  },
  [TYPE.GOLD]: {
    id: TYPE.GOLD, name: 'Золото', icon: '🥇', state: 'solid', category: 'exotic', density: 260,
    color: [255, 205, 60, 255], unlocked: false, value: 8, formula: 'Ртуть + Плазма (трансмутация)',
    desc: 'Благородный проводник. Не боится кислоты. Дорого стоит.'
  },
  [TYPE.HYDROGEN]: {
    id: TYPE.HYDROGEN, name: 'Водород', icon: '🎈', state: 'gas', category: 'energy', density: -9,
    color: [190, 225, 255, 90], unlocked: false, formula: 'Электролиз: ток через Воду',
    desc: 'Самый лёгкий газ. Взрывается от огня, искры и лавы.'
  },
  [TYPE.THERMITE]: {
    id: TYPE.THERMITE, name: 'Термит', icon: '🧨', state: 'powder', category: 'powders', density: 55,
    color: [150, 95, 85, 255], unlocked: false, formula: 'Ржавчина + Пепел',
    desc: 'Горит как ад. Плавит металл, камень и стекло.'
  },
  [TYPE.FIREWORK]: {
    id: TYPE.FIREWORK, name: 'Салютный заряд', icon: '🎆', state: 'powder', category: 'powders', density: 34,
    color: [235, 70, 100, 255], unlocked: false, formula: 'Порох + Неон',
    desc: 'От огня взлетает ракетой и рассыпается разноцветным салютом.'
  },
  [TYPE.ROCKET]: {
    id: TYPE.ROCKET, name: 'Ракета', icon: '🚀', state: 'energy', category: 'energy', density: -20,
    color: [255, 230, 120, 255], unlocked: false, desc: 'Летит вверх и взрывается салютом.'
  },
  [TYPE.MAGNET]: {
    id: TYPE.MAGNET, name: 'Магнит', icon: '🧲', state: 'solid', category: 'exotic', density: 300,
    color: [210, 40, 70, 255], unlocked: false, marketPrice: 450,
    desc: 'Притягивает титан, ржавчину и жидкую сталь на расстоянии.'
  },
  [TYPE.MOLD]: {
    id: TYPE.MOLD, name: 'Плесень', icon: '🦠', state: 'solid', category: 'life', density: 20,
    color: [95, 150, 70, 255], unlocked: false, formula: 'Мицелий + Древесина',
    desc: 'Заражает дерево, флору и ил. Боится соли, огня и кислоты.'
  },
  [TYPE.BOT]: {
    id: TYPE.BOT, name: 'Нанобот', icon: '🤖', state: 'bio', category: 'life', density: 30,
    color: [60, 255, 170, 255], unlocked: false, formula: 'Флора + Электро-искра',
    desc: 'Автономный ИИ: ищет флору, размножается и мутирует (зрение и скорость). Плазма превращает его в Хищника.'
  },
  [TYPE.HUNTER]: {
    id: TYPE.HUNTER, name: 'Хищник-дрон', icon: '👾', state: 'bio', category: 'life', density: 30,
    color: [255, 70, 90, 255], unlocked: false, formula: 'Нанобот + Плазма',
    desc: 'Охотится на нанобота. Без добычи быстро голодает. Классическая гонка хищник-жертва.'
  }
};

export { TYPE, ELEMENTS };
