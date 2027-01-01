/* «Смотреть все»: варианты раздела списком, на карте или рядом в сравнении; закладки, условия запроса, фильтры и порядок */
(() => {
  const { $, $$, S, esc, ty, icon, money, plural, cap, P, VIEWS, ACT, nav, reduced } = EV;
  const { home, none } = EV.pk;
    /* заявка этого раздела уже у подрядчика; остальные разделы живут как до отправки */
    const sent = () => !EV.free(cur());
  const pg = $('#page');
  const NAME = { venue: 'Площадки', catering: 'Кейтеринг', decor: 'Оформление', host: 'Ведущие', photo: 'Фотографы', video: 'Видеографы', music: 'Музыканты', coord: 'Координаторы', tech: 'Техника' };
  const get = (k, id) => EV.getOf(k, id);
  const slot = (k) => EV.pk.slot(k);
  const cur = () => (NAME[EV.args()[0]] ? EV.args()[0] : 'venue');
  /* сравнение — третий вид рядом со списком и картой: list/раздел/compare */
  const isCmp = () => EV.cur() === 'list' && EV.args()[1] === 'compare';
  const near = (k) => k === 'venue' && P().msk;

  /* ---------------- состояние ----------------
     у каждого раздела своё: снятые условия запроса, свои фильтры, порядок, закладки, карта */
  let ST = {}, last = '', asked = '';
  const ask = () => { const b = S.brief; return { date: [b.type, b.dateMode, b.date].join(), cap: [b.type, b.guests].join(), place: [b.type, b.city].join(), food: [b.type, b.have].join() }; };
  /* ответ в запросе поменяли — его условие снова действует, остальные снятые остаются снятыми */
  const st = (k) => { const a = ask(), q = (ST[k] = ST[k] || { off: [], on: [], sort: 'fit', fav: false, map: false, pin: '', tail: [], lead: null, ask: a }); q.off = q.off.filter((id) => q.ask[id] === a[id]); q.ask = a; return q; };
  (EV.resets = EV.resets || []).push(() => { ST = {}; last = ''; });
  const favs = (k) => ((S.b.mine || {})[k] || []).filter((id) => get(k, id) && !EV.hid(k, id));
  const modeOf = (q) => (q.fav ? 'fav' : 'all');
  const nowOf = (k) => (EV.isOnOf(k, 'own') ? 'own' : slot(k).pick);

  /* ---------------- кто стоит в сравнении ----------------
     сразу все, кто в списке при тех же тегах и фильтрах. Лишних убирают крестиком; они хранятся вместе с мероприятием, и их можно вернуть */
  const cutOf = (k) => (S.cmpOff || {})[k] || [];
  const setCut = (k, ids) => { S.cmpOff = { ...S.cmpOff, [k]: ids }; };
  /* первым тот, что в смете, за ним названные по имени, дальше порядок списка. Считаем при входе: от ответа и закладки столбцы под рукой не прыгают */
  let named = [];
  const lineUp = (k) => { const q = st(k); q.at = { on: nowOf(k), ids: named }; q.x = 0; named = []; };
  function colsOf(k, { q, L }) {
    const { on, ids } = q.at || { on: nowOf(k), ids: [] }, off = cutOf(k), w = (x) => (x.id === on ? 0 : ids.includes(x.id) ? 1 : 2);
    return { C: L.filter((x) => !off.includes(x.id)).sort((a, b) => w(a) - w(b)), out: L.filter((x) => off.includes(x.id)) };
  }
  /* названного по имени показываем, даже если его убирали или он не проходит через фильтры */
  function ahead(k, ids) { const q = st(k); named = ids.filter((id) => get(k, id)); setCut(k, cutOf(k).filter((id) => !named.includes(id))); q.fav = false; q.at = null; if (named.some((id) => !rowsOf(k).L.some((x) => x.id === id))) { q.on = []; q.off = []; } }
  EV.cmpOn = isCmp;
  EV.cmpNow = (k) => { const C = colsOf(k, rowsOf(k)).C.map((x) => x.id); return C.length > 1 ? C : EV.allOf(k); };
  /* Брифик ставит рядом названных, а попросили «только их» — остальных убирает; разговор с ним остаётся открытым */
  EV.cmpWith = (k, ids, only) => { ahead(k, ids); if (only) setCut(k, rowsOf(k).L.map((x) => x.id).filter((id) => !ids.includes(id))); S.cmpChat = true; nav(`list/${k}/compare`, isCmp() && cur() === k ? { keep: true } : {}); };
  /* кто стоит рядом и кого убрали; из чата столбцы уходят и возвращаются так же, как от крестика */
  EV.cmpRow = (k) => { const { C, out } = colsOf(k, rowsOf(k)); return [C, out].map((L) => L.map((x) => x.id)); };
  EV.cmpCut = (k, ids) => { slide(k, () => setCut(k, [...new Set([...cutOf(k), ...ids])])); EV.persist(); };
  EV.cmpBack = (k, ids) => back(k, ids);
  EV.cmpSelf = (k) => EV.cmpWith(k, []);
  /* куда вернуться со страницы варианта: в тот же вид, из которого ушли */
  EV.listAt = (k) => `list/${k}${st(k).cmp ? '/compare' : ''}`;

  /* ---------------- условия из запроса ----------------
     снял крестиком — список честно стал шире; условие, которое ничего не меняет, не показываем */
  const opened = (k) => (x) => !x.more || x.more <= ((S.more || {})[k] || 0);
  const allIn = (k) => (k !== 'venue' ? EV.poolOf(k) : EV.allVenues().filter((v) => v.kinds.includes(P().kind) && EV.inSeason(v) && opened(k)(v) && (P().msk ? EV.inPlace(v, 'Москва и область') : EV.inPlace(v))));
  const baseOf = (k) => allIn(k).filter((x) => !EV.hid(k, x.id));
  /* кого скрыли на эту дату: вернуть можно и после того, как подсказка внизу исчезла */
  const hidOf = (k) => [...(k === 'catering' && EV.ownV() ? [get(k, 'own')] : []), ...allIn(k)].filter((x) => EV.hid(k, x.id));
  function asksOf(k, base) {
    if (k !== 'venue') return [];
    const b = S.brief, r = EV.venuePool().relax, not = { date: ['date'], place: ['place', 'date'], cap: ['cap', 'date'] }[r] || [];
    let L = [
      b.dateMode === 'date' && b.date && { id: 'date', t: cap(EV.whenPrep()), f: (v) => !EV.busyOnDate(v) },
      { id: 'cap', t: cap(EV.guestsFor()), f: (v) => v.cap >= b.guests },
      P().msk && b.city && b.city !== 'Москва и область' && { id: 'place', t: b.city, f: (v) => EV.inPlace(v) },
      EV.have().includes('catering') && { id: 'food', t: 'С вашим кейтерингом', f: (v) => EV.foodKind(v) !== 'only' },
    ].filter((c) => c && !not.includes(c.id));
    /* сами по себе условия запроса пустой страницы не дают */
    ['food', 'date', 'place', 'cap'].forEach((id) => { if (!base.some((v) => L.every((c) => c.f(v)))) L = L.filter((c) => c.id !== id); });
    return L;
  }

  /* ---------------- фильтры раздела: только те, что делят список ---------------- */
  const costOf = (k, x) => (k === 'venue' ? x.price : k === 'catering' ? EV.perGuest(x) : EV.mPrice(x));
  const about = (x) => `${x.name} ${EV.mPack(x)} ${EV.mLine(x)}`;
  const hours = (x) => +((`${EV.mPack(x)}`.match(/(\d+) ч/) || [])[1] || 0);
  const has = (re) => (x) => re.test(about(x));
  const OWN = {
    venue: () => [
      ...(P().msk ? [['Дорога', 1, [['km20', 'До 20 км от МКАД', (v) => !v.out || v.km <= 20], ['km40', 'До 40 км от МКАД', (v) => !v.out || v.km <= 40], ['metro', 'У метро', (v) => !!v.metro]]]] : []),
      ['На площадке', 0, [['water', 'У воды', (v) => /вод|пруд|озер|рек|причал|залив/i.test(`${v.ceremony || ''} ${v.setting || ''}`)], ...(EV.need('catering') ? [['own', 'Кейтеринг от площадки', (v) => EV.foodKind(v) !== 'none'], ['ext', EV.ANYC, (v) => EV.foodKind(v) !== 'only']] : []),
        ['night', 'С ночёвкой', (v) => v.night > 0], ['park', 'Парковка', EV.COND['Парковка'][0]], ['flat', 'Вход без ступеней', EV.COND['Вход без ступеней'][0]]]],
    ],
    catering: () => [['Условия', 0, [['taste', 'Бесплатная дегустация', (c) => P().wed && !!c.tasting], ['fire', 'Готовят на огне', (c) => /огн|грил/i.test(EV.cMenu(c))]]]],
    host: () => [['Программа', 0, [['dj', 'С диджеем', (x) => /\+ (?:DJ|диджей)|DJ в пакете/i.test(about(x))], ['two', 'На двух языках', has(/двуязычн|двух языках|английск|татарск/i)], ['calm', 'Без конкурсов', has(/без (?:[а-яё]+ )?конкурс/i)], ['long', 'От 6 часов', (x) => hours(x) >= 6]]]],
    photo: () => [['Съёмка', 0, [['long', 'От 8 часов', (x) => hours(x) >= 8]]]],
    video: () => [['Что получите', 1, [['film', 'Клип и фильм', (x) => /ильм/.test(EV.mPack(x))], ['clip', 'Только клип', (x) => !/ильм/.test(EV.mPack(x))]]]],
    music: () => [['Программа', 0, [['live', 'Живая музыка', (x) => !/DJ|диджей/i.test(about(x))], ['dj', 'Диджей', has(/DJ|диджей/i)], ['reg', 'На регистрацию', has(/регистрац/i)], ['dance', 'Для танцев', has(/танц/i)]]]],
    decor: () => [['Что входит', 0, [['arch', 'Арка', has(/арк[аиу]/i)], ['buq', 'Букет', has(/букет/i)]]]],
    coord: () => [['Работа', 0, [['day', 'Весь день на площадке', has(/весь день/i)]]]],
    tech: () => [['Что входит', 0, [['stay', 'Техник весь вечер', (x) => x.kit.stay > 0], ['show', 'Свет для танцев', (x) => EV.kitOf(x).items.some(([t]) => /танц|световое шоу/i.test(t))]]]],
  };
  /* до трёх круглых порогов цены, каждый оставляет разное число вариантов. Уже нажатый остаётся, даже если список стал другим */
  const LADDER = [2, 3, 4, 5, 6, 7, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 120, 150, 200, 250, 300, 350, 400, 500, 600, 800, 1000].map((n) => n * 1000);
  const steps = (k, L, on) => {
    const p = L.map((x) => costOf(k, x)), out = []; let n = 0; LADDER.forEach((v) => { const c = p.filter((y) => y <= v).length; if (c > n && c < p.length) { out.push(v); n = c; } });
    const now = on.filter((id) => /^p\d/.test(id)).map((id) => +id.slice(1)); return [...new Set([...(out.length < 4 ? out : [out[0], out[(out.length - 1) >> 1], out[out.length - 1]]), ...now])].sort((a, b) => a - b);
  };
  function groupsOf(k, L, on) {
    const lim = EV.est().budget && EV.limitOf(), price = k === 'venue' ? 'Аренда' : k === 'catering' ? 'Цена на гостя' : 'Цена', G = [
      ...OWN[k](),
      [price, 1, steps(k, L, on).map((v) => [`p${v}`, `До ${money(v)}`, (x) => costOf(k, x) <= v])],
      ...(lim ? [[price, 0, [['lim', 'Укладывается в бюджет', (x) => EV.isOnOf(k, x.id) || EV.sumWith(k, x.id) <= lim]]]] : []),
      ['Оценка', 1, [4.9, 4.8].map((r) => [`r${r}`, `От ${EV.mark(r)}`, (x) => !x.own && x.rating >= r])],
    ];
    const chip = (id, t) => (id[0] === 'r' ? `Оценка о${t.slice(1)}` : id[0] === 'p' && k === 'catering' && id !== 'park' ? `${t} на гостя` : t);
    return G.map(([t, one, o]) => ({ t, one, o: o.map(([id, x, f]) => ({ id, t: x, chip: chip(id, x), f, n: L.filter(f).length })).filter((x, i, A) => x.n > 0 && (on.includes(x.id) || (x.n < L.length && !(t === 'Оценка' && i && A[0].n === x.n)))) })).filter((g) => g.o.length);
  }

  /* ---------------- порядок ---------------- */
  /* тот же, что в ряду мероприятия: кто в смете, с кем связались, кто подтвердил дату, закладки, остальные; занятые в конце.
     Место считаем при входе на страницу: под рукой карточки не прыгают */
  const lead = (k) => Object.fromEntries([...EV.allOf(k), ...baseOf(k).map((x) => x.id)].map((id) => [id, EV.rankOf(k, id)]));
  const SORT = { fit: 'По совпадению', price: 'Сначала дешевле', rate: 'По оценке', near: 'Ближе к Москве' };
  function rowsOf(k) {
    const q = st(k), own = k === 'catering' && EV.ownV() && !EV.hid(k, 'own') ? [get(k, 'own')] : [], base = [...own, ...baseOf(k)], asks = asksOf(k, base), act = asks.filter((c) => !q.off.includes(c.id));
    const L0 = base.filter((x) => act.every((c) => c.f(x))), groups = groupsOf(k, L0, q.on), on = groups.flatMap((g) => g.o).filter((o) => q.on.includes(o.id));
    /* сменили город или мероприятие, и включённому фильтру больше никто не отвечает: он снимается сам */
    q.on = on.map((o) => o.id);
    let L = L0.filter((x) => on.every((o) => o.f(x)));
    /* то, что уже в смете, видно всегда, пока человек сам не сузил список */
    const pick = slot(k) && get(k, slot(k).pick);
    if (!on.length && pick && pick.name && pick.id !== 'mine' && EV.isOnOf(k, pick.id) && !L.some((y) => y.id === pick.id)) L = [pick, ...L];
    const all = L.length; if (q.fav) L = favs(k).map((id) => get(k, id));
    /* как в ряду проекта; чего там нет, то следом. Только что подобранное стоит в конце при любом порядке, пока порядок не выберут заново или Брифик не поставит кого-то из новых первым */
    const ord = EV.orderOf(k), late = (id) => 1 + q.tail.findIndex((l) => l.includes(id)), end = ord.map((id) => !!late(id));
    if (end.includes(true) && end.lastIndexOf(false) > end.indexOf(true)) q.tail = [];
    const place = (x) => (x.own ? -1 : ord.includes(x.id) ? ord.indexOf(x.id) : 1e3 - (k === 'venue' ? EV.scoreV(x) : 0));
    const by = { price: (x) => EV.withPick(k, x.id), rate: (x) => (x.own ? 0 : -x.rating * 1e4 - Math.min(x.reviews, 999)), near: (x) => (x.out ? x.km : 0) }[q.sort];
    /* кто занят, тот в конце при любом порядке */
    const w = new Map(L.map((x) => [x.id, [(q.lead || {})[x.id] === 6 ? 1e3 : late(x.id), by ? by(x) : (q.lead || {})[x.id] ?? 5, place(x)]]));
    L = [...L].sort((a, c) => { const m = w.get(a.id), n = w.get(c.id); return m[0] - n[0] || m[1] - n[1] || m[2] - n[2]; });
    /* чип условия виден, только если без него вариантов больше */
    const chips = act.filter((c) => base.filter((x) => act.every((a) => a === c || a.f(x))).length > L0.length);
    return { q, base, asks, act, chips, groups, on, L0, L, all };
  }

  /* ---------------- карточка: фото ----------------
     листаются наведением; нажатие на фото или на карточку открывает страницу варианта */
  const FACE = ['host', 'music', 'coord'];
  /* в широкой карточке от портрета осталась бы одна макушка: первым ставим широкий снимок */
  const shots = (k, x) => { const L = EV.shotsOf(k, x), w = !FACE.includes(k) && EV.tall(L[0]) && L.find((n) => !EV.tall(n)); return w ? [w, ...L.filter((n) => n !== w)] : L; };
  const film = (k, x) => EV.still(EV.film(shots(k, x), { t: x.name, sz: innerWidth <= 760 ? 'm' : 'l' }));

  /* ---------------- карточка: слова ---------------- */
  const LOW = (t) => (/^[A-ZА-ЯЁ]{2}/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1));
  /* чем вариант не подходит под запрос; место в счёт не идёт: другой город человек выбрал сам, сняв условие */
  function blockOf(k, x) {
    if (EV.isOnOf(k, x.id)) return '';
    if (k !== 'venue') { const w = EV.cantPut(k, x); return w ? w.t.split('. ')[0].replace(/\.$/, '') : ''; }
    const g = S.brief.guests, L = [];
    if (!x.kinds.includes(P().kind)) return 'Такие мероприятия не берёт';
    if (!EV.inSeason(x)) return `Работает ${EV.seasonTxt(x)}`;
    if (x.cap < g) L.push(`вмещает до ${x.cap}, а у вас ${EV.guestsTxt(g)}`);
    if (EV.have().includes('catering') && EV.foodKind(x) === 'only') L.push('кейтеринг только от площадки');
    /* что день занят, уже стоит первой строкой: здесь только соседние дни */
    const f = !L.length && EV.busyOnDate(x) ? EV.nearDays(x, 3).sort((a, c) => a - c) : []; if (f.length) L.push(`рядом ${f.length > 1 ? 'свободны' : 'свободно'} ${EV.daysTxt(f)}`);
    return L.length ? cap(L.join('; ')) : '';
  }
  /* о чём у площадки стоит знать заранее; вместимость, дата, дорога и кейтеринг уже сказаны рядом */
  const noteOf = (v) => EV.warnVenue(v).find((t) => !/^(Вмещает|Работает|Занят)|кейтеринг|от МКАД/i.test(t)) || '';
  /* о чём предупредить; то, что уже сказано фактами рядом, второй раз не пишем */
  function warnOf(k, x) {
    if (k === 'venue') return noteOf(x);
    const t = ['catering', 'coord'].includes(k) ? '' : EV.warnMember(x) || '';
    return /^(?:\d+|только)\sчас|^DJ|через \d дн/i.test(t) ? '' : EV.words(t).replace(': ', ', ');
  }
  /* за что эта цена: у площадки время, у кейтеринга всё, что вошло в сумму вместе с меню */
  function unitOf(k, x) {
    if (k === 'venue') return x.unit.replace(/^аренда зала на /, 'аренда на ');
    if (k !== 'catering') return '';
    const W = ((EV.estWith(k, x.id).sections.find((y) => y.id === k) || {}).rows || []).map((r) => r.who), L = ['меню', ...[[/^Обслуживание/, 'обслуживание'], [/апитки/, 'напитки'], [/^Торт/, 'торт'], [/^Выезд/, 'выезд'], [/^Сбор площадки/, 'сбор площадки']].filter(([re]) => W.some((t) => re.test(t))).map((y) => y[1])];
    return L.length > 1 ? `${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : '';
  }
  /* при переносе число остаётся со своим словом, расстояние с «от МКАД» и «из центра» */
  const tx = (t) => ty(esc(t)).replace(/(\d\+?) (?=[а-яё])/g, '$1\u00a0').replace(/(\d\u00a0ч) (?=\d)/g, '$1\u00a0').replace(/ (?=(?:от\u00a0МКАД|из\u00a0центра))/g, '\u00a0');
  /* те же две кнопки, что на странице мероприятия: следующий шаг и «Подробнее». Кто не подходит под запрос, того можно только скрыть */
  const acts = (k, x, no) => EV.twoBtn(k, x.id, 'lset', !!no);
  /* просит доплату: выбрать его и значит согласиться */
  const plus = (k, x) => ((EV.ansOf(k, x.id) || {}).st === 'ask' ? EV.ansTxt(k, x.id) : '');
  function text(k, x) {
    const id = x.id, no = blockOf(k, x), more = plus(k, x), w = no || more ? '' : warnOf(k, x), u = unitOf(k, x);
    return `<div class="vc__h"><h2><button type="button" data-go="${EV.wayTo(k, id)}">${ty(esc(x.name))}</button></h2>${x.own ? '' : EV.heart(`${k}/${id}`)}</div>
      <div class="vc__i">${EV.factsUl(EV.factsOf(k, x))}${no || more ? `<p class="vc__no">${tx(more || no)}</p>` : w ? `<p class="vc__n">${tx(`Учтите: ${LOW(w)}`)}</p>` : ''}</div>
      <div class="vc__f"><p class="vc__p">${EV.priceIn(k, id)}${u ? `<span>${ty(esc(u))}</span>` : ''}</p><p class="vc__d">${EV.dayIn(k, id)}</p><div class="vc__a two">${acts(k, x, no)}</div></div>`;
  }
  function node(k, x) {
    const n = document.createElement('article'); n.className = 'vc'; n.dataset.id = x.id; n.dataset.go = EV.wayTo(k, x.id); if (x.own) n.dataset.of = x.own.id;
    n.innerHTML = `<div class="vc__ph">${film(k, x)}</div><div class="vc__t"></div>`;
    return fill(n, k, x);
  }
  /* фото остаются на месте, обновляются только слова: страница не мигает и листание не сбивается */
  function fill(n, k, x) { const h = text(k, x); if (n._h !== h) { n._h = h; $('.vc__t', n).innerHTML = h; } return dim(n, k, x); }
  /* занят или не подходит: фото приглушено */
  function dim(n, k, x) { n.classList.toggle('is-no', EV.stOf(k, x.id) === 'busy' || (!EV.isOnOf(k, x.id) && !!blockOf(k, x))); return n; }

  /* ---------------- сравнение ----------------
     фото, имя, цена и строки фактов у всех вариантов стоят на одной высоте; линии и подписи строк лежат под рядом и вбок не уезжают */
  const cond = (v, name) => ((v.conds || []).find((c) => c[0] === name) || [])[1] || '';
  /* «где есть парковка?», «у кого есть диджей?»: Брифик отвечает про всех, кто на странице, а не про того, кто в смете */
  const ASKS = {
    venue: { park: /парков|машин|автомобил/, water: / вод[аеыу] | озер| пруд| берег/, night: /ночев|ночлег|номера/, flat: /ступен|коляск|пандус/, metro: / метро /, own: / кухн| кейтеринг/ },
    catering: { taste: /дегустац/, fire: / огн| грил| мангал/ }, host: { dj: / dj |дидже/, two: /английск|двух язык|двуязыч/, calm: /конкурс/ }, video: { film: /фильм/ },
    music: { live: / жив[а-я]+ музык/, dj: / dj |дидже/, reg: /регистрац/, dance: /танц/ }, decor: { arch: / арк/, buq: /букет/ }, tech: { show: /танц/ },
  };
  const HAVE = { park: 'Парковка есть', water: 'Вода рядом', night: 'Ночёвка есть', flat: 'Вход без ступеней', metro: 'Метро рядом', own: 'Своя кухня есть', taste: 'Бесплатная дегустация есть', fire: 'Готовка на огне есть', dj: 'Диджей есть', two: 'Программа на двух языках есть', calm: 'Вечер без конкурсов', film: 'Фильм входит', live: 'Живая музыка', reg: 'Музыка для регистрации есть', dance: 'Музыка для танцев есть', arch: 'Арка входит', buq: 'Букет входит', show: 'Свет для танцев есть' };
  /* Брифик поднимает подходящих в начало списка: порядок «Сначала дешевле» при этом снимается. На карте и в сравнении места не меняются */
  const inRow = (k) => !isCmp() && !(k === 'venue' && st(k).map), lift = (k, L) => { if (inRow(k)) { EV.setOrder(k, L.map((x) => x.id)); EV.fore = k; } };
  EV.whoHas = (k, T) => {
    if (k === 'venue' && / (?:ведущ|фотограф|видеограф|музыкант|декоратор|координатор|прокат)/.test(T)) return null;
    const own = k === 'catering' && !isCmp() && EV.ownV() && (st(k).fav || rowsOf(k).L.some((x) => x.own)) ? 1 : 0, vis = isCmp() || st(k).fav ? [] : rowsOf(k).L.filter((x) => !x.own);
    const all = vis.length > 1 ? vis : (isCmp() ? EV.cmpNow(k) : EV.orderOf(k)).map((i) => EV.getOf(k, i)).filter(Boolean), say = (t, L) => ({ t, ...(L.length ? { v: L.slice(0, 4).map((x) => `${k}/${x.id}`) } : {}), stay: 1 }); if (all.length < 2) return null;
    if (k === 'venue' && / алкогол| пробк/.test(T)) {
      const own = (v) => cond(v, 'Свой алкоголь'), L = all.filter((v) => own(v) && !/нельзя/.test(own(v))), free = L.filter((v) => /без|можно/.test(own(v))); if (!L.length) return null;
      return say(`Со своим алкоголем ${plural(L.length, ['пускает', 'пускают', 'пускают'])} ${L.length} из ${all.length}${!free.length ? ', везде со сбором' : free.length < L.length ? `, без сбора ${free.length}` : ', без сбора'}.`, free.length ? free : L);
    }
    if (k === 'venue' && / до (?:утра|ночи|полуночи|скольки|какого) | допоздна | (?:шум|громк)[а-я]* /.test(T)) {
      const at = (v) => { const h = +((cond(v, 'Музыка') || cond(v, 'Музыка на улице')).match(/до (\d+):/) || [])[1]; return Number.isNaN(h) ? 0 : h < 6 ? h + 24 : h; }, L = all.filter((v) => at(v)).sort((x, y) => at(y) - at(x)); if (!L.length) return null;
      const top = L.filter((v) => at(v) === at(L[0])); return say(`Дольше всего музыка играет ${top.length > 1 ? `у ${top.length} площадок` : `у площадки ${top[0].short}`}: до ${String(at(L[0]) % 24).padStart(2, '0')}:00.${/ до утра /.test(T) ? ' До утра не разрешает никто.' : ''}`, top);
    }
    const min = (v) => +(((v.where || '').match(/(\d+) мин[а-я]* от метро/) || [])[1] || 99);
    if (k === 'venue' && / метро /.test(T) && / (?:по)?(?:ближе|ближайш[а-я]*|близк[а-я]*) /.test(T)) {
      const L = all.filter((v) => min(v) < 99).sort((x, y) => min(x) - min(y)), one = (v) => `${LOW(v.short)}, ${min(v)} ${plural(min(v), ['минута', 'минуты', 'минут'])}`; if (!L.length) return null;
      lift(k, L); return say(`Ближе всего к метро ${one(L[0])}.${L[1] ? ` Дальше ${one(L[1])}.` : ''}`, L);
    }
    const id = Object.keys(ASKS[k] || {}).find((i) => ASKS[k][i].test(T)), o = id && OWN[k]().flatMap((g) => g[2]).find((x) => x[0] === id); if (!o) return null;
    const L = all.filter((x) => o[2](x)), n = L.length; if (!n && id === 'water') return null; if (!n) return say('Среди этих вариантов таких нет.', L);
    if (n < all.length) lift(k, L); return say(`${HAVE[id]} ${n === all.length ? 'у всех' : `у ${n > 1 ? n : k === 'venue' ? 'одной' : 'одного'} из ${all.length + own}`}.${n < all.length && inRow(k) ? ` ${EV.foreTxt(k, n)}` : ''}`, L);
  };
  /* «какие укладываются в бюджет?»: те же, кого оставил бы фильтр */
  EV.whoFits = (k) => {
    if (!EV.est().budget) return { t: 'Бюджет пока не указан. Сколько хотите потратить на всё?', c: EV.LEVELS.map(([l]) => `Бюджет на всё ${money(EV.levelSum(l))}`), stay: 1 };
    const lim = EV.limitOf(), sum = (x) => EV.sumWith(k, x.id), all = isCmp() ? EV.cmpNow(k).map((i) => get(k, i)) : rowsOf(k).L, L = all.filter((x) => sum(x) <= lim), n = L.length, v = (A) => A.slice(0, 4).map((x) => `${k}/${x.id}`);
    if (!n) return { t: 'С остальной сметой в бюджет не укладывается ни один вариант. Вот самый недорогой.', v: v([...all].sort((a, b) => sum(a) - sum(b)).slice(0, 1)), stay: 1 };
    if (n === all.length) return { t: n > 1 ? 'Все варианты на этой странице укладываются в бюджет.' : 'Этот вариант укладывается в бюджет.', stay: 1 };
    lift(k, L); const up = !inRow(k) ? '' : n > 1 ? (L.some((x) => x.own) ? 'Поставил их первыми.' : EV.foreTxt(k, n)) : EV.isOnOf(k, L[0].id) ? 'Он уже в смете.' : 'Поставил его первым.';
    return { t: `В бюджет ${n > 1 ? `укладываются ${n}` : 'укладывается один вариант'} из ${all.length}.${up && ` ${up}`}`, v: v(L), stay: 1 };
  };
  /* кухня площадки в списке всегда первая: «поставил первым» было бы неправдой */
  EV.foreTxt = (k, n) => (k === 'catering' && EV.ownV() && rowsOf(k).L.some((x) => x.own) ? `В списке ${n > 1 ? 'они' : 'этот вариант'} сразу после кухни площадки.` : `Поставил ${n > 1 ? 'их первыми' : 'этот вариант первым'}.`);
  /* какие фильтры включены и как их снять: для «сбрось фильтры» и «покажи все» в чате */
  EV.fltOn = () => rowsOf(cur()).on.map((o) => o.chip);
  EV.fltDrop = () => { const k = cur(), q = st(k); q.on = []; q.fav = false; draw(k); };
  function linesOf(k, L) {
    const row = (i, t, f, known) => ({ i, t, known, c: L.map((x) => cap(f(x) || '')) }), rate = row('i-star', 'Оценка', (x) => (x.own ? `${EV.mark(x.rating)} у площадки` : x.rating ? `${EV.mark(x.rating)} (${x.reviews} ${plural(x.reviews, ['отзыв', 'отзыва', 'отзывов'])})` : ''));
    let R;
    if (k === 'venue') {
      const near = L.every((v) => v.metro), min = (v) => ((v.where || '').match(/(\d+) мин[а-я]* от метро/) || [])[1];
      const loud = (v) => (cond(v, 'Музыка') || (cond(v, 'Музыка на улице') ? `на улице ${cond(v, 'Музыка на улице')}` : '')).split(',')[0];
      R = [row('i-users', 'Вместимость', (v) => `до ${v.cap} гостей`),
        row('i-pin', near ? 'Метро' : 'Где', (v) => (v.metro ? `${near ? '' : 'метро '}${v.metro}${min(v) ? `, ${min(v)} ${plural(+min(v), ['минута', 'минуты', 'минут'])}` : ''}` : (v.where || v.city).replace(' · ', ', '))),
        rate, (EV.need('catering') || EV.have().includes('catering')) && row('i-food', 'Кухня', (v) => EV.foodOf(v).txt),
        P().wed && row('i-ring', 'Регистрация', (v) => (v.ceremony ? EV.cer(v) : 'в ЗАГСе')), P().corp && L.some((v) => v.stage) && row('i-mic2', 'Сцена', (v) => (v.stage || 'нет').replace(/^Сцена /, '')),
        L.some(EV.wet) && row('i-umbrella', 'Если дождь', (v) => v.rain),
        row('i-moon', 'Ночёвка', (v) => (v.night ? `на ${v.night} гостей` : 'нет')), row('i-music', 'Музыка', loud, 1), row('i-glass', 'Свой алкоголь', (v) => cond(v, 'Свой алкоголь').replace(/^пробковый (сбор \d+ ₽)$/, '$1 за бутылку').replace('пробковый сбор', 'сбор'), 1), row('i-park', 'Парковка', (v) => cond(v, 'Парковка') || (v.parking > 0 ? `на ${v.parking} ${plural(v.parking, ['машину', 'машины', 'машин'])}` : v.parking === 0 ? 'своей нет' : ''), 1), row('i-clock', 'Аренда', (v) => v.unit.replace(/^аренда (?:зала )?/, '').replace(/^и причала на вечер/, 'на вечер, вместе с причалом').replace(/(\d+) ч$/, (t, n) => `${n} ${plural(+n, ['час', 'часа', 'часов'])}`))];
    } else if (k === 'catering') R = [row('i-food', 'Меню на гостя', (c) => money(c.own ? EV.ownPer(c.own) : EV.perGuest(c))), rate, row('i-list', 'Что готовят', (c) => (c.own ? EV.foodTxt() : EV.cMenu(c))), row('i-check', 'Входит в сумму', (c) => unitOf(k, c)), row('i-bus', 'Выезд', (c) => (c.own ? 'не нужен, кухня на месте' : EV.trip(c))), row('i-glass', 'Дегустация', (c) => (c.own ? '' : c.tasting ? 'бесплатная' : 'по договорённости'), 1)];
    else if (k === 'tech') {
      const kit = (i) => (x) => (EV.kitOf(x).items.find((y) => y[2] === i) || [])[3] || '', stage = /^Сцена/.test(kit('i-screen')(L[0]));
      R = [row('i-speaker', 'Звук', kit('i-speaker')), row('i-light', 'Свет', kit('i-light')), row('i-screen', stage ? 'Сцена и экран' : 'Экран', (x) => kit('i-screen')(x).replace(/^Экран /, '')), row('i-user', 'Техник', (x) => EV.kitOf(x).man.replace(/^Техник /, '')), rate];
    } else R = [row('i-check', 'Что входит', (x) => (EV.factsOf(k, x).find((f) => f[0] !== 'i-star') || [])[1]), rate, row('i-list', HOW[k], EV.mLine), row('i-info', 'Учтите', (x) => warnOf(k, x))];
    /* одинаковое у всех и то, о чём у большинства неизвестно, выбрать не помогает */
    const out = R.filter((r) => { if (!r) return false; const v = r.c.filter(Boolean); return v.length && (L.length < 2 || (new Set(r.c).size > 1 && (!r.known || v.length * 2 >= L.length))); });
    return out;
  }
  const HOW = { host: 'Как ведёт', photo: 'Как снимает', video: 'Как снимает', decor: 'Как оформляет', music: 'Что играет', coord: 'Что делает' };
  function side(k, x, i, rows, one) {
    const no = blockOf(k, x), more = plus(k, x);
    return `<div class="cp__h"><h2><button type="button" data-go="${EV.wayTo(k, x.id)}">${ty(esc(x.name))}</button></h2>${one ? '' : `<button class="icon-btn cp__x" type="button" data-act="cmpOff" data-v="${x.id}" title="Убрать" aria-label="Убрать из сравнения: ${esc(x.name)}">${icon('i-close', 18)}</button>`}</div>
      <p class="cp__p">${EV.priceIn(k, x.id)}${no || more ? `<small class="cp__no">${tx(more || no)}</small>` : EV.dayTag(k, x.id) || EV.liveTag(x)}</p>
      <div class="cp__a two">${acts(k, x, no)}</div>
      ${rows.map((r) => `<p class="cp__v${r.c[i] ? '' : ' is-no'}"><span class="sr">${r.t}: </span>${r.c[i] ? tx(r.c[i]) : r.known ? 'Не указано' : ''}</p>`).join('')}`;
  }
  function cmpBox(k, lb, { C, out }) {
    const q = st(k), n = C.length;
    if (!n) { lb.innerHTML = nil(`Вы убрали из сравнения ${out.length > 1 ? 'все варианты' : 'этот вариант'}.`, 'cmpAll', '', 'Вернуть'); return; }
    let cp = $('.cp', lb), fresh = false;
    if (!cp) {
      lb.innerHTML = `<div class="cp"><div class="cp__bar" aria-hidden="true">${arrows.replace(/<button/g, '<button tabindex="-1"')}<div class="cp__b fade-r"></div></div><div class="cp__g"><div class="cp__r fade-r" data-drag></div>${arrows}</div></div>`;
      cp = $('.cp', lb); pair(cp, q); fresh = true;
    }
    const g = $('.cp__g', cp), r = $('.cp__r', cp), b = $('.cp__b', cp), rows = linesOf(k, C), old = new Map($$('.cp__c', r).map((c) => [c.dataset.id, c])), stay = C.map((x) => x.id), mine = favs(k);
    cp.className = `cp cp--${Math.min(n, 5)}${['venue', 'catering', 'decor', 'photo', 'video', 'tech'].includes(k) ? '' : ' cp--p'}`; cp.style.setProperty('--f', rows.length);
    old.forEach((c, id) => { if (!stay.includes(id)) c.remove(); });
    C.forEach((x, i) => {
      /* площадка сменилась: у её кейтеринга теперь другие фото */
      let c = old.get(x.id); if (c && x.own && c.dataset.of !== x.own.id) { c.remove(); c = null; }
      if (!c) { c = document.createElement('article'); c.className = 'cp__c'; c.dataset.id = x.id; if (x.own) c.dataset.of = x.own.id; c.innerHTML = `<div class="cp__ph" data-go="${EV.wayTo(k, x.id)}">${EV.still(EV.film(shots(k, x), { t: x.name, sz: n < 3 && innerWidth > 760 ? 'l' : 'm' }))}${x.own ? '' : EV.heart(`${k}/${x.id}`)}</div><div class="cp__t"></div>`; }
      const h = side(k, x, i, rows, n < 2); if (c._h !== h) { c._h = h; $('.cp__t', c).innerHTML = h; }
      /* сохранить могли и не здесь: в чате или на странице варианта */
      const hrt = $('.cp__ph .hrt', c); if (hrt && (hrt.getAttribute('aria-pressed') === 'true') !== mine.includes(x.id)) hrt.outerHTML = EV.heart(`${k}/${x.id}`);
      dim(c, k, x); if (r.children[i] !== c) r.insertBefore(c, r.children[i] || null);
    });
    $$('.cp__l', g).forEach((l) => l.remove());
    g.insertAdjacentHTML('afterbegin', rows.map((l, i) => `<p class="cp__l" aria-hidden="true" style="grid-row:${i + 5}">${icon(l.i, 20)}<span>${l.t}</span></p>`).join(''));
    b.innerHTML = C.map((x) => `<button type="button" tabindex="-1" data-go="${EV.wayTo(k, x.id)}"><b>${ty(esc(cap(x.short || x.name)))}</b><span class="num">${money(EV.withPick(k, x.id))}</span></button>`).join('');
    if (fresh) r.scrollLeft = b.scrollLeft = q.x || 0;
    bar(); ends();
  }
  /* ряд и липкая строка едут вместе: ведёт тот, за который взялись */
  const steer = (cp, s) => { cp.lead = s; $$('.cp__r, .cp__b', cp).forEach((n) => n.classList.toggle('is-led', n !== s)); };
  function pair(cp, q) {
    const r = $('.cp__r', cp), b = $('.cp__b', cp); steer(cp, r);
    /* нажали на столбец у края: он выезжает в кадр, а не открывается */
    r.addEventListener('click', (e) => { const c = e.target.closest('.is-cut'); if (c) { e.preventDefault(); e.stopPropagation(); toCol(c); } }, true);
    [[r, b], [b, r]].forEach(([s, to]) => { ['pointerdown', 'touchstart', 'wheel', 'focusin'].forEach((t) => s.addEventListener(t, () => steer(cp, s), { passive: true })); s.addEventListener('scroll', () => { if (cp.lead === s) { to.scrollLeft = s.scrollLeft; q.x = s.scrollLeft; } if (s === r) ends(); }, { passive: true }); });
    new ResizeObserver(() => { ends(); EV.fades(); }).observe(r);
  }
  /* стрелки стоят слева от фото, над подписями строк: у края дальше некуда, а когда все помещаются, стрелки не нужны */
  const arrows = `<span class="rw__n"><button class="icon-btn" type="button" data-act="cmpGo" data-v="-1" aria-label="Предыдущие варианты">${icon('i-back')}</button><button class="icon-btn" type="button" data-act="cmpGo" data-v="1" aria-label="Следующие варианты">${icon('i-arrow')}</button></span>`;
  function ends() {
    const r = $('.cp__r', pg); if (!r) return; const max = r.scrollWidth - r.clientWidth, B = $('.cp__b', pg).children, L = r.scrollLeft, R = L + r.clientWidth, part = innerWidth <= 760 ? .55 : .97;
    $$('.cp .rw__n', pg).forEach((n) => { const [a, b] = $$('button', n); n.hidden = max < 8; a.disabled = L < 8; b.disabled = L > max - 8; });
    /* столбец у края виден не весь: от него остаётся фото */
    [...r.children].map((c) => { const x = c.offsetLeft, w = c.offsetWidth; return Math.min(x + w, R) - Math.max(x, L) < w * part; }).forEach((cut, i) => [r.children[i], B[i]].forEach((n) => n && n.classList.toggle('is-cut', cut)));
  }
  /* имена и цены ушли под шапку сайта: они же остаются под ней узкой строкой */
  function bar() {
    const cp = $('.cp', pg), h = $('.ch'); if (!cp || !h) return;
    const top = h.getBoundingClientRect().bottom, t = $('.cp__h h2', cp); $('.cp__bar', cp).classList.toggle('is-on', t.getBoundingClientRect().top < top - 20 && cp.getBoundingClientRect().bottom > top + 120);
  }
  addEventListener('scroll', bar, { passive: true });
  /* столбцы плавно съезжаются и раздвигаются; вернувшийся сразу на виду */
  function slide(k, fn, id) {
    const at = () => new Map($$('.cp__c', pg).map((c) => [c.dataset.id, c.getBoundingClientRect().left])), a = at(); fn(); draw(k);
    const n = id && $(`.cp__c[data-id="${id}"]`, pg); if (n) toCol(n, true); if (reduced) return; const b = at();
    /* пока столбцы едут, ряд кажется шире: стрелки и мягкий край сверяем, когда они встали */
    $$('.cp__c', pg).forEach((c) => { const x = c.dataset.id, d = a.has(x) ? a.get(x) - b.get(x) : 0; if (!a.has(x)) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease' }); else if (Math.abs(d) > 1) c.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.2, .7, .2, 1)' }).onfinish = () => { ends(); EV.fades(); }; });
  }
  /* ширина ряда без полей: сколько столбцов видно целиком */
  const room = (r) => { const s = getComputedStyle(r); return r.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight); };
  function toCol(c, now) {
    const r = c.parentElement, x = c.offsetLeft - r.firstElementChild.offsetLeft, w = room(r); steer(r.closest('.cp'), r);
    if (x >= r.scrollLeft - 1 && x + c.offsetWidth <= r.scrollLeft + w + 1) return;
    r.scrollTo({ left: x, behavior: now || reduced ? 'instant' : 'smooth' });
  }

  /* ---------------- карта ---------------- */
  /* галочка у того, кого уже выбрали */
  const mark = (v) => (EV.settled(`venue/${v.id}`) ? icon('i-check', 16) : '');
  function mapBox(L) {
    const q = st('venue'); if (!L.some((v) => v.id === q.pin)) q.pin = (L.find((v) => EV.isOnOf('venue', v.id)) || L[0]).id;
    /* карта доходит до низа экрана: высоту меряем от места, где она встанет */
    const mob = innerWidth <= 760, box = $('.lb', pg); box.innerHTML = '<div class="mapb"><div class="map"></div><div class="mapb__c"></div></div>';
    /* считаем в размерах полного экрана, а на ноутбуке всё умножаем на его масштаб */
    const k = EV.scale(), w = $('.map', box).clientWidth / k, h = mob ? 380 : Math.max(480, Math.floor((innerHeight - $('.mapb', box).getBoundingClientRect().top - scrollY) / k - 24));
    const town = P().msk && L.every((v) => v.city === 'Москва'), F = EV.MAP.fit(L, town, w, h, (v) => v.id === q.pin || EV.isOnOf('venue', v.id)), px = (n) => `${(n * k).toFixed(1)}px`;
    box.innerHTML = `<div class="mapb"><div class="map" style="height:${px(h)};--u:${(1 / F.s / k).toFixed(4)}"><div class="map__in" style="left:${px(F.x)};top:${px(F.y)};width:${px(1000 * F.s)};height:${px(680 * F.s)}">${EV.MAP.svg(S.brief.city, town)}</div>${L.map((v, i) => `<button class="pin${F.at[i].dot ? ' pin--s' : ''}" type="button" style="left:${px(F.at[i].x)};top:${px(F.at[i].y)}" aria-pressed="${v.id === q.pin}" aria-label="${esc(v.name)}" data-act="pin" data-v="${v.id}">${mark(v)}${ty(`${Math.round(v.price / 1000)} тыс. ₽`)}</button>`).join('')}</div><div class="mapb__c"></div></div>`;
    $('.mapb__c', box).append(node('venue', get('venue', q.pin))); mapClean();
  }
  /* подписи: сначала Москва и города, потом дороги. Подпись не торчит из-под ценника, не режется краем, а без неё не нужна и точка города; точка под ценником тоже не нужна */
  function mapClean() {
    const R = (x) => x.getBoundingClientRect(), z = EV.scale(), m = R($('.map', pg)), dots = $$('.map__town', pg), dr = dots.map(R), pins = $$('.pin', pg).map(R), L = [...pins];
    const rank = (t) => (t.classList.contains('map__lb--c') ? 0 : t.classList.contains('map__lb--t') ? 1 : 2), hits = (r) => (p) => r.left < p.right + 2 * z && r.right > p.left - 2 * z && r.top < p.bottom && r.bottom > p.top;
    $$('.map__lb', pg).sort((a, b) => rank(a) - rank(b)).forEach((t) => {
      const r = R(t); if (!r.width) return;
      const no = r.left < m.left + 8 * z || r.right > m.right - 8 * z || r.top < m.top + 8 * z || r.bottom > m.bottom - 8 * z || L.some(hits(r)) || (rank(t) === 2 && dr.some(hits(r)));
      t.style.visibility = no ? 'hidden' : ''; if (!no) L.push(r);
      if (rank(t) === 1) dots.filter((d) => d.getAttribute('cx') === t.getAttribute('x')).forEach((d) => { d.style.visibility = no || pins.some(hits(R(d))) ? 'hidden' : ''; });
    });
  }

  /* ---------------- страница ---------------- */
  const count = (n) => `${n} ${plural(n, ['вариант', 'варианта', 'вариантов'])}`;
  const seg = (lab, act, now, L) => `<div class="seg" role="group" aria-label="${lab}">${L.map(([v, t]) => `<button type="button" data-act="${act}" data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</div>`;
  function head(k, R) {
    const { q, chips, on, L, groups, asks, all } = R, at = modeOf(q), f = favs(k).length, cmp = isCmp(), out = cmp ? colsOf(k, R).out.length : 0, map = !cmp && k === 'venue' && q.map && L.length, gone = cmp || at !== 'all' ? 0 : hidOf(k).length;
    const tab = (v, t, n) => `<button type="button" data-act="ltab" data-v="${v}" aria-pressed="${v === at}">${t}${n ? ` <i class="num">${n}</i>` : ''}</button>`;
    const chip = (id, t, act) => `<button class="lf__c" type="button" data-act="${act}" data-v="${id}" aria-label="Убрать условие: ${esc(t)}">${ty(esc(t))}${icon('i-close', 16)}</button>`;
    const sort = at !== 'all' || map || L.length < 2 ? '' : `<button class="lh__o" type="button" data-act="lsort" aria-haspopup="menu">${SORT[q.sort]}${icon('i-chev-d', 18)}</button>`;
    const set = at === 'all' ? chips.map((y) => chip(y.id, y.t, 'loff')).join('') + on.map((o) => chip(o.id, o.chip, 'lon')).join('') : '';
    const flt = at !== 'all' || !(groups.length || asks.some((y) => q.off.includes(y.id))) ? '' : `<button class="lf__m" type="button" data-act="lflt">${icon('i-filter', 20)}${set && innerWidth > 760 ? 'Ещё фильтры' : 'Фильтры'}</button>`;
    const back = out ? `<button class="lf__m lf__u" type="button" data-act="cmpBack">${icon('i-undo', 20)}Убрано ${out}, вернуть</button>` : gone ? `<button class="lf__m lf__u" type="button" data-act="hidBack">${icon('i-undo', 20)}Скрыто ${gone}, вернуть</button>` : '';
    const pack = (c, h) => (h ? `<div class="lf__${c}">${h}</div>` : '');
    /* список, карта и сравнение — один переключатель вида; карта есть только у площадок */
    const kinds = [['list', 'Список'], ...(k === 'venue' ? [['map', 'Карта']] : []), ...(all > 1 || cmp ? [['cmp', 'Сравнение']] : [])], right = kinds.length > 1 && (L.length || at === 'all') ? seg('Вид', 'mode', cmp ? 'cmp' : q.map ? 'map' : 'list', kinds) : '';
    return `<h1>${NAME[k]}</h1><div class="rw__f" role="group" aria-label="Что показать">${tab('fav', 'Закладки', f)}${tab('all', 'Все', all)}</div>
      <div class="lf fade-r${at === 'all' ? '' : ' lf--w'}">${pack('l', set + flt + back)}${pack('r', sort)}</div><div class="lh__v">${right}</div>`;
  }
  const nil = (t, act, v, b, more = '') => `<div class="nil"><p>${ty(t)}</p><div class="nil__a"><button class="btn btn--dark" type="button" data-act="${act}" data-v="${v}">${b}</button>${more}</div></div>`;
  /* закладок ещё нет: веером три варианта этого же раздела; закладка на переднем фото настоящая, можно начать с неё */
  const noFav = (k) => {
    const L = EV.orderOf(k).filter((id) => id !== 'own' && EV.stOf(k, id) !== 'busy').slice(0, 3).map((id) => get(k, id)), ph = (x) => EV.pic(shots(k, x)[0], 'm');
    return `<div class="nf">${L.length ? `<div class="nf__f">${L.slice(1).map((x) => `<span class="nf__s" aria-hidden="true">${ph(x)}</span>`).join('')}<span class="nf__t">${ph(L[0])}${EV.heart(`${k}/${L[0].id}`)}</span></div>` : ''}
      <h2>Сохраняйте, что понравилось</h2><p>${ty(k === 'venue' ? 'Если выбранная площадка окажется занята, первыми спросим те, что у вас в закладках.' : 'Если выбранный подрядчик откажется, первыми спросим тех, кто у вас в закладках.')}</p><button class="btn btn--dark" type="button" data-act="ltab" data-v="all">Показать все</button></div>`;
  };
  function tail(k, q) {
    if (sent() || q.map || isCmp() || (k === 'catering' && EV.ownV() && EV.allOf(k).length < 2)) return '';
    /* соседний город уже в списке, если условие места сняли крестиком: дальше остаётся описать словами */
    const out = EV.moreOf(k) === 'place' && q.off.includes('place'), t = out ? { t: 'Напишите, что ищете', s: 'Брифик подберёт точнее' } : EV.moreTxt(k);
    return `<button class="lmr" type="button" data-act="${out ? 'lask' : 'more'}" data-v="${k}"><span><b>${ty(esc(t.t))}</b>${t.s ? `<small>${ty(esc(t.s))}</small>` : ''}</span><i aria-hidden="true">${icon(/^Напишите/.test(t.t) ? 'i-chat' : 'i-plus', 22)}</i></button>`;
  }
  /* имя в две строки занимает всю ширину, и закладка улетает к краю: ужимаем заголовок до самой длинной строки */
  function snug() {
    const H = $$('.lst .vc__h h2', pg); H.forEach((h) => { h.style.maxWidth = ''; }); if (innerWidth < 1100) return;
    const W = H.map((h) => { const r = document.createRange(); r.selectNodeContents($('button', h) || h); return Math.ceil(Math.max(...[...r.getClientRects()].map((b) => b.right)) - h.getBoundingClientRect().left) + 1; });
    H.forEach((h, i) => { if (h.clientWidth > W[i]) h.style.maxWidth = `${W[i]}px`; });
  }
  const wide = new ResizeObserver(snug); if (document.fonts) document.fonts.ready.then(snug);
  /* об этом уже сказал Брифик, его реплика стоит рядом: вторую такую же строку убираем. Чат свернули или его на экране нет — строка на месте */
  const told = () => { const n = $('.lr', pg), t = cur() === 'venue' && EV.relaxTxt(); if (n) n.classList.toggle('lr--bf', !!t && S.chat.some((m) => [].concat(m.t).includes(t))); };
  function draw(k) {
    let box = $('.lsp', pg); const R = rowsOf(k), { q, L } = R, at = modeOf(q), fresh = !box || box.dataset.k !== k;
    if (fresh) { EV.page(`${home()}<div class="lsp" data-k="${k}"><header class="lh"></header><p class="lr"></p><div class="lb"></div><div class="le"></div></div>`, 'pg--l'); box = $('.lsp', pg); }
    const a = document.activeElement, keep = a && pg.contains(a) && a.dataset.act ? `[data-act="${a.dataset.act}"]${a.dataset.v ? `[data-v="${a.dataset.v}"]` : ''}` : '';
    $('.lh', box).innerHTML = head(k, R);
    const rel = at !== 'all' ? '' : k === 'catering' ? EV.ownNote() : k === 'venue' && !q.off.length ? EV.relaxTxt() : '', lr = $('.lr', box); lr.hidden = !rel; lr.innerHTML = rel ? ty(esc(rel)) : '';
    told();
    const lb = $('.lb', box);
    if (!L.length) lb.innerHTML = at === 'fav' ? noFav(k) : nil('Под все условия сразу ничего не подошло.', 'fltOff', '', 'Сбросить фильтры');
    else if (isCmp()) cmpBox(k, lb, colsOf(k, R));
    else if (k === 'venue' && q.map) mapBox(L);
    else {
      const had = !!$('.lst', lb); if (!had) lb.innerHTML = `<div class="lst${FACE.includes(k) ? ' lst--p' : ''}"></div>`;
      const lst = $('.lst', lb), old = new Map($$('.vc', lst).map((n) => [n.dataset.id, n]));
      L.forEach((x, i) => {
        /* площадка сменилась: у её кейтеринга теперь другие фото */
        let n = old.get(x.id); if (n && x.own && n.dataset.of !== x.own.id) { n.remove(); n = null; } old.delete(x.id);
        if (n) fill(n, k, x); else { n = node(k, x); if (had) { n.classList.add('is-new'); n.addEventListener('animationend', () => n.classList.remove('is-new'), { once: true }); } }
        if (lst.children[i] !== n) { const f = $('.film__s', n), left = f.scrollLeft; lst.insertBefore(n, lst.children[i] || null); f.scrollLeft = left; }
      });
      old.forEach((n) => n.remove());
      if (!had) wide.observe(lst); snug();
    }
    if (at === 'all') { q.top = EV.orderOf(k)[0]; q.seen = L.map((x) => x.id); }
    $('.le', box).innerHTML = at === 'all' && L.length ? tail(k, q) : '';
    if (keep && !pg.contains(a)) { const n = $(keep, pg) || $('.lf__m', pg); if (n) n.focus({ preventScroll: true }); }
    win(k, R);
  }
  function show(k, prev) {
    const q = st(k), box = $('.lsp', pg);
    if (none(k) || !EV.need(k)) { nav('project', { replace: true }); return; }
    if (prev !== undefined || !q.lead) q.lead = lead(k);
    /* сменили вариант прямо здесь: говорим новый итог и даём вернуть; поменялся сам запрос — об этом скажет тот, кто его поменял */
    const was = prev === undefined && box && box.dataset.k === k ? box.dataset.pick : '', now = nowOf(k), b = JSON.stringify(ask()), here = b === asked; asked = b;
    /* Брифик поставил кого-то первым: показываем это, а не прежний порядок и середину списка */
    const led = was && !quiet && q.top && (EV.orderOf(k)[0] !== q.top || EV.fore === k); EV.fore = ''; if (led) { const a = EV.orderOf(k)[0]; q.sort = 'fit'; q.fav = false; q.lead = Object.fromEntries(Object.entries(q.lead || {}).filter((x) => x[1] === 6)); named = [a]; const R = rowsOf(k); if (!R.L.some((x) => x.id === a)) q.on = R.on.filter((o) => o.f(get(k, a))).map((o) => o.id); }
    /* в сравнение вошли заново: ряд с начала. Со страницы варианта вернулись туда же, где были */
    const start = isCmp() && (led || !q.at || (prev !== undefined && prev !== 'item')); if (start) lineUp(k); named = [];
    draw(k); $('.lsp', pg).dataset.pick = now; if (led && !q.map) up();
    if (start) { const c = $('.cp__c', pg); if (c) toCol(c, !led); }
    /* просили в чате: Брифик уже сказал новый итог и дал вернуть, вторая плашка о том же не нужна */
    if (was && was !== now && here && EV.isOnOf(k, now) && !quiet && Date.now() - (EV.quiet || 0) > 500) put(k, was, now);
    /* подсказки под репликой зависят от того, кто в смете: поменяли — собираем их заново */
    const m = S.chat[S.chat.length - 1]; if (was && was !== now && m && m.auto && m.it) hint(k, '');
  }
  /* подсказки Брифика под этот раздел */
  const hint = (k, prev) => { if (prev !== undefined && EV.need(k) && !none(k)) EV.listHint(k); };
  VIEWS.list = (a, prev) => {
    const k = cur(), q = st(k), box = $('.lsp', pg), same = box && box.dataset.k === k;
    /* пришли с другой страницы: сначала видно всё. Сменили только вид — закладки и условия остаются */
    if (prev !== undefined && prev !== 'item' && prev !== 'compare') { if (a[1] === 'map' && k === 'venue') { q.map = true; q.fav = false; } else if (!same) { q.map = false; q.fav = false; } }
    q.cmp = isCmp(); show(k, prev); hint(k, prev); told();
    /* вернулись со страницы варианта: в сравнении то же место, в списке его карточка на виду */
    if (prev === 'item' && last.startsWith(`${k}/`)) requestAnimationFrame(() => { if (q.cmp) { scrollTo(0, q.y || 0); return; } const n = $(`.vc[data-id="${last.split('/')[1]}"]`, pg), r = n && n.getBoundingClientRect(); if (r && (r.top < 60 || r.top > innerHeight * .7)) n.scrollIntoView({ block: 'center' }); });
  };
  /* прежний адрес сравнения. compare/раздел/вариант — «Сравнить с другими» на странице варианта: он встаёт сразу за тем, что в смете */
  VIEWS.compare = (a) => { const k = cur(); st(k).fav = false; if (a[1] && !none(k) && get(k, a[1])) ahead(k, [a[1]]); nav(`list/${k}/compare`, { replace: true }); };
  let quiet = false;
  const up = () => scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  function put(k, was, now) { const x = get(k, now); EV.toast(ty(`${esc(cap(x.short || x.name))} в смете. Всего ${money(EV.total())}`), { btn: 'Вернуть', ms: 7000, onBtn: () => hold(now, () => EV.put(`${k}/${was}`)) }); }
  /* новые варианты встают в конец, страница плавно подъезжает к первому из них: ждём кадр, потому что Брифик может тут же поменять порядок */
  EV.listMore = (k, ids) => {
    const q = st(k), lot = [...ids]; q.tail.push(lot); q.fav = false; q.map = false;
    if (EV.cur() !== 'list' || cur() !== k) return;
    /* в той же порции — всё, чего на странице ещё не было: их открыло снятое условие */
    rowsOf(k).L.forEach((x) => { if (!(q.seen || []).includes(x.id) && !lot.includes(x.id)) lot.push(x.id); });
    draw(k); if (lot.length) requestAnimationFrame(() => toNew(k, lot));
  };
  function toNew(k, ids) {
    const n = $$('.vc, .cp__c', pg).find((x) => ids.includes(x.dataset.id));
    if (n && isCmp()) toCol(n); else if (n && !n.previousElementSibling) up(); else if (n) { n.classList.remove('is-new'); n.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' }); }
    else if (EV.cur() === 'list') EV.toast(`${count(ids.length)} не ${ids.length > 1 ? 'прошли' : 'прошёл'} через фильтры`, { btn: 'Сбросить фильтры', onBtn: () => { ACT.fltOff(); toNew(k, ids); }, ms: 7000 });
  }

  /* ---------------- окно фильтров: список за ним меняется сразу ---------------- */
  function win(k, R) {
    const w = $('#mdl .lw'); if (!w) return;
    const { q, base, asks, act, groups, on, L0, L } = R, b = $('.lw__b', w), y = b ? b.scrollTop : 0, a = document.activeElement, keep = a && w.contains(a) && a.dataset.v ? `[data-act="${a.dataset.act}"][data-v="${a.dataset.v}"]` : '';
    const mine = asks.filter((c) => !act.includes(c) || base.filter((x) => act.every((y) => y === c || y.f(x))).length > L0.length);
    const pill = (actn, id, t, is, dis) => `<button type="button" data-act="${actn}" data-v="${id}" aria-pressed="${is}"${dis ? ' disabled' : ''}>${ty(esc(t))}</button>`;
    /* вариант, с которым не останется ничего, приглушён */
    const dead = (g, o) => !on.includes(o) && !L0.some((x) => o.f(x) && on.every((y) => (g.one && g.o.includes(y)) || y.f(x)));
    /* группы с одним названием стоят вместе: пороги цены и «Укладывается в бюджет» */
    const box = new Map(mine.length ? [['Из вашего запроса', mine.map((c) => pill('loff', c.id, c.t, act.includes(c))).join('')]] : []);
    groups.forEach((g) => box.set(g.t, (box.get(g.t) || '') + g.o.map((o) => pill('lon', o.id, o.t, on.includes(o), dead(g, o))).join('')));
    w.innerHTML = `<div class="mdl__b lw__b">${[...box].map(([t, h]) => `<section${t === 'Оценка' ? ' class="is-s"' : ''}><h3>${t}</h3><div>${h}</div></section>`).join('')}</div>
      <div class="mdl__f">${L.length ? `<button class="btn btn--dark" type="button" data-act="mclose">Показать ${count(L.length)}</button>${on.length || q.off.length ? '<button class="lnk lnk--quiet" type="button" data-act="fltOff">Сбросить</button>' : ''}` : '<button class="btn btn--dark" type="button" data-act="fltOff">Сбросить фильтры</button>'}</div>`;
    $('.lw__b', w).scrollTop = y; if (keep) { const n = $(keep, w); if (n) n.focus({ preventScroll: true }); }
  }

  /* ---------------- действия ---------------- */
  const flip = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
  ACT.loff = (el) => { const k = cur(), q = st(k); q.off = flip(q.off, el.dataset.v); draw(k); };
  ACT.lon = (el) => { const k = cur(), q = st(k), v = el.dataset.v, g = rowsOf(k).groups.find((x) => x.o.some((o) => o.id === v)); if (!q.on.includes(v) && g && g.one) q.on = q.on.filter((id) => !g.o.some((o) => o.id === id)); q.on = flip(q.on, v); draw(k); };
  ACT.fltOff = () => { const k = cur(), q = st(k); q.on = []; q.off = []; draw(k); };
  ACT.lflt = () => { const k = cur(); EV.modal('<h2 class="mdl__t">Фильтры</h2><div class="lw"></div>', { cls: 'mdl--w lwin', label: 'Фильтры' }); win(k, rowsOf(k)); };
  /* порядок списка: из меню или словами в чате */
  EV.sorts = () => { const k = cur(); return k === 'venue' && st(k).map ? [] : Object.keys(SORT).filter((s) => s !== 'near' || (near(k) && rowsOf(k).L.some((v) => v.out))); };
  EV.sortBy = (s) => { const k = cur(), q = st(k); q.sort = s; q.tail = []; q.lead = lead(k); draw(k); };
  ACT.lsort = (el) => EV.menu(el, EV.sorts().map((s) => ({ t: SORT[s], on: st(cur()).sort === s, fn: () => EV.sortBy(s) })), { right: innerWidth > 760 });
  ACT.ltab = (el) => { const k = cur(); st(k).fav = el.dataset.v === 'fav'; draw(k); };
  ACT.lask = () => ACT.chatOpen();
  ACT.mode = (el) => { const k = cur(), v = el.dataset.v; st(k).map = v === 'map'; if (isCmp() === (v === 'cmp')) draw(k); else nav(`list/${k}${v === 'cmp' ? '/compare' : ''}`, { replace: true }); };
  /* сравнение: листаем на столько, сколько помещается целиком */
  ACT.cmpGo = (el) => {
    const r = $('.cp__r', pg), C = $$('.cp__c', r), step = C.length > 1 ? C[1].offsetLeft - C[0].offsetLeft : r.clientWidth, n = Math.max(1, Math.round((room(r) + step - C[0].offsetWidth) / step)); steer(r.closest('.cp'), r);
    r.scrollTo({ left: (Math.round(r.scrollLeft / step) + el.dataset.v * n) * step, behavior: reduced ? 'auto' : 'smooth' });
  };
  const back = (k, ids) => { if (!isCmp() || cur() !== k) { setCut(k, cutOf(k).filter((i) => !ids.includes(i))); EV.persist(); return; } slide(k, () => setCut(k, cutOf(k).filter((i) => !ids.includes(i))), ids[0]); EV.persist(); };
  ACT.cmpOff = (el) => {
    const k = cur(), id = el.dataset.v, i = $$('.cp__x', pg).indexOf(el); slide(k, () => setCut(k, [...cutOf(k), id]));
    const X = $$('.cp__x', pg), n = X[Math.min(i, X.length - 1)] || $('.lsp .nil button, .lf__u', pg); if (n) n.focus({ preventScroll: true });
    /* «Убрано 1, вернуть» стоит вверху страницы; прокрутили ниже — возвращаем отсюда */
    const u = $('.lf__u', pg); $('#toasts').innerHTML = ''; if (u && u.getBoundingClientRect().top < $('.ch').getBoundingClientRect().bottom) EV.toast('Убрали из сравнения', { btn: 'Вернуть', onBtn: () => back(k, [id]) });
  };
  ACT.cmpAll = () => { const k = cur(); back(k, colsOf(k, rowsOf(k)).out.map((x) => x.id)); };
  ACT.cmpBack = (el) => {
    const k = cur(), out = colsOf(k, rowsOf(k)).out; if (out.length < 2) { ACT.cmpAll(); return; }
    EV.menu(el, [...out.map((x) => ({ t: `<i class="menu__i"><img src="${EV.img(shots(k, x)[0], 's')}" alt=""></i>${esc(x.name)}`, s: money(EV.withPick(k, x.id)), fn: () => back(k, [x.id]) })), '-', { t: 'Вернуть все', fn: ACT.cmpAll }], { cls: 'menu--i' });
  };
  ACT.hidBack = (el) => {
    const k = cur(), H = hidOf(k), see = (L) => flow(k, () => L.forEach((x) => EV.unhide(EV.hidKey(k, x.id))), L[0].id); $('#toasts').innerHTML = ''; if (H.length < 2) { if (H.length) see(H); return; }
    EV.menu(el, [...H.map((x) => ({ t: `<i class="menu__i"><img src="${EV.img(shots(k, x)[0], 's')}" alt=""></i>${esc(x.name)}`, s: money(EV.withPick(k, x.id)), fn: () => see([x]) })), '-', { t: 'Вернуть все', fn: () => see(H) }], { cls: 'menu--i' });
  };
  /* список меняется, а карточка, которую трогали, остаётся на своём месте */
  const hold = (id, fn) => { const see = id || ((scrollY > 120 && $$('.vc', pg).find((n) => n.getBoundingClientRect().bottom > 200)) || pg).dataset.id, at = () => { const n = $(`.vc[data-id="${see}"]`, pg); return n ? n.getBoundingClientRect().top : null; }, a = at(); quiet = true; fn(); EV.redraw(); quiet = false; const b = at(); if (a !== null && b !== null) scrollBy({ top: b - a, behavior: 'instant' }); };
  EV.listHold = hold;
  /* соседи съезжаются на освободившееся место и раздвигаются обратно; вернувшийся сразу на виду */
  function flow(k, fn, id) {
    const soft = () => { quiet = true; fn(); EV.redraw(); quiet = false; }; if (isCmp()) { slide(k, soft, id); return; }
    const at = () => new Map($$('.lst .vc', pg).map((c) => [c.dataset.id, c.getBoundingClientRect()])), a = at(); soft();
    const n = id && $(`.vc[data-id="${id}"]`, pg), r = n && n.getBoundingClientRect(); if (r && (r.bottom < 200 || r.top > innerHeight - 160)) { n.scrollIntoView({ block: 'center', behavior: 'instant' }); return; }
    if (!reduced) at().forEach((q, i) => { const o = a.get(i), x = o ? o.left - q.left : 0, y = o ? o.top - q.top : 0; if (Math.abs(x) + Math.abs(y) > 1) $(`.lst .vc[data-id="${i}"]`, pg).animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22, .8, .24, 1)' }); });
  }
  /* «Скрыть»: карточка гаснет и уходит; стояла в смете — на её место встаёт следующий, и сумма меняется сразу */
  EV.listHide = (k, id, el) => {
    const c = el.closest('.vc, .cp__c'); if (!c || c.inert) return;
    const nx = c.nextElementSibling || c.previousElementSibling, to = nx ? `[data-id="${nx.dataset.id}"] h2 button` : '.lsp h2 button', foc = c.contains(document.activeElement); c.inert = true;
    const away = () => {
      let r = null; flow(k, () => { r = EV.hideIt(k, id); });
      if (!r || !r.ok) { c.inert = false; c.getAnimations().forEach((a) => a.cancel()); if (r) EV.toast(ty(r.t)); return; }
      const n = foc && $(to, pg); if (n) n.focus({ preventScroll: true });
      EV.toast(ty(esc(r.t)), { btn: 'Вернуть', ms: 7000, onBtn: () => {
        if (EV.cur() !== 'list' || cur() !== k) { r.back(); EV.redraw(); return; }
        if (k === 'venue') st(k).pin = id; flow(k, r.back, id);
      } });
    };
    if (reduced) away(); else c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).onfinish = away;
  };
  /* вместе с площадкой мог смениться и кейтеринг */
  const eatNow = (own) => { const now = EV.isOnOf('catering', 'own'); return now === own ? '' : `, кейтеринг теперь ${now ? 'от площадки' : esc(EV.caterer(S.b.catering.pick).short)}`; };
  /* выбрать того, кто свободен или с кем уже связались; второе нажатие отменяет. Просит доплату или заявка в разделе уже ушла — решают так же, как на странице мероприятия */
  ACT.lset = (el) => {
    const key = el.dataset.v, [k, id] = key.split('/'); if ((EV.ansOf(k, id) || {}).st === 'ask' || (sent() && !EV.isOnOf(k, id))) { ACT.take(el); return; }
    const was = nowOf(k), back = S.chosen, own = EV.isOnOf('catering', 'own'), x = get(k, id); $('#toasts').innerHTML = '';
    if (EV.settled(key)) { EV.unsettle(k); draw(k); return; }
    /* площадка из другого места, которую нашли, сняв условие: вместе с ней расширяем поиск в запросе */
    const far = near(k) && !EV.inPlace(x), { city } = S.brief, q = st(k), { off } = q, go = (c, o) => { if (far) { S.brief.city = c; q.off = o; q.ask = ask(); } };
    EV.snap(); const u = S.undo; hold(id, () => { go('Москва и область', off.filter((i) => i !== 'place')); EV.settle(key); }); if (was === id) { S.undo = null; return; }
    EV.toast(ty(`Выбрано: ${esc(cap(x.short || x.name))}${k === 'venue' ? eatNow(own) : ''}. Всего ${money(EV.total())}${far ? ', ищем по Москве и области' : ''}`), { btn: 'Вернуть', ms: far ? 8000 : 7000, onBtn: () => hold(id, () => { const { mine } = S.b; S.undo = u; EV.unsnap(); S.b.mine = mine; S.chosen = back; go(city, off); EV.persist(); }) });
  };
  // карточка выбранной площадки стоит под картой: на телефоне подъезжаем к ней, если она не видна
  ACT.pin = (el) => {
    const q = st('venue'); q.pin = el.dataset.v; $$('.pin', pg).forEach((p) => p.setAttribute('aria-pressed', p === el));
    const c = $('.mapb__c', pg); c.innerHTML = ''; c.append(node('venue', get('venue', q.pin)));
    if (innerWidth <= 760) { const low = c.getBoundingClientRect().top + 300 - innerHeight; if (low > 0) window.scrollBy({ top: low, behavior: reduced ? 'auto' : 'smooth' }); }
  };
  document.addEventListener('click', (e) => {
    if (EV.cur() !== 'list' || !e.target.closest) return;
    const go = e.target.closest('[data-go^="item/"]'); if (go) { last = go.dataset.go.slice(5); st(cur()).y = scrollY; }
    /* закладка уже перерисована, и сам значок со страницы снят: смотрим путь нажатия */
    if (e.composedPath().some((n) => n.classList && n.classList.contains('hrt')) && $('.lsp', pg)) draw(cur());
  });
  /* появился контакт или пришёл ответ: слова и кнопки меняются, места остаются */
  ['ev:touch', 'ev:talk', 'ev:avail'].forEach((t) => document.addEventListener(t, () => { if (EV.cur() === 'list' && $('.lsp', pg)) draw(cur()); }));
  /* карту считаем под размер окна; на телефоне фото меньше, поэтому карточки собираем заново */
  let rs = 0, slim = innerWidth <= 760;
  addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { const box = $('.lsp', pg), turn = slim !== (innerWidth <= 760); slim = innerWidth <= 760; if (EV.cur() !== 'list' || !box) return; if (turn) box.dataset.k = ''; if (turn || $('.mapb', pg)) EV.redraw(); }, 160); });
})();
