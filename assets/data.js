/* Ивентариум — данные. Всё, что видит человек, собирается из ответов брифа:
   тип мероприятия (свадьба / корпоратив / любое другое), город, число гостей, дата и режим бюджета.
   Смета считается только в core.js (est) из этих данных — одна модель на все экраны. */
window.EVD = (() => {
  'use strict';

  /* ---------- заказчик ---------- */
  const me = { name: 'Анна Смирнова', first: 'Анна', ini: 'АС', color: '#2B2A3A', mail: 'anna.smirnova@yandex.ru', phone: '+7 926 555-12-34' };
  /* «сегодня» в истории проекта и демо-часы: заявки уходят в 14:00, подтверждения 14:05–16:10 */
  const today = { y: 2026, m: 11, d: 12, label: '12 декабря' };

  /* ---------- города ---------- */
  const cities = {
    'Москва': { prep: 'в Москве', gen: 'Москвы', region: 'msk' },
    'Подмосковье': { prep: 'в Подмосковье', gen: 'Подмосковья', region: 'msk' },
    'За городом': { prep: 'за городом', gen: 'Подмосковья', region: 'msk' },
    'Казань': { prep: 'в Казани', gen: 'Казани', region: 'kzn', streets: ['ул. Баумана', 'Кремлёвская наб.', 'ул. Право-Булачная', 'Старо-Татарская слобода'] },
    'Санкт-Петербург': { prep: 'в Петербурге', gen: 'Петербурга', region: 'city', streets: ['наб. Обводного канала', 'ул. Рубинштейна', 'Петроградская сторона', 'Крестовский остров'] },
    'Екатеринбург': { prep: 'в Екатеринбурге', gen: 'Екатеринбурга', region: 'city', streets: ['ул. Вайнера', 'Плотинка', 'ул. Малышева', 'Шарташ'] },
    'Сочи': { prep: 'в Сочи', gen: 'Сочи', region: 'city', streets: ['Курортный проспект', 'Морской вокзал', 'Мацеста', 'Красная Поляна'] },
    'Новосибирск': { prep: 'в Новосибирске', gen: 'Новосибирска', region: 'city', streets: ['Красный проспект', 'Михайловская наб.', 'ул. Ленина', 'Академгородок'] },
    'Нижний Новгород': { prep: 'в Нижнем Новгороде', gen: 'Нижнего Новгорода', region: 'city', streets: ['Рождественская ул.', 'Большая Покровская', 'Нижне-Волжская наб.', 'Верхние Печёры'] },
    'Краснодар': { prep: 'в Краснодаре', gen: 'Краснодара', region: 'city', streets: ['ул. Красная', 'Кубанская наб.', 'ул. Северная', 'Покровка'] },
    'Калининград': { prep: 'в Калининграде', gen: 'Калининграда', region: 'city', streets: ['Рыбная деревня', 'ул. Тельмана', 'Амалиенау', 'Светлогорск'] },
    'Минск': { prep: 'в Минске', gen: 'Минска', region: 'city', streets: ['пр. Независимости', 'Октябрьская ул.', 'Троицкое предместье', 'Зелёный Луг'] },
  };

  /* ---------- площадки ----------
     kinds — под какие мероприятия подходят; cap — вместимость; out — за городом;
     tent — шатёр на улице (нужен генератор); kitchen: ext — кухни нет, кейтеринг приглашают, сбора за это нет;
     own — готовит сама площадка, ownKitchen — её меню на гостя. Другой кейтеринг туда тоже можно, fee — сбор за это с гостя;
     only: true — другой нельзя, таких площадок единицы. Словами всё это говорит EV.foodOf, в conds про еду не пишем */
  const venues = [
    {
      id: 'lipovy', name: 'Усадьба «Липовый сад»', short: '«Липовый сад»', g: 'f', city: 'Подмосковье', kinds: ['wedding', 'event'],
      kind: 'Загородная усадьба', rating: 4.9, reviews: 38, area: 'Истра', where: 'Истра · 45 км от МКАД', road: '~1 ч 10 мин из центра', km: 45, out: true, tent: true, cap: 120,
      price: 320000, unit: 'аренда 12 ч', kitchen: 'ext', style: 'Прованс', styles: ['Прованс', 'Эко'], ceremony: 'у пруда', night: 20,
      setting: 'шатёр и пруд «Липового сада»', match: { wedding: 94, event: 78 }, dir: 'Новорижское', mapAt: [18, 44],
      photos: ['venue-lipovy-tent', 'ceremony-pond-arch', 'tent-table-lights', 'decor-lavender-can'],
      blurb: 'Лавандовое поле рядом с шатром, вечером в пруду отражаются огни. Под прованс почти ничего не придётся докупать.',
      conds: [['Свой алкоголь', 'без пробкового сбора'], ['Выездная регистрация', 'у пруда, место согласовано'], ['Ночёвка', '20 мест в гостевом доме'], ['Парковка', 'на 40 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 90 дней. При отмене позже удерживают 30% предоплаты, раньше возвращают всё.',
      manager: { name: 'Ольга Лебедева', first: 'Ольга', role: 'менеджер площадки', ini: 'ОЛ' }, phone: '+7 926 418-27-90',
      feedback: [
        { who: 'Мария и Артём', when: 'август 2026', stars: 5, text: 'Регистрация у пруда на закате, гости до сих пор вспоминают. Ольга на связи с утра до ночи.' },
        { who: 'Ксения', when: 'июль 2026', stars: 5, text: 'Шатёр большой и светлый. К вечеру поставили боковые стенки, и дождя никто не заметил.' },
        { who: 'Денис и Лиза', when: 'июнь 2026', stars: 4, text: 'Красиво и спокойно. Дорога из Москвы занимает час, гостей лучше предупредить заранее.' },
      ],
    },
    {
      id: 'bereg', name: 'Усадьба «Белый берег»', short: '«Белый берег»', g: 'f', city: 'Подмосковье', kinds: ['wedding', 'event'],
      kind: 'Усадьба у воды', rating: 4.8, reviews: 51, area: 'Дмитровское ш.', where: 'Дмитровское ш. · 38 км от МКАД', road: '~1 ч из центра', km: 38, out: true, cap: 100,
      price: 280000, unit: 'аренда 12 ч', kitchen: 'own', ownKitchen: 8200, fee: 1000, style: 'Классика', styles: ['Классика'], ceremony: 'на террасе у воды', night: 0,
      setting: 'террасу у воды «Белого берега»', match: { wedding: 89, event: 74 }, dir: 'Дмитровское', mapAt: [47, 14],
      photos: ['lake-aisle', 'tent-draped-chandeliers'],
      blurb: 'Торжественное место на берегу: белые стулья у самой воды, а вечером люстры в шатре.',
      conds: [['Свой алкоголь', 'сбор 900 ₽ за бутылку'], ['Выездная регистрация', 'на террасе у воды'], ['Ночёвка', 'нет'], ['Парковка', 'на 60 машин'], ['Музыка на улице', 'до 22:00']],
      cancel: 'Перенос бесплатно за 60 дней. При отмене удерживают 50% предоплаты.',
      manager: { name: 'Виктор Ахмедов', first: 'Виктор', role: 'менеджер площадки', ini: 'ВА' }, phone: '+7 916 702-55-13',
      feedback: [{ who: 'Алина', when: 'сентябрь 2026', stars: 5, text: 'Очень торжественно, терраса у воды на фото выглядит как в кино.' }],
    },
    {
      id: 'gavan', name: 'Клуб «Сосновая гавань»', short: '«Сосновая гавань»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'corp', 'event'],
      kind: 'Загородный клуб', rating: 4.7, reviews: 64, area: 'Новорижское ш.', where: 'Новорижское ш. · 32 км от МКАД', road: '~50 мин из центра', km: 32, out: true, cap: 250,
      price: 260000, unit: 'аренда 12 ч', kitchen: 'own', ownKitchen: 7900, fee: 900, style: 'Эко', styles: ['Эко'], ceremony: 'на поляне в соснах', night: 40,
      setting: 'поляну в соснах «Сосновой гавани»', match: { wedding: 83, corp: 76, event: 80 }, dir: 'Новорижское', mapAt: [24, 56],
      photos: ['pine-dinner-lights', 'pine-ceremony', 'rustic-table-lanterns'],
      blurb: 'Длинный стол между соснами, вечером гирлянды и фонари.',
      conds: [['Свой алкоголь', 'нельзя'], ['Выездная регистрация', 'на поляне'], ['Ночёвка', '40 мест'], ['Парковка', 'на 80 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос бесплатно за 45 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Нина Корнеева', first: 'Нина', role: 'менеджер площадки', ini: 'НК' }, phone: '+7 925 330-18-46',
      feedback: [{ who: 'Олег', when: 'июль 2026', stars: 5, text: 'Гости остались на ночь, утром был завтрак у озера. Лучшее продолжение.' }],
    },
    {
      id: 'presnya', name: 'Оранжерея «Пресненский сад»', short: '«Пресненский сад»', g: 'f', city: 'Москва', kinds: ['wedding', 'event'],
      kind: 'Оранжерея в центре', rating: 4.9, reviews: 27, area: 'Центр', where: 'Пресня · 10 мин от Садового', road: '10 мин от Садового', km: 4, out: false, cap: 200,
      price: 394000, unit: 'аренда 12 ч', kitchen: 'own', ownKitchen: 7800, fee: 1000, style: 'Прованс', styles: ['Прованс', 'Классика'], ceremony: 'в зимнем саду', night: 0,
      setting: 'стеклянную крышу оранжереи', match: { wedding: 91, event: 84 }, mapAt: [47.5, 47],
      photos: ['orangery-hero', 'orangery-table-wide', 'orangery-table-front'],
      blurb: 'Оливы и лаванда под стеклянной крышей: днём много света, вечером свечи и гирлянды.',
      conds: [['Свой алкоголь', 'сбор 500 ₽ за бутылку'], ['Выездная регистрация', 'в зимнем саду'], ['Ночёвка', 'нет'], ['Парковка', 'городская, платная'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос бесплатно за 90 дней. При отмене позже удерживают всю предоплату.',
      manager: { name: 'Алла Гусева', first: 'Алла', role: 'менеджер площадки', ini: 'АГ' }, phone: '+7 903 551-40-22',
      feedback: [{ who: 'Вика и Стас', when: 'май 2026', stars: 5, text: 'Ощущение, что ты в Провансе, а до дома 15 минут.' }],
    },
    {
      id: 'olkhovka', name: 'Усадьба «Ольховка»', short: '«Ольховка»', g: 'f', city: 'Подмосковье', kinds: ['wedding', 'event'],
      kind: 'Загородная усадьба', rating: 4.6, reviews: 22, area: 'Звенигород', where: 'Звенигород · 48 км от МКАД', road: '~1 ч 15 мин из центра', km: 48, out: true, cap: 140,
      price: 300000, unit: 'аренда 12 ч', kitchen: 'ext', style: 'Классика', styles: ['Классика'], ceremony: 'на газоне у дома', night: 0,
      setting: 'газон и белый дом «Ольховки»', match: { wedding: 78, event: 72 }, dir: 'Минское', mapAt: [11, 52],
      photos: ['estate-lawn-ceremony'],
      conds: [['Свой алкоголь', 'можно'], ['Выездная регистрация', 'на газоне'], ['Ночёвка', 'нет'], ['Парковка', 'на 50 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос бесплатно за 60 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Сергей Ольхин', first: 'Сергей', role: 'управляющий', ini: 'СО' }, phone: '+7 926 113-40-77',
    },
    {
      id: 'bor', name: 'Парк-отель «Светлый бор»', short: '«Светлый бор»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'corp', 'event'],
      kind: 'Парк-отель', rating: 4.5, reviews: 90, area: 'Солнечногорск', where: 'Солнечногорск · 41 км от МКАД', road: '~1 ч из центра', km: 41, out: true, cap: 300,
      price: 340000, unit: 'аренда 12 ч', kitchen: 'ext', style: 'Классика', styles: ['Классика'], ceremony: 'в парке', night: 60,
      setting: 'гирлянды в парке «Светлого бора»', match: { wedding: 76, corp: 81, event: 70 }, dir: 'Ленинградское', mapAt: [33, 16],
      photos: ['evening-lights-trees'],
      conds: [['Номера', 'на 60 гостей'], ['Парковка', 'на 120 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос бесплатно за 30 дней. При отмене позже удерживают 50% предоплаты.',
      manager: { name: 'Карина Бессонова', first: 'Карина', role: 'отдел мероприятий', ini: 'КБ' }, phone: '+7 495 640-22-18',
    },
    /* --- город: корпоративы и вечеринки --- */
    {
      id: 'cech', name: 'Лофт «Цех № 5»', short: '«Цех № 5»', g: 'm', city: 'Москва', kinds: ['corp', 'event', 'wedding'],
      kind: 'Лофт', rating: 4.9, reviews: 73, area: 'Бауманская', where: 'Бауманская · 7 мин от метро', road: '15 мин от Садового', km: 6, out: false, cap: 300,
      price: 420000, unit: 'аренда 8 ч', kitchen: 'ext', style: 'Лофт', styles: ['Лофт', 'Премиум'], ceremony: 'в малом зале', night: 0, metro: 'Бауманская',
      setting: 'кирпич и высокие окна «Цеха № 5»', match: { corp: 94, event: 82, wedding: 74 }, mapAt: [56, 45],
      photos: ['corp-loft-hall', 'corp-stage-led', 'corp-gala'], looks: { wedding: ['corp-party', 'corp-loft-hall', 'corp-gala'], event: ['corp-party', 'corp-loft-hall'] },
      blurb: 'Большой зал с готовой сценой: её не нужно везти и монтировать.',
      conds: [['Сцена', '8×4 м, подвес для света'], ['Парковка', 'на 30 машин'], ['Монтаж', 'с 10:00 в день мероприятия'], ['Музыка', 'до 01:00']],
      cancel: 'Перенос бесплатно за 30 дней. При отмене позже удерживают 50% предоплаты.',
      manager: { name: 'Глеб Шаров', first: 'Глеб', role: 'менеджер площадки', ini: 'ГШ' }, phone: '+7 916 455-08-21',
      feedback: [{ who: 'HR-отдел «Северстрой»', when: 'декабрь 2025', stars: 5, text: 'Провели новогодний корпоратив на 190 человек. Сцена, звук и гардероб без единой накладки.' }, { who: 'Ирина', when: 'март 2026', stars: 5, text: 'Глеб помог с планом рассадки и пустил подрядчиков на монтаж с утра.' }],
    },
    {
      id: 'granat', name: 'Пространство «Гранат»', short: '«Гранат»', g: 'n', city: 'Москва', kinds: ['corp', 'event'],
      kind: 'Креативное пространство', rating: 4.8, reviews: 56, area: 'Савёловская', where: 'Савёловская · 5 мин от метро', road: '20 мин от Садового', km: 7, out: false, cap: 180,
      price: 360000, unit: 'аренда 8 ч', kitchen: 'ext', style: 'Лофт', styles: ['Лофт', 'Эко'], ceremony: 'во дворе', night: 0, metro: 'Савёловская',
      setting: 'светлый зал и двор «Граната»', match: { corp: 88, event: 86 }, mapAt: [50, 34],
      photos: ['corp-granat', 'corp-neon'], looks: { event: ['kzn-veranda', 'corp-granat'] },
      conds: [['Сцена', 'мобильная, 6×3 м'], ['Двор', 'летняя веранда на 80 мест'], ['Парковка', 'на 15 машин'], ['Музыка', 'до 00:00']],
      cancel: 'Перенос бесплатно за 30 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Вера Лунина', first: 'Вера', role: 'менеджер площадки', ini: 'ВЛ' }, phone: '+7 925 671-33-90',
    },
    {
      id: 'prech', name: 'Особняк на Пречистенке', short: 'Особняк на Пречистенке', g: 'm', city: 'Москва', kinds: ['corp', 'wedding', 'event'],
      kind: 'Исторический особняк', rating: 4.8, reviews: 34, area: 'Кропоткинская', where: 'Кропоткинская · 4 мин от метро', road: 'внутри Садового', km: 2, out: false, cap: 250,
      price: 380000, unit: 'аренда 8 ч', kitchen: 'own', ownKitchen: 7200, fee: 800, style: 'Классика', styles: ['Классика', 'Премиум'], ceremony: 'в парадном зале', night: 0, metro: 'Кропоткинская',
      setting: 'парадный зал с лепниной особняка', match: { corp: 85, wedding: 84, event: 76 }, mapAt: [46.5, 50],
      photos: ['corp-mansion-hall', 'tent-draped-chandeliers'],
      conds: [['Зал', 'парадный, с лепниной и люстрами'], ['Гардероб', 'на 250 мест'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос бесплатно за 60 дней. При отмене позже удерживают 50% предоплаты.',
      manager: { name: 'Тимофей Гранин', first: 'Тимофей', role: 'управляющий', ini: 'ТГ' }, phone: '+7 495 228-14-60',
    },
    {
      id: 'tower', name: 'Конгресс-холл «Северная башня»', short: '«Северная башня»', g: 'm', city: 'Москва', kinds: ['corp'],
      kind: 'Конгресс-холл', rating: 4.7, reviews: 48, area: 'Москва-Сити', where: 'Москва-Сити · 3 мин от метро', road: '20 мин от Садового', km: 8, out: false, cap: 300,
      price: 520000, unit: 'аренда 8 ч', kitchen: 'own', ownKitchen: 7600, only: true, style: 'Премиум', styles: ['Премиум'], night: 0, metro: 'Деловой центр',
      setting: 'панорамный зал на 50-м этаже', match: { corp: 82 }, mapAt: [40, 47],
      photos: ['corp-tower-hall', 'corp-stage-led'],
      conds: [['Вид', 'панорама на 50-м этаже'], ['Техника', 'экран и звук можно взять на месте'], ['Парковка', 'на 100 машин'], ['Музыка', 'до 00:00']],
      cancel: 'Перенос бесплатно за 45 дней. При отмене позже удерживают всю предоплату.',
      manager: { name: 'Алексей Морозов', first: 'Алексей', role: 'отдел мероприятий', ini: 'АМ' }, phone: '+7 495 777-41-02',
    },
    {
      id: 'roof', name: 'Терраса «Крыша»', short: '«Крыша»', g: 'f', city: 'Москва', kinds: ['corp', 'event'],
      kind: 'Терраса на крыше', rating: 4.8, reviews: 41, area: 'Китай-город', where: 'Китай-город · 6 мин от метро', road: 'внутри Садового', km: 1, out: false, cap: 120,
      price: 290000, unit: 'аренда 6 ч', kitchen: 'ext', style: 'Лофт', styles: ['Лофт'], night: 0, metro: 'Китай-город',
      setting: 'террасу с видом на крыши', match: { corp: 80, event: 88 }, mapAt: [51, 49],
      photos: ['corp-rooftop', 'evening-lights-trees'],
      conds: [['Тёплый пол и шатёр', 'в прохладные вечера'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос бесплатно за 30 дней.',
      manager: { name: 'Лия Арсеньева', first: 'Лия', role: 'менеджер', ini: 'ЛА' }, phone: '+7 903 410-55-66',
    },
    /* --- Казань --- */
    {
      id: 'kveranda', name: 'Веранда на Кремлёвской', short: 'Веранда на Кремлёвской', g: 'f', city: 'Казань', kinds: ['event', 'wedding', 'corp'],
      kind: 'Ресторан с верандой', rating: 4.9, reviews: 44, area: 'Кремлёвская наб.', where: 'Кремлёвская наб., 21 · вид на Казанку', road: '5 мин от Кремля', km: 1, out: false, cap: 60,
      price: 90000, unit: 'аренда 6 ч', kitchen: 'ext', style: 'Классика', styles: ['Классика', 'Эко'], night: 0,
      setting: 'веранду с видом на Казанку', match: { event: 93, wedding: 84, corp: 70 }, mapAt: [50, 40],
      photos: ['kzn-veranda', 'kzn-restaurant'],
      blurb: 'С веранды видно Кремль и Казанку, а небольшой компании здесь не тесно и не пусто.',
      conds: [['Свой торт', 'можно'], ['Музыка', 'до 23:00'], ['Парковка', 'городская']],
      cancel: 'Перенос бесплатно за 14 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Гульнара Сабирова', first: 'Гульнара', role: 'администратор', ini: 'ГС' }, phone: '+7 917 266-40-13',
      feedback: [{ who: 'Диляра', when: 'сентябрь 2026', stars: 5, text: 'Праздновали 30-летие на закате. Вид на Кремль сделал весь вечер.' }],
    },
    {
      id: 'kloft', name: 'Лофт «Кирпич»', short: '«Кирпич»', g: 'm', city: 'Казань', kinds: ['event', 'corp', 'wedding'],
      kind: 'Лофт', rating: 4.8, reviews: 39, area: 'ул. Право-Булачная', where: 'ул. Право-Булачная, 33 · центр', road: '7 мин от ул. Баумана', km: 1, out: false, cap: 120,
      price: 70000, unit: 'аренда 6 ч', kitchen: 'ext', style: 'Лофт', styles: ['Лофт'], night: 0,
      setting: 'кирпичные стены и гирлянды «Кирпича»', match: { event: 89, corp: 84, wedding: 72 }, mapAt: [44, 46],
      photos: ['kzn-loft', 'corp-neon'], looks: { wedding: ['kzn-loft', 'corp-party'], event: ['kzn-loft', 'corp-party'] },
      conds: [['Звук', 'базовый, для фоновой музыки'], ['Музыка', 'до 01:00']],
      cancel: 'Перенос бесплатно за 14 дней.',
      manager: { name: 'Артур Галиев', first: 'Артур', role: 'менеджер', ini: 'АГ' }, phone: '+7 917 505-12-88',
    },
    {
      id: 'khouse', name: 'Дом с садом в Слободе', short: 'Дом с садом', g: 'm', city: 'Казань', kinds: ['event', 'wedding'],
      kind: 'Дом с садом', rating: 4.9, reviews: 21, area: 'Старо-Татарская слобода', where: 'ул. Тукая, 58 · Старо-Татарская слобода', road: '10 мин от центра', km: 2, out: false, cap: 40,
      price: 60000, unit: 'аренда 6 ч', kitchen: 'ext', style: 'Эко', styles: ['Эко', 'Прованс'], night: 0,
      setting: 'сад и старый дом в Слободе', match: { event: 87, wedding: 80 }, mapAt: [41, 55],
      photos: ['kzn-house', 'event-dinner'],
      conds: [['Сад', 'летом стол на улице'], ['Музыка', 'до 22:00, рядом соседи']],
      cancel: 'Перенос бесплатно за 21 день.',
      manager: { name: 'Лейла Хайруллина', first: 'Лейла', role: 'хозяйка дома', ini: 'ЛХ' }, phone: '+7 987 210-46-31',
    },
    {
      id: 'kzhuravl', name: 'Ресторан «Белый журавль»', short: '«Белый журавль»', g: 'm', city: 'Казань', kinds: ['event', 'wedding', 'corp'],
      kind: 'Ресторан', rating: 4.7, reviews: 68, area: 'ул. Баумана', where: 'ул. Баумана, 44 · пешеходная улица', road: 'центр', km: 1, out: false, cap: 250,
      price: 80000, unit: 'аренда зала 6 ч', kitchen: 'own', ownKitchen: 4400, only: true, style: 'Классика', styles: ['Классика', 'Премиум'], night: 0,
      setting: 'белый зал «Белого журавля»', match: { event: 76, wedding: 82, corp: 86 }, mapAt: [47, 50],
      photos: ['kzn-restaurant', 'tent-draped-chandeliers'],
      conds: [['Зал', 'до 250 гостей'], ['Музыка', 'до 00:00']],
      cancel: 'Перенос бесплатно за 30 дней.',
      manager: { name: 'Ринат Валиев', first: 'Ринат', role: 'управляющий', ini: 'РВ' }, phone: '+7 843 249-77-10',
    },
    {
      id: 'ksail', name: 'Яхт-клуб «Парус»', short: '«Парус»', g: 'm', city: 'Казань', kinds: ['event', 'corp', 'wedding'],
      kind: 'Яхт-клуб', rating: 4.6, reviews: 25, area: 'Ново-Савиновский район', where: 'ул. Сибгата Хакима · берег Казанки', road: '20 мин от центра', km: 7, out: false, cap: 200,
      price: 120000, unit: 'аренда 8 ч', kitchen: 'ext', style: 'Эко', styles: ['Эко'], night: 0,
      setting: 'причал и закат над Казанкой', match: { event: 74, corp: 80, wedding: 78 }, mapAt: [58, 30],
      photos: ['kzn-sail', 'pine-dinner-lights'],
      conds: [['Причал', 'фотосессия на воде'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос бесплатно за 30 дней.',
      manager: { name: 'Олег Сафин', first: 'Олег', role: 'менеджер клуба', ini: 'ОС' }, phone: '+7 917 390-21-54',
    },
  ];
  /* площадки для остальных городов — вымышленные, с адресами самого города */
  const cityVenueTpl = [
    { k: 'loft', name: () => 'Лофт «Мануфактура»', short: '«Мануфактура»', g: 'm', kind: 'Лофт', cap: 250, price: 180000, style: 'Лофт', styles: ['Лофт'], kitchen: 'ext', photos: ['kzn-loft', 'corp-neon'], looks: { wedding: ['kzn-loft', 'corp-party'], event: ['kzn-loft', 'corp-party'] }, match: { corp: 90, event: 86, wedding: 72 }, at: 0, setting: 'кирпичный зал лофта', plus: [['Кирпичный зал с большими окнами']] },
    { k: 'rest', name: () => 'Ресторан «Сезоны»', short: '«Сезоны»', g: 'm', kind: 'Ресторан', cap: 150, price: 95000, style: 'Классика', styles: ['Классика'], kitchen: 'own', ownKitchen: 4600, fee: 500, photos: ['kzn-restaurant', 'tent-draped-chandeliers'], match: { event: 84, wedding: 82, corp: 80 }, at: 1, setting: 'светлый зал ресторана', plus: [['Светлый зал в центре города']] },
    { k: 'terr', name: () => 'Терраса «Закат»', short: '«Закат»', g: 'f', kind: 'Терраса', cap: 70, price: 85000, style: 'Эко', styles: ['Эко', 'Прованс'], kitchen: 'ext', photos: ['kzn-veranda', 'corp-rooftop'], match: { event: 90, wedding: 80, corp: 70 }, at: 2, setting: 'открытую террасу', plus: [['Открытая терраса с видом на закат', '', 1]], open: [4, 10] },
    { k: 'house', name: () => 'Особняк «Купеческий»', short: '«Купеческий»', g: 'm', kind: 'Особняк', cap: 300, price: 240000, style: 'Классика', styles: ['Классика', 'Премиум'], kitchen: 'own', ownKitchen: 4900, fee: 700, photos: ['corp-mansion-hall', 'kzn-house'], match: { corp: 86, wedding: 84, event: 74 }, at: 3, setting: 'парадный зал особняка', plus: [['Парадный зал с лепниной и люстрами']] },
  ];

  /* ---------- кейтеринг ----------  perGuest: банкет / фуршет */
  const caterers = [
    {
      id: 'seasons', name: 'Кухня сезонов', short: '«Кухня сезонов»', g: 'f', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.9, reviews: 112,
      perGuest: { 'Банкет': 7500, 'Фуршет': 4900 }, match: { wedding: 95, corp: 91, event: 88 },
      photos: ['catering-lamb-plate', 'table-greenery-top', 'catering-canapes'],
      menu: { wedding: 'Французское меню: рататуй, ягнёнок с травами, лавандовый лимонад', corp: 'Сезонное меню: подача сетами, вегетарианские позиции', event: 'Сезонное меню: закуски на стол и горячее' },
      travel: ['по Москве без доплаты', 'до 60 км от МКАД без доплаты'],
      packs: [{ name: 'Банкет «Сезоны»', note: '5 подач, 1 100 г на гостя', price: '7 500 ₽ за гостя' }, { name: 'Фуршет', note: '12 позиций, 650 г на гостя', price: '4 900 ₽ за гостя' }],
      manager: { name: 'Сергей Коваль', first: 'Сергей', role: 'шеф и владелец', ini: 'СК' }, tasting: true,
    },
    {
      id: 'sous', name: 'Белый соус', short: '«Белый соус»', g: 'm', region: 'msk', kinds: ['wedding', 'corp'], rating: 4.8, reviews: 76,
      perGuest: { 'Банкет': 8200, 'Фуршет': 5600 }, match: { wedding: 88, corp: 86 },
      photos: ['catering-canapes', 'catering-grazing'], menu: { wedding: 'Европейская классика, авторские канапе', corp: 'Европейская классика, сервис ресторанного уровня' },
      travel: ['по Москве без доплаты', 'до 50 км от МКАД без доплаты'],
      packs: [{ name: 'Банкет «Классика»', note: '6 подач', price: '8 200 ₽ за гостя' }], manager: { name: 'Анастасия Белова', first: 'Анастасия', role: 'менеджер', ini: 'АБ' },
    },
    {
      id: 'fire', name: 'Сад и огонь', short: '«Сад и огонь»', g: 'm', region: 'msk', kinds: ['wedding', 'event'], rating: 4.7, reviews: 58,
      perGuest: { 'Банкет': 6700, 'Фуршет': 4200 }, match: { wedding: 82, event: 84 },
      photos: ['catering-grill-lamb', 'catering-grazing'], menu: { wedding: 'Гриль-меню на открытом огне', event: 'Гриль на открытом огне и салаты' },
      travel: 'со своим грилем, без доплаты',
      packs: [{ name: 'Гриль-банкет', note: '4 подачи + станция гриля', price: '6 700 ₽ за гостя' }], manager: { name: 'Роман Огнев', first: 'Роман', role: 'шеф', ini: 'РО' },
    },
    {
      id: 'furshet', name: 'Фуршет Про', short: '«Фуршет Про»', g: 'm', region: 'msk', kinds: ['corp', 'event'], rating: 4.8, reviews: 140,
      perGuest: { 'Банкет': 6200, 'Фуршет': 3900 }, match: { corp: 87, event: 85 },
      photos: ['catering-grazing', 'catering-canapes'], menu: { corp: 'Фуршет и кофе-брейки для конференций и вечеров', event: 'Закуски на один укус, горячее и мини-десерты' },
      travel: ['по Москве без доплаты', 'до 50 км от МКАД без доплаты'],
      packs: [{ name: 'Фуршет «Вечер»', note: '14 позиций, 600 г на гостя', price: '3 900 ₽ за гостя' }, { name: 'Банкет «Вечер»', note: '4 подачи, 950 г на гостя', price: '6 200 ₽ за гостя' }], manager: { name: 'Виктория Ли', first: 'Виктория', role: 'менеджер', ini: 'ВЛ' },
    },
    /* регионы */
    {
      id: 'teplo', name: 'Тёплая кухня', short: '«Тёплая кухня»', g: 'f', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.9, reviews: 64,
      perGuest: { 'Банкет': 3900, 'Фуршет': 3100 }, match: { event: 93, wedding: 88, corp: 84 },
      photos: ['table-greenery-top', 'catering-canapes'], menu: { event: 'Домашнее меню на стол: закуски, горячее, эчпочмаки к чаю', wedding: 'Банкет с национальной кухней и европейским меню', corp: 'Банкет и фуршет для команд' },
      travel: 'по городу без доплаты', blurb: 'Готовят как дома: закуски на стол, горячее и выпечку к чаю. Посуду и официантов привозят с собой.',
      packs: [{ name: 'Банкет «Дома»', note: '4 подачи, 900 г на гостя', price: '3 900 ₽ за гостя' }], manager: { name: 'Эльмира Закирова', first: 'Эльмира', role: 'владелец', ini: 'ЭЗ' }, tasting: true,
    },
    {
      id: 'mindal', name: 'Миндаль', short: '«Миндаль»', g: 'm', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.8, reviews: 52,
      perGuest: { 'Банкет': 4600, 'Фуршет': 3600 }, match: { event: 86, wedding: 86, corp: 82 },
      photos: ['catering-canapes', 'catering-grazing'], menu: { event: 'Европейская кухня и авторские десерты', wedding: 'Европейская классика', corp: 'Фуршет и банкет' },
      travel: 'по городу без доплаты',
      packs: [{ name: 'Банкет «Миндаль»', note: '5 подач', price: '4 600 ₽ за гостя' }], manager: { name: 'Дина Фаттахова', first: 'Дина', role: 'менеджер', ini: 'ДФ' },
    },
    {
      id: 'grill', name: 'Гриль-двор', short: '«Гриль-двор»', g: 'm', region: 'city', kinds: ['event', 'wedding'], rating: 4.7, reviews: 37,
      perGuest: { 'Банкет': 3400, 'Фуршет': 2900 }, match: { event: 82, wedding: 78 },
      photos: ['catering-grill-lamb', 'catering-grazing'], menu: { event: 'Гриль и салаты, своя выездная станция', wedding: 'Гриль-банкет' },
      travel: 'по городу со своим грилем',
      packs: [{ name: 'Гриль-ужин', note: 'станция гриля и 3 салата', price: '3 400 ₽ за гостя' }], manager: { name: 'Тимур Нуриев', first: 'Тимур', role: 'шеф', ini: 'ТН' },
    },
  ];

  /* ---------- команда ----------
     роли зависят от типа мероприятия; цена и пакет — по типу (wedding / corp / event) */
  const roleSets = {
    wedding: [
      { id: 'host', name: 'Ведущий', gen: 'ведущего' }, { id: 'photo', name: 'Фотограф', gen: 'фотографа' }, { id: 'video', name: 'Видео', gen: 'видеографа' },
      { id: 'decor', name: 'Декор и флористика', gen: 'декоратора' }, { id: 'music', name: 'Музыка', gen: 'музыкантов' },
    ],
    corp: [
      { id: 'host', name: 'Ведущий', gen: 'ведущего' }, { id: 'photo', name: 'Фотограф', gen: 'фотографа' }, { id: 'video', name: 'Видео', gen: 'видеографа' },
      { id: 'music', name: 'Музыка и шоу', gen: 'музыкантов' }, { id: 'decor', name: 'Оформление и брендинг', gen: 'оформителя' },
    ],
    event: [
      { id: 'host', name: 'Ведущий', gen: 'ведущего' }, { id: 'photo', name: 'Фотограф', gen: 'фотографа' },
      { id: 'music', name: 'Музыка', gen: 'музыку' }, { id: 'decor', name: 'Оформление', gen: 'оформителя' },
    ],
  };
  const team = {
    host: [
      { id: 'orlov', name: 'Дмитрий Орлов', g: 'm', ini: 'ДО', photo: 'p-orlov', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.9, reviews: 87,
        price: { wedding: 90000, corp: 95000, event: 60000 }, pack: { wedding: 'Ведущий 6 ч + DJ', corp: 'Ведущий 5 ч + DJ', event: 'Ведущий 4 ч + DJ' }, match: { wedding: 93, corp: 84, event: 82 },
        line: { wedding: 'Ведёт свадьбы без конкурсов', corp: 'Спокойный стиль, без пошлых конкурсов, DJ в пакете', event: 'Без конкурсов, с DJ' },
        why: { wedding: [['Камерный стиль без конкурсов', 'style'], ['DJ уже в пакете', 'budget']] }, warn: { wedding: ['Пакет 6 ч с начала банкета: за последние полчаса может быть доплата', 'date'] } },
      { id: 'mironova', name: 'Елена Миронова', g: 'f', ini: 'ЕМ', photo: 'p-host-elena', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.8, reviews: 41,
        price: { wedding: 70000, corp: 80000, event: 50000 }, pack: { wedding: 'Ведущая 6 ч, без DJ', corp: 'Ведущая 5 ч, русский и английский', event: 'Ведущая 4 ч' }, match: { wedding: 86, corp: 88, event: 86 },
        line: { wedding: 'Тёплая интонация, двуязычная программа', corp: 'Двуязычная программа для международных команд', event: 'Тёплая интонация, без конкурсов' },
        warn: { wedding: ['DJ нужно искать отдельно', 'budget'], corp: ['DJ нужно искать отдельно', 'budget'] } },
      { id: 'belov', name: 'Артём Белов', g: 'm', ini: 'АБ', photo: 'p-host-belov', region: 'msk', kinds: ['wedding', 'event'], rating: 4.7, reviews: 33,
        price: { wedding: 85000, event: 55000 }, pack: { wedding: 'Ведущий 7 ч + DJ', event: 'Ведущий 4 ч + DJ' }, match: { wedding: 80, event: 84 },
        line: { wedding: 'Шоу-формат, много интерактива', event: 'Шоу-формат и игры для гостей' }, warn: { wedding: ['Это шоу, тихого вечера не получится', 'style'] } },
      { id: 'gordeev', name: 'Максим Пак', g: 'm', ini: 'МП', photo: 'p-host-maxim', region: 'msk', kinds: ['corp'], rating: 5.0, reviews: 112,
        price: { corp: 120000 }, pack: { corp: 'Ведущий 5 ч, сценарий и награждение' }, match: { corp: 95 },
        line: { corp: 'Ведёт корпоративы до 600 гостей, пишет сценарий под компанию' }, why: { corp: [['Опыт залов до 600 гостей', 'guests'], ['Сценарий награждения уже в пакете', 'conds']] } },
      /* регионы */
      { id: 'ramil', name: 'Рамиль Хасанов', g: 'm', ini: 'РХ', photo: 'p-host-ramil', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.9, reviews: 58,
        price: { event: 45000, wedding: 70000, corp: 80000 }, pack: { event: 'Ведущий 4 ч', wedding: 'Ведущий 6 ч', corp: 'Ведущий 5 ч' }, match: { event: 94, wedding: 90, corp: 86 },
        line: { event: 'Лёгкий юмор, программа на двух языках', wedding: 'Ведёт на двух языках, русском и татарском', corp: 'Корпоративы и награждения' } },
      { id: 'lilia', name: 'Лилия Сафина', g: 'f', ini: 'ЛС', photo: 'p-host-lilia', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.8, reviews: 36,
        price: { event: 40000, wedding: 60000, corp: 70000 }, pack: { event: 'Ведущая 4 ч', wedding: 'Ведущая 6 ч', corp: 'Ведущая 5 ч' }, match: { event: 88, wedding: 86, corp: 84 },
        line: { event: 'Камерные праздники без конкурсов', wedding: 'Тёплые семейные свадьбы', corp: 'Деловые вечера' }, warn: { event: ['DJ отдельно', 'budget'] } },
    ],
    photo: [
      { id: 'lavrova', name: 'Ксения Лаврова', g: 'f', ini: 'КЛ', photo: 'p-photographer-ksenia', work: 'team-photographer', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 5.0, reviews: 64,
        price: { wedding: 120000, corp: 110000, event: 60000 }, pack: { wedding: '8 ч × 15 000 ₽', corp: '6 ч + экспресс-фото к утру', event: '4 ч' }, match: { wedding: 96, corp: 84, event: 88 },
        line: { wedding: 'Светлая плёночная манера, 600+ фото за день', corp: 'Портреты и репортаж, экспресс-отбор к утру', event: 'Живой репортаж и портреты гостей' },
        why: { wedding: [['Светлая плёночная манера под прованс', 'style'], ['Снимала в «Липовом саду»', 'ceremony', 'lipovy']] }, warn: { wedding: ['Готовый альбом через 6 недель', 'date'] } },
      { id: 'sokolov', name: 'Марк Соколов', g: 'm', ini: 'МС', photo: 'p-photo-sokolov', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.8, reviews: 52,
        price: { wedding: 96000, corp: 96000, event: 48000 }, pack: { wedding: '8 ч × 12 000 ₽', corp: '8 ч, репортаж', event: '4 ч, репортаж' }, match: { wedding: 85, corp: 93, event: 86 },
        line: { wedding: 'Репортаж, контрастная обработка', corp: 'Репортаж и сцена: 400 фото на следующий день', event: 'Репортаж без постановки' }, warn: { wedding: ['Контрастный стиль, не плёнка', 'style'] } },
      { id: 'alsu', name: 'Алсу Гарипова', g: 'f', ini: 'АГ', photo: 'p-photo-alsu', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 5.0, reviews: 47,
        price: { event: 35000, wedding: 80000, corp: 70000 }, pack: { event: '4 ч, 300+ фото', wedding: '8 ч', corp: '6 ч' }, match: { event: 95, wedding: 92, corp: 86 },
        line: { event: 'Тёплые живые кадры, отдаёт за 5 дней', wedding: 'Светлая манера', corp: 'Репортаж' } },
      { id: 'denis', name: 'Денис Мухаметов', g: 'm', ini: 'ДМ', photo: 'p-photo-denis', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.8, reviews: 29,
        price: { event: 30000, wedding: 70000, corp: 60000 }, pack: { event: '4 ч, репортаж', wedding: '8 ч', corp: '6 ч' }, match: { event: 86, wedding: 84, corp: 88 },
        line: { event: 'Репортаж без постановки', wedding: 'Репортаж', corp: 'Репортаж и сцена' } },
    ],
    video: [
      { id: 'kadr', name: 'Студия «Кадр»', g: 'f', ini: 'К', work: 'team-videographer-portrait', region: 'any', kinds: ['wedding', 'corp'], rating: 4.9, reviews: 48,
        price: { wedding: 115000, corp: 110000 }, pack: { wedding: 'Клип + фильм', corp: 'Ролик на следующий день' }, match: { wedding: 92, corp: 90 },
        line: { wedding: 'Клип на следующий день и фильм на 20 минут', corp: 'Ролик для соцсетей к утру и запись выступлений' }, warn: { wedding: ['Фильм через 2 месяца', 'date'] } },
      { id: 'lenta', name: 'Студия «Лента света»', g: 'f', ini: 'ЛС', work: 'couple-sunset', works: { corp: 'case-corp-gala' }, region: 'any', kinds: ['wedding', 'corp'], rating: 4.8, reviews: 31,
        price: { wedding: 105000, corp: 95000 }, pack: { wedding: 'Клип + фильм', corp: 'Ролик + запись сцены' }, match: { wedding: 88, corp: 84 },
        line: { wedding: 'Мягкий кинематографичный цвет', corp: 'Кинематографичный ролик о вечере' }, warn: { wedding: ['Клип через 3 дня', 'date'] } },
    ],
    decor: [
      { id: 'vetka', name: 'Мастерская «Ветка»', g: 'f', ini: 'В', work: 'team-florist-table', region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.9, reviews: 57,
        price: { wedding: 380000, corp: 180000, event: 90000 }, pack: { wedding: 'Декор и флористика по концепции', corp: 'Флористика столов и сцены', event: 'Цветы и свечи на столы' }, match: { wedding: 94, corp: 80, event: 84 },
        did: ['provence'], line: { wedding: 'Живые цветы, текстиль и свечи, монтаж своими силами', corp: 'Живая флористика для столов и сцены', event: 'Цветы, свечи и зелень на столы' },
        why: { wedding: [['Много свадеб в стиле прованс', 'style'], ['Уже работали в «Липовом саду»', 'ceremony', 'lipovy']] }, warn: { wedding: ['Монтаж занимает 4 часа', 'date'] } },
      { id: 'fleur', name: 'Студия «Флёр»', g: 'f', ini: 'Ф', work: 'decor-bouquet-white', region: 'msk', kinds: ['wedding', 'event'], rating: 4.7, reviews: 39,
        price: { wedding: 340000, event: 80000 }, pack: { wedding: 'Декор и флористика', event: 'Белые композиции на столы' }, match: { wedding: 84, event: 80 },
        line: { wedding: 'Белые композиции, минимализм', event: 'Белые цветы и минимализм' }, warn: { wedding: ['Работает в основном с белыми цветами', 'style'] } },
      { id: 'forma', name: 'Студия «Форма»', g: 'f', ini: 'СФ', work: 'decor-forma', region: 'msk', kinds: ['corp', 'event'], rating: 4.9, reviews: 83,
        price: { corp: 260000, event: 120000 }, pack: { corp: 'Брендинг сцены, фотозона, навигация', event: 'Фотозона и оформление зала' }, match: { corp: 95, event: 82 },
        line: { corp: 'Брендинг сцены и фотозона в цветах компании', event: 'Фотозона и свет в зале' }, why: { corp: [['Брендинг сцены и фотозона в цветах компании', 'style'], ['Монтаж за 4 часа до гостей', 'date']] } },
      { id: 'shar', name: 'Студия «Шар и цвет»', g: 'f', ini: 'ШЦ', work: 'decor-balloons', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.9, reviews: 71,
        price: { event: 25000, wedding: 120000, corp: 150000 }, pack: { event: 'Шары, фотозона и цифры', wedding: 'Декор зала', corp: 'Фотозона и брендинг' }, match: { event: 94, wedding: 80, corp: 84 },
        line: { event: 'Шары, фотозона и цифры к юбилею', wedding: 'Декор зала', corp: 'Фотозона в цветах компании' } },
      { id: 'myata', name: 'Мастерская «Мята»', g: 'f', ini: 'М', work: 'decor-mint', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.8, reviews: 33,
        price: { event: 30000, wedding: 180000, corp: 160000 }, pack: { event: 'Цветы и свечи на столы', wedding: 'Флористика', corp: 'Флористика столов' }, match: { event: 88, wedding: 88, corp: 80 },
        line: { event: 'Живые цветы и свечи на стол', wedding: 'Флористика и арка', corp: 'Флористика столов' } },
    ],
    music: [
      { id: 'july', name: 'Кавер-дуэт «Июль»', g: 'm', ini: 'И', photo: 'team-cover-duo', region: 'msk', kinds: ['wedding', 'event'], rating: 4.9, reviews: 29,
        price: { wedding: 55000, event: 45000 }, pack: { wedding: 'Сбор гостей и регистрация, 2 ч', event: 'Живой звук, 2 сета' }, match: { wedding: 91, event: 86 },
        line: { wedding: 'Гитара и голос на сборе гостей и регистрации', event: 'Гитара и голос, живые каверы' },
        why: { wedding: [['Играют негромко: за столом можно разговаривать', 'ceremony']] }, warn: { wedding: ['Нужна розетка рядом с местом регистрации', 'ceremony'] } },
      { id: 'la', name: 'Струнный дуэт «Ля»', g: 'm', ini: 'Л', photo: 'team-violinist', region: 'msk', kinds: ['wedding'], rating: 4.8, reviews: 18,
        price: { wedding: 48000 }, pack: { wedding: 'Регистрация, 1 ч' }, match: { wedding: 84 },
        line: { wedding: 'Скрипка и виолончель: классика на регистрации' }, warn: { wedding: ['Только час', 'date'] } },
      { id: 'band', name: 'Кавер-группа «Северный ветер»', g: 'f', ini: 'СВ', photo: 'team-band', region: 'msk', kinds: ['corp'], rating: 4.9, reviews: 64,
        price: { corp: 180000 }, pack: { corp: '2 сета по 45 минут + свой звук на сцену' }, match: { corp: 93 },
        line: { corp: 'Живая группа: от джаза на ужине до танцевальных хитов' } },
      { id: 'djartem', name: 'DJ Артём Волков', g: 'm', ini: 'АВ', photo: 'p-dj-artem', region: 'msk', kinds: ['corp', 'event'], rating: 4.8, reviews: 77,
        price: { corp: 60000, event: 40000 }, pack: { corp: '5 ч + свой пульт', event: '4 ч + свой пульт' }, match: { corp: 86, event: 90 },
        line: { corp: 'Танцевальный сет после официальной части', event: 'Плейлист под гостей, свой пульт' } },
      { id: 'timur', name: 'DJ Тимур Ахметов', g: 'm', ini: 'ТА', photo: 'p-dj-timur', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.9, reviews: 52,
        price: { event: 30000, wedding: 45000, corp: 50000 }, pack: { event: '4 ч + свой пульт', wedding: '6 ч', corp: '5 ч' }, match: { event: 93, wedding: 86, corp: 88 },
        line: { event: 'Плейлист под гостей и свой пульт', wedding: 'Танцевальный сет', corp: 'Сет после официальной части' } },
      { id: 'aidar', name: 'Саксофонист Айдар Зарипов', g: 'm', ini: 'АЗ', photo: 'p-sax-aidar', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.8, reviews: 26,
        price: { event: 25000, wedding: 35000, corp: 40000 }, pack: { event: '2 сета по 30 минут', wedding: 'Сбор гостей и ужин', corp: 'Ужин, 2 сета' }, match: { event: 86, wedding: 88, corp: 84 },
        line: { event: 'Живой саксофон на ужине', wedding: 'Саксофон на сборе гостей', corp: 'Джаз на ужине' } },
    ],
  };
  const coordinator = { name: 'Мария Кравцова', photo: 'p-kravcova', price: 75000 };

  /* ---------- концепции / стиль ---------- */
  const concepts = {
    wedding: [
      { id: 'provence', name: 'Прованс у пруда', photos: ['decor-lavender-can', 'ceremony-pond-arch', 'decor-lavender-menu', 'tent-table-lights'],
        palette: [['#B6A6D8', 'лаванда'], ['#A9B5A0', 'шалфей'], ['#F3EDE3', 'айвори'], ['#D8CBB6', 'лён']], items: ['лаванда в вазах', 'льняные скатерти', 'свечи', 'полевые цветы'], line: 'Лаванда, шалфей и лён', tip: 'Сухая лаванда не вянет: декор можно собрать заранее', match: 95, styles: ['Прованс'] },
      { id: 'white', name: 'Белый сад', photos: ['orangery-table-front', 'decor-bouquet-white', 'estate-lawn-ceremony', 'orangery-hero'],
        palette: [['#FFFFFF', 'белый'], ['#7E9A73', 'зелень'], ['#E9E4D8', 'камень'], ['#C9A86A', 'золото']], items: ['белые цветы', 'зелень', 'кружево', 'хрусталь'], line: 'Белые цветы и зелень, много воздуха', tip: 'Белые цветы есть у флористов в любой сезон', match: 86, styles: ['Классика', 'Премиум'] },
      { id: 'linen', name: 'Лён и олива', photos: ['table-greenery-top', 'rustic-table-lanterns', 'pine-dinner-lights', 'decor-lavender-vase'],
        palette: [['#8E8D5C', 'олива'], ['#E3D9C6', 'лён'], ['#B7764F', 'терракота'], ['#F5F1EA', 'молоко']], items: ['оливковые ветви', 'дерево', 'фонари', 'керамика'], line: 'Тёплое дерево, олива и фонари', tip: 'Оливковые ветви стоят весь вечер без воды', match: 82, styles: ['Эко'] },
    ],
    corp: [
      { id: 'gala', name: 'Гала-вечер', photos: ['corp-gala', 'tent-draped-chandeliers', 'corp-stage-led', 'catering-canapes'],
        palette: [['#1E2230', 'графит'], ['#C9A86A', 'золото'], ['#F3EDE3', 'айвори'], ['#6E7A8C', 'сталь']], items: ['сцена с логотипом', 'фотозона', 'свечи на столах', 'дресс-код black tie'], line: 'Графит и золото, сцена с логотипом', tip: 'Логотип на сцене попадёт во все кадры', match: 93, styles: ['Премиум', 'Классика'] },
      { id: 'neon', name: 'Лофт и неон', photos: ['corp-neon', 'corp-loft-hall', 'corp-granat', 'catering-grazing'],
        palette: [['#111116', 'чёрный'], ['#5B4BFF', 'неон'], ['#E2557C', 'малина'], ['#E9E4D8', 'бетон']], items: ['неоновые надписи', 'барные стойки', 'диджей-зона', 'фотобудка'], line: 'Неон, барные стойки и танцпол', tip: 'Неон хорошо виден и на фото, и на видео', match: 88, styles: ['Лофт'] },
      { id: 'spring', name: 'Весенний сад', photos: ['orangery-table-front', 'decor-bouquet-white', 'table-greenery-top', 'orangery-hero'],
        palette: [['#7E9A73', 'зелень'], ['#FFFFFF', 'белый'], ['#E9C46A', 'мимоза'], ['#D8CBB6', 'лён']], items: ['живая зелень', 'мимоза', 'белые скатерти', 'свечи'], line: 'Зелень и мимоза: весна в зале', tip: 'Живая зелень останется в офисе после вечера', match: 84, styles: ['Эко', 'Классика'] },
    ],
    event: [
      { id: 'dinner', name: 'Тёплый ужин', photos: ['event-dinner', 'table-greenery-top', 'rustic-table-lanterns', 'decor-lavender-vase'],
        palette: [['#B7764F', 'терракота'], ['#F5F1EA', 'молоко'], ['#8E8D5C', 'олива'], ['#E9C46A', 'свечи']], items: ['свечи', 'зелень на столах', 'общий длинный стол', 'карточки с именами'], line: 'Свечи, зелень и длинный общий стол', tip: 'За общим столом все перезнакомятся', match: 92, styles: ['Эко', 'Классика', 'Прованс'] },
      { id: 'party', name: 'Вечеринка с огоньками', photos: ['event-party', 'evening-lights-trees', 'corp-neon', 'catering-canapes'],
        palette: [['#111116', 'ночь'], ['#E9C46A', 'гирлянды'], ['#E2557C', 'малина'], ['#FFFFFF', 'белый']], items: ['гирлянды', 'танцпол', 'фотозона', 'бар'], line: 'Гирлянды, танцпол и фотозона', tip: 'Гирлянды дают мягкий свет для фото', match: 88, styles: ['Лофт'] },
      { id: 'bright', name: 'Яркий праздник', photos: ['decor-balloons', 'event-party', 'catering-cake', 'catering-canapes'],
        palette: [['#E2557C', 'малина'], ['#E9C46A', 'солнце'], ['#5B9BD5', 'небо'], ['#FFFFFF', 'белый']], items: ['шары и цифры', 'фотозона', 'торт', 'конфетти'], line: 'Шары, цифры и фотозона', tip: 'Весело и детям, и взрослым', match: 84, styles: [] },
    ],
  };

  /* ---------- агентства ---------- */
  const agencies = {
    wedding: [
      { id: 'tihaya', name: 'Тихая гавань', g: 'f', ini: 'ТГ', color: '#2F3A33', fee: 7, disc: 12000, discWhat: 'нашли ведущего дешевле на 12 000 ₽', rating: 4.9, reviews: 86, count: 140, countW: 'свадеб', since: 2016, reply: '~2 часа',
        cover: 'case-garden-dinner', caseName: 'Лаванда в Истре', takes: ['договоры', 'координацию', 'день свадьбы'],
        cases: [['Лаванда в Истре', '90 гостей · 2,3 млн ₽', 'case-garden-dinner'], ['Белая церемония', '70 гостей · 1,9 млн ₽', 'case-white-ceremony'], ['Ужин под стеклом', '60 гостей · 2,1 млн ₽', 'case-glass-hall']],
        people: [['Вера Тихонова', 'основатель', 'ВТ', 'f'], ['Павел Рудаков', 'продюсер', 'ПР', 'm'], ['Лиза Ан', 'координатор', 'ЛА', 'f']],
        quote: ['Ольга и Никита', 'Вера взяла на себя всё, от договоров до таймингов. Мы просто приехали на свою свадьбу.'] },
      { id: 'palms', name: 'Две ладони', g: 'pl', ini: 'ДЛ', color: '#6B4F3A', fee: 10, disc: 0, rating: 4.8, reviews: 61, count: 96, countW: 'свадеб', since: 2018, reply: '~4 часа',
        cover: 'case-park-evening', caseName: 'Вечер в парке', takes: ['договоры', 'координацию', 'декор'],
        cases: [['Вечер в парке', '110 гостей · 2,8 млн ₽', 'case-park-evening'], ['Свечи в соснах', '60 гостей · 1,6 млн ₽', 'case-candles-forest']],
        people: [['Анна Ладонина', 'основатель', 'АЛ', 'f'], ['Кирилл Дёмин', 'координатор', 'КД', 'm']], quote: ['Юля', 'Спокойно и без сюрпризов.'] },
      { id: 'mirra', name: 'Studio Mirra', g: 'f', ini: 'SM', color: '#1E1B2E', fee: 12, disc: 0, rating: 5.0, reviews: 40, count: 60, countW: 'свадеб', since: 2019, reply: '~час',
        cover: 'case-chandelier-tent', caseName: 'Шатёр с люстрами', takes: ['всё от концепции до последнего гостя'],
        cases: [['Шатёр с люстрами', '120 гостей · 4,2 млн ₽', 'case-chandelier-tent']],
        people: [['Мирра Ли', 'арт-директор', 'МЛ', 'f']], quote: ['Карина', 'Это было как в журнале.'] },
    ],
    corp: [
      { id: 'sever', name: 'Северный проект', g: 'm', ini: 'СП', color: '#2B3444', fee: 8, disc: 30000, discWhat: 'договорились о скидке площадки на 30 000 ₽', rating: 4.9, reviews: 132, count: 410, countW: 'корпоративов', since: 2012, reply: '~2 часа',
        cover: 'case-corp-gala', caseName: 'Гала-ужин на 300 гостей', takes: ['договоры', 'сценарий', 'регистрацию гостей'],
        cases: [['Гала-ужин на 300 гостей', '300 гостей · 6,4 млн ₽', 'case-corp-gala'], ['Конференция и вечер', '220 гостей · 4,1 млн ₽', 'case-corp-conf'], ['Концерт для команды', '150 гостей · 3,2 млн ₽', 'corp-neon']],
        people: [['Олег Северин', 'основатель', 'ОС', 'm'], ['Дарья Корнилова', 'продюсер', 'ДК', 'f'], ['Игорь Лапин', 'технический директор', 'ИЛ', 'm']],
        quote: ['HR-директор «Альфа-Логистик»', 'Сценарий, регистрация и техника без единой нашей правки в день мероприятия.'] },
      { id: 'tochka', name: 'Точка сборки', g: 'f', ini: 'ТС', color: '#4A3B5C', fee: 10, disc: 0, rating: 4.8, reviews: 74, count: 230, countW: 'мероприятий', since: 2015, reply: '~3 часа',
        cover: 'corp-party', caseName: 'Новый год в лофте', takes: ['программу', 'артистов', 'координацию'],
        cases: [['Новый год в лофте', '180 гостей · 3,6 млн ₽', 'corp-party'], ['Конференция для партнёров', '190 гостей · 2,9 млн ₽', 'corp-stage-led']],
        people: [['Нина Сорокина', 'продюсер', 'НС', 'f']], quote: ['Команда «Сфера»', 'Программа держала зал до конца вечера.'] },
      { id: 'zal', name: 'Большой зал', g: 'm', ini: 'БЗ', color: '#1E1B2E', fee: 12, disc: 0, rating: 5.0, reviews: 38, count: 120, countW: 'мероприятий', since: 2017, reply: '~час',
        cover: 'case-corp-party', caseName: 'Форум и вечер', takes: ['всё от сценария до известных артистов'],
        cases: [['Форум и вечер', '400 гостей · 9,8 млн ₽', 'case-corp-party'], ['Юбилей компании', '250 гостей · 7,4 млн ₽', 'corp-gala']],
        people: [['Артур Ливанов', 'генеральный продюсер', 'АЛ', 'm']], quote: ['«Вектор»', 'Масштаб без суеты.'] },
    ],
    event: [
      { id: 'yasny', name: 'Ясный день', g: 'm', ini: 'ЯД', color: '#3A4A3F', fee: 8, disc: 5000, discWhat: 'договорились с площадкой о бесплатном часе продления', rating: 4.9, reviews: 64, count: 180, countW: 'праздников', since: 2017, reply: '~2 часа',
        cover: 'event-dinner', caseName: 'Юбилей на 40 гостей', takes: ['площадку и меню', 'ведущего', 'координацию'],
        cases: [['Юбилей на 40 гостей', '40 гостей · 520 тыс. ₽', 'event-dinner'], ['День рождения в лофте', '35 гостей · 410 тыс. ₽', 'event-party']],
        people: [['Алина Яснова', 'основатель', 'АЯ', 'f'], ['Глеб Носов', 'координатор', 'ГН', 'm']],
        quote: ['Регина', 'Мы только выбрали меню и пришли к гостям.'] },
      { id: 'semya', name: 'Большая семья', g: 'f', ini: 'БС', color: '#5A4636', fee: 10, disc: 0, rating: 4.8, reviews: 41, count: 120, countW: 'праздников', since: 2019, reply: '~3 часа',
        cover: 'decor-balloons', caseName: 'Детский праздник во дворе', takes: ['программу', 'декор', 'координацию'],
        cases: [['Детский праздник во дворе', '30 гостей · 260 тыс. ₽', 'decor-balloons'], ['Семейный ужин', '25 гостей · 300 тыс. ₽', 'kzn-house']],
        people: [['Оксана Белова', 'продюсер', 'ОБ', 'f']], quote: ['Тимур', 'Спокойно, по-домашнему и без суеты.'] },
      { id: 'masterskaya', name: 'Мастерская праздников', g: 'f', ini: 'МП', color: '#2B2A3A', fee: 12, disc: 0, rating: 5.0, reviews: 29, count: 75, countW: 'праздников', since: 2020, reply: '~час',
        cover: 'evening-lights-trees', caseName: 'Вечеринка с огоньками', takes: ['всё от зала до артистов'],
        cases: [['Вечеринка с огоньками', '50 гостей · 640 тыс. ₽', 'evening-lights-trees'], ['Ужин в саду', '36 гостей · 540 тыс. ₽', 'case-garden-dinner']],
        people: [['Вероника Лис', 'арт-директор', 'ВЛ', 'f']], quote: ['Даша', 'Как будто праздник придумали для нас.'] },
    ],
  };

  /* ---------- программа дня по типу ---------- */
  /* who: роли подрядчиков в строках тайминга подставляются из выбранных имён */
  const timing = {
    wedding: [
      { t: '13:30', end: '14:30', title: 'Сбор гостей', who: ['music', 'catering'] },
      { t: '14:30', end: '15:15', title: 'Выездная регистрация', who: ['host', 'music'] },
      { t: '15:15', end: '16:30', title: 'Фуршет и фотосессия', who: ['catering', 'photo', 'video'] },
      { t: '16:30', end: '18:30', title: 'Банкет, первый тост', who: ['host', 'catering'] },
      { t: '18:30', end: '20:30', title: 'Первый танец и программа', who: ['host', 'tech'] },
      { t: '20:30', end: '22:30', title: 'Торт и танцы', who: ['host', 'catering'] },
      { t: '22:30', end: '23:00', title: 'Финал', who: ['host'] },
    ],
    corp: [
      { t: '18:00', end: '18:45', title: 'Сбор гостей', who: ['host', 'catering'] },
      { t: '18:45', end: '19:15', title: 'Открытие, слово руководителя', who: ['host', 'tech'] },
      { t: '19:15', end: '20:15', title: 'Ужин', who: ['catering', 'music'] },
      { t: '20:15', end: '21:00', title: 'Награждение лучших', who: ['host', 'photo', 'video'] },
      { t: '21:00', end: '22:30', title: 'Кавер-группа и танцы', who: ['music', 'tech'] },
      { t: '22:30', end: '23:30', title: 'Финал и фото', who: ['host', 'photo'] },
    ],
    event: [
      { t: '18:00', end: '18:30', title: 'Сбор гостей', who: ['catering'] },
      { t: '18:30', end: '19:30', title: 'Ужин', who: ['host', 'catering'] },
      { t: '19:30', end: '20:30', title: 'Тосты и программа', who: ['host', 'music', 'photo'] },
      { t: '20:30', end: '21:00', title: 'Торт', who: ['host', 'catering'] },
      { t: '21:00', end: '23:00', title: 'Танцы', who: ['host', 'music'] },
    ],
  };

  const notes = {
    noDup: {
      decor: 'Стулья и текстиль входят в аренду площадки, в декоре не считаем',
      dj: 'Звук для DJ считаем в блоке техники, не в пакете ведущего',
    },
  };

  /* ---- недорогие площадки и третий вариант в каждой роли ---- */
  cities['Москва и область'] = { prep: 'в Москве и области', gen: 'Москвы и области', region: 'msk' };
  venues.push(
    {
      id: 'vishnya', name: 'Веранда «Вишнёвый сад»', short: '«Вишнёвый сад»', g: 'f', city: 'Москва', kinds: ['wedding', 'event'],
      kind: 'Веранда в парке', rating: 4.8, reviews: 44, area: 'Сокольники', where: 'Сокольники · 9 минут от метро', road: 'в черте города', km: 7, out: false, cap: 60, metro: 'Сокольники',
      price: 150000, unit: 'аренда 8 ч', kitchen: 'ext', style: 'Эко', styles: ['Эко', 'Прованс'], ceremony: 'в саду под деревьями', night: 0,
      setting: 'сад и веранду «Вишнёвого сада»', match: { wedding: 81, event: 85 }, mapAt: [64, 34],
      photos: ['case-garden-dinner', 'case-park-evening', 'table-greenery-top', 'evening-lights-trees'],
      blurb: 'Сад внутри города: ужин на веранде, вечером гирлянды между деревьями.',
      conds: [['Свой алкоголь', 'без сбора'], ['Выездная регистрация', 'в саду, место бесплатно'], ['Парковка', 'на 15 машин'], ['Музыка на улице', 'до 22:00']],
      cancel: 'Перенос даты бесплатно за 45 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Вера Туманова', first: 'Вера', role: 'менеджер площадки', ini: 'ВТ' }, phone: '+7 916 402-18-55',
      feedback: [
        { who: 'Полина и Глеб', when: 'август 2026', stars: 5, text: 'Нас было сорок, всем хватило места. Вечером включили гирлянды, и ничего больше украшать не пришлось.' },
        { who: 'Ирина', when: 'июнь 2026', stars: 4, text: 'Уютно и недорого. Музыку на улице выключили ровно в десять, учтите это.' },
      ],
    },
    {
      id: 'ostozhenka', name: 'Камерный зал «Остоженка»', short: '«Остоженка»', g: 'm', city: 'Москва', kinds: ['wedding', 'event', 'corp'],
      kind: 'Камерный зал', rating: 4.7, reviews: 58, area: 'Остоженка', where: 'Остоженка · 5 минут от метро', road: 'в черте города', km: 2, out: false, cap: 45, metro: 'Парк культуры',
      price: 120000, unit: 'аренда 6 ч', kitchen: 'own', ownKitchen: 4900, only: true, style: 'Классика', styles: ['Классика'], ceremony: 'в зале, до 45 гостей', night: 0,
      setting: 'светлый зал на Остоженке', match: { wedding: 79, event: 84, corp: 70 }, mapAt: [46, 56],
      photos: ['kzn-restaurant', 'table-greenery-top', 'catering-lamb-plate'],
      blurb: 'Небольшой светлый зал при ресторане. Готовят здесь же, поэтому другой кейтеринг сюда не пускают.',
      conds: [['Свой алкоголь', 'пробковый сбор 300 ₽ за бутылку'], ['Выездная регистрация', 'в зале'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 30 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Олег Дроздов', first: 'Олег', role: 'менеджер площадки', ini: 'ОД' }, phone: '+7 903 744-60-12',
      feedback: [
        { who: 'Анна и Кирилл', when: 'сентябрь 2026', stars: 5, text: 'Тридцать гостей, один длинный стол, вкусная кухня. Ровно то, что мы хотели.' },
        { who: 'Людмила', when: 'май 2026', stars: 4, text: 'Зал небольшой, но для своих идеально.' },
      ],
    },
    {
      id: 'krasnaya', name: 'Лофт «Красная линия»', short: '«Красная линия»', g: 'm', city: 'Москва', kinds: ['wedding', 'event', 'corp'],
      kind: 'Лофт', rating: 4.7, reviews: 71, area: 'Красносельская', where: 'Красносельская · 7 минут от метро', road: 'в черте города', km: 4, out: false, cap: 70, metro: 'Красносельская',
      price: 110000, unit: 'аренда 8 ч', kitchen: 'ext', style: 'Лофт', styles: ['Лофт'], ceremony: 'у кирпичной стены в зале', night: 0,
      setting: 'кирпич и гирлянды «Красной линии»', match: { wedding: 77, event: 83, corp: 76 }, mapAt: [58, 42],
      photos: ['kzn-loft', 'corp-party', 'event-party'],
      blurb: 'Кирпич, гирлянды и большие окна. Недорогая аренда оставляет деньги на еду и ведущего.',
      conds: [['Свой алкоголь', 'без сбора'], ['Парковка', 'на 8 машин'], ['Музыка', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 30 дней. При отмене позже удерживают 50% предоплаты.',
      manager: { name: 'Никита Лапин', first: 'Никита', role: 'менеджер площадки', ini: 'НЛ' }, phone: '+7 985 210-37-04',
      feedback: [
        { who: 'Соня и Марк', when: 'октябрь 2026', stars: 5, text: 'Пришли, повесили пару гирлянд, и уже красиво. Никита помог с разгрузкой.' },
        { who: 'Тимур', when: 'июль 2026', stars: 4, text: 'Летом внутри жарко, просите включить кондиционер заранее.' },
      ],
    },
    {
      id: 'ozero', name: 'Дом у озера «Тихая вода»', short: '«Тихая вода»', g: 'm', city: 'Подмосковье', kinds: ['wedding', 'event'],
      kind: 'Дом у воды', rating: 4.8, reviews: 27, area: 'Мытищи', where: 'Мытищи · 18 км от МКАД', road: '~45 минут из центра', km: 18, out: true, cap: 50,
      price: 140000, unit: 'аренда 12 ч', kitchen: 'ext', style: 'Прованс', styles: ['Прованс', 'Классика'], ceremony: 'в белом шатре у воды', night: 12, dir: 'Осташковское',
      setting: 'белый шатёр у воды', match: { wedding: 82, event: 81 }, mapAt: [56, 20],
      photos: ['case-white-ceremony', 'case-glass-hall', 'case-chandelier-tent'],
      blurb: 'Дом у воды и белый шатёр с аркой для регистрации. Удобно, когда гостей до 50 и хочется за город, но недалеко.',
      conds: [['Свой алкоголь', 'без сбора'], ['Выездная регистрация', 'в белом шатре у воды'], ['Ночёвка', '12 мест в доме'], ['Парковка', 'на 20 машин'], ['Музыка на улице', 'до 23:00']],
      cancel: 'Перенос даты бесплатно за 60 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Светлана Егорова', first: 'Светлана', role: 'менеджер площадки', ini: 'СЕ' }, phone: '+7 925 663-09-41',
      feedback: [
        { who: 'Женя и Саша', when: 'август 2026', stars: 5, text: 'Сорок гостей, регистрация у воды, никакой суеты. Часть гостей осталась ночевать.' },
        { who: 'Маргарита', when: 'июль 2026', stars: 5, text: 'Пошёл дождь, а под шатром никто и не заметил.' },
      ],
    },
    {
      id: 'sosny', name: 'Беседка «Сосны»', short: '«Сосны»', g: 'f', city: 'Подмосковье', kinds: ['wedding', 'event'],
      kind: 'Беседка в лесу', rating: 4.6, reviews: 33, area: 'Одинцово', where: 'Одинцово · 14 км от МКАД', road: '~40 минут из центра', km: 14, out: true, cap: 70,
      price: 95000, unit: 'аренда 10 ч', kitchen: 'ext', style: 'Эко', styles: ['Эко'], ceremony: 'на поляне среди сосен', night: 0, dir: 'Можайское',
      setting: 'сосны и свечи', match: { wedding: 76, event: 82 }, mapAt: [26, 58],
      photos: ['case-candles-forest', 'event-dinner'],
      blurb: 'Самый экономный вариант за городом: крытая беседка среди сосен, свои столы и лавки, вечером свечи и гирлянды.',
      conds: [['Свой алкоголь', 'без сбора'], ['Парковка', 'на 25 машин'], ['Музыка на улице', 'до 22:00']],
      cancel: 'Перенос даты бесплатно за 30 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: 'Роман Белкин', first: 'Роман', role: 'менеджер площадки', ini: 'РБ' }, phone: '+7 977 318-44-20',
      feedback: [
        { who: 'Даша и Костя', when: 'июнь 2026', stars: 5, text: 'Самая душевная свадьба: лес, свечи, длинный стол. И по деньгам легко.' },
        { who: 'Виктор', when: 'сентябрь 2026', stars: 4, text: 'Вечером прохладно, возьмите гостям пледы.' },
      ],
    },
  );
  /* чем площадка закрывает условия из брифа: дождь, парковка, без ступеней */
  const vx = {
    lipovy: ['Шатёр на 120 гостей', 40, true], bereg: ['Зал с окнами на воду', 60, true], gavan: ['Банкетный зал клуба', 80, true], olkhovka: ['Зал в главном доме', 50, false], bor: ['Зал на 300 гостей', 120, true],
    presnya: ['Всё под стеклянной крышей', 0, true], cech: ['Всё внутри', 30, true], granat: ['Светлый зал рядом с двором', 15, true], prech: ['Всё внутри', 0, false], tower: ['Всё внутри', 100, true], roof: ['Прозрачный навес', 0, true],
    vishnya: ['Крытая веранда', 15, true], ostozhenka: ['Всё внутри', 0, false], krasnaya: ['Всё внутри', 8, true], ozero: ['Белый шатёр на 50 гостей', 20, true], sosny: ['Крыша над столами', 25, true],
    kveranda: ['Закрытая веранда', 0, true], kloft: ['Всё внутри', 12, true], khouse: ['Зал в доме', 6, false], kzhuravl: ['Всё внутри', 30, true], ksail: ['Зал яхт-клуба', 40, true],
  };
  venues.forEach((v) => { const x = vx[v.id]; if (x) { v.rain = x[0]; v.parking = x[1]; v.flat = x[2]; } });
  /* чем площадка хороша сама по себе: текст, для каких мероприятий (пусто — для всех), только в тёплое время */
  const plus = {
    lipovy: [['Лавандовое поле рядом с шатром']], bereg: [['Белые стулья у самой воды', 'wedding', 1], ['Зал с окнами на воду', 'event corp']], gavan: [['Длинный стол между соснами, вечером фонари', '', 1]],
    presnya: [['Оливы и лаванда под стеклянной крышей']], olkhovka: [['Арка для регистрации уже стоит', 'wedding', 1], ['Большой газон перед домом', 'event', 1], ['Отдельный дом, только ваши гости']], bor: [['Парковка на 120 машин']],
    cech: [['Готовая сцена 8×4 м', 'corp'], ['Кирпич и высокие окна', 'event wedding']], granat: [['Сцена 6×3 м уже есть', 'corp'], ['Летняя веранда во дворе на 80 мест', 'event wedding', 1], ['Небольшая сцена для музыки и тостов', 'event wedding']],
    prech: [['Парадный зал с лепниной и люстрами'], ['Гардероб на 250 мест', 'corp']], tower: [['Панорама города с 50-го этажа']], roof: [['Вид на вечерний город']],
    kveranda: [['Вид на Кремль и Казанку']], kloft: [['Музыка до часа ночи']], khouse: [['Стол в саду под берёзами', '', 1], ['Отдельный дом, только ваши гости']], kzhuravl: [['На пешеходной улице Баумана']], ksail: [['Причал для съёмки на воде', '', 1], ['Большой зал у самой воды']],
    vishnya: [['Вечером гирлянды между деревьями']], ostozhenka: [['Светлый зал с камином']], krasnaya: [['Кирпич, гирлянды и большие окна']], ozero: [['Белый шатёр с аркой для регистрации', 'wedding'], ['Дом у самой воды']], sosny: [['Свои столы и лавки среди сосен']],
  };
  /* месяцы работы площадок под открытым небом; где проходит регистрация в холод; своя сцена */
  const open = { lipovy: [5, 9], ozero: [5, 9], sosny: [5, 9], vishnya: [4, 10], roof: [4, 10] };
  const cold = { bereg: 'в зале с окнами на воду', gavan: 'в банкетном зале клуба', olkhovka: 'в зале главного дома', bor: 'в большом зале', granat: 'в светлом зале' };
  const stage = { cech: 'Сцена 8×4 м', granat: 'Сцена 6×3 м' };
  venues.forEach((v) => { v.plus = plus[v.id]; v.open = open[v.id]; v.cold = cold[v.id]; v.stage = stage[v.id]; });
  venues.find((v) => v.id === 'presnya').metro = 'Улица 1905 года';
  team.photo.push(
    { id: 'plenka', name: 'Студия «Плёнка»', g: 'f', ini: 'СП', work: 'couple-field', works: { corp: 'corp-party', event: 'table-greenery-top' }, region: 'msk', kinds: ['wedding', 'corp', 'event'], rating: 4.7, reviews: 36,
      price: { wedding: 72000, corp: 70000, event: 38000 }, pack: { wedding: '6 ч, 250+ фото', corp: '6 ч', event: '3 ч' }, match: { wedding: 82, corp: 78, event: 80 },
      line: { wedding: 'Мягкий плёночный цвет', corp: 'Спокойный репортаж', event: 'Мягкий цвет и живые кадры' }, warn: { wedding: ['6 часов вместо 8', 'date'] } },
    { id: 'svetfoto', name: 'Фотостудия «Свет»', g: 'f', ini: 'ФС', work: 'couple-sunset', works: { corp: 'corp-party', event: 'kzn-house' }, region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.7, reviews: 24,
      price: { event: 28000, wedding: 58000, corp: 52000 }, pack: { event: '3 ч', wedding: '6 ч', corp: '5 ч' }, match: { event: 82, wedding: 80, corp: 80 },
      line: { event: 'Светлые кадры, отдают за неделю', wedding: 'Съёмка на закате', corp: 'Репортаж и портреты' } },
  );
  team.video.push(
    { id: 'mig', name: 'Студия «Миг»', g: 'f', ini: 'СМ', work: 'tent-table-lights', works: { corp: 'corp-neon' }, region: 'any', kinds: ['wedding', 'corp'], rating: 4.6, reviews: 22,
      price: { wedding: 62000, corp: 64000 }, pack: { wedding: 'Клип на 3 минуты', corp: 'Ролик на 2 минуты' }, match: { wedding: 81, corp: 78 },
      line: { wedding: 'Только клип, без длинного фильма', corp: 'Короткий ролик о вечере' }, warn: { wedding: ['Без записи всей церемонии', 'style'] } },
  );
  team.decor.push(
    { id: 'polevye', name: 'Мастерская «Полевые цветы»', g: 'f', ini: 'ПЦ', work: 'decor-mint', region: 'msk', kinds: ['wedding', 'event', 'corp'], rating: 4.7, reviews: 41,
      price: { wedding: 160000, event: 52000, corp: 110000 }, pack: { wedding: 'Столы, арка и букет', event: 'Столы и входная зона', corp: 'Столы и фотозона' }, match: { wedding: 80, event: 82, corp: 76 },
      line: { wedding: 'Сезонные цветы, без сложных конструкций', event: 'Сезонные цветы на столы', corp: 'Живая зелень на столы и фотозону' } },
    { id: 'sadstol', name: 'Мастерская «Сад на столе»', g: 'f', ini: 'СС', work: 'table-greenery-top', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.6, reviews: 19,
      price: { event: 24000, wedding: 95000, corp: 90000 }, pack: { event: 'Зелень на столы', wedding: 'Столы и букет', corp: 'Столы и вход' }, match: { event: 80, wedding: 79, corp: 76 },
      line: { event: 'Зелень и свечи', wedding: 'Зелень, свечи и лён', corp: 'Зелень на столы' } },
  );
  team.music.push(
    { id: 'may', name: 'Вокалист Павел Рощин', g: 'm', ini: 'ПР', photo: 'team-singer-portrait', region: 'msk', kinds: ['wedding', 'event'], rating: 4.7, reviews: 26,
      price: { wedding: 38000, event: 30000 }, pack: { wedding: '2 сета по 30 минут', event: '2 сета по 30 минут' }, match: { wedding: 82, event: 80 },
      line: { wedding: 'Спокойный вокал на встречу гостей и ужин', event: 'Спокойный вокал за ужином' } },
    { id: 'leto', name: 'Кавер-дуэт «Лето»', g: 'm', ini: 'Л', photo: 'team-cover-duo', region: 'city', kinds: ['event', 'wedding', 'corp'], rating: 4.7, reviews: 23,
      price: { event: 28000, wedding: 42000, corp: 46000 }, pack: { event: '2 сета по 30 минут', wedding: '2 сета по 45 минут', corp: '2 сета по 45 минут' }, match: { event: 82, wedding: 83, corp: 80 },
      line: { event: 'Каверы, под которые подпевают', wedding: 'Каверы на встречу гостей и первый танец', corp: 'Каверы и фон на встречу' } },
  );

  /* когда отдают съёмку: одно и то же в карточке, у Брифика и в переписке */
  const ready = {
    lavrova: { wedding: 'первые 30 кадров на следующий день, вся съёмка через четыре недели, альбом через шесть', corp: 'экспресс-отбор к утру, вся съёмка через неделю', event: 'вся съёмка через неделю' },
    sokolov: { wedding: 'первые 30 кадров на следующий день, вся съёмка через три недели', corp: '400 фото на следующий день', event: 'вся съёмка через неделю' },
    plenka: { wedding: 'первые 30 кадров на следующий день, вся съёмка через четыре недели', corp: 'вся съёмка через неделю', event: 'вся съёмка через неделю' },
    alsu: { wedding: 'первые 30 кадров на следующий день, вся съёмка через три недели', corp: 'вся съёмка через неделю', event: 'вся съёмка через пять дней' },
    photo: { wedding: 'первые 30 кадров на следующий день, вся съёмка через три недели', corp: 'вся съёмка через неделю', event: 'вся съёмка через неделю' },
    kadr: { wedding: 'клип на следующий день, фильм через два месяца', corp: 'ролик на следующий день, запись выступлений через неделю' },
    lenta: { wedding: 'клип через три дня, фильм через два месяца', corp: 'ролик через три дня, запись сцены через неделю' },
    video: { wedding: 'клип через неделю', corp: 'ролик через неделю', event: 'ролик через неделю' },
  };

  return { ready, me, today, cities, venues, cityVenueTpl, caterers, roleSets, team, coordinator, concepts, agencies, timing, notes };
})();
