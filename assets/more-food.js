/* еда, декор, пары и свадьбы агентств: новые фото и новые варианты для «Подобрать ещё» */
(() => {
  const D = window.EVD, K = D.look, by = (L, id) => L.find((x) => x.id === id);
  /* run('f-dom', 4) → f-dom-1 … f-dom-4; pics('d-shar', '2 3 4') — только названные номера */
  const pics = (p, l) => l.split(' ').map((n) => `${p}-${n}`), run = (p, n) => Array.from({ length: n }, (_, i) => `${p}-${i + 1}`);

  /* ---------- кейтеринг: у каждого своя кухня в кадре ---------- */
  Object.entries({ seasons: '1 2 3 4', sous: '1 2 3 4', fire: '1 2 3 4', furshet: '3 1 2 4', teplo: '1 2 3 4', mindal: '1 2 3 4', grill: '1 2 3 4', stol: '1 2 3 4', dom: '1 2 3 4' })
    .forEach(([id, l]) => { by(D.caterers, id).photos = pics(`f-${id}`, l); });
  D.caterers.push(
    {
      id: 'letnyaya', name: 'Летняя кухня', short: '«Летняя кухня»', g: 'f', region: 'any', kinds: ['wedding', 'corp', 'event'], rating: 4.7, reviews: 43, more: 1,
      perGuest: { 'Банкет': 3900, 'Фуршет': 2900 }, match: { wedding: 76, corp: 74, event: 79 }, photos: run('f-letnyaya', 4),
      menu: { wedding: 'Лёгкие салаты, горячее и лимонады с цветами', corp: 'Лёгкие закуски и домашние лимонады', event: 'Салаты, горячее и домашние лимонады' }, travel: ['по городу бесплатно', 'за город 8 000 ₽'],
      packs: [{ name: 'Банкет «Лето»', note: '4 подачи, 2 лимонада', price: '3 900 ₽ за гостя' }, { name: 'Фуршет', note: '8 позиций на гостя', price: '2 900 ₽ за гостя' }],
      manager: { name: 'Анна Кострова', first: 'Анна', role: 'менеджер', ini: 'АК' }, tasting: true,
    },
    {
      id: 'pasta', name: 'Паста и огонь', short: '«Паста и огонь»', g: 'f', region: 'any', kinds: ['wedding', 'corp', 'event'], rating: 4.8, reviews: 36, more: 1,
      perGuest: { 'Банкет': 4400, 'Фуршет': 3200 }, match: { wedding: 75, corp: 73, event: 78 }, photos: run('f-pasta', 4),
      menu: { wedding: 'Итальянский ужин: свежая паста и пицца с живого огня', corp: 'Пицца с живого огня и закуски', event: 'Свежая паста и пицца с живого огня' }, travel: ['по городу бесплатно', 'за город 9 000 ₽'],
      packs: [{ name: 'Банкет «Италия»', note: '3 закуски, паста, пицца из печи', price: '4 400 ₽ за гостя' }, { name: 'Фуршет', note: '9 позиций на гостя, пицца из печи', price: '3 200 ₽ за гостя' }],
      manager: { name: 'Марко Беллини', first: 'Марко', role: 'шеф и владелец', ini: 'МБ' }, tasting: true,
    },
    {
      id: 'sol', name: 'Север и соль', short: '«Север и соль»', g: 'm', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.7, reviews: 28, more: 1,
      perGuest: { 'Банкет': 5900, 'Фуршет': 4300 }, match: { wedding: 74, corp: 75, event: 76 }, photos: run('f-sol', 4),
      menu: { wedding: 'Лосось на огне, креветки и мидии', corp: 'Фуршет с рыбой и морепродуктами', event: 'Лосось на огне, креветки и мидии' }, travel: ['по Москве бесплатно', 'за город 10 000 ₽'],
      packs: [{ name: 'Банкет «Север»', note: '3 закуски, 2 горячих из рыбы', price: '5 900 ₽ за гостя' }, { name: 'Фуршет', note: '10 позиций на гостя', price: '4 300 ₽ за гостя' }],
      manager: { name: 'Илья Северов', first: 'Илья', role: 'шеф', ini: 'ИС' },
    },
  );

  /* ---------- декор: первая работа стоит на карточке, остальные внутри ---------- */
  const work = (role, id, L) => { by(D.team[role], id).work = L[0]; K.gal[id] = L; };
  work('decor', 'vetka', run('d-vetka', 4)); work('decor', 'fleur', run('d-fleur', 4)); work('decor', 'myata', run('d-myata', 4));
  work('decor', 'polevye', run('d-polevye', 4)); work('decor', 'sadstol', run('d-sadstol', 4)); work('decor', 'vaza', run('d-vaza', 4));
  work('decor', 'forma', ['d-forma-1', 'd-forma-4', 'decor-forma']); work('decor', 'shar', ['decor-balloons', ...pics('d-shar', '2 3 4')]);
  D.team.decor.push(
    {
      id: 'sadovnik', name: 'Мастерская «Садовник»', g: 'f', ini: 'МС', work: 'd-sadovnik-1', region: 'any', kinds: ['wedding', 'event', 'corp'], rating: 4.7, reviews: 26, more: 1,
      price: { wedding: 140000, event: 28000, corp: 95000 }, pack: { wedding: 'Букет, столы и проход к церемонии', event: 'Цветы на столы', corp: 'Цветы на столы и у входа' }, match: { wedding: 74, event: 75, corp: 71 },
      line: { wedding: 'Садовые розы, злаки и ягоды, всё по сезону', event: 'Крупные садовые букеты', corp: 'Крупные букеты для зала' },
    },
    {
      id: 'nit', name: 'Студия «Белая нить»', g: 'f', ini: 'БН', work: 'd-nit-1', region: 'any', kinds: ['wedding', 'event'], rating: 4.8, reviews: 21, more: 1,
      price: { wedding: 170000, event: 30000 }, pack: { wedding: 'Текстиль, посуда и цветы', event: 'Сервировка и цветы' }, match: { wedding: 73, event: 73 },
      line: { wedding: 'Лён, светлая керамика и пионы', event: 'Светлая посуда, лён и цветы на стол' },
    },
    {
      id: 'listya', name: 'Студия «Свет и листья»', g: 'f', ini: 'СЛ', work: 'd-listya-1', region: 'any', kinds: ['wedding', 'event', 'corp'], rating: 4.6, reviews: 17, more: 1,
      price: { wedding: 125000, event: 26000, corp: 120000 }, pack: { wedding: 'Лампы, люстры и цветы', event: 'Лампы и цветы на столы', corp: 'Свет в зале и цветы на столы' }, match: { wedding: 72, event: 74, corp: 73 },
      line: { wedding: 'Тёплый свет в саду и в зале, цветы рядом с ним', event: 'Тёплый свет и живые цветы', corp: 'Тёплый свет в зале' },
    },
  );
  Object.assign(K.gal, { sadovnik: run('d-sadovnik', 4), nit: run('d-nit', 4), listya: run('d-listya', 4) });

  /* концепции: свои фото, не те же, что у площадок и декораторов */
  Object.entries({ provence: ['decor-lavender-can', 'd-provence-2', 'd-provence-3', 'decor-lavender-vase'], white: run('d-white', 4), linen: ['d-linen-1', 'd-linen-2', 'table-greenery-top', 'd-linen-4'] })
    .forEach(([id, L]) => { by(D.concepts.wedding, id).photos = L; });

  /* ---------- фотографы и видео: один человек — один почерк ---------- */
  work('photo', 'svetfoto', ['couple-sunset', ...pics('c-svetfoto', '2 3 4 5')]);
  /* первыми кадры, где люди целиком: на странице видны четыре, снимки со срезанными головами в конце */
  work('photo', 'lavrova', pics('c-lavrova', '3 5 4 2 1')); work('photo', 'denis', pics('c-denis', '1 4 5 2 3'));
  work('photo', 'sokolov', pics('c-sokolov', '1 3 4 5 2')); work('photo', 'plenka', pics('c-plenka', '1 2 5 3 4'));
  ['alsu', 'sever'].forEach((id) => work('photo', id, run(`c-${id}`, 5)));
  work('video', 'kadr', pics('c-kadr', '4 1 2 5')); work('video', 'lenta', run('c-lenta', 5));
  work('video', 'mig', run('c-mig', 4)); work('video', 'minuta', pics('c-minuta', '1 4 3 2'));
  /* деловые мероприятия и дни рождения: у тех же людей свои съёмки, без свадебных кадров */
  const shoots = (kind, o) => Object.entries(o).forEach(([id, L]) => {
    const x = by(D.team[['kadr', 'lenta', 'mig', 'minuta'].includes(id) ? 'video' : 'photo'], id);
    K.galX[kind][id] = L; x.works = Object.assign({}, x.works, { [kind]: L[0] });
  });
  shoots('corp', {
    lavrova: pics('c-lavrova-k', '2 1 3'), sokolov: run('c-sokolov-k', 3), plenka: ['corp-party', ...pics('c-plenka-k', '2 3')], sever: pics('c-sever-k', '4 2 3 1'),
    alsu: run('c-alsu-k', 2), denis: run('c-denis-k', 3), svetfoto: run('c-svetfoto-k', 2),
    kadr: [...run('c-kadr-k', 2), 'team-videographer-portrait'], lenta: run('c-lenta-k', 3), mig: ['event-party', 'c-mig-k-2'], minuta: run('c-minuta-k', 3),
  });
  shoots('event', {
    lavrova: run('c-lavrova-b', 2), sokolov: run('c-sokolov-b', 2), plenka: run('c-plenka-b', 2), sever: pics('c-sever-b', '2 1 3'),
    alsu: run('c-alsu-b', 3), denis: run('c-denis-b', 2), svetfoto: pics('c-svetfoto-b', '2 1'),
  });

  /* ---------- агентства: по три мероприятия, у каждого три кадра ---------- */
  const one = (t, where, g, sum, when, ph) => ({ t, where, g, sum, when, ph });
  Object.assign(K.cases, {
    tihaya: [
      one('Праздник в саду', 'Усадьба «Липовый сад»', '90 гостей', '2,3 млн ₽', 'июнь 2026', run('c-tihaya-2', 3)),
      one('Камерная свадьба', 'Коломна', '24 гостя', '980 тыс. ₽', 'май 2026', run('c-tihaya-3', 3)),
      one('Осень у кромки леса', 'Усадьба «Ольховка»', '46 гостей', '1,8 млн ₽', 'октябрь 2026', pics('c-tihaya-1', '2 1 3')),
    ],
    palms: [
      one('Огоньки в лесу', 'Клуб «Сосновая гавань»', '60 гостей', '1,6 млн ₽', 'август 2026', run('c-palms-1', 3)),
      one('Подсолнухи', 'Загородный дом под Серпуховом', '45 гостей', '1,4 млн ₽', 'июль 2026', run('c-palms-2', 3)),
      one('Свадьба на ферме', 'Ферма под Зарайском', '52 гостя', '1,3 млн ₽', 'сентябрь 2026', pics('c-palms-3', '2 3 1')),
    ],
    mirra: [
      one('Колоннада в старом парке', 'Усадебный парк под Звенигородом', '80 гостей', '3,9 млн ₽', 'сентябрь 2026', run('c-mirra-1', 3)),
      one('Вечер у большого окна', 'Зал на набережной', '70 гостей', '3,6 млн ₽', 'март 2026', run('c-mirra-2', 3)),
      one('Ивы у воды', 'Усадьба «Белый берег»', '64 гостя', '3,1 млн ₽', 'август 2026', run('c-mirra-3', 3)),
    ],
    sever: [
      one('Гала-ужин компании', 'Конгресс-холл «Северная башня»', '300 гостей', '6,4 млн ₽', 'ноябрь 2026', ['case-corp-gala', 'c-asever-1-2', 'corp-gala']),
      one('Конференция и вечер', 'Конференц-зал на Пресне', '220 гостей', '4,1 млн ₽', 'сентябрь 2026', ['case-corp-conf', ...pics('c-asever-2', '2 3')]),
      one('Концерт для команды', 'Пространство «Гранат»', '150 гостей', '3,2 млн ₽', 'май 2026', run('c-asever-3', 3)),
    ],
    tochka: [
      one('Новый год в лофте', 'Лофт «Цех № 5»', '180 гостей', '3,6 млн ₽', 'декабрь 2025', pics('c-tochka-1', '4 2 5')),
      one('Вечеринка для партнёров', 'Пространство «Гранат»', '170 гостей', '2,9 млн ₽', 'октябрь 2026', ['corp-neon', ...pics('c-tochka-2', '2 3')]),
      one('Летний праздник у озера', 'Парк-отель «Светлый бор»', '160 гостей', '2,7 млн ₽', 'июль 2026', run('c-tochka-3', 3)),
    ],
    zal: [
      one('Форум и вечер', 'Выставочный зал в Москве', '400 гостей', '9,8 млн ₽', 'апрель 2026', [...run('c-zal-1', 2), 'case-corp-party']),
      one('Юбилей компании', 'Конгресс-холл «Северная башня»', '250 гостей', '7,4 млн ₽', 'октябрь 2026', pics('c-zal-2', '3 1 2')),
      one('Концерт для сотрудников', 'Концертный зал в Москве', '900 гостей', '14,5 млн ₽', 'июнь 2026', run('c-zal-3', 3)),
    ],
    yasny: [
      one('День рождения в лофте', 'Лофт «Красная линия»', '35 гостей', '410 тыс. ₽', 'ноябрь 2026', run('c-yasny-2', 3)),
      one('Мамин юбилей', 'Веранда «Вишнёвый сад»', '40 гостей', '520 тыс. ₽', 'июнь 2026', pics('c-yasny-1', '2 1 3')),
      one('Тропическая вечеринка', 'Терраса «Крыша»', '50 гостей', '580 тыс. ₽', 'июль 2026', run('c-yasny-3', 3)),
    ],
    semya: [
      one('Праздник для дочки', 'Веранда «Вишнёвый сад»', '28 гостей', '320 тыс. ₽', 'май 2026', run('c-semya-3', 3)),
      one('Детский праздник во дворе', 'Дом с садом «Берёзы»', '30 гостей', '260 тыс. ₽', 'август 2026', run('c-semya-1', 3)),
      one('Семейный ужин', 'Камерный зал «Остоженка»', '25 гостей', '300 тыс. ₽', 'март 2026', run('c-semya-2', 3)),
    ],
    masterskaya: [
      one('Вечеринка с огоньками', 'Дом у озера «Тихая вода»', '50 гостей', '640 тыс. ₽', 'ноябрь 2026', run('c-masterskaya-1', 3)),
      one('Вечер в чёрном и золотом', 'Особняк в центре Москвы', '40 гостей', '690 тыс. ₽', 'октябрь 2026', run('c-masterskaya-3', 3)),
      one('Ужин в саду', 'Усадьба «Ольховка»', '36 гостей', '540 тыс. ₽', 'июль 2026', run('c-masterskaya-2', 3)),
    ],
  });
  /* обложка, название и короткий список агентства — из тех же мероприятий */
  Object.values(D.agencies).flat().forEach((a) => {
    const L = K.cases[a.id]; if (!L) return;
    a.cover = L[0].ph[0]; a.caseName = L[0].t; a.cases = L.map((c) => [c.t, `${c.g} · ${c.sum}`, c.ph[0]]);
  });

  /* ---------- что видно на фото: метки для подбора по эстетике ---------- */
  const see = (o) => Object.entries(o).forEach(([p, l]) => l.split('|').forEach((t, i) => { if (t.trim()) K.tags[`${p}-${i + 1}`] = t.trim(); }));
  see({
    'd-vetka': 'forest rustic|rustic garden|garden|light garden', 'd-fleur': 'light garden|light garden|light garden|light', 'd-forma': 'evening|evening||evening', 'd-shar': '|light|evening|light',
    'd-myata': 'light|light garden|light garden|light', 'd-polevye': 'rustic garden|rustic|garden light|light garden', 'd-sadstol': 'evening rustic|rustic light|rustic|evening rustic', 'd-vaza': 'light|light|light|light',
    'd-sadovnik': 'rustic|rustic|rustic garden|water light', 'd-nit': 'light|light garden|light garden|light rustic', 'd-listya': 'evening|evening garden|evening|evening garden',
    'd-provence': '|lavender light|lavender rustic', 'd-white': 'light|light|light|light', 'd-linen': 'rustic|garden||garden',
    'c-lavrova': 'water light|garden light|water light|light|light', 'c-sokolov': 'garden||classic evening||', 'c-alsu': 'garden light|garden rustic|garden|garden rustic|light', 'c-denis': 'brick light||||',
    'c-plenka': 'water light|water light|light|water light|light', 'c-svetfoto': '|forest evening|evening|water evening|water evening', 'c-sever': 'forest garden|forest garden|forest|forest water|forest',
    'c-kadr': 'evening|evening||classic|', 'c-lenta': 'garden|rustic light|garden light|water|water', 'c-mig': 'light|garden|light|water', 'c-minuta': 'water light|light|water|garden light',
    'c-tihaya-1': 'forest rustic|garden|forest rustic', 'c-tihaya-2': 'garden|garden|garden light', 'c-tihaya-3': '|light garden|garden',
    'c-palms-1': 'forest evening|evening forest|garden', 'c-palms-2': 'garden rustic|garden evening|rustic garden', 'c-palms-3': 'rustic|light garden|garden rustic',
    'c-mirra-1': 'garden|garden|forest', 'c-mirra-2': 'evening||classic', 'c-mirra-3': 'water evening|water garden|light',
    'c-asever-1': '|light', 'c-asever-2': '|evening|classic', 'c-asever-3': 'evening|evening|evening', 'c-tochka-1': 'evening|evening|classic evening|evening|classic evening', 'c-tochka-2': '|evening|evening', 'c-tochka-3': 'water forest|evening|evening',
    'c-zal-1': 'evening|evening', 'c-zal-2': 'classic evening|evening|classic evening', 'c-zal-3': 'evening|evening|evening',
    'c-yasny-1': 'light|light|light', 'c-yasny-2': 'evening|classic evening|evening', 'c-yasny-3': 'light|light|light', 'c-semya-1': 'garden|light|garden', 'c-semya-2': 'rustic light|rustic|light', 'c-semya-3': 'garden light|brick|rustic light',
    'c-masterskaya-1': 'evening|evening|evening', 'c-masterskaya-2': 'rustic evening|rustic|garden', 'c-masterskaya-3': 'evening|evening|evening',
  });

  /* эти кадры хорошо стоят вертикально; число — где предмет по ширине, в процентах */
  Object.assign(K.tall, {
    'c-tihaya-2-1': 50, 'c-alsu-1': 25, 'c-sever-1': 76, 'c-sever-4': 61, 'c-lavrova-3': 57, 'c-mirra-3-1': 50, 'c-palms-1-1': 48, 'c-sokolov-3': 56, 'c-mirra-1-1': 46, 'c-mirra-2-1': 46, 'c-denis-1': 84, 'c-palms-2-1': 43,
    'd-vetka-1': 58, 'd-myata-1': 30, 'd-fleur-1': 51, 'd-polevye-2': 71, 'd-provence-2': 65, 'd-sadstol-4': 53, 'd-listya-1': 70, 'd-listya-3': 42, 'd-sadovnik-4': 74,
  });
})();
