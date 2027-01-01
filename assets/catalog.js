/* публичный каталог: открыт всем и от мероприятия не зависит. Всё в нём ведёт к подбору:
   первый вопрос прямо в баннере, то же приглашение среди карточек и одна кнопка у каждого подрядчика */
(() => {
  const { $, $$, S, D, esc, ty, icon, img, pic, money, cap, plural, P, ACT, VIEWS, nav } = EV;
  const { sec, conds, sums, metroOf, saidSec, face, quote, GRID, roleTxt, gallery, mediaOf, links } = EV.pk, LK = EV.lookK();
  const html = document.documentElement, root = $('#catalog');

  /* раздел: вкладка, кого подберём, как зовут остальных */
  const SEC = {
    venue: ['Площадки', 'площадку', 'Другие площадки'], catering: ['Кейтеринг', 'кейтеринг', 'Другой кейтеринг'], decor: ['Оформление', 'оформление', 'Другие декораторы'],
    host: ['Ведущие', 'ведущего', 'Другие ведущие'], photo: ['Фотографы', 'фотографа', 'Другие фотографы'], video: ['Видеографы', 'видеографа', 'Другие видеографы'],
    music: ['Музыка', 'музыкантов', 'Другие музыканты'], coord: ['Координаторы', 'координатора', 'Другие координаторы'], tech: ['Техника', 'технику', 'Другие прокаты'], agency: ['Агентства', 'агентство', 'Другие агентства'],
  };
  const KINDS = { wedding: ['Свадьба', 'Свадьбы'], corp: ['Корпоратив', 'Корпоративы'], event: ['День рождения', 'Праздники'] };
  const TYPES = ['Свадьба', 'Корпоратив', 'День рождения', 'Конференция', 'Тимбилдинг', 'Другое'];
  const FACES = ['host', 'music', 'coord'];                        // обложка — портрет
  /* снимки к приглашению среди карточек: широкий и для телефона. Кадр, который уже есть здесь, на карточке не показываем */
  const SHOT = {
    '': ['ct-all', 'ct-all-tall'], venue: ['ct-venue', 'ct-venue-tall'], catering: ['ct-catering', 'ct-catering-tall'], decor: ['ct-decor', 'ct-decor-tall'], host: ['ct-host', 'ct-host-tall'], photo: ['ct-photo', 'ct-photo-tall'],
    video: ['ct-video', 'ct-video-tall'], music: ['ct-music', 'ct-music-tall'], coord: ['ct-coord', 'ct-coord-tall'], tech: ['ct-tech', 'ct-tech-tall'], agency: ['ct-agency', 'ct-agency-tall'],
  }, TWIN = ['v-tower-dinner', 'v-ozero-5', 'c-minuta-k-3'];
  const COVER = { 'photo/plenka': 'c-plenka-2', 'video/kadr': 'c-kadr-4' };   // своя обложка: соседи похожи или в кадре нет лиц
  const FACT = {
    orlov: 'без конкурсов, DJ в пакете', mironova: 'на русском и английском', belov: 'шоу и игры для гостей', gordeev: 'корпоративы до 600 гостей', ramil: 'на русском и татарском', lilia: 'камерные вечера без конкурсов', gromov: 'ведёт просто, музыку включает сам', serov: 'говорит мало и по делу', zhuravskaya: 'ведёт без спешки, знакомит гостей', golosa: 'двое ведущих',
    lavrova: 'светлая плёночная манера', sokolov: 'репортаж без постановки', alsu: 'тёплые живые кадры', denis: 'репортаж и сцена', plenka: 'мягкий плёночный цвет', svetfoto: 'светлые кадры, съёмка на закате', sever: 'живо, без долгих постановок', rosina: 'много света и крупных планов', tarasov: 'ловит смешное и случайное', fotosol: 'два фотографа на свадьбе',
    kadr: 'клип на следующий день и фильм', lenta: 'мягкий цвет, как в кино', mig: 'короткий клип о вечере', minuta: 'один оператор и ролик на минуту', ogni: 'съёмка при живом свете', tihiy: 'фильм без музыки поверх голосов',
    july: 'гитара и голос', la: 'скрипка и виолончель', band: 'джаз на ужине и танцевальные хиты', djartem: 'танцевальный сет, свой пульт', timur: 'плейлист под гостей, свой пульт', aidar: 'саксофон на встрече и ужине', may: 'спокойный вокал за ужином', leto: 'каверы, под которые подпевают', lis: 'собирает плейлист вместе с вами', lira: 'классика и музыка из кино', polnoch: 'негромкий джаз за ужином', nika: 'песни, которые знают все',
    coord: 'ведёт тайминг, встречает подрядчиков', rudenko: 'весь день на площадке', nosova: 'встречает подрядчиков и гостей', terehova: '10 часов, с ассистентом', belyh: 'репетиция и весь день',
    clean: 'звук, свет и экран', poluton: 'небольшой комплект без лишнего', svet: 'мягкий свет к ужину, яркий к танцам', reson: 'звук и свет, как на концерте',
    vetka: 'живые цветы, текстиль и свечи', fleur: 'белые композиции, минимализм', forma: 'сцена и фотозона в цветах компании', shar: 'шары, фотозона и цифры', myata: 'живые цветы и свечи', polevye: 'сезонные полевые цветы', sadstol: 'зелень, свечи и лён', vaza: 'простые букеты на столы', sadovnik: 'садовые розы, злаки и ягоды', nit: 'лён, светлая керамика и пионы', listya: 'тёплый свет и живые цветы',
    seasons: 'французская кухня по сезону', sous: 'европейская классика', fire: 'гриль на открытом огне', furshet: 'фуршеты и кофе-брейки', teplo: 'домашняя и татарская кухня', mindal: 'европейская кухня и десерты', grill: 'гриль и салаты', stol: 'блюда на общий стол', dom: 'сытно, как дома', letnyaya: 'лёгкие салаты и лимонады', pasta: 'паста и пицца с живого огня', sol: 'рыба и морепродукты',
  };
  const VK = {
    'Лофты': ['cech', 'granat', 'krasnaya', 'kloft'], 'Усадьбы': ['lipovy', 'bereg', 'olkhovka', 'prudy'], 'Загородные клубы': ['gavan', 'bor', 'ambar'], 'Дома с садом': ['ozero', 'berezy', 'belysad', 'khouse'],
    'Рестораны': ['letny', 'prichal', 'kveranda', 'kzhuravl', 'ostozhenka'], 'Шатры и веранды': ['lipovy', 'lug', 'sosny', 'vishnya', 'roof', 'kveranda', 'belysad', 'ozero'], 'Особняки и залы': ['prech', 'presnya', 'ostozhenka', 'tower'],
  };

  /* ---------------- данные ----------------
     каталог не знает ни даты, ни гостей, ни сметы: всё считается на небольшое мероприятие, а открытое не трогаем */
  const calm = (kind, city, fn) => { const b = S.b; S.b = null; try { return EV.withBrief({ ...EV.defBrief(), type: KINDS[kind][0], city, guests: 20, conds: [], format: 'Банкет и фуршет' }, fn); } finally { S.b = b; } };
  const cityOf = (x) => (x.city === 'Казань' || x.region === 'city' ? 'Казань' : 'Москва'), does = (x) => x.kinds || Object.keys(KINDS);
  const quiet = (x, fn) => calm(does(x).includes('wedding') ? 'wedding' : does(x)[0], cityOf(x), fn);
  const AG = Object.entries(D.agencies).flatMap(([t, L]) => L.map((a, i) => ({ a, t, i }))).sort((p, q) => p.i - q.i), agKind = (a) => AG.find((x) => x.a === a).t;
  const FIRST = { venue: ['presnya', 'cech', 'lipovy', 'lug', 'ozero', 'roof', 'prech', 'bereg'] };
  const at = (k, x) => { const i = (FIRST[k] || []).indexOf(x.id); return (cityOf(x) === 'Казань' ? 1000 : 0) + (i < 0 ? 100 : i); };
  const ALL = {}, all = (k) => ALL[k] || (ALL[k] = k === 'agency' ? AG.map((x) => x.a) : [...(k === 'venue' ? D.venues : k === 'catering' ? D.caterers : k === 'coord' ? [calm('wedding', 'Москва', () => EV.member(k, k)), ...(D.team[k] || [])] : D.team[k])].sort((p, q) => at(k, p) - at(k, q)));
  const get = (k, id) => (Object.hasOwn(SEC, k) && all(k).find((x) => x.id === id)) || null;
  const cases = (a) => calm(agKind(a), 'Москва', () => EV.casesOf(a));
  /* цена на один повод и наименьшая; если в фильтре выбран повод, цена на него */
  const FEE = {}, fee = (k, x, t) => { const id = `${k}/${x.id}/${t}`; return id in FEE ? FEE[id] : (FEE[id] = k === 'venue' ? x.price : k === 'agency' ? x.fee : k === 'catering' ? Math.min(...Object.values(x.perGuest)) : calm(t, cityOf(x), () => EV.mPrice(x)) || 0); };
  const least = (k, x) => Math.min(...kindsOf(x).map((t) => fee(k, x, t)).filter(Boolean)), varies = (x, k) => new Set(does(x).map((t) => fee(k, x, t)).filter(Boolean)).size > 1;
  const cost = (k, x) => (k === 'agency' ? [`${x.fee}%`, 'от бюджета'] : [`от ${money(least(k, x))}`, k === 'venue' ? x.unit : k === 'catering' ? 'на гостя' : '']);
  const works = (x) => [...(LK.gal[x.id] || []), ...Object.values(LK.galX || {}).flatMap((m) => m[x.id] || []), ...Object.values(x.works || {}).flat(), x.work];
  const photos = (k, x) => { const w = works(x).filter(Boolean), L = k === 'agency' ? cases(x).map((c) => c.ph[0]) : k === 'venue' || k === 'catering' ? x.photos0 || x.photos : FACES.includes(k) ? [x.photo, ...w] : [w[0], x.photo, ...w]; return [...new Set([COVER[`${k}/${x.id}`], ...L].filter(Boolean))]; };
  const media = (k, x) => quiet(x, () => mediaOf(k, x, photos(k, x)));   // на странице подрядчика среди фото стоит и видео
  const factOf = (k, x) => (k === 'venue' ? `${[x.city, x.area].filter(Boolean).join(', ')}, до ${x.cap} гостей` : k === 'agency' ? `${x.count} ${x.countW} с ${x.since} года` : cap(FACT[x.id] || quiet(x, () => EV.kv(x.line)) || ''));

  /* ---------------- части страницы ---------------- */
  const card = (k, x) => { const [p, s] = cost(k, x), to = `catalog/${k}/${x.id}`; return `<a class="cc${FACES.includes(k) ? ' cc--f' : ''}" href="#${to}" data-go="${to}" draggable="false"><div class="cc__p">${EV.still(EV.film(photos(k, x).filter((f) => !TWIN.includes(f)).slice(0, 6))).replace('<img ', '<img loading="lazy" ')}</div><div class="cc__h"><b>${ty(esc(x.name))}</b><span class="cc__r num">${icon('i-star', 16)}${EV.mark(x.rating)}</span></div><p class="cc__f">${ty(esc(factOf(k, x)))}</p><p class="cc__s">${ty(p)}${s ? ` <small>${ty(esc(s))}</small>` : ''}</p></a>`; };
  const arrows = `<span class="rw__n"><button class="icon-btn" type="button" data-act="slide" data-v="-1" aria-label="Назад">${icon('i-back')}</button><button class="icon-btn" type="button" data-act="slide" data-v="1" aria-label="Дальше">${icon('i-arrow')}</button></span>`;
  const row = (k, L, { t = SEC[k][0], r = k, more = true } = {}) => (L.length ? `<section class="rw" data-k="${k}"><header class="rw__h"><h2>${t}</h2><div class="rw__a">${more ? `<a class="btn btn--soft btn--sm" href="#catalog/${k}" data-act="ctSec" data-v="${k}" aria-label="Смотреть все: ${t.toLowerCase()}">Смотреть все</a>` : ''}${arrows}</div></header><div class="rw__s fade-r" data-r="${r}">${L.map((x) => card(k, x)).join('')}</div></section>` : '');
  const LEAD = (k) => (k === 'agency' ? 'Подберём агентство под ваше мероприятие' : !k || k === 'venue' ? 'Подберём площадку и команду под вас' : `Подберём ${SEC[k][1]} и всю команду под вас`);
  const back = ([wide, tall], how) => `<picture><source media="(max-width: 760px)" srcset="${img(tall, 'l')}"><img src="${img(wide, 'l')}" alt="" ${how}></picture>`;
  const hero = (k) => `<section class="ctb">${back(['ct-lights', 'ct-lights-tall'], 'decoding="sync"')}<h1>${ty(LEAD(k))}</h1><div class="ctb__a"><p id="ctAsk">Что вы организуете?</p><div role="group" aria-labelledby="ctAsk">${TYPES.map((t) => `<button type="button" data-act="ctPick" data-v="${t}">${ty(t)}</button>`).join('')}</div></div></section>`;
  const again = (k) => `<section class="ctn">${back(SHOT[k], 'loading="lazy"')}<h2>${ty(`Подберём ${k ? SEC[k][1] : 'всех сразу'} под вашу\u00a0дату и бюджет`)}</h2><button class="btn btn--white btn--lg" type="button" data-act="ctStart" data-v="${k}">Подобрать</button></section>`;
  const tabs = (k) => `<nav class="ctt" aria-label="Разделы каталога"><div class="ctt__s fade-r" data-drag>${[['', 'Все'], ...Object.entries(SEC).map(([i, s]) => [i, s[0]])].map(([i, t]) => `<a href="#catalog${i ? `/${i}` : ''}" data-act="ctSec" data-v="${i}" draggable="false"${i === k ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div></nav>`;

  /* ---------------- фильтры ----------------
     вид и поведение те же, что в «Смотреть все»: условие с крестиком, «Ещё фильтры», порядок. Город, повод и гости общие на весь каталог, остальное у раздела своё.
     Виден только тот фильтр, который делит список. Отбор живёт, пока открыта вкладка: со страницы подрядчика возвращаются к нему же */
  const SECS = Object.keys(SEC), CITY = ['Москва', 'Казань'], CUT = 'eventarium.cut';
  const blank = () => ({ city: S.opened && S.brief.city === CITY[1] ? CITY[1] : CITY[0], on: { '': [] }, sort: {} });
  let cut = blank(); try { Object.assign(cut, JSON.parse(sessionStorage.getItem(CUT))); } catch (e) { /* хранилище закрыто */ }
  const store = () => { try { sessionStorage.setItem(CUT, JSON.stringify(cut)); } catch (e) { /* хранилище закрыто */ } };
  const here = (x, k) => (k !== 'venue' && (!x.region || x.region === 'any')) || cityOf(x) === cut.city;
  const kindsOf = (x) => { const t = cut.on[''].find((id) => KINDS[id]); return t && does(x).includes(t) ? [t] : does(x); };
  /* пакеты подрядчика на выбранный повод и всё, что о нём сказано на карточке и в пакетах */
  const SAID = {}, said = (x) => { const T = kindsOf(x), id = `${x.id}/${T}`; if (!SAID[id]) { const P = T.map((t) => calm(t, cityOf(x), () => [EV.mPack(x), EV.mLine(x)])), p = P.map((r) => r[0]).join('; '); SAID[id] = [p, `${x.name}; ${FACT[x.id]}; ${p}; ${P.map((r) => r[1]).join('; ')}`].map((s) => s.replace(/\u00a0/g, ' ')); } return SAID[id]; };
  const gets = (re) => (x) => re.test(said(x)[0]), has = (re) => (x) => re.test(said(x)[1]), hours = (n) => (x) => [...said(x)[0].matchAll(/(\d+) ч/g)].some((m) => +m[1] >= n);
  const COMMON = [
    ['Повод', 1, Object.entries(KINDS).map(([t, [n]]) => [t, n, (x, k) => (k === 'agency' ? agKind(x) === t : does(x).includes(t))]), 1, varies],
    ['Гости', 1, [50, 80, 100, 150, 200, 300].map((n) => [`n${n}`, `${n} гостей`, (x, k) => k !== 'venue' || x.cap >= n, `На ${n} гостей`]), 1],
  ];
  /* группа: название, один ответ или несколько, варианты, стоит ли сразу на странице. Остальные — в окне */
  const OWN = {
    venue: (price) => [
      ['Тип', 1, Object.keys(VK).map((t, i) => [`v${i}`, t, (x) => VK[t].includes(x.id)]), 1], price,
      ['Где', 1, [['metro', 'У метро', (x) => !!x.metro], ['out', 'За городом', (x) => !!x.out], ['km20', 'До 20 км от МКАД', (x) => x.out && x.km <= 20], ['km40', 'До 40 км от МКАД', (x) => x.out && x.km <= 40]]],
      ['На площадке', 0, [['water', 'У воды', (x) => /вод|пруд|озер|рек|причал|залив/i.test(`${x.ceremony || ''} ${x.setting || ''}`)], ['own', 'Кейтеринг от площадки', (x) => EV.foodKind(x) !== 'none'], ['ext', EV.ANYC, (x) => EV.foodKind(x) !== 'only'], ['night', 'С ночёвкой', (x) => x.night > 0],
        ['bar', 'Свой алкоголь', (x) => x.conds.some(([t, s]) => t === 'Свой алкоголь' && s !== 'нельзя')], ['park', 'Парковка', EV.COND['Парковка'][0]], ['flat', 'Вход без ступеней', EV.COND['Вход без ступеней'][0]], ['cold', 'Работает зимой', (x) => !x.open]]],
    ],
    catering: (price) => [
      ['Кухня', 1, [['eur', 'Европейская', /европейск|французск/i], ['home', 'Домашняя', /домашн|как дома/i], ['fire', 'Гриль', /грил/i], ['ital', 'Итальянская', /итальян/i], ['fish', 'Рыба и морепродукты', /морепродукт/i], ['tat', 'Татарская', /татарск/i]].map(([id, t, re]) => [id, t, (x) => re.test(`${EV.cMenu(x)}; ${FACT[x.id]}`)]), 1], price,
      ['Условия', 0, [['taste', 'Бесплатная дегустация', (x) => !!x.tasting && kindsOf(x).includes('wedding')], ['coffee', 'Кофе-брейки', (x) => /кофе-брейк/i.test(FACT[x.id])]]],
    ],
    host: (price) => [['Программа', 0, [['dj', 'С диджеем', has(/\+ (?:DJ|диджей)|DJ в пакете/i)], ['two', 'На двух языках', has(/двуязычн|двух языках|английск|татарск/i)], ['calm', 'Без конкурсов', has(/без (?:[а-яё]+ )?конкурс/i)], ['duo', 'Двое ведущих', has(/двое ведущих/i)], ['h6', 'От 6 часов', hours(6)]], 1], price],
    photo: (price) => [['Манера', 1, [['rep', 'Репортаж', has(/репортаж|постановок|случайн/i)], ['light', 'Светлые кадры', has(/светл|много света/i)], ['film', 'Плёночный цвет', has(/плёноч/i)]], 1], price, ['Съёмка', 0, [['h8', 'От 8 часов', hours(8)], ['duo', 'Два фотографа', has(/два фотографа/i)]]]],
    video: (price) => [['Формат', 1, [['film', 'Фильм', gets(/фильм/i)], ['clip', 'Короткий клип', gets(/клип|ролик/i)], ['cer', 'Запись церемонии', gets(/церемони/i)]], 1], price],
    music: (price) => [['Кто играет', 1, [['live', 'Живая музыка', (x) => !/DJ|диджей/i.test(said(x)[1])], ['dj', 'Диджей', has(/DJ|диджей/i)]], 1], ['Стиль', 1, [['jazz', 'Джаз', has(/джаз/i)], ['cover', 'Каверы', has(/кавер/i)], ['class', 'Классика', has(/классик/i)]], 1], price, ['Когда звучит', 1, [['reg', 'На регистрации', has(/регистрац/i)], ['eat', 'За ужином', has(/ужин/i)], ['dance', 'На танцах', has(/танц|DJ/i)]]]],
    decor: (price) => [['Что входит', 0, [['buq', 'Букет', has(/букет/i)], ['arch', 'Арка', has(/арк[аиу]/i)], ['zone', 'Фотозона', has(/фотозон/i)], ['wax', 'Свечи', has(/свеч/i)], ['cloth', 'Текстиль', has(/текстил|ткан|лён/i)]], 1], price],
    coord: (price) => [['Работа', 0, [['day', 'Весь день на площадке', has(/весь день/i)], ['help', 'С ассистентом', has(/ассистент/i)], ['reh', 'С репетицией', has(/репетици/i)]], 1], price],
    tech: (price) => [['Что входит', 0, [['stay', 'Техник весь вечер', (x) => x.kit.stay > 0], ['show', 'Свет для танцев', (x) => calm(kindsOf(x)[0], cityOf(x), () => EV.kitOf(x).items.some(([t]) => /танц|световое шоу/i.test(t)))]], 1], price],
    agency: (price) => [['Что берут на себя', 0, [['deal', 'Договоры', /договор/i], ['day', 'Координация', /координ|день свадьбы/i], ['decor', 'Декор', /декор/i], ['show', 'Сценарий и программа', /сценари|программ/i], ['stars', 'Артисты и ведущие', /артист|ведущ/i], ['place', 'Площадка', /площадк|место/i]].map(([id, t, re]) => [id, t, (a) => a.duty.some(([h]) => re.test(h))]), 1], price],
  };
  /* до трёх круглых порогов цены: под ними около четверти, половины и трёх четвертей вариантов, и каждый даёт свой список. Выбранный раньше, при другом поводе, встаёт на место ближайшего */
  const LADDER = [2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 120, 150, 200, 250, 300, 350, 400, 500, 600, 800, 1000];
  const steps = (k, L, ids) => {
    const p = L.map((x) => least(k, x)), n = (v) => p.filter((y) => y <= v).length, V = LADDER.map((v) => v * (k === 'agency' ? 1 : 1000)).filter((v) => n(v) && n(v) < p.length);
    const T = [], set = +(ids.find((id) => /^p\d/.test(id)) || '').slice(1);
    [1, 2, 3].forEach((i) => { const far = (v) => Math.abs(n(v) - p.length * i / 4), v = V.filter((y) => T.every((t) => n(t) !== n(y) && Math.max(t, y) / Math.min(t, y) > 1.2)).reduce((a, y) => (a && far(a) <= far(y) ? a : y), 0); if (v) T.push(v); });
    if (set && !T.includes(set)) T.splice(0, 3, set, ...T.sort((a, b) => Math.abs(a - set) - Math.abs(b - set)).slice(1).filter((t) => n(t) !== n(set)));
    return T.sort((a, b) => a - b);
  };
  const own = (k, L, ids) => {
    const best = L.filter((x) => x.rating >= 4.9).length, R = [4.9, 4.8].filter((r) => r > 4.8 || ids.includes('r4.8') || L.filter((x) => x.rating >= r).length > best);
    return [...OWN[k]([k === 'venue' ? 'Аренда' : k === 'catering' ? 'Цена на гостя' : k === 'agency' ? 'Стоимость' : 'Цена', 1, steps(k, L, ids).map((v) => { const t = k === 'agency' ? `До ${v}% от бюджета` : `До ${money(v)}`; return [`p${v}`, t, (x) => least(k, x) <= v, k === 'catering' ? `${t} на гостя` : t]; }), 1]),
      ['Оценка', 1, R.map((r) => [`r${r}`, `От ${EV.mark(r)}`, (x) => x.rating >= r, `Оценка от ${EV.mark(r)}`])]];
  };
  /* делит ли условие хотя бы один раздел */
  const cuts = (L, f) => SECS.some((s) => { const X = L.filter((p) => p[1] === s), n = X.filter((p) => f(...p)).length; return n > 0 && n < X.length; });
  /* раздел с его фильтрами: группы, включённые условия и список пар «подрядчик, раздел». Пустой раздел — это «Все» */
  function view(k) {
    const A = (k ? [k] : SECS).flatMap((s) => all(s).filter((x) => here(x, s)).map((x) => [x, s]));
    /* включённое условие видно, пока его группа в этом разделе хоть что-то меняет; из остальных — только те, что делят список. Повод меняет ещё и цены */
    const make = (R, L, ids, all) => R.map(([t, one, V, bar, whole]) => {
      const o = V.map(([id, x, f, chip = x]) => ({ id, t: x, f, chip, on: ids.includes(id) })), fit = (y) => L.some((p) => y.f(...p)), any = o.some((y) => cuts(L, y.f)) || (whole && L.some((p) => whole(...p)));
      return { t, one, bar, all, whole, ids: o.map((y) => y.id), o: o.filter((y) => (y.on ? (all ? any || L.some((p) => !y.f(...p)) : fit(y)) : whole ? any && fit(y) : cuts(L, y.f))) };
    }).filter((g) => g.o.length);
    const pass = (L, G) => L.filter((p) => G.every((g) => g.o.every((o) => !o.on || o.f(...p)))), C = make(COMMON, A, cut.on[''], true), L0 = pass(A, C), my = (k && cut.on[k]) || [], O = k ? make(own(k, L0.map((p) => p[0]), my), L0, my, false) : [];
    /* сменили город или повод, и условию раздела больше никто не отвечает: оно снимается само */
    if (k) cut.on[k] = my.filter((id) => O.some((g) => g.o.some((o) => o.id === id)));
    const G = [...C, ...O], live = (g, o) => { const X = A.filter((p) => G.every((h) => h.o.every((y) => !y.on || y === o || (g.one && h === g) || y.f(...p)))); return k || g.whole ? X.some((p) => o.f(...p)) : cuts(X, o.f); };
    return { G, live, on: G.flatMap((g) => g.o).filter((o) => o.on), L: pass(L0, O) };
  }
  /* ---------------- порядок ---------------- */
  const SORT = { fit: 'Рекомендуемые', price: 'Сначала дешевле', rate: 'По оценке', near: 'Ближе к Москве' };
  const sorts = (L) => Object.keys(SORT).filter((s) => s !== 'near' || L.some(([x]) => x.out)), sortOf = (k, L) => (sorts(L).includes(cut.sort[k]) ? cut.sort[k] : 'fit');
  const found = (k) => { const { L } = view(k), by = { price: (x) => least(k, x), rate: (x) => -x.rating * 1e4 - Math.min(x.reviews, 999), near: (x) => (x.out ? x.km : 0) }[sortOf(k, L)], X = L.map((p) => p[0]); return by ? X.sort((a, b) => by(a) - by(b)) : X; };

  /* ---------------- строка фильтров и окно ---------------- */
  const cities = (k) => !k || CITY.some((c) => all(k).some((x) => x.city ? cityOf(x) !== c : x.region && x.region !== 'any' && cityOf(x) !== c));
  const ribbon = (k) => {
    const { G, live, L } = view(k), drop = (id, t) => `<button class="lf__c lf__c--m" type="button" data-act="ctMenu" data-v="${id}" aria-haspopup="menu">${t}${icon('i-chev-d', 16)}</button>`;
    const set = (g) => g.o.filter((o) => o.on).map((o) => `<button class="lf__c" type="button" data-act="ctCond" data-v="${o.id}" aria-label="Убрать условие: ${esc(o.chip)}">${ty(esc(o.chip))}${icon('i-close', 16)}</button>`).join('');
    const pills = G.filter((g) => g.bar).map((g) => (g.one && set(g) ? '' : g.o.some((o) => !o.on && live(g, o)) ? drop(g.t, g.t) : '') + set(g)).join('') + G.filter((g) => !g.bar).map(set).join('');
    const more = k && (innerWidth <= 760 || G.some((g) => !g.bar)) ? `<button class="lf__m" type="button" data-act="ctWin">${icon('i-filter', 20)}${innerWidth > 760 ? 'Ещё фильтры' : 'Фильтры'}</button>` : '';
    return `<div class="lf fade-r" role="group" aria-label="Фильтры"><div class="lf__l">${cities(k) ? drop('city', cut.city) : ''}${pills}${more}</div>${k && L.length > 1 ? `<div class="lf__r"><button class="lh__o" type="button" data-act="ctSort" aria-haspopup="menu">${SORT[sortOf(k, L)]}${icon('i-chev-d', 18)}</button></div>` : ''}</div>`;
  };
  function win(k) {
    const w = $('#mdl .lw'); if (!w) return;
    const { G, live, on, L } = view(k), b = $('.lw__b', w), y = b ? b.scrollTop : 0, a = document.activeElement, keep = a && w.contains(a) && a.dataset.v ? `[data-act="${a.dataset.act}"][data-v="${a.dataset.v}"]` : '';
    const btn = (act, id, t, is, dis) => `<button type="button" data-act="${act}" data-v="${id}" aria-pressed="${is}"${dis ? ' disabled' : ''}>${ty(esc(t))}</button>`, part = (t, h) => `<section${t === 'Оценка' ? ' class="is-s"' : ''}><h3>${t}</h3><div>${h}</div></section>`;
    w.innerHTML = `<div class="mdl__b lw__b">${cities(k) ? part('Город', CITY.map((c) => btn('ctCity', c, c, c === cut.city)).join('')) : ''}${G.map((g) => part(g.t, g.o.map((o) => btn('ctCond', o.id, o.t, o.on, !o.on && !live(g, o))).join(''))).join('')}</div>
      <div class="mdl__f">${L.length ? `<button class="btn btn--dark" type="button" data-act="mclose">Показать ${L.length} ${plural(L.length, ['вариант', 'варианта', 'вариантов'])}</button>${on.length ? '<button class="lnk lnk--quiet" type="button" data-act="ctReset">Сбросить</button>' : ''}` : '<button class="btn btn--dark" type="button" data-act="ctReset">Сбросить фильтры</button>'}</div>`;
    $('.lw__b', w).scrollTop = y; if (keep) { const n = $(keep, w); if (n) n.focus({ preventScroll: true }); }
  }

  /* ---------------- разделы ---------------- */
  const home = () => { const { L } = view(''), R = SECS.map((k) => row(k, L.filter((p) => p[1] === k).map((p) => p[0]).slice(0, k === 'agency' ? 99 : 8))).filter(Boolean); R.splice(3, 0, again('')); return `<div class="rws">${R.join('')}</div>`; };
  /* приглашение стоит после целых рядов и не последним: рядом с ним всегда есть карточка. В «Музыке» оно справа: иначе его скрипач окажется вплотную к скрипачке с карточки */
  const PLACE = { venue: 9, music: 7 };
  /* нашлось двое или трое: сначала они, приглашение под ними во всю ширину */
  const grid = (k, L) => { const c = L.map((x) => card(k, x)), few = c.length === 2 || c.length === 3; if (!few) c.splice([PLACE[k] || 6, 6, 3].find((n) => c.length > n) || 1, 0, again(k)); return `<div class="ctg">${c.join('')}</div>${few ? again(k) : ''}`; };
  const agencies = (L) => { const c = L.map((a) => `<article class="rw ag" data-k="ag-${a.id}"><header class="ag__h"><div class="ag__i"><h3>${esc(a.name)}</h3><p>${ty(esc(a.line))}</p>${EV.agFacts(a, false)}</div><p class="ag__s"><b class="num">${a.fee}%</b> <span>от бюджета</span></p><a class="btn btn--soft" href="#catalog/agency/${a.id}" data-go="catalog/agency/${a.id}" aria-label="Подробнее: ${esc(a.name)}">Подробнее</a>${arrows}</header><div class="rw__s fade-r" data-r="ag-${a.id}">${cases(a).map((q) => EV.caseCard(a, q)).join('')}</div></article>`); c.splice(3, 0, again('agency')); return c.join(''); };
  const body = (k) => { if (!k) return home(); const L = found(k); return !L.length ? `<div class="nil"><p>${ty('Под все условия сразу ничего не подошло.')}</p><div class="nil__a"><button class="btn btn--dark" type="button" data-act="ctReset">Сбросить фильтры</button></div></div>` : k === 'agency' ? agencies(L) : grid(k, L); };

  /* ---------------- страница подрядчика, агентства и кейса ---------------- */
  let last = '';
  const up = (k) => { const to = last === 'catalog' ? last : `catalog/${k}`, s = to.split('/')[1]; return `<button class="back" type="button" data-act="itUp" data-v="${to}">${icon('i-back')}${s ? SEC[s][0] : 'Каталог'}</button>`; };
  const GO = { '': () => 'Подобрать под моё мероприятие', on: () => `Открыть ${P().wed ? 'в моей свадьбе' : 'в моём мероприятии'}`, add: () => `Добавить ${P().wed ? 'в мою свадьбу' : 'в моё мероприятие'}` };
  const WHY = { '': 'Ответьте на несколько вопросов: посчитаем смету под вашу дату, гостей и бюджет.', on: 'Увидите цену на ваших гостей и узнаете, свободна ли дата.', add: 'Отметьте, кого ещё подобрать, и смета пересчитается.' };
  const go = (k, id, cls = '') => `<button class="btn btn--dark ${cls}" type="button" data-act="ctGo" data-v="${k}/${id}">${GO[mine(k, id)]()}</button>`;
  const why = (k, id) => { const m = mine(k, id); return `<p class="ctc__t">${ty(k !== 'agency' ? `${WHY[m]} Этот вариант останется в закладках.` : m ? 'Увидите общую сумму вместе с работой агентства и сможете отправить ему смету.' : `${WHY['']} Это агентство будет первым в списке.`)}</p>`; };
  const bar = (k, id) => `<div class="ctm">${go(k, id, 'btn--lg btn--block')}</div>`;
  const others = (k, x) => { const L = all(k), i = L.indexOf(x), T = [...L.slice(i + 1), ...L.slice(0, i)].filter((y) => (k === 'agency' ? agKind(y) === agKind(x) : cityOf(y) === cityOf(x))).slice(0, 8); return T.length ? `<div class="rws cto">${row(k, T, { t: SEC[k][2], r: `o-${k}/${x.id}`, more: false })}</div>` : ''; };
  const packs = (k, x) => { const R = does(x).map((t) => calm(t, cityOf(x), () => ({ t: KINDS[t][0], s: EV.mPack(x).replace(' + ', ' и '), n: EV.mPrice(x) }))).filter((r) => r.n), one = R.every((r) => r.n === R[0].n && r.s === R[0].s), pre = k === 'decor' ? 'от ' : ''; return sums(one ? [[R[0].s, '', pre + money(R[0].n)]] : R.map((r) => [r.t, r.s, pre + money(r.n)])); };
  const menus = (x) => [...x.packs.map((p) => [p.name, p.note, ty(esc(p.price))]), ...(x.packs.length === 1 && x.perGuest['Фуршет'] < x.perGuest['Банкет'] ? [['Фуршет', '', ty(`${money(x.perGuest['Фуршет'])} за гостя`)]] : [])];
  const vendor = (k, x) => {
    const L = media(k, x), venue = k === 'venue', food = k === 'catering', tech = k === 'tech', [p, s] = cost(k, x), side = `<aside class="it__c ctc">${why(k, x.id)}${go(k, x.id, 'btn--block')}</aside>`;
    return `${up(k)}${quiet(x, () => {
      const lead = EV.kv((D.about || {})[`${k}/${x.id}`]) || (String(x.blurb || '').match(/[^.]+\./g) || []).filter((t) => !/прованс/i.test(t)).join('').trim() || (food ? cap(EV.cMenu(x)) : venue ? '' : EV.mLine(x) || ''), say = `${lead ? `<p class="ld">${ty(esc(lead.replace(/[^.!?…]$/, '$&.')))}</p>` : ''}${links(x)}`, solo = L.length === 1 && EV.tall(L[0]);
      const meta = cap((venue ? [x.metro ? metroOf(x) : x.where.replace(' · ', ', '), x.metro ? '' : x.road] : [roleTxt(k, x), cityOf(x) === 'Казань' ? 'Казань' : '']).filter(Boolean).join(', '));
      const tag = x.rating ? `<span class="ph__r">${icon('i-star', 16)}${EV.mark(x.rating)}${x.reviews ? ` <button class="lnk lnk--quiet" type="button" data-act="toSaid">${x.reviews} ${plural(x.reviews, ['отзыв', 'отзыва', 'отзывов'])}</button>` : ''}</span>` : '';
      const kit = tech && EV.kitOf(x);
      const parts = `${solo ? '' : sec('', say)}${food ? sec('Меню и цены', sums(menus(x))) : tech ? sec('Что входит и сколько стоит', sums([...kit.items.map(([t, n]) => [t, '', money(n)]), [kit.man, '', 'в цене']])) : venue ? '' : sec('Что входит и сколько стоит', packs(k, x))}${venue ? sec('Условия', conds([['Вместимость', `до ${x.cap} гостей`], ['Сезон', EV.seasonTxt(x)], ['Если дождь', EV.wet(x) ? x.rain : ''], ...EV.foodConds(x), ...x.conds, ['Перенос и отмена', x.cancel]])) : tech ? sec('Условия', conds([...kit.conds, ['Перенос и отмена', x.cancel]])) : ''}${saidSec(k, x)}`;
      return `<div class="it" data-k="${k}"><header class="it__h"><h1>${ty(esc(x.name))}</h1><p class="it__p"><b class="num">${ty(p)}</b><small>${ty(esc(s))}</small></p></header><div class="it__s"><div class="it__m"><p>${ty(esc(meta))}${tag}</p>${L.length > 4 ? `<button class="lnk lnk--quiet" type="button" data-act="itGal" data-v="0">Все фото${L.some((p) => p.src) ? ' и видео' : ''} <span class="num">${L.length}</span></button>` : ''}</div></div>${solo ? `<div class="it__v">${gallery(L)}${say && `<div>${say}</div>`}</div>` : gallery(L)}${side}<div class="it__l">${parts}</div></div>`;
    })}${others(k, x)}`;
  };
  const agency = (g) => `${up('agency')}<header class="agt"><h1>${esc(g.name)}</h1><div class="agt__f">${EV.agFacts(g, false)}${links(g)}</div></header><div class="agp"><div class="agp__w">${cases(g).map((c) => EV.caseCard(g, c)).join('')}</div><aside class="agb"><p class="agb__s"><b class="num">${g.fee}%</b><span>от бюджета мероприятия</span></p>${why('agency', g.id)}${go('agency', g.id, 'btn--block agb__go')}</aside><div class="agp__m"><section><h2>Что берёт на себя</h2><dl class="agd">${g.duty.map(([h, d]) => `<div><dt>${ty(esc(h))}</dt><dd>${ty(esc(d))}</dd></div>`).join('')}</dl></section><section><h2>Команда</h2><div class="agk">${g.people.map(face).join('')}</div></section>${g.quote ? quote(...g.quote) : ''}</div></div>`;
  const NEXT = { wedding: 'Следующая свадьба', corp: 'Следующее мероприятие', event: 'Следующий праздник' };
  const story = (g, c) => {
    const L = cases(g), next = L[(L.findIndex((q) => q.n === c.n) + 1) % L.length], ph = c.ph.slice(0, GRID.length), r = GRID[ph.length - 1], shot = (n, cls) => `<button class="${cls}"${EV.caseAt(ph[n])} type="button" data-act="photo" data-v="${n}" aria-label="Фото ${n + 1} из ${ph.length}">${pic(ph[n], 'l')}</button>`; EV.setShots(ph);
    return `<button class="back" type="button" data-act="itUp" data-v="catalog/agency/${g.id}">${icon('i-back')}${esc(g.name)}</button><header class="agt"><h1>${ty(esc(c.t))}</h1><p>${ty(esc([c.where, c.g, c.sum, c.when].join(', ')))}</p></header>${shot(0, 'agh')}<div class="agp agp--c"><div class="agp__m"><p class="agx">${ty(esc(c.did))}</p>${r ? `<div class="agg">${[...r].map((w, n) => shot(n + 1, w === 'w' ? 'is-w' : '')).join('')}</div>` : ''}${quote(c.who, c.said)}</div><aside class="agb">${g.people[c.led] ? face(g.people[c.led]) : ''}${why('agency', g.id)}${go('agency', g.id, 'btn--block agb__go')}</aside></div>${L.length > 1 ? `<section class="agn"><h2>${NEXT[agKind(g)]}</h2>${EV.caseCard(g, next)}</section>` : ''}`;
  };

  /* ---------------- закладки до мероприятия ----------------
     подрядчика выбрали раньше, чем появилось мероприятие: он ждёт здесь и ложится в закладки, как только в подборе есть его раздел */
  const KEY = 'eventarium.marks';
  const marks = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } };
  const save = (L) => { try { localStorage.setItem(KEY, JSON.stringify(L.slice(0, 40))); } catch (e) { /* хранилище закрыто */ } };
  const fits = (k, x) => { const { kind, city, msk } = P(); return does(x).includes(kind) && (x.region ? ['any', msk ? 'msk' : 'city'].includes(x.region) : msk ? x.city !== 'Казань' : k !== 'venue' || x.city === city); };
  /* какие разделы вообще бывают у такого мероприятия, даже если их не просили: у дня рождения, например, нет координатора */
  const parts = () => EV.withBrief({ ...S.brief, need: [], have: [] }, () => ['venue', 'catering', 'decor', 'tech', ...EV.roles().map((r) => r.id)]);
  /* подходит ли подрядчик открытому мероприятию: on — его раздел там есть, add — раздел ещё не просили, пусто — нужно новое мероприятие */
  function mine(k, id) {
    const x = get(k, id); if (!x || !S.opened || !S.b || S.past) return '';
    if (k === 'agency') return EV.agencyList().some((a) => a.id === id) ? 'on' : '';
    if (!parts().includes(k) || !fits(k, x)) return '';
    return EV.need(k) && EV.slot(k) ? (EV.getOf(k, id) ? 'on' : '') : S.sentAt ? '' : 'add';
  }
  /* скрывали раньше, а теперь выбрали сами: он снова виден */
  const keep = (k, id) => { const key = EV.hidKey(k, id); if (EV.hidden(key)) EV.unhide(key); if (k === 'agency') { S.agLike = id; return; } const m = S.b.mine = S.b.mine || {}; m[k] = [...new Set([...(m[k] || []), id])]; EV.reserve(k); };
  /* выбранный в каталоге сразу стоит в смете, если помещается в бюджет и раздел ещё не менял сам человек */
  const stand = (k, id) => {
    const x = EV.slot(k), auto = (S.auto || {})[k]; if (!x || S.sentAt || !auto || x.pick !== auto || !EV.inBudget(k, id)) return false;
    if (x.pick !== id) { EV.put(`${k}/${id}`); S.undo = null; } return EV.slot(k).pick === id;
  };
  const carry = () => {
    const L = marks(), on = L.filter(([k, id]) => mine(k, id) === 'on'); if (!on.length) return; on.forEach(([k, id]) => keep(k, id)); save(L.filter((r) => !on.includes(r)));
    /* из одного раздела в смету встаёт последний выбранный, остальные ждут в закладках */
    const V = on.filter(([k]) => k !== 'agency'), put = []; V.forEach(([k, id]) => { if (!put.includes(k) && stand(k, id)) put.push(k); }); EV.persist(); if (!V.length) return;
    const n = put.length, r = V.length - n, few = (x) => `${x} ${plural(x, ['вариант', 'варианта', 'вариантов'])} из каталога`;
    const t = V.length < 2 ? `${esc(get(...V[0]).name)} в ${n ? 'смете' : 'закладках'}` : !r ? `В смете ${few(n)}` : !n ? `В закладках ${few(r)}` : `Из каталога: ${n} в смете, ${r} в закладках`;
    setTimeout(() => { if (EV.cur() === 'project' && !$('#toasts').firstChild) EV.toast(ty(t)); }, 1200);
  };
  /* агентство, с которого пришли из каталога, стоит в мероприятии первым */
  const list0 = EV.agencyList; EV.agencyList = () => { const L = list0(), a = S.agLike && L.find((x) => x.id === S.agLike); return a ? [a, ...L.filter((x) => x !== a)] : L; };

  /* раздел, где нажали «Подобрать», и разделы выбранных уже отмечены в вопросе «Что нужно подобрать?», как если бы о них написали в запросе. Отмечаем, когда известны тип и город, и один раз: снял человек сам, так и останется */
  const want = (q) => EV.withBrief({ ...EV.defBrief(), type: q.a.type || 'Свадьба', city: q.a.city || null }, () => {
    const K = parts().filter((k) => !(q.a.have || []).includes(k)), was = q.marked || [], uni = (...L) => [...new Set(L)].filter((k) => K.includes(k));
    const L = [q.ask, ...marks().filter(([k, id]) => get(k, id) && fits(k, get(k, id))).map(([k]) => k)].filter((k) => !was.includes(k));
    q.marked = uni(...was, ...L); return uni(...(q.a.need || []), ...L);
  });
  const quiz0 = VIEWS.quiz; VIEWS.quiz = (r, prev) => {
    const q = S.quiz;
    if (r[0] === 'need' && q && !S.opened && !q.edit && (!q.a.need || q.a.needAsk)) { const L = want(q); Object.assign(q.a, { need: L.length ? L : undefined, needAsk: !!L.length }); }
    quiz0(r, prev);
  };

  /* ---------------- действия ---------------- */
  /* агентство — ответ на «Как хотите организовать?», любой другой раздел — на «Что нужно подобрать?» */
  const ask = (q, k) => { if (k !== 'agency') q.ask = k; else if (q.a.how !== 'both') { q.done = q.done && q.a.how === k; q.a.how = k; } };
  const begin = (type, picked, asked) => {
    const q = !S.opened && S.quiz, same = q && !q.edit && (!type || (q.a || {}).type === type), from = EV.hash(), more = picked || asked;
    if (same && asked) ask(q, asked);
    /* выбрали ещё кого-то, а на вопрос уже ответили без его раздела: спрашиваем снова */
    if (same && more) {
      q.marked = (q.marked || []).filter((k) => k !== more); const n = q.a.need || [], L = n.length ? want(q) : n;
      if (L.some((k) => !n.includes(k))) { Object.assign(q.a, { need: L, needAsk: true }); q.done = false; }
    }
    if (same && q.done && S.b) { nav('login'); return; }
    if (same && !q.done) EV.quizOn(); else if (type) EV.quizWith(type); else EV.startQuiz('');
    S.quiz.from = from; if (asked && S.quiz !== q) ask(S.quiz, asked);
  };
  ACT.ctPick = (el) => begin(el.dataset.v === 'Другое' ? 'Мероприятие' : el.dataset.v);
  ACT.ctStart = (el) => begin('', '', el.dataset.v);
  ACT.ctGo = (el) => {
    const [k, id] = el.dataset.v.split('/'), m = mine(k, id);
    if (m === 'on') { keep(k, id); EV.persist(); nav(k === 'agency' ? `agency/${id}` : `item/${k}/${id}`); return; }
    save([[k, id], ...marks().filter((r) => r.join('/') !== `${k}/${id}`)]);
    if (!m) { begin('', k); return; }
    const from = EV.hash(); EV.editBrief('need'); const q = S.quiz; q.from = from; q.a.need = [...new Set([...q.a.need, k])];   // раздел уже отмечен в списке «Что нужно подобрать?»
  };
  let land = null; const tabsTop = () => { const n = $('.ct__l', main); return n ? Math.round(n.getBoundingClientRect().top + scrollY) : 0; };
  ACT.ctSec = (el) => { land = Math.min(scrollY, tabsTop()); nav(el.dataset.v ? `catalog/${el.dataset.v}` : 'catalog'); };
  ACT.ctTeam = () => nav('catalog', { to: '#catalog .rw[data-k="host"]', block: 'start' });
  /* фильтр меняет список сразу, и за открытым окном тоже. id — что нажали: с клавиатуры фокус остаётся рядом */
  const secNow = () => EV.args()[0] || '';
  const redraw = (id) => {
    const k = secNow(); $('.ct__f', main).innerHTML = ribbon(k); $('.ct__r', main).innerHTML = body(k); win(k); wire();
    store(); if (scrollY > tabsTop()) scrollTo(0, tabsTop());
    const n = !$('#mdl .lw') && document.activeElement === document.body && ($(`.lf [data-v="${id}"]`, main) || $('.lf button', main)); if (n) n.focus({ preventScroll: true });
  };
  const press = (id) => { const k = secNow(), g = view(k).G.find((h) => h.o.some((o) => o.id === id)); if (!g) return; const s = g.all ? '' : k, was = cut.on[s] || [], off = g.one ? g.ids : [id]; cut.on[s] = [...was.filter((i) => !off.includes(i)), ...(was.includes(id) ? [] : [id])]; redraw(id); };
  const goCity = (c) => { cut.city = c; redraw('city'); };
  ACT.ctCond = (el) => press(el.dataset.v);
  ACT.ctCity = (el) => goCity(el.dataset.v);
  ACT.ctReset = () => { cut.on[''] = []; cut.on[secNow()] = []; redraw(); };
  ACT.ctMenu = (el) => { const { G, live } = view(secNow()), g = G.find((h) => h.t === el.dataset.v); EV.menu(el, g ? g.o.filter((o) => o.on || live(g, o)).map((o) => ({ t: ty(esc(o.t)), on: o.on, fn: () => press(o.id) })) : CITY.map((c, i) => ({ t: i ? c : 'Москва и Подмосковье', on: c === cut.city, fn: () => goCity(c) }))); };
  ACT.ctSort = (el) => { const k = secNow(), { L } = view(k); EV.menu(el, sorts(L).map((s) => ({ t: SORT[s], on: s === sortOf(k, L), fn: () => { cut.sort[k] = s; redraw(); } })), { right: innerWidth > 760 }); };
  ACT.ctWin = () => { EV.modal('<h2 class="mdl__t">Фильтры</h2><div class="lw"></div>', { cls: 'mdl--w lwin', label: 'Фильтры' }); win(secNow()); };
  /* готовые действия страницы варианта: в каталоге те же фото, отзыв и кейс, но без мероприятия */
  const itGal0 = ACT.itGal; ACT.itGal = (el, e) => { const [k, id] = EV.args(), x = EV.cur() === 'catalog' && get(k, id); if (!x) { itGal0(el, e); return; } EV.setShots(media(k, x)); ACT.photo({ dataset: { v: +el.dataset.v || 0 }, play: !!el.closest('.itg') }); };
  const agCase0 = ACT.agCase; ACT.agCase = (el, e) => (EV.cur() === 'catalog' ? nav(`catalog/agency/${el.dataset.v}`) : agCase0(el, e));
  ['itSaid', 'itSaid1'].forEach((n) => { const f = ACT[n]; ACT[n] = (...a) => { const [k, id] = EV.args(), x = EV.cur() === 'catalog' && get(k, id); return x ? quiet(x, () => f(...a)) : f(...a); }; });
  /* «Назад» с первого вопроса ведёт туда, откуда человек пришёл */
  const qback0 = ACT.qback; ACT.qback = (el, e) => { const q = S.quiz; if (!q || !q.from || EV.hash() !== `quiz/${q.steps[0]}`) { qback0(el, e); return; } if (q.edit) S.quiz = null; nav(q.from, { keep: true }); };

  /* ---------------- каркас: шапка и подвал те же, что на главной ---------------- */
  const top = $('#landing .top').cloneNode(true), main = document.createElement('main'), foot = $('#landing .foot').cloneNode(true); main.className = 'ct__m'; root.append(top, main, foot);
  const rowAt = {}, ends = (s) => { const n = $('.rw__n', s.closest('.rw')), max = s.scrollWidth - s.clientWidth; if (!n) return; const [a, b] = n.children; n.hidden = max < 8; a.disabled = s.scrollLeft < 4; b.disabled = s.scrollLeft > max - 4; };
  const wire = () => { $$('.rw__s', main).forEach((s) => { s.scrollLeft = rowAt[s.dataset.r] || 0; ends(s); }); const on = $('.ctt [aria-current]', main), s = on && on.parentElement; if (s) s.scrollLeft = on.offsetLeft - (s.clientWidth - on.offsetWidth) / 2; EV.fades(); };
  root.addEventListener('scroll', (e) => { const s = e.target; if (s.matches && s.matches('.rw__s')) { rowAt[s.dataset.r] = s.scrollLeft; ends(s); } }, { capture: true, passive: true });
  addEventListener('scroll', () => { const t = !root.hidden && $('.ctt', main); if (t) t.classList.toggle('is-stuck', scrollY > 0 && t.getBoundingClientRect().top <= 0); }, { passive: true });
  addEventListener('resize', () => { if (!root.hidden) $$('.rw__s', main).forEach(ends); });
  /* открыть в новой вкладке: ссылка работает как обычная */
  root.addEventListener('click', (e) => { if ((e.metaKey || e.ctrlKey || e.shiftKey) && e.target.closest('a[href]')) e.stopPropagation(); }, true);

  const head = (on, t) => { const a = $('.nav [data-go="catalog"]', top); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); $('[data-signin]', top).textContent = EV.LANDING.mine(); document.title = `Ивентариум: ${t}`; };
  const lost = () => { head(false, 'такой страницы нет'); main.innerHTML = '<section class="ctl"><h1>Такой страницы нет</h1><div><a class="btn btn--dark btn--lg" href="#" data-home>На главную</a><a class="btn btn--soft btn--lg" href="#catalog" data-go="catalog">В каталог</a></div></section>'; };
  VIEWS.lost = lost;
  VIEWS.catalog = (path, prev) => {
    const a = path.filter(Boolean), [k = '', id, n] = a, y = land, q = S.quiz; land = null;
    /* заглянул в опросник, ответил самое большее на первый вопрос и вернулся: мероприятие, которое было открыто, снова открыто */
    if (prev === 'quiz' && S.authed && S.from && !S.opened && q && !q.done && Object.keys(q.manual).length < 2) EV.swap(S.from);
    const x = id ? get(k, id) : null, c = n !== undefined && k === 'agency' && x ? cases(x).find((w) => String(w.n) === n) : null;
    if ((k && !Object.hasOwn(SEC, k)) || (id !== undefined && !x) || (n !== undefined && !c) || a.length > 3) { lost(); return; }
    if (prev === 'start') { cut = blank(); store(); }
    if (!x) { last = k ? `catalog/${k}` : 'catalog'; head(true, k ? SEC[k][0].toLowerCase() : 'каталог'); main.innerHTML = `${hero(k)}<div class="ct__l">${tabs(k)}<div class="ct__f">${ribbon(k)}</div><div class="ct__r">${body(k)}</div></div>`; }
    else { head(true, x.name); main.innerHTML = `<div class="ct__w">${c ? story(x, c) : k === 'agency' ? `${agency(x)}${others(k, x)}` : vendor(k, x)}</div>${bar(k, x.id)}`; }
    wire(); if (y !== null) queueMicrotask(() => scrollTo(0, y));
  };
  /* каталог стоит вместо главной и кабинета; остальные страницы думают, что человек на главной */
  const PUB = ['catalog', 'lost'], route0 = EV.onRoute;
  EV.onRoute = (v, prev) => {
    const on = PUB.includes(v); html.classList.toggle('in-ct', on); root.hidden = !on;
    if (on) { html.classList.remove('in-quiz'); $('#landing').hidden = $('#quiz').hidden = true; } else main.innerHTML = '';
    route0(on ? 'start' : v, PUB.includes(prev) ? 'start' : prev);
    if (v === 'project') carry();
  };
  EV.OPEN.push(...PUB);
})();
