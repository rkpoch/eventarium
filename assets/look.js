/* Ивентариум: эстетика по фотографиям и недорогая часть каталога.
   Подключается после data.js и до core.js. */
(() => {
  const D = window.EVD;

  /* ---------- что видно на фото ----------
     метки нужны только подбору; человеку их не показываем, он выбирает глазами */
  const tags = {
    'ceremony-pond-arch': 'garden water light lavender', 'case-chandelier-tent': 'light classic', 'orangery-table-wide': 'garden light', 'pine-ceremony': 'forest evening', 'corp-mansion-hall': 'classic',
    'evening-lights-trees': 'evening garden', 'kzn-loft': 'brick', 'rustic-table-lanterns': 'rustic evening',
    'lake-aisle': 'water light garden', 'estate-lawn-ceremony': 'garden light', 'orangery-hero': 'garden light', 'orangery-table-front': 'garden light', 'case-garden-dinner': 'evening garden', 'couple-field': 'garden rustic',
    'couple-sunset': 'water', 'venue-lipovy-tent': 'light garden', 'tent-draped-chandeliers': 'light classic', 'case-glass-hall': 'classic light', 'case-white-ceremony': 'light classic', 'kzn-restaurant': 'classic light',
    'case-candles-forest': 'forest evening', 'pine-dinner-lights': 'forest evening rustic', 'tent-table-lights': 'evening light garden', 'kzn-veranda': 'rustic garden', 'corp-rooftop': 'evening brick', 'corp-gala': 'brick evening',
    'corp-loft-hall': 'brick', 'corp-party': 'evening brick', 'corp-granat': 'brick', 'corp-neon': 'brick', 'corp-stage-led': 'brick', 'corp-tower-hall': 'light classic', 'event-party': 'brick evening', 'event-dinner': 'rustic garden',
    'kzn-sail': 'water', 'kzn-house': 'garden rustic', 'case-park-evening': 'garden evening', 'case-corp-gala': 'classic evening', 'case-corp-conf': 'light', 'case-corp-party': 'evening brick',
    'decor-lavender-vase': 'lavender garden', 'decor-lavender-can': 'lavender rustic', 'decor-lavender-menu': 'lavender light', 'decor-bouquet-white': 'light classic', 'decor-mint': 'light garden', 'decor-forma': 'classic',
    'table-greenery-top': 'rustic garden', 'team-florist-table': 'rustic garden', 'catering-cake': 'light classic', 'catering-canapes': 'light', 'catering-grazing': 'rustic', 'catering-grill-lamb': 'rustic evening', 'catering-lamb-plate': 'classic',
  };
  /* как назвать сходство словами в причине подбора */
  const words = {
    garden: 'сад и зелень', water: 'вода рядом', forest: 'сосны вокруг', light: 'много света и белого', evening: 'вечерние огни', classic: 'люстры и нарядные столы', rustic: 'дерево и живые цветы', brick: 'кирпич и приглушённый свет', lavender: 'лаванда',
  };
  /* вопрос «Какая эстетика?»: все кадры одного экрана по порядку. Новый кадр дописать сюда и дать ему метки в tags */
  const grid = [
    'ceremony-pond-arch', 'case-chandelier-tent', 'd-vetka-1', 'corp-mansion-hall',
    'orangery-table-wide', 'c-sever-1', 'evening-lights-trees', 'd-provence-2',
    'kzn-loft', 'lake-aisle', 'c-palms-1-1', 'tent-draped-chandeliers',
    'd-myata-1', 'pine-ceremony', 'd-listya-3', 'c-lavrova-3',
    'estate-lawn-ceremony', 'case-candles-forest', 'case-glass-hall', 'd-polevye-2',
    'c-palms-2-1', 'case-garden-dinner', 'c-mirra-2-1', 'table-greenery-top',
    'couple-field', 'kzn-restaurant', 'c-alsu-1', 'd-sadstol-4',
    'corp-gala', 'decor-lavender-vase', 'tent-table-lights', 'catering-cake',
    'couple-sunset', 'kzn-veranda', 'decor-mint', 'case-park-evening',
  ];
  const gridX = {
    corp: ['corp-loft-hall', 'corp-mansion-hall', 'corp-rooftop', 'case-corp-gala', 'orangery-table-wide', 'corp-tower-hall', 'corp-neon', 'case-garden-dinner', 'corp-gala', 'evening-lights-trees', 'corp-stage-led', 'tent-table-lights', 'corp-granat', 'kzn-restaurant', 'corp-party', 'case-corp-conf', 'kzn-loft', 'event-dinner', 'case-corp-party', 'kzn-veranda'],
    event: ['case-garden-dinner', 'kzn-loft', 'event-dinner', 'corp-rooftop', 'corp-mansion-hall', 'kzn-restaurant', 'event-party', 'orangery-table-wide', 'evening-lights-trees', 'kzn-veranda', 'tent-table-lights', 'corp-granat', 'kzn-house', 'corp-gala', 'case-glass-hall', 'table-greenery-top', 'd-listya-3', 'corp-loft-hall', 'corp-party', 'case-park-evening'],
  };
  gridX.conf = ['corp-stage-led', 'case-corp-conf', 'corp-loft-hall', 'corp-tower-hall', ...gridX.corp.filter((x) => !['corp-stage-led', 'case-corp-conf', 'corp-loft-hall', 'corp-tower-hall'].includes(x))];
  /* кадры, которым идёт вертикальная обрезка; число — где предмет стоит по ширине, в процентах */
  const tall = { 'ceremony-pond-arch': 50, 'pine-ceremony': 50, 'couple-field': 50, 'lake-aisle': 50, 'decor-lavender-vase': 50, 'tent-draped-chandeliers': 50, 'catering-cake': 78, 'couple-sunset': 50, 'case-candles-forest': 50, 'case-garden-dinner': 50 };
  /* стиль, названный словами в запросе, переводим в те же метки */
  const styleTags = { Прованс: 'lavender garden', Классика: 'classic light', Премиум: 'classic', Лофт: 'brick', Эко: 'rustic forest', Минимализм: 'light' };

  /* ---------- недорогие площадки ---------- */
  D.venues.push(
    {
      id: 'letny', name: 'Ресторан «Летний зал»', short: '«Летний зал»', g: 'm', city: 'Москва', kinds: ['wedding', 'event', 'corp'],
      kind: 'Ресторан с большими окнами', rating: 4.7, reviews: 74, area: 'ВДНХ', where: 'ВДНХ · 8 минут от метро', road: '~20 минут из центра', km: 9, out: false, cap: 140, metro: 'ВДНХ',
      price: 45000, unit: 'аренда зала на вечер', kitchen: 'own', ownKitchen: 3300, style: 'Классика', styles: ['Классика'], ceremony: 'в зале у больших окон', night: 0,
      setting: 'светлый зал с большими окнами', match: { wedding: 78, event: 79, corp: 72 }, mapAt: [54, 30],
      photos: ['case-glass-hall', 'catering-lamb-plate'],
      blurb: 'Светлый зал с большими окнами. Готовят прямо здесь, но можно пригласить и другой кейтеринг.',
      conds: [['Свой алкоголь', 'без сбора'], ['Парковка', 'на 20 машин'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 21 день. При отмене позже удерживают 20% предоплаты.',
      manager: { name: 'Наталья Зимина', first: 'Наталья', role: 'менеджер зала', ini: 'НЗ' }, phone: '+7 925 204-18-36',
      feedback: [{ who: 'Аня и Лёша', when: 'август 2026', stars: 5, text: 'Девяносто гостей поместились свободно, еды осталось с запасом.' }, { who: 'Сергей', when: 'октябрь 2026', stars: 4, text: 'Гардероб небольшой, приезжайте чуть раньше гостей.' }],
      rain: 'Всё внутри', parking: 20, flat: true, plus: [['Большие окна во всю стену']],
    },
    {
      id: 'prichal', name: 'Ресторан «Причал»', short: '«Причал»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'event', 'corp'],
      kind: 'Ресторан у воды', rating: 4.6, reviews: 58, area: 'Долгопрудный', where: 'Долгопрудный · 6 км от МКАД', road: '~35 минут из центра', km: 6, out: true, cap: 150,
      price: 50000, unit: 'аренда зала и причала на вечер', kitchen: 'own', ownKitchen: 3400, fee: 300, style: 'Классика', styles: ['Классика'], ceremony: 'на причале у воды', night: 0, dir: 'Дмитровское',
      setting: 'причал и открытая вода', match: { wedding: 77, event: 78, corp: 73 }, mapAt: [45, 22],
      photos: ['kzn-sail', 'catering-grill-lamb'],
      blurb: 'Зал с выходом на причал, готовят прямо здесь. От метро «Алтуфьево» ходит автобус, гости доберутся и без машины.',
      conds: [['Свой алкоголь', 'без сбора'], ['Парковка', 'на 45 машин'], ['Музыка на улице', 'до 22:00']],
      cancel: 'Перенос даты бесплатно за 21 день. При отмене позже удерживают 20% предоплаты.',
      manager: { name: 'Игорь Лапин', first: 'Игорь', role: 'управляющий', ini: 'ИЛ' }, phone: '+7 903 517-62-08',
      feedback: [{ who: 'Рита и Стас', when: 'июнь 2026', stars: 5, text: 'Расписались прямо на причале, ужинали в зале. По цене очень приятно.' }, { who: 'Ольга', when: 'июль 2026', stars: 4, text: 'У воды вечером ветрено, пригодились пледы.' }],
      rain: 'Зал на 150 гостей', parking: 45, flat: true, plus: [['Причал для церемонии и съёмки', '', 1], ['Зал с видом на воду']], cold: 'в зале с видом на воду',
    },
    {
      id: 'lug', name: 'Шатёр «Белый луг»', short: '«Белый луг»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'event', 'corp'],
      kind: 'Шатёр на лугу', rating: 4.7, reviews: 39, area: 'Пушкино', where: 'Пушкино · 21 км от МКАД', road: '~50 минут из центра', km: 21, out: true, tent: true, cap: 300,
      price: 110000, unit: 'аренда 10 ч', kitchen: 'ext', style: 'Классика', styles: ['Классика'], ceremony: 'на лугу у шатра', night: 0, dir: 'Ярославское',
      setting: 'белый шатёр с люстрами', match: { wedding: 80, event: 75, corp: 74 }, mapAt: [62, 18],
      photos: ['case-chandelier-tent', 'couple-field'],
      blurb: 'Белый шатёр с люстрами и круглыми столами, вокруг луг. Мебель и текстиль уже входят в аренду.',
      conds: [['Свой алкоголь', 'без сбора'], ['Парковка', 'на 60 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 30 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Вера Сомова', first: 'Вера', role: 'администратор', ini: 'ВС' }, phone: '+7 916 730-25-91',
      feedback: [{ who: 'Вера и Матвей', when: 'август 2026', stars: 5, text: 'Люстры и столы уже стояли, нам осталось привезти цветы.' }, { who: 'Марат', when: 'июль 2026', stars: 4, text: 'Дорога последние сто метров грунтовая.' }],
      rain: 'Сам шатёр закрывается со всех сторон', parking: 60, flat: true, plus: [['Столы, стулья и люстры уже стоят']], open: [5, 9],
    },
    {
      id: 'berezy', name: 'Дом с садом «Берёзы»', short: '«Берёзы»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'event'],
      kind: 'Дом с садом', rating: 4.8, reviews: 27, area: 'Красногорск', where: 'Красногорск · 9 км от МКАД', road: '~40 минут из центра', km: 9, out: true, cap: 50,
      price: 55000, unit: 'аренда на сутки', kitchen: 'ext', style: 'Эко', styles: ['Эко'], ceremony: 'в саду под берёзами', night: 12, dir: 'Волоколамское',
      setting: 'дом и сад с берёзами', match: { wedding: 75, event: 84 }, mapAt: [30, 40],
      photos: ['kzn-house', 'event-dinner'],
      blurb: 'Небольшой дом с садом и верандой, весь участок только ваш. Для своих, без лишней торжественности.',
      conds: [['Свой алкоголь', 'без сбора'], ['Парковка', 'на 12 машин'], ['Музыка на улице', 'до 22:00']],
      cancel: 'Перенос даты бесплатно за 14 дней. При отмене позже удерживают 20% предоплаты.',
      manager: { name: 'Галина Берёзова', first: 'Галина', role: 'хозяйка дома', ini: 'ГБ' }, phone: '+7 926 418-07-53',
      feedback: [{ who: 'Семья Лариных', when: 'июнь 2026', stars: 5, text: 'Дети бегали по саду, взрослые сидели за длинным столом до ночи.' }],
      rain: 'Крытая веранда и зал в доме', parking: 12, flat: false, plus: [['Весь участок только ваш'], ['Стол в саду под берёзами', '', 1]], cold: 'в зале дома',
    },
  );
  /* лофт у Красносельской принимает и средние свадьбы; фото у соседних площадок не повторяются */
  const V = (id) => D.venues.find((v) => v.id === id);
  Object.assign(V('krasnaya'), { cap: 120 });
  V('ozero').photos = ['case-white-ceremony', 'lake-aisle'];
  V('sosny').photos = ['case-candles-forest', 'pine-dinner-lights'];
  if (V('cech').looks) V('cech').looks.wedding = ['corp-party', 'corp-gala', 'corp-loft-hall'];

  /* ---------- недорогая кухня ---------- */
  D.caterers.push(
    {
      id: 'stol', name: 'Длинный стол', short: '«Длинный стол»', g: 'm', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.7, reviews: 64,
      perGuest: { 'Банкет': 4600, 'Фуршет': 3300 }, match: { wedding: 80, corp: 79, event: 82 }, photos: ['table-greenery-top', 'catering-canapes'],
      menu: { wedding: 'Блюда на общий стол', corp: 'Горячее и закуски на общие столы', event: 'Блюда на общий стол' }, travel: ['по Москве бесплатно', 'за город 9 000 ₽'],
      packs: [{ name: 'Общий стол', note: '4 закуски, 2 горячих, хлеб', price: '4 600 ₽ за гостя' }, { name: 'Фуршет', note: '9 позиций на гостя', price: '3 300 ₽ за гостя' }],
      manager: { name: 'Евгения Рощина', first: 'Евгения', role: 'менеджер', ini: 'ЕР' }, tasting: 'Дегустация бесплатно, по вторникам',
    },
    {
      id: 'dom', name: 'Домашняя кухня', short: '«Домашняя кухня»', g: 'f', region: 'any', kinds: ['wedding', 'corp', 'event'], rating: 4.6, reviews: 51,
      perGuest: { 'Банкет': 3200, 'Фуршет': 2400 }, match: { wedding: 73, corp: 72, event: 77 }, photos: ['event-dinner', 'catering-grazing'],
      menu: { wedding: 'Домашний банкет', corp: 'Горячий обед и закуски', event: 'Домашний ужин' }, travel: ['по городу бесплатно', 'за город 7 000 ₽'],
      packs: [{ name: 'Домашний банкет', note: '3 закуски, горячее, морс', price: '3 200 ₽ за гостя' }, { name: 'Фуршет', note: '7 позиций на гостя', price: '2 400 ₽ за гостя' }],
      manager: { name: 'Лариса Чеснокова', first: 'Лариса', role: 'хозяйка кухни', ini: 'ЛЧ' },
    },
  );

  /* ---------- люди с невысокими ценами ---------- */
  D.team.host.push({
    id: 'gromov', name: 'Илья Громов', g: 'm', ini: 'ИГ', work: 'team-host-mic', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.6, reviews: 29,
    price: { wedding: 38000, corp: 45000, event: 26000 }, pack: { wedding: 'Ведущий 5 ч', corp: 'Ведущий 4 ч', event: 'Ведущий 3 ч' }, match: { wedding: 74, corp: 72, event: 77 },
    line: { wedding: 'Ведёт просто и по-доброму, музыку включает сам', corp: 'Ведёт просто, держит время', event: 'Тосты, музыка и пара игр' },
  });
  D.team.photo.push({
    id: 'sever', name: 'Рита Северова', g: 'f', ini: 'РС', work: 'couple-sunset', works: { corp: 'corp-gala', event: 'event-party' }, region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.7, reviews: 31,
    price: { wedding: 38000, corp: 36000, event: 22000 }, pack: { wedding: '6 часов, 300 фото', corp: '4 часа, 200 фото', event: '3 часа, 150 фото' }, match: { wedding: 75, corp: 74, event: 78 },
    line: { wedding: 'Снимает живо, без долгих постановок', corp: 'Живой репортаж', event: 'Живой репортаж' },
  });
  D.team.video.push({
    id: 'minuta', name: 'Студия «Минута»', g: 'f', ini: 'СМ', work: 'lake-aisle', works: { corp: 'corp-party' }, region: 'any', kinds: ['wedding', 'corp'], rating: 4.5, reviews: 18,
    price: { wedding: 39000, corp: 42000 }, pack: { wedding: 'Клип на минуту', corp: 'Ролик на минуту' }, match: { wedding: 73, corp: 72 },
    line: { wedding: 'Один оператор и короткий клип', corp: 'Один оператор и короткий ролик' },
  });
  D.team.decor.push({
    id: 'vaza', name: 'Мастерская «Ваза»', g: 'f', ini: 'МВ', work: 'decor-lavender-vase', region: 'msk', kinds: ['wedding', 'event', 'corp'], rating: 4.6, reviews: 24,
    price: { wedding: 75000, event: 24000, corp: 60000 }, pack: { wedding: 'Цветы на столы и букет', event: 'Цветы на столы', corp: 'Зелень на столы' }, match: { wedding: 72, event: 76, corp: 70 },
    line: { wedding: 'Простые букеты на столы, без больших конструкций', event: 'Простые букеты на столы', corp: 'Живая зелень на столы' },
  });
  D.team.music.push({
    id: 'lis', name: 'DJ Тимофей Лис', g: 'm', ini: 'ТЛ', work: 'tech-dj-booth-tent', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.6, reviews: 37,
    price: { wedding: 26000, corp: 32000, event: 18000 }, pack: { wedding: 'DJ-сет 5 часов', corp: 'DJ-сет 4 часа', event: 'DJ-сет 4 часа' }, match: { wedding: 74, corp: 73, event: 77 },
    line: { wedding: 'Собирает плейлист вместе с вами', corp: 'Музыка на встречу и вечер', event: 'Собирает плейлист вместе с вами' },
  });
  /* координаторы: первого подбор ставит сам, остальные рядом */
  D.team.coord = [
    { id: 'rudenko', name: 'Ксения Руденко', g: 'f', ini: 'КР', work: 'decor-lavender-menu', region: 'any', kinds: ['wedding', 'corp'], rating: 4.8, reviews: 22, price: 60000, pack: 'Весь день на площадке', line: 'Помогает и за неделю до дня', match: 76 },
    { id: 'nosova', name: 'Алина Носова', g: 'f', ini: 'АН', work: 'team-florist-table', region: 'any', kinds: ['wedding', 'corp'], rating: 4.6, reviews: 15, price: 42000, pack: '8 часов на площадке', line: 'Встречает подрядчиков и гостей', match: 71 },
  ];

  /* ---------- работы: первое фото и галерея внутри ---------- */
  const gal = {
    lavrova: ['couple-field', 'decor-bouquet-white', 'ceremony-pond-arch'], sokolov: ['lake-aisle', 'couple-sunset', 'case-garden-dinner'], plenka: ['pine-ceremony', 'rustic-table-lanterns', 'couple-field'], sever: ['couple-sunset', 'estate-lawn-ceremony', 'case-park-evening'],
    alsu: ['couple-field', 'kzn-veranda'], denis: ['couple-sunset', 'kzn-loft'], svetfoto: ['couple-sunset', 'kzn-house'],
    kadr: ['team-videographer-portrait', 'case-white-ceremony', 'tent-table-lights'], lenta: ['orangery-hero', 'couple-sunset', 'case-glass-hall'], mig: ['tent-table-lights', 'evening-lights-trees', 'case-candles-forest'], minuta: ['case-garden-dinner', 'lake-aisle', 'couple-field'],
    vetka: ['team-florist-table', 'decor-lavender-can', 'ceremony-pond-arch', 'tent-table-lights'], fleur: ['decor-bouquet-white', 'case-glass-hall', 'case-white-ceremony', 'orangery-table-front'], polevye: ['decor-mint', 'case-park-evening', 'table-greenery-top'], vaza: ['decor-lavender-vase', 'decor-lavender-menu'],
    shar: ['decor-balloons', 'catering-cake'], myata: ['decor-mint', 'table-greenery-top'], sadstol: ['table-greenery-top', 'decor-lavender-vase'],
    orlov: ['tent-draped-chandeliers'], july: ['ceremony-pond-arch'], gromov: ['team-host-mic'], lis: ['tech-dj-booth-tent'],
  };

  /* ---------- агентства: показываем сразу свадьбами ---------- */
  const cases = {
    tihaya: [
      { t: 'Лаванда в Истре', where: 'Усадьба «Липовый сад»', g: '90 гостей', sum: '2,3 млн ₽', when: 'июнь 2026', ph: ['tent-table-lights', 'ceremony-pond-arch', 'decor-lavender-can'] },
      { t: 'Белая церемония', where: 'Дом у озера «Тихая вода»', g: '50 гостей', sum: '1,7 млн ₽', when: 'август 2026', ph: ['case-white-ceremony', 'lake-aisle', 'decor-bouquet-white'] },
      { t: 'Ужин под стеклом', where: 'Оранжерея «Пресненский сад»', g: '60 гостей', sum: '2,1 млн ₽', when: 'март 2026', ph: ['orangery-table-wide', 'orangery-hero', 'orangery-table-front'] },
    ],
    palms: [
      { t: 'Свечи в соснах', where: 'Клуб «Сосновая гавань»', g: '60 гостей', sum: '1,6 млн ₽', when: 'сентябрь 2026', ph: ['pine-ceremony', 'case-candles-forest', 'pine-dinner-lights'] },
      { t: 'Вечер в парке', where: 'Веранда «Вишнёвый сад»', g: '58 гостей', sum: '1,8 млн ₽', when: 'июль 2026', ph: ['case-park-evening', 'case-garden-dinner', 'evening-lights-trees'] },
      { t: 'Деревянная веранда', where: 'Усадьба «Ольховка»', g: '45 гостей', sum: '1,2 млн ₽', when: 'май 2026', ph: ['rustic-table-lanterns', 'team-florist-table', 'couple-field'] },
    ],
    mirra: [
      { t: 'Шатёр с люстрами', where: 'Усадьба «Белый берег»', g: '100 гостей', sum: '4,2 млн ₽', when: 'июль 2026', ph: ['tent-draped-chandeliers', 'case-chandelier-tent', 'catering-cake'] },
      { t: 'Парадный зал', where: 'Особняк на Пречистенке', g: '80 гостей', sum: '3,6 млн ₽', when: 'февраль 2026', ph: ['corp-mansion-hall', 'case-glass-hall', 'decor-mint'] },
      { t: 'У воды на закате', where: 'Усадьба «Белый берег»', g: '64 гостя', sum: '3,1 млн ₽', when: 'август 2026', ph: ['couple-sunset', 'estate-lawn-ceremony', 'lake-aisle'] },
    ],
  };

  /* корпоратив и день рождения: у тех же людей другие кадры */
  const galX = {
    corp: { orlov: ['corp-gala'], july: ['corp-rooftop'], sokolov: ['corp-stage-led', 'case-corp-gala'], lavrova: ['corp-gala', 'corp-mansion-hall'], plenka: ['corp-party', 'corp-rooftop'], sever: ['case-corp-conf', 'corp-tower-hall'], kadr: ['team-videographer-portrait', 'corp-stage-led'], lenta: ['case-corp-gala', 'corp-party'], mig: ['corp-neon', 'corp-rooftop'], minuta: ['case-corp-party', 'corp-granat'], rudenko: ['corp-tower-hall'], nosova: ['corp-mansion-hall'], alsu: ['p-photo-alsu', 'corp-party'], denis: ['p-photo-denis', 'case-corp-conf'], svetfoto: ['corp-gala', 'corp-party'] },
    event: { orlov: ['event-dinner'], july: ['evening-lights-trees'], sokolov: ['event-dinner', 'case-park-evening'], lavrova: ['case-park-evening', 'event-dinner'], plenka: ['table-greenery-top', 'rustic-table-lanterns'], sever: ['evening-lights-trees', 'kzn-house'], alsu: ['p-photo-alsu', 'event-dinner'], denis: ['p-photo-denis', 'kzn-house'], svetfoto: ['corp-party', 'event-party', 'decor-balloons'] },
  };
  /* метки пишем строкой через пробел, подбор читает списком */
  const asList = new Proxy({}, { set: (o, k, v) => { o[k] = typeof v === 'string' ? v.split(' ').filter(Boolean) : v; return true; } });
  D.look = { galX, tags: Object.assign(asList, tags), words, grid, gridX, tall, styleTags, gal, cases };
})();
