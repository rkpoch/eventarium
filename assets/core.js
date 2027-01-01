/* Ивентариум — ядро: утилиты, бриф, подбор в бюджет, единая смета, роутер, окна. */
window.EV = (() => {
  'use strict';
  const D = window.EVD;

  /* ---------------- утилиты ---------------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NB = '\u00A0';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mqMob = matchMedia('(max-width: 1023px)');
  const isMob = () => mqMob.matches;
  /* рамку фокуса мышь прячет, а Tab, стрелки и ввод возвращают */
  const root = document.documentElement;
  addEventListener('pointerdown', () => root.classList.add('by-mouse'), true);
  addEventListener('keydown', (e) => { if (/^(?:Tab|Enter| |Arrow\w+|Home|End|Page\w+)$/.test(e.key)) root.classList.remove('by-mouse'); }, true);
  /* на ноутбуке корень меньше 16px (base.css): scale — во сколько раз, lenOf — длина из переменной в настоящих пикселях */
  const scale = () => parseFloat(getComputedStyle(root).fontSize) / 16;
  const lenOf = (n) => { const v = getComputedStyle(root).getPropertyValue(n).trim(), x = parseFloat(v) || 0; return /rem$/.test(v) ? x * 16 * scale() : x; };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return f[2]; if (b > 1 && b < 5) return f[1]; if (b === 1) return f[0]; return f[2]; };
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const low = (s) => s && !/^.[A-ZА-ЯЁ]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  const icon = (id, s = 20) => `<svg width="${s}" height="${s}" aria-hidden="true"><use href="#${id}"/></svg>`;
  const num = (n) => Math.round(n).toLocaleString('ru-RU').replace(/[\s\u202F]/g, NB);
  const money = (n) => `${num(n)}${NB}₽`;
  const sign = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n)) + NB + '₽';
  const mln = (n) => n >= 1e6 ? `${(n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}${NB}млн${NB}₽` : `${num(Math.round(n / 1000))}${NB}тыс.${NB}₽`;
  /* неразрывные пробелы: строка не кончается на «в» и не начинается с «₽» */
  const SHORT = /(^|[\s(«—])(в|во|на|до|от|по|за|с|со|у|к|и|а|о|из|не|для|без|при|под|над|же) /gi;
  const ty = (s) => String(s)
    .replace(SHORT, `$1$2${NB}`).replace(SHORT, `$1$2${NB}`) /* второй раз для двух коротких слов подряд: «и за какую» */
    .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${NB}`)
    .replace(/(\d) (₽|км|мин|минут|ч|млн|тыс|гостей|гостя|гость|мест|машин|микрофон|радиомикрофон|%)/g, `$1${NB}$2`)
    .replace(/(\d) (январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр)/gi, `$1${NB}$2`)
    .replace(/(январ[яь]|феврал[яь]|марта?|апрел[яь]|ма[йя]|июн[яь]|июл[яь]|августа?|сентябр[яь]|октябр[яь]|ноябр[яь]|декабр[яь]|зима|весна|лето|осень) (?=20\d\d)/gi, `$1${NB}`)
    .replace(/(тыс\.|млн) (?=₽)/g, `$1${NB}`)
    .replace(/(\d) (м|кВт)(?![а-яё])/g, `$1${NB}$2`)
    .replace(/([Оо]ценка) (?=\d)/g, `$1${NB}`)
    .replace(/(^|[\s(])-(?=\d)/g, '$1−')
    .replace(/ (—|–) /g, `${NB}$1 `)
    .replace(/(\d) × (?=\d)/g, `$1${NB}×${NB}`)
    .replace(/«[^»]{1,18}»/g, (q) => q.replace(/ /g, NB));
  const img = (n, sz = 'm') => `assets/img/${n}${sz === 'l' ? '' : '-' + sz}.webp`;
  const pic = (n, sz = 'm', cls = '', alt = '') => `<img class="${cls}" src="${img(n, sz)}" alt="${esc(alt)}" decoding="async">`;
  const bfSvg = (cls = '') => `<svg class="bf ${cls}" viewBox="0 0 100 124" aria-hidden="true">${cls === 'bf--hi' ? '<g class="bf__hand"><path d="M12 85C-5 84-18 68-20 45M-20 45l-9-6M-20 45l-2-11M-20 45l7-9"/></g>' : ''}<g class="bf__arm"><g class="bf__scratch"><path d="M6 84C-14 80-20 44-8 22C-3 13 4 8 11 6"/></g></g><use href="#bf-body"/><g class="bf__eyes"><path class="bf__eye" d="M27 64q8-9.6 16 0"/><path class="bf__eye bf__eye--r" d="M57 64q8-9.6 16 0"/></g><g class="bf__arm bf__arm--front"><g class="bf__scratch"><path d="M11 6l7-4M11 6l8 1M11 6l5 6"/></g></g></svg>`;
  const av = (p, cls = '') => {
    const f = p.photo || p.work || (D.faces || {})[p.name];
    return f ? `<span class="av ${cls}"><img src="${img(f, 's')}" alt=""></span>` : `<span class="av av--i ${cls}">${esc(p.ini || '')}</span>`;
  };
  /* род: m — он, f — она, n — оно, pl — они */
  const nx = (name) => (/«|^(?:Вокалист|Саксофонист)/.test(name) ? low(name) : name);
  const nm = (v) => (/^catering/.test(v.key || v.id || '') && !/«/.test(v.name) ? `«${v.name}»` : v.name);
  const gv = (x, forms) => forms[{ m: 0, f: 1, n: 2, pl: 3 }[(x && x.g) || 'm']] || forms[0];
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const guestsTxt = (n) => `${num(n)}${NB}${plural(n, ['гость', 'гостя', 'гостей'])}`;

  /* сегодня: живая дата, но не раньше даты, на которую собраны данные */
  const T = (() => { const n = new Date(), b = new Date(D.today.y, D.today.m, D.today.d); const x = n > b ? n : b; return new Date(x.getFullYear(), x.getMonth(), x.getDate()); })();
  const clk = () => { const n = new Date(); return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`; };

  /* ---------------- состояние ---------------- */
  const KEY = 'eventarium.v1';
  const defBrief = () => ({
    type: 'Свадьба', text: '', city: 'Подмосковье', place: '', guests: 80, guestsKnown: true,
    dateMode: 'date', date: '2027-07-17', month: 6, year: 2027, season: 'summer',
    bmode: 'total', budget: 2400000, have: [], need: [], how: null, look: [], styles: [], format: 'Банкет', conds: ['Выездная регистрация'], wishes: [],
  });
  const freshState = () => ({
    v: 3, food: 1, authed: false, opened: false, brief: defBrief(), stage: 'choose', step: null,
    b: null, save: { cake2: false, clip: false, bar: false }, level: 'comfort', own: [],
    deals: {}, more: {}, hostChange: false, agency: {}, people: [], payer: {}, rsvp: null, tasks: null, timing: null, chat: [], talks: {}, quiz: null, undo: null,
  });
  const S = freshState();
  const resetS = () => { const f = freshState(); Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, f); stepMemo = { k: '', v: null }; };
  let saveT = 0;
  function persist() { clearTimeout(saveT); if (cur === 'shared') return; saveT = setTimeout(saveNow, 120); }
  const whole0 = (s) => techUp(howUp(foodUp(condUp(busUp(Object.assign(s, { own: s.own || [], deals: s.deals || {}, talks: s.talks || {}, more: s.more || {} }))))));
  /* автобусы для гостей больше не подбираем: из прежних мероприятий уходят их строка в смете, заявка, переписка и место в программе дня, в том числе из снимков для «Вернуть» */
  function busUp(s) {
    const old = /transfer|"back\\*":|"ride\\*":/; if (!old.test(JSON.stringify(s))) return s;
    const bus = (x) => x === 'transfer' || (!!x && [x.id, x.key].includes('transfer'));
    const fix = (t) => JSON.parse(t, (k, v) => {
      if (Array.isArray(v)) return v.filter((x) => !bus(x));
      if (v && typeof v === 'object') { delete v.transfer; if (k === 'tech') delete v.ride; if (k === 'save') delete v.back; return v; }
      return typeof v !== 'string' ? v : k === 'title' ? v.replace(/ и трансфер$/, '') : k === 'undo' && old.test(v) ? JSON.stringify(fix(v)) : v;
    });
    return fix(JSON.stringify(s));
  }
  /* техника раньше была одним комплектом от «Чистого звука»: он в таких проектах и остаётся, заявка и переписка переходят к нему */
  function techUp(s) {
    const T0 = D.team.tech.map((x) => x.id), set = (b, br) => { const x = b && b.tech; if (!x || 'pick' in x) return; withBrief(br, () => { x.pick = need('tech') ? T0[0] : null; x.short = x.pick ? T0.slice(0, 3) : []; }); if (x.set) x.by = 1; delete x.set; };
    const mv = (o) => { if (o && o.tech) { o[`tech/${T0[0]}`] = o.tech; delete o.tech; } };
    set(s.b, s.brief); mv(s.talks); mv(s.touch); (Array.isArray(s.queue) ? s.queue : []).forEach((q) => { if (q.key === 'tech') q.key = `tech/${T0[0]}`; }); if (s.deals.tech && s.deals.tech.key === 'tech') s.deals.tech.key = `tech/${T0[0]}`;
    if (s.undo) { const u = JSON.parse(s.undo); set(u.b, u.brief); s.undo = JSON.stringify(u); }
    return s;
  }
  /* защита от дождя есть у каждой площадки, отдельным условием она больше не стоит; «Доступная среда» называется понятнее. Условия лежат в брифе, в опроснике, в отправленной заявке и в снимках для «Вернуть» */
  function condUp(s) {
    const old = /Зал на случай дождя|Доступная среда/; if (!old.test(JSON.stringify(s))) return s;
    const up = (L) => L.filter((c) => c !== 'Зал на случай дождя').map((c) => (c === 'Доступная среда' ? 'Вход без ступеней' : c));
    const fix = (t) => JSON.parse(t, (k, v) => {
      if (k === 'conds') return Array.isArray(v) ? up(v) : typeof v === 'string' ? up(v.split(',')).join() : v;
      return typeof v === 'string' && /^(?:undo|was|end)$/.test(k) && /^[[{]/.test(v) && old.test(v) ? JSON.stringify(fix(v)) : v;
    });
    return Object.assign(s, fix(JSON.stringify(s)));
  }
  /* агентство раньше отмечали в списке «что подобрать», теперь это ответ на вопрос «как организовать» */
  function howUp(s) {
    const set = (b) => { if (b && (b.need || []).includes('agency')) { b.need = b.need.filter((x) => x !== 'agency'); b.how = b.how || 'both'; } };
    set(s.brief); set(s.quiz && s.quiz.a); if (s.undo) { const u = JSON.parse(s.undo); set(u.brief); s.undo = JSON.stringify(u); }
    return s;
  }
  /* проекты, сохранённые до catering.pick === 'own': кухня площадки тогда подразумевалась сама, теперь записываем её явно */
  function foodUp(s) {
    if (s.food) return s;
    const set = (b, br) => { if (b && br) withBrief(br, () => { const v = b.venue && venue(b.venue.pick); if (foodKind(v) !== 'none' && !['presnya', 'prech', 'chouse'].includes(v.id) && need('catering')) b.catering.pick = 'own'; delete b.own; }); };
    const x = JSON.parse(JSON.stringify(s).replace(/Свой кейтеринг/g, ANYC)); set(x.b, x.brief);
    if (x.undo) { const u = JSON.parse(x.undo); set(u.b, u.brief); x.undo = JSON.stringify(u); }
    return Object.assign(s, x, { food: 1 });
  }
  function restore() { try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.v === 3) { Object.assign(S, whole0(s)); return true; } } catch (e) { /* пусто */ } return false; }

  /* ---------------- несколько мероприятий ---------------- */
  /* открытое мероприятие живёт в KEY, остальные ждут в ALL, удалённые лежат в BIN, пока их не вернут или не удалят насовсем */
  const ALL = 'eventarium.all', BIN = 'eventarium.bin';
  let rest = null, thrown = null;
  const others = () => { if (!rest) { try { rest = JSON.parse(localStorage.getItem(ALL) || '[]'); } catch (e) { rest = []; } } return rest; };
  const keepRest = (l) => { rest = l; try { localStorage.setItem(ALL, JSON.stringify(l)); } catch (e) { /* живём в памяти */ } };
  /* thrown: корзина, которую браузер не дал записать; пока она есть, верим ей, а не прежней записи */
  const inBin = () => { if (thrown) return thrown; try { return JSON.parse(localStorage.getItem(BIN) || '[]'); } catch (e) { return []; } };
  const keepBin = (l) => { try { localStorage.setItem(BIN, JSON.stringify(l)); thrown = null; } catch (e) { thrown = l; } };
  /* сервис открыт в двух окнах, в каждом своё мероприятие, а место для открытого одно: то, что записало соседнее окно, не затираем, а переносим в список */
  let alien = false;
  const adopt = () => {
    if (!alien) return; alien = false; const o = stored(KEY);
    if (o && o.opened && o.b && o.id && o.id !== S.id && !inBin().some((x) => x.id === o.id)) keepRest([...others().filter((x) => x.id !== o.id), { ...o, quiz: null }]);
  };
  /* список перечитываем, а если рядом всё стёрли, начинаем заново: иначе это окно записало бы старое обратно */
  addEventListener('storage', (e) => {
    if (e.key === ALL) rest = null; if (e.key !== KEY) return;
    if (e.newValue === null) location.reload(); else alien = true;
  });
  /* при переходе между мероприятиями пишем сразу: иначе обновление страницы застало бы список без открытого */
  const saveNow = () => { clearTimeout(saveT); adopt(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* хранилище недоступно: живём в памяти */ } };
  const evId = () => S.id || (S.id = Date.now().toString(36));
  /* отложить открытое мероприятие, чтобы к нему можно было вернуться */
  const stash = () => { if (!S.opened || !S.b) return ''; const id = evId(); keepRest([...others().filter((x) => x.id !== id), JSON.parse(JSON.stringify({ ...S, quiz: null }))]); return id; };
  /* «Свадьба 17 июля», второй строкой гости и место */
  const evCard = (s, on) => withBrief(s.brief, () => ({ id: s.id, on, name: [cap(P().w.nom), whenPrep()].filter(Boolean).join(' '), line: [s.rsvp && s.rsvp.applied ? guestsTxt(s.rsvp.yes) : headsTxt(s.brief) && `${s.brief.guestsKnown ? '' : '≈ '}${guestsTxt(s.brief.guests)}`, s.brief.city].filter(Boolean).join(', '), past: !!s.past, wed: P().wed }));
  const events = () => (adopt(), [...others().filter((x) => x.id !== S.id).map((x) => evCard(x, false)), ...(S.opened && S.b ? [(evId(), evCard(S, true))] : [])].sort((a, b) => (a.id < b.id ? -1 : 1)));
  const swap = (id) => {
    const x = others().find((y) => y.id === id); if (!x) return false;
    stash(); keepRest(others().filter((y) => y.id !== id)); resetS(); Object.assign(S, whole0(JSON.parse(JSON.stringify(x))), { authed: true, opened: true }); saveNow();
    if (EV.onEvent) EV.onEvent(); return true;
  };
  const openEvent = (id) => swap(id) && (nav('project'), true);
  /* удалить: мероприятие со всем, что в нём есть, уходит в корзину. Было открыто — открывается соседнее, а если других нет, главная */
  const dropEvent = (id) => {
    const L = events(), i = L.findIndex((x) => x.id === id), x = L[i], next = L[i + 1] || L[i - 1]; if (!x) return null;
    if (x.on) stash();
    const it = others().find((y) => y.id === id);
    keepRest(others().filter((y) => y.id !== id)); keepBin([it, ...inBin().filter((y) => y.id !== id)]);
    if (x.on) { resetS(); S.authed = true; if (!next) { saveNow(); if (EV.onEvent) EV.onEvent(); nav('start'); } else openEvent(next.id); }
    return x;
  };
  /* вернуть из корзины в список, а если нужно, сразу открыть */
  const undrop = (id, open) => {
    const it = inBin().find((y) => y.id === id); if (!it) return false;
    keepRest([...others().filter((y) => y.id !== id), it]); dropForever(id); return open ? openEvent(id) : true;
  };
  const dropForever = (id) => keepBin(inBin().filter((y) => y.id !== id));
  const binned = () => inBin().map((x) => ({ ...evCard(x, false), it: x }));
  /* начинаем новое: открытое мероприятие уходит в список сразу, до первого вопроса, и всё дальше считается с чистого листа.
     again: человек уже входил, но с главной вход стоит при каждом проходе */
  const startNew = () => { const { authed } = S, from = authed ? stash() || S.from || '' : ''; resetS(); Object.assign(S, { authed, again: authed, from }); if (EV.onEvent) EV.onEvent(); };
  /* новое из кабинета: вход второй раз не нужен */
  const newEvent = () => { startNew(); S.authed = true; S.again = false; nav('quiz'); };
  /* передумал создавать: вернуться туда, откуда пришёл */
  const cancelNew = () => S.authed && !S.opened && !!S.from && openEvent(S.from);

  /* ---------------- страница по ссылке ----------------
     смотрит другой человек: открытое мероприятие отложено и ничего не записывается, пока он там */
  let held = null, from = null;
  const stored = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const guestIn = () => { clearTimeout(saveT); from = cur && (S.id || ''); if (cur) saveNow(); held = { ...S }; resetS(); };
  /* за это время мероприятие могли поменять в соседней вкладке: берём сохранённое, а не то, что помним */
  const guestOut = () => { const l = stored(ALL); if (l) keepRest(l); resetS(); if (!restore()) Object.assign(S, held); held = null; if ((S.id || '') !== from && EV.onEvent) EV.onEvent(); };
  /* мероприятие на миг встаёт на место открытого, страница снимает с него копию, и оно уходит обратно.
     У открытого среди отложенных могла остаться старая копия: ей не верим, иначе закрытая ссылка ожила бы */
  const peek = (is, fn) => {
    const o = stored(KEY) || held, x = [o, ...(stored(ALL) || others()).filter((s) => s.id !== o.id)].find((s) => s.v === 3 && s.b && is(s, s === o)); if (!x) return null;
    resetS(); Object.assign(S, whole0(JSON.parse(JSON.stringify(x)))); try { return fn(S); } finally { resetS(); }
  };

  /* ---------------- тип мероприятия и город ---------------- */
  const WORDS = {
    wedding: { nom: 'свадьба', gen: 'свадьбы', acc: 'свадьбу', prep: 'свадьбе', your: 'Ваша свадьба', day: 'День свадьбы', done: 'Свадьба состоялась', g: 'f' },
    corp: { nom: 'корпоратив', gen: 'корпоратива', acc: 'корпоратив', prep: 'корпоративе', your: 'Ваш корпоратив', day: 'День корпоратива', done: 'Корпоратив состоялся', g: 'm' },
    birthday: { nom: 'день рождения', gen: 'дня рождения', acc: 'день рождения', prep: 'дне рождения', your: 'Ваш день рождения', day: 'День праздника', done: 'Праздник состоялся', g: 'm' },
    conf: { nom: 'конференция', gen: 'конференции', acc: 'конференцию', prep: 'конференции', your: 'Ваша конференция', day: 'День конференции', done: 'Конференция состоялась', g: 'f' },
    team: { nom: 'тимбилдинг', gen: 'тимбилдинга', acc: 'тимбилдинг', prep: 'тимбилдинге', your: 'Ваш тимбилдинг', day: 'День тимбилдинга', done: 'Тимбилдинг состоялся', g: 'm' },
    event: { nom: 'мероприятие', gen: 'мероприятия', acc: 'мероприятие', prep: 'мероприятии', your: 'Ваше мероприятие', day: 'День мероприятия', done: 'Мероприятие состоялось', g: 'n' },
  };
  const KIND = { Свадьба: ['wedding', 'wedding'], Корпоратив: ['corp', 'corp'], 'День рождения': ['event', 'birthday'], Конференция: ['corp', 'conf'], Тимбилдинг: ['corp', 'team'] };
  const cityInfo = (c) => D.cities[c] || (c ? { prep: `в городе ${c}`, gen: `города ${c}`, region: 'city', streets: ['Центральная улица', 'Набережная', 'Старый город', 'Городской парк'] } : D.cities['Москва и область']);
  function P() {
    const b = S.brief;
    const [kind, wk] = KIND[b.type] || ['event', 'event'];
    const ci = cityInfo(b.city);
    return { kind, region: ci.region, city: b.city, ci, w: WORDS[wk], guests: b.guests, wed: kind === 'wedding', corp: kind === 'corp', ev: kind === 'event', msk: ci.region === 'msk' };
  }
  const withBrief = (b, fn) => { const old = S.brief; S.brief = b; try { return fn(); } finally { S.brief = old; } };

  /* ---------------- даты ---------------- */
  const MGEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
  const MNOM = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
  const MPREP = ['январе', 'феврале', 'марте', 'апреле', 'мае', 'июне', 'июле', 'августе', 'сентябре', 'октябре', 'ноябре', 'декабре'];
  const WD = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
  const SEAS = { winter: { nom: 'Зима', prep: 'зимой', all: 'Вся зима', m: [11, 0, 1] }, spring: { nom: 'Весна', prep: 'весной', all: 'Вся весна', m: [2, 3, 4] }, summer: { nom: 'Лето', prep: 'летом', all: 'Всё лето', m: [5, 6, 7] }, autumn: { nom: 'Осень', prep: 'осенью', all: 'Вся осень', m: [8, 9, 10] } };
  const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const exactDate = () => S.brief.dateMode === 'date' && !!S.brief.date;
  /* год и месяц, вокруг которых идёт подбор; день — только у точной даты */
  function dParts(b = S.brief) {
    if (b.dateMode === 'date' && b.date) { const [y, m, d] = b.date.split('-').map(Number); return { y, m: m - 1, d }; }
    if (b.dateMode === 'month') return { y: b.year, m: b.month, d: null };
    if (b.dateMode === 'season') return { y: b.year, m: SEAS[b.season].m[1], d: null };
    return { y: T.getMonth() > 6 ? T.getFullYear() + 1 : T.getFullYear(), m: 5, d: null };
  }
  /* «12 июня 2027» · «июль 2027» · «лето 2027» · «дата открыта» */
  function whenTxt(b = S.brief) {
    const p = dParts(b);
    if (b.dateMode === 'date' && b.date) return `${p.d}${NB}${MGEN[p.m]}${NB}${p.y}`;
    if (b.dateMode === 'month') return `${MNOM[p.m].toLowerCase()}${NB}${p.y}`;
    if (b.dateMode === 'season') return `${SEAS[b.season].nom.toLowerCase()}${NB}${b.year}`;
    return 'дата открыта';
  }
  /* «12 июня» · «в июле» · «летом» · «» */
  function whenPrep(b = S.brief) {
    const p = dParts(b);
    if (b.dateMode === 'date' && b.date) return `${p.d}${NB}${MGEN[p.m]}`;
    if (b.dateMode === 'month') return `в${NB}${MPREP[p.m]}`;
    if (b.dateMode === 'season') return SEAS[b.season].prep;
    return '';
  }
  const dateFull = (b = S.brief) => { const p = dParts(b); return p.d ? `${cap(WD[new Date(p.y, p.m, p.d).getDay()])}, ${p.d}${NB}${MGEN[p.m]} ${p.y}` : cap(whenTxt(b)); };
  const dayShort = (dt) => `${dt.getDate()}${NB}${MGEN[dt.getMonth()]}`;
  const daysLeft = () => { const p = dParts(); return exactDate() ? Math.max(0, Math.round((new Date(p.y, p.m, p.d) - T) / 864e5)) : null; };

  /* календарь занятости: у каждой площадки и подрядчика свои свободные дни, несколько дней в месяце свободны все */
  const wdMain = () => (P().corp ? 5 : 6);
  const inMonth = (y, m) => new Date(y, m + 1, 0).getDate();
  function commonDays(y, m) {
    const sat = [], fri = [];
    for (let d = 1; d <= inMonth(y, m); d++) { const w = new Date(y, m, d).getDay(); if (w === 6) sat.push(d); if (w === 5) fri.push(d); }
    return [sat[0], sat[2], fri[1], fri[fri.length - 1]];
  }
  function isFree(id, y, m, d) {
    if (new Date(y, m, d) <= T) return false;
    if (commonDays(y, m).includes(d)) return true;
    const w = new Date(y, m, d).getDay(), calm = [0, 1, 2, 10].includes(m) ? 24 : 0; // зимой и в ноябре занято меньше
    return hash(`${id}/${y}/${m}/${d}`) % 100 < (w === 6 ? 62 : w === 5 || w === 0 ? 74 : 88) + calm;
  }
  function freeDays(id, y, m) { const out = []; for (let d = 1; d <= inMonth(y, m); d++) if (isFree(id, y, m, d)) out.push(d); return out; }
  /* лучшие свободные дни месяца: сначала суббота (для компаний — пятница), потом остальные выходные */
  function bestDays(id, y, m, n = 4) {
    const wd = (d) => new Date(y, m, d).getDay(), main = wdMain();
    const all = Array.isArray(id) ? id : freeDays(id, y, m);
    const a = all.filter((d) => wd(d) === main), b = all.filter((d) => wd(d) !== main && [5, 6, 0].includes(wd(d)));
    return [...a, ...b].slice(0, n).sort((x, z) => x - z);
  }
  const busyOnDate = (v) => { if (!exactDate() || P().region !== 'msk') return false; const p = dParts(); return !isFree(v.id, p.y, p.m, p.d); };
  /* ближайшие свободные выходные к занятому дню, можно из соседнего месяца; первый — самый близкий. told: день занят по ответу самой площадки, а не по календарю */
  function nearDays(v, n = 2, told) {
    if (!v || !v.cap || !(told || busyOnDate(v))) return [];
    const p = dParts(), at = new Date(p.y, p.m, p.d), out = [];
    for (let k = -1; k < 2; k++) { const a = new Date(p.y, p.m + k, 1), y = a.getFullYear(), m = a.getMonth(); if (inSeason(v, { dateMode: 'month', year: y, month: m })) bestDays(v.id, y, m, 31).forEach((d) => out.push(new Date(y, m, d))); }
    return out.filter((d) => +d !== +at).sort((a, c) => Math.abs(a - at) - Math.abs(c - at) || a - c).slice(0, n);
  }
  /* «26 и 28 марта» · «30 апреля и 2 мая» */
  const daysTxt = (l) => { const L = [...l].sort((a, c) => a - c), t = L.map((d, i) => (L[i + 1] && L[i + 1].getMonth() === d.getMonth() ? `${d.getDate()}` : dayShort(d))); return t.length > 1 ? `${t.slice(0, -1).join(', ')}\u00a0и\u00a0${t[t.length - 1]}` : t[0] || ''; };
  /* «Свободна 12 июня» · «Свободна в июле: 3, 17, 24» · без даты не обещаем ничего */
  function freeTxt(x) {
    const b = S.brief, w = gv(x, ['Свободен', 'Свободна', 'Свободно', 'Свободны']);
    if (exactDate()) {
      if (!x.cap || !busyOnDate(x)) return `${w} ${whenPrep()}`;
      const f = nearDays(x); return f.length ? `${w} рядом: ${daysTxt(f)}` : '';
    }
    if (b.dateMode === 'month') { const f = bestDays(x.id, b.year, b.month), m = f.filter((d) => new Date(b.year, b.month, d).getDay() === wdMain()); if (m.length > 1) return `${P().corp ? 'Свободные пятницы' : 'Свободные субботы'} ${whenPrep()}: ${m.join(', ')}`; return f.length ? `${w} ${whenPrep()}: ${f.join(', ')}` : ''; }
    return '';
  }

  /* ---------------- варианты под бриф ---------------- */
  /* первое фото площадки зависит от мероприятия: пустой цех с техникой хорош для компании, но не для свадьбы */
  const look = (v) => {
    const base = v.photos, all = () => (v.looks && v.looks[P().kind]) || base;
    Object.defineProperty(v, 'photos0', { get: all });
    Object.defineProperty(v, 'photos', { get: () => { const L = all(), f = leadOf(v); return f && L[0] !== f && L.includes(f) ? [f, ...L.filter((i) => i !== f)] : L; } });
    return v;
  };
  /* первым стоит тот кадр площадки, который ближе к выбранной эстетике; у соседних площадок он не повторяется */
  const SPOT = (i) => !/^(decor|catering|table|team|couple|event-dinner)/.test(i);
  let leadMemo = { k: null, by: {} };
  function leadOf(v) {
    const p = P(), b = S.brief, k = `${p.kind}|${b.city}|${b.place || ''}|${(b.look || []).join()}|${(b.styles || []).join()}`;
    if (leadMemo.k !== k) {
      leadMemo = { k, by: {} }; const used = [];
      if (hasLook()) allVenues().filter((x) => x.kinds.includes(p.kind)).map((x) => [x, x.photos0.filter(SPOT)]).filter(([, l]) => l.length)
        .sort((a, c) => inPlace(c[0]) - inPlace(a[0]) || (a[1].length > 1) - (c[1].length > 1) || scoreV(c[0]) - scoreV(a[0]))
        .forEach(([x, l]) => { const o = byLook(l), i = o.find((z) => !used.includes(z)) || o[0]; used.push(i); leadMemo.by[x.id] = i; });
    }
    return leadMemo.by[v.id];
  }
  D.venues.forEach(look);
  let cityGen = { city: null, list: [] };
  function cityVenues(city) {
    if (cityGen.city === city) return cityGen.list;
    const ci = cityInfo(city);
    const rain = ['Всё внутри', 'Всё внутри', 'Закрытая часть под крышей', 'Всё внутри'], park = [12, 25, 10, 18];
    const list = D.cityVenueTpl.map((t, i) => ({
      id: 'c' + t.k, name: t.name(ci.streets), short: t.short === 'Лофт' || t.short === 'Особняк' ? t.name(ci.streets) : t.short, g: t.g, city, kinds: ['wedding', 'corp', 'event'], kind: t.kind,
      rating: [4.8, 4.7, 4.9, 4.8][i], reviews: [41, 66, 28, 35][i], area: ci.streets[t.at], where: `${ci.streets[t.at]} · центр`, road: 'в черте города', km: 2, out: false, cap: t.cap,
      price: t.price, unit: 'аренда 6 ч', kitchen: t.kitchen, fee: t.fee, ownKitchen: t.ownKitchen, only: t.only, style: t.style, styles: t.styles, night: 0, setting: t.setting, plus: t.plus, open: t.open, match: t.match, mapAt: [30 + i * 12, 40 + (i % 2) * 14],
      ceremony: ['у кирпичной стены в зале', 'в светлом зале', 'на террасе', 'в парадном зале'][i], rain: rain[i], parking: park[i], flat: i !== 3,
      photos: t.photos, looks: t.looks, conds: [['Музыка', 'до 23:00'], ['Парковка', `на ${park[i]} машин`]],
      blurb: t.blurb || '', feedback: t.feedback || [],
      cancel: 'Перенос бесплатно за 30 дней. При отмене позже удерживают 30% предоплаты.',
      manager: { name: ['Ирина Соловьёва', 'Амина Керимова', 'Ольга Миронова', 'Денис Котов'][i], first: ['Ирина', 'Амина', 'Ольга', 'Денис'][i], role: 'менеджер площадки', ini: ['ИС', 'АК', 'ОМ', 'ДК'][i] }, phone: '+7 900 120-4' + i + '-1' + i,
    }));
    list.forEach(look); cityGen = { city, list };
    return list;
  }
  const allVenues = () => { const p = P(); return p.region === 'city' ? cityVenues(p.city) : D.venues; };
  const inPlace = (v, city = S.brief.city) => {
    const r = cityInfo(city).region;
    if (r === 'city') return !D.venues.includes(v);
    if (r === 'kzn') return v.city === 'Казань';
    if (city === 'Москва') return v.city === 'Москва';
    if (city === 'Подмосковье' || city === 'За городом') return v.city === 'Подмосковье';
    return v.city !== 'Казань';
  };
  const PLACE = { 'Загородная усадьба': (v) => v.out, Лофт: (v) => (v.styles || []).includes('Лофт'), Ресторан: (v) => /Ресторан|зал/i.test(v.kind), 'Терраса или веранда': (v) => /Веранд|Террас|веранд/.test(v.kind), 'Банкетный зал': (v) => /зал|Ресторан|Особняк/i.test(v.kind) };
  const ANYC = 'Любой кейтеринг';
  /* условие из брифа → что ответить, если площадка его закрывает, и что предупредить, если нет */
  const COND = {
    'Выездная регистрация': [(v) => !!v.ceremony, (v) => `Регистрация ${cer(v)}`, 'Без выездной регистрации'],
    Ночёвка: [(v) => v.night > 0, (v) => `Ночёвка для ${guestsTxt(v.night).replace(/гость$|гостя$/, 'гостей')}`, 'Без ночёвки'],
    Парковка: [(v) => v.parking > 0, (v) => `Парковка на ${v.parking} ${plural(v.parking, ['машину', 'машины', 'машин'])}`, 'Своей парковки нет'],
    'Рядом с метро': [(v) => !!v.metro, (v) => `Метро «${v.metro}» рядом`, 'Далеко от метро'],
    'Вход без ступеней': [(v) => v.flat, () => 'Без ступеней на входе и в зале', 'Есть ступени на входе'],
    [ANYC]: [(v) => foodKind(v) !== 'only', (v) => `${ownCook() ? 'Можно с вашим кейтерингом' : 'Кейтеринг можно любой'}, ${v.fee ? `сбор ${money(v.fee)} с гостя` : 'без сбора'}`, 'Кейтеринг только от площадки'],
  };
  /* что просили подобрать: пустой список — всё сразу */
  const needs = (b = S.brief) => b.need || [];
  /* что у человека уже есть: этого не ищем и в смету не ставим, остальное подбираем вокруг */
  const have = (b = S.brief) => b.have || [];
  /* ради одного-двух подрядчиков агентство не предлагаем, если о нём не просили */
  const agencyOn = (b = S.brief) => { const n = needs(b); return ['agency', 'both'].includes(b.how) || (n.length ? n.length > 2 : have(b).length < 4); };
  /* нужны только люди: фотограф, ведущий, музыка. Их цена от числа гостей не зависит; если человек его не называл, нигде и не показываем */
  const crewOnly = (b = S.brief) => !['venue', 'catering', 'decor', 'tech'].some((k) => !have(b).includes(k) && (!needs(b).length || needs(b).includes(k)));
  const headsTxt = (b = S.brief) => (!b.guestsKnown && crewOnly(b) ? '' : guestsTxt(b.guests));
  /* как организуют: сами (self), через агентство (agency) или показать и то и другое (both). Не спрашивали — говорим, что сейчас на странице */
  const howOf = (b = S.brief) => b.how || (agencyOn(b) ? 'both' : 'self');
  const need = (id) => { const n = needs(); return !have().includes(id) && (!n.length || n.includes(id)); };
  /* у человека уже есть кейтеринг: площадка должна его пускать, даже если об этом отдельно не просили */
  const ownCook = () => have().includes('catering'), condsOf = (b = S.brief) => (have(b).includes('catering') && !b.conds.includes(ANYC) ? [...b.conds, ANYC] : b.conds);
  /* чего не ищем, то человек берёт на себя */
  const MINEV = { id: 'mine', name: 'Ваша площадка', short: 'Ваша площадка', g: 'f', city: '', kinds: ['wedding', 'corp', 'event'], kind: 'Площадка', area: '', where: '', km: 0, out: false, cap: 1e5, price: 0, unit: '', kitchen: 'ext', styles: [], setting: '', match: {}, photos: [], conds: [], plus: [], feedback: [], parking: 0, manager: { name: '', first: '', role: '', ini: '' }, phone: '' };
  const MINEC = { id: 'mine', name: 'Ваш кейтеринг', short: 'ваш кейтеринг', g: 'm', region: 'any', kinds: ['wedding', 'corp', 'event'], perGuest: { Банкет: 0, Фуршет: 0 }, match: 0, photos: [], menu: '', packs: [], manager: { name: '', first: '', role: '', ini: '' } };

  /* эстетика: сравниваем выбранные фото с фотографиями варианта по меткам */
  const LK = D.look;
  let lookMemo = { k: null, v: {}, n: 0 };
  function lookVec(b = S.brief) {
    const k = `${(b.look || []).join()}|${(b.styles || []).join()}`;
    if (lookMemo.k !== k) {
      const v = {}, add = (t) => { v[t] = (v[t] || 0) + 1; };
      (b.look || []).forEach((i) => (LK.tags[i] || []).forEach(add));
      (b.styles || []).forEach((x) => (LK.styleTags[x] || '').split(' ').filter(Boolean).forEach(add));
      lookMemo = { k, v, n: Object.values(v).reduce((a, x) => a + x * x, 0) };
    }
    return lookMemo;
  }
  /* портфолио под тип мероприятия: на корпоративе и дне рождения свадебных кадров нет */
  const rawPics = (x) => { if (Array.isArray(x)) return x; const L = x.photos0 || x.photos; if (L && L.length) return L; const X = !P().wed && LK.galX[P().kind]; return (X && X[x.id]) || LK.gal[x.id] || (x.work ? [x.work] : []); };
  /* у людей и декора первыми идут работы, похожие на выбранные фото */
  const picsOf = (x) => (Array.isArray(x) ? x : x.photos && x.photos.length ? x.photos : hasLook() ? byLook(rawPics(x)) : rawPics(x));
  function lookBag(x) { const b = {}; rawPics(x).slice(0, 3).forEach((i, n) => (LK.tags[i] || []).forEach((t) => { b[t] = (b[t] || 0) + [1, 0.6, 0.4][n]; })); return b; }
  function lookOf(x) {
    const { v, n } = lookVec(); if (!n) return 0;
    const b = lookBag(x); let m = 0, d = 0;
    Object.keys(b).forEach((t) => { m += b[t] * b[t]; d += b[t] * (v[t] || 0); });
    return m ? d / Math.sqrt(m * n) : 0;
  }
  const hasLook = () => lookVec().n > 0;
  /* кадры по выбранной эстетике: ближе к выбранному — раньше, остальные в прежнем порядке */
  const byLook = (L) => { const { v } = lookVec(), w = (i) => (LK.tags[i] || []).reduce((n, t) => n + (v[t] || 0), 0); return L.map((i, n) => [i, w(i), n]).sort((a, c) => c[1] - a[1] || a[2] - c[2]).map((x) => x[0]); };
  /* где пройдёт: выбранная площадка или место, которое назвал сам заказчик */
  const whereNm = () => { const v = ven(); return !v ? '' : v.id === 'mine' ? (S.place || '').trim() : nx(v.name); };
  /* «Сад и зелень, как на выбранных фото» */
  function lookTags(x) {
    if (!(S.brief.look || []).length || lookOf(x) < 0.42) return [];
    const { v } = lookVec(), b = lookBag(x), f = LK.tags[picsOf(x)[0]] || [];
    return Object.keys(b).filter((k) => v[k] && LK.words[k]).sort((a, c) => f.includes(c) - f.includes(a) || b[c] * v[c] - b[a] * v[a]);
  }
  /* про место говорим, что в нём есть; про людей и декор — что видно в их работах */
  const FOLIO = { garden: 'сад и зелень', water: 'берег и вода', forest: 'лес и сосны', light: 'много света и белого', evening: 'вечерние огни', classic: 'парадные залы', rustic: 'дерево и живые цветы', brick: 'лофты и приглушённый свет', lavender: 'лаванда' };
  const lookTxt = (t, folio) => (!t ? '' : `${folio ? `В портфолио ${FOLIO[t]}` : cap(LK.words[t])}, как на выбранных фото`);
  const lookWhy = (x) => lookTxt(lookTags(x)[0]);
  const common = (x) => (x.styles || []).filter((s) => S.brief.styles.includes(s));
  function scoreV(v) {
    const p = P(), b = S.brief;
    let s = (v.match[p.kind] || 70) + lookOf(v) * 60;
    condsOf(b).forEach((c) => { if (COND[c]) s += COND[c][0](v) ? 3 : -7; });
    if (b.place && PLACE[b.place]) s += PLACE[b.place](v) ? 7 : -6;
    if (v.cap > b.guests * 3.5) s -= 8;
    if (v.cap < b.guests) s -= (1 - v.cap / b.guests) * 200; // никто не вмещает всех: первой ставим самую большую
    return s;
  }
  /* к какому сроку относятся ответы «свободен» и «занят», переписка, выбор и кого скрыли: день, месяц, сезон или «ещё не определились».
     Сменили дату — об этом спрашивают заново, вернули — всё снова на месте */
  const dayKey = () => { const b = S.brief, m = b.dateMode; return m === 'date' ? b.date : m === 'month' ? `month-${b.year}-${b.month}` : m === 'season' ? `season-${b.year}-${b.season}` : 'none'; };
  const isDay = (w) => /^\d{4}-\d\d-\d\d$/.test(w);
  const monthsIn = (w) => {
    if (isDay(w)) return [w.slice(0, 7)];
    const [m, y, z] = w.split('-'), at = (a, i) => iso(+a, +i, 1).slice(0, 7);
    return m === 'month' ? [at(y, z)] : SEAS[z] ? SEAS[z].m.map((i) => at(z === 'winter' && i === 11 ? y - 1 : y, i)) : [];
  };
  /* срок a целиком внутри срока b: 5 июня внутри июня и внутри лета, а в «не определились» помещается любой */
  const inDay = (a, b = dayKey()) => a === b || b === 'none' || (a !== 'none' && !isDay(b) && monthsIn(a).every((x) => monthsIn(b).includes(x)));
  /* что подрядчик сказал о нынешней дате. Называл 12 июня — годится и когда ищут 12 июня, и когда ищут летом; летом дней нет — значит, и 12 июня занят.
     Последний ответ лежит сверху, прежние в was */
  const nowAns = (a) => {
    const w = dayKey(); if (a.st === 'busy') return a.w !== 'none' && inDay(w, a.w) ? a : null;
    const f = a.st === 'free' ? [...new Set([...(a.f || []), ...(isDay(a.w) ? [a.w] : [])])].filter((d) => inDay(d, w)) : []; return f.length ? { ...a, f: isDay(w) ? [] : f } : null;
  };
  const ansAt = (key) => {
    const a = (S.avail || {})[key], L = a ? [a, ...(a.was || [])] : [], at = L.find((x) => x.w === dayKey()); if (at) return at;
    const N = L.map(nowAns).filter(Boolean); return N.length ? N.find((x) => x.st === 'busy') || { ...N[0], f: [...new Set(N.flatMap((x) => x.f))].sort().slice(0, 4) } : null;
  };
  /* скрыли на лето — и на 12 июня его нет; скрыли на 5 июня — на другой день он снова на месте */
  const hidNow = (key) => (S.hid || []).some((x) => { const i = x.lastIndexOf('|'); return x.slice(0, i) === key && inDay(dayKey(), x.slice(i + 1)); });
  const isGone = (key) => hidNow(key) || (ansAt(key) || {}).st === 'busy';
  /* сам подбор не ставит в смету скрытых и тех, кто ответил, что занят */
  const live = (k, l) => { const o = l.filter((x) => !isGone(`${k}/${x.id}`)); return o.length ? o : l; };
  /* «Подобрать ещё»: новые подрядчики приходят партиями (x.more = 1, 2), до нажатия их не видно */
  const opened = (k) => (x) => !x.more || x.more <= ((S.more || {})[k] || 0);
  /* площадки под бриф; если под все условия нет ни одной, честно говорим, какое условие сняли */
  function venuePool() {
    const p = P(), g = S.brief.guests;
    const kind = allVenues().filter((v) => v.kinds.includes(p.kind) && inSeason(v) && opened('venue')(v));
    const here = kind.filter((v) => inPlace(v));
    const pass = (l) => { const o = ownCook() ? l.filter((v) => foodKind(v) !== 'only') : l; return o.length ? o : l; };
    const big = pass(here.filter((v) => v.cap >= g));
    const free = big.filter((v) => !busyOnDate(v));
    const by = (l) => [...l].sort((a, c) => scoreV(c) - scoreV(a));
    let fit = by(free), relax = null;
    if (!fit.length && big.length) { fit = by(big); relax = 'date'; }
    if (!fit.length) { const near = p.msk ? pass(kind.filter((v) => inPlace(v, 'Москва и область') && v.cap >= g)) : []; if (near.length) { fit = by(near); relax = 'place'; } }
    if (!fit.length) { const l = here.length ? here : kind; fit = [...l].sort((a, c) => c.cap - a.cap).slice(0, 3); relax = 'cap'; }
    return { fit, relax, small: here.filter((v) => v.cap < g), busy: relax === 'date' ? [] : big.filter((v) => busyOnDate(v)) };
  }
  const matchOf = (x) => (typeof x.match === 'number' ? x.match : (x.match || {})[P().kind] || 70);
  const inReg = (x) => { const r = P().msk ? 'msk' : 'city'; return (x.region === r || x.region === 'any') && x.kinds.includes(P().kind); };
  const caterPool = () => (need('catering') ? D.caterers.filter(inReg).filter(opened('catering')).sort((a, c) => matchOf(c) - matchOf(a)) : [MINEC]);
  const COORD = () => { const m = P().msk; return { id: 'coord', name: m ? D.coordinator.name : 'Эльвира Гайнуллина', g: 'f', ini: m ? 'МК' : 'ЭГ', photo: m ? D.coordinator.photo : 'm-gajnullina', price: D.coordinator.price, pack: 'Весь день на площадке', line: 'Ведёт тайминг и встречает подрядчиков', rating: 4.9, reviews: 34, match: 80, kinds: ['wedding', 'corp'], region: 'any' }; };
  /* роли команды; декор живёт отдельно, вместе с концепцией */
  const RNAME = { video: 'Видеограф' };
  const roles = () => { const k = P().kind; const l = D.roleSets[k].filter((r) => r.id !== 'decor').map((r) => ({ id: r.id, name: RNAME[r.id] || r.name, gen: r.gen })); if (k !== 'event') l.push({ id: 'coord', name: 'Координатор', gen: 'координатора' }); return l.filter((r) => need(r.id)); };
  const roleOf = (r, m) => (r.id === 'host' && m && m.g === 'f' ? 'Ведущая' : r.name);
  const roleName = (id) => ({ decor: 'Декор', tech: 'Техника' }[id] || (roles().find((r) => r.id === id) || {}).name || '');
  const OFFABLE = ['video', 'music', 'coord'];
  /* декораторов и фотографов сначала сравниваем по выбранным фото */
  const LOOKW = { decor: 40, photo: 24, video: 14 };
  const val = (m, role) => matchOf(m) + (LOOKW[role] ? lookOf(m) * LOOKW[role] : 0);
  const teamPool = (role, all) => (role === 'coord' ? [COORD()] : []).concat((D.team[role] || []).filter(inReg).filter((x) => all || opened(role)(x)).sort((a, c) => val(c, role) - val(a, role)));
  const poolOf = (k) => (k === 'venue' ? venuePool().fit : k === 'catering' ? caterPool() : teamPool(k));
  /* открыть следующую партию; вернёт новые варианты. dry — только посмотреть, есть ли они */
  const openMore = (k, dry) => {
    const was = S.more || {}, had = new Set(poolOf(k).map((x) => x.id)); let L = [];
    for (let n = (was[k] || 0) + 1; n <= 3 && !L.length; n++) { S.more = { ...was, [k]: n }; L = poolOf(k).filter((x) => !had.has(x.id)); }
    if (dry || !L.length) S.more = was;
    return L;
  };
  /* что предложить в конце ряда: ещё варианты, соседний город или написать словами */
  const moreOf = (k) => (openMore(k, true).length ? 'more' : k === 'venue' && P().msk && S.brief.city !== 'Москва и область' ? 'place' : 'ask');
  const conceptList = () => { const l = D.concepts[P().kind].map(there); return [...l].sort((a, c) => lookOf(c) * 60 + c.match - (lookOf(a) * 60 + a.match)); };
  /* «у пруда» и фото под открытым небом — только там, где они есть */
  const AIR = ['ceremony-pond-arch', 'estate-lawn-ceremony', 'tent-table-lights', 'pine-dinner-lights', 'evening-lights-trees'];
  const there = (c) => { const v = c && ven(); if (!v) return c; const pond = /пруд/.test(v.ceremony || ''); return { ...c, name: pond ? c.name : c.name.replace(' у пруда', ''), photos: v.out && warm() ? c.photos : c.photos.filter((x) => !AIR.includes(x)).concat(c.photos.some((x) => AIR.includes(x)) ? ['table-greenery-top', 'decor-lavender-vase'].filter((x) => !c.photos.includes(x)).slice(0, 1) : []) }; };
  /* апрель — октябрь: часть дня можно провести на улице; без даты считаем по лету */
  const warm = (b = S.brief) => { const m = dParts(b).m; return m > 2 && m < 10; };
  /* шатры, сады и крыши работают не круглый год */
  const inSeason = (v, b = S.brief) => {
    if (!v || !v.open || !b.dateMode || b.dateMode === 'none') return true;
    const ok = (m) => m + 1 >= v.open[0] && m + 1 <= v.open[1];
    return b.dateMode === 'season' ? SEAS[b.season].m.some(ok) : ok(dParts(b).m);
  };
  const seasonTxt = (v) => (v.open ? `с ${MGEN[v.open[0] - 1]} по ${low(MNOM[v.open[1] - 1])}` : '');
  /* где пройдёт регистрация: в холод у загородных площадок она в зале */
  const cer = (v) => (!warm() && v.cold) || v.ceremony;
  /* дождь важен, только когда часть дня под открытым небом и на улице тепло */
  const wet = (v) => !!v && !!v.rain && !/^Всё/.test(v.rain) && !/зал|шатр/i.test(v.ceremony || '') && warm();
  const rainTxt = (v) => (wet(v) ? `На случай дождя у площадки есть запасной вариант: ${low(v.rain)}.` : 'Погода не помешает: всё проходит под крышей.');
  const agencyList = () => D.agencies[P().kind] || D.agencies.corp;
  /* агентство, на котором человек остановился: его работа стоит в смете строкой и входит в общую сумму.
     В мероприятиях, где раньше отметили договор с агентством, выбрано оно же */
  const agNow = () => { if (S.brief.how !== 'agency') return null; const id = S.agPick || (((S.tasks || {}).agdeal || {}).done && Object.keys(S.agency || {})[0]); return (id && !hidNow(`agency/${id}`) && agencyList().find((a) => a.id === id)) || null; };
  /* процент агентство берёт с подрядчиков, не с платья и колец */
  const agWith = (a, work) => (a ? Math.floor(work * (100 + a.fee) / 1e4) * 100 : work);
  const agWork = (a, work = est().work) => agWith(a, work) - work;
  /* через агентство или «оба варианта»: бюджет общий с работой агентства, подрядчикам из него остаётся меньше.
     Заявки ушли — организуют сами, и весь бюджет снова на подрядчиков */
  const agCut = () => { const g = agNow(); return g ? 1 + g.fee / 100 : !['agency', 'both'].includes(S.brief.how) || (S.sentAt && !(S.quiz && !S.quiz.edit && !S.quiz.done)) ? 1 : 1 + Math.max(...agencyList().map((a) => a.fee)) / 100; };

  const byId = (list, id) => list.find((x) => x.id === id);
  const venue = (id) => (id === 'mine' ? MINEV : byId(allVenues(), id) || byId(D.venues, id));
  const caterer = (id) => (id === 'mine' ? MINEC : id === 'own' ? ownCater() : byId(D.caterers, id));
  /* раздел проекта и стоит ли он сейчас в смете: на всё сразу бюджета может не хватать, тогда часть разделов ждёт */
  const slotOf = (k, b = S.b) => (k === 'venue' || k === 'catering' || k === 'concept' || k === 'tech' ? b[k] : k === 'decor' ? b.concept.decor : b.team.roles[k]);
  const inSum = (k) => { const x = S.b && need(k) && slotOf(k); return !!x && !x.off && !x.self && (k !== 'decor' || !!x.pick); };
  /* место, с которым считаем: выбранная площадка; пока её нет в смете, место за заказчиком */
  const ven = (b = S.b) => (!b || !b.venue ? null : b.venue.off ? MINEV : venue(b.venue.pick));
  /* площадка, кухня которой сейчас кормит гостей */
  const feeds = () => { const v = inSum('catering') && ven(); return v && ownFood(v) ? v : null; };
  /* не поместилось в бюджет и до сих пор не добавлено */
  const waits = () => [...((S.b && S.b.part) || []), ...((S.b && S.b.lost) || [])].filter((k) => need(k) && slotOf(k) && !inSum(k));
  /* разделы от важного к менее важному и как их назвать: «площадка», «кроме площадки», «добавить площадку» */
  const RANK = ['venue', 'catering', 'photo', 'host', 'decor', 'music', 'tech', 'video', 'coord'];
  const RANKW = { venue: ['площадка', 'площадки', 'площадку', 'f'], catering: ['кейтеринг', 'кейтеринга', 'кейтеринг'], photo: ['фотограф', 'фотографа', 'фотографа'], host: ['ведущий', 'ведущего', 'ведущего'], decor: ['декор', 'декора', 'декор'], music: ['музыка', 'музыки', 'музыку', 'f'], tech: ['техника', 'техники', 'технику', 'f'], video: ['видеограф', 'видеографа', 'видеографа'], coord: ['координатор', 'координатора', 'координатора'] };
  const asked = () => { const R = roles().map((r) => r.id); return RANK.filter((k) => need(k) && (['venue', 'catering', 'decor', 'tech'].includes(k) || R.includes(k))); };
  const partsTxt = (ids, form = 0) => { const L = ids.map((k) => RANKW[k][form]); return L.length > 1 ? `${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : L[0] || ''; };
  /* «Вошёл / Вошла / Вошли» под список */
  const partsGv = (ids, w) => (ids.length > 1 ? w[2] : w[RANKW[ids[0]][3] === 'f' ? 1 : 0]);
  const readyAt = (role, id) => (D.ready[id] || D.ready[role] || {})[P().kind] || '';
  /* у студий без портрета на карточке работа под вид мероприятия */
  Object.values(D.team).flat().filter((m) => m.works).forEach((m) => { const base = m.work; Object.defineProperty(m, 'work', { get: () => m.works[P().kind] || base }); });
  const member = (role, id) => (role === 'coord' && (!id || id === 'coord') ? COORD() : byId(D.team[role] || [], id));
  const concept = (id) => there(byId(D.concepts[P().kind], id) || D.concepts[P().kind][0]);
  const agency = (id) => byId(agencyList(), id);
  const kv = (o) => (o && typeof o === 'object' ? (o[P().kind] != null ? o[P().kind] : Object.values(o)[0]) : o);
  /* декор считается от числа гостей: столов меньше — смета меньше */
  const decorK = () => { const base = { wedding: 80, corp: 120, event: 30 }[P().kind]; return Math.min(1.5, Math.max(0.45, 0.4 + 0.6 * S.brief.guests / base)); };
  /* прокат считается от числа гостей и площадки; v — площадка, если это не та, что в смете */
  const isKit = (m) => D.team.tech.includes(m), kitOf = (m, v) => kitFor(v && v.id ? v : ven() || MINEV, S.brief.guests, m.id);
  const mPrice = (m, v) => { if (isKit(m)) return kitOf(m, v).price; const p = kv(m.price); return D.team.decor.includes(m) ? Math.round(p * decorK() / 5000) * 5000 : p; };
  const mPack = (m) => (isKit(m) ? kitOf(m).name : kv(m.pack));
  const mLine = (m) => kv(m.line);
  const cMenu = (c) => { const t = kv(c.menu) || '', f = food(), has = (c.packs || []).some((p) => !/^Фуршет/.test(p.name)); return f.sit && (f.stand || !has) ? t : t.replace(/(банкет|фуршет)(?: и (?:банкет|фуршет))?/gi, (m, w) => (/[БФ]/.test(w[0]) ? (f.sit ? 'Банкет' : 'Фуршет') : f.sit ? 'банкет' : 'фуршет')); };
  /* банкет, фуршет или оба: тогда фуршет накрывают на встрече гостей, это примерно две пятых полного */
  const food = () => ({ sit: S.brief.format !== 'Фуршет', stand: /фуршет/i.test(S.brief.format) });
  const r100 = (n) => Math.round(n / 100) * 100;
  const perGuest = (c) => { if (c.own) return ownPer(c.own); const f = food(), P1 = c.perGuest; return (f.sit ? P1['Банкет'] : 0) + (f.stand ? (f.sit ? r100(P1['Фуршет'] * 0.4) : P1['Фуршет']) : 0); };
  const ownPer = (v) => { const f = food(), k = v.ownKitchen || 0; return f.sit ? k + (f.stand ? r100(k * 0.28) : 0) : r100(k * 0.7); };
  const foodTxt = () => (S.brief.format === 'Банкет и фуршет' ? 'Фуршет и банкет' : S.brief.format || 'Банкет');

  /* ---------------- шаги проекта ---------------- */
  const BLOCKS_ALL = {
    wedding: [['venue', 'Площадка', 'площадку'], ['catering', 'Кейтеринг', 'кейтеринг'], ['team', 'Команда', 'команду'], ['concept', 'Оформление', 'оформление'], ['tech', 'Техника', 'технику']],
    corp: [['venue', 'Площадка', 'площадку'], ['catering', 'Кейтеринг', 'кейтеринг'], ['team', 'Программа и команда', 'команду'], ['concept', 'Оформление', 'оформление'], ['tech', 'Сцена и техника', 'технику']],
    event: [['venue', 'Площадка', 'площадку'], ['catering', 'Кейтеринг', 'кейтеринг'], ['team', 'Команда', 'команду'], ['concept', 'Оформление', 'оформление'], ['tech', 'Звук и свет', 'технику']],
  };
  const NEEDB = { venue: () => need('venue'), catering: () => need('catering'), team: () => roles().length > 0, concept: () => need('decor'), tech: () => need('tech') };
  const blocks = () => BLOCKS_ALL[P().kind].filter(([id]) => NEEDB[id]()).map(([id, name, acc]) => ({ id, name, acc }));
  const blockName = (id) => (blocks().find((b) => b.id === id) || {}).name || '';
  /* в смете всегда стоит вариант по умолчанию, поэтому отдельного «утвердить» нет */
  const isOk = (id) => !!S.b[id];
  const okCount = () => blocks().filter((b) => isOk(b.id)).length;
  const allOk = () => okCount() === blocks().length;
  const nextStep = () => { const n = blocks().find((b) => !isOk(b.id)); return n ? n.id : 'send'; };
  const sent = () => S.stage !== 'choose';

  /* ---------------- смета: одна модель на все экраны ---------------- */
  /* комплект проката id: [что это, сколько стоит, иконка и коротко для карточки, если туда идёт]. Чем больше гостей, тем мощнее; на корпоратив
     привозят сцену, если у площадки её нет, в шатёр генератор. Цена обычного комплекта умножается на коэффициент проката, генератор у всех один */
  function kitFor(v, g, id) {
    const p = P(), m = member('tech', id) || D.team.tech[0], K = m.kit, n = g <= 40 ? 0 : g <= 100 ? 1 : g <= 200 ? 2 : 3, big = p.corp || g > 120, light = big ? K.beam : K.warm, k = m.kl || m.k, r5 = (x) => Math.round(x / 500) * 500, items = [];
    items.push([K.sound[n], [24000, 48000, 96000, 140000][n], 'i-speaker', `Колонки и ${K.mics[n]}${NB}${plural(K.mics[n], ['микрофон', 'микрофона', 'микрофонов'])}`]);
    items.push([light[0], big ? 56000 : n ? 22000 : 12000, 'i-light', light[1]]);
    if (p.corp) items.push([`LED-⁠экран ${K.led}`, 68000, 'i-screen', v.stage ? `LED-⁠экран ${K.led}` : `Сцена ${K.stage} и LED-⁠экран`], ...(v.stage ? [] : [[`Сцена ${K.stage}`, 40000]])); else if (p.wed) items.push([`Экран ${K.screen} для слайд-шоу`, 14000, 'i-screen', `Экран ${K.screen}`]);
    /* всё, кроме света, дорожает по своему коэффициенту, на свет приходится остальная разница */
    const sum = () => items.reduce((a, x) => a + x[1], 0), all = r5(sum() * m.k);
    if (m.k !== 1) { items.forEach((x, i) => { if (i !== 1) x[1] = r5(x[1] * k); }); items[1][1] += all - sum(); }
    if (v.tent) items.push(['Генератор для шатра', 14000]);
    const name = p.corp ? (v.stage ? 'Звук, свет, экран' : 'Сцена, звук, свет, экран') : p.wed ? 'Звук, свет, экран' : /гирлянд/.test(light[1]) ? 'Колонки и гирлянды' : 'Колонки и свет';
    /* со своим генератором линия от площадки не нужна */
    return { items, name, price: sum(), conds: m.conds.filter(([t]) => !(v.tent && t === 'Питание')), man: ['Техник на монтаж и настройку', 'Техник весь вечер', 'Два техника весь вечер'][K.stay] };
  }
  /* ---------------- площадка и кейтеринг ----------------
     both — есть кейтеринг от площадки, другой тоже можно (иногда со сбором); only — другой нельзя; none — кухни нет, кейтеринг приглашают.
     S.b.catering.pick === 'own' — кейтеринг от площадки, иначе приглашённый. Аренда от кейтеринга не меняется никогда:
     сбор площадки за другой кейтеринг стоит внутри суммы кейтеринга */
  const foodKind = (v) => (!v || !v.ownKitchen ? 'none' : v.only ? 'only' : 'both');
  const ownFood = (v, id = S.b && S.b.catering.pick) => need('catering') && (foodKind(v) === 'only' || (foodKind(v) === 'both' && id === 'own'));
  /* кейтеринг от площадки: те же поля, что у приглашённого, только еда и люди площадки */
  const ownCater = (v = ven()) => {
    if (foodKind(v) === 'none') return null;
    const L = v.photos.filter((p) => /table|cater|dinner/.test(p));
    return { id: 'own', own: v, key: `venue/${v.id}`, name: 'Кейтеринг от площадки', short: 'кейтеринг от площадки', g: 'm', photos: (D.own || {})[v.id] || [...L, ...v.photos.filter((p) => !L.includes(p))], menu: '', packs: [], manager: v.manager, phone: v.phone, rating: v.rating, reviews: v.reviews };
  };
  const OWN = { id: 'own' };
  /* насколько подходит кейтеринг с этой площадкой: при равных условиях удобнее от площадки */
  const likeFood = (v, c) => { const any = condsOf().includes(ANYC), both = foodKind(v) === 'both'; return c.id === 'own' ? 41 - (any && both ? 8 : 0) : matchOf(c) * 0.5 - (both && !any ? 8 : 0); };
  const eaters = () => S.brief.guests;
  /* строки кейтеринга в смете: меню, обслуживание, напитки, торт, выезд и сбор площадки */
  function foodRows(v, id, save = S.save) {
    const n = eaters(), own = ownFood(v, id), c = own ? null : (id !== 'own' && caterer(id)) || caterPool()[0], pg = own ? ownPer(v) : perGuest(c), meal = n * pg, barPer = barPerOf();
    const L = [
      { who: own ? `${foodTxt()} от площадки` : `${foodTxt()}, ${c.short}`, calc: `${n} × ${num(pg)}${NB}₽`, sum: meal },
      { who: 'Обслуживание', calc: '10% от меню', sum: Math.round(meal * 0.1) },
      save.bar ? { who: 'Напитки, алкоголь ваш', calc: `${n} × ${BARLESS}${NB}₽`, sum: n * BARLESS } : { who: 'Бар и напитки', calc: `${n} × ${num(barPer)}${NB}₽`, sum: n * barPer },
    ];
    if (P().wed) { const big = n > 60 && !save.cake2; L.push({ who: big ? 'Торт в 3 яруса' : 'Торт в 2 яруса', calc: own ? 'кондитер площадки' : c.short, sum: big ? 46000 : 32000 }); }
    else if (S.brief.type === 'День рождения') L.push({ who: 'Торт', calc: `на ${guestsTxt(n)}`, sum: 8000 + n * 200 });
    const far = own ? 0 : tripFee(c, v); if (far) L.push({ who: 'Выезд за город', calc: 'повара, официанты и посуда', sum: far });
    if (!own && v.fee) L.push({ who: 'Сбор площадки за другой кейтеринг', calc: `${n} × ${num(v.fee)}${NB}₽`, sum: n * v.fee, fee: 1 });
    return L;
  }
  /* что у площадки с кейтерингом: sum — от площадки на ваших гостей (их n), per — меню на гостя, fee — сбор за другой с гостя,
     other — можно ли другой, txt — короткая строка для карточки */
  function foodOf(v) {
    const kind = foodKind(v), on = need('catering'), fee = (v && v.fee) || 0, n = eaters(), sum = on && kind !== 'none' ? foodRows(v, 'own').reduce((a, r) => a + r.sum, 0) : 0;
    const other = kind === 'only' ? 'нельзя' : `${kind === 'none' ? 'любой' : 'можно'}, ${fee ? `сбор ${money(fee)} с гостя` : 'без сбора'}`;
    const txt = ownCook() ? (kind === 'only' ? 'Ваш кейтеринг сюда нельзя' : `Ваш кейтеринг можно, ${fee ? `сбор ${money(n * fee)}` : 'без сбора'}`)
      : kind === 'none' ? (on ? 'Кейтеринг выбираете отдельно' : '') : `${kind === 'only' ? 'Кейтеринг только от площадки' : 'Есть кейтеринг'}${sum ? `, ${money(sum)}` : ''}`;
    return { kind, sum, n, per: kind === 'none' ? 0 : ownPer(v), fee, other, txt };
  }
  /* то же строками, для условий площадки */
  function foodConds(v) {
    const { kind, per, other } = foodOf(v);
    if (ownCook()) return [['Ваш кейтеринг', kind === 'only' ? 'нельзя, только от площадки' : other.replace('любой', 'можно')]];
    return kind === 'none' ? [['Кейтеринг', other]] : [['Кейтеринг от площадки', `${money(per)} на гостя`], ['Другой кейтеринг', other]];
  }
  /* кейтеринг, который выбрал сам человек: поставил в смету или уже отправил ему заявку */
  const handOf = (x) => (x.by || (S.deals && S.deals.catering) ? x.pick : x.want);
  /* какой кейтеринг встанет вместе с площадкой. Выбранный человеком остаётся, если площадка его пускает;
     иначе от площадки, а если с ним выходит дороже бюджета, то приглашённый */
  function foodFor(v, b = S.b) {
    const x = b.catering, k = foodKind(v), hand = handOf(x);
    if (!need('catering')) return x.pick;
    if (k === 'only') return 'own';
    if (hand && (hand !== 'own' || k === 'both')) return hand;
    if (k === 'none' && x.pick !== 'own') return x.pick;
    const lim = limitOf(), sum = (id) => est({ ...b, venue: { ...b.venue, pick: v.id, off: false }, catering: { ...x, pick: id } }).work, fits = (id) => !lim || sum(id) <= lim;
    const out = [...new Set([x.pick, ...x.short, ...caterPool().map((c) => c.id)])].filter((id) => id && id !== 'own' && caterer(id));
    if (k === 'both') return (condsOf().includes(ANYC) ? [...out, 'own'] : ['own', ...out]).find(fits) || 'own';
    return out.find(fits) || [...out].sort((a, c) => sum(a) - sum(c))[0];
  }
  /* поставить площадку вместе с её кейтерингом. Если новая площадка не пускает выбранный кейтеринг, он ждёт в want и вернётся с другой площадкой */
  function setVenue(id, b = S.b) {
    const x = b.catering, f = foodFor(venue(id), b), hand = handOf(x);
    b.venue.pick = id; b.venue.off = false; if (f === x.pick) return b;
    x.pick = f; x.by = hand && f === hand ? 1 : 0; if (hand && !x.by) x.want = hand; else delete x.want;
    return b;
  }
  /* площадку убрали из сметы: её кейтеринга без неё нет, на его место встаёт приглашённый */
  function dropVenue(b = S.b) {
    const x = b.catering, was = x.pick; b.venue.off = true; if (was !== 'own') return b;
    x.pick = foodFor(MINEV, { ...b, catering: { ...x, by: 0, want: null } }); if (x.by) x.want = was; x.by = 0;
    return b;
  }
  const BARLESS = 450;
  const barPerOf = () => (P().wed ? 1600 : P().corp ? 1400 : 1200);
  const ownBar = (v) => v.id === 'mine' || (v.conds || []).some((c) => c[0] === 'Свой алкоголь' && /без сбора|можно/.test(c[1]));
  /* студии, которые и так снимают только клип: длинного фильма у них нет */
  const clipOnly = (id) => ['mig', 'minuta'].includes(id);
  /* платный выезд кухни за город сразу в смете: иначе итог был бы меньше того, что придётся заплатить */
  const tripFee = (c, v) => { const m = v.out && Array.isArray(c.travel) && /(\d[\d\s]*)₽/.exec(c.travel[1]); return m ? +m[1].replace(/\D/g, '') : 0; };
  function est(pr = S.b, save = S.save) {
    const p = P(), b = S.brief, g = b.guests;
    const gFood = eaters(), v = ven(pr), cat = foodRows(v, pr.catering.pick, save), out = (who, role) => [{ who, calc: '', sum: 0, off: true, role }];
    const team = roles().map((r) => {
      const R = pr.team.roles[r.id]; if (!R || !R.pick) return null;
      const m = member(r.id, R.pick); let sum = mPrice(m), calc = mPack(m);
      if (r.id === 'host') calc = calc.replace(/^Ведущ(?:ий|ая) /, '');
      if (r.id === 'host' && S.hostChange) { sum += +S.hostChange > 1 ? +S.hostChange : 5000; calc = `${calc}, ещё ${S.hostMore || 'полчаса'}`; }
      if (r.id === 'video' && save.clip && !clipOnly(m.id)) { sum = Math.max(sum - 40000, Math.round(sum * 0.6 / 1000) * 1000); calc = p.corp ? 'только ролик' : 'только клип'; }
      return { who: R.self ? `${r.name}, ${r.id === 'music' ? 'своя' : 'свой'}` : `${roleOf(r, m)}, ${nx(m.name)}`, calc: R.self ? 'оплачиваете сами' : R.off ? 'без этой роли' : calc, sum: R.off ? 0 : sum, off: !!R.off, role: r.id };
    }).filter(Boolean);
    const dm = pr.concept.decor && pr.concept.decor.pick ? member('decor', pr.concept.decor.pick) : null, noD = !!dm && !!pr.concept.decor.off, noT = !!pr.tech.off;
    const con = noD ? out(dm.name, 'decor') : [{ who: dm ? `${dm.name}` : 'Без декора', calc: dm ? `${low(mPack(dm))}, на ${guestsTxt(g)}` : '', sum: dm ? mPrice(dm) : 0, role: 'decor' }];
    const tm = member('tech', pr.tech.pick) || D.team.tech[0], kit = kitFor(v, g, tm.id);
    const tech = noT ? out(tm.name, 'tech') : [{ who: tm.name, calc: `${low(kit.name)}, на ${guestsTxt(g)}`, sum: kit.price, role: 'tech' }];
    const sections = [
      { id: 'venue', title: blockName('venue'), rows: pr.venue.off ? out(venue(pr.venue.pick).name, 'venue') : [{ who: v.name, calc: v.unit, sum: v.price }, ...(ownCook() && v.fee ? [{ who: 'Сбор площадки за ваш кейтеринг', calc: `${gFood} × ${num(v.fee)}${NB}₽`, sum: gFood * v.fee, fee: 1 }] : [])] },
      { id: 'catering', title: blockName('catering'), rows: pr.catering.off ? out(pr.catering.pick === 'own' || ownFood(v, pr.catering.pick) ? 'Кейтеринг от площадки' : caterer(pr.catering.pick).name, 'catering') : cat },
      { id: 'team', title: blockName('team'), rows: team },
      { id: 'concept', title: blockName('concept'), rows: con },
      { id: 'tech', title: blockName('tech'), rows: tech },
    ].filter((s) => NEEDB[s.id]());
    sections.forEach((s) => { s.sum = s.rows.reduce((a, r) => a + r.sum, 0); });
    /* work — то, что заплатят подрядчикам: только это сравниваем с бюджетом. total — вместе с работой выбранного агентства и своими расходами, эту сумму человек и видит */
    const work = sections.reduce((a, s) => a + s.sum, 0), led = agNow(), fee = agWork(led, work), own = ownSum(), total = work + fee + own, budget = budgetOf(), left = budget == null ? null : Math.floor(budget / agCut()) - work;
    if (fee) sections.push({ id: 'agency', title: 'Агентство', rows: [{ who: `«${led.name}»`, calc: `${led.fee}%`, sum: fee, role: 'agency' }], sum: fee });
    if (own) sections.push({ id: 'own', title: 'Свои расходы', rows: ownList().map((x) => ({ who: x.t, calc: '', sum: x.sum, role: 'own' })), sum: own });
    return { sections, total, work, budget, left, kit, perGuest: Math.round(total / eaters() / 100) * 100 };
  }
  /* ---------------- свои расходы ----------------
     Платье, кольца, дорога родителей: пара покупает это сама, но видит в общей сумме. Подбор, бюджет, процент агентства, заявки и предоплаты считаются без них.
     Функции меняют только данные, страницу перерисовывает EV.redraw({ from }) */
  const ownList = () => S.own || (S.own = []);
  const ownSum = () => ownList().reduce((a, x) => a + x.sum, 0);
  /* новая строка; назван id — правка прежней. Без названия или суммы ничего не меняется и вернётся null */
  function ownAdd(t, sum, id) {
    const L = ownList(), nm = String(t || '').replace(/\s+/g, ' ').trim(), n = Math.round(+sum) || 0, x = L.find((y) => y.id === id); if (!nm || n <= 0) return null;
    let k = Date.now(); while (L.some((y) => y.id === `o${k}`)) k++;
    const z = x || { id: `o${k}` }; Object.assign(z, { t: nm, sum: n }); if (!x) L.push(z); persist(); return z;
  }
  /* убирает строку и отдаёт функцию, которая поставит её на прежнее место; если тем временем открыли другое мероприятие, ничего не делает */
  function ownDel(id) {
    const L = ownList(), i = L.findIndex((x) => x.id === id), ev = evId(); if (i < 0) return null;
    const [x] = L.splice(i, 1); persist();
    return () => { const N = ownList(); if (evId() !== ev || N.some((y) => y.id === x.id)) return null; N.splice(Math.min(i, N.length), 0, x); persist(); return x; };
  }
  function budgetOf(b = S.brief) { if (b.bmode === 'none' || !b.budget) return null; return b.bmode === 'guest' ? b.budget * b.guests : b.budget; }
  const budgetTxt = (b = S.brief) => b.bmode === 'none' || !b.budget ? 'пока не знаем' : b.bmode === 'guest' ? `до ${money(b.budget)} на гостя` : `до ${mln(b.budget)}`;
  const total = () => est().total;
  const blockSum = (id, e = est()) => { const s = e.sections.find((x) => x.id === id); return s ? s.sum : 0; };
  /* сбор внутри суммы кейтеринга: платят его площадке, поэтому в её заявке он и стоит */
  const feeSum = (e = est()) => ((e.sections.find((s) => s.id === 'catering') || { rows: [] }).rows.find((r) => r.fee) || {}).sum || 0;
  /* итог проекта, если подставить другой вариант; площадка встаёт вместе со своим кейтерингом */
  const totalWith = (blk, id, role) => agWith(agNow(), workWith(blk, id, role)) + ownSum();
  function workWith(blk, id, role) {
    const c = JSON.parse(JSON.stringify(S.b)), x = slotOf(blk === 'team' ? role : blk, c); if (blk === 'venue') setVenue(id, c); else x.pick = id; x.off = false;
    return est(c).work;
  }
  const agencySum = (a) => agWith(a, est().work) + ownSum();

  /* ---------------- подбор: лучший по совпадению проект в пределах бюджета ----------------
     rich — для верхнего диапазона: из подходящих берём самые сильные и дорогие */
  const W = { host: 0.3, photo: 0.25, video: 0.15, music: 0.15, coord: 0.1, decor: 0.3, tech: 0.2 };
  function fit(limit = budgetOf(), keep = {}, rich = false) {
    const vp = venuePool(), cs = live('catering', caterPool()), R = roles(), kt = keep.team || {}, g = S.brief.guests, wed = P().wed, all = !needs().length;
    let vs = !need('venue') ? [MINEV] : keep.venue ? [venue(keep.venue)] : live('venue', vp.fit);
    /* выбранный человеком кейтеринг не ведём туда, где его не пустят */
    if (keep.catering && keep.catering !== 'own') { const L = vs.filter((v) => foodKind(v) !== 'only'); if (L.length) vs = L; }
    /* у площадки с кухней сравниваем её кейтеринг и приглашённые */
    const kept = keep.catering && keep.catering !== 'own' ? [caterer(keep.catering)] : cs;
    const cooks = (v) => { const k = foodKind(v); return !need('catering') ? [cs[0]] : k === 'only' || (k === 'both' && keep.catering === 'own') ? [OWN] : k === 'both' && !keep.catering ? [OWN, ...cs] : kept; };
    const dear = (l) => (rich ? [...l].sort((a, c) => mPrice(c) - mPrice(a)) : l), pools = {};
    R.forEach((r) => { pools[r.id] = kt[r.id] ? [member(r.id, kt[r.id].pick)] : dear(live(r.id, teamPool(r.id))); });
    ['decor', 'tech'].filter(need).forEach((k) => { pools[k] = keep[k] ? [member(k, keep[k])] : dear(live(k, teamPool(k))); });
    /* без чего мероприятие состоится, если денег не хватает. Названное человеком прямо не убираем */
    const OFFL = all ? { video: 9, music: 6, coord: 5 } : {};
    const top = Math.max(1, ...vs.map((v) => v.price)), cTop = Math.max(1, ...cs.map(perGuest));
    let best = null, least = null;
    vs.forEach((v) => {
      cooks(v).forEach((c) => {
        const bare = { venue: { pick: v.id }, catering: { pick: c.id }, team: { roles: {} }, concept: { decor: { pick: null } }, tech: { off: true } };
        const fixed = est(bare, {}).work, cur = {}, off = {}, soft = {};
        Object.keys(pools).forEach((r) => { cur[r] = pools[r][0]; off[r] = kt[r] ? !!kt[r].off : false; });
        /* мелкая экономия, которую гости почти не заметят: свой алкоголь, торт пониже */
        const SOFT = { bar: need('catering') && ownBar(v) ? [g * (barPerOf() - BARLESS), 5] : null, cake2: wed && need('catering') && g > 60 ? [14000, 2] : null };
        const sum = () => { const s = fixed + Object.keys(cur).reduce((a, r) => a + (off[r] || !cur[r] ? 0 : mPrice(cur[r], v)), 0) - Object.keys(soft).reduce((a, k) => a + SOFT[k][0], 0); return s; };
        let loss = 0, guard = 0;
        while (limit != null && sum() > limit && guard++ < 60) {
          let x = null; const cand = (l, sv, o) => { if (sv > 0 && (!x || l / sv < x.k)) x = { k: l / sv, l, ...o }; };
          Object.keys(cur).forEach((r) => {
            if (off[r] || !cur[r]) return;
            pools[r].forEach((m) => cand(Math.max(0.5, (val(cur[r], r) - val(m, r)) * W[r]), mPrice(cur[r], v) - mPrice(m, v), { r, m }));
            if (OFFL[r] && !kt[r]) cand(OFFL[r], mPrice(cur[r], v), { r, off: true });
          });
          Object.keys(SOFT).forEach((k) => { if (SOFT[k] && !soft[k]) cand(SOFT[k][1], SOFT[k][0], { soft: k }); });
          if (!x) break;
          loss += x.l; if (x.soft) soft[x.soft] = true; else if (x.off) off[x.r] = true; else cur[x.r] = x.m;
        }
        /* что осталось от бюджета, возвращаем туда, где это заметнее */
        if (limit != null && loss && sum() <= limit) {
          Object.keys(soft).forEach((k) => { delete soft[k]; if (sum() > limit) soft[k] = true; });
          Object.keys(off).forEach((r) => { if (off[r] && !kt[r]) { off[r] = false; if (sum() > limit) off[r] = true; } });
          Object.keys(cur).filter((r) => cur[r] && !off[r]).sort((a, c2) => W[c2] - W[a]).forEach((r) => {
            const was = cur[r], w = (m) => (rich ? mPrice(m) : val(m, r));
            const up = pools[r].filter((m) => w(m) > w(was)).sort((a, c2) => w(c2) - w(a)).find((m) => { cur[r] = m; const ok = sum() <= limit; cur[r] = was; return ok; });
            if (up) cur[r] = up;
          });
        }
        const t = sum(), extra = rich ? v.price / top * 14 + (c === OWN ? ownPer(v) : perGuest(c)) / cTop * 12 : 0;
        const one = { v, c, cur, off, soft, total: t, score: scoreV(v) + likeFood(v, c) - loss + extra };
        if (!least || t < least.total) least = one;
        if ((limit == null || t <= limit) && (!best || one.score > best.score)) best = one;
      });
    });
    return Object.assign(best || least, { over: !best, relax: keep.venue || !need('venue') ? null : vp.relax });
  }
  /* бюджет назван — держимся его; «ещё не определились» — берём один из трёх уровней */
  const LEVELS = [['eco', 'Экономно'], ['comfort', 'Комфортно'], ['lux', 'С размахом']];
  const limitOf = () => { const b = budgetOf(); return Math.floor((b != null ? b : levelSum(S.level)) / agCut()); };
  /* потолок для суммы, которую видит человек: в ней уже работа агентства, а свои расходы стоят поверх бюджета, поэтому подходит ли вариант, от них не зависит */
  const topOf = () => agWith(agNow(), limitOf()) + ownSum();
  const levelSum = (id) => budgetSteps().steps[Math.max(0, LEVELS.findIndex((x) => x[0] === id))];
  /* на всё сразу бюджета нет: по важности ставим то, что помещается, остальное ждёт в рядах ниже и добавляется одним нажатием.
     a — самый недорогой полный набор, из него варианты для разделов, которые не вошли; keep.out — что человек убрал сам;
     hungry — кейтеринг не помещается: на его деньги не берём людей подороже, а видеографа и координатора ставим, только если о них просили */
  function pack(limit, keep, a) {
    const g = S.brief.guests, R = roles().map((r) => r.id), kt = keep.team || {}, gone = keep.out || {}, room = limit, cp = caterPool();
    const want = asked().filter((k) => !gone[k] && !(kt[k] && kt[k].off)), hungry = (c) => !c && want.includes('catering');
    const extra = (c, k) => hungry(c) && !needs().length && !mine(k) && ['video', 'coord'].includes(k);
    const mine = (k) => (kt[k] ? kt[k].pick : keep[k]), pools = {};
    const rest = want.filter((k) => !['venue', 'catering'].includes(k)).sort((x, y) => !!mine(y) - !!mine(x));
    rest.forEach((k) => { pools[k] = mine(k) ? [member(k, mine(k))] : teamPool(k); });
    const vs = !want.includes('venue') ? [null] : keep.venue ? [venue(keep.venue)] : [...venuePool().fit, null];
    let best = null;
    vs.forEach((v) => {
      const at = v || MINEV, kind = foodKind(at);
      const kc = keep.catering, hand = !kc ? null : kc !== 'own' ? caterer(kc) : kind !== 'none' ? OWN : null;
      if (kind === 'only' && hand && hand !== OWN && !keep.venue) return;
      const cs = !want.includes('catering') ? [null] : kind === 'only' ? [OWN, ...(kc ? [] : [null])] : hand ? [hand] : kind === 'both' ? [OWN, ...cp, null] : [...cp, null];
      cs.forEach((c) => {
        const soft = { bar: !!c && ownBar(at), cake2: !!c && P().wed && g > 60 }, cur = {}, got = { venue: !!v, catering: !!c };
        const base = () => est({ venue: { pick: at.id, off: !v && need('venue') }, catering: { pick: (c || cp[0]).id, off: !c }, team: { roles: {} }, concept: { decor: { pick: null } }, tech: { off: true } }, soft).work;
        let left = room - base(); if (left < 0) return;
        const put = (k) => {
          const m = [...pools[k]].sort((x, y) => mPrice(x, at) - mPrice(y, at))[0], p = m ? mPrice(m, at) : Infinity;
          if (p > left) return false; left -= p; got[k] = true; cur[k] = m; return true;
        };
        if (rest.some((k) => !extra(c, k) && !put(k) && mine(k))) return;
        const vec = want.map((k) => +!!got[k]).join(''); if (best && vec < best.vec) return;
        /* остаток возвращаем туда, где это заметнее: напитки, торт, потом люди, которые подходят больше, но в той же цене:
           пока нет главного, дорогой декоратор не нужен */
        ['bar', 'cake2'].forEach((k) => { if (!soft[k]) return; const was = base(); soft[k] = false; const d = base() - was; if (d > left) soft[k] = true; else left -= d; });
        (hungry(c) ? [] : Object.keys(cur)).sort((x, y) => W[y] - W[x]).forEach((k) => {
          const was = cur[k], up = pools[k].filter((m) => val(m, k) > val(was, k) && mPrice(m, at) <= mPrice(was, at) * 1.6 && mPrice(m, at) - mPrice(was, at) <= left).sort((x, y) => val(y, k) - val(x, k))[0];
          if (up) { left -= mPrice(up, at) - mPrice(was, at); cur[k] = up; }
        });
        const score = (v ? scoreV(v) : 0) + (c ? likeFood(at, c) : need('catering') && kind === 'only' ? -10 : 0) - (soft.bar ? 5 : 0) - (soft.cake2 ? 2 : 0) + Object.keys(cur).reduce((n, k) => n + val(cur[k], k) * W[k], 0);
        if (!best || vec > best.vec || score > best.score) best = { vec, score, v, c, cur, got, soft, total: limit - left };
      });
    });
    if (!best) return null;
    /* кейтеринг в сумму не вошёл: в ряду наготове стоит убранный человеком или самый недорогой для этой площадки */
    const waitFood = (v, was, soft) => { const k = foodKind(v), L = [...(k === 'none' ? [] : [OWN]), ...(k === 'only' ? [] : cp)], sum = (c) => foodRows(v || MINEV, c.id, soft).reduce((n, r) => n + r.sum, 0); return L.find((c) => c.id === was) || L.sort((x, y) => sum(x) - sum(y))[0]; };
    const off = {}, out = {}, fits = (L, id) => L.find((x) => x.id === id), away = Object.fromEntries(['decor', 'tech'].map((k) => [k, gone[k] && member(k, gone[k])]).filter((x) => x[1]));
    [...R, ...['venue', 'catering', 'decor', 'tech'].filter(need)].forEach((k) => { if (!best.got[k]) (R.includes(k) ? off : out)[k] = true; });
    return {
      v: best.v || (need('venue') && fits(venuePool().fit, gone.venue)) || a.v,
      c: best.c || waitFood(best.v, gone.catering, best.soft),
      cur: { ...a.cur, ...away, ...best.cur },
      off, out, part: want.filter((k) => !best.got[k] && !extra(best.c, k)), soft: best.soft, total: best.total, score: best.score, over: false, relax: a.relax,
    };
  }
  /* что не поместится в названную сумму; пусто — помещается всё */
  const notFit = () => { const l = limitOf(), a = fit(l), p = a.over && pack(l, {}, a); return p ? p.part : []; };
  function bestFit(keep) {
    const limit = limitOf(), a = fit(limit, keep);
    if (a.over || keep.out) return pack(limit, keep, a) || pack(budgetSteps().min / agCut(), {}, a) || a;
    const r = fit(limit, keep, true);
    if (r.over || r.total <= a.total) return a;
    return limit * agCut() >= budgetSteps().steps[2] * 0.95 || (r.total > limit * 0.68 && a.total < limit * 0.68) ? r : a;
  }
  /* собрать проект из брифа. keep — что человек уже выбрал сам и менять нельзя */
  function seedProject(keep = {}) {
    const f = bestFit(keep), limit = limitOf(), old = S.b, cons = conceptList(), cp = caterPool();
    const three = (pick, list) => [pick, ...list.filter((x) => x !== pick)].filter(Boolean).slice(0, 3);
    const R = {};
    roles().forEach((r) => { const m = f.cur[r.id]; R[r.id] = { pick: m ? m.id : null, off: !!f.off[r.id], short: three(m ? m.id : null, teamPool(r.id).map((x) => x.id)) }; });
    const dec = f.cur.decor ? f.cur.decor.id : null, kit = f.cur.tech ? f.cur.tech.id : null;
    S.b = {
      venue: { pick: f.v.id, short: [], ok: true },
      catering: { pick: f.c.id, short: three(f.c.id === 'own' ? null : f.c.id, cp.map((c) => c.id)), ok: true },
      team: { roles: R, ok: true },
      concept: { pick: keep.concept || cons[0].id, short: three(keep.concept || cons[0].id, cons.map((c) => c.id)), decor: { pick: dec, short: dec ? three(dec, teamPool('decor').map((x) => x.id)) : [] }, ok: true },
      tech: { pick: kit, short: kit ? three(kit, teamPool('tech').map((x) => x.id)) : [], ok: true },
    };
    if (f.out) Object.keys(f.out).forEach((k) => { slotOf(k).off = true; });
    if (f.part && f.part.length) S.b.part = f.part;
    /* музыку подбор снял сам, чтобы уложиться: об этом говорим так же, как о разделах, на которые не хватило */
    else if (f.off && f.off.music && need('music') && !(keep.team && keep.team.music)) S.b.lost = ['music'];
    /* что поставил подбор, а не человек */
    const byHand = keep.team || {}; S.auto = { venue: keep.venue ? '' : f.v.id, catering: keep.catering ? '' : f.c.id, decor: keep.decor ? '' : dec, tech: keep.tech ? '' : kit };
    roles().forEach((r) => { S.auto[r.id] = byHand[r.id] ? '' : R[r.id].pick; });
    S.relax = f.relax; S.sig = sigOf();
    S.save = { cake2: !!f.soft.cake2, clip: false, bar: !!f.soft.bar };
    /* другие площадки: сначала те, с которыми проект остаётся в бюджете */
    if (!need('venue')) { S.b.venue.short = ['mine']; return; }
    const pool = venuePool().fit.filter((v) => v.id !== f.v.id), inB = pool.filter((v) => workWith('venue', v.id) <= limit);
    const far = (v) => workWith('venue', v.id) / (limit || 1) * 100 - scoreV(v) * 0.25;
    const rest = pool.filter((v) => !inB.includes(v)).sort((x, y) => far(x) - far(y));
    S.b.venue.short = [f.v.id, ...[...inB, ...rest].slice(0, 2).map((v) => v.id)];
    if (keep.venue && old) S.b.venue.short = [f.v.id, ...old.venue.short.filter((id) => id !== f.v.id && venue(id) && venue(id).cap >= S.brief.guests && inSeason(venue(id)) && !busyOnDate(venue(id)))].slice(0, 5);
  }
  /* что изменилось в запросе с прошлого подбора: от этого зависит, кого искать заново */
  const sigOf = () => { const b = S.brief; return { type: b.type, city: b.city, place: b.place, limit: limitOf(), look: String(b.look), styles: String(b.styles), guests: b.guests, conds: String(b.conds), format: b.format }; };
  /* бриф поменялся: остальной подбор остаётся, пока подходит и помещается в бюджет; возвращаем площадку, которую пришлось снять */
  function refit() {
    const o = S.b, keep = {}, dropped = [];
    if (!o) { seedProject(); return dropped; }
    const kind = P().kind, reg = (x) => !!x && inReg(x), old = (x, list) => x.short.filter((id) => list.some((y) => y.id === id));
    /* чат и опросник запоминают потолок вместе со своими расходами: это тот же бюджет, а не новый */
    const p = S.sig, q = sigOf(), ch = p ? Object.keys(q).filter((k) => q[k] !== p[k] && !(k === 'limit' && p.limit === topOf())) : ['type'], far = p && Math.max(p.guests, q.guests) > Math.min(p.guests, q.guests) * 1.5;
    const loose = far || ch.some((k) => ['type', 'city', 'place', 'limit', 'look', 'styles'].includes(k)), hold = (k, x) => !!x && !isGone(`${k}/${x.pick}`) && (!!x.by || !(loose || x.off || (k === 'venue' && ch.includes('conds')) || (k === 'catering' && ch.includes('format'))));
    const okV = (v) => !!v && v.kinds.includes(kind) && inPlace(v) && v.cap >= S.brief.guests && inSeason(v) && !busyOnDate(v);
    const v0 = venue(o.venue.pick), C = o.concept, R0 = o.team.roles, have = roles().map((r) => r.id), T = {}, out = {};
    /* что человек сам убрал из сметы, само не возвращается */
    ['venue', 'catering', 'decor', 'tech'].forEach((k) => { const x = slotOf(k, o); if (need(k) && x.off && x.by) out[k] = x.pick || true; });
    if (Object.keys(out).length) keep.out = out;
    if (!out.venue && hold('venue', o.venue) && need('venue')) { if (okV(v0)) keep.venue = v0.id; else if (v0 && v0.id !== 'mine') dropped.push(v0); }
    /* выбранный человеком кейтеринг помним, даже если нынешняя площадка его не пускает */
    const oc = o.catering, hand = out.catering ? null : oc.by ? oc.pick : oc.want;
    if (!out.catering && need('catering') && (hand || hold('catering', oc))) { const id = hand || oc.pick; if (id === 'own' || caterPool().some((c) => c.id === id)) keep.catering = id; }
    have.forEach((r) => { const x = R0[r]; if (hold(r, x) && reg(member(r, x.pick))) T[r] = x; });
    if (Object.keys(T).length) keep.team = T;
    if (C.by && D.concepts[kind].some((c) => c.id === C.pick)) keep.concept = C.pick;
    ['decor', 'tech'].forEach((k) => { const x = slotOf(k, o); if (!out[k] && hold(k, x) && need(k) && reg(member(k, x.pick))) keep[k] = x.pick; });
    /* с кем человек договорился («Выбрать»), того не отпускаем: остальное подбираем вокруг них, на что хватит денег */
    const CH = S.chosen || {}, sure = (k) => !!CH[k] && CH[k] === (keep.team && keep.team[k] ? keep.team[k].pick : keep[k]), base = Object.fromEntries(['venue', 'catering', 'decor', 'tech'].filter(sure).map((k) => [k, keep[k]]));
    const sureT = () => { const L = Object.entries(keep.team || {}).filter(([r]) => sure(r)); return L.length ? Object.fromEntries(L) : null; }; if (sureT()) base.team = sureT();
    /* бюджет важнее прежних выборов: сначала отпускаем то, что поставил подбор, потом поставленное в смету человеком */
    const lim = limitOf(), f0 = fit(lim, base), all = !f0.over, p0 = all && !keep.out ? null : pack(lim, keep.out ? { ...base, out: keep.out } : base, f0), row = (x) => asked().map((k) => +!x.part.includes(k)).join('');
    /* swap: из-за прежнего выбора подбора в смету не вошло более важное, хотя без него вошло бы: видеограф есть, а кейтеринга нет */
    const over = (swap) => { const a = fit(lim, keep); if (!keep.out && (!a.over || all)) return a.over; const x = pack(lim, keep, a); return !x || (!!swap && !!p0 && row(x) < row(p0)); }, byMe = { decor: C.decor.by, tech: o.tech.by, catering: hand, venue: o.venue.by };
    if (keep.team && over(true)) { const mine = Object.fromEntries(Object.entries(keep.team).filter(([, x]) => x.by)); if (Object.keys(mine).length) keep.team = mine; else delete keep.team; }
    ['tech', 'decor', 'catering', 'venue'].forEach((k) => { if (keep[k] && !byMe[k] && over(true)) delete keep[k]; });
    ['tech', 'decor', 'catering', 'team', 'venue'].forEach((k) => { if (!keep[k] || sure(k) || !over()) return; const L = k === 'team' && sureT(); if (L) keep.team = L; else delete keep[k]; });
    const save = S.save;
    seedProject(keep); S.save = { ...S.save, clip: !!save.clip };
    const n = S.b, kt = keep.team || {}, lists = { venue: venuePool().fit, catering: caterPool(), concept: conceptList() }, at = (b, k) => slotOf(k, b);
    const back = (k, on) => { const x = at(n, k), y = at(o, k); if (!on || !x || !y) return; x.by = y.by; x.short = [x.pick, ...old(y, lists[k] || teamPool(k)).filter((id) => id !== x.pick)].filter((id) => id !== 'own'); if (x.short.length < 2) x.short = [...x.short, ...(lists[k] || teamPool(k)).map((m) => m.id).filter((id) => id !== x.pick)].slice(0, 3); };
    ['venue', 'catering', 'concept', 'decor', 'tech'].forEach((k) => back(k, !!keep[k])); have.forEach((r) => { back(r, !!kt[r]); if (kt[r]) n.team.roles[r].self = kt[r].self; });
    if (hand && keep.catering) { const x = n.catering; x.by = x.pick === hand ? 1 : 0; if (!x.by) x.want = hand; }
    Object.keys(out).forEach((k) => { slotOf(k, n).by = 1; });
    /* то, что поставил подбор и что осталось на месте, по-прежнему его выбор, а не человека */
    ['venue', 'catering', 'decor', 'tech', ...have].forEach((k) => { const x = at(n, k), y = at(o, k); if (x && y && !y.by && x.pick === y.pick && (have.includes(k) ? kt[k] : keep[k])) S.auto[k] = x.pick; });
    /* закладки остаются, пока подходят */
    Object.entries(o.mine || {}).forEach(([k, ids]) => { const x = at(n, k); if (!x) return; const good = ids.filter((id) => (lists[k] || teamPool(k)).some((y) => y.id === id)); if (good.length) { n.mine = { ...(n.mine || {}), [k]: good }; good.forEach((id) => { if (!x.short.includes(id)) x.short.push(id); }); } });
    return dropped;
  }
  /* самый недорогой из тех, кого ищем */
  const leastOne = () => {
    const low1 = (L) => Math.min(...L), low2 = (L) => low1(L.map(mPrice)), L = roles().map((r) => low2(teamPool(r.id)));
    if (need('venue')) L.push(low1(venuePool().fit.map((v) => v.price)));
    if (need('catering')) L.push(low1(caterPool().map((c) => est({ venue: { pick: 'mine', off: true }, catering: { pick: c.id }, team: { roles: {} }, concept: { decor: { pick: null } }, tech: { off: true } }, { bar: true, cake2: true }).work)));
    ['decor', 'tech'].filter(need).forEach((k) => L.push(low1(teamPool(k).map((m) => mPrice(m, MINEV)))));
    return low1(L);
  };
  /* три диапазона бюджета под это мероприятие: считаем по тем же ценам, что и проект. О бюджете спрашиваем раньше, чем об эстетике, поэтому от выбранных фото диапазоны не зависят */
  let stepMemo = { k: '', v: null };
  function budgetSteps() {
    const b = S.brief, ag = agCut(), k = JSON.stringify([ag, b.type, b.city, b.place, b.guests, b.dateMode, b.date, b.month, b.year, b.season, b.format, b.need, b.have, b.styles, b.conds]);
    if (stepMemo.k === k) return stepMemo.v;
    if ((b.look || []).length) return withBrief({ ...b, look: [] }, budgetSteps);
    const up = (n) => { const q = n >= 2e6 ? 1e5 : n >= 4e5 ? 5e4 : n >= 1e5 ? 1e4 : 5e3; return Math.ceil(n / q) * q; };
    /* уровень чуть выше самого набора: внутри него есть из чего выбирать */
    const wide = (n) => Math.ceil(n / 0.95 / 1000) * 1000, cheap = fit(0).total * ag, lo = wide(cheap), lux = wide(fit(null, {}, true).total * ag);
    const a = up(lo * 1.08), c = Math.max(up(lux * 1.01), up(a * 1.5)), m = up(Math.sqrt(a * c)), full = up(cheap);
    /* своя сумма бывает и меньше полного набора: от 50 000 ₽, лишь бы хватило хотя бы на одного подрядчика */
    let min = 50000; const one = leastOne() * ag; while (min < full && min < one) min = up(min + 1);
    stepMemo = { k, v: { min: Math.min(min, full), full, steps: [a, m, c] } };
    return stepMemo.v;
  }

  /* ---------------- почему подобрали ---------------- */
  function whyVenue(v, n = 4) {
    const b = S.brief, g = b.guests, out = [];
    const f = freeTxt(v), lw = lookWhy(v); if (lw) out.push(lw); if (f) out.push(f);
    /* своё достоинство площадки: на свадьбе после условий брифа, в остальных случаях раньше */
    const plus = () => (v.plus || []).forEach(([t, k, w]) => { if ((!k || k.includes(P().kind)) && (!w || warm()) && !out.includes(t)) out.push(t); });
    condsOf(b).forEach((c) => { if (COND[c] && COND[c][0](v)) out.push(COND[c][1](v)); });
    if (b.guestsKnown !== false && v.cap >= g) out.push(`До ${v.cap} гостей, для ваших ${g} ${v.cap <= g * 1.35 ? 'в самый раз' : 'просторно'}`); else if (v.cap >= g) out.push(`Вмещает до ${v.cap} гостей`);
    const st = lw ? [] : common(v); if (st.length) out.push(`Стиль «${st[0]}», как вы просили`);
    if (b.place && PLACE[b.place] && PLACE[b.place](v)) out.push(`${v.kind}, как вы просили`);
    if (S.b && budgetOf() != null && !waits().length) { const t = totalWith('venue', v.id), l = topOf(); if (t <= l) out.push(`Вся смета с ${gv(v, ['ним', 'ней', 'ним', 'ними'])}: ${mln(t)}, в бюджете`); }
    if (!P().wed) plus();
    if (v.metro && !b.conds.includes('Рядом с метро')) out.push(`Метро «${v.metro}» рядом`);
    if (v.night && !b.conds.includes('Ночёвка')) out.push(`Ночёвка для ${v.night} гостей`);
    if (need('catering') && foodKind(v) === 'both') out.push('Есть кейтеринг от площадки');
    if (P().wed && v.ceremony && wet(v)) out.push(`Если дождь: ${low(v.rain)}`);
    if (P().wed) plus();
    return out.slice(0, n);
  }
  function warnVenue(v) {
    const b = S.brief, g = b.guests, out = [];
    if (v.cap < g) out.push(`Вмещает ${v.cap}, а гостей ${g}`);
    if (!inSeason(v)) out.push(`Работает ${seasonTxt(v)}`);
    if (busyOnDate(v)) out.push(`${gv(v, ['Занят', 'Занята', 'Занято', 'Заняты'])} ${whenPrep()}`);
    condsOf(b).forEach((c) => { if (COND[c] && !COND[c][0](v)) out.push(COND[c][2]); });
    if (need('catering') && foodKind(v) === 'only' && !condsOf(b).includes(ANYC)) out.push('Кейтеринг только от площадки');
    if (v.out) out.push(`${v.km} км от МКАД`);
    return out;
  }
  const whyMember = (m, n = 3) => { const w = kv(m.why || {}), out = [], lw = D.team.decor.includes(m) || D.team.photo.includes(m) ? lookTxt(lookTags(m)[0], true) : ''; if (lw) out.push(lw); const f = freeTxt(m); if (f) out.push(f); (Array.isArray(w) ? w : []).forEach((x) => { if (!/свобод/i.test(x[0]) && x[1] !== 'style' && (!x[2] || (S.b && S.b.venue.pick === x[2]))) out.push(x[0]); }); if (out.length < 2 && mLine(m)) out.push(mLine(m)); return out.slice(0, n); };
  /* концепция: стиль из брифа, цена и опыт декоратора */
  const whyConcept = (c, n = 3) => {
    const lw = lookWhy(c), d = S.b && member('decor', S.b.concept.decor.pick), out = [];
    if (lw) out.push(lw);
    if (c.line) out.push(cap(c.line));
    if (d && (d.did || []).includes(c.id)) out.push(`${d.name} уже ${gv(d, ['собирал', 'собирала', 'собирало', 'собирали'])} такой декор`);
    if (c.tip) out.push(c.tip);
    return out.slice(0, n);
  };
  /* отзывы о подрядчике: у каждого свои, для свадеб отдельно (said.js) */
  const voicesOf = (role, m) => (D.said[P().wed ? 'wed' : 'any'][role] || {})[m.id] || [];
  const mark = (r) => Number(r).toFixed(1).replace('.', ',');
  const warnMember = (m) => { const w = m.warn && m.warn[P().kind]; return w ? w[0] : ''; };
  const trip = (c) => { const v = ven(); return Array.isArray(c.travel) ? c.travel[v && v.out ? 1 : 0] : c.travel || ''; };
  const whyCater = (c, n = 4) => { const out = []; const f = freeTxt(c); if (f) out.push(f); out.push(cap(cMenu(c))); if (trip(c)) out.push(`Выезд ${trip(c)}`); if (P().wed && c.tasting) out.push('Дегустация для пары бесплатно'); return out.slice(0, n); };

  /* ---------------- вернуть как было ---------------- */
  const snap = () => { S.undo = JSON.stringify({ b: S.b, save: S.save, brief: S.brief, step: S.step, auto: S.auto, sig: S.sig, relax: S.relax, on: S.chosenOn }); };
  /* способ организации отмена обычной правки не трогает: его возвращают отдельно (ask.js, wayBack) */
  const unsnap = () => { if (!S.undo) return false; const u = JSON.parse(S.undo); S.b = u.b; S.save = u.save; S.brief = Object.assign(u.brief, { how: S.brief.how }); S.step = u.step; S.chosenOn = { ...S.chosenOn, ...u.on }; if (u.auto) { S.auto = u.auto; S.sig = u.sig; S.relax = u.relax; } S.undo = null; return true; };

  /* ---------------- прокрутка числа ---------------- */
  function roll(el, from, to, dur = 620, fmt = money) {
    if (!el) return;
    if (reduced || from === to || !Number.isFinite(from)) { el._r = (el._r || 0) + 1; el.textContent = fmt(to); return; }
    const t0 = performance.now(); const id = (el._r = (el._r || 0) + 1);
    (function step(t) {
      if (el._r !== id) return;
      const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(p < 1 ? Math.round((from + (to - from) * e) / 100) * 100 : to);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------------- короткое подтверждение внизу ----------------
     Если внизу оно легло бы на кнопку, которую только что нажали, встаёт под шапкой: рядом обычно и следующая кнопка. */
  let pressed = null;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button, a'); pressed = b ? { r: b.getBoundingClientRect(), at: Date.now() } : null; }, true);
  const covers = (x) => { const p = pressed && Date.now() - pressed.at < 800 && pressed.r; return !!p && p.bottom > x.top - 8 && p.top < x.bottom + 8 && p.right > x.left && p.left < x.right; };
  let toastAt = 0;
  function toast(text, opt = {}) {
    const box = $('#toasts'); box.innerHTML = ''; box.classList.remove('is-up'); toastAt = Date.now();
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status');
    t.innerHTML = `<span>${text}</span>${opt.btn ? `<button type="button">${esc(opt.btn)}</button>` : ''}`;
    const kill = () => t.remove();
    if (opt.btn) $('button', t).addEventListener('click', () => { kill(); if (opt.onBtn) opt.onBtn(); });
    box.appendChild(t); box.classList.toggle('is-up', covers(box.getBoundingClientRect())); setTimeout(kill, opt.ms || 4200);
    return t;
  }

  /* ---------------- окно и меню ---------------- */
  let lastFocus = null, onClose = null, keyed = false;
  document.addEventListener('keydown', () => { keyed = true; }, true);
  document.addEventListener('pointerdown', () => { keyed = false; }, true);
  function modal(html, opt = {}) {
    closeModal(true); if (Date.now() - toastAt > 400) $('#toasts').innerHTML = '';   // прежняя подсказка не закрывает поле в окне
    lastFocus = document.activeElement; onClose = opt.onClose || null;
    const w = document.createElement('div'); w.className = 'mdl-wrap'; w.id = 'mdl';
    w.innerHTML = `<div class="mdl ${opt.cls || ''}" role="dialog" aria-modal="true"${opt.label ? ` aria-label="${esc(opt.label)}"` : ''}><button class="icon-btn mdl__x" type="button" data-act="mclose" aria-label="Закрыть">${icon('i-close')}</button>${html}</div>`;
    w.addEventListener('mousedown', (e) => { if (e.target === w) closeModal(); });
    $('#ovl').appendChild(w); document.documentElement.classList.add('has-modal');
    setTimeout(() => { const f = $('[data-autofocus]', w); if (f && !isMob()) f.focus({ preventScroll: true }); }, 60);
    return w;
  }
  function closeModal(silent) {
    const m = $('#mdl'); if (!m) return;
    m.remove(); document.documentElement.classList.remove('has-modal');
    const cb = onClose; onClose = null;
    if (!silent) { if (keyed && lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true }); if (cb) cb(); }
  }
  let menuFor = null;
  function menu(anchor, items, opt = {}) {
    const again = menuFor === anchor; closeMenu(); if (again) return null;
    menuFor = anchor;
    const m = document.createElement('div'); m.className = 'menu' + (opt.cls ? ' ' + opt.cls : ''); m.id = 'menu'; m.setAttribute('role', 'menu');
    m.innerHTML = opt.html || items.map((it) => it === '-' ? '<hr>' : `<button type="button" role="menuitem" class="${it.on ? 'is-on' : ''}">${it.i ? icon(it.i, 20) : ''}<span>${it.t}${it.s ? `<small>${it.s}</small>` : ''}</span>${it.on ? icon('i-check', 18) : ''}</button>`).join('');
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect(), mw = Math.min(m.offsetWidth, innerWidth - 24), mh = m.offsetHeight;
    let y = r.bottom + 8; if (y + mh > innerHeight - 12) y = Math.max(12, r.top - mh - 8);
    m.style.left = Math.max(12, Math.min(opt.right ? r.right - mw : r.left, innerWidth - mw - 12)) + 'px'; m.style.top = y + 'px';
    if (!opt.html) $$('button', m).forEach((b, i) => { const it = items.filter((z) => z !== '-')[i]; b.addEventListener('click', () => { closeMenu(); if (it.fn) it.fn(); persist(); }); });
    setTimeout(() => document.addEventListener('mousedown', outside, true), 0);
    return m;
  }
  function outside(e) { const m = $('#menu'); if (m && !m.contains(e.target) && !(menuFor && menuFor.contains(e.target))) closeMenu(); }
  function closeMenu() { const m = $('#menu'); if (m) m.remove(); menuFor = null; document.removeEventListener('mousedown', outside, true); }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { if ($('#menu')) return closeMenu(); if ($('#mdl')) return closeModal(); if (EV.onEsc) EV.onEsc(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role=button][tabindex]')) { e.preventDefault(); e.target.click(); }
  });

  /* ---------------- действия и переходы ---------------- */
  const ACT = {}, VIEWS = {};
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act],[data-go]');
    if (!el || el.disabled) return;
    const fn = el.dataset.act && ACT[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); persist(); return; }
    if (el.dataset.go != null) { e.preventDefault(); nav(el.dataset.go); }
  });
  ACT.noop = () => {};
  ACT.mclose = () => closeModal();

  let cur = null, curHash = null, args = [], fresh = false;
  const pos = {}, OPEN = ['start', 'quiz', 'match', 'login', 'shared'];
  addEventListener('scroll', () => { if (curHash != null) pos[curHash] = window.scrollY; }, { passive: true });
  try { history.scrollRestoration = 'manual'; } catch (e) { /* не страшно */ }
  const hashNow = () => { try { return decodeURIComponent((location.hash || '').slice(1)); } catch (e) { return ''; } };
  function nav(view, opt = {}) {
    closeMenu();
    if (view === curHash) { route(view, opt); return; }
    fresh = !opt.keep;
    try {
      if (opt.replace) { history.replaceState(null, '', '#' + encodeURI(view)); route(view, opt); } else { nextOpt = opt; location.hash = encodeURI(view); }
    } catch (e) { route(view, opt); }
  }
  let nextOpt = null;
  function route(h = hashNow(), opt = nextOpt || {}) {
    nextOpt = null; closeModal(true);
    /* подсказка относится к странице, где появилась: дальше за человеком она не идёт */
    if (h !== curHash && Date.now() - toastAt > 900) $('#toasts').innerHTML = '';
    const [name0, ...rest] = (!h || h === 'home' ? 'start' : h).split('/'), name = Object.hasOwn(VIEWS, name0) ? name0 : 'lost'; // такого адреса нет
    let v = VIEWS[name] ? name : 'start';
    if (v === 'shared' && !held) guestIn(); else if (v !== 'shared' && held) guestOut();
    /* начал новое и вернулся кнопкой браузера: открываем мероприятие, из которого ушёл, на той же странице */
    if (!OPEN.includes(v) && !S.opened && !(S.authed && (v === 'profile' || S.from && swap(S.from)))) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* рамка */ } v = 'start'; h = ''; }
    const prev = cur; cur = v; curHash = h; args = v === name ? rest : [];
    if (EV.onRoute) EV.onRoute(v, prev);
    VIEWS[v](args, prev);
    if (curHash !== h) return;
    const y = fresh ? (opt.keepPos ? pos[h] || 0 : 0) : pos[h] || 0; fresh = false;
    window.scrollTo(0, y);
    if (opt.to) { const t = $(opt.to); if (t) t.scrollIntoView({ block: opt.block || 'center' }); }
    persist();
  }
  addEventListener('hashchange', () => { const h = hashNow(); if (h !== curHash) route(h); });

  /* ---------------- все мероприятия человека разом ---------------- */
  /* обойти, не закрывая открытое: каждое на миг становится текущим, поэтому смета и слова считаются как обычно */
  const eachEvent = (fn, bin) => {
    const L = [...events(), ...(bin ? binned() : [])], now = { ...S }, put = (o) => { Object.keys(S).forEach((k) => delete S[k]); Object.assign(S, o); };
    try { return L.map((c) => { put(c.on ? now : whole0(JSON.parse(JSON.stringify(c.it || others().find((x) => x.id === c.id))))); return fn(c); }); } finally { put(now); }
  };
  /* стереть: аккаунт удалён, в браузере не остаётся ничего */
  const wipe = () => {
    rest = []; thrown = null; resetS(); try { Object.keys(localStorage).filter((k) => k.startsWith('eventarium.')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* хранилище недоступно */ }
    if (EV.onEvent) EV.onEvent();
  };

  return {
    scale, lenOf,
    eachEvent, wipe,
    D, $, $$, NB, sleep, reduced, isMob, mqMob, esc, plural, cap, low, icon, num, money, sign, mln, ty, img, pic, bfSvg, av, gv, nm, nx, readyAt, guestsTxt, T, clk,
    venue, caterer, member, concept, agency, byId, slotOf, inSum, ven, feeds, waits, RANK, asked, partsTxt, partsGv, notFit, mPrice, mPack, kitOf, mLine, cMenu, trip, perGuest, eaters, kv, matchOf, ownFood, foodKind, foodOf, foodConds, foodFor, setVenue, dropVenue, ANYC,
    P, WORDS, withBrief, wet, warm, inSeason, seasonTxt, cer, rainTxt, dayKey, inDay, ansAt, hidNow, isGone, venuePool, inPlace, busyOnDate, caterPool, teamPool, roles, roleName, roleOf, OFFABLE, conceptList, agencyList, allVenues, COND, cityInfo, common, scoreV,
    MGEN, MNOM, MPREP, WD, SEAS, iso, exactDate, dParts, whenTxt, whenPrep, dateFull, dayShort, daysLeft, isFree, freeDays, bestDays, nearDays, daysTxt, commonDays, inMonth, freeTxt,
    S, resetS, defBrief, persist, restore, snap, unsnap, stash, events, swap, openEvent, startNew, newEvent, cancelNew, dropEvent, undrop, dropForever, binned, peek,
    poolOf, openMore, moreOf,
    blocks, blockName, isOk, okCount, allOk, nextStep, sent, fit, seedProject, refit, budgetSteps, kitFor,
    est, ownList, ownSum, ownAdd, ownDel, clipOnly, total, blockSum, feeSum, totalWith, budgetOf, budgetTxt, agencySum, agNow, agWith, agWork, workLimit: limitOf, needs, have, howOf, agencyOn, crewOnly, headsTxt, need, lookOf, lookBag, lookWhy, lookTags, lookTxt, hasLook, byLook, whereNm, picsOf, food, foodTxt, ownPer, ownBar, LEVELS, levelSum, limitOf: topOf, lookK: () => LK, lookWords: (p) => (LK.tags[p] || []).map((t) => LK.words[t]).filter(Boolean).join(', '), whyVenue, warnVenue, whyMember, warnMember, mark, whyCater, whyConcept, voicesOf,
    roll, toast, modal, closeModal, menu, closeMenu, ACT, VIEWS, OPEN, nav, route, cur: () => cur, args: () => args, hash: () => curHash,
  };
})();
