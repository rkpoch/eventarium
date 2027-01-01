/* Ивентариум: опросник по запросу и вход */
(() => {
  'use strict';
  const { $, $$, esc, ty, num, money, mln, icon, pic, sleep, reduced, S, ACT, VIEWS, nav, MNOM, SEAS, iso, T } = EV;
  const root = $('#quiz'), box = $('#qbox'), foot = $('#qfoot'), bar = $('#qbar'), cnt = $('#qnum');

  /* ---------------- что понятно из текста ---------------- */
  const MRE = '(январ|феврал|март(?!ин)|апрел(?!ев)|ма[йяе](?![а-я])|июн|июл|август|сентябр|октябр|ноябр|декабр)[а-я]*';
  const mIdx = (s) => ['январ', 'феврал', 'март', 'апрел', 'ма', 'июн', 'июл', 'август', 'сентябр', 'октябр', 'ноябр', 'декабр'].findIndex((m) => s.startsWith(m));
  const TYPES = [
    [/корпоратив|новогодн|тимбилд.{0,3}корпор/, 'Корпоратив'], [/свадьб|свадеб|венчан|бракосочет|женимся|выхожу замуж/, 'Свадьба'], [/конференц|форум|саммит|митап|семинар/, 'Конференция'],
    [/день рождени|дня рождени|днюх|юбиле|(?:^|[^а-я])др(?![а-я])/, 'День рождения'], [/тимбилдинг/, 'Тимбилдинг'], [/выпускн/, 'Выпускной'], [/презентац/, 'Презентация'], [/детск\S* праздник/, 'Детский праздник'], [/вечеринк/, 'Вечеринка'],
  ];
  const CITIES = [
    [/москв\S*\s+(?:и|или)\s+(?:московск\S+ )?(?:област|подмосков)/, 'Москва и область'], [/подмосков|московск\S+ област|под москвой|(?:недалеко|неподалеку|рядом|пригород\S*|км|минут\S*|час\S*)\s+(?:от|с)\s+москв/, 'Подмосковье'], [/москв|(?:^|[^а-я])мск(?![а-я])/, 'Москва'],
    [/санкт|петербург|питер|(?:^|[^а-я])спб(?![а-я])/, 'Санкт-Петербург'], [/(?:^|[^а-я])казан[ьию](?![а-я])/, 'Казань'], [/(?:^|[^а-я])сочи(?![а-я])/, 'Сочи'], [/екатеринбург|екб(?![а-я])/, 'Екатеринбург'],
    [/новосибирск/, 'Новосибирск'], [/нижн\S* новгород/, 'Нижний Новгород'], [/краснодар(?!ск)/, 'Краснодар'], [/калининград/, 'Калининград'], [/за город/, 'Подмосковье'],
  ];
  /* остальные города: корень и падеж. «Минское шоссе» и «Рязанский проспект» — это ещё не Минск и не Рязань */
  const END = '[аеиуыьяю]?(?![а-я])', TOWNS = { 'Самара': 'самар', 'Ростов-на-Дону': 'ростов(?:[еау]?[\\s-]+на[\\s-]+дон)?', 'Уфа': 'уф[аеуы]', 'Пермь': 'перм', 'Воронеж': 'воронеж', 'Волгоград': 'волгоград', 'Красноярск': 'красноярск', 'Челябинск': 'челябинск', 'Омск': 'омск', 'Томск': 'томск', 'Тюмень': 'тюмен', 'Ярославль': 'ярославл', 'Тула': 'тул',
    'Тверь': 'твер', 'Калуга': 'калуг', 'Рязань': 'рязан', 'Саратов': 'саратов', 'Суздаль': 'суздал', 'Иркутск': 'иркутск', 'Владивосток': 'владивосток', 'Анапа': 'анап', 'Геленджик': 'геленджик', 'Ялта': 'ялт', 'Севастополь': 'севастопол', 'Минск': 'минск' };
  CITIES.push([new RegExp(`(?:^|[^а-я])(?:(?:химк|мытищ|люберц|апрелевк)[а-я]*|(?:красногорск|одинцово|звенигород|коломн|подольск|балаших|барвих|рублевк)${END})`), 'Подмосковье'], ...Object.entries(TOWNS).map(([c, k]) => [new RegExp(`(?:^|[^а-я])${k}${END}`), c]));
  /* «из Казани», «от Москвы», «до Сочи» — откуда едут гости, а не город праздника */
  const FROM = new RegExp(`(^|[^а-я])(?:из|от|до)\\s+(?:москв|мск|санкт|петербург|питер|спб|казан|сочи|екатеринбург|екб|новосибирск|нижн\\S* новгород|краснодар|калининград|${Object.values(TOWNS).join('|')})[а-я-]*`, 'g');
  const STYLES = [[/прованс/, 'Прованс'], [/классик|классическ|викториан/, 'Классика'], [/лофт/, 'Лофт'], [/премиум|люкс|роскош/, 'Премиум'], [/(?:^|[^а-я])эко(?!ном)|рустик|бохо|природ/, 'Эко']];
  const CONDS = [
    [/церемони|выездн\S* регистрац|регистрац\S* на/, 'Выездная регистрация'], [/ноч[её]вк|переночев|прожива|остаться на ночь|с ночлег/, 'Ночёвка'],
    [/парков/, 'Парковка'], [/метро/, 'Рядом с метро'], [/доступн\S* сред|без ступен|коляс|инвалид|маломобил|пандус/, 'Вход без ступеней'], [/сво\S+ (?:кейтеринг[а-я]*|ед(?:а|у|ы|ой))(?![а-я])/, EV.ANYC],
  ];
  /* «автобусы от метро» — откуда везти гостей, а не условие к площадке */
  const BUS = /(?:автобус|трансфер|развоз|развез|отвез|довез|подвез|забер|забра|встре[тч])(?:(?!недалеко|близко|рядом|минут|пеш)[^,.;])*?(?:от|до|к|у)\s+(?:[а-я]+\s+)?метро/g;
  /* числа словами: «сто двадцать гостей», «полтора миллиона» */
  const WN = { полтора: 1.5, полторы: 1.5, один: 1, два: 2, две: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, двенадцать: 12, пятнадцать: 15, двадцать: 20, тридцать: 30, сорок: 40, пятьдесят: 50, шестьдесят: 60, семьдесят: 70, восемьдесят: 80, девяносто: 90, сто: 100, двести: 200, триста: 300, четыреста: 400, пятьсот: 500, шестьсот: 600, семьсот: 700, восемьсот: 800, девятьсот: 900 };
  const WORDS = `(?:(?:${Object.keys(WN).join('|')})(?![а-я])\\s*)+`, count = (x) => x.trim().split(/\s+/).reduce((n, w) => n + WN[w], 0);
  /* кого считаем гостями, какие слова стоят после суммы и после даты */
  const PPL = '(?:человек|чел(?![а-я])|гост|участник|персон|приглаш|сотрудник|взросл)', MLN = '(?:миллион[а-я]*|млн|лям[а-я]*)', THS = '(?:тыс[а-я]*|тыщ[а-я]*|т\\.?\\s?р(?![а-я])|к(?![а-я]))', MON = '(?:янв|фев|мар|апр|ма[йя]|июн|июл|авг|сен|окт|ноя|дек)';
  const WRE = new RegExp(`([^а-я])(${WORDS})(с половиной\\s+)?(?=${PPL}|дет(?:ей|и)|${MLN}|${THS})`, 'g');
  const AFTER = new RegExp(`((?:^|[^а-я])(?:человек|гостей|гости|персон|нас)\\s+(?:(?:будет|около|примерно|где-то|всего|до|уже|теперь)\\s+)*)(${WORDS})`, 'g');
  const BACK = new RegExp(`(\\d\\s*)?((?:миллион|лям)(?:а|ов)|тысяч|тыщ)\\s+(?:(\\d+(?:[.,]\\d+)?)(?!\\d|[.,]\\d)|(${WORDS}))(?!\\s*(?:${PPL}|${MON}|${THS}))`, 'g');
  const BOTH = new RegExp(`(^|[^а-я\\d.,])(?:(\\d+(?:[.,]\\d+)?)\\s*)?${MLN}\\.?\\s+(?:и\\s+)?(?:(\\d{1,3})\\s*${THS}|(\\d{3}(?!\\d)|${WORDS})(?!\\s*(?:${PPL}|${MON}|${THS})))`, 'g');
  const digits = (t) => t.replace(/(^|[^а-я])пол[-\s]?(?=миллиона|ляма)/g, '$1 0.5 ').replace(/(^|[^а-я])пар[ауы]\s+(?=миллион|лям|тысяч)/g, (m, a) => `${a}2 `)
    .replace(WRE, (m, a, n, h) => `${a}${count(n) + (h ? 0.5 : 0)} `).replace(/(\d+)\s+с половиной\s+(?=миллион|млн|лям|тыс)/g, '$1.5 ')
    /* «человек пятьдесят», «миллиона полтора», «тысяч 800»: число стоит после слова */
    .replace(AFTER, (m, a, n) => (count(n) < 10 ? m : `${a}${count(n)} `)).replace(BACK, (m, d, u, n, w) => (d ? m : `${n || count(w)} ${u} `))
    /* «миллион двести тысяч», «2 млн 300 тыс», «миллион восемьсот»: это одна сумма */
    .replace(BOTH, (m, a, n, k, w) => { const x = k ? +k : +w || count(w); return !k && (x < 100 || x % 50) ? m : `${a}${+((n ? parseFloat(n.replace(',', '.')) : 1) + x / 1000).toFixed(3)} млн `; })
    .replace(/(\d\s*|[а-я])?((?:миллион|лям)а?)(?![а-я])/g, (m, d, u) => (d ? m : `1 ${u}`));
  const toN = (a, u) => { const v = parseFloat(a.replace(/[\s\u00A0]|\.(?=\d{3}(?:\D|$))/g, '').replace(',', '.')); return Math.round(/^(?:м|л)/.test(u || '') ? v * 1e6 : /^(т|к)/.test(u || '') ? v * 1e3 : v); };
  /* «добавим 200 тысяч», «увеличить бюджет на 200 тысяч», «на 100 тысяч дешевле» — это разница, а не бюджет */
  const PER = '(?:на|за|с)\\s+(?:одного\\s+)?(?:гост|человек|персон)', CASH = `(\\d[\\d\\s\\u00A0]*(?:[.,]\\d+)?)\\s*(${MLN}|${THS}|(?=₽|руб))(?:\\s*(?:₽|руб[а-я.]*))?(?:\\s*${PER}[а-я]*)?`, LESS = /сэконом|скин|сбав|минус|уменьш|сниз|сократ|урез|меньше|дешевле/;
  const GAP = new RegExp(`(?:^|[^а-я])(?:(?:(?:добав|прибав|накин|докин|доплат|сэконом|скин|сбав)[а-я]*|плюс|минус|еще)(?:\\s+(?:[кв]\\s+бюджет[а-я]*|еще|до|по|где-то|около|примерно))*|(?:увелич|подня|подним|повыс|расшир|уменьш|сниз|сократ|урез)[а-я]*(?:\\s+[а-я]+){0,3}?\\s+на|(?:больше|меньше|дешевле|дороже)(?:\\s+[а-я]+)?\\s+на)\\s+${CASH}|[^а-я]на\\s+${CASH}\\s*(?:больше|меньше|дешевле|дороже)`, 'g');
  const gapOf = (t) => { let by = 0; const rest = t.replace(GAP, (m, a, u, b, v) => { by += (LESS.test(m) ? -1 : 1) * toN(a || b, u || v) * (new RegExp(PER).test(m) ? S.brief.guests || 1 : 1); return ' '; }); return { by, rest }; };
  /* что подобрать. «Подобрать площадку и фотографа» — уже ответ; «нужен живой огонь и фотограф» — только подсказка, вопрос остаётся */
  const WHAT = [
    ['venue', /площадк|(?:^|[^а-я])зал(?!\S*\s+(?:на случай|от дождя))(?:а|ы|ов)?(?![а-я])|мест[оа]\s+(?:для|под)|ресторан|усадьб/], ['catering', /кейтеринг|(?:^|[^а-я])ед[ау](?![а-я])|меню|повар/], ['host', /ведущ/], ['photo', /фотограф/], ['video', /видео/],
    ['music', /дидже[йяюе]|(?:^|[^а-я])dj|музык|кавер/], ['decor', /декор|оформлен|флорист|цвет[ыов]|концепц/], ['coord', /координатор|организатор/], ['tech', /(?:^|[^а-я])(?:свет|звук)(?![а-я])|техник/], ['agency', /агентств|под ключ/],
  ];
  const named = (s) => WHAT.filter(([, re]) => re.test(s)).map((x) => x[0]);
  /* «кейтеринг не нужен», «без фотографа», «ведущего не надо, диджея тоже»: этого не ищем */
  const NEG = /(?:^|[^а-я])не\s+(?:нуж[а-я]*|надо|треб[а-я]*|ищ[а-я]*)(?![а-я])/, parts = (t) => t.match(/.+?(?:[.,](?!\d)|[;!?\n]| но(?= )| а(?= )| и(?= не )|$)/g) || [];
  /* «бюджет до 1,5 млн», «уложиться в миллион» — сумма за всё; «площадка до 300 тысяч», «бюджет на фотографа 50 тысяч» — цена одной услуги */
  const SUMS = new RegExp(`${CASH}|\\d\\s*${PER}|\\d{1,3}(?:[ .\\u00A0]\\d{3})+(?!\\d)|\\d{5,}`), WHOLE = /бюджет|улож|влож|впиш|всего|итог|общ|смет/;
  const forAll = (c) => WHOLE.test(c.replace(/бюджет[а-я]*\s+(?:на|для)\s+([а-я]+)/g, (m, w) => (named(` ${w} `).length ? '' : m)));
  const sumsIn = (t) => parts(t).filter((c) => SUMS.test(c));
  const needless = (t) => { let no = false; const L = parts(t).filter((c) => (no = NEG.test(c) || (no && /тоже|также/.test(c)))).flatMap(named); [...t.matchAll(/(?:^|[^а-я])без\s+(\S+(?:\s+и\s+\S+)?)/g)].forEach((m) => L.push(...named(` ${m[1]} `))); return L; };
  function asked(raw) {
    const t = parts(raw).filter((c) => !NEG.test(c)).join('');
    /* «только фотограф» — ответ без уточнений; «Фотограф на корпоратив» — отмечаем фотографа, но спрашиваем */
    const only = t.match(/(?:^|[^а-я])только(?!\s+(?:не|без|на|в|во|с|со|из|по|до|для|при|у|если|когда|чтобы)(?![а-я]))(\s[^.!?,;]*)/), one = only ? named(only[1]) : [];
    if (one.length) return { ids: one, ask: false };
    const m = t.match(/(подобра|подбер|(?:^|[^а-я])ищ[уе]|найти|найд[иеу]|нужн|нужен|требу)[а-я]*([^.!?]*)/); if (!m) { const ids = named(` ${t.trim().split(/\s+/)[0]}`); return ids.length ? { ids, ask: true } : null; }
    const all = /(?:^|[^а-я])все(?![а-я])/.test(m[2]), ids = named(m[2]);
    if (/специалист|подрядчик/.test(m[2])) ids.push(...['host', 'photo', 'video', 'music', 'decor', 'coord'].filter((x) => !ids.includes(x)));
    return all ? { ids: [], ask: false } : ids.length ? { ids, ask: /^(?:нужн|нужен|требу)/.test(m[1]) && !/подобра|найти/.test(m[2]) } : null;
  }
  /* «ресторан уже забронировали», «ведущий есть»: это не ищем, но переспросим одним экраном. «Площадка есть, нужны ведущий и диджей» — названо всё, не спрашиваем */
  const GOT = /(?:^|[^а-я])(?:есть|сво(?:й|я|е|и|им|его|их|ими|ем|ей)|нашл[аи]|наш[её]л|забронир[а-я]*|бронь|выбрал[аи]?|договорил[а-я]*|заказал[аи]?|определил[а-я]* с|сняли|взяли)(?![а-я])/, NOTYET = /(?:^|[^а-я])(?:не|нет|нужн[а-я]*|нужен|ищ[а-я]*|найти|подобра[а-я]*|подбер[а-я]*|где|чтобы|котор[а-я]*|хо[тч][а-я]*)(?![а-я])/;
  /* «есть всё, кроме фотографа»: ищем только его */
  const lack = (t) => { const m = t.match(/([^.;!?]{0,60}?(?:^|[^а-я])все[а-я]{0,2}(?![а-я])[^.;!?]{0,26}?)кроме([^.;!?]*)/); return m && GOT.test(m[1]) && !NOTYET.test(m[1]) ? named(m[2]).filter((x) => x !== 'agency') : []; };
  const owned = (t) => {
    if (lack(t).length) return [];
    const L = t.split(/[.,;!?\n]| но | а (?!-)/).filter((c) => GOT.test(c) && !NOTYET.test(c)).flatMap(named), ex = t.match(/(?:^|[^а-я])все[^.,;]{0,24},?\s*кроме([^.;!?]*)/); if (ex) L.push(...named(ex[1])); L.push(...needless(t));
    return [...new Set(L)].filter((x) => x !== 'agency' && x !== 'tech');
  };
  /* как организуем. «Без агентства, сами» и «через агентство», «свадьба под ключ» — уже ответ; названо и то и другое — покажем оба.
     «Мы агентство», «юбилей агентства», «декор под ключ», «гости доберутся сами» — не про это, вопрос остаётся */
  const W = '[^\\s.,;!?]', ME = 'сам(?:а|и|им|остоятельно)?(?![а-я])', RUN = '(?:организ|провод|прове[дс]|устро|устра|планир)[а-я]*', THIS = '(?:\\s+(?:все|ее|его|это|день|рождения|(?:свадьб|праздник|мероприят|корпоратив|юбиле|вечеринк|выпускн|конференц|торжеств)[а-я]*))*';
  const WE = new RegExp(`(?:^|[^а-я])(?:мы|наше)\\s+(?:${W}*(?:ое|ент|nt)\\s+)?${W}*агентств`);
  const NOAG = new RegExp(`(?:^|[^а-я])без\\s+(?:${W}+\\s+)?${W}*(?:агентств|посредник)[а-я]*|(?:^|[^а-я])не\\s+(?:через|нуж[а-я]*|надо|хо[тч][а-я]*|ищ[а-я]*)\\s+(?:(?:через|с)\\s+)?${W}*агентств[а-я]*|агентств[а-я]*\\s+(?:(?:нам|мне)\\s+)?не\\s+(?:нуж|над|хо[тч]|ищ)[а-я]*`, 'g');
  const SOLO = new RegExp(`${RUN}${THIS}\\s+${ME}|(?:^|[^а-я])${ME}(?:\\s+(?:все|ее|его|это|будем|буду|хо[тч][а-я]*))*\\s+${RUN}|(?:^|[^а-я])все(?:\\s+(?:будем|буду|хо[тч][а-я]*|с?дела[а-я]*))*\\s+${ME}|(?:^|[^а-я])хо[тч][а-я]*\\s+${ME}\\s*(?:[.,;!?]|$)|(?:^|[.,;!?])\\s*${ME}\\s*(?:[.,;!]|$)|своими силами`);
  const BYAG = new RegExp(`(?:^|[^а-я])(?:(?:через|помощью)\\s+(?:${W}+\\s+)?|с\\s+)${W}*агентств|(?:довер|отда|поруч)[а-я]*\\s+(?:${W}+\\s+){0,3}${W}*агентств|(?:^|[^а-я])(?:ищ|найти|найд|нуж|подобра|подбер|хо[тч]|посовет|порекоменд|предлож|выбра|наня)[а-я]*\\s+(?:${W}+\\s+){0,3}${W}*агентство(?![а-я])|(?:чтобы|пусть)\\s[^.;!?]{0,40}агентство(?![а-я])`);
  const EITHER = new RegExp(`(?:^|[^а-я])(?:ли|или)\\s+(?:(?:через|с|нам|мне)\\s+)?${W}*агентств|агентств[а-я]*\\s+или(?![а-я])`);
  const turnkey = (t) => [...t.matchAll(/(\S*)\s+под ключ(?![а-я])/g)].some((m) => named(` ${m[1]}`).every((k) => k === 'agency' || k === 'coord'));
  function wayOf(t) {
    if (WE.test(t)) return undefined;
    const r = t.replace(NOAG, ' '), me = r !== t || SOLO.test(r), ag = BYAG.test(r) || turnkey(r);
    return EITHER.test(r) || (me && ag) ? 'both' : ag ? 'agency' : me ? 'self' : undefined;
  }
  const norm = (text) => digits(' ' + String(text || '').toLowerCase().replace(/ё/g, 'е') + ' ');
  function read(text) {
    const t = norm(text), f = {};
    let m;
    for (const [re, v] of TYPES) if (re.test(t)) { f.type = v; break; }
    const tc = t.replace(FROM, '$1 ');
    for (const [re, v] of CITIES) if (re.test(re === CITIES[1][0] ? t.replace(/из подмосков\S*/, ' ') : tc)) { f.city = v; break; }
    /* «10 детей и 50 взрослых» складываем; из «50–60» берём верхнее: места и еды должно хватить всем */
    if ((m = t.match(/(\d{1,4})\s*взросл[а-я]*[^.\d]{0,14}?(\d{1,3})\s*(?:дет|реб)/) || t.match(/(\d{1,3})\s*(?:дет(?:ей|и)|реб[а-я]*)[^.\d]{0,14}?(\d{1,4})\s*(?:взросл|родител)/))) f.guests = +m[1] + +m[2];
    else if ((m = t.match(new RegExp(`(\\d{1,4})\\s*(?:[-–—]|до)\\s*(\\d{1,4})\\s*${PPL}`)))) f.guests = +m[2];
    else if ((m = t.match(new RegExp(`(\\d{1,4})\\s*\\+?\\s*${PPL}`)))) f.guests = +m[1];
    else if ((m = t.match(new RegExp(`(?:гостей|гости|человек|нас|приглашенных)\\s*(?:[:=–—-]|(?:теперь|уже|будет|станет|придет|получится|всего|около|примерно|где-то)(?=\\s))?\\s*(?:(?:уже|всего|около|примерно|где-то|до)\\s+)?(?:\\d{1,4}\\s*[-–—]\\s*)?(\\d{2,4}|\\d(?!\\s*[а-я]))(?!\\d|\\.\\d|\\s*(?:${MLN}|${THS}|руб|₽|${MON}|км|час))`)))) f.guests = +m[1];
    /* «свадьба на 80», но не «на 2 дня», «на 17-е», «на 17/07», «юбилей на 30 лет» */
    else if ((m = t.match(new RegExp(`(?:свадьб|корпоратив|рождени|юбиле|праздник|мероприят|вечеринк|банкет|фуршет|конференц|выпускн|тимбилдинг)\\S*\\s+(?:на|до)\\s+(?:\\d{1,3}\\s*[-–—]\\s*)?(\\d{1,3})(?!\\d|[./]\\d|\\s*(?:[-–—]\\s*\\d|-?\\s*(?:го|е|ое)(?![а-я])|${MLN}|${THS}|т\\.|руб|₽|${MON}|д(?:ень|н)|сут|час|лет|год|числ))`)))) f.guests = +m[1];
    /* когда */
    const now = T, yr = (t.match(/(20[2-3]\d)/) || [])[1] || (/(?:следующ|будущ)[а-я]*\s+год/.test(t) && now.getFullYear() + 1);
    const near = (mo, d) => { let y = now.getFullYear(); if (new Date(y, mo, d || 15) <= now) y++; return y; };
    if ((m = t.match(/(?:^|[^\d.,])(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?(?!\d)(?!\s*(?:(?:[-–—]|до)\s*\d+(?:[.,]\d+)?\s*)?(?:млн|миллион|лям|тыс|тыщ|т\.|т\s?р(?![а-я])|к(?![а-я])|₽|руб|час|метр|м(?![а-я])|км))/)) && +m[2] >= 1 && +m[2] <= 12 && +m[1] <= 31) { const y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : near(+m[2] - 1, +m[1]); f.dateMode = 'date'; f.date = iso(y, +m[2] - 1, +m[1]); }
    /* «17-го июля», «17–18 июля», «с 17 по 18 июля»: берём первый день */
    else if ((m = t.match(new RegExp('(?:^|\\D)([12]?\\d|3[01])(?:\\s*(?:[-–—]|и|или|по)\\s*(?:[12]?\\d|3[01]))?(?:\\s*-?\\s*(?:го|е|ое)(?![а-я]))?\\s*' + MRE)))) { const mo = mIdx(m[2]); f.dateMode = 'date'; f.date = iso(yr ? +yr : near(mo, +m[1]), mo, +m[1]); }
    else if ((m = t.match(new RegExp('(?:^|[^а-я])' + MRE)))) { const mo = mIdx(m[1]); f.dateMode = 'month'; f.month = mo; f.year = yr ? +yr : near(mo); }
    else if ((m = t.match(/(летом|лето(?![а-я])|зим(?:ой|а|у)(?![а-я])|весн(?:ой|а|у)(?![а-я])|осенью|осень(?![а-я])|(?:летн|зимн|весенн|осенн)[а-я]*(?=\s+(?:свадьб|корпоратив|праздник|мероприят|вечеринк|банкет|день рожд)))/))) {
      const s = { л: 'summer', з: 'winter', в: 'spring', о: 'autumn' }[m[1][0]]; f.dateMode = 'season'; f.season = s; f.year = yr ? +yr : near(Math.max(...SEAS[s].m.filter((x) => x < 11)));
    } else if (/нов(?:ый|ого|ым) год/.test(t)) { f.dateMode = 'month'; f.month = 11; f.year = yr ? +yr : near(11); }
    else if (/не (?:определил|решил|зна[ею]|выбрал|назнач)\S*[^.,;]{0,18}(?:дат|когда)|дат\S*[^.,;]{0,14}(?:открыт|не ?(?:определ|выбра|реш|важн|извест|зна|назнач))|без дат|когда[^.,;]{0,12}не (?:зна|реш|определ)/.test(t)) f.dateMode = 'none';
    if (f.dateMode === 'date' && new Date(f.date + 'T00:00') <= now) { const d = new Date(f.date + 'T00:00'); f.date = iso(near(d.getMonth(), d.getDate()), d.getMonth(), d.getDate()); }
    /* бюджет */
    const left = gapOf(t).rest, sums = sumsIn(left), cash = (sums.length > 1 && sums.find(forAll)) || left;
    const SUM = `(\\d[\\d\\s\\u00A0]*(?:[.,]\\d+)?)\\s*(${MLN}|${THS})?`, BIG = '(\\d{1,3}(?:[ .\\u00A0]\\d{3})+(?!\\d)|\\d{5,})';
    if ((m = cash.match(new RegExp(`${SUM}\\.?\\s*(?:₽|руб\\S*|р(?![а-я]))?\\s*${PER}`)) || cash.match(new RegExp(`(?:^|[^а-я])на\\s+(?:одного\\s+)?(?:гостя|человека|персону)\\s*(?:[:=–—-]\\s*)?(?:(?:до|по|около|примерно|где-то)\\s+)?${SUM}`)))) { const v = toN(m[1], m[2]); if (v >= 1000) { f.bmode = 'guest'; f.budget = v; } }
    if (!f.bmode) {
      if ((m = cash.match(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*(${MLN}|${THS})`)))) { const v = toN(m[1], m[2]); if (v >= 30000) { f.bmode = 'total'; f.budget = v; } }
      else if ((m = cash.match(new RegExp(`${BIG}(?:\\s*(?:₽|руб[а-я.]*)?\\s*(?:[-–—]|до)\\s*${BIG})?`)))) { const v = toN(m[2] || m[1]); if (v >= 30000 && v <= 1e8) { f.bmode = 'total'; f.budget = v; } }
      else if (/без\s+(?:бюджет|ограничени)|нет бюджета|бюджет[а-я]*[^.,;]{0,14}[^а-я](?:не|нет)(?![а-я])|сколько\s+(?:это\s+)?(?:будет\s+)?(?:стоит|стоить|обойд)|посчитать\s+(?:стоимост|смет)|рассчитать/.test(t)) { f.bmode = 'none'; f.budget = null; }
    }
    /* пожелания */
    const st = STYLES.filter(([re]) => re.test(t)).map(([, v]) => v); if (st.length) f.styles = st;
    const cd = CONDS.filter(([re, v]) => re.test(v === 'Рядом с метро' ? t.replace(BUS, ' ') : t)).map(([, v]) => v); if (cd.length) f.conds = cd;
    const ft = [/банкет(?!н)/.test(t) && 'Банкет', /фуршет/.test(t) && 'Фуршет'].filter(Boolean); if (ft.length) f.format = ft.length > 1 ? 'Банкет и фуршет' : ft[0];
    /* агентство — ответ на другой вопрос; просят только его — значит, нужно всё */
    const nd = asked(t), ids = nd && nd.ids.filter((x) => x !== 'agency'); if (nd && (ids.length || !nd.ids.length || wayOf(t) === 'agency')) { f.need = ids; f.needAsk = nd.ask && ids.length > 0; }
    const lk = lack(t); if (lk.length) { f.need = lk; delete f.needAsk; }
    const hv = owned(t); if (hv.length) { f.have = hv; if (f.need && f.need.length) { f.need = f.need.filter((x) => !hv.includes(x)); delete f.needAsk; if (!f.need.length) delete f.need; } }
    if (/усадьб|загородн/.test(t)) f.place = 'Загородная усадьба'; else if (/террас|веранд/.test(t)) f.place = 'Терраса или веранда'; else if (/ресторан/.test(t)) f.place = 'Ресторан'; else if (/банкетн\S* зал/.test(t)) f.place = 'Банкетный зал'; else if (/лофт/.test(t)) f.place = 'Лофт';
    if (hv.includes('venue')) delete f.place;
    return f;
  }


  /* ---------------- ответы ---------------- */
  const has = (a, k) => a[k] !== undefined;
  const wed = (a) => (a.type || 'Свадьба') === 'Свадьба';
  const wants = (a, ...ids) => { const n = a.need || [], h = a.have || []; return ids.some((i) => !h.includes(i) && (!n.length || n.includes(i))); };
  /* подсказка в пожеланиях о том, что ищем: диджею, фотографу и конференции детский стол ни к чему */
  const EG = { Корпоратив: 'награждение и фотозона', Конференция: 'запись докладов', Тимбилдинг: 'командные игры' };
  const eg = (a) => EG[a.type] || (wants(a, 'venue', 'catering', 'decor') ? 'детский стол и салют' : wants(a, 'host', 'music') ? 'танцы вместо конкурсов' : wants(a, 'photo', 'video') ? 'побольше живых кадров' : 'часть гостей с детьми');
  /* бюджета не хватит и на одного подрядчика: такой вопрос задаём ещё раз */
  const sumOf = (a) => (a.bmode === 'guest' ? a.budget * (a.guests || 60) : a.budget);
  const less = (a, k) => has(a, 'bmode') && a.bmode !== 'none' && sumOf(a) < range(a)[k], low = (a) => less(a, 'min');
  const NEED = {
    type: (a) => !has(a, 'type'), where: (a) => !has(a, 'city'), guests: (a) => !has(a, 'guests'), when: (a) => !has(a, 'dateMode'), need: (a) => !has(a, 'need') || a.needAsk, how: (a) => !has(a, 'how'),
    look: (a) => !has(a, 'look'), budget: (a) => !has(a, 'bmode') || low(a), wish: (a) => !((a.conds || []).length || a.place || a.format),
  };
  /* отмеченное из текста человек ещё не подтвердил: до ответа считаем, что нужно всё, и счётчик «N из M» потом не растёт */
  const whole = (a) => (a.needAsk ? { ...a, need: [] } : a);
  /* цена одной услуги становится бюджетом, только если больше ничего не нужно; иначе о бюджете спрашиваем */
  const paid = (a) => (a.part && !has(a, 'bmode') && !needList(a).some(([x]) => !a.part.ids.includes(x) && wants(whole(a), x)) ? { ...a, ...a.part.sum } : a);
  const ORDER = ['type', 'where', 'guests', 'when', 'need', 'how', 'budget', 'look', 'wish'];
  /* вопрос ещё без ответа */
  const open = (k, a) => !STEP[k].ok(a) || (k === 'need' && !!a.needAsk);
  /* о способе спрашиваем, когда агентства вообще показываем. Эстетику — всегда, при любом бюджете: подбор ищет похожее среди того, что по карману.
     Её нет, только когда нужны одни ведущий, музыка, координатор, еда или звук: там картинки ни на что не влияют */
  /* «нужен только фотограф»: число гостей и условия зала ни при чём */
  const solo = (a) => EV.crewOnly(whole(a));
  const FIT = {
    need: (a) => needList(a).length > 1, how: (a) => EV.agencyOn(whole(a)), budget: (a) => paid(a) === a || low(paid(a)),
    guests: (a) => !solo(a), wish: (a) => !solo(a),
    look: (a) => a.how === 'agency' || (!has(a, 'how') && FIT.how(a)) || wants(whole(a), 'venue', 'decor', ...(wed(a) ? ['photo', 'video'] : [])),
  };
  const Q = () => S.quiz;
  function toBrief(a) {
    const g = a.guests || 60;
    return Object.assign(EV.defBrief(), {
      type: a.type || 'Свадьба', text: Q() ? Q().text : '', city: a.city === undefined ? null : a.city, place: (a.have || []).includes('venue') ? null : a.place || null, guests: g, guestsKnown: !!a.guests,
      dateMode: a.dateMode || 'none', date: a.date || null, month: a.month === undefined ? null : a.month, year: a.year || null, season: a.season || null, have: a.have || [], need: a.need || [], how: a.how || null, look: a.look || [],
      bmode: a.bmode || 'none', budget: a.budget || null, styles: a.styles || [], format: a.format || (wed(a) || a.type === 'День рождения' ? 'Банкет' : 'Фуршет'), conds: a.conds || [], wishes: a.wish ? [a.wish] : [],
    });
  }
  /* в открытом проекте разница меняет нынешний бюджет («на 100 тысяч дешевле» — нынешний итог), а цена одного подрядчика или услуги его не трогает */
  const ONE = /депозит|залог|предоплат|аренд|сервисн|сбор(?![а-я])|фейерверк|салют|торт/;
  /* «ведущий не дороже 30 тысяч», «фотографа подешевле, до 40 тысяч»: предел цены одного подрядчика */
  const UPTO = new RegExp(`(?:^|[^а-я])(?:до|не\\s+(?:дороже|больше|выше|более)|дешевле|меньше|максимум|макс|в\\s+пределах|за|около|бюджет[а-я]*(?:\\s+(?:на|для)\\s+[а-я]+)?)\\s+(?:чем\\s+)?(?:до\\s+)?(\\d[\\d\\s\\u00A0]*(?:[.,]\\d+)?)\\s*(${MLN}|${THS})?\\.?\\s*(₽|руб[а-я.]*|р(?![а-я]))?(\\s*${PER})?`);
  EV.capOf = (text) => {
    const c = parts(norm(text)).find((x) => UPTO.test(x)); if (!c) return null;
    const m = UPTO.exec(c), v = toN(m[1], m[2]); return v >= (m[4] ? 300 : m[2] || m[3] ? 1000 : 3000) ? { v, per: !!m[4], all: forAll(c) } : null;
  };
  /* сумма бывает отдельно от услуги, сразу после неё: «поставь фотографа, до 40 тысяч» */
  const priceOf = (t) => {
    const P = parts(t), L = P.filter((c) => SUMS.test(c)), one = named(t).length === 1; if (L.some(forAll)) return false;
    return L.some((c) => named(c).length || ONE.test(c) || (one && UPTO.test(c) && P.indexOf(c) > 0 && named(P[P.indexOf(c) - 1]).length > 0));
  };
  EV.read = (text) => {
    const t = norm(text), f = read(text), { by } = gapOf(t), was = by < 0 && S.b && !/бюджет/.test(t) ? EV.est().work : EV.budgetOf();
    if (f.budget && (S.brief.need || []).length !== 1 && priceOf(t)) { delete f.bmode; delete f.budget; }
    if (!f.bmode && by && was) { f.bmode = 'total'; f.budget = Math.max(EV.budgetSteps().min, was + by); }
    return f;
  };
  EV.wayOf = (text) => wayOf(norm(text));
  /* «25 друзей», «20 детей» в самом запросе — это гости; в чате так говорят и о части гостей, там не трогаем */
  const crowd = (t, type) => { const m = t.match(new RegExp(`(\\d{1,3})\\s*(?:друз|подруг|коллег|родственник|родных${/Свадьба|Корпоратив/.test(type) ? '' : '|дет(?:ей|и)|ребят'})`)); return m && +m[1] > 4 ? { guests: +m[1] } : null; };
  /* «хотим фуршет и диджея», «свадьба с ведущим»: названных отмечаем, вопрос остаётся. «В ресторане» — это где, а не кого искать */
  const hinted = (t, f) => {
    const no = [...(f.have || []), 'agency'], L = named(parts(t).filter((c) => !NEG.test(c)).join('').replace(/(^|[^а-я])(?:в|во|на)\s+(?:[а-я]+(?:ом|ой|ем|ей|ых|их)\s+)?[а-я]+/g, '$1'));
    const ids = new Set([...(f.need || []), ...L].filter((x) => !no.includes(x))); if (ids.size && f.format && !no.includes('catering')) ids.add('catering');
    return [...ids];
  };
  /* запрос изменили: прежний ответ о наборе остаётся, в нём меняется только то, что дописали или стёрли */
  const needOf = (t, f, old) => {
    if (f.need && !f.needAsk) return null;
    const now = hinted(t, f), had = old && old.editing && (old.manual.need || old.a.needAsk) ? old.a.need : null;
    if (!had) return { need: now.length ? now : undefined, needAsk: !!now.length };
    const was = hinted(norm(old.text), read(old.text)), more = now.filter((x) => !was.includes(x)), gone = was.filter((x) => !now.includes(x));
    /* отвечено «всё» или о наборе в запросе ничего не поменялось */
    if (!old.a.needAsk && (!had.length || !(more.length + gone.length))) return { need: had, needAsk: false };
    const need = [...new Set([...had.filter((x) => !gone.includes(x)), ...more])];
    return { need: need.length ? need : undefined, needAsk: !!need.length };
  };
  /* цену одной услуги держим отдельно от бюджета: «площадка до 300 тысяч», «фотограф на свадьбу до 50 тысяч». «Свадьба с ведущим до миллиона» — это бюджет свадьбы */
  const partOf = (t, f) => {
    const own = (x) => !TYPES.some(([re]) => re.test(x.replace(/(^|[^а-я])(?:на|для|под)\s+[а-я]+/g, '$1')));
    const L = f.budget ? sumsIn(t) : [], c = !L.some(forAll) && L.find((x) => named(x).length && own(x)), ids = named(c || '').filter((x) => x !== 'agency');
    if (ids.length) { f.part = { ids, sum: { bmode: f.bmode, budget: f.budget } }; delete f.bmode; delete f.budget; }
    return f;
  };
  EV.startQuiz = (text) => {
    /* новый запрос с главной: ничего из открытого мероприятия в него не попадает. Начатый и брошенный опросник остаётся как есть */
    if (S.opened || !S.quiz) EV.startNew();
    const old = S.quiz;
    /* тот же запрос ещё раз: возвращаемся туда, где человек остановился */
    if (old && !old.edit && old.text === text) { old.editing = false; if (!old.done && steps().length) { EV.quizOn(); return; } if (old.done && S.b && !S.opened) { nav('login'); return; } }
    const keep = old && old.editing ? old.manual : {}, t = norm(text), got = partOf(t, read(text)), way = wayOf(t), a = Object.assign({}, keep, !got.guests && crowd(t, got.type), got, needOf(t, got, old), way && { how: way });
    S.quiz = { text, a, manual: keep, steps: ORDER.filter((k) => NEED[k](a)), editing: false };
    const L = steps(); if (L.length) nav('quiz/' + L[0]); else finish();
  };
  /* первый ответ дан ещё в каталоге: опросник сразу со второго вопроса */
  EV.quizWith = (type) => { if (S.opened || !S.quiz) EV.startNew(); S.quiz = { text: '', a: { type }, manual: { type }, steps: ORDER.slice(), editing: false }; nav('quiz/' + steps()[1]); };
  EV.quizOn = () => { const L = steps(), a = Q().a; nav('quiz/' + (L.find((k) => open(k, a)) || L[L.length - 1])); };
  /* один вопрос из кабинета: ответ пересчитывает проект, остальное не трогаем */
  EV.editBrief = (k, back = 'project') => {
    const b = S.brief, a = { type: b.type, city: b.city, place: b.place, dateMode: b.dateMode, date: b.date, month: b.month, year: b.year, season: b.season, bmode: b.bmode, budget: b.budget, styles: [...b.styles], conds: [...b.conds], format: b.format, have: [...(b.have || [])], need: [...(b.need || [])], how: k === 'how' ? EV.howOf(b) : b.how, look: [...(b.look || [])], wish: (b.wishes || [])[0] || '' };
    a.guests = b.guestsKnown ? b.guests : 0;
    S.quiz = { text: b.text, a, manual: {}, steps: [k], editing: false, edit: true, back };
    /* о ком сказали «уже есть», тот в списке просто не отмечен: вернуть его можно здесь же */
    if (k === 'need' && a.have.length && !a.need.length) a.need = needList(a).map(([x]) => x).filter((x) => !a.have.includes(x));
    nav('quiz/' + k);
  };
  /* бюджет спросили вслед за другой правкой: говорим почему, иначе непонятно, при чём он тут */
  const whyAsk = ({ a, steps: [k] }) => {
    const on = k === 'guests' ? 'на ' + EV.guestsTxt(a.guests || 60).replace(/гость$/, 'гостя') : k === 'when' && has(a, 'dateMode') && a.dateMode !== 'none' ? (a.dateMode === 'date' ? 'на ' : '') + EV.whenPrep(a) : k === 'where' && a.city ? EV.cityInfo(a.city).prep : '';
    return cap(`${on} прежней суммы ${low(a) ? 'не хватит' : 'хватит не на всё'}`.trim());
  };
  function finish() {
    const q = Q();
    if (q.edit) {
      /* как организуют: меняется место агентств, а подбор — только если вместе с работой агентства он уже не помещается в бюджет */
      if (q.steps[0] === 'how') {
        const to = q.back; EV.snap(); S.undo = JSON.stringify({ ...JSON.parse(S.undo), way: 1 }); S.quiz = null;
        const L = EV.setWay(q.a.how); if (L.length) EV.say(L);
        nav(to); return;
      }
      /* гостей стало больше, и на всё прежней суммы уже мало: сразу спрашиваем бюджет */
      if (!q.steps.includes('budget') && (low(q.a) || (less(q.a, 'full') && !EV.waits().length))) { q.why = whyAsk(q); q.steps.push('budget'); nav('quiz/budget'); return; }
      const from = EV.total(), old = S.brief, a = q.a; EV.snap();
      /* отметили в списке — значит, ищем, даже если раньше говорили «уже есть»; отмечено всё — это и есть «всё» */
      if (q.steps.includes('need')) { const n = a.need || []; a.have = n.length ? a.have.filter((x) => !n.includes(x)) : []; if (needList(a).every(([x]) => n.includes(x) || a.have.includes(x))) a.need = []; }
      Object.assign(S.brief, toBrief(a), { text: old.text, wishes: [...(a.wish ? [a.wish] : []), ...(old.wishes || []).slice(1)] });
      /* список «что подобрать» главнее прежнего «не нужно» */
      if (q.steps.includes('need')) { Object.values(S.b.team.roles).forEach((x) => { if (x.off && !x.self) x.off = false; }); if (!S.sentAt) ['venue', 'catering', 'decor', 'tech'].forEach((k) => { EV.slotOf(k).off = false; }); }
      const v0 = S.b.venue.pick, dropped = S.sentAt ? [] : EV.refit(), back = q.back || 'project', ask = EV.newDay(); S.quiz = null; EV.onBrief(from, dropped, v0); nav(back); if (['type', 'where', 'guests', 'when'].some((x) => q.steps.includes(x))) EV.tellRelax(ask); return;
    }
    /* с главной после подбора всегда идёт вход; из кабинета, где человек уже вошёл, второй раз не спрашиваем (решает S.again) */
    const b = toBrief(paid(q.a)), { authed, again, from } = S;
    EV.resetS(); Object.assign(S, { quiz: q, brief: b, authed, again, from });
    EV.seedProject(); q.done = true; nav('match');
  }

  /* ---------------- экран вопроса ---------------- */
  let id = null, local = {};
  const setA = (o) => { Object.assign(Q().a, o); Object.assign(Q().manual, o); };
  const steps = () => { const q = Q(); return q.edit ? q.steps : ORDER.filter((k) => q.steps.includes(k) && (!FIT[k] || FIT[k](q.a))); };
  /* вопрос, который к этим ответам уже не подходит (вернулись кнопкой браузера), не показываем: встаём на ближайший перед ним */
  const stepOf = (k) => { const L = steps(); return L.includes(k) ? k : [...L].reverse().find((x) => ORDER.indexOf(x) < ORDER.indexOf(k)) || L[0] || 'type'; };
  /* раньше по порядку остался вопрос без ответа: в сохранённом опроснике порядок был другим или вернулись кнопкой браузера. Прямая ссылка на вопрос, пока ничего не отвечено, открывается как есть */
  const missed = () => { const q = Q(), L = steps(); return !q.edit && (q.text || !open(L[0], q.a)) && L.slice(0, L.indexOf(id)).find((k) => open(k, q.a)); };
  function next() {
    if (id === 'need') setA({ need: Q().a.need, needAsk: false });
    const st = STEP[id], L = steps(), i = L.indexOf(id);
    /* пропустили: вопрос отвечен пустым ответом и больше не возвращается */
    if (st.opt && !st.any(Q().a)) setA(st.opt());
    if (i < L.length - 1) nav('quiz/' + L[i + 1]); else finish();
  }
  const isLast = () => { const L = steps(); return L.indexOf(id) === L.length - 1; };
  const pill = (v, t, on, act = 'qpick') => `<button class="ans${on ? ' is-on' : ''}" type="button" data-act="${act}" data-v="${esc(v)}"${on ? ' aria-pressed="true"' : ''}>${t}</button>`;
  const TYPE_LIST = ['Свадьба', 'Корпоратив', 'День рождения', 'Конференция', 'Тимбилдинг', 'Другое'];
  const CITY_LIST = ['Москва', 'Подмосковье', 'Москва и область', 'Санкт-Петербург', 'Казань', 'Екатеринбург', 'Сочи'];
  const FMT = (a) => ({ 'Банкет': ['Банкет'], 'Фуршет': ['Фуршет'], 'Банкет и фуршет': ['Банкет', 'Фуршет'] }[a.format] || []);
  const short = (n, B) => mln(n).replace(/\s*(млн|тыс\.)?\s*₽$/, (s) => (/млн/.test(mln(B)) === /млн/.test(s) ? '' : s.replace(/\s*₽/, '')));

  const STEP = {
    type: {
      t: () => 'Что вы организуете?',
      b: (a) => `<div class="anss">${TYPE_LIST.map((v) => pill(v, v, a.type === v || (v === 'Другое' && a.type && !TYPE_LIST.includes(a.type)))).join('')}</div>`,
      pick: (v, el) => { setA({ type: v === 'Другое' ? 'Мероприятие' : v }); go(el); }, ok: (a) => has(a, 'type'),
    },
    where: {
      t: (a) => (a.type === 'Свадьба' ? 'Где будет свадьба?' : 'Где пройдёт мероприятие?'),
      b: (a) => {
        const other = local.other || (a.city && !CITY_LIST.includes(a.city));
        return `<div class="anss">${CITY_LIST.map((v) => pill(v, v, !other && a.city === v)).join('')}${other ? `<input class="ans ans--in${a.city ? ' is-on' : ''}" id="qIn" type="text" placeholder="Название города" aria-label="Название города" value="${esc(a.city && !CITY_LIST.includes(a.city) ? a.city : '')}" autocomplete="off">` : pill('other', 'Другой город')}${pill('none', 'Ещё не решили', a.city === null)}</div>`;
      },
      pick: (v, el) => { if (v === 'other') { local.other = true; delete Q().a.city; redo(); $('#qIn').focus(); return; } setA({ city: v === 'none' ? null : v }); local.other = false; go(el); },
      input: (v) => { const c = v.trim(); if (c.length > 1) setA({ city: c[0].toUpperCase() + c.slice(1) }); else delete Q().a.city; }, ok: (a) => has(a, 'city'),
    },
    guests: {
      t: () => 'Сколько будет гостей?', s: () => 'Хватит примерного числа',
      b: (a) => {
        const L = [20, 30, 50, 80, 100, 150, 200], own = a.guests && !L.includes(a.guests);
        return `<div class="anss">${L.map((v) => pill(v, String(v), a.guests === v)).join('')}<input class="ans ans--in${own ? ' is-on' : ''}" id="qIn" type="text" inputmode="numeric" maxlength="4" placeholder="Точное число" aria-label="Точное число гостей" value="${own ? a.guests : ''}" autocomplete="off">${pill('none', 'Пока не знаем', a.guests === 0)}</div>`;
      },
      pick: (v, el) => { setA({ guests: v === 'none' ? 0 : +v }); go(el); },
      input: (v) => { const n = Math.min(+v.replace(/\D/g, ''), 2000); $('#qIn').value = n || ''; if (n > 1) setA({ guests: n }); else delete Q().a.guests; }, ok: (a) => has(a, 'guests'),
    },
    when: {
      t: (a) => (a.type === 'Свадьба' ? 'Когда свадьба?' : 'Когда планируете?'),
      b: (a) => { const v = how(a); return `<div class="anss">${HOW.map(([k, t]) => pill(k, t, k === v, 'qwhen')).join('')}</div>${v === 'date' ? calendar(a) : v === 'month' ? months(a) : v === 'season' ? seasons(a) : ''}`; },
      ok: (a) => a.dateMode === 'none' || (a.dateMode === 'date' ? !!a.date : !!a.dateMode && !!a.year),
      /* день, выбранный в другом месяце, не должен потеряться из виду */
      sum: (a) => (a.dateMode === 'date' ? EV.withBrief(toBrief(a), () => EV.dateFull()) : ''),
    },
    need: {
      t: () => 'Что нужно подобрать?', s: () => 'Можно выбрать несколько',
      b: (a) => { const n = a.need || []; return `<div class="anss">${pill('all', (a.have || []).length && !Q().edit ? 'Всё остальное' : 'Подобрать всё', has(a, 'need') && !n.length)}${needList(a).map(([k, t]) => pill(k, t, n.includes(k), 'qneed')).join('')}</div>`; },
      pick: (v, el) => { setA({ need: [] }); go(el); }, ok: (a) => has(a, 'need'),
    },
    how: {
      t: () => 'Как хотите организовать?',
      b: (a) => `<div class="anss">${[['self', 'Самостоятельно'], ['agency', 'Через агентство'], ['both', 'Покажите оба варианта']].map(([k, t]) => pill(k, t, a.how === k)).join('')}</div>`,
      pick: (v, el) => { setA({ how: v }); go(el); }, ok: (a) => has(a, 'how'),
    },
    look: {
      wide: true, t: (a) => (wed(a) ? 'Какая эстетика вам ближе?' : 'Какая обстановка вам ближе?'), s: () => 'Можно выбрать несколько', b: (a) => wall(a),
      opt: () => ({ look: [] }), any: (a) => (a.look || []).length > 0, ok: (a) => has(a, 'look'),
    },
    budget: {
      t: () => 'Какой бюджет?', s: (a) => { if (Q().why) return Q().why; const g = a.guests || 60; if (solo(a)) return a.city ? `Цены ${EV.cityInfo(a.city).prep}` : ''; return `Суммы ${a.guests ? '' : 'примерно '}на ${EV.guestsTxt(g).replace(/гость$/, 'гостя')}${a.city ? ' ' + EV.cityInfo(a.city).prep : ''}`; },
      b: (a) => {
        const B = range(a).steps, own = has(a, 'bmode') && a.bmode !== 'none' && !local.card, h = !(a.need || []).length ? ['Только самое важное', 'Все подрядчики и декор', 'Лучшие площадки и декор'] : [];
        const c = [['Экономно', `до ${mln(B[0])}`], ['Комфортно', `${short(B[0], B[1])} – ${mln(B[1])}`], ['С размахом', `${short(B[1], B[2])} – ${mln(B[2])}`]];
        return `<div class="bud">${c.map(([n, r], i) => `<button class="bud__c${a.bmode === 'total' && a.budget === B[i] ? ' is-on' : ''}" type="button" data-act="qbud" data-v="${B[i]}"><span class="bud__n">${n}</span><b class="bud__r">${r}</b>${h[i] ? `<span class="bud__h">${h[i]}</span>` : ''}</button>`).join('')}</div>
          <div class="own"><div class="own__row"><label class="own__l" for="qSum">Своя сумма</label>${solo(a) ? '' : `<div class="sgm" role="group" aria-label="Как считать"><button type="button" data-act="qmode" data-v="total" class="${local.bm !== 'guest' ? 'is-on' : ''}">На всё</button><button type="button" data-act="qmode" data-v="guest" class="${local.bm === 'guest' ? 'is-on' : ''}">На гостя</button></div>`}</div>
          <div class="own__f"><input id="qSum" class="own__in" type="text" inputmode="numeric" placeholder="${num(perOf(B[1]))}" aria-label="Своя сумма" value="${own ? num(a.budget) : ''}" autocomplete="off"><span>₽</span><em id="qPer"></em></div>
          <input class="rng" id="qRng" type="range" aria-label="Своя сумма ползунком"><p class="own__i" id="qIns">${ty(insTxt(a))}</p></div>
          <div class="anss anss--one">${pill('none', 'Ещё не определились', a.bmode === 'none', 'qnob')}</div>`;
      },
      after: () => budSync(true), ok: (a) => has(a, 'bmode') && !low(a),
    },
    wish: {
      t: () => 'Что ещё важно?',
      b: (a) => {
        const C = Object.keys(EV.COND).filter((c) => (a.conds || []).includes(c) || (c === 'Выездная регистрация' ? wed(a) : c === EV.ANYC ? wants(a, 'catering') : c !== 'Рядом с метро' || !a.city || a.city === 'Москва'));
        const f = FMT(a), row = (h, x) => `<h2>${h}</h2><div class="anss anss--s">${x}</div>`;
        return `<div class="wsh">${wants(a, 'catering') ? row('Еда', ['Банкет', 'Фуршет'].map((v) => pill(v, v, f.includes(v), 'qfmt')).join('')) : ''}
          ${wants(a, 'venue') ? row('Площадка', C.map((v) => pill(v, v, (a.conds || []).includes(v), 'qcond')).join('')) : ''}
          <label for="qWish">Своими словами</label><input class="inp inp--w" id="qWish" type="text" placeholder="Например, ${eg(a)}" value="${esc(a.wish || '')}" autocomplete="off"></div>`;
      },
      opt: () => ({}), any: (a) => !!((a.conds || []).length || a.format || a.wish), ok: () => true,
    },
  };
  const cap = EV.cap;
  /* роли зависят от мероприятия: у конференции, например, свои. Написали «площадка уже есть» — искать её не предлагаем */
  function needList(a) {
    const h = Q() && Q().edit ? [] : a.have || [];
    return EV.withBrief(Object.assign(toBrief(a), { need: [], have: [] }), () => [
      ...[['venue', 'Площадка'], ['catering', 'Кейтеринг'], ['decor', 'Оформление'], ...EV.roles().map((r) => [r.id, r.name])].filter(([k]) => !h.includes(k)),
      ['tech', 'Звук и свет'],
    ]);
  }
  ACT.qneed = (el) => {
    const n = [...(Q().a.need || [])], v = el.dataset.v, i = n.indexOf(v); if (i < 0) n.push(v); else n.splice(i, 1);
    if (n.length) setA({ need: n }); else { delete Q().a.need; delete Q().manual.need; }
    el.classList.toggle('is-on', i < 0); el.setAttribute('aria-pressed', i < 0); $('[data-act=qpick]', box).classList.remove('is-on'); footer(); EV.persist();
  };
  let bud = null;
  (EV.resets = EV.resets || []).push(() => { bud = null; });
  const keyOf = (a) => JSON.stringify([a.type, a.city, a.place, a.guests, a.format, a.need, a.have, a.dateMode, a.date, a.month, a.year, a.season, a.how]);
  const range = (a) => { const k = keyOf(a); if (!bud || bud.k !== k) bud = { k, v: EV.withBrief(toBrief(a), () => EV.budgetSteps()) }; return bud.v; };
  /* ответ выбран: отмечаем его на месте и сразу идём дальше, низ экрана при этом не меняется */
  let going = 0, leaving = false;
  function go(el) {
    leaving = true;
    $$('.ans, .bud__c', box).forEach((b) => { b.classList.toggle('is-on', b === el); if (b.matches('input')) b.value = ''; else if (b === el) b.setAttribute('aria-pressed', 'true'); else b.removeAttribute('aria-pressed'); });
    clearTimeout(going); going = setTimeout(() => { leaving = false; if (id && !root.hidden) next(); }, reduced ? 0 : 260);
  }

  /* ---------------- эстетика: все кадры на одном экране, разной высоты ---------------- */
  const LOOK = window.EVD.look, narrow = matchMedia('(max-width: 760px)'), big = matchMedia('(min-width: 1400px), (min-width: 1204px) and (hover: hover) and (pointer: fine)');
  function wall(a) {
    const on = a.look || [], base = LOOK.gridX[toBrief(a).type === 'Конференция' ? 'conf' : EV.withBrief(toBrief(a), () => EV.P().kind)] || LOOK.grid, C = Array.from({ length: narrow.matches ? 2 : big.matches ? 5 : 3 }, () => ({ h: 0, x: '' }));
    /* раньше выбранное, но выпавшее из списка, показываем первым; каждый кадр встаёт в самый короткий столбец */
    [...on.filter((p) => !base.includes(p)), ...base].forEach((p, i) => {
      const x = LOOK.tall[p], r = x ? 1.26 : [0.74, 0.92, 0.68][i % 3], c = C.reduce((m, z) => (z.h < m.h - 0.01 ? z : m));
      c.h += r; c.x += `<button type="button" class="lk__i${on.includes(p) ? ' is-on' : ''}" data-act="qlook" data-v="${p}" aria-pressed="${on.includes(p)}" aria-label="${esc(cap(EV.lookWords(p)) || `Вариант ${i + 1}`)}" style="--r:${r};--i:${i}${x && x !== 50 ? `;--x:${x}%` : ''}">${pic(p, 'm')}<span class="lk__v">${icon('i-check', 18)}</span></button>`;
    });
    return `<div class="lk">${C.map((c) => `<div class="lk__c">${c.x}</div>`).join('')}</div>`;
  }
  [narrow, big].forEach((m) => m.addEventListener('change', () => { if (id === 'look' && !root.hidden) draw(); }));
  ACT.qlook = (el) => {
    const v = el.dataset.v, L = [...(Q().a.look || [])], i = L.indexOf(v); if (i < 0) L.push(v); else L.splice(i, 1);
    if (L.length) setA({ look: L }); else { delete Q().a.look; delete Q().manual.look; }
    el.classList.toggle('is-on', i < 0); el.setAttribute('aria-pressed', i < 0); footer(); EV.persist();
  };

  /* ---------------- когда: четыре способа ответить, под каждым только своё ---------------- */
  const HOW = [['date', 'Точная дата'], ['month', 'Месяц'], ['season', 'Сезон'], ['none', 'Ещё не определились']], SEA = [['winter', 'Зимой'], ['spring', 'Весной'], ['summer', 'Летом'], ['autumn', 'Осенью']];
  const how = (a) => local.when || a.dateMode || 'date';
  const Y0 = T.getFullYear(), Y2 = Y0 + 2;
  /* зима года — это декабрь прошлого, январь и февраль */
  const pastM = (y, m) => new Date(y, m + 1, 0) < T, pastS = (y, s) => pastM(y, SEAS[s].m[2]);
  /* первый год, где ещё есть что выбрать */
  const yMin = (v) => ((v === 'season' ? SEA.every(([s]) => pastS(Y0, s)) : pastM(Y0, 11)) ? Y0 + 1 : Y0);
  const ym = (s) => { const d = new Date(s + 'T00:00'); return { year: d.getFullYear(), month: d.getMonth() }; };
  const sea = ({ year, month }) => ({ season: Object.keys(SEAS).find((s) => SEAS[s].m.includes(month)), year: year + (month === 11 ? 1 : 0) });
  function view(a) {
    if (!local.y) {
      const p = a.dateMode === 'date' && a.date ? ym(a.date) : a.dateMode === 'month' && a.year ? a : a.dateMode === 'season' && a.year ? { year: a.year, month: SEAS[a.season].m[1] } : a.date ? ym(a.date) : null;
      if (p) { local.y = p.year; local.m = p.month; }
      else if (wed(a)) { local.m = 5; local.y = T.getMonth() >= 4 ? Y0 + 1 : Y0; }
      else { const n = new Date(T.getFullYear(), T.getMonth() + 1, 1); local.y = n.getFullYear(); local.m = n.getMonth(); }
    }
    local.y = Math.max(local.y, yMin(how(a)));
    return local;
  }
  const yearNav = (y) => `<div class="yr"><button class="icon-btn" type="button" data-act="qyear" data-v="-1" aria-label="Предыдущий год"${y <= yMin(how(Q().a)) ? ' disabled' : ''}>${icon('i-back')}</button><b class="num">${y}</b><button class="icon-btn yr__n" type="button" data-act="qyear" data-v="1" aria-label="Следующий год"${y >= Y2 ? ' disabled' : ''}>${icon('i-back')}</button></div>`;
  /* на телефоне месяцы идут одной лентой, у выбранного стоит год */
  const strip = (y, m) => {
    let h = '';
    for (let d = new Date(T.getFullYear(), T.getMonth(), 1); d.getFullYear() <= Y2; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      const Y = d.getFullYear(), M = d.getMonth(), on = Y === y && M === m;
      if (!pastM(Y, M)) h += `<button type="button" class="mon${on ? ' is-on' : ''}" data-act="qmon" data-v="${M}" data-y="${Y}">${cap(MNOM[M])}${on || M === 0 ? ` ${Y}` : ''}</button>`;
    }
    return `<div class="cal__s" id="calS">${h}</div>`;
  };
  function calendar(a) {
    const { y, m } = view(a), first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
    let d = '';
    for (let i = 0; i < first; i++) d += '<span></span>';
    for (let i = 1; i <= n; i++) { const k = iso(y, m, i), on = a.dateMode === 'date' && a.date === k; d += `<button type="button" data-act="qday" data-v="${k}" class="day num${on ? ' is-on' : ''}"${new Date(y, m, i) <= T ? ' disabled' : ''}${on ? ' aria-pressed="true"' : ''}>${i}</button>`; }
    return `<div class="cal"><div class="cal__l">${yearNav(y)}<div class="cal__ms" id="calMs">${MNOM.map((t, i) => `<button type="button" class="mon${i === m ? ' is-on' : ''}" data-act="qmon" data-v="${i}"${pastM(y, i) ? ' disabled' : ''}>${cap(t)}</button>`).join('')}</div>${strip(y, m)}</div>
      <div class="cal__r"><div class="cal__h">${cap(MNOM[m])} <span class="num">${y}</span></div><div class="cal__g">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((t) => `<i>${t}</i>`).join('')}${d}</div></div></div>`;
  }
  const one = (cls, act, v, t, on, off) => `<button type="button" class="${cls}${on ? ' is-on' : ''}" data-act="${act}" data-v="${v}"${on ? ' aria-pressed="true"' : ''}${off ? ' disabled' : ''}>${t}</button>`;
  const months = (a) => { const { y } = view(a); return `<div class="cal cal--m">${yearNav(y)}<div class="cal__mm">${MNOM.map((t, i) => one('mon', 'qmonth', i, cap(t), a.dateMode === 'month' && a.month === i && a.year === y, pastM(y, i))).join('')}</div></div>`; };
  const seasons = (a) => { const { y } = view(a); return `<div class="cal cal--m">${yearNav(y)}<div class="seas">${SEA.map(([s, t]) => one('sea', 'qsea', s, t, a.dateMode === 'season' && a.season === s && a.year === y, pastS(y, s))).join('')}</div></div>`; };
  const undate = () => { delete Q().a.dateMode; delete Q().manual.dateMode; };
  /* ответ переезжает вместе со способом: 17 июля → июль → лето. Обратно к дню — если он из того же месяца */
  function recast(v, a) {
    const d = a.date && ym(a.date), was = a.dateMode, same = (x) => Object.keys(x).every((k) => x[k] === a[k]);
    if (v === 'date') return d && !(was === 'month' && !same(d)) && !(was === 'season' && !same(sea(d))) ? {} : null;
    const at = was === 'date' ? d : was === 'month' ? { year: a.year, month: a.month } : null;
    return at && (v === 'month' ? at : sea(at));
  }
  ACT.qwhen = (el) => {
    const v = el.dataset.v, a = Q().a; if (v === 'none') { setA({ dateMode: v }); go(el); return; } if (v === how(a)) return;
    const x = recast(v, a); local.when = v; if (x) setA({ ...x, dateMode: v }); else undate();
    if (x && x.year) local.y = x.year;
    /* выбранный раньше день видно сразу: календарь открывается на его месяце */
    if (v === 'date' && x) { const d = ym(a.date); local.y = d.year; local.m = d.month; }
    redo();
  };
  /* в следующий год входим с января, в предыдущий — с декабря */
  ACT.qyear = (el) => {
    const d = +el.dataset.v, a = Q().a, v = how(a); local.y += d; local.m = d > 0 ? 0 : 11;
    /* выбранный месяц или сезон едет в другой год вместе со стрелкой, если там он ещё не прошёл */
    if (v !== 'date' && a.dateMode === v) { if (v === 'month' ? pastM(local.y, a.month) : pastS(local.y, a.season)) undate(); else setA({ year: local.y }); }
    redo();
  };
  ACT.qmon = (el) => { local.m = +el.dataset.v; if (el.dataset.y) local.y = +el.dataset.y; redo(); };
  ACT.qday = (el) => { setA({ dateMode: 'date', date: el.dataset.v }); redo(); };
  ACT.qmonth = (el) => { local.m = +el.dataset.v; setA({ dateMode: 'month', month: local.m, year: local.y }); redo(); };
  ACT.qsea = (el) => { local.m = SEAS[el.dataset.v].m[1]; setA({ dateMode: 'season', season: el.dataset.v, year: local.y }); redo(); };

  /* ---------------- что обычно входит в сумму на гостя: только то, что человек просит подобрать ---------------- */
  const WHO = { host: ['ведущий', 'ведущего', 'входит работа ведущего, часто вместе с DJ'], photo: ['фотограф', 'фотографа', 'входят съёмка и обработка фото'], video: ['видеограф', 'видеографа', 'входят съёмка и монтаж'], music: ['музыка', 'музыкантов', 'входит DJ на весь вечер или живая музыка'], coord: ['координатор', 'координатора', 'входит работа координатора весь день'] };
  const list = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} и ${l[l.length - 1]}` : l[0]);
  function inside(a) {
    return EV.withBrief(toBrief(a), () => {
      const R = EV.roles().map((r) => r.id), eat = { 'Банкет и фуршет': ['фуршет', 'банкет'], 'Фуршет': ['фуршет'] }[S.brief.format] || ['банкет'], tech = ['звук', 'свет'], B = ['venue', 'catering', 'decor'].filter((k) => EV.need(k));
      /* звук и свет называем, только если о них просили */
      if (EV.needs().includes('tech') || (!B.length && !R.length)) B.push('tech');
      const whole = !EV.needs().length && !EV.have().length, team = whole || R.length > 2 ? (R.length ? ['команда'] : []) : R.map((k) => WHO[k][0]);
      if (!B.length) return `Обычно ${R.length > 1 ? `входит работа ${list(R.map((k) => WHO[k][1]))}` : WHO[R[0]][2]}`;
      if (B.length === 1 && !R.length) return `Обычно ${{ venue: 'входит только аренда площадки', catering: 'входят меню, напитки и обслуживание', decor: 'входят цветы и оформление зала', tech: `входят ${list(tech)}` }[B[0]]}`;
      const part = { venue: ['площадка'], catering: eat, decor: ['декор'], tech }, L = [...B.filter((k) => k !== 'tech').flatMap((k) => part[k]), ...team, ...(B.includes('tech') ? part.tech : []), ...(['agency', 'both'].includes(S.brief.how) ? ['работа агентства'] : [])];
      return `Обычно ${whole ? 'входит всё:' : 'входят'} ${list(L)}`;
    });
  }

  /* сумма меньше полного набора: говорим, кто в неё войдёт */
  function some(a) {
    return EV.withBrief(toBrief(a), () => {
      const out = EV.notFit(), got = EV.asked().filter((k) => !out.includes(k)); if (!out.length || !got.length) return '';
      if (out.length < 3 && got.length > 2) return `Войдёт всё, кроме ${EV.partsTxt(out, 1)}`;
      return got.length > 3 ? `Войдёт главное: ${EV.partsTxt(got)}` : `${EV.partsGv(got, ['Войдёт', 'Войдёт', 'Войдут'])} ${EV.partsTxt(got)}, ${out.length < 3 ? EV.partsTxt(out, 2) : 'остальное'} можно добавить потом`;
    });
  }
  const insTxt = (a) => some(a) || (local.bm === 'guest' ? inside(a) : '');

  /* ---------------- бюджет: своя сумма ---------------- */
  /* ход ползунка — круглые суммы: внизу шаг мелкий, вверху крупный. Начинается с суммы, под которую подбор собирается */
  const STEPS = { total: [[1e5, 5e3], [4e5, 1e4], [2e6, 5e4], [5e6, 1e5], [Infinity, 5e5]], one: [[5e4, 1e3], [1e5, 2e3], [2e5, 5e3], [Infinity, 1e4]], guest: [[5e3, 100], [1e4, 200], [2e4, 500], [5e4, 1e3], [Infinity, 2e3]] };
  function scale(a) {
    const R = range(a), per = local.bm === 'guest', k = per ? a.guests || 60 : 1, T = STEPS[per ? 'guest' : R.min < 5e4 ? 'one' : 'total'], hi = R.steps[2] * 1.25 / k, L = [per ? Math.ceil(R.min / k / 100) * 100 : R.min];
    for (let n = L[0]; n < hi; L.push(n)) { const st = T.find(([to]) => n < to)[1]; n = (Math.floor(n / st) + 1) * st; }
    return per ? L : [...new Set([...L, ...R.steps])].sort((x, y) => x - y);
  }
  const near = (L, v) => L.reduce((b, n, i) => (Math.abs(n - v) < Math.abs(L[b] - v) ? i : b), 0);
  const perOf = (n) => (local.bm === 'guest' ? Math.round(n / (Q().a.guests || 60) / 100) * 100 : n);
  function budSync(init) {
    const a = Q().a, inp = $('#qSum'), rng = $('#qRng'); if (!inp) return;
    const g = a.guests || 60, per = local.bm === 'guest', L = scale(a), own = has(a, 'bmode') && a.bmode !== 'none' && !local.card, few = own && low(a);
    const i = near(L, own ? a.budget : perOf(local.card && a.bmode === 'total' ? a.budget : range(a).steps[1]));
    if (init) { rng.min = 0; rng.max = L.length - 1; rng.step = 1; }
    inp.value = own ? num(a.budget) : '';
    rng.value = i; rng.style.setProperty('--p', `${(i / (L.length - 1)) * 100}%`); rng.setAttribute('aria-valuetext', `${money(own ? a.budget : L[i])}${per ? ' на гостя' : ''}`);
    $('#qPer').textContent = few ? `от ${money(L[0])}${solo(a) ? '' : ` на ${EV.guestsTxt(g)}`}` : own && !solo(a) ? (per ? `${money(a.budget * g)} на всё` : `${money(Math.round(a.budget / g / 100) * 100)} на гостя`) : '';
    $('#qIns').innerHTML = few ? '' : ty(insTxt(a));
    $$('.bud__c').forEach((b) => b.classList.toggle('is-on', !!local.card && a.budget === +b.dataset.v));
    $$('[data-act=qnob]').forEach((b) => b.classList.toggle('is-on', a.bmode === 'none'));
    footer();
  }
  /* выбран уровень, а гости или еда потом поменялись: уровень остаётся тем же, сумма у него новая */
  const relevel = (a) => { const l = a.lvl, sum = l && range(a).steps[l.i]; if (l && a.bmode === 'total' && a.budget === l.sum && sum !== l.sum) setA({ budget: sum, lvl: { i: l.i, sum } }); };
  ACT.qbud = (el) => { const sum = +el.dataset.v; local.card = true; setA({ bmode: 'total', budget: sum, lvl: { i: range(Q().a).steps.indexOf(sum), sum } }); go(el); budSync(); };
  ACT.qnob = (el) => { local.card = false; setA({ bmode: 'none', budget: null }); go(el); budSync(); };
  ACT.qmode = (el) => {
    const a = Q().a, g = a.guests || 60, to = el.dataset.v; if ((local.bm || 'total') === to) return; local.bm = to;
    if (has(a, 'bmode') && a.bmode !== 'none' && !local.card) setA(to === 'guest' ? { bmode: 'guest', budget: Math.ceil(a.budget / g / 100) * 100 } : { bmode: 'total', budget: Math.round(a.budget * g / 1000) * 1000 });
    redo();
  };

  /* ---------------- что ещё важно ---------------- */
  const flip = (k, v) => { const l = (Q().a[k] || []).slice(), i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); setA({ [k]: l }); };
  ACT.qcond = (el) => { flip('conds', el.dataset.v); el.classList.toggle('is-on', Q().a.conds.includes(el.dataset.v)); footer(); EV.persist(); };
  /* банкет и фуршет можно вместе */
  ACT.qfmt = (el) => { const f = FMT(Q().a), v = el.dataset.v, n = f.includes(v) ? f.filter((x) => x !== v) : [...f, v]; setA({ format: n.length > 1 ? 'Банкет и фуршет' : n[0] }); $$('[data-act=qfmt]').forEach((b) => b.classList.toggle('is-on', n.includes(b.dataset.v))); footer(); EV.persist(); };

  root.addEventListener('input', (e) => {
    const t = e.target, a = Q() && Q().a; if (!a) return;
    if (t.id === 'qIn') { STEP[id].input(t.value); t.classList.toggle('is-on', !!t.value.trim()); $$('.ans', box).forEach((b) => b !== t && b.classList.remove('is-on')); footer(); }
    if (t.id === 'qWish') { setA({ wish: t.value.trim() }); footer(); }
    if (t.id === 'qSum' || t.id === 'qRng') {
      const n = t.id === 'qRng' ? scale(a)[+t.value] : Math.min(+t.value.replace(/\D/g, ''), local.bm === 'guest' ? 1e6 : 1e8); local.card = false;
      if (n) setA({ bmode: local.bm === 'guest' ? 'guest' : 'total', budget: n }); else { delete a.bmode; delete Q().manual.bmode; }
      budSync();
    }
    EV.persist();
  });
  /* нажали на кружок и не сдвинули: сумма под ним и есть ответ */
  root.addEventListener('pointerup', (e) => { if (e.target.id === 'qRng' && !$('#qSum').value) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
  /* набрали меньше возможного: ставим самую скромную сумму, а не тупик */
  root.addEventListener('change', (e) => { const a = Q() && Q().a; if (!a || e.target.id !== 'qSum' || !low(a)) return; setA({ budget: scale(a)[0] }); budSync(); });
  root.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input') && STEP[id] && (STEP[id].opt || STEP[id].ok(Q().a))) { e.preventDefault(); next(); } });
  ACT.qpick = (el) => STEP[id].pick(el.dataset.v, el);
  ACT.qnext = () => next();
  const leave = () => { const to = Q().back || 'project'; S.quiz = null; nav(to); };
  ACT.qback = () => {
    if (Q().edit) { leave(); return; }
    const L = steps(), i = L.indexOf(id); if (i > 0) { nav('quiz/' + L[i - 1]); return; }
    /* начинал из кабинета и передумал: возвращаемся в прежнее мероприятие; с главной — на главную, к своему запросу */
    if (!S.again && EV.cancelNew()) return;
    ACT.qedit();
  };
  ACT.qedit = () => { const t = Q().text; Q().editing = true; nav('start'); setTimeout(() => EV.LANDING.setText(t), 60); };

  /* кнопка внизу всё время одна и та же, меняется только надпись: поэтому она не мелькает и не двигается */
  function footer() {
    if (leaving) return;
    const st = STEP[id], q = Q(), a = q.a, skip = !q.edit && !!st.opt && !st.any(a), ok = !!st.opt || !!st.ok(a);
    if (!$('#qgo')) foot.innerHTML = `<button class="lnk ask__back" type="button" data-act="qback">${icon('i-back')}Назад</button><span class="ask__sum" id="qsay"></span><button class="btn btn--dark btn--lg ask__go is-off" id="qgo" type="button" data-act="qnext"></button>`;
    const b = $('#qgo'); if (ok) b.textContent = q.edit ? 'Сохранить' : skip ? 'Пропустить' : isLast() ? 'Подобрать' : 'Дальше';
    b.classList.toggle('is-off', !ok);
    $('#qsay').textContent = ok && st.sum ? st.sum(a) : '';
  }
  function draw() {
    EV.dropPics();
    const st = STEP[id], q = Q(), a = q.a, s = st.s ? st.s(a) : '', L = steps(), i = L.indexOf(id), n = L.length;
    bar.innerHTML = n > 1 ? `<span class="qbar" aria-hidden="true">${L.map((_, k) => `<i style="--f:${k <= i ? 1 : 0}"></i>`).join('')}</span>` : ''; cnt.textContent = n > 1 ? `${i + 1} из ${n}` : '';
    root.classList.toggle('quiz--wide', !!st.wide);
    box.innerHTML = `${q.text && !q.edit ? `<div class="said"><p>${ty(esc(q.text))}</p><button class="lnk lnk--quiet" type="button" data-act="qedit">${icon('i-edit', 18)}Изменить</button></div>` : ''}
      <section class="ask" aria-live="polite"><h1 class="ask__t">${ty(st.t(a))}</h1>${s ? `<p class="ask__s">${ty(s)}</p>` : ''}<div class="ask__b ask__b--${id}">${st.b(a)}</div></section>`;
    footer(); if (st.after) st.after(); strips();
    if (!q.edit && i >= n - 2) EV.preMatch(toBrief(paid(a)));
  }
  /* тот же вопрос, другой ответ: меняем только то, что изменилось, иначе всё под курсором мигает */
  function morph(a, b) {
    if (a.nodeName !== b.nodeName) { a.replaceWith(b); return; }
    if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
    [...a.attributes].forEach((x) => { if (!b.hasAttribute(x.name)) a.removeAttribute(x.name); }); [...b.attributes].forEach((x) => { if (a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value); });
    kids(a, b);
  }
  function kids(a, b) { const x = [...a.childNodes], y = [...b.childNodes]; y.forEach((n, i) => { if (x[i]) morph(x[i], n); else a.append(n); }); x.slice(y.length).forEach((n) => n.remove()); }
  function redo() { const st = STEP[id], t = document.createElement('div'); t.innerHTML = st.b(Q().a); kids($('.ask__b', box), t); footer(); if (st.after) st.after(); strips(true); EV.persist(); }
  /* лента месяцев на телефоне: выбранный по центру, края растворяются */
  function strips(soft) {
    const ms = $('#calS'), on = ms && $('.is-on', ms); if (!ms) return;
    ms.onscroll = () => { ms.classList.toggle('is-l', ms.scrollLeft > 4); ms.classList.toggle('is-r', ms.scrollWidth - ms.clientWidth - ms.scrollLeft > 4); };
    if (on && ms.scrollWidth > ms.clientWidth) ms.scrollTo({ left: on.offsetLeft - (ms.clientWidth - on.offsetWidth) / 2, behavior: soft && !reduced ? 'smooth' : 'auto' });
    ms.onscroll();
  }
  /* край прокрутки растворяется, только когда за ним что-то есть; сколько там осталось, говорим стилям: у самого края растворение укорачивается и не мигает */
  const qsc = $('.quiz__sc'), edge = (c, v, n) => { const x = Math.max(0, Math.min(160, Math.round(n))); qsc.classList.toggle(c, x > 0); qsc.style.setProperty(v, `${x}px`); };
  const more = () => { edge('is-past', '--pt', qsc.scrollTop - 6); edge('is-more', '--pb', qsc.scrollHeight - qsc.scrollTop - qsc.clientHeight - (parseFloat(getComputedStyle(box).paddingBottom) || 0) - 6); };
  qsc.addEventListener('scroll', more, { passive: true }); const ro = new ResizeObserver(more); ro.observe(qsc); ro.observe(box);
  function showQuiz() {
    $('#landing').hidden = true; $('#cab').hidden = true; root.hidden = false;
    document.documentElement.classList.remove('in-cab'); document.documentElement.classList.add('in-quiz'); $('.quiz__sc').scrollTop = 0;
  }
  /* человек вошёл, а мероприятий у него нет: начинаем с первого вопроса */
  EV.blankQuiz = () => { S.quiz = { text: '', a: {}, manual: {}, steps: ORDER.slice(), editing: false }; };
  /* что можно поменять, когда мероприятие уже есть: то же, что в меню «Изменить» */
  const canEdit = (k) => !S.past && (['guests', 'when', 'budget', 'wish'].includes(k) || (!S.sentAt && ['where', 'need', 'how', 'look'].includes(k)));
  VIEWS.quiz = ([k]) => {
    if (S.opened && !(Q() && Q().edit && Q().steps.includes(k))) {
      /* вернулись к вопросам кнопкой браузера: меняем этот ответ, второе такое же мероприятие не появляется */
      if (canEdit(k)) EV.editBrief(k); else nav('project', { replace: true });
      return;
    }
    if (!Q()) EV.blankQuiz();
    const q = Q(); id = stepOf(k); if (!q.steps.length) q.steps = [id];
    const to = missed(); if (to) { nav('quiz/' + to, { replace: true }); return; }
    const a = q.a; if (id === 'budget') Object.assign(a, paid(a)); local = { bm: a.bmode === 'guest' ? 'guest' : 'total' }; leaving = false; clearTimeout(going);
    if (id === 'budget' && a.bmode === 'total') { relevel(a); local.card = range(a).steps.includes(a.budget); }
    root.className = 'quiz'; showQuiz(); draw();
  };

  /* почему площадка не из нужного места или не на ту дату */
  EV.relaxTxt = () => {
    const p = EV.P(), g = EV.guestsTxt(p.guests), where = p.ci.prep;
    if (S.relax === 'cap') { const max = Math.max(...EV.allVenues().filter((v) => v.kinds.includes(p.kind) && EV.inPlace(v)).map((v) => v.cap)); return `На ${g} одной площадки ${where} нет: самая большая вмещает ${max}.`; }
    if (S.relax === 'date') return S.b && S.b.venue.short.length === 1 ? `${cap(EV.whenPrep())} подходящая площадка ${where} занята, но рядом есть свободные даты.` : `${cap(EV.whenPrep())} подходящие площадки ${where} заняты: эти свободны в соседние дни.`;
    if (S.relax === 'place') return `На ${g} площадок ${where} нет. ${S.b && S.b.venue.short.length === 1 ? 'Подходящая есть' : 'Подходящие есть'} ${S.b && EV.venue(S.b.venue.pick).city === 'Подмосковье' ? 'в Подмосковье' : 'в Москве'}.`;
    return '';
  };
  /* подходящей площадки под эти условия нет: говорим об этом сразу, как открылся подбор */
  EV.tellRelax = (more = '') => { const t = [S.sentAt || !EV.inSum('venue') ? '' : EV.relaxTxt(), more].filter(Boolean).join(' '); if (t) setTimeout(() => EV.toast(ty(esc(t)), { ms: 8000 }), reduced ? 60 : 700); };

  /* ---------------- вход: отдельная страница ---------------- */
  const YA = '<svg width="26" height="26" viewBox="44 16 24 24"><rect x="44" y="16" width="24" height="24" rx="12" fill="#FC3F1D"/><path d="M57.6912 35.212H60.1982V20.812H56.5516C52.8843 20.812 50.9574 22.6975 50.9574 25.4739C50.9574 27.6909 52.0141 28.9962 53.8995 30.3429L50.6259 35.212H53.3401L56.9867 29.7628L55.7228 28.9133C54.1896 27.8773 53.4437 27.0693 53.4437 25.3288C53.4437 23.7956 54.5211 22.7596 56.5723 22.7596H57.6912V35.212Z" fill="#fff"/></svg>';
  const AUTH = [['yandex', YA, 'Войти с Яндекс ID'], ['phone', icon('i-phone-f', 24), 'Войти по номеру телефона'], ['mail', icon('i-mail-f', 24), 'Войти по почте']];
  /* шаги живут в адресе: #login, #login/phone, #login/code. «Войти» с главной проходит те же шаги под #login/in */
  const inn = () => EV.args()[0] === 'in', stepIn = () => EV.args()[+inn()] || '';
  const deep = () => (history.state || {}).lg || 0;
  const authTo = (st) => {
    const h = ['login', inn() && 'in', st].filter(Boolean).join('/'), d = deep() + 1; if (EV.hash() === h) return;
    nav(h); if (EV.hash() !== h) EV.route(h); try { history.replaceState({ lg: d }, ''); } catch (e) { /* рамка */ }
  };
  const other = (t, v) => `<button class="lnk frm__l" type="button" data-act="authStep" data-v="${v}">${t}</button>`;
  /* номер или почта. Кто пришёл впервые, здесь же говорит, как его зовут: отдельного экрана перед подбором нет */
  const askTo = (k) => {
    const F = EV.frm, m = EV.acc.my(), o = S.sign || {}, who = inn() || m.me.name ? [] : [['name', { val: o.name }]];
    return [F.WAY[k].login, F.WAY[k].how, F.form('authSend', [[k, { val: o.by === k ? o.to : m.me[k] }], ...who], 'Получить код', k === 'mail' && m.pass ? other('Войти с паролем', 'pass') : '')];
  };
  const WAYIN = {
    '': (own) => [own ? 'Подбор готов' : 'Вход', own ? 'Войдите, чтобы посмотреть и сохранить варианты' : 'Всё откроется там, где вы остановились',
      `<div class="auth">${AUTH.map(([v, ic, t]) => `<button class="auth__b" type="button" data-act="auth" data-v="${v}"><span aria-hidden="true">${ic}</span>${t}</button>`).join('')}</div>
        <p class="auth__l">Продолжая, вы принимаете <a href="#" data-noop>условия сервиса</a></p>`],
    phone: () => askTo('phone'), mail: () => askTo('mail'),
    code: () => S.sign && ['Введите код', '', EV.frm.code(S.sign, 'authCode', 'ask__s', 'authFix')],
    pass: () => { const m = EV.acc.my(); return m.pass && ['Вход с паролем', '', EV.frm.form('authPass', [['mail', { val: m.me.mail }], ['pass']], 'Войти', other('Войти по коду', 'mail'))]; },
  };
  VIEWS.login = () => {
    if (S.authed && S.opened) { nav('project', { replace: true }); return; }
    const m = inn() ? 'in' : 'own', own = m === 'own' && S.b && S.quiz && S.quiz.done; if (m === 'own' && !own) { nav('start', { replace: true }); return; }
    const st = stepIn(), f = WAYIN[st] && WAYIN[st](own); if (!f) { nav(m === 'in' ? 'login/in' : 'login', { replace: true }); return; }
    const h = `<h1 class="ask__t">${f[0]}</h1>${f[1] ? `<p class="ask__s">${ty(f[1])}</p>` : ''}${f[2]}`, was = !root.hidden && $(`.lgn[data-m="${m}"]`, box);
    /* шаг меняет только саму форму, страница стоит на месте */
    if (was) { was.innerHTML = h; $('.quiz__sc').scrollTop = 0; } else {
      id = null; root.className = 'quiz quiz--login'; showQuiz(); bar.innerHTML = ''; cnt.textContent = '';
      box.innerHTML = `<section class="lgn" data-m="${m}">${h}</section>`;
      foot.innerHTML = `<button class="lnk ask__back" type="button" data-act="lback">${icon('i-back')}Назад</button>`;
    }
    if (st === 'code') EV.frm.codeOn(box); EV.frm.first(box); EV.frm.fit();
  };
  ACT.lback = () => {
    const st = stepIn(), q = Q(), L = q ? steps() : []; if (st) { authTo(st === 'code' ? S.sign.by : st === 'pass' ? 'mail' : ''); return; }
    if (inn() || !L.length) { nav('start'); return; } q.done = false; nav('quiz/' + L[L.length - 1]);
  };
  EV.signIn = () => nav('login/in');
  /* вошёл: незаконченный опросник продолжается, готовый подбор открывается */
  const enter = (who) => {
    EV.acc.signed(who, inn()); delete S.sign; const q = Q(); S.authed = true;
    if (!S.opened && q && !q.done && !q.edit && steps().length) { EV.quizOn(); return; }
    if (!S.b) { EV.resetS(); S.brief = EV.defBrief(); EV.seedProject(); }
    const first = !S.opened, d = deep(); S.authed = S.opened = true;
    /* «Назад» после входа ведёт к последнему вопросу, а не по шагам входа */
    const end = () => { if (EV.cur() !== 'project') nav('project', { replace: true }); if (first) EV.tellRelax(); };
    if (d) { history.go(-d); setTimeout(end, 250); } else end();
  };
  ACT.auth = async (el) => {
    const by = el.dataset.v; if (by !== 'yandex') { authTo(by); return; }
    $$('.auth__b', box).forEach((b) => { b.disabled = true; }); el.classList.add('is-busy');
    await sleep(reduced ? 60 : 550); if (document.contains(el)) enter({ by });
  };
  ACT.authStep = (el) => authTo(el.dataset.v);
  ACT.authFix = () => authTo(S.sign.by);
  ACT.authSend = (v) => { const by = v.phone ? 'phone' : 'mail'; S.sign = { by, to: v[by], name: v.name, at: Date.now(), n: 0 }; authTo('code'); };
  ACT.authCode = () => enter(S.sign);
  ACT.authPass = (v, f) => { if (v.mail.toLowerCase() === (EV.acc.my().me.mail || '').toLowerCase()) enter({ by: 'mail' }); else EV.frm.bad($('[data-fld="pass"]', f), 'Почта или пароль не подходят'); };
})();
