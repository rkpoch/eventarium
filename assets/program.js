/* Программа дня глазами пары: составляет её организатор, а пара согласует или пишет правку, либо пара составляет её сама */
(() => {
  const { $, S, D, P, esc, ty, icon, pic, money, cap, low, plural, gv, ACT, nav } = EV;
  const { hero, goBtn, vend, agy, agOn, st } = EV.pl, { mm, hm, len, till, clock, longer, like, over, CLOCK, LONG } = EV.tm;

  /* ---------------- организатор ----------------
     координатор, которого пара выбрала сама: его согласие на дату ещё не выбор. На дне рождения координатора нет, там ведущий;
     через агентство программу составляет оно, когда подписан договор */
  const role = () => (P().kind === 'event' ? 'host' : 'coord');
  /* вкладка нужна, когда есть кому составить программу: одному фотографу она ни к чему, а после мероприятия остаётся, только если была */
  EV.progFits = () => EV.progOn() || (!S.past && (!EV.crewOnly() || EV.asked().includes(role())));
  const boss = () => { if (agy()) return EV.progAg(); const v = vend(role()); return v && EV.settled(v.key) ? v : null; };
  /* агентство, которое ведёт мероприятие: до самого дня — когда подписан договор, после — и без отметки о нём; отзыв пишут о нём */
  EV.progAg = () => { const g = agOn(); return g && (S.past || st('agdeal').done) ? { key: `agency/${g.id}`, id: 'agency', name: `«${g.name}»`, role: 'Агентство', photo: g.cover, g: 'pl', sum: EV.agWork(g) } : null; };
  /* кто это: составит …, выбрать …, передал … */
  const WHO = { coord: ['координатор', 'координатора', 'координатору', 'координаторов'], host: ['ведущий', 'ведущего', 'ведущему', 'ведущих'], agency: ['агентство', 'агентство', 'агентству'] };
  const whoTxt = (f) => WHO[agy() ? 'agency' : role()][f];
  /* об агентстве говорим «составляет», а само оно пишет «составили» */
  const he = (b) => (b && b.id === 'agency' ? { g: 'n' } : b || {}), they = (b) => he(b).g === 'pl';
  /* S.self: пара составляет программу сама, этапы лежат в S.timing. Выбрали организатора — он берёт её за основу; отказались от него — она снова своя */
  const solo = () => !S.past && !!S.self && !boss();

  /* ---------------- что прислали и что согласовано ----------------
     S.prog: key — кто составил, due — когда пришлёт, sent и at — отправил и дошло, ok — согласовали, sig — какие времена согласованы,
     txt — его последние слова, ch — изменённые этапы, all — пожелания на весь день, ask — правка, на которую ждём ответ */
  const got = () => { const p = S.prog, b = p && p.at && boss(); return b && b.key === p.key ? p : null; };
  const sig = () => EV.timing().map((x) => [x.t, x.end, x.title, x.note || ''].join('|')).join(';');
  const agreed = (p) => !!p.ok && !p.ask && p.sig === sig();
  const ASK = 'Посмотрите, всё ли подходит.';
  /* письмо организатора: под ним в переписке стоит «Открыть программу» */
  const tell = (b, t, ms) => EV.reply(b.key, b.id, t, { ms, n: 1, go: 'plan/program' });
  setInterval(() => {
    if (S.past || !S.b || document.hidden || EV.pressed()) return;
    const b = boss(), now = Date.now(), p = S.prog; if (!b) return;
    const mine = (r) => r.key === b.key, way = (S.replies || []).filter(mine);
    if (!p || p.key !== b.key) S.prog = { key: b.key, due: now + 5000 };
    else if (!p.sent) {
      if (now < p.due || way.length || (S.outs || []).some(mine)) return;
      const L = EV.timing(), h = S.self ? `${gv(b, ['Взял', 'Взяла', 'Взяло', 'Взяли'])} вашу программу за основу` : gv(b, ['Составил программу', 'Составила программу', 'Составило программу', 'Составили программу']);
      tell(b, `${h}: начинаем в ${L[0].t}, финал в ${L[L.length - 1].end}. ${ASK}`, 3200); Object.assign(p, { sent: 1, txt: `${h}. ${ASK}` });
    } else if (way.some((r) => r.go)) return;
    else if (!p.at) p.at = now;
    else if (p.ask) { const { L, x, ch, all } = p.ask; if (L) { S.timing = L; Object.assign(p, { ok: 0, ch, all }); } Object.assign(p, { txt: x, ask: null, no: L ? 0 : 1 }); }
    /* согласовали, а потом сменилась площадка или состав: организатор присылает новую */
    else if (p.ok && p.sig !== sig()) { const x = `${gv(b, ['Обновил', 'Обновила', 'Обновило', 'Обновили'])} программу под новую смету. ${ASK}`; Object.assign(p, { ok: 0, ch: [], txt: x }); tell(b, x, 1800); }
    else return;
    EV.persist();
  }, 500);

  /* ---------------- правка словами ---------------- */
  const dur = (x) => len(x.t, x.end), q = (x) => `«${x.title}»`, put = (x, d) => { x.t = hm(mm(x.t) + d); x.end = hm(mm(x.end) + d); };
  /* этап длиннее или короче: всё, что после него, сдвигается следом */
  const stretch = (L, i, d) => { L[i].end = hm(mm(L[i].end) + d); L.slice(i + 1).forEach((x) => put(x, d)); };
  const move = (L, i, d) => (i > 0 ? stretch(L, i - 1, d) : L.forEach((x) => put(x, d)));
  const near = (a, b) => { const d = (mm(b) - mm(a) + 1440) % 1440; return d > 720 ? d - 1440 : d; };
  const mins = (n) => {
    const h = Math.floor(n / 60), m = n % 60; return { 30: 'полчаса', 60: 'час', 90: 'полтора часа' }[n]
      || [h && `${h} ${plural(h, ['час', 'часа', 'часов'])}`, m && `${m} ${plural(m, ['минуту', 'минуты', 'минут'])}`].filter(Boolean).join(' ');
  };
  /* самый длинный этап с места from до финала: за его счёт программа становится короче */
  const long = (L, from, d) => L.map((x, i) => i).filter((i) => i >= from && i < L.length - 1 && dur(L[i]) - d >= 30).sort((a, b) => dur(L[b]) - dur(L[a]) || b - a)[0];
  /* день длиннее или короче на d минут: хватает одного этапа — меняем самый длинный, нет — понемногу несколько. Отдаёт, что изменилось */
  const flex = (L, d, from = 0) => {
    const i = long(L, from, Math.max(0, -d)), T = L.map((x) => ({ ...x })), cut = new Set(); if (i !== undefined) { stretch(L, i, d); return [L[i]]; }
    for (let k = -d; k > 0; k -= 15) { const j = long(T, from, 15); if (j === undefined) return null; stretch(T, j, -Math.min(15, k)); cut.add(L[j]); }
    T.forEach((x, j) => Object.assign(L[j], x)); return L.filter((x) => cut.has(x));
  };
  const diff = (X, d) => (X.length > 1 ? `короче стали ${X.map(q).join(', ').replace(/, (?=«[^«]*$)/, ' и ')}` : `${q(X[0])} ${d < 0 ? 'короче' : 'дольше'} на ${mins(Math.abs(d))}`);
  /* закончить на d минут раньше: короче становятся этапы с места from, а не хватило их — финал; null — никак */
  const trim = (L, d, from) => { const z = L[L.length - 1], X = flex(L, -d, from); if (X || from >= L.length || dur(z) - d < 15) return X; z.end = hm(mm(z.end) - d); return [z]; };
  /* программа не выходит за часы площадки. Не помещается: организатор спросит о продлении, а своя остаётся прежней (null) */
  const fit = (L, from, ch) => {
    if (!over(L)) return ''; const b = boss(), a = L[0].t, d = len(a, L[L.length - 1].end) - len(a, till()), X = b ? flex(L, -d, from) : trim(L, d, from);
    if (!X) return b ? ` Площадка работает до ${till()}, ${gv(b, ['спрошу', 'спрошу', 'спрошу', 'спросим'])} о продлении.` : null;
    const own = X.length < 2 && ch.includes(X[0].id);
    ch.push(...X.map((x) => x.id)); return ` Площадка работает до ${till()}, поэтому ${own ? `этот этап короче на ${mins(d)}` : diff(X, -d)}.`;
  };
  /* минуты от шести утра: с них начинается день, а ночь его продолжает; when — обратно в часы. lim — когда программе пора закончиться */
  const day = (t) => (mm(t) + 1080) % 1440, when = (n) => hm(n + 360), lim = () => Math.min(day(till() || '06:00') || 1440, 1425);
  /* когда поставить новый этап, если времени не назвали: перед финалом, пока до закрытия есть запас, иначе в конце последнего длинного этапа */
  const spot = (L, d) => {
    const z = L[L.length - 1], e = day(z.t) + dur(z), x = L.slice(0, -1).filter((y) => dur(y) >= d + 30).pop();
    return e + d <= lim() ? (L.length > 1 ? day(z.t) : e) : x ? day(x.t) + dur(x) - d : Math.max(0, day(z.t) - d);
  };
  /* этап разошёлся на две части: «Торт и танцы» — это «Торт» и «Танцы», «Банкет, первый тост» дальше просто «Банкет» */
  const OURS = Object.values(D.timing).flat().map((x) => x.title), halves = (s) => { const m = OURS.includes(s) && (/^(.+) и (.+)$/.exec(s) || /^((.+), перв.+)$/.exec(s)); return m ? [m[1], cap(m[2])] : [s, s]; };
  /* новый этап встаёт на своё время. Кто шёл тогда, закончит раньше, а если до его конца ещё полчаса, продолжит после; на кого налез, те сдвигаются ровно настолько.
     fill — конца не называли: такой остаток, в минутах, этап занимает сам. Отдаёт, на сколько минут программа зашла за своё время */
  const insert = (L, N, fill = 0) => {
    const a = day(N.t), k = L.findIndex((x) => day(x.t) <= a && day(x.t) + dur(x) > a), X = L[k], left = X ? day(X.t) + dur(X) - a - dur(N) : 0; let i = X ? k : L.findIndex((x) => day(x.t) > a), e = 0;
    if (X && X.t === N.t) { if (left >= 15) X.t = N.end; } else if (X) {
      const [t, u] = halves(X.title), R = { ...X, id: `${N.id}b`, t: N.end, title: u, note: undefined }; X.end = N.t; i++;
      if (left > 0 && left <= fill) N.end = R.end; else if (left >= 30) { X.title = t; L.splice(i, 0, R); }
    }
    L.splice(i < 0 ? L.length : i, 0, N); L.forEach((x) => { const s = Math.max(e, day(x.t)), d = s - day(x.t); if (d) put(x, d); e = s + dur(x); });
    return e - lim();
  };
  /* этап убрали: до застолья день начинается позже, после него заканчивается раньше. Рядом были паузы — остальные стоят где стояли */
  const drop = (L, i) => {
    const [p, x, y] = [L[i - 1], L[i], L[i + 1]], d = dur(x), early = i <= (L.length - 1) / 2; L.splice(i, 1); if (!L.length) return '';
    if (p && y) { if (p.end !== x.t || x.end !== y.t) return ''; (early ? L.slice(0, i) : L.slice(i)).forEach((z) => put(z, early ? d : -d)); }
    return early ? `начало теперь в ${L[0].t}` : `${/финал/i.test(x.title) ? 'программа теперь до' : 'финал теперь в'} ${L[L.length - 1].end}`;
  };
  const DID = { move: 'Сдвинул', add: 'Добавил', cut: 'Убрал', set: 'Поправил', note: 'Записал', put: 'Поставил', swap: 'Поменял' };
  /* сделал: он, она, они */
  const did = (k) => { const w = DID[k], b = boss() || { g: 'm' }; return w + gv(b, ['', 'а', 'о', 'и']); };
  const FILL = /^(?:а|и|ну|теперь|тогда|ещ[её](?=\s+(?:добав|постав|встав|включ|впиш|запиш|перенес|сдвин|помен))|короче(?=,)|(?:мы|я|нам|мне)(?=\s+(?:бы|хо[чт]|нуж|над|мож|луч|реши))|давай(?:те)?|можно|хочу|хотим|хотел(?:ось|[аи])?|бы|решил[аи]?|нужно|надо|лучше|просим|прошу)[,\s]+/i;
  /* «финал убери» — то же, что «убери финал»; «не знаю, что добавить» остаётся как есть */
  const LAST = /^((?!(?:.*\s)?(?:не|что|чего|кого|как|где|когда|куда|зачем|ли)\s).+?)(?:\s+(?:хочу|хотим|надо|нужно|можно|лучше|бы))*[,\s]+((?:добав|убер|убра|удал|вычеркн)[а-яё]*)$/i;
  const bare = (s) => { let t = s.replace(/[\s,]*пожалуйста[\s,]*/gi, ' ').trim(), u; do { u = t; t = t.replace(FILL, ''); } while (t !== u); return t.replace(/[\s,.!]+$/, '').replace(LAST, (m, a, b) => `${b} ${low(a)}`); };
  const ADD = /^(?:добав|постав|включ|вставь|вставить|впиш|запиш)[а-яё]*\s*/i, CUT = /^(?:убер|убрать|удал|вычеркн|исключ)[а-яё]*\s*|^(?:не\s+(?:хотим|хочу|нуж(?:ен|на|но|ны)|надо)|без)\s+|\s+не\s+(?:нуж(?:ен|на|но|ны)|надо)$/i;
  const TAIL = /\s*(?:в|из|на)\s+(?:программ[а-яё]*|тайминг[а-яё]*|расписани[а-яё]*|план[а-яё]*)|(?:^|\s)(?:этап|пункт|этот|эту|это|его|е[её]|совсем|вообще|чтобы)(?=\s|$)/gi;
  /* «до 20:00» и «закончить в 20:00» говорят о конце, «с 17 до 20» и о начале, и о конце; «с 16:30 на 17:00» — это на 17:00 */
  const TIME = new RegExp(CLOCK, 'i'), WAS = /(?:^|\s)с\s+\d{1,2}(?:[:.]\d\d)?\s+(?=на\s+\d)/i;
  /* «два часа», «пару часов», «1,5 часа», «в семь вечера», «с семи до девяти», «в час дня» и «в полночь» — цифрами, дальше разбираем только цифры */
  const NUM = [['один', 'одного'], ['два', 'двух', 'пару'], ['три', 'трех'], ['четыре', 'четырех'], ['пять', 'пяти'], ['шесть', 'шести'], ['семь', 'семи'], ['восемь', 'восьми'], ['девять', 'девяти'], ['десять', 'десяти'], ['одиннадцать', 'одиннадцати'], ['двенадцать', 'двенадцати']];
  const WNUM = NUM.flat().sort((a, b) => b.length - a.length).join('|').replace(/трех/g, 'тр[её]х').replace(/четырех/g, 'четыр[её]х'), num = (w) => NUM.findIndex((x) => x.includes(w.toLowerCase().replace(/ё/g, 'е'))) + 1;
  const HOURS = new RegExp(`(^|\\s)(${WNUM})(?=\\s+(?:с\\s+половиной\\s+)?час)`, 'gi'), ATNUM = new RegExp(`(^|\\s)(в|к|до|с|на)\\s+(${WNUM})(?:\\s+(тридцать|пятнадцать|сорок\\s+пять))?(?=[\\s,.]|$)(?!\\s+(?:раз|гост|чел|этап|част|стол|тан|песн|подрядчик|минут|дн|бло|конкурс))`, 'gi');
  const digits = (s) => s.replace(HOURS, (m, a, w) => a + num(w)).replace(ATNUM, (m, a, p, w, x) => `${a}${p} ${num(w)}${x ? `:${{ т: 30, п: 15, с: 45 }[x[0].toLowerCase()]}` : ''}`)
    .replace(/(\d{1,2})(?:[.,]5|\s+с\s+половиной)\s+час[а-яё]*/gi, (m, n) => `${n} ${plural(n, ['час', 'часа', 'часов'])} 30 минут`).replace(/(^|\s)(на|в|к)\s+час(?=\s+(?:\d|дня|ночи))/gi, '$1$2 1 час').replace(/пол(?:ноч|уноч)[а-яё]*/gi, '00:00');
  /* «на 2 часа» — сколько, «в 2 часа» и «на 2 часа дня» — когда; пять часов и больше — сколько, только если сказано «позже» или «дольше» */
  const DAYP = '(?!\\s+(?:утра|дня|вечера|ночи))(?![а-яё])', AMT = new RegExp(`(?:^|\\s)на\\s+(\\d{1,2})\\s+час(?:а|ов)?${DAYP}`, 'i'), DIR = / (?:(?:по)?позже|позднее|(?:по)?раньше|(?:по)?дольше|(?:по)?длиннее|(?:по)?короче|продл|увелич|сократ|уменьш)/;
  /* «сократить до часа» — сколько всего; «добавьте полчаса к банкету» и «уберите час в конце» — дольше и короче, а не новый этап и не минус этап */
  const FULL = new RegExp(`(?:^|\\s)до\\s+(?:(часа)|(получаса)|(полутора\\s+часов)|(\\d{1,2})\\s+час(?:а|ов))${DAYP}`, 'i'), GIVE = /^(?:добав|прибав|накин|убер|убав)[а-яё]*\s+(?:ещ[её]\s+)?(час|полчаса|полтора\s+часа|\d{1,2}\s*(?:мин|час)[а-яё]*)(?:\s+(?:в\s+(?:конце|начале)$|(?:на|ко?|для|во?|из|от)\s+)?|$)/i;
  /* «первый танец в 7:30» — это вечером: из двух времён берём ближайшее; «07:30» и «7:30 утра» сказаны точно */
  const clk = (s, ref) => { const z = clock(s, ref), m = z && mm(z) < 720 && !/(?:^|\s)0\d[:.]|утра|ночи/.test(s) && [z, hm(mm(z) + 720)]; return m && Math.abs(mm(m[1]) - mm(ref)) < Math.abs(mm(z) - mm(ref)) ? m[1] : z; };
  const MORN = / (?:сборы|завтрак|макияж|прическ|выкуп|невест|утренн|загс|церемони|регистрац|роспис|венчан|прогулк|фотосесс)/;
  const full = (s) => { const m = FULL.exec(s); return !m ? 0 : m[1] ? 60 : m[2] ? 30 : m[3] ? 90 : m[4] * 60; };
  const UPTO = /(?:^|[\s,]+)(?:(?:и\s+)?(?:закон[а-яё]*|заверш[а-яё]*)\s+(?:в|к|до)|до)\s+(\d{1,2}(?:[:.]\d\d)?(?:\s+час(?:а|ов)?)?(?:\s+(?:утра|дня|вечера|ночи))?)(?=[\s,.]|$)/i;
  /* «добавьте выездную церемонию» встаёт в программу как «Выездная церемония», «фокусника» — как «Фокусник» */
  const CASE = [[/ую$/, 'ая'], [/юю$/, 'яя'], [/у$/, 'а'], [/ю$/, 'я'], [/(ник|ист|щик|чик|тор)а$/, '$1']], SAME = /(?:шоу|меню|интервью|чаю)$/i, BEFORE = /(?:ую|юю)$|^(?:ещ[её]|(?:наш|ваш|одн|мо|сво)[ую])$/i;
  const nomi = (s) => s.split(/(\s+и\s+|,\s*)/).map((part) => {
    let on = true; return part.split(' ').map((w) => { const r = on && !SAME.test(w) && CASE.find(([re]) => re.test(w)); on = on && BEFORE.test(w); return r ? w.replace(...r) : w; }).join(' ');
  }).join('');
  /* в своей программе правим сами, поэтому слова о самой правке и обо всём дне отделяем от названия этапа */
  const TURN = /(?:сдвин|перенес|продл|сократ|удлин|увелич|уменьш)/i, IDLE = /^(?:(?:сдвин|перенес|продл|сократ|удлин|увелич|уменьш|помен|измен|поправ|сдела|буд[еу]|свадьб|праздник|мероприят|(?:по)?(?:позж|поздн|раньш|дольш|короч)|(?:по)?длинн)[а-яё]*|пусть|вес[ья]|вся|вс[её]|день|дня|вечер|чуть|немного|бы)$/i;
  const SMALL = /^(?:.{1,3}|хо[чт][а-яё]*|лучше|давай(?:те)?|можно|нужно|пример[а-яё]*|где-то|ровно|потом|сразу|гост[а-яё]*|постав[а-яё]*|нач[а-яё]*|ид[её]т|дл[ия][а-яё]*|\d.*)$/i;
  const EDGE = /^(?:(?:на|в|к|с|и|а|наш[аеу]?)(?:\s+|$))+|(?:\s+(?:на|в|к|с|и))+$/gi, ALSO = /^(?:ещ[её]|также|туда|тогда)(?:\s+|$)(?:од(?:ин|на|ну|но)(?:\s+|$))?/i;
  /* о каком этапе первые слова: «первого танца» — это «Первый танец и программа», одного «первого» мало. k — сколько слов ушло на его название */
  const ORD = /^(?:перв|втор|трет|посл)/, whose = (W, L) => {
    const A = []; let r = null, z;
    for (let k = 0; k < W.length && !/^(?:после|перед|до)$/i.test(W[k]); k++) {
      const w = low(W[k].replace(/[^а-яёa-z0-9-]/gi, '')).replace(/^танц(?:а|ем)$/, 'танец'), named = L.some((x) => low(x.title) === w); if ((SMALL.test(w) && !named) || A.some((a) => a.slice(0, 4) === w.slice(0, 4))) continue; A.push(w);
      L.forEach((x, i) => x.title.split(/\s+и\s+|,\s*/).forEach((y) => {
        const n = A.filter((a) => low(y) === a || like(a, [y], (t) => t)); if (n.length * 2 < A.length || !n.some((a) => !ORD.test(a)) || A.some((a) => ORD.test(a) && !n.includes(a))) return;
        if (!r || (n.length > r.n.length && r.n.every((a) => n.includes(a)))) r = { i, k: k + 1, n };
      }));
    }
    for (const T = r ? low(L[r.i].title).split(/[\s,]+/) : []; r && W[r.k] && !/^и$/i.test(W[r.k]) && SMALL.test(W[r.k]) && T.includes(low(W[r.k]));) r.k++;
    while (r && /^и$/i.test(W[r.k]) && (z = whose(W.slice(r.k + 1), [L[r.i]]))) r.k += 1 + z.k;
    return r;
  };
  /* «после торта», «перед тортом», «между банкетом и первым танцем» — место нового этапа, а не его название. i — у какого этапа встать, up — перед ним, mid — посреди него,
     raw — та же просьба без этих слов; нет такого этапа — null. «За час до торта» (away) — уже не место, а время: ставим на него сами, а не поняли, сколько это, спросим */
  const PLACE = /[\s,]+(?:(?:сразу|прямо|где-то|уже)\s+(?:же\s+)?)?(после|перед|до|между)\s+/gi, AWAY = /\s(?:за|через)\s+((?:\S+\s+)?(?:(?:пол)?час|минут)[а-яё]*)$/i, MORE = /^(?:(?:и|на|у|во?|со?|под|для|от|из|за|к|по|при|без)\s|\d|пол|час)/i;
  const place = (raw, L) => {
    for (const m of raw.matchAll(PLACE)) {
      const W = raw.slice(m.index + m[0].length).split(/\s+/), head = raw.slice(0, m.index), two = /между/i.test(m[1]), j = two ? W.findIndex((w) => /^и$/i.test(w)) : 0;
      const x = j >= 0 && whose(two ? W.slice(0, j) : W, L), y = x && (two ? whose(W.slice(j + 1), L) : x); if (!y) continue; const far = AWAY.exec(head), up = /перед|до/i.test(m[1]), n = far && !two && longer(`на ${far[1]}`), X = L[x.i];
      /* «за час до торта» — от его начала, «через час после банкета» — от конца, если не сказано иначе: «после начала», «до конца» */
      const end = up ? /^(?:кон[ец]|оконч|заверш)/i.test(W[0]) : !/^(?:начал|старт)/i.test(W[0]);
      if (far) return { away: 1, raw: n ? `${head.slice(0, far.index)} в ${when(Math.max(0, day(X.t) + (end ? dur(X) : 0) + (up ? -n : n)))}` : '' };
      const left = W.slice((two ? j + 1 : 0) + y.k).join(' '), own = head.replace(ADD, '').replace(ALSO, '').replace(TAIL, ' ').replace(TIME, ' ').replace(LONG, ' ').split(/\s+/).some((w) => w && !SMALL.test(w));
      return { i: Math.min(x.i, y.i), up, mid: two && x.i === y.i, raw: `${head} ${own && !MORE.test(left) ? '' : left}`.trim() };
    }
    return null;
  };
  /* время на этом месте: этап, который назвали, стоит где стоял, минуты отдаёт сосед; до закрытия не помещается — отдаёт сам */
  const seat = (L, { i, up, mid }, d) => {
    const X = L[i], Y = L[i - 1], a = day(X.t), b = a + dur(X), y = Y ? day(Y.t) + dur(Y) : 0; if (mid && dur(X) >= d + 45) return a + Math.floor((dur(X) - d) / 30) * 15;
    const C = up ? [!Y || a - d >= day(Y.t) + 30 ? Math.max(0, a - d) : y, y] : [b, dur(X) >= d + 30 ? b - d : b];
    return C.find((t) => { const T = L.map((x) => ({ ...x })), N = { id: '', t: when(t), end: when(t + d), title: '', who: [] }, o = insert(T, N, 30); return o <= 0 || trim(T, o, T.indexOf(N) + 1); }) ?? C[0];
  };
  const HOUR = 'Напишите, во сколько, и я поставлю.', WHAT = 'Что добавить в программу и во сколько?', stages = () => { const p = got() || {}; return (p.ask && p.ask.L) || EV.timing(); };
  /* «после торта добавь фейерверк» — то же, что «добавь фейерверк после торта» */
  const MID = /^((?:(?:сразу|прямо)\s+)?(?:после|перед|до|между)\s+(?!\d).+?)[\s,]+((?:добав|постав|вставь|вставить|впиш)[а-яё]*)\s+(.+)$/i;
  let need = '';   // что ставим: время в ответ на «во сколько?» — об этом
  const askAt = (raw) => { const m = [...raw.matchAll(PLACE)][0]; need = m ? raw.slice(0, m.index).replace(AWAY, '').trim() : ''; return { no: 1, t: HOUR }; };
  /* «перенеси торт после банкета», «поменяй местами торт и танец»: меняется порядок, а длится всё столько же */
  const LAY = /^(?:перенес|перестав|передвин|сдвин|постав)[а-яё]*\s+/i, SWAP = /(?:^|\s)(?:местами|(?:помен|обмен|перестав|смен)[а-яё]*)(?=\s|$)/gi;
  const order = (raw) => {
    const L = stages().map((x) => ({ ...x })), T = [...L]; let a, b = -1;
    if (/(?:^|\s)местами(?:\s|$)/i.test(raw)) {
      const W = raw.replace(SWAP, ' ').trim().split(/\s+/), j = W.findIndex((w) => /^(?:и|с|со)$/i.test(w)), x = j > 0 && whose(W.slice(0, j), L), y = x && whose(W.slice(j + 1), L); if (!y || x.i === y.i) return null;
      [a, b] = [x.i, y.i].sort((i, k) => i - k); T[a] = L[b]; T[b] = L[a];
    } else {
      const P = LAY.test(raw) && place(raw, L), x = P && !P.away && !P.mid && whose(P.raw.replace(LAY, '').split(/\s+/), L); if (!x || x.i === P.i) return null;
      a = x.i; T.splice(a, 1); T.splice(T.indexOf(L[P.i]) + (P.up ? 0 : 1), 0, L[a]);
    }
    const lo = T.findIndex((x, i) => x !== L[i]); if (lo < 0) return { no: 1, ord: 1, t: `Так и есть: ${q(L[a])} в ${L[a].t}.` };
    let s = day(L[lo].t); T.slice(lo, T.findLastIndex((x, i) => x !== L[i]) + 1).forEach((x) => { const d = dur(x); x.t = when(s); s += d; x.end = when(s); });
    return { k: 'move', ord: 1, L: T, id: L[a].id, ch: [L[a].id, ...(b < 0 ? [] : [L[b].id])], all: (got() || {}).all, t: b < 0 ? `${did('put')} ${q(L[a])} на ${L[a].t}.` : `${did('swap')} местами: ${q(L[b])} в ${L[b].t}, ${q(L[a])} в ${L[a].t}.` };
  };
  function change(text, id) {
    const raw = digits(bare(text.replace(/[?\s]+$/, ''))), o = (solo() || boss()) && order(raw); if (o) return o;
    const m = solo() && MID.exec(raw), s = m ? `${m[2]} ${m[3]} ${m[1]}` : raw, P = ADD.test(s) && !GIVE.test(s) && place(s, stages()), r = P && (P.away ? (solo() || boss()) && (P.raw ? edit(P.raw, id) : askAt(raw)) : edit(P.raw, id, P));
    return r && (r.k === 'add' || (r.no && !r.k)) ? { ...r, put: 1 } : edit(raw, id);
  }
  /* что получится: L — новая программа, ch — изменённые этапы, t — ответ словами; no — отказ, программа прежняя. P — место нового этапа, если его назвали */
  function edit(raw, id, P) {
    const p = got() || {}, L = stages().map((x) => ({ ...x })), ch = [], s = ` ${raw.toLowerCase().replace(/ё/g, 'е')} `, n = L.length - 1;
    const give = GIVE.exec(raw), cut = CUT.test(raw), all = raw.replace(GIVE, '').replace(ADD, '').replace(CUT, '').replace(TAIL, ' ').replace(WAS, ' ').trim(), am = AMT.exec(all), h = am && (am[1] < 5 || DIR.test(s)) ? am[1] * 60 : 0, said = h ? all.replace(AMT, ' ') : all;
    const u = UPTO.exec(said), both = !!u && TIME.test(said.replace(UPTO, ' ')), core = said.replace(UPTO, both ? ' ' : ' к $1').trim();
    const time = TIME.test(core), rest = core.replace(TIME, ' '), full0 = rest.replace(LONG, ' ').replace(FULL, ' ').replace(/\s+/g, ' ').replace(/^[\s:,«]+|[\s:,»]+$/g, ''), also = ADD.test(raw) && ALSO.test(full0), name = cap(solo() && !cut && !ADD.test(raw) ? full0.split(' ').filter((w) => !IDLE.test(w)).join(' ').replace(EDGE, '') : full0.replace(ALSO, ''));
    const find = (x) => { const y = like(x, L, (z) => z.title); return y ? L.indexOf(y) : -1; }, own = id ? L.findIndex((x) => x.id === id) : give && /начале$/.test(raw) ? 0 : -1, at0 = find(name), other = also || (P || (solo() && time)) && at0 >= 0 && !TURN.test(raw) && name.split(/[\s,]+/).some((w) => !SMALL.test(w) && !like(w, [L[at0]], (z) => z.title)), at = other ? -1 : at0;
    const by = h + longer(give ? `на ${give[1]}` : rest), later = / (?:позже|попозже|позднее)/.test(s) || (/ (?:сдвин|перенес)/.test(s) && (!!by || raw.split(/\s+/).length < 4)), sooner = / (?:раньше|пораньше)/.test(s), less = (cut && !!by) || / (?:короче|покороче|сократ|уменьш|убав)/.test(s), more = (!!give && !less && (at >= 0 || !name)) || / (?:(?:по)?дольше|(?:по)?длиннее|продл|увелич|побольше времени)/.test(s), stop = / (?:закон[чк]|заверш)/.test(s), end = !!u || stop || / (?:конец|финал)/.test(s), start = / (?:нач|старт|сбор(?!ы))/.test(s);
    /* «поставьте банкет на 17:00» сдвигает этап, который уже есть, а «финал в 22:00» — это конец всего дня */
    /* «добавь торт», а «Торт и танцы» уже стоят: со временем двигаем их, без времени говорим, что есть */
    if (P && !name && (solo() || boss())) return { no: 1, t: WHAT };
    const has = solo() && at >= 0 && L[at].title.toLowerCase().split(/\s+и\s+|,\s*/).some((x) => x === low(name) || x === low(nomi(name))); if (has && !time && !give && ADD.test(raw)) return { no: 1, t: `${q(L[at])} уже в программе, в ${L[at].t}.` };
    const add = ADD.test(raw) && !(at >= 0 && (give || has || /^постав/i.test(raw))), fin = at === n && time && !later && !sooner && / финал/.test(s), i = own >= 0 ? own : add || fin ? -1 : at, A = L[i];
    const res = (k, t, from = 0) => { const f = fit(L, from, ch); return f === null ? { no: 1, t: `Не помещается: площадка работает до ${till()}.` } : { k, L, ch, id: A ? A.id : end && !both ? L[L.length - 1].id : '', all: p.all, t: `${did(k)} ${t}.${f}` }; };
    /* этап, о котором речь, или весь день длиннее на d; t — что сказать, no — почему нельзя */
    const grow = (d, t, no) => {
      const X = !d ? [] : !A ? flex(L, d) : dur(A) + d < 15 ? null : [A]; if (!X) return { no: 1, t: no }; if (A) stretch(L, i, d);
      ch.push(...(A ? [A] : X).map((x) => x.id)); return res('set', t(X), L.indexOf(A || X[X.length - 1]) + 1);
    };
    const now = () => `время: теперь с ${L[0].t} до ${L[n].end}`;
    if (cut && !by && A && n > (boss() ? 1 : 0) && (!name || at === i)) return res('cut', [q(A), drop(L, i)].filter(Boolean).join(', '));
    if (solo() && cut && !A && /^(?:программ|расписани|тайминг|вс[её]$)/i.test(name)) return { no: 1, t: 'Напишите, какой этап убрать.' };
    if (solo() && !A && !add && !start && !end && name && (cut || TURN.test(raw))) return { no: 1, t: `Этапа «${nomi(name)}» в программе нет.` };
    const z = clk(core, A ? A.t : add ? (MORN.test(s) ? '13:00' : '19:00') : both ? L[0].t : end ? L[n].end : start ? L[0].t : MORN.test(s) ? '13:00' : '19:00'), last = A ? A.end : L[n].end, Z = both ? null : end && time ? clk(core, last) : stop && (later || sooner) ? hm(mm(last) + (by || 30) * (sooner ? -1 : 1)) : null, E = both ? clk(` к ${u[1]}`, z || '19:00') : null;
    /* новый этап: со временем встаёт на него, с местом — туда, без них ближе к финалу */
    if (name && (add ? !A || time : time && !A && !later && !sooner && !start && !end && !more && !less)) {
      const t = z || when(P ? seat(L, P, by || 30) : spot(L, by || 30)), N = { id: `a${Date.now()}`, t, end: E || hm(mm(t) + (by || 30)), title: nomi(name), who: [] };
      insert(L, N, E ? 0 : P && P.mid ? 15 : 30); ch.push(N.id); return { ...res('add', `${q(N)} в ${N.t}`, L.indexOf(N) + 1), at: !!z, id: N.id };
    }
    const tight = (j, d) => { const B = L[j - 1]; return B && dur(B) + d < 15 && { no: 1, t: `Раньше не получится: в ${B.t} ${q(B)}. ${gv(boss(), ['Могу', 'Могу', 'Могу', 'Можем'])} сдвинуть весь день.` }; };
    /* с … до … */
    if (z && E) {
      const f = A ? i : 0, d = near(L[f].t, z), no = tight(f, d); if (no) return no; move(L, f, d);
      const e = near(A ? A.end : L[n].end, E); return grow(e, (X) => (A ? `${q(A)}: теперь с ${A.t} до ${A.end}` : `${now()}${X.length ? `, ${diff(X, e)}` : ''}`), 'Так коротко не получится.');
    }
    /* дольше или короче, на сколько-то или до скольки-то часов всего. «Банкет на 3 часа» и «пусть идёт 3 часа» — тоже сколько всего */
    const D = A ? dur(A) : len(L[0].t, L[n].end), is = !!A && !!by && !(more || less || later || sooner || time) && (at === i || / (?:идет|длит)/.test(s)) && !/ (?:за|до|после|перед|через) /.test(s);
    const sum = is ? by : more || less ? full(raw) : 0, tot = is || (sum && (A ? sum <= 240 : less) && (less ? sum < D : sum > D));
    if (tot || ((more || less) && !Z)) {
      const d = tot ? sum - D : (by || 30) * (less ? -1 : 1); if (!d) return { no: 1, t: `Так и есть: на ${q(A)} ${mins(D)}.` };
      return grow(d, (X) => (X.length > 1 ? `${now()}, ${diff(X, d)}` : `${q(X[0])}: теперь с ${X[0].t} до ${X[0].end}`), A ? `Короче не получится: на ${q(A)} всего ${mins(D)}.` : `На ${mins(-d)} короче не получится, если ничего не убирать. Напишите, без какого этапа обойтись.`);
    }
    /* закончить в … */
    if (Z) {
      const d = near(A ? A.end : L[n].end, Z);
      if (!d) return { no: 1, t: `Так и есть: ${A ? `${q(A)} до` : 'финал в'} ${Z}.` };
      if (!A && d > 0 && till() && len(L[0].t, Z) > len(L[0].t, till())) return { no: 1, t: `Площадка работает до ${till()}, позже закончить не получится.` };
      return grow(d, (X) => (A ? `${q(A)}: теперь до ${Z}` : `финал: теперь в ${Z}, ${diff(X, d)}`), `Так рано закончить не получится: ${A ? `${q(A)} начинается в ${A.t}` : 'этапы станут слишком короткими'}.`);
    }
    /* начать в … , раньше, позже: этап и всё, что после него, или весь день */
    if (z || later || sooner) {
      const j = A ? i : 0, d = z ? near(L[j].t, z) : (by || 30) * (sooner ? -1 : 1), no = tight(j, d);
      if (!d) return { no: 1, t: `Так и есть: ${A ? q(A) : 'начало'} в ${L[j].t}.` };
      if (no) return no;
      const f0 = L[n].end; move(L, j, d); if (A) ch.push(A.id); const r = res('move', A ? `${q(A)} на ${A.t}` : `начало на ${L[0].t}`, j);
      return r.no || L[n].end === f0 ? r : { ...r, t: r.t.replace('.', `, финал теперь в ${L[n].end}.`) };
    }
    /* остальное записываем словами: к этапу или на весь день. В своей программе заметок нет, только этапы, время и кто отвечает */
    if (solo()) return { no: 1, k: 'note', t: 'Могу добавить этап, убрать его, сдвинуть, сделать длиннее или короче. Напишите, какой.' };
    const t = cap(raw); if (A) { A.note = A.note ? `${A.note}. ${t}` : t; ch.push(A.id); return res('note', `к этапу ${q(A)}`); }
    return { k: 'note', L, ch, all: [...((p.ask && p.ask.all) || p.all || []), t], t: `${did('note')}, ${gv(boss(), ['учту', 'учту', 'учту', 'учтём'])} весь день.` };
  }
  /* «Можно начать позже?» — тоже правка, «Кто встречает гостей?» — вопрос */
  const asks = (t, r) => EV.isAsk(EV.normT(t), t) && (r.k === 'note' || !/^(?:(?:а|и|ну)\s+)?(?:можно|можем|можете|могли|не могли|получится)\s/i.test(t));
  /* правка уходит организатору в переписку, он отвечает и меняет программу */
  const FROM = ['По программе', 'К этапу '];
  function send(text, id) {
    const b = boss(), x = id && EV.timing().find((y) => y.id === id), t = text.trim(); if (!b || !t) return;
    const say = `${x ? `${FROM[1]}${q(x)}` : FROM[0]}: ${low(t)}`, r = change(t, id); if (asks(t, r)) return EV.sayTo(b.key, say);
    EV.post(b.key, b.id, 'me', say); take(b, r, t);
  }
  function take(b, r, t) {
    const p = got(), a = (p && p.ask) || {}, w = r.no ? r.t : `${r.t} ${ASK}`;
    if (p) { p.ask = { t, x: w, L: r.no ? a.L : r.L, ch: [...(a.ch || []), ...(r.ch || [])], all: r.all || p.all }; tell(b, w, 3600); }
    else { if (r.L) S.timing = r.L; EV.reply(b.key, b.id, `${they(b) ? 'Учтём' : 'Учту'} в программе.`, { n: 1, q: 1 }); }
    EV.persist();
  }
  function agree(b, p) {
    Object.assign(p, { ok: Date.now(), sig: sig(), ch: [], no: 0 });
    EV.reply(b.key, b.id, `Отлично! ${they(b) ? 'Разошлём' : 'Разошлю'} её всем подрядчикам.`, { n: 1, q: 1 }); EV.persist();
  }
  /* о программе написали прямо в переписке: согласие, правку и вопрос о ней организатор понимает сам. true — он уже отвечает */
  const PROG = / (?:тайминг|расписани|программ|план дня )/, DAY = / (?:начать|начнем|начало|закончить|закончим|финал) /;
  const FINE = /^ (?:(?:да|все|и|мы|нам|нас|меня|мне|программ[ау]|ее|очень|полностью|спасибо|ок|хорошо|отлично|супер|верно|подходит|устраивает|нравится|утвержда(?:ем|ю)|соглас(?:овано|ована|овали|овываем|уем|ны|ен|на)) )+$/, YES = / (?:подходит|устраивает|нравится|утвержда[а-я]+|соглас[а-я]+|все (?:ок|хорошо|отлично|супер|верно)) /;
  const ASIDE = / (?:созвон|позвон|звон|встре|просмотр|договор|оплат|предоплат|стои|приез|приед|подъе|ведущ|фотограф|видеограф|музыкант|декор|кейтеринг|площадк|автобус|трансфер)/;
  /* ясная правка: что-то добавить, убрать, сдвинуть. «Банкет на 20» без глагола скорее о гостях */
  const COUNT = /(?:^|\s)на\s+\d{1,2}(?![\d:.]*\d)(?!\s*(?:мин|час|утра|дня|вечера|ночи))/i, SHIFT = / (?:сдвин|перенес|постав|нач[ан]|закон|заверш|финал)/;
  const fixes = (text, T, r) => {
    if (asks(text, r) || (COUNT.test(text) && !SHIFT.test(T))) return false; if (r.ord) return true; const on = PROG.test(T);
    return ['add', 'note'].includes(r.k) ? ADD.test(bare(text)) && (on || !!r.at) : on || DAY.test(T) || !!like(digits(bare(text)).replace(LONG, ' ').replace(TIME, ' '), EV.timing(), (x) => x.title);
  };
  EV.progHear = (key, text) => {
    const b = !S.past && boss(); if (!b || b.key !== key || FROM.some((s) => text.startsWith(s))) return false;
    const p = got(), T = EV.normT(text), on = PROG.test(T), r = change(text), ask = asks(text, r), last = (((S.talks || {})[key] || {}).msgs || []).filter((m) => m.w === 'them').pop() || {};
    if (p && !p.ask && !agreed(p) && !ask && (on || last.go) && FINE.test(T) && YES.test(T)) { agree(b, p); return true; }
    if (ASIDE.test(T)) return false;
    if (fixes(text, T, r)) { take(b, r, bare(text)); return true; }
    if (!on || !(ask || / (?:где|когда|готов|пришл|покаж|скин|отправ)/.test(T))) return false;
    if (p && agreed(p)) tell(b, `Программу вы согласовали, ${they(b) ? 'разошлём' : 'разошлю'} её всем подрядчикам.`);
    else if ((S.prog || {}).sent) tell(b, `Программа уже у вас. Если нужно что-то поменять, напишите, ${they(b) ? 'поправим' : 'поправлю'}.`);
    else EV.reply(b.key, b.id, they(b) ? 'Составляем, сегодня пришлём на согласование.' : 'Составляю, сегодня пришлю на согласование.');
    EV.persist(); return true;
  };

  /* ---------------- задача и ответы Брифика ---------------- */
  EV.progOn = () => !!(S.self || (S.past ? S.prog && S.prog.at : got()));
  EV.progTask = () => { const p = !S.past && got(), b = p && boss(); return !p || p.ask ? null : { id: 'prog', r: 2, i: 90, due: '', who: 'me', t: 'Согласовать программу дня', note: `${b.id === 'agency' ? 'Агентство ' : ''}${b.name} ${gv(he(b), ['прислал', 'прислала', 'прислало', 'прислали'])} её на согласование`, go: ['plan/program', 'Открыть программу'], lock: 1, now: 1, v: b, done: agreed(p) }; };
  EV.progOk = () => { const p = got(), b = boss(); if (!p || p.ask || agreed(p)) return; EV.post(b.key, b.id, 'me', 'Программу согласовали, всё подходит.'); agree(b, p); };
  /* где сейчас программа, одной фразой */
  EV.progSay = () => {
    const b = boss(), p = got(), L = EV.timing(); if (solo()) return `Программу дня вы составили сами: с ${L[0].t} до ${L[L.length - 1].end}.`;
    if (!b) return `Программу дня составит ${agy() ? `агентство${EV.agNow() ? ` «${EV.agNow().name}»` : ''} после договора` : `${whoTxt(0)}, когда вы его выберете`}. Или составьте её сами.`;
    if (!p) return `${b.name} ${they(b) ? (S.self ? 'дополнят вашу программу и пришлют' : 'составляют программу и пришлют') : S.self ? 'дополнит вашу программу и пришлёт' : 'составляет программу и пришлёт'} её вам.`;
    /* правки ещё у организатора: согласовывать можно только новую версию. L пустой, когда он ответит «нет» и версия останется прежней */
    if (p.ask) return `${b.id === 'agency' ? 'Агентство ' : ''}${b.name} ${p.ask.L ? (they(b) ? 'вносят ваши правки. Пришлют новую версию, и её' : 'вносит ваши правки. Пришлёт новую версию, и её') : `${they(b) ? 'смотрят вашу правку. Ответят' : 'смотрит вашу правку. Ответит'}, и программу`} можно будет согласовать.`;
    return `Программу ${gv(he(b), ['составил', 'составила', 'составило', 'составили'])} ${b.id === 'agency' ? 'агентство ' : ''}${b.name}${agreed(p) ? ', вы её согласовали. Подрядчики её получат.' : '. Согласуйте её, и она уйдёт подрядчикам.'}`;
  };
  /* ответ на вопрос о программе: пока организатора нет, рядом оба пути, а одному фотографу программа ни к чему */
  const MYSELF = 'Составим программу сами';
  EV.progAsk = () => (EV.progFits() ? { t: EV.progSay(), go: 'plan/program', c: S.past || S.self || boss() ? [] : [agy() ? '' : `Покажи ${WHO[role()][3]}`, MYSELF].filter(Boolean) } : { t: `Программы дня здесь нет: вы подбираете только ${EV.partsTxt(EV.asked(), 2)}. О времени договоритесь в переписке.`, c: [] });
  /* сказали Брифику: есть организатор — передаёт ему на «вы», составляют сами — правит он, программы ещё нет — запоминает */
  let back = null;   // последняя правка своей программы словами: «верни как было» сразу после неё возвращает прежние этапы
  const REDO = /^ (?:(?:нет|ой|а|ну|лучше|не надо) )*(?:верни|верните|вернуть|отмени|отмените|отменить|отмена)(?: (?:как|было|обратно|назад|это|все))* $/;
  const TY = /^(?:Сдвинь|Добавь|Поставь|Включи|Сделай|Убери|Удали|Вычеркни|Начни|Закончи|Перенеси|Продли|Сократи|Измени|Поменяй|Переставь|Передвинь|Запиши)(?=\s)/, toBoss = (b) => (b.id === 'host' && b.g === 'f' ? 'ведущей' : whoTxt(2));
  const onPage = () => EV.cur() === 'plan' && EV.args()[0] === 'program';
  EV.progTell = (text, id) => {
    const t = cap(/\?\s*$/.test(text) ? text.trim() : bare(text)), b = boss(), out = { go: 'plan/program', c: [] };
    if (ADD.test(t) && !t.replace(ADD, '').replace(TAIL, ' ').replace(TIME, ' ').trim()) return { t: WHAT, c: [] };
    if (b) { const x = t.replace(TY, '$&те'); send(x, id); return { t: `Передал ${toBoss(b)}: «${x}».`, ...out }; }
    /* отказ на самой странице программы ничего на ней не меняет: чат остаётся, иначе на телефоне ответа не видно */
    const r = change(t, id), was = S.timing; if (r.no) return { ...(onPage() ? { c: [] } : out), t: r.t }; S.timing = r.L; EV.persist();
    if (!S.self) return { t: `Записал: «${t}». Это войдёт в программу.`, ...out }; back = { t: r.t, was }; return { t: r.t, fn: () => { nav('plan/program'); setTimeout(() => seen(r.id), 80); }, c: ['Вернуть как было'] };
  };
  /* спросили его о самой программе и больше ни о чём: где она, кто составит, готова ли, можно ли короче */
  const WORDS = 'а и в ну да же ли не мне нам я мы вы у нас наш* эт* ее она уже сейчас пожалуйста все всю очень как* когда где кто что с за по про есть найти дня вечера праздника свадьбы мероприятия буд* хо* нужн* надо можно покаж* показ* откр* посмотр* пришл* присл* готов* дела* сдела* состав* соглас* утвер* подход* устраив* нрав* помен* измен* поправ* печат* распечат* напечат* скач* расскаж* отвеча* коро* покоро* дольше подольше программ* тайминг* расписани*';
  const ONLY = new RegExp(`^ (?:(?:${WORDS.replace(/\*/g, '[а-я]*').replace(/ /g, '|')}) )+$`), reach = EV.reach, hour = EV.hourAnswer;
  const OTHER = / (?:музык|дидж|dj|саксофон|групп|техник|звук|свет |агентств|организатор|алкогол|тысяч|руб|млн|₽|расход|смет|закладк|вариант|фильтр|дат[аыу] |стол)/;
  const WHOLE = / (?:свадьб|праздник|мероприят)[а-я]* /, ORDER = / (?:после|перед|между|местами) /;
  const ELSE = / (?:напиш|напомн|переда|скаж|спрос|сообщ|попрос|уточн|узна|гост|челов|бюджет|задач)/;
  /* «составим сами», «поручи программу координатору», «отправь программу маме» */
  const HE = '(?:координатор|организатор|ведущ|агентств)[а-я]*', NOHE = new RegExp(` без ${HE}`, 'g'), HES = new RegExp(` ${HE} `), ME = / (?:сам|сама|сами|самим|самому|самостоятельно) /;
  const OWN = (T) => { const t = T.replace(NOHE, ' сами'); return ME.test(t) && !HES.test(t) && (PROG.test(t) || /^ (?:(?:а|и|ну|да|нет|мы|я|нам|мне|ее|это|все|лучше|давай(?:те)?|можно|можем|могу|бы|сам[аи]?|самим|самому|самостоятельно|(?:хо[чт]|буд|состав|сдела|напиш|напис|придума)[а-я]*) )+$/.test(t)); };
  const HIM = (T) => (agy() ? / (?:агентств|организатор)/ : role() === 'host' ? / ведущ/ : / (?:координатор|организатор)/).test(T);
  const SEND = / (?:отправ|перешл|разошл|разосл|скин|покаж|показ|перед(?:ай|ать|ади))[а-я]* /, HAND = / (?:поруч|довер|отда|перед(?:ай|ать|ади)|пусть|состав|сдела|от )/;
  /* «кто отвечает за торт?» — люди из самого этапа, как на странице; о таком этапе не слышали — null */
  const duty = (text) => {
    const m = /(?:^|\s)за\s+(.+?)(?=\s+(?:кто|отвеч|ответств)|$)/i.exec(text.replace(TAIL, ' ').replace(/[«»"]/g, '').replace(/[\s?.,!]+$/, '')), W = m ? m[1].trim().split(/\s+/) : [], L = EV.timing(), w = whose(W, L); if (!w) return null;
    const x = L[w.i], U = W.slice(0, w.k), all = x.title.replace(/, перв.+$/, '').split(/[\s,]+/).every((y) => SMALL.test(y) || U.some((a) => like(a, [y], (t) => t))), V = crew(x).map((v) => { const n = by(v); return n === 'музыка' ? (EV.djNow() ? 'DJ' : 'музыканты') : n; }), n = `За ${all ? low(U.join(' ')) : `этап ${q(x)}`}`;
    return V.length ? `${n} ${V.length > 1 || V[0] === 'музыканты' ? 'отвечают' : 'отвечает'} ${V.join(', ').replace(/, (?=[^,]*$)/, ' и ')}.` : `${n} пока никто не отвечает. Откройте этап и отметьте, кто.`;
  };
  EV.reach = (text) => {
    if (!S.b || (S.past && !EV.progOn())) return reach(text);
    /* на странице самой программы «утверждаю» и «добавь танец с папой» — это о ней, даже если её не назвали */
    const T = EV.normT(bare(text)), p = !S.past && got(), own = solo(), page = onPage(), here = (!!p || own) && page;
    /* ответ на «во сколько?» — это время того этапа, о котором спросили, а на «что добавить?» — сам этап */
    const said = EV.saidTxt(), w = bare(text), at = said === HOUR && need && digits(w).replace(/^(?=\d)/, 'в '), z = at && TIME.exec(at);
    if (z && (own || boss()) && at.replace(z[0], ' ').split(/\s+/).every((x) => !x || SMALL.test(x))) { const s = `${need} ${z[0].trim()}`; need = ''; return EV.progTell(s); }
    if (said === WHAT && (own || boss()) && !/\?|^(?:не|нет|ничего|забудь|пока|потом|позже|отмен[а-яё]*)(?![а-яё])/i.test(w) && w.split(/\s+/).length < 9 && ![CUT, TURN].some((x) => x.test(w)) && ![PROG, SHIFT, ELSE].some((x) => x.test(T))) return EV.progTell(ADD.test(w) ? w : `добавь ${low(w)}`);
    if (!S.past && !boss() && EV.progFits() && (PROG.test(T) || page)) {
      if (!own && OWN(T)) { S.ask = null; S.self = { at: Date.now() }; EV.persist(); const L = EV.timing(); return { t: `Готово: ${L.length} ${plural(L.length, ['этап', 'этапа', 'этапов'])}, с ${L[0].t} до ${L[L.length - 1].end}. Напишите, что поменять, и я поправлю.`, go: 'plan/program', c: [] }; }
      if (own && PROG.test(T) && HAND.test(T) && HIM(T)) return { t: agy() ? `${agOn() ? `Агентство «${agOn().name}»` : 'Агентство'} возьмёт вашу программу за основу, когда подпишете договор.` : `Выберите ${whoTxt(1)}, и он возьмёт вашу программу за основу.`, c: agy() ? [] : [`Покажи ${WHO[role()][3]}`] };
      if (own && PROG.test(T) && SEND.test(T) && !ONLY.test(T)) { setTimeout(() => ACT.share && ACT.share(), 250); return { t: 'Скопируйте ссылку: с отметкой «План» по ней видна и программа.', c: [] }; }
    }
    /* уже поручили или уже составили: отвечаем, где программа, а не пишем координатору «составим сами» */
    if (!S.past && (own || boss()) && ((PROG.test(T) && / (?:поруч|довер)/.test(T) && HIM(T)) || (OWN(T) && (PROG.test(T) || page)))) return EV.progAsk();
    if (own && back && back.t === EV.saidTxt() && REDO.test(T)) { S.timing = back.was; back = null; EV.persist(); return { t: 'Вернул как было.', go: 'plan/program', c: [] }; }
    const who = own && (page || PROG.test(T)) && !ONLY.test(T) && / кто /.test(T) && / (?:отвеч|ответств)/.test(T) && duty(text); if (who) { delete S.what; S.ask = null; return { t: who, ...(page ? {} : { go: 'plan/program' }), c: [] }; }
    if (EV.cur() === 'list' || !(PROG.test(T) || (here && !own && FINE.test(T) && YES.test(T))) || !ONLY.test(T)) {
      /* «добавь фейерверк в 21:00» на странице программы — это этап, а не расход. Свою правит он сам, поэтому ему хватает и «фейерверк в 21:00» */
      const r = S.past ? {} : change(text), my = own && here, cut = CUT.exec(bare(text)), it = here && !OTHER.test(T) && (ADD.test(bare(text)) || (!!cut && (!/^без/i.test(cut[0]) || r.k === 'cut')) || (my && (!!r.at || !!r.put || SHIFT.test(T) || TURN.test(T) || (DIR.test(T) && LONG.test(T))))), G = T.replace(/ (?:сбор|встреч|приезд)[а-я]* гостей /, ' ');
      if (r.ord && !asks(text, r)) return EV.progTell(text);
      /* «добавь фейерверк в 23:00», а площадка до 23:00: ответ о времени, а не расход на 23 тысячи */
      const w = digits(bare(text)), time = my && (TIME.test(w) || UPTO.test(w)), z = it && ((r.k === 'add' && (r.at || (my && !ASIDE.test(G)))) || (r.no && (r.put || (time && ADD.test(bare(text)))))) ? null : reach(text); if (z || S.past || ASIDE.test(G) || ELSE.test(G)) return z;
      /* правка к программе: время в ней остальные правила приняли бы за число гостей */
      if ((fixes(text, T, r) && (r.k !== 'cut' || PROG.test(T))) || (time && WHOLE.test(T) && !asks(text, r))) return EV.progTell(text);
      if (my && !it && ORDER.test(T) && !asks(text, r) && T.split(' ').some((w) => w.length > 3 && like(w, EV.timing(), (x) => x.title))) return { t: askAt(digits(bare(text))).t, c: [] };
      /* «программа слишком длинная», «убери из неё букет»: это тоже ему, а пока его нет, сначала его выбор */
      return (PROG.test(T) || it) && !asks(text, r) && (my || !/ (?:шоу|развлек|весел|конкурс|интерактив|дет(?:и|ям|ей|ск))/.test(T)) ? (boss() || own ? EV.progTell(text) : EV.progAsk()) : null;
    }
    delete S.what; S.ask = null; if (!S.past && / (?:по)?(?:коро|дольше)/.test(T)) return EV.progTell(text);
    const fix = (p || own) && / (?:помен|измен|поправ|не (?:очень )?(?:подход|нрав|устраив))/.test(T);
    /* человек уже на странице программы: чат не закрываем, иначе на телефоне ответа не видно */
    const okay = (FINE.test(T) && YES.test(T)) || (/ (?:соглас(?:уй|уйте|овать)|утверд(?:и|ите|ить)) /.test(T) && !/ (?:как|кто|когда|где|что) /.test(T));
    if (p && !p.ask && !agreed(p) && !fix && okay) { EV.progOk(); return { t: `Согласовал. ${cap(whoTxt(0))} разошлёт программу подрядчикам.`, ...(here ? { fn: () => EV.redrawPlan() } : { go: 'plan/program' }), c: [] }; }
    if (!S.past && !fix) return { ...EV.progAsk(), ...(here && !/ (?:пока[жз]|откр|посмотр)/.test(T) ? { go: undefined } : {}) };
    return { t: S.past ? 'Вот программа дня.' : `Напишите, что поменять, ${own ? 'и я поправлю' : `передам ${toBoss(boss())}`}.`, go: 'plan/program', c: [] };
  };
  /* программа пришла: время в ней уже точное, а не ориентир */
  EV.hourAnswer = (T, w) => {
    const r = hour(T, w); if (S.past || !EV.progOn()) return r;
    const L = EV.timing(), x = / (?:законч|заканч|конч|конец|длит|продлит|до скольк)/.test(T) && like(T, L, (y) => y.title);
    if (x) return { t: `${x.title}: с ${x.t} до ${x.end}.`, c: [] };
    if (r) return typeof r.t === 'string' ? { ...r, t: cap(r.t.replace(/^Ориентир: | Точное время [^.]+\.$/g, '').replace(/примерно /i, '')) } : r;
    return !w && / (?:начало|начина[а-я]*|начнем|начнется|старт) /.test(T) ? { t: `Начало в ${L[0].t}: ${low(L[0].title)}, финал в ${L[L.length - 1].end}.`, c: [] } : null;
  };

  /* ---------------- страница ---------------- */
  /* кто отвечает: выбранных называем по имени, остальных ролью; площадка здесь отвечает за еду */
  const by = (v) => {
    const r = low(v.role), n = EV.nx(EV.nm(v)); if (v.id === 'venue') return 'кухня площадки'; if (v.id !== 'agency' && !EV.pickedIn(v.id)) return r;
    return /^студия/.test(n) && ['photo', 'video'].includes(v.id) ? `${v.id === 'photo' ? 'фото' : 'видео'}${n}` : ['music', 'tech'].includes(v.id) ? n : `${r} ${n}`;
  };
  const FOOD = /фуршет|банкет|ужин|торт/i;
  /* кого назвать у этапа. Поставили сами — всех; иначе технику, а там, где не едят, и кухню только когда остальных меньше двух */
  const crew = (x) => {
    const W = x.who.map((id) => vend(id === 'venue' && !EV.feeds() ? 'catering' : id === 'catering' && EV.feeds() ? 'venue' : id)).filter(Boolean), M = x.w ? W : W.filter((v) => v.id !== 'tech' && (FOOD.test(x.title) || !['venue', 'catering'].includes(v.id)));
    return M.length > 1 ? M : W;
  };
  /* p — программа организатора; её нет, а организатор есть — он только берётся за их собственную */
  const item = (x, b, p) => {
    const C = crew(x), V = C.length || !b ? C : [b], own = solo(), t = esc(x.title);
    return `<li class="prg__i" data-id="${esc(x.id)}"><p class="prg__t num"><b>${x.t}</b><small>до ${x.end}</small></p><div class="prg__b"><h3>${ty(t)}${b && p && !p.ok && (p.ch || []).includes(x.id) ? '<small>изменено</small>' : ''}</h3>${V.length ? `<p class="prg__w">${V.map((v, i) => `<span>${ty(esc(i ? by(v) : cap(by(v))))}${i < V.length - 1 ? ',' : ''}</span>`).join(' ')}</p>` : ''}${x.note ? `<p class="prg__n">${ty(esc(x.note))}</p>` : ''}</div>${own || (b && p && !p.ask) ? `<button class="prg__e" type="button" data-act="${own ? 'pgStep' : 'pgEdit'}" data-v="${esc(x.id)}" aria-label="${own ? 'Изменить' : 'Написать правку'}: ${t}">${icon('i-edit', 18)}</button>` : ''}</li>`;
  };
  /* кто составил и что пишет; нажали — открыли переписку с ним */
  const card = (b, p) => {
    const on = !!p && agreed(p), a = p && p.ask, q = (h) => `<span class="prg__q">${h}</span>`, base = `${they(b) ? 'Берут' : 'Берёт'} вашу программу за основу и ${they(b) ? 'пришлют' : 'пришлёт'} её на согласование`;
    return `<aside class="prg__c"><button class="prg__o" type="button" data-act="pTalk" data-v="${b.key}">${EV.vFace(b)}<b>${ty(esc(b.name))}</b><small>${ty(esc(b.role))}</small>${a ? q(`<b>Правка отправлена</b>${ty(`«${esc(cap(a.t))}»`)}`)
      : `${on ? `<span class="prg__ok">${icon('i-check', 20)}<b>${ty(`Согласована ${EV.dayShort(new Date(p.ok))}`)}</b></span>` : ''}${!on || p.no ? q(ty(esc(p ? p.txt || ASK : base))) : ''}`}</button>
      ${!p ? goBtn([`=${b.key}`, 'Открыть переписку'], 'btn--white btn--block') : a ? '' : `${on ? '' : '<button class="btn btn--dark btn--block prg__y" type="button" data-act="pgOk">Согласовать</button>'}<button class="btn btn--white btn--block" type="button" data-act="pgEdit" data-v="">Написать правку</button>`}</aside>`;
  };
  /* своя программа: добавить этап или передать её тому, кто возьмётся вести день. Свободный из сметы берётся сразу, иначе сначала его выбор */
  const mine = () => {
    const g = agy() && agOn(), v = agy() ? null : vend(role()), t = `Поручить ${agy() ? 'агентству' : toBoss(v || {})}`, cls = 'btn--white btn--block';
    return `<aside class="prg__c"><h3 class="prg__v">Ваша программа</h3>${g ? `<p class="prg__q">${ty(esc(`Подпишете договор, и «${g.name}» возьмёт её за основу`))}</p>` : ''}<button class="btn btn--dark btn--block prg__y" type="button" data-act="pgStep" data-v="">Добавить этап</button>
      ${g ? `<button class="btn ${cls}" type="button" data-act="pgDeal">Мы подписали договор</button>` : agy() ? goBtn(['!pRow', t, 'agency'], cls) : v && EV.stageOf(v) === 'ok' ? goBtn(['!take', t, v.key], cls) : `<button class="btn ${cls}" type="button" data-act="pgPick">${t}</button>`}</aside>`;
  };
  const plan = (b, p) => {
    const L = EV.timing(), at = EV.whereNm(), own = solo(), all = (p && p.all) || [];
    return `<div class="prg${own ? ' prg--m' : b ? '' : ' prg--o'}"><section class="prg__m"><h2 class="prg__h num">${ty(`С ${L[0].t} до ${L[L.length - 1].end}`)}</h2><p class="prg__s">${ty(esc([EV.dateFull(), at].filter(Boolean).join(', ')))}</p>${all.length ? `<p class="prg__a"><b>На весь день</b>${ty(esc(all.join('. ')))}</p>` : ''}<ol class="prg__l">${L.map((x) => item(x, b, p)).join('')}</ol></section>${own ? mine() : b ? card(b, p) : ''}</div>`;
  };
  /* организатор выбран и составляет программу */
  const none = (b) => {
    const pl = they(b), ph = b.photo || b.work;
    return hero({ n: [b.name, `${pl ? 'составляют' : 'составляет'} программу`].map((x) => ty(esc(x))).join('<br>'), ph: ph ? pic(ph, b.photo && !agy() ? 'l' : 'm') : '', face: !!b.photo && !agy(),
      b: `<div class="hr__t"><p>${ty(`${pl ? 'Пришлют' : 'Пришлёт'} её сюда и в сообщения`)}</p>${goBtn([`=${b.key}`, 'Открыть переписку'], 'btn--white')}</div>`, cls: 'hr--w' });
  };
  /* программы ещё нет, и путей два: поручить её или составить самим. Слева лицо, цена и ответ на дату, справа начало их собственной программы */
  const pair = () => {
    const A = agy(), g = A && agOn(), k = role(), v = A ? null : vend(k), s = v ? EV.stageOf(v) : '', X = A ? EV.agencyList() : EV.teamPool(k).filter((x) => !v || s !== 'no' || `${k}/${x.id}` !== v.key), my = g || (v && s !== 'no' && v);
    const c = my || X[0] || {}, ph = A ? c.cover : c.photo || c.work, W = k === 'host' && c.g === 'f' ? ['ведущая', 'ведущую'] : WHO[k], n = X.length, L = EV.timing();   // слово согласуется с тем, чьё лицо стоит рядом
    const day0 = v && s === 'ok' ? EV.avail(v.key).t || 'Есть свободные дни' : s === 'wait' ? 'Ждём ответ' : v ? EV.avail(v.key).t : '';
    const who = g ? [`«${g.name}»`, [money(EV.agWork(g)), 'возьмётся после договора']] : A ? [`${n} ${plural(n, ['агентство', 'агентства', 'агентств'])}`, [`От ${Math.min(...X.map((x) => x.fee))}% сметы`]]
      : my ? [EV.nm(v), [money(v.sum), low(day0)]] : [`${n} ${plural(n, k === 'host' ? ['ведущий', 'ведущих', 'ведущих'] : ['координатор', 'координатора', 'координаторов'])}`, [n ? `От ${money(Math.min(...X.map(EV.mPrice)))}` : '']];
    const btn = g ? '<button class="btn btn--dark" type="button" data-act="pgDeal">Мы подписали договор</button>' : A ? goBtn(['!pRow', 'Посмотреть агентства', 'agency'], 'btn--dark')
      : s === 'wait' ? goBtn([`=${v.key}`, 'Открыть переписку'], 'btn--dark') : s === 'ok' ? goBtn(['!take', 'Выбрать', v.key], 'btn--dark') : `<button class="btn btn--dark" type="button" data-act="pgPick">Выбрать ${W[1]}</button>`;
    const side = (top, h, [a, z], b) => `<section class="prw__c">${top}<h2 class="prw__n">${h.map((x) => ty(esc(x))).join('<br>')}</h2><p class="prw__s"><b>${ty(esc(a))}</b>${ty(esc(z.filter(Boolean).join(', ')))}</p>${b}</section>`;
    return `<div class="prw">${side(`<div class="prw__p${A || !c.photo ? '' : ' is-face'}">${ph ? pic(ph, 'l') : ''}</div>`, ['Программу дня', `составит ${A ? 'агентство' : W[0]}`], who, btn)}${side(`<ol class="prw__l num" aria-hidden="true">${L.slice(0, 5).map((x) => `<li><b>${x.t}</b><span>${ty(esc(x.title))}</span></li>`).join('')}</ol>`, ['Или составьте', 'её сами'], [`${L.length} ${plural(L.length, ['этап', 'этапа', 'этапов'])}`, [`С ${L[0].t} до ${L[L.length - 1].end}`]], '<button class="btn btn--white" type="button" data-act="pgOwn">Составить</button>')}</div>`;
  };
  EV.progHTML = () => { if (S.past) return plan(null, S.prog || {}); const b = boss(), p = got(); return p || S.self ? plan(b, p) : b ? none(b) : pair(); };
  /* на телефоне главное действие стоит внизу экрана, пока человек читает программу */
  EV.progBar = () => { const p = !S.past && got(), dark = (act, t) => EV.bar2(`<button class="btn btn--dark btn--lg" type="button" data-act="${act}" data-v="">${t}</button>`); if (p && !p.ask && !agreed(p)) dark('pgOk', 'Согласовать'); else if (solo()) dark('pgStep', 'Добавить этап'); else EV.bar(); };

  /* ---------------- своя программа ----------------
     готова сразу: часы площадки, кухня и команда уже в ней. Пока ничего не меняли, она идёт за сметой сама */
  ACT.pgOwn = () => { S.self = { at: Date.now() }; EV.persist(); EV.redrawPlan(); scrollTo(0, 0); };
  /* этап, который поменяли, должен быть виден: на телефоне он часто ниже экрана */
  const seen = (id) => {
    const li = id && [...document.querySelectorAll('.prg__i')].find((x) => x.dataset.id === id), r = li && li.getBoundingClientRect();
    if (r && (r.top < 140 || r.bottom > innerHeight - 110)) li.scrollIntoView({ block: 'center', behavior: EV.reduced ? 'auto' : 'smooth' });
  };
  /* сохранить этапы; изменилось что-то кроме того, что человек поправил сам, — говорим и даём вернуть. Убрали последний этап — снова выбор пути */
  const save = (L, msg, id) => {
    const was = [S.timing, S.self]; [S.timing, S.self] = L.length ? [L, S.self] : [null, null]; EV.persist(); EV.redrawPlan();
    if (msg) EV.toast(ty(esc(msg)), { btn: 'Вернуть', ms: 7000, onBtn: () => { [S.timing, S.self] = was; EV.persist(); EV.redrawPlan(); } });
    seen(id);
  };
  /* что изменилось у остальных этапов, одной фразой: A — как было, X — кто стал короче на d минут, чтобы уложиться */
  const moved = (A, L, N, X, d) => {
    if (X.length) return till() ? `Площадка работает до ${till()}, поэтому ${diff(X, -d)}` : cap(diff(X, -d));
    const i = L.indexOf(N), p = L[i - 1], z = L[L.length - 1], was = (x) => A.find((y) => y.id === x.id), late = L.slice(i + 1).filter((x) => was(x) && was(x).t !== x.t);
    if (L.some((x) => x.id === `${N.id}b`)) return `${q(was(p))} теперь в двух частях`;
    if (late.length > 1) return `Следующие этапы сдвинулись${late.includes(z) ? `, финал теперь в ${z.end}` : ''}`;
    return late.length ? `${q(late[0])} теперь с ${late[0].t}` : p && was(p) && was(p).end !== p.end ? `${q(p)} теперь до ${p.end}` : '';
  };
  /* окно этапа, одно для нового и для готового: название, начало, окончание и кто отвечает */
  ACT.pgStep = (el) => {
    const A = EV.timing(), x = A.find((y) => y.id === el.dataset.v), top = lim(); if (!solo() || (el.dataset.v && !x)) return;
    const h = x ? 'Изменить этап' : 'Новый этап', T = EV.vendors().filter((v) => v.id !== 'venue' || EV.feeds()), had = x ? crew(x).map((v) => v.id) : []; let a = x ? day(x.t) : spot(A, 30), b = a + (x ? dur(x) : 30);
    const time = (k, t) => `<div class="fld"><span class="lab" id="pg${k}">${t}</span><button class="inp prg__p num" type="button" name="${k}" aria-haspopup="menu" aria-labelledby="pg${k} pg${k}v"><span id="pg${k}v"></span>${icon('i-chev-d', 20)}</button></div>`;
    const w = EV.modal(`${x ? `<button class="icon-btn mdl__x prg__d" type="button" data-act="pgCut" data-v="${esc(x.id)}" aria-label="Удалить этап">${icon('i-bin')}</button>` : ''}<h2 class="mdl__t">${h}</h2><form class="mdl__b" novalidate><label class="fld"><span class="lab">Название</span><input class="inp" name="t" autocomplete="off" maxlength="60" enterkeyhint="done" value="${esc(x ? x.title : '')}"${x ? '' : ' data-autofocus'}></label>
      <div class="prg__r">${time('A', 'Начало')}${time('B', 'Окончание')}</div><p class="prg__no" role="alert"></p>
      ${T.length ? `<div class="fld" role="group" aria-labelledby="pgW"><span class="lab" id="pgW">Кто отвечает</span><div class="chips own__t">${T.map((v) => `<button class="chip" type="button" aria-pressed="${had.includes(v.id)}" data-id="${v.id}">${ty(esc(v.id === 'venue' ? 'Кухня площадки' : cap(v.role)))}</button>`).join('')}</div></div>` : ''}
      <div class="mdl__f"><button class="btn btn--dark btn--block" type="submit">${x ? 'Сохранить' : 'Добавить'}</button></div></form>`, { label: h, cls: `mdl--ed mdl--own${x ? ' prg__f' : ''}` });
    const f = $('form', w), t = f.elements.t, lab = $('.lab', f), no = $('.prg__no', w), root = document.documentElement, mouse = root.classList.contains('by-mouse');
    const bad = (on) => { t.closest('.fld').classList.toggle('is-bad', on); lab.textContent = on ? 'Напишите название' : 'Название'; t.toggleAttribute('aria-invalid', on); };
    const show = () => { $('#pgAv').textContent = when(a); $('#pgBv').textContent = when(b); no.textContent = ''; };
    /* начало меняет и окончание: этап остаётся той же длины */
    const pickT = (btn, from, to, on, set) => btn.addEventListener('click', () => {
      const N = [...new Set([...Array.from({ length: Math.floor((to() - from()) / 15) + 1 }, (e, i) => from() + i * 15), on()])].sort((m, n) => m - n), m = EV.menu(btn, N.map((n) => ({ t: when(n), on: n === on(), fn: () => { set(n); show(); } })), { cls: 'prg__k num' }), i = m && $('.is-on', m);
      if (i) m.scrollTop = i.offsetTop - (m.clientHeight - i.offsetHeight) / 2;
    });
    pickT(f.elements.A, () => 0, () => top - 15, () => a, (n) => { b = Math.min(n + b - a, top); a = n; });
    pickT(f.elements.B, () => a + 15, () => top, () => b, (n) => { b = n; });
    show(); t.addEventListener('input', () => bad(false));
    f.querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') !== 'true')));
    f.addEventListener('submit', (ev) => {
      ev.preventDefault(); const title = cap(t.value.trim().replace(/\s+/g, ' ')); if (!title) { bad(true); t.focus(); return; }
      const who = [...f.querySelectorAll('.chip[aria-pressed="true"]')].map((c) => c.dataset.id), N = { ...(x || { id: `a${Date.now()}`, who: [] }), t: when(a), end: when(b), title }, L = A.map((y) => ({ ...y })), i = A.indexOf(x); let msg = '';
      /* отмеченные в окне так и остаются: «Фуршет» переименовали, а кухня площадки в нём была */
      if (crew(N).map((v) => v.id).sort().join() !== who.slice().sort().join()) Object.assign(N, { who, w: 1 });
      if (x && N.t === x.t && N.end === x.end) L[i] = N;
      else {
        if (x) L.splice(i, 1); const d = insert(L, N), X = d > 0 ? trim(L, d, L.indexOf(N) + 1) : [];
        if (!X) { no.textContent = `Остальные этапы не помещаются${till() ? `: площадка работает до ${till()}` : ''}`; return; } msg = moved(A, L, N, X, d);
      }
      root.classList.toggle('by-mouse', mouse); EV.closeModal(); if (JSON.stringify(L) !== JSON.stringify(A)) save(L, msg, N.id);
    });
  };
  ACT.pgCut = (el) => { const L = EV.timing().map((y) => ({ ...y })), i = L.findIndex((y) => y.id === el.dataset.v); if (i < 0) return; const n = q(L[i]), t = drop(L, i); EV.closeModal(); save(L, [`Убрали ${n}`, t].filter(Boolean).join(', ')); };

  ACT.pgOk = () => { EV.progOk(); EV.redrawPlan(); const b = $('.prg__ok'); if (b && EV.isMob()) scrollTo({ top: 0, behavior: EV.reduced ? 'auto' : 'smooth' }); };
  ACT.pgDeal = () => { S.tasks = { ...(S.tasks || {}), agdeal: { ...st('agdeal'), done: true } }; EV.persist(); EV.redrawPlan(); };
  /* к выбору организатора. Раздела нет на странице: добавляем его, как если бы попросили в опроснике. В сумму он сам не встаёт, решает человек */
  ACT.pgPick = () => {
    const k = role();
    if (!EV.need(k)) {
      const h = EV.have().filter((y) => y !== k), n = [...new Set([...EV.asked(), k])], all = ['venue', 'catering', 'decor', 'tech', ...EV.withBrief({ ...S.brief, need: [], have: [] }, () => EV.roles().map((r) => r.id))];
      S.brief.have = h; S.brief.need = all.every((y) => h.includes(y) || n.includes(y)) && !n.includes('agency') ? [] : n; if (S.sig) S.sig.limit = EV.limitOf(); EV.refit(); EV.persist();
    }
    nav('project'); EV.toRow(k);
  };
  let draft = '';
  (EV.resets = EV.resets || []).push(() => { draft = ''; });
  ACT.pgEdit = (el) => {
    const b = boss(), L = EV.timing(); if (!got()) return; let id = el.dataset.v || '';
    const name = () => (L.find((x) => x.id === id) || { title: 'Вся программа' }).title, hint = () => (id ? 'Сделать на полчаса дольше' : 'Начать на полчаса позже');
    const w = EV.modal(`<h2 class="mdl__t">Написать правку</h2><p class="mdl__s">${ty(esc(`${b.name} ${they(b) ? 'ответят и поправят' : 'ответит и поправит'} программу`))}</p><form class="mdl__b"><div class="fld"><span class="lab" id="pgL">К какому этапу</span><button class="inp prg__p" type="button" aria-haspopup="menu" aria-labelledby="pgL pgS"><span id="pgS">${ty(esc(name()))}</span>${icon('i-chev-d', 20)}</button></div><label class="fld prg__x"><span class="lab">Что поменять</span><textarea class="inp" rows="3" maxlength="400" placeholder="${hint()}" data-autofocus></textarea></label><div class="mdl__f"><button class="btn btn--dark btn--lg btn--block" type="submit" disabled>Отправить</button></div></form>`, { label: 'Написать правку' });
    const T = $('textarea', w), go = $('[type=submit]', w), upd = () => { draft = T.value; go.disabled = !T.value.trim(); };
    T.value = draft; upd(); T.addEventListener('input', upd);
    const set = (v) => { id = v; $('#pgS').innerHTML = ty(esc(name())); T.placeholder = hint(); T.focus({ preventScroll: true }); };
    $('.prg__p', w).addEventListener('click', (e) => EV.menu(e.currentTarget, [{ t: 'Вся программа', on: !id, fn: () => set('') }, ...L.map((x) => ({ t: ty(esc(x.title)), s: `${x.t}–${x.end}`, on: x.id === id, fn: () => set(x.id) }))], { cls: 'prg__u' }));
    $('form', w).addEventListener('submit', (e) => { e.preventDefault(); if (go.disabled) return; const t = T.value; draft = ''; EV.closeModal(); send(t, id); if (!S.prog.ask) EV.toast('Вопрос отправлен', { btn: 'Открыть переписку', onBtn: () => EV.openTalk(b.key) }); EV.redrawPlan(); if (EV.isMob()) scrollTo({ top: 0, behavior: EV.reduced ? 'auto' : 'smooth' }); });
  };
})();
