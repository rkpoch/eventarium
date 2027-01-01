/* площадки: у каждой свои фото одного места, и новые варианты для «Подобрать ещё» */
(() => {
  const D = window.EVD, K = D.look, V = (id) => D.venues.find((v) => v.id === id);
  /* pics('bor', 'evening-lights-trees 2 3') → evening-lights-trees, v-bor-2, v-bor-3: номер — свой файл площадки, слово — имя файла целиком.
     v-…-table и v-…-dinner: столы площадки, которая готовит сама: по этим словам карточка «Кейтеринг от площадки» берёт её фото, а не общее */
  const pics = (id, l) => l.split(' ').map((n) => (/^\d+$/.test(n) ? `v-${id}-${n}` : n));

  /* ---------- новые площадки: видны после «Подобрать ещё» ---------- */
  D.venues.push(
    {
      id: 'prudy', name: 'Усадьба «Тихие пруды»', short: '«Тихие пруды»', g: 'f', city: 'Подмосковье', kinds: ['wedding', 'event', 'corp'], more: 1,
      kind: 'Усадьба у прудов', rating: 4.7, reviews: 36, area: 'Чехов', where: 'Чехов · 47 км от МКАД', road: '~1 ч 15 мин из центра', km: 47, out: true, cap: 120,
      price: 120000, unit: 'аренда на сутки', kitchen: 'ext', style: 'Эко', styles: ['Эко'], ceremony: 'у пруда', night: 24, dir: 'Симферопольское',
      setting: 'пруды и деревянный дом «Тихих прудов»', match: { wedding: 77, event: 78, corp: 74 }, mapAt: [48, 84],
      blurb: 'Пруды с ивами и кувшинками, деревянный дом и мостки у воды. Усадьба на сутки только ваша, спешить никуда не нужно.',
      conds: [['Свой алкоголь', 'без сбора'], ['Выездная регистрация', 'у пруда, место бесплатно'], ['Ночёвка', '24 места в доме'], ['Парковка', 'на 35 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 30 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Мария Соловьёва', first: 'Мария', role: 'управляющая усадьбой', ini: 'МС' }, phone: '+7 926 540-71-38',
      feedback: [{ who: 'Настя и Фёдор', when: 'август 2026', stars: 5, text: 'Расписались у пруда, а потом до ночи сидели на мостках. Половина гостей осталась ночевать.' }],
      rain: 'Зал в доме на 120 гостей', parking: 35, flat: false, plus: [['Усадьба на сутки только ваша'], ['Мостки у воды для съёмки', '', 1]], cold: 'в зале дома',
    },
    {
      id: 'belysad', name: 'Дом с верандой «Белый\u00a0сад»', short: '«Белый сад»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'event'], more: 1,
      kind: 'Сад с белой верандой', rating: 4.8, reviews: 24, area: 'Апрелевка', where: 'Апрелевка · 25 км от МКАД', road: '~50 минут из центра', km: 25, out: true, cap: 100,
      price: 90000, unit: 'аренда 10 ч', kitchen: 'ext', style: 'Прованс', styles: ['Прованс'], ceremony: 'в саду у веранды', night: 0, dir: 'Киевское',
      setting: 'сад и белую веранду «Белого сада»', match: { wedding: 78, event: 80 }, mapAt: [30, 70],
      blurb: 'Белая веранда в цветущем саду. Ужин под крышей, регистрация в двух шагах, среди деревьев.',
      conds: [['Свой алкоголь', 'без сбора'], ['Выездная регистрация', 'в саду, место бесплатно'], ['Парковка', 'на 20 машин'], ['Музыка на улице', 'до 22:00']],
      cancel: 'Перенос даты бесплатно за 30 дней. При отмене позже удерживают 20% предоплаты.',
      manager: { name: 'Денис Рогов', first: 'Денис', role: 'менеджер площадки', ini: 'ДР' }, phone: '+7 915 326-80-14',
      feedback: [{ who: 'Юля и Антон', when: 'июнь 2026', stars: 5, text: 'Пошёл дождь, и мы просто остались на веранде. На фотографиях всё белое и зелёное.' }],
      rain: 'Крытая веранда на 100 гостей', parking: 20, flat: true, plus: [['Столы и белые стулья уже стоят']], open: [5, 9],
    },
    {
      id: 'ambar', name: 'Ферма «Амбар»', short: '«Амбар»', g: 'f', city: 'Подмосковье', kinds: ['wedding', 'event', 'corp'], more: 1,
      kind: 'Деревянный зал в полях', rating: 4.7, reviews: 41, area: 'Бронницы', where: 'Бронницы · 38 км от МКАД', road: '~1 ч из центра', km: 38, out: true, cap: 160,
      price: 85000, unit: 'аренда 12 ч', kitchen: 'own', ownKitchen: 3600, style: 'Эко', styles: ['Эко'], ceremony: 'в поле у амбара', night: 0, dir: 'Новорязанское',
      setting: 'деревянный зал и поля «Амбара»', match: { wedding: 76, event: 81, corp: 77 }, mapAt: [76, 70],
      blurb: 'Большой деревянный зал с балками и гирляндами, вокруг поля. Готовят на месте из фермерских продуктов.',
      conds: [['Свой алкоголь', 'без сбора'], ['Выездная регистрация', 'в поле, место бесплатно'], ['Парковка', 'на 50 машин'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 21 день. При отмене позже удерживают 20% предоплаты.',
      manager: { name: 'Полина Ершова', first: 'Полина', role: 'хозяйка фермы', ini: 'ПЕ' }, phone: '+7 903 684-17-52',
      feedback: [{ who: 'Кирилл', when: 'сентябрь 2026', stars: 5, text: 'Отмечали юбилей, было шестьдесят человек. Еда с самой фермы, дети весь вечер бегали по полю.' }],
      rain: 'Зал на 160 гостей', parking: 50, flat: true, plus: [['Длинные столы и лавки уже стоят'], ['Закат над полем', '', 1]], cold: 'в деревянном зале',
    },
  );

  /* ---------- фото: первым общий вид, по нему выбирают; ни одно не повторяется у соседей ---------- */
  Object.entries({
    lipovy: 'venue-lipovy-tent ceremony-pond-arch tent-table-lights 4 6 5 7 8', bereg: 'lake-aisle v-bereg-table 3 6 4 9 7 5', ozero: '1 2 case-white-ceremony 8 4 7 5 6', prichal: '1 2 3 6 5 4 7 8',
    gavan: 'pine-ceremony pine-dinner-lights 3 rustic-table-lanterns 9 8 5 7', sosny: '6 case-candles-forest 3 4 5 7 2', presnya: 'orangery-hero orangery-table-wide 6 4 3 7 8 5', letny: '1 3 9 8 7 v-letny-table 4 6',
    olkhovka: 'estate-lawn-ceremony 2 3 8 4 10 5 11', bor: 'evening-lights-trees 2 3 4 6 5 7', vishnya: '2 case-garden-dinner 3 6 case-park-evening 8 5 7', lug: 'case-chandelier-tent tent-draped-chandeliers case-glass-hall 6 4 7 5 8', berezy: 'kzn-house event-dinner 3 4 6 5 8',
    ostozhenka: 'kzn-restaurant v-ostozhenka-table 3 6 4 8 7 9', krasnaya: '1 6 7 8 3 4 9 5', cech: 'corp-loft-hall 2 3 6 corp-stage-led 7 8 9', granat: '3 1 6 2 8 7 9 4', prech: 'corp-mansion-hall 6 2 4 8 7 9 3', tower: '1 2 3 6 4 v-tower-dinner', roof: '1 corp-rooftop 3 5 4',
    kveranda: 'kzn-veranda 2 3 5 4', kloft: 'kzn-loft 2 3 4', khouse: '1 2 3 5 4 6', kzhuravl: '1 v-kzhuravl-table 3 5 4', ksail: '1 kzn-sail 3 5 4',
    prudy: '1 2 3 7 4 6 5 8', belysad: '1 2 3 6 4 7 5 8', ambar: '1 2 v-ambar-table 6 4 5 7',
  }).forEach(([id, l]) => { const v = V(id); v.photos = pics(id, l); delete v.looks; });

  /* на дне рождения и корпоративе свадебных кадров нет: арки, ряды стульев для церемонии, пары и платья убраны */
  const looks = (id, l, kinds = V(id).kinds.filter((k) => k !== 'wedding')) => { V(id).looks = Object.fromEntries(kinds.map((k) => [k, pics(id, l)])); };
  Object.entries({
    lipovy: 'venue-lipovy-tent tent-table-lights 4 6 5 7 8', bereg: 'v-bereg-table 3 4 9 7 5', ozero: '1 2 4 8 7 5 6', gavan: 'pine-dinner-lights 3 6 rustic-table-lanterns 9 8 7', sosny: '6 3 4 5 7 2', olkhovka: '2 7 3 8 10 6 11',
    vishnya: 'case-garden-dinner 3 case-park-evening 6 8 5', lug: 'case-chandelier-tent tent-draped-chandeliers case-glass-hall 6 7 5 8', kzhuravl: '1 v-kzhuravl-table 5 4', prudy: '1 2 3 7 4 6 8',
  }).forEach(([id, l]) => looks(id, l));
  /* пустой цех хорош для компании; свадьбе и дню рождения первым показываем зал со столами */
  looks('cech', '2 corp-loft-hall 3 6 corp-stage-led 7 8 9', ['wedding', 'event']);

  /* остальные города: у четырёх площадок тоже по одному месту; с Москвой и Казанью в одном проекте они не встречаются */
  Object.entries({ loft: 'kloft', rest: 'ostozhenka', terr: 'roof', house: 'prech' }).forEach(([k, id]) => { const t = D.cityVenueTpl.find((x) => x.k === k); t.photos = V(id).photos; delete t.looks; });

  /* ---------- что видно на фото: метки для подбора по эстетике ----------
     по ним выбирается обложка, поэтому у деталей меток нет или те же, что у общего вида */
  Object.entries({
    lipovy: '|||garden|garden', bereg: '||water||water', ozero: 'water garden|water garden||water|', prichal: 'water evening|water||water',
    gavan: '||forest water||forest|forest', sosny: '||forest|rustic||forest rustic', presnya: '||light garden|garden|light garden', letny: 'light garden|||',
    olkhovka: '|garden|garden|garden light|garden||garden', bor: '|forest rustic|forest||garden', vishnya: '|garden light|||', berezy: '|||garden rustic|',
    ostozhenka: '||classic|light', krasnaya: 'brick light||brick||light', cech: '|brick|brick|', granat: 'light|light|light|', prech: '|classic|classic|', tower: 'light||light|light|', roof: 'evening|||',
    kveranda: '|rustic garden|rustic|garden', kloft: '|brick|brick|', khouse: 'garden rustic|rustic|rustic garden|', kzhuravl: 'classic light|||', ksail: 'water||water|water',
    prudy: 'water garden|water rustic|water garden|water|', belysad: 'light garden||light|garden|light', ambar: 'rustic evening|rustic|||rustic',
  }).forEach(([id, l]) => l.split('|').forEach((t, i) => { if (t) K.tags[`v-${id}-${i + 1}`] = t; }));
  Object.assign(K.tags, {
    'v-bereg-table': 'water light classic', 'v-kzhuravl-table': 'classic light', 'v-tower-dinner': 'evening',
    'v-letny-9': 'evening', 'v-presnya-6': 'light garden', 'v-krasnaya-7': 'brick evening', 'v-prech-6': 'classic', 'v-prech-8': 'classic', 'v-granat-6': 'light', 'v-cech-6': 'brick', 'v-olkhovka-8': 'classic', 'v-lug-6': 'evening', 'v-prichal-6': 'water evening',
  });

  /* «Кейтеринг от площадки» показывает блюда, а не зал: по четыре фото на кухню, первое на обложке */
  D.own = Object.fromEntries(['letny', 'presnya', 'prech', 'ostozhenka'].map((id) => [id, [1, 2, 3, 4].map((n) => `own-${id}-${n}`)]));

  /* на фото у «Ольховки» дом с колоннами, а не белый */
  V('olkhovka').setting = 'газон и усадебный дом «Ольховки»';

  /* ---------- описание под фото: летнее и, если зимой всё проходит внутри, зимнее ---------- */
  Object.entries({
    olkhovka: 'Усадебный дом, старый сад и газон, где расставляют стулья для регистрации. Если пойдёт дождь, всё переносят в зал главного дома.',
    bor: 'Парк среди сосен: вечером между деревьями зажигают гирлянды и столы ставят прямо под ними. Гости могут остаться на ночь.',
    granat: 'Светлый зал с высокими окнами, рядом двор с летней верандой. Есть мобильная сцена, в тёплый день столы можно накрыть на улице.',
    prech: 'Парадный зал с лепниной, хрустальными люстрами и паркетом. Готовят здесь же, но можно пригласить и другой кейтеринг.',
    tower: 'Зал на 50-м этаже, за окнами вся Москва. Экран и звук можно взять на месте, готовят здесь же.',
    roof: 'Терраса с видом на крыши центра. В прохладный вечер её закрывают прозрачным шатром и греют пол.',
    kloft: 'Кирпичные стены, длинный деревянный стол и лампы на проводах. До улицы Баумана 7 минут пешком.',
    khouse: 'Старый дом в Слободе и сад вокруг него. Летом стол накрывают на улице, тихо и по-домашнему.',
    kzhuravl: 'Большой белый зал с люстрами и круглыми столами, в самом центре Казани. Готовят здесь же.',
    ksail: 'Причал на Казанке: лодки, вода и закат. Если пойдёт дождь, есть зал яхт-клуба.',
  }).forEach(([id, t]) => { V(id).blurb = t; });
  Object.entries({
    bereg: 'Зал с большими окнами на воду, готовят здесь же. В холодное время и регистрация, и ужин проходят в нём.',
    gavan: 'Банкетный зал клуба, а вокруг сосны. В холодное время накрывают внутри, готовят здесь же.',
    olkhovka: 'Усадебный дом, вокруг старый сад. В холодное время и регистрация, и ужин проходят в зале главного дома.',
    bor: 'Большой зал в парке среди сосен, хватит на 300 гостей. После вечера можно никуда не ехать: есть номера.',
    granat: 'Светлый зал с высокими окнами и мобильной сценой. Музыка до полуночи, до метро пять минут.',
    prichal: 'Зал с видом на воду, готовят прямо здесь. От метро «Алтуфьево» ходит автобус, гости доберутся и без машины.',
    berezy: 'Небольшой дом, весь участок только ваш. В холодное время собираются в зале, для своих и без лишней торжественности.',
    prudy: 'Деревянный дом у прудов, в зале хватит места на 120 гостей. Усадьба на сутки только ваша, спешить никуда не нужно.',
    ambar: 'Большой деревянный зал с балками и гирляндами. Готовят на месте из фермерских продуктов.',
  }).forEach(([id, t]) => { V(id).blurbCold = t; });
  const TPL = {
    loft: 'Кирпичный зал с большими окнами. Внутри пусто, поэтому столы можно поставить как угодно.',
    rest: 'Светлый ресторан в центре города. Готовят здесь же, но можно пригласить и другой кейтеринг.',
    terr: 'Открытая терраса, с которой виден закат. Часть столов стоит под крышей, дождь не помешает.',
    house: 'Парадный зал с лепниной и люстрами, вмещает до 300 гостей. Готовят здесь же, но можно пригласить и другой кейтеринг.',
  };
  D.cityVenueTpl.forEach((t) => { t.blurb = TPL[t.k]; });
})();
