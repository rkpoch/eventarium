/* страница мероприятия: всё, что подобрали, сразу на одной странице; запрос тегами, смета, ряды, закладки, контакты, агентства с кейсами */
(() => {
  const { $, $$, S, esc, ty, icon, pic, av, money, num, mln, plural, cap, low, gv, P, ACT, VIEWS, nav, reduced } = EV;
  const LK = window.EVD.look, pg = $('#page');
  const TOP = ['venue', 'catering', 'decor'], blkOf = (k) => (TOP.includes(k) ? k : 'team');
  const get = (k, id) => (k === 'venue' ? EV.venue(id) : k === 'catering' ? EV.caterer(id) : k === 'agency' ? EV.agency(id) : EV.member(k, id));
  const keys = () => [...['venue', 'catering', 'decor'].filter((k) => EV.need(k)), ...EV.roles().map((r) => r.id), ...['tech'].filter((k) => EV.need(k))];
  const isOff = (k) => { const x = EV.slot(k); return !!(x.off || x.self); };
  const isOn = (k, id) => (k === 'catering' ? cook() : EV.slot(k).pick) === id && !isOff(k);
  /* ---------------- кейтеринг от площадки ----------------
     если у площадки есть кухня, её кейтеринг стоит в ряду первым, остальные ставятся рядом одним кликом.
     Редкая площадка другой кейтеринг не пускает: тогда вместе с ним меняется и она */
  const ownV = () => { const v = EV.need('venue') && EV.need('catering') && EV.ven(); return v && EV.foodKind(v) !== 'none' ? v : null; };
  const onlyV = () => { const v = ownV(); return v && EV.foodKind(v) === 'only' ? v : null; };
  /* чей кейтеринг сейчас в смете: own — от площадки */
  const cook = () => { const v = ownV(); return v && EV.ownFood(v) ? 'own' : S.b.catering.pick; };
  const mix = (vid, cid) => ({ ...S.b, venue: { ...S.b.venue, pick: vid }, catering: { ...S.b.catering, pick: cid, off: false } });
  /* ---------------- ответы на заявки ----------------
     о кухне площадки спрашиваем саму площадку, заявка у них общая; кто отказал, остаётся отказавшим и после замены */
  const dealOf = (k) => (S.sentAt && S.deals[k === 'catering' && cook() === 'own' ? 'venue' : k]) || null;
  const ansOf = (k, id) => {
    const own = id === 'own', d = own && cook() !== 'own' ? null : dealOf(k); if (!d) return null;
    return d.key === (own ? `venue/${S.b.venue.pick}` : `${k}/${id}`) ? d : (d.nos || []).includes(id) ? { st: 'no' } : null;
  };
  EV.ansOf = ansOf;
  /* что сейчас можно сделать: ask спросить, wait ждём ответа, free выбрать (подтвердил дату или ему звонили), busy занят.
     Про площадку, у которой этот день занят в календаре, спрашивать незачем */
  const shut = (k, id) => k === 'venue' && EV.busyOnDate(get(k, id));
  const stOf = (k, id) => EV.avail(`${k}/${id}`).st || (shut(k, id) ? 'busy' : EV.calledNow(EV.askKey(`${k}/${id}`)) ? 'free' : 'ask');
  const busy = (k, id) => stOf(k, id) === 'busy';
  /* скрытых нет ни в рядах, ни в списках, пока они сами не встали в смету; свою кухню скрывают только у этой площадки */
  const hidKey = (k, id) => (id === 'own' ? `catering/own/${S.b.venue.pick}` : `${k}/${id}`);
  const hid = (k, id) => EV.hidden(hidKey(k, id)) && !isOn(k, id);
  EV.stOf = stOf; EV.hid = hid; EV.hidKey = hidKey;
  /* площадка, которая встанет вместе с кейтерингом: сначала из закладок, дальше самая подходящая в пределах бюджета */
  let SW = { key: '' };
  const swapVenue = (id) => {
    const own = onlyV(); if (!own || id === 'own') return '';
    const key = `${sigNow()}|${own.id}|${EV.total()}|${favs('venue')}|${JSON.stringify([S.avail, S.hid])}`;
    if (SW.key !== key) SW = { key, m: {}, L: [...new Set([...favs('venue'), ...order('venue'), ...EV.venuePool().fit.map((v) => v.id)])].map((i) => EV.venue(i)).filter((v) => v && EV.foodKind(v) !== 'only' && !EV.whyNot('venue', v) && !busy('venue', v.id) && !hid('venue', v.id)) };
    if (SW.m[id] === undefined) { const lim = EV.limitOf(), C = SW.L.map((v) => [v.id, EV.est(mix(v.id, id)).total]), x = C.find((y) => !lim || y[1] <= lim) || [...C].sort((a, b) => a[1] - b[1])[0]; SW.m[id] = x ? x[0] : ''; }
    return SW.m[id];
  };
  /* смета, если поставить этот вариант */
  const estWith = (k, id) => EV.est(k === 'venue' ? EV.setVenue(id, JSON.parse(JSON.stringify(S.b))) : k === 'catering' ? mix(swapVenue(id) || S.b.venue.pick, id) : { ...S.b, [k]: { ...S.b[k], pick: id, off: false } });
  const sumWith = (k, id) => (k === 'catering' ? estWith(k, id).total : EV.totalWith(blkOf(k), id, k));
  /* площадка со своей кухней: её кейтеринг стоит в том же ряду; когда заявка ей уже ушла, другой кейтеринг она не пустит */
  const all = (k) => { const L = order(k); return k !== 'catering' || !ownV() ? L : ord[k].filter((id) => (id === 'own' ? !hid(k, id) : L.includes(id) && (!onlyV() || (!dealOf('venue') && swapVenue(id))))); };
  EV.estWith = estWith; EV.sumWith = sumWith; EV.allOf = all; EV.ownV = ownV;
  /* почему вариант нельзя поставить в смету; кейтеринг ставится вместе с подходящей площадкой */
  EV.cantPut = (k, x) => (k === 'catering' && (x.own || (EV.caterPool().some((y) => y.id === x.id) && swapVenue(x.id))) ? null : EV.whyNot(k, x));
  const favs = (k) => ((S.b.mine || {})[k] || []).filter((id) => get(k, id) && !hid(k, id));
  const title = (k) => ({ venue: 'Площадка', catering: 'Кейтеринг', decor: 'Оформление' })[k] || cap(EV.roleName(k));
  $('#fab').innerHTML = EV.bfSvg('bf--hi');
  /* последний оставшийся пункт выключить нельзя: подбирать будет нечего */
  EV.isLast = (k) => !keys().some((x) => x !== k && !isOff(x));
  /* когда бюджета на всё не хватило, состав собирает человек: добавить и убрать можно любой раздел */
  EV.canOff = (k) => (EV.OFFABLE.includes(k) || !!S.b.part) && !EV.isLast(k);
  EV.isOn = isOn; EV.isFav = (k, id) => favs(k).includes(id);

  /* ---------------- порядок в ряду ----------------
     сначала то, что в смете, потом те, с кем связались, кто сам подтвердил дату, кейтеринг от площадки, закладки и самое подходящее в пределах
     бюджета; кто занят, стоит в конце. Под рукой карточки не двигаются: порядок меняется, когда открывают страницу или нажимают на тег */
  let ord = {}, sig = '', FM = {}, LM = {}, XS = {};
  const sigNow = () => { const b = S.brief; return JSON.stringify([b.type, b.guests, b.city, b.dateMode, b.date, b.year, b.month, b.season, b.look, b.need, b.have, b.budget, b.bmode, b.conds, b.format, S.level]); };
  /* те, кого попросили подобрать ещё, стоят в конце и после перезагрузки */
  const pool = (k) => [...EV.poolOf(k)].sort((a, b) => (a.more || 0) - (b.more || 0)).map((x) => x.id);
  const inBudget = (k) => { const lim = EV.limitOf(); return (id) => !lim || sumWith(k, id) <= lim; };
  EV.inBudget = (k, id) => inBudget(k)(id);
  function order(k) {
    const s = sigNow(); if (s !== sig) { ord = {}; FM = {}; LM = {}; sig = s; }
    const x = EV.slot(k), own = k === 'catering' && cook() === 'own', made = !ord[k];
    if (made) { const L = pool(k); ord[k] = [...new Set([...(own ? [] : [x.pick]), ...L.filter(inBudget(k)), ...(own ? [...L].sort((a, b) => sumWith(k, a) - sumWith(k, b)) : L)])]; }
    [x.pick, ...favs(k)].forEach((id) => { if (id && id !== 'own' && !ord[k].includes(id)) ord[k].unshift(id); });
    if (k === 'catering' && ownV() && !ord[k].includes('own')) ord[k].unshift('own');
    if (made) sortRow(k);
    return ord[k].filter((id) => id !== 'own' && get(k, id) && !hid(k, id));
  }
  const rank = (k, id) => {
    if (isOn(k, id)) return 0; const st = stOf(k, id);
    return st === 'busy' ? 6 : st === 'wait' || EV.metNow(EV.askKey(`${k}/${id}`)) ? 1 : st === 'free' || EV.avail(`${k}/${id}`).own ? 2 : id === 'own' ? 3 : favs(k).includes(id) ? 4 : 5;
  };
  EV.rankOf = rank;
  function sortRow(k) { ord[k] = ord[k].map((id) => [id, rank(k, id)]).sort((a, b) => a[1] - b[1]).map((x) => x[0]); }
  const arrange = (k) => { order(k); sortRow(k); };
  EV.orderOf = order;
  /* скрытые остаются в хвосте: их можно вернуть */
  EV.setOrder = (k, ids) => { const l = order(k); ord[k] = [...new Set([...ids, ...l, ...ord[k].filter((id) => id !== 'own')])]; };
  /* запас на случай отказа: выбранное, потом закладки, потом лучшие из остальных */
  const reserve = (k) => { const x = EV.slot(k), f = favs(k); x.short = [...new Set([x.pick, ...f, ...order(k)])].filter((id) => id !== 'own' && (id === x.pick || !busy(k, id))).slice(0, Math.max(3, f.length + 1)); };
  EV.reserve = reserve;

  /* ---------------- карточка ---------------- */
  const withPick = (k, id) => (k === 'venue' ? get(k, id).price : k === 'catering' ? EV.blockSum(k, estWith(k, id)) : EV.mPrice(get(k, id)) + (k === 'host' && S.hostChange && isOn(k, id) ? Math.max(5000, +S.hostChange) : 0));
  /* у каждого факта своя иконка и своя строка */
  const FI = { photo: 'i-camera', video: 'i-video', host: 'i-mic2', music: 'i-music', decor: 'i-flower', coord: 'i-list' };
  const stars = (x) => (x.rating ? ['i-star', `${EV.mark(x.rating)}${x.reviews ? ` (${x.reviews} ${plural(x.reviews, ['отзыв', 'отзыва', 'отзывов'])})` : ''}`] : null);
  const packTxt = (x) => { const t = EV.mPack(x); return t ? cap(EV.words(t).replace(' × ', ' по ').replace(/(\d+)\+ /, 'от $1 ')) : ''; };
  EV.factsOf = (k, x) => {
    const own = k === 'catering' && x.own;
    if (k === 'venue') { const f = EV.foodOf(x); return [['i-pin', EV.placeOf(x)], ['i-users', `До ${x.cap} гостей`], stars(x), f && f.txt ? ['i-food', f.txt] : null].filter(Boolean); }
    if (k === 'catering') return [['i-food', `Меню ${money(own ? EV.ownPer(own) : EV.perGuest(x))} на гостя`], own ? ['i-check', 'Готовят прямо на площадке'] : stars(x)].filter(Boolean);
    if (k === 'agency') return [['i-ring', `${x.count} ${x.countW} с ${x.since} года`], stars(x)].filter(Boolean);
    if (k === 'tech') return [...EV.kitOf(x).items.filter((i) => i[3]).map((i) => [i[2], i[3]]), stars(x)].filter(Boolean);
    return [[FI[k] || 'i-check', packTxt(x)], stars(x)].filter((f) => f && f[1]);
  };
  /* главное о том, кому пишем: оценка; в сети ли он, показывает EV.liveTag */
  EV.trustOf = (x) => [stars(x)].filter(Boolean);
  /* внутри кнопки список стоит строками, а не ul */
  EV.factsUl = (L, cls = '', [a, b] = ['ul', 'li']) => `<${a} class="fx ${cls}">${L.map(([i, t]) => `<${b}>${icon(i, 20)}<span>${ty(esc(t))}</span></${b}>`).join('')}</${a}>`;
  /* в одном ряду ни фото, ни причины не повторяются, если есть из чего выбрать */
  function lookFor(k, x) {
    const ids = order(k); if (!LM[k]) { LM[k] = {}; const used = []; ids.forEach((id) => { const y = get(k, id), A = EV.lookTags(y), f = EV.lookK().tags[face(k, y)] || [], on = f.filter((i) => A.includes(i)), L = on.length ? on : A, t = L.find((i) => !used.includes(i)) || L[0]; if (t) { used.push(t); LM[k][id] = EV.lookTxt(t, k !== 'venue'); } }); }
    return LM[k][x.id];
  }
  EV.lookFor = (k, x, t) => (/как на выбранных фото$/.test(t) ? lookFor(k, x) || t : t);
  const face = (k, x) => {
    if (x.own) return x.photos[0];
    const key = `${k}/${x.id}`; if (FM[key]) return FM[key];
    const L = (k === 'venue' || k === 'catering' ? [x.photos[0]] : ['photo', 'video', 'decor'].includes(k) ? [...EV.picsOf(x), x.photo] : [x.photo, ...EV.picsOf(x), x.work]).filter(Boolean), used = Object.values(FM);
    return (FM[key] = L.find((p) => !used.includes(p)) || L[0]);
  };
  EV.faceOf = face;
  /* когда с площадкой меняется не только её цена, говорим, что ещё */
  const also = (id) => {
    const a = EV.ven(), b = EV.venue(id); if (!a || !b) return '';
    if (EV.inSum('catering')) {
      const was = cook(), now = EV.foodFor(b);
      if (now !== was) return now === 'own' ? ', с кейтерингом от площадки' : `, с кейтерингом ${EV.caterer(now).short}`;
      if (now === 'own' && EV.foodOf(a).sum !== EV.foodOf(b).sum) return ', вместе с кейтерингом';
      if (now !== 'own' && (a.fee || 0) !== (b.fee || 0)) return b.fee ? ', со сбором за кейтеринг' : ', без сбора за кейтеринг';
    }
    if (EV.inSum('tech') && !!a.tent !== !!b.tent) return b.tent ? ', с генератором' : ', без генератора';
    return '';
  };
  /* вместе с кейтерингом меняется площадка: называем, какая встанет */
  const moves = (id) => { const v = EV.venue(swapVenue(id)); return v ? `, с площадкой ${v.short}` : ''; };
  EV.movesOf = moves;
  /* сбор площадки за другой кейтеринг уже внутри его суммы */
  const feeIn = (id) => { const v = id !== 'own' && ownV(); return v && v.fee && !onlyV() ? ', с учётом сбора площадки' : ''; };
  EV.feeIn = feeIn;
  EV.alsoOf = also;
  /* подрядчик просит доплату: пишем её рядом с ценой, выбрать его и значит согласиться */
  const priceIn = (k, id) => { const d = ansOf(k, id), p = withPick(k, id); return `<b class="num">${d && d.st === 'ask' ? `${num(p)} + ${money(d.plus)}` : money(p)}</b>`; };
  /* какой вариант стоит в смете: кружок на фото; на странице варианта та же радиокнопка с подписью */
  const inTxt = (on) => (on ? 'В смете' : 'В смету'), radioTxt = (k, x, on) => `${inTxt(on)}: ${x.name}, ${money(withPick(k, x.id))}`;
  EV.radio = (k, x, on) => `<button class="rd" type="button" role="radio" aria-checked="${on}" aria-label="${esc(radioTxt(k, x, on))}" data-act="put" data-v="${k}/${x.id}">${inTxt(on)}</button>`;
  /* меняется тот же кружок, а не новый на его месте: точка появляется плавно, фокус остаётся. Занятого в смету не ставят, кружка у него нет */
  const ring = (k, x, on, off) => `<button class="cr" type="button" role="radio" aria-checked="${on}" aria-label="${esc(radioTxt(k, x, on))}" data-act="put" data-v="${k}/${x.id}"${off ? ' hidden' : ''}></button>`;
  const setRing = (b, k, x, on, off) => { b.setAttribute('aria-checked', on); b.setAttribute('aria-label', radioTxt(k, x, on)); b.hidden = !!off; };
  EV.ring = ring; EV.setRing = setRing;
  const heartAct = (on) => (on ? 'Убрать из закладок' : 'В закладки'), heartIn = (on, txt) => `${icon(on ? 'i-heart' : 'i-heart-o', 22)}${txt ? `<span>${on ? 'В закладках' : 'В закладки'}</span>` : ''}`;
  const heart = (key, cls = 'icon-btn', txt) => { const [k, id] = key.split('/'), on = favs(k).includes(id); return `<button class="${cls} hrt" type="button" data-act="fav" data-v="${key}"${txt ? ' data-t="1"' : ''} aria-pressed="${on}" aria-label="${heartAct(on)}">${heartIn(on, txt)}</button>`; };
  const setHeart = (b, on) => { if (b.getAttribute('aria-pressed') === String(on)) return; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', heartAct(on)); b.innerHTML = heartIn(on, b.dataset.t); };
  EV.heart = heart;
  /* что ответил тот, кого спросили */
  const ansTxt = (k, id) => {
    const d = ansOf(k, id), x = get(k, id), w = EV.whenPrep(), at = w ? ` ${w}` : '';
    if (!d) return '';
    if (d.st === 'wait') return 'Ждём ответа';
    if (d.st === 'ask') return `${gv(x, ['Просит', 'Просит', 'Просит', 'Просят'])} доплату ${money(d.plus)}: вечер длиннее пакета`;
    if (d.st === 'ok') return `${gv(x, ['Свободен', 'Свободна', 'Свободно', 'Свободны'])}${at}`;
    return x.cap && x.cap < S.brief.guests ? `Не вмещает ${EV.guestsTxt(S.brief.guests)}` : `${gv(x, ['Занят', 'Занята', 'Занято', 'Заняты'])}${at}`;
  };
  EV.priceIn = priceIn; EV.ansTxt = ansTxt;
  /* в сумме за еду не только меню: рядом с ней коротко, что ещё внутри, иначе цена на гостя с ней не сходится */
  const costIn = (k, id) => {
    const W = k !== 'catering' ? [] : estWith(k, id).sections.find((x) => x.id === k).rows.map((r) => r.who), L = [[/апитки/, 'напитками'], [/^Торт/, 'тортом'], [/^Сбор площадки/, 'сбором площадки']].filter(([re]) => W.some((t) => re.test(t))).map((x) => x[1]), z = L.pop();
    return `${priceIn(k, id)}${z ? ` <small>с ${ty(L.length ? `${L.join(', ')} и ${z}` : z)}</small>` : ''}`;
  };
  /* свободен ли в эти дни; о кухне площадки говорим как о кейтеринге */
  EV.dayLine = (k, id) => {
    const a = EV.avail(`${k}/${id}`), x = get(k, id), t = id === 'own' ? a.t.replace(/^Свободн[аоы]/, 'Свободен').replace(/^Занят[аоы]/, 'Занят') : a.t || (!a.st && shut(k, id) ? `${gv(x, ['Занят', 'Занята', 'Занято', 'Заняты'])} ${EV.whenPrep()}` : '');
    return a.st === 'busy' && x.cap && x.cap < S.brief.guests ? [['i-users', `Не вмещает ${EV.guestsTxt(S.brief.guests)}`]] : t ? [['i-cal', t]] : [];
  };
  /* то же своей строкой прямо над кнопками: зелёная, когда дата свободна, серая, когда нет. Пока ответа нет, место под неё пустое: придёт ответ, и ряд не сдвинется */
  EV.dayTag = (k, id) => { const [d] = EV.dayLine(k, id); return d ? `<span class="dt${EV.avail(`${k}/${id}`).st === 'free' ? ' is-ok' : ''}">${icon(d[0], 20)}<span>${ty(esc(d[1])).replace(/\d+(,\s\d+)*\sи\s\d+/g, (t) => t.replace(/\s/g, '\u00A0'))}</span></span>` : ''; };
  EV.dayIn = (k, id) => EV.dayTag(k, id) || (EV.whenPrep() ? '<i class="dt"></i>' : '');
  const factsIn = (k, id) => { const d = ansOf(k, id); return `${EV.factsUl(EV.factsOf(k, get(k, id)))}${d && d.st === 'ask' ? `<p class="cd__s">${ty(esc(ansTxt(k, id)))}</p>` : ''}`; };
  /* страница варианта; у кейтеринга от площадки это её страница, сразу на разделе про еду */
  EV.wayTo = (k, id) => { const x = get(k, id); return `item/${x.own || !x.key ? `${k}/${id}` : x.key}`; };
  /* внизу карточки две кнопки: следующий шаг и «Подробнее». Спросили, ждём, свободен, выбран, занят — меняется одна и та же кнопка на том же месте.
     У всех одинаково: сначала узнают доступность, видят ответ и только потом выбирают.
     no — вариант и так не подходит: спрашивать его не о чем, остаётся скрыть */
  EV.spin = '<i class="spin spin--s" aria-hidden="true"></i>';
  const STEP = { ask: ['Узнать доступность', 'contact', 'btn--dark'], wait: ['Проверяем доступность', 'contact', 'btn--soft is-wait'], free: ['Выбрать', 'take', 'btn--dark'], done: ['Выбрано', 'take', 'btn--soft'], busy: ['Скрыть', 'hide', 'btn--soft'] };
  const stepOf = (k, id, take, no) => {
    const key = `${k}/${id}`, st = no ? 'busy' : stOf(k, id), b = st === 'free' && EV.settled(key) && (ansOf(k, id) || {}).st !== 'ask' ? 'done' : st, [t, act, cls] = STEP[b];
    return { t, h: b === 'done' ? `${icon('i-check', 18)}${t}` : b === 'wait' ? `${EV.spin}<span>${t.replace(/ .+/, '<span>$&</span>')}</span>` : t, cls, act: act === 'take' ? take : act, v: act === 'contact' ? EV.askKey(key) : key };
  };
  EV.twoBtn = (k, id, take = 'take', no) => {
    const n = esc(get(k, id).name), b = stepOf(k, id, take, no);
    return `<button class="btn ${b.cls}" type="button" data-act="${b.act}" data-v="${b.v}" aria-label="${b.t}: ${n}">${b.h}</button><button class="btn btn--soft" type="button" data-go="${EV.wayTo(k, id)}" aria-label="Подробнее: ${n}">Подробнее</button>`;
  };
  EV.setTwo = (el, k, id, take = 'take') => {
    const b = stepOf(k, id, take), n = el.firstElementChild; n.className = `btn ${b.cls}`; n.dataset.act = b.act; n.dataset.v = b.v; if (n.textContent === b.t) return;
    n.innerHTML = b.h; n.setAttribute('aria-label', `${b.t}: ${get(k, id).name}`);
  };
  /* фото листаются наведением, а нажатие достаётся самой карточке: первое ставит вариант в смету, второе открывает его страницу */
  EV.still = (h) => h.replace(/ data-act="film"| role="button"| tabindex="0"| aria-label="[^"]*"/g, '');
  const film = (k, x) => { const f = face(k, x); return EV.still(EV.film([f, ...EV.shotsOf(k, x).filter((p) => p !== f)], { t: x.name })); };
  ACT.cdGo = (el) => { if (isCut(el)) return; const [k, id] = el.dataset.v.split('/'); if (isOn(k, id) || busy(k, id)) nav(EV.wayTo(k, id)); else ACT.put(el); };
  /* o — карточка под страницей другого варианта: там нажатие сразу открывает её страницу */
  function card(k, id, o) {
    const x = get(k, id), key = `${k}/${id}`, on = isOn(k, id), no = busy(k, id);
    return `<article class="cd${on ? ' is-on' : ''}${no ? ' is-no' : ''}" ${o ? `data-go="${EV.wayTo(k, id)}"` : 'data-act="cdGo"'} data-v="${key}" data-id="${id}">
      <div class="cd__ph">${film(k, x)}${o ? '' : ring(k, x, on, no && !on)}</div>
      <div class="cd__b"><div class="cd__h"><h3><button type="button" data-go="${EV.wayTo(k, id)}">${ty(esc(x.name))}</button></h3>${x.own ? '' : heart(key)}</div>
        <div class="cd__f">${factsIn(k, id)}</div></div>
      <p class="cd__p">${costIn(k, id)}</p>
      <p class="cd__d">${EV.dayIn(k, id)}</p>
      <div class="cd__a two">${EV.twoBtn(k, id)}</div>
    </article>`;
  }
  /* та же карточка с новым ответом: меняются только слова и кнопка, сама она стоит на месте */
  const paintCard = (c) => {
    const [k, id] = c.dataset.v.split('/'), on = isOn(k, id), no = busy(k, id), r = $('.cr', c), h = $('.hrt', c); c.classList.toggle('is-on', on); c.classList.toggle('is-no', no);
    if (r) setRing(r, k, get(k, id), on, no && !on); if (h) setHeart(h, favs(k).includes(id)); // закладку могли поставить и словами в чате
    set($('.cd__f', c), factsIn(k, id)); set($('.cd__p', c), costIn(k, id)); set($('.cd__d', c), EV.dayIn(k, id)); EV.setTwo($('.cd__a', c), k, id);
  };
  EV.cardOf = card;
  EV.getOf = get;
  EV.isOnOf = isOn;
  EV.withPick = withPick;
  /* внизу страницы пункта: соседние варианты того же ряда. Пока открыт один и тот же вариант, порядок не меняется */
  const OTHER = { venue: 'Другие площадки', catering: 'Другой кейтеринг', decor: 'Другие декораторы', host: 'Другие ведущие', photo: 'Другие фотографы', video: 'Другие видеографы', music: 'Другие музыканты', coord: 'Другие координаторы', tech: 'Другие прокаты' };
  let atItem = '';
  EV.otherRow = (k, id) => {
    if (atItem !== `${k}/${id}`) { atItem = `${k}/${id}`; arrange(k); }
    const L = all(k).filter((i) => i !== id), end = moreIs(k).m === 'ask' ? '' : tile(k); if (!L.length && !end) return '';
    return `<section class="rw rw--o" data-k="${k}"><header class="rw__h"><h2>${OTHER[k] || 'Другие варианты'}</h2><div class="rw__a"><button class="btn btn--soft btn--sm" type="button" data-go="list/${k}" aria-label="Смотреть все: ${low(title(k))}">Смотреть все</button>${arrows()}</div></header><div class="rw__s fade-r" data-k="${k}">${L.map((i) => card(k, i, 1)).join('')}${end}</div></section>`;
  };

  /* ---------------- конец ряда: подобрать ещё ----------------
     есть ещё варианты — приносим; площадки кончились — смотрим рядом; больше никого — Брифик поищет по описанию */
  const WIDE = 'Москва и область';
  const nearby = () => { const b = S.brief, was = b.city, had = order('venue'); b.city = WIDE; const L = pool('venue').filter((id) => !had.includes(id) && !hid('venue', id)); b.city = was; return L; };
  const moreIs = (k) => { const m = EV.moreOf(k); if (m !== 'place') return { m }; const L = S.sentAt ? [] : nearby(); return L.length ? { m, L } : { m: 'ask' }; };
  EV.moreTxt = (k) => {
    const { m } = moreIs(k); if (m === 'more') return { t: 'Подобрать ещё', s: 'Если эти не подошли' }; if (m === 'ask') return { t: 'Напишите, что ищете', s: 'Брифик подберёт точнее' };
    return { t: 'Подобрать ещё', s: 'Если эти не подошли' };
  };
  const box = (i, t, s2) => `<span class="mr__p"><i aria-hidden="true">${icon(i, 24)}</i></span><span class="mr__t"><b>${ty(esc(t))}</b><small>${ty(esc(s2))}</small></span>`;
  const tile = (k) => { const { m } = moreIs(k), x = EV.moreTxt(k); return `<button class="mr" type="button" data-act="more" data-v="${k}">${box({ more: 'i-plus', place: 'i-plus', ask: 'i-chat' }[m], x.t, x.s)}</button>`; };

  /* ---------------- ряд ---------------- */
  let favOnly = {};
  /* в сумме за еду не только меню: называем и остальное, иначе цена на гостя с ней не сходится */
  const foodIn = (pg, e = EV.est()) => { const W = e.sections.find((x) => x.id === 'catering').rows.map((r) => r.who), L = [`Меню ${money(pg)} на гостя`, ...[[/^Обслуж/, 'обслуживание'], [/апитки/, 'напитки'], [/^Торт/, 'торт'], [/^Выезд/, 'выезд'], [/^Сбор площадки/, 'сбор площадки']].filter(([re]) => W.some((t) => re.test(t))).map((x) => x[1])]; return L.length > 1 ? `${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : L[0]; };
  EV.foodIn = foodIn;
  const arrows = () => `<span class="rw__n"><button class="icon-btn" type="button" data-act="slide" data-v="-1" aria-label="Назад">${icon('i-back')}</button><button class="icon-btn" type="button" data-act="slide" data-v="1" aria-label="Дальше">${icon('i-arrow')}</button></span>`;
  const isFavs = (k) => !!favOnly[k];
  const listOf = (k) => { const L = all(k); return isFavs(k) ? [...favs(k)].sort((a, b) => L.indexOf(a) - L.indexOf(b)) : L; };
  const canDrop = (k) => EV.canOff(k) && !dealOf(k);
  /* раздел выбран и свёрнут строкой в плашку сметы */
  const gone = (k) => !!EV.pickedIn(k);
  /* раздел, которого нет в смете: человек убрал его сам или на него не хватило бюджета */
  const offTxt = EV.offTxt = (k) => { const x = EV.slotOf(k); return x.by ? 'Вернуть' : 'Добавить'; };
  const rowSig = (k) => [listOf(k).join(','), isOff(k) ? offTxt(k) : canDrop(k) ? 0 : 2, isFavs(k) ? 1 : 0, k === 'catering' && ownV() ? ownV().id : '', isFavs(k) ? '' : Object.values(EV.moreTxt(k)).join()].join('|');
  const favSeg = (k) => { const f = favs(k).length, on = isFavs(k); return [[1, 'Закладки', f], [0, 'Все', all(k).length]].map(([v, t, n]) => `<button type="button" data-act="rowFav" data-v="${k}/${v}" aria-pressed="${on === !!v}">${t}${n ? ` <i class="num">${n}</i>` : ''}</button>`).join(''); };
  /* площадка пускает только свой кейтеринг: говорим об этом и о том, что будет, если взять другой */
  const ownNote = () => { const v = onlyV(); return v ? `${v.short} работает только со своим кейтерингом.${all('catering').length > 1 ? ' С другим сменится и площадка.' : ''}` : ''; };
  EV.ownNote = ownNote;
  function row(k) {
    if (gone(k)) return '';
    const t = title(k), off = isOff(k), sig2 = esc(rowSig(k)), L = listOf(k), fv = isFavs(k), one = k === 'catering' && !off && onlyV() && all(k).length < 2;
    const act = off || canDrop(k) ? `<button class="lnk lnk--quiet" type="button" data-act="role" data-v="${k}">${off ? `${offTxt(k)} в смету` : 'Не нужно'}</button>` : '';
    const end = fv ? (L.length ? '' : `<div class="mr mr--nil">${box('i-heart-o', 'Пока пусто', 'Нажмите на значок закладки, и вариант останется здесь. Если выбранный подрядчик откажется, спросим тех, кто в закладках.')}</div>`) : one ? '' : tile(k);
    return `<section class="rw ${TOP.includes(k) ? '' : 'rw--s'} ${off ? 'is-off' : ''}" data-k="${k}" data-s="${sig2}"><header class="rw__h"><h2>${t}</h2><div class="rw__f" role="group" aria-label="${t}: что показать">${favSeg(k)}</div><div class="rw__a">${act}<button class="btn btn--soft btn--sm" type="button" data-go="list/${k}" aria-label="Смотреть все: ${low(t)}">Смотреть все</button>${arrows()}</div></header>
      <div class="rw__s fade-r" data-k="${k}" role="radiogroup" aria-label="${t}">${L.map((id) => card(k, id)).join('')}${end}</div></section>`;
  }

  /* ---------------- верх страницы ---------------- */
  const lookTop = () => {
    const c = {}; (S.brief.look || []).forEach((i) => (LK.tags[i] || []).forEach((t) => { c[t] = (c[t] || 0) + 1; }));
    return Object.keys(c).filter((t) => LK.words[t]).sort((a, b) => c[b] - c[a]).slice(0, 3).map((t) => LK.words[t]);
  };
  EV.lookLine = () => cap(lookTop().slice(0, 2).join(', ')) || 'не выбрана';
  const short = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/[\s,.]+\S*$/, '').replace(/(?:\s+\S{1,3})+$/, '')}…` : t);
  const NEED = { venue: 'площадка', catering: 'кейтеринг', decor: 'оформление', tech: 'техника', agency: 'агентство' };
  EV.needTxt = () => { const n = S.brief.need || [], t = n.map((k) => NEED[k] || low(EV.roleName(k))); return !n.length ? (EV.have().length ? 'всё остальное' : 'всё') : t.length > 2 ? `${t.slice(0, 2).join(', ')} и ещё ${t.length - 2}` : t.join(', '); };
  /* ответы из запроса тегами: нажатие открывает правку именно этого ответа; бюджет стоит в смете */
  const ansTags = () => {
    const b = S.brief, sent = !!S.sentAt, L = [...(EV.headsTxt() ? [['guests', EV.guestsLine()]] : []), ['where', cap(EV.cityTxt()), sent], ['when', cap(EV.whenTxt())]];
    if (!sent && ['self', 'agency'].includes(b.how)) L.push(['how', cap(EV.howTxt())]);
    [b.place, EV.need('catering') && b.format, ...(b.conds || []), ...(b.wishes || [])].forEach((t) => { if (t) L.push(['wish', cap(short(t, 34))]); });
    return L.map(([k, t, fix]) => (S.past || fix ? `<span class="tg">${ty(esc(t))}</span>` : `<button class="tg" type="button" data-act="ans" data-v="${k}">${ty(esc(t))}</button>`));
  };
  const head = () => { const L = ansTags(), last = L.pop(); return `<header class="ph ph--g"><h1>${esc(P().w.your)}</h1><div class="ph__a"><button class="btn btn--soft btn--sm" type="button" data-act="share" aria-label="Поделиться">${icon('i-share', 20)}<span class="ph__l">Поделиться</span></button></div></header>
    <div class="tgs fade-r" data-drag>${L.join('')}<span class="tgs__e">${last}${S.past ? '' : `<button class="lnk lnk--quiet" type="button" data-act="brief">${icon('i-edit', 18)}Изменить</button>`}</span></div>`; };
  EV.head = head;
  ACT.ans = (el) => EV.editBrief(el.dataset.v, 'project');

  /* ---------------- смета: сумма, сколько остаётся и из чего складывается ----------------
     у раздела всегда свой оттенок, у каждого своего расхода тоже: платье, кольца и дорога стоят отдельными частями;
     нулевые части тоже в разметке, поэтому полоса перетекает, а не мигает */
  const PARTS = { venue: 'Площадка', catering: 'Кейтеринг', team: 'Команда', concept: 'Оформление', tech: 'Техника', agency: 'Агентство' };
  const partNm = (p) => PARTS[p] || (EV.ownParts().find((x) => x.p === p) || { t: '' }).t;
  /* все части по порядку, свои расходы в конце */
  const partSum = (e) => { const at = Object.fromEntries(e.sections.map((x) => [x.id, x.sum])); return Object.fromEntries([...Object.keys(PARTS).map((p) => [p, at[p] || 0]), ...EV.ownParts().map((x) => [x.p, x.sum])]); };
  const partsOn = (o) => Object.keys(o).filter((p) => o[p]);
  /* z — части нет, a и b — первая и последняя: у них скруглён внешний край */
  const endOf = (o, p) => { const L = partsOn(o); return !o[p] ? 'z' : `${L[0] === p ? 'a' : ''}${L[L.length - 1] === p ? 'b' : ''}`; };
  const capKey = (e) => String(e.budget || '');
  const askSum = (t, l) => (S.past ? t : `<button class="sm__e num" type="button" data-act="ans" data-v="budget" aria-label="${l}">${t}</button>`);
  const capTxt = (e) => {
    if (!e.budget) return S.past ? 'по смете' : `предварительно, ${askSum('бюджет не указан', 'Указать бюджет')}`;
    const b = money(e.budget); return `из ${askSum(b, `Изменить бюджет: ${b}`)}`;
  };
  /* на всё сразу бюджета не хватило: что вошло и что можно добавить */
  EV.partLine = () => {
    const out = EV.waits(), on = EV.asked().filter((k) => EV.inSum(k)); if (!out.length || !on.length || S.sentAt || S.past) return '';
    const few = out.length < 3, rest = few ? EV.partsTxt(out, 2) : 'остальное';
    return `${on.length < 4 ? `${EV.partsGv(on, ['Вошёл', 'Вошла', 'Вошли'])} ${EV.partsTxt(on)}, ${rest}` : few ? cap(rest) : 'Вошло главное, остальное'} можно добавить ниже`;
  };
  const partP = () => { const t = EV.partLine(); return t ? `<p class="sm__p">${ty(t)}</p>` : ''; };
  const lvl = (id) => `до ${mln(EV.levelSum(id)).replace(/\s*₽/, '')}`;
  const levels = () => `<div class="lv" role="radiogroup" aria-label="Уровень">${EV.LEVELS.map(([id, t]) => `<button type="button" role="radio" aria-checked="${S.level === id}" data-act="level" data-v="${id}"><span>${t}</span><small>${lvl(id)}</small></button>`).join('')}</div>`;
  /* в части выбраны все: у подписи галочка */
  const capOf = (p) => { const nm = ty(esc(partNm(p))); return partDone(p) ? `${nm}${icon('i-check', 16)}<i class="sr">, выбрано</i>` : nm; };
  /* подпись стоит у левого края своей части: первая сверху, вторая снизу и дальше через одну. Часть не уже половины своей подписи и половины предыдущей,
     поэтому подписи через одну не налезают. Последняя подпись, если часть уже неё, встаёт к правому краю полосы (gallery.css); место для неё делят три последние части.
     Длинное название обрезано по 160 */
  const capW = (o, p) => (p ? Math.min(160, Math.max(partNm(p).length * 8.2 + (partDone(p) ? 21 : 0), money(o[p]).length * 10)) : 0);
  const seat = (o, p) => {
    const L = partsOn(o), i = L.indexOf(p), m = L.length - 1, n = Object.keys(o).filter((x) => !PARTS[x]).indexOf(p);
    const w = i < 0 ? 0 : Math.ceil(Math.max(60, capW(o, p) / 2 + 6, capW(o, L[i - 1]) / 2 + 6, m > 1 && i > m - 3 ? (capW(o, L[m - 2]) + capW(o, L[m]) + 12) / 3 : 0));
    return { e: endOf(o, p), s: i % 2 ? 'b' : 't', n: n < 0 ? '' : n % 6, css: `flex-grow:${(o[p] || 0) / 1000}${w ? `;--w:${w / 16}rem` : ''}` };
  };
  const seatAt = (x) => `data-e="${x.e}" data-s="${x.s}"${x.n === '' ? '' : ` data-n="${x.n}"`} style="${x.css}"`;
  const partI = (p, at) => `<i data-p="${p}" data-act="part" data-v="${p}" ${at}></i>`;
  const partB = (p, at, n) => `<button type="button" data-p="${p}" data-act="part" data-v="${p}" ${at}><i class="sm__cap"><span>${capOf(p)}</span><b class="num" data-n="${n}">${money(n)}</b></i></button>`;
  const sumBar = (o) => {
    const L = Object.keys(o).map((p) => [p, seatAt(seat(o, p))]);
    return `<div class="sm__v"><div class="sm__b" aria-hidden="true">${L.map(([p, at]) => partI(p, at)).join('')}</div>
      <div class="sm__k">${L.map(([p, at]) => partB(p, at, o[p])).join('')}</div></div>`;
  };
  /* новый расход: сначала пустая часть на своём месте, потом она вырастает; убранный сжимается и уходит из разметки */
  const partsIn = (sm, o) => {
    const L = Object.keys(o), at = (box, p) => $(`${box} [data-p="${p}"]`, sm), add = L.filter((p) => !at('.sm__b', p));
    add.reverse().forEach((p) => { const next = L[L.indexOf(p) + 1], z = seatAt(seat({ ...o, [p]: 0 }, p)); [['.sm__b', partI(p, z)], ['.sm__k', partB(p, z, 0)]].forEach(([box, h]) => { const t = next && at(box, next); if (t) t.insertAdjacentHTML('beforebegin', h); else $(box, sm).insertAdjacentHTML('beforeend', h); }); });
    if (add.length) void sm.offsetWidth;
    $$('.sm__v [data-p]', sm).filter((n) => !(n.dataset.p in o)).forEach((n) => { n.dataset.e = 'z'; n.style.cssText = 'flex-grow:0'; setTimeout(() => { if (n.dataset.e === 'z') n.remove(); }, 700); });
  };
  const addB = () => (EV.late() ? '' : '<button class="btn btn--white sm__g" type="button" data-act="ownNew">Добавить расходы</button>');

  /* ---------------- выбранные ----------------
     заказчик остановился на подрядчике: раздел уходит из рядов и стоит строкой здесь, порядок тот же, что у рядов */
  const partOf = (k) => (k.startsWith('own-') ? k : { venue: k, catering: k, decor: 'concept', tech: k, agency: k }[k] || 'team');
  const inPlay = () => ['venue', 'catering', 'decor', ...EV.roles().map((r) => r.id), 'tech'].filter((k) => EV.inSum(k) && EV.slot(k));
  /* площадка пускает только свой кейтеринг: он выбран вместе с ней */
  EV.pickedIn = (k) => EV.settledIn(k) || (k === 'catering' && onlyV() && EV.settledIn('venue') ? 'own' : '');
  const picked = () => inPlay().filter((k) => EV.pickedIn(k));
  const partDone = (p) => { if (p === 'agency') return !!EV.agNow() && !EV.late(); const L = EV.late() ? [] : inPlay().filter((k) => partOf(k) === p); return !!L.length && L.every((k) => EV.pickedIn(k)); };
  EV.pickedTxt = () => { const n = picked().length, m = inPlay().length; return !n || EV.late() ? '' : m > 1 ? `Выбрано ${n} из ${m}` : 'Выбрано'; };
  const pickSum = (k, e) => { const x = e.sections.find((y) => y.id === partOf(k)) || { sum: 0, rows: [] }; return TOP.includes(k) ? x.sum : x.rows.filter((r) => !r.off && r.role === k).reduce((n, r) => n + r.sum, 0); };
  const pickLi = (k, e) => {
    /* просит доплату или занят: карточки его на странице уже нет, поэтому говорим здесь и ведём в переписку */
    const id = EV.pickedIn(k), x = get(k, id), sec = EV.roleOf({ id: k, name: title(k) }, x), a = EV.answerIn(k), hot = a && a.hot ? a.t : '', to = hot ? `messages/${EV.vendorOf(k).key}` : EV.wayTo(k, id);
    return `<li data-k="${k}" data-q="${partOf(k)}"><button class="sm__i" type="button" data-go="${to}" aria-label="${esc(`${sec}: ${x.name}${hot ? `, ${hot}` : ''}`)}">${pic(x.photo || face(k, x), 's')}<span><b>${ty(esc(x.name))}</b><small>${esc(sec)}${hot ? `<i>${ty(hot)}</i>` : ''}</small></span></button><span class="sm__r"><b class="num">${money(pickSum(k, e))}</b>${S.past ? '' : `<button class="lnk lnk--quiet" type="button" data-act="unpick" data-v="${k}" aria-label="Изменить: ${low(sec)}">Изменить</button>`}</span></li>`;
  };
  /* агентство ведёт остальных, поэтому стоит первым */
  const agLi = (x, e) => `<li data-k="agency" data-q="agency"><button class="sm__i" type="button" data-go="agency/${x.id}" aria-label="${esc(`Агентство: ${x.name}`)}">${pic((casesOf(x)[0] || { ph: [x.cover] }).ph[0], 's')}<span><b>${ty(esc(x.name))}</b><small>Агентство</small></span></button><span class="sm__r"><b class="num">${money((e.sections.find((y) => y.id === 'agency') || { sum: 0 }).sum)}</b>${S.past ? '' : '<button class="lnk lnk--quiet" type="button" data-act="unpick" data-v="agency" aria-label="Изменить: агентство">Изменить</button>'}</span></li>`;
  /* в день мероприятия и после него подрядчики стоят списком под плашкой, второй раз их не показываем */
  const pickBox = (e) => {
    if (EV.late()) return ''; const L = picked(), x = EV.agNow(), own = EV.ownLi(); if (!x && !L.length && !own) return '';
    /* выбраны все или всех ведёт агентство: дальше договоры, они в «Плане» */
    const go = (x || L.length === inPlay().length) && !S.past ? `<button class="btn btn--dark" type="button" data-go="plan">${EV.dealsDone() ? 'Открыть план' : x || L.length === 1 ? 'Перейти к договору' : 'Перейти к договорам'}</button>` : '';
    return `<div>${x || L.length ? `<header class="sm__o"><h2 class="sm__h">${x ? 'Выбрано' : EV.pickedTxt()}</h2>${go}</header>` : ''}<ul class="sm__l">${x ? agLi(x, e) : ''}${L.map((k) => pickLi(k, e)).join('')}${own}</ul></div>`;
  };
  /* новая строка проступает, плашка под неё вырастает; соседние сдвигаются вниз, а кто перешёл в другую колонку, проступает там же, не проезжая по чужим строкам;
     если страницу за это время перерисовали, движение идёт дальше с того же места */
  let stood = null, mv = null;
  (EV.resets = EV.resets || []).push(() => { stood = null; mv = null; });
  const moving = () => {
    const L = [...(EV.agNow() ? ['agency'] : []), ...picked(), ...EV.ownList().map((x) => `own-${x.id}`)], box = $('.sm__c', pg), add = stood ? L.filter((k) => !stood.includes(k)) : []; stood = L; if (reduced) return;
    if (add.length) mv = { t: performance.now(), add, h: box && box.offsetHeight, hd: !(box && $('.sm__h', box)), at: Object.fromEntries($$('.sm__l li', pg).map((x) => [x.dataset.k, [x.offsetLeft, x.offsetTop]])) };
    if (mv) requestAnimationFrame(play);
  };
  function play() {
    const box = $('.sm__c', pg), t = mv ? performance.now() - mv.t : 1e4; if (!box || t > 640) { mv = null; return; }
    const r = box.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    const go = (el, K, delay = 0) => { const a = el.animate(K, { duration: 440, delay, easing: 'cubic-bezier(.22, .8, .24, 1)', fill: 'backwards' }); a.currentTime = t; return a; }, soft = (y) => [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }];
    if (typeof mv.h === 'number') { box.style.overflow = 'clip'; go(box, [{ height: `${mv.h}px` }, { height: `${box.offsetHeight}px` }]).onfinish = () => { box.style.overflow = ''; }; }
    if (mv.hd) $$('.sm__h', box).forEach((h) => go(h, soft(8), 100));
    $$('li', box).forEach((li) => {
      const w = mv.at[li.dataset.k], y = w && w[1] - li.offsetTop; if (mv.add.includes(li.dataset.k)) go(li, soft(10), 140);
      else if (w && w[0] !== li.offsetLeft) go(li, soft(0), 60); else if (y) go(li, [{ transform: `translateY(${y}px)` }, { transform: 'none' }]);
    });
    Object.keys(PARTS).filter((p) => partDone(p) && mv.add.some((k) => partOf(k) === p)).forEach((p) => { const c = $(`.sm__k [data-p="${p}"] svg`, pg); if (c) go(c, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], 140); });
  }
  /* «Изменить» возвращает раздел в ряды и прокручивает к нему; кейтеринг площадки возвращается вместе с ней */
  ACT.unpick = (el) => {
    if (el.dataset.v === 'agency') { $('#toasts').innerHTML = ''; EV.unsettle('agency'); EV.drawTabs(); EV.redraw(); EV.toRow('agency'); return; }
    const k = el.dataset.v, L = k === 'catering' && onlyV() ? ['catering', 'venue'] : k === 'venue' && EV.pickedIn('catering') === 'own' ? ['venue', 'catering'] : [k];
    $('#toasts').innerHTML = ''; L.forEach((x) => EV.unsettle(x)); EV.redraw(); EV.toRow(k); const r = $(`.rw[data-k="${k}"] .cr`, pg); if (r) r.focus({ preventScroll: true });
  };
  /* бюджет, уровень или запрос поменялись: выбранные остаются в смете, пока подходят, а остальное подбирается вокруг них */
  const refit = EV.refit; EV.refit = () => {
    const C = S.b ? Object.entries(S.chosen || {}).filter(([k]) => EV.chosenIn(k)) : [], u = S.undo; C.forEach(([k]) => { EV.slot(k).by = 1; });
    const out = refit(); C.forEach(([k, id]) => { if (!EV.chosenIn(k) && EV.asked().includes(k) && !EV.isGone(hidKey(k, id)) && !EV.isGone(EV.askKey(`${k}/${id}`)) && !EV.cantPut(k, get(k, id))) EV.choose(`${k}/${id}`, true); });
    /* выбранные и без остальных дороже бюджета: рядом с ними ничего не ставим */
    if (C.length && EV.est().left < 0) EV.asked().filter((k) => EV.inSum(k) && !EV.chosenIn(k)).forEach((k) => { if (k === 'venue') EV.dropVenue(); else EV.slot(k).off = true; S.b.part = [...new Set([...(S.b.part || []), k])]; });
    S.undo = u; return out;
  };

  /* одна и та же до и после отправки заявок */
  const smeta = (e) => {
    const o = partSum(e); moving();
    return `<section class="sm" data-m="${e.budget ? 'b' : 'l'}" aria-label="Смета"><div class="sm__t"><div class="sm__n"><b class="num" id="sum">${money(e.total)}</b><p id="sumT" data-k="${capKey(e)}">${capTxt(e)}</p>${partP()}</div>${addB()}</div>${e.budget || S.sentAt || S.past ? '' : levels()}
      ${sumBar(o)}<div class="sm__c">${pickBox(e)}</div></section>`;
  };
  const rollTo = (el, n) => { const was = +el.dataset.n; if (was === n) return; el.dataset.n = n; EV.roll(el, was, n); };
  function paintSum(e) {
    const sm = $('.sm', pg), o = partSum(e), t = $('#sumT');
    if (t.dataset.k !== capKey(e)) { t.dataset.k = capKey(e); t.innerHTML = capTxt(e); }
    const pl = $('.sm__p', sm), pt = partP(); if (!pl) t.insertAdjacentHTML('afterend', pt); else if (pl.outerHTML !== pt) pl.outerHTML = pt;
    partsIn(sm, o);
    Object.keys(o).forEach((p) => { const x = seat(o, p), b = $(`.sm__k [data-p="${p}"]`, sm); $$(`[data-p="${p}"]`, sm).forEach((n) => { n.dataset.e = x.e; n.dataset.s = x.s; if (x.n !== '') n.dataset.n = x.n; n.style.cssText = x.css; }); set($('span', b), capOf(p)); rollTo($('b', b), o[p]); });
    /* строки, в которых ничего не поменялось, остаются на месте вместе с фото */
    moving(); const box = $('.sm__c', sm), t2 = document.createElement('div'); t2.innerHTML = pickBox(e);
    if (t2.innerHTML !== box.innerHTML) { $$('li', t2).forEach((li) => { const was = $(`li[data-k="${li.dataset.k}"]`, box); if (was && was.outerHTML === li.outerHTML) li.replaceWith(was); }); box.replaceChildren(...t2.childNodes); }
    $$('.lv button', sm).forEach((b) => { b.setAttribute('aria-checked', b.dataset.v === S.level); $('small', b).textContent = lvl(b.dataset.v); });
  }
  /* раздел под курсором: остальные гаснут и в полосе, и в подписях */
  let litT = 0, litP = '';
  const lit = (p) => { clearTimeout(litT); litP = p; $$('.sm [data-p], .sm [data-q]', pg).forEach((x) => x.classList.toggle('is-dim', !!p && (x.dataset.p || x.dataset.q) !== p)); };
  /* только когда мышь правда двинулась: после входа она стоит там же, где была кнопка, и полоса не должна открываться погасшей */
  const over = (ev) => { if (!ev.movementX && !ev.movementY) return; const x = ev.pointerType !== 'touch' && ev.target.closest && ev.target.closest('.sm [data-p]'), p = x ? x.dataset.p : ''; if (p !== litP) lit(p); };
  pg.addEventListener('pointermove', over); pg.addEventListener('pointerleave', () => lit(''));
  pg.addEventListener('focusin', (ev) => { const x = ev.target.closest('.sm__k [data-p]'); if (x && x.matches(':focus-visible')) lit(x.dataset.p); }); pg.addEventListener('focusout', (ev) => { if (ev.target.closest('.sm__k')) lit(''); });
  /* подпись ведёт к своему ряду, а если в части все выбраны, к их строкам; на телефоне касание полосы сначала показывает, что это за раздел */
  ACT.part = (el) => {
    const p = el.dataset.v, sm = el.closest('.sm');
    if (el.closest('.sm__b') && matchMedia('(hover: none)').matches) { lit(p); litT = setTimeout(() => lit(''), 2600); return; }
    if (!PARTS[p]) { EV.ownOpen(p.slice(4)); return; }
    if (p === 'agency') { EV.nav(`agency/${EV.agNow().id}`); return; }
    const r = $$('.rws > [data-k]', pg).find((x) => partOf(x.dataset.k) === p && !x.classList.contains('is-off')); if (r) { EV.toRow(r.dataset.k); return; }
    lit(p); litT = setTimeout(() => lit(''), 1800);
  };

  /* ---------------- агентства: сразу с их мероприятиями ---------------- */
  /* первыми стоят кейсы, где есть что полистать: от семи фото. Среди них раньше те, что ближе к выбранной эстетике; подходят почти одинаково — впереди самая сильная обложка (best).
     Дальше чем больше фото, тем раньше. Номер кейса от места в ряду не зависит: по нему открывается страница и лежат фото */
  const rich = (c) => c.ph.length >= 7, near = (c) => Math.round(c.l * 5);
  const casesOf = (a) => (LK.cases[a.id] || []).map((c, n) => ({ ...c, n, l: EV.hasLook() ? EV.lookOf(c.tagged || c.ph) : 0 }))
    .sort((p, q) => rich(q) - rich(p) || (rich(p) ? near(q) - near(p) || !!q.best - !!p.best : 0) || q.ph.length - p.ph.length || p.n - q.n);
  EV.casesOf = casesOf;
  EV.caseAt = (n) => { const at = window.EVD.agencies.at[n]; return at ? ` style="--at:${at}"` : ''; };
  /* фото листаются наведением, как в рядах, но нажатие открывает кейс */
  EV.caseCard = (a, c) => {
    const go = `data-act="agCase" data-v="${a.id}/${c.n}"`;
    return `<figure class="cs"${EV.caseAt(c.ph[0])} ${go}>${EV.film(c.ph, { t: c.t, sz: 'l', cls: 'cs__p' }).replace('data-act="film"', go).replace(/aria-label="[^"]*"/, `aria-label="${esc(c.t)}: открыть"`).replace('<img ', '<img loading="lazy" ')}<figcaption><b>${esc(c.t)}</b><span>${ty(esc([c.where, c.g, c.sum].join(', ')))}</span></figcaption></figure>`;
  };
  ACT.agCase = (el) => { if (!isCut(el)) nav(`agency/${el.dataset.v.replace('/', '/case/')}`); };
  /* чем агентство известно и на связи ли сейчас; на его странице статус стоит у человека, с которым переписываются */
  EV.agFacts = (a, live = true) => `<p class="agf"><span>${icon('i-star', 18)}${EV.mark(a.rating)}</span><span>${ty(`${a.count} ${a.countW} с ${a.since} года`)}</span>${live ? EV.liveTag(a) : ''}</p>`;

  const agSum = (a) => `<b class="num">${money(EV.agencySum(a))}</b> <span>${ty(`${EV.waits().length ? 'смета сейчас и' : 'вместе с'} ${a.fee}% агентства`)}</span>`;
  /* кто сразу выбрал агентство, того не спрашиваем, хочет ли он заниматься этим сам */
  const agHead = () => { const w = P().w; return `<h2>${EV.howOf() === 'agency' ? ty(`Агентства для ${w.g === 'f' ? 'вашей' : 'вашего'} ${w.gen}`) : `${ty('Не хотите заниматься этим сами?')}<br>${ty('Доверьте всё агентству')}`}</h2>`; };
  /* вернулись из кейса: ряд стоит там, где его оставили */
  const rowAt = {};
  addEventListener('scroll', (ev) => { const x = ev.target; if (x.matches && x.matches('.ag .rw__s')) rowAt[x.dataset.k] = x.scrollLeft; }, true);
  /* ответило на смету или вы уже созвонились: выбрать можно прямо здесь */
  const agBtns = (x) => { const can = EV.agCan(x.id), b = (cls, to, w) => `<button class="btn btn--${cls}" type="button" ${to} aria-label="${w}: ${esc(x.name)}">${w}</button>`; return (can ? b('dark', `data-act="agTake" data-v="${x.id}"`, 'Выбрать') : '') + b(can ? 'soft' : 'dark', `data-go="agency/${x.id}"`, 'Подробнее'); };
  const agLive = () => { if (EV.cur() === 'project') $$('.ag__b', pg).forEach((x) => set(x, agBtns(EV.agency(x.dataset.a)))); };
  ['ev:talk', 'ev:touch'].forEach((w) => document.addEventListener(w, agLive));
  function agencies() {
    const A = EV.agencyList(), L = A.filter((a) => !EV.hidden(`agency/${a.id}`)); if (!A.length || !EV.agencyOn() || EV.agNow()) return '';
    queueMicrotask(() => $$('.ag .rw__s', pg).forEach((x) => { x.scrollLeft = rowAt[x.dataset.k] || 0; }));
    return `<section class="ags" id="ags"><header>${agHead()}</header>
      ${L.map((a) => `<article class="rw ag" data-k="ag-${a.id}"><header class="ag__h"><div class="ag__i"><h3>${esc(a.name)}</h3><p>${ty(esc(a.line))}</p>${EV.agFacts(a)}</div><p class="ag__s" data-a="${a.id}">${agSum(a)}</p><div class="ag__b" data-a="${a.id}">${agBtns(a)}</div>${arrows()}</header>
        <div class="rw__s fade-r" data-k="ag-${a.id}">${casesOf(a).map((c) => EV.caseCard(a, c)).join('')}</div></article>`).join('')}${L.length < A.length ? `<button class="ags__u" type="button" data-act="agBack">${icon('i-undo', 20)}Скрыто ${A.length - L.length}, вернуть</button>` : ''}</section>`;
  }

  /* ---------------- вся страница и точечные обновления ---------------- */
  let shown = null, headWas = '', keysWas = '', io = null;
  const root = document.documentElement, headH = () => EV.lenOf('--ch');
  /* низ экрана на телефоне. Число сметы видно: поле к Брифику. Ушло за верх: тонкая полоска с суммой, нажатие возвращает к плашке */
  const bar = (e) => {
    const b = $('#mbSum'); if (!root.classList.contains('sum-up') || EV.late()) { if (b) EV.bar(); return; }
    if (b) rollTo($('b', b), e.total); else EV.bar2(`<button class="mb__s" id="mbSum" type="button" data-act="toSum"><span>Смета</span><b class="num" data-n="${e.total}">${money(e.total)}</b></button>`);
  };
  const up = (on) => { root.classList.toggle('sum-up', on); bar(EV.est()); };
  function watch() {
    if (io) io.disconnect(); const el = $('#sum', pg); if (!el) { up(false); return; }
    const ch = headH();
    io = new IntersectionObserver((L) => { const x = L[L.length - 1]; if (el.isConnected && EV.cur() === 'project') up(x.intersectionRatio < .5 && x.boundingClientRect.top < ch); }, { rootMargin: `-${ch}px 0px 0px`, threshold: [0, .5] });
    io.observe(el);
  }
  /* из чего собрана страница: ряды и выбранное агентство. Сменилось что-то одно — собираем заново */
  const frame = () => `${keys().join()}|${(EV.agNow() || {}).id || ''}`;
  function render() {
    const keep = {}; $$('.rws .rw__s, .ags .rw__s', pg).forEach((s) => { keep[s.dataset.k] = s.scrollLeft; });
    const e = EV.est(); headWas = head(); keysWas = frame();
    EV.page(`<div class="gv__h">${headWas}</div>${smeta(e)}${EV.howOf() === 'agency' ? agencies() : ''}<div class="rws">${keys().map((k) => row(k)).join('')}</div>${EV.howOf() === 'agency' ? '' : agencies()}`, 'pg--g');
    $$('.rw__s', pg).forEach((s) => { const k = s.dataset.k, w = XS[k], x = keep[k] !== undefined ? keep[k] : w && w.o === idsOf(s) ? w.x : 0; if (x) s.scrollLeft = x; }); wire(); bar(e); watch(); EV.drawSum();
  }
  /* браузер отдаёт разметку в своём виде, поэтому сравниваем с нею же: иначе одинаковое перерисуется */
  const same = document.createElement('div');
  const set = (el, h) => { if (!el || el.__h === h) return; same.innerHTML = h; if (same.innerHTML !== el.innerHTML) el.innerHTML = h; el.__h = h; };
  const swap = (el, h) => { const t = document.createElement('div'), s = $('.rw__s', el), x = s ? s.scrollLeft : 0; t.innerHTML = h; const n = t.firstElementChild; el.replaceWith(n); const q = $('.rw__s', n); if (q) q.scrollLeft = x; return n; };
  const rowOf = (k) => $(`.rws > .rw[data-k="${k}"]:not(.is-out)`, pg);
  function paintRow(k) {
    const el = rowOf(k); if (el.dataset.s !== rowSig(k)) { swap(el, row(k)); return; }
    $$('.cd', el).forEach(paintCard);
    set($('.rw__f', el), favSeg(k));
  }
  /* раздел выбрали: ряд складывается, остальные поднимаются на его место */
  const fold = (el) => {
    const h = el.offsetHeight, gap = parseFloat(getComputedStyle(el.parentElement).rowGap) || 0; el.classList.add('is-out'); el.inert = true; if (reduced) { el.remove(); return; }
    el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    el.animate([{ height: `${h}px`, marginBottom: 0 }, { height: 0, marginBottom: `${-gap}px` }], { duration: 440, easing: 'cubic-bezier(.22, .8, .24, 1)', fill: 'forwards' }).onfinish = () => el.remove();
  };
  /* раздел вернули: ряд встаёт на своё место */
  const unfold = (k) => {
    const K = keys(), t = document.createElement('div'); arrange(k); t.innerHTML = row(k); const n = t.firstElementChild; $('.rw__s', n).classList.add('is-in');
    $('.rws', pg).insertBefore(n, K.slice(K.indexOf(k) + 1).map(rowOf).find(Boolean) || null);
  };
  function paint() {
    const e = EV.est(), h = head(), sm = $('.sm', pg);
    if (keysWas !== frame() || sm.dataset.m !== (e.budget ? 'b' : 'l')) { render(); return; }
    /* плашка сметы уже за верхом экрана: что бы в ней ни менялось, то, на что смотрят, стоит на месте */
    const top = (x) => x.getBoundingClientRect().top, eye = sm.getBoundingClientRect().bottom <= 0 && $$('.rws > :not(.is-out), .ags', pg).find((x) => x.getBoundingClientRect().bottom > headH() + 40), eyeK = eye && eye.dataset.k, was = eye && top(eye);
    if (h !== headWas) { headWas = h; $('.gv__h', pg).innerHTML = h; }
    paintSum(e); const out = [];
    keys().forEach((k) => { const el = rowOf(k); if (gone(k)) { if (el) out.push(el); } else if (el) paintRow(k); else unfold(k); });
    $$('.ag__s', pg).forEach((x) => set(x, agSum(EV.agency(x.dataset.a)))); agLive();
    wire(); bar(e); EV.drawSum();
    const now = eye && (eyeK ? $(`.rws > [data-k="${eyeK}"]:not(.is-out)`, pg) : $('.ags', pg)); if (now && Math.abs(top(now) - was) > 1) scrollBy({ top: top(now) - was, behavior: 'instant' });
    if (!out.length) return;
    const up2 = top(out[0]) - headH() - 28, foc = out.some((r) => r.contains(document.activeElement)), nx = out[out.length - 1].nextElementSibling; out.forEach(fold);
    if (up2 < 0) scrollBy({ top: up2, behavior: reduced ? 'auto' : 'smooth' });
    if (foc) { const f = $('.cd button', nx || pg); if (f) f.focus({ preventScroll: true }); }
  }
  /* ушли на страницу варианта и вернулись: ряд прокручен там же, если карточки в нём стоят в том же порядке */
  const idsOf = (s) => [...s.children].map((c) => c.dataset.id).join();
  /* стрелки гаснут на краях ряда */
  const edge = (s) => { if (s.closest('.rws, .ags')) XS[s.dataset.k] = { x: s.scrollLeft, o: idsOf(s) }; const r = s.closest('.rw'), [a, b] = $$('.rw__n button', r); if (!a) return; const max = s.scrollWidth - s.clientWidth; a.disabled = s.scrollLeft < 8; b.disabled = s.scrollLeft > max - 8; a.parentElement.hidden = max < 8; };
  EV.wireRows = () => wire();
  /* показать на общей странице ряд пункта или агентства */
  EV.toRow = (k) => setTimeout(() => { const s = k === 'agency' ? $('#ags') : gone(k) ? $('.sm', pg) : $(`.rws > [data-k="${k}"]:not(.is-out)`, pg); if (s) scrollTo({ top: s.getBoundingClientRect().top + scrollY - headH() - 28 * EV.scale(), behavior: reduced ? 'auto' : 'smooth' }); }, 80);
  /* у края окна от соседней карточки видно только фото: текст появится, когда она встанет в кадр целиком. Кейс большой, ему хватает половины */
  const cutter = (s) => { const ag = s.closest('.ag'), w = new IntersectionObserver((L) => L.forEach((x) => x.target.classList.toggle('is-cut', x.intersectionRatio < (innerWidth <= 760 ? .55 : ag ? .5 : .97))), { root: s, threshold: [0, .5, .55, .97] }); [...s.children].forEach((c) => w.observe(c)); return w; };
  function wire() { $$('.rw__s', pg).forEach((s) => { if (!s.__w) { s.__w = 1; s.addEventListener('scroll', () => edge(s), { passive: true }); if (s.children.length > 1) cutter(s); } edge(s); }); }
  let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { $$('.rw__s', pg).forEach(edge); if ($('.sm', pg)) watch(); }, 80); });
  /* поставить карточку в начало ряда */
  const padOf = (s) => parseFloat(getComputedStyle(s).scrollPaddingLeft) || 0;
  const toCard = (s, c) => { if (c) s.scrollBy({ left: c.getBoundingClientRect().left - s.getBoundingClientRect().left - padOf(s), behavior: reduced ? 'auto' : 'smooth' }); };
  const isCut = (el) => { const c = el.closest('.is-cut'); if (c) toCard(c.parentElement, c); return !!c; };
  /* вариант сменился сам, вслед за другим разделом: показываем его, если он за краем ряда */
  const onView = (k) => { const c = $(`.rw[data-k="${k}"]:not(.is-out) .cd.is-on`, pg); if (!c) return; const s = c.parentElement, a = c.getBoundingClientRect(), b = s.getBoundingClientRect(); if (a.left < b.left - 1 || a.right > b.right + 1) toCard(s, c); };
  ACT.slide = (el) => { const s = $('.rw__s', el.closest('.rw')), w = s.firstElementChild.offsetWidth + 20; s.scrollBy({ left: +el.dataset.v * w * Math.max(1, Math.floor((s.clientWidth - padOf(s)) / w)), behavior: reduced ? 'auto' : 'smooth' }); };

  /* «← Ваша свадьба» возвращает туда, откуда ушли: ряд стоит на том же месте экрана. Раздел за это время выбрали, и ряда нет: открываем сверху, там его строка */
  let from0 = null, home = false; const UP = '.back[data-go="project"], .back[data-v="project"]';
  document.addEventListener('click', (e) => {
    const go = e.target.closest(`[data-go], ${UP}`), r = e.target.closest('.rws > [data-k], #ags'); if (!go && !r) return;
    if (EV.cur() === 'project') from0 = r && { k: r.dataset.k || 'agency', top: r.getBoundingClientRect().top }; else if (go) home = go.matches(UP);
  }, true);
  const goHome = () => {
    const l = from0, up = home; from0 = null; home = false; if (!l) return;
    requestAnimationFrame(() => { const ag = l.k === 'agency', r = ag ? $('#ags') : rowOf(l.k); if (ag ? !r : gone(l.k)) scrollTo({ top: 0, behavior: 'instant' }); else if (r && up) scrollBy({ top: r.getBoundingClientRect().top - l.top, behavior: 'instant' }); });
  };

  VIEWS.project = () => { goHome(); if (EV.late()) { EV.sentPage(); watch(); return; } if (!$('.rws', pg)) keys().forEach(arrange); render(); const t = EV.total(), was = EV.rollFrom; EV.rollFrom = null; if (was && was !== t) EV.roll($('#sum'), was, t); shown = t; };
  EV.redraw = ({ from } = {}) => {
    const v = EV.cur();
    if (v !== 'project') { if (VIEWS[v]) VIEWS[v](EV.args()); EV.persist(); return; }
    if (EV.late()) { EV.sentPage(); EV.persist(); return; }
    if ($('.sm', pg) && $('.rws', pg)) EV.keepFocus(paint); else render();
    const t = EV.total(), was = from !== undefined && from !== null ? from : shown, el = $('#sum'); shown = t;
    if (el) { if (was && was !== t) EV.roll(el, was, t); else el.textContent = money(t); }
    EV.freshChips(); EV.persist();
  };

  /* заявки ушли: остаются те же ряды, ответы видны на карточках. В день мероприятия и после него страница другая, верх у неё тот же */
  const sentPage = EV.sentPage;
  EV.sentPage = (ids) => { if (!EV.late()) { EV.redraw(); return; } const was = EV.mnyHTML; EV.mnyHTML = (e) => smeta(e || EV.est()); try { sentPage(ids); } finally { EV.mnyHTML = was; } EV.drawSum(); };
  /* под страницей варианта обновляются те же карточки; кого-то скрыли или вернули — ряд собирается заново */
  const paintOther = () => {
    const o = $('.rw--o', pg), k = o && o.dataset.k, id = EV.args()[1]; if (!o) return;
    if ($$('.cd', o).map((c) => c.dataset.id).join() === all(k).filter((i) => i !== id).join()) { $$('.cd', o).forEach(paintCard); return; }
    const h = EV.otherRow(k, id); if (h) { swap(o, h); wire(); } else o.remove();
  };
  /* позвонили, написали или пришёл ответ: меняются слова и кнопка на той же карточке */
  let soonT = 0;
  const soon = () => { clearTimeout(soonT); soonT = setTimeout(() => { if (EV.cur() === 'item') paintOther(); else if (EV.cur() === 'project' && !EV.late() && $('.rws', pg)) EV.keepFocus(paint); }, 60); };
  ['ev:touch', 'ev:talk', 'ev:avail'].forEach((t) => document.addEventListener(t, soon));
  /* новое мероприятие начинает с чистых рядов */
  (EV.resets = EV.resets || []).push(() => { ord = {}; sig = ''; FM = {}; LM = {}; SW = { key: '' }; favOnly = {}; XS = {}; shown = null; headWas = ''; Object.keys(rowAt).forEach((k) => delete rowAt[k]); });

  /* ---------------- действия ---------------- */
  /* клик по карточке ставит вариант в смету; ничего не бронируется, поэтому без вопросов */
  EV.put = (key) => {
    const [k, id] = key.split('/'), from = EV.total(), was = cook(), to = k === 'catering' ? swapVenue(id) : ''; if (k === 'catering' && (id === 'own' ? !ownV() : onlyV() && !to)) return from;
    if (to && (EV.chosenIn('venue') || dealOf('venue'))) { askVenue(id, to); return from; }
    EV.snap(); const u = S.undo; if (to) { EV.choose(`venue/${to}`, true); reserve('venue'); }
    EV.choose(key, true); reserve(k); const fed = k === 'venue' && EV.need('catering') && (cook() !== was || !S.b.catering.short.length); if (fed) reserve('catering');
    if (to || fed) S.undo = u; if ((S.chosen || {})[k] && !EV.chosenIn(k)) EV.unsettle(k); return from;
  };
  /* площадку уже выбрали или ждём от неё ответа, а с другим кейтерингом она не пустит: сами её не меняем, спрашиваем */
  const askVenue = (id, to) => {
    const c0 = { ...S.chosen }, sent = !!dealOf('venue'), sum = money(EV.est(mix(to, id)).total); let yes = false;
    const w = EV.modal(`<h2 class="mdl__t">Сменить площадку?</h2><p class="mdl__s">${ty(`${esc(EV.ven().short)} работает только со своим кейтерингом. С кейтерингом ${esc(get('catering', id).short)} ${sent ? 'нужна другая площадка.' : `подойдёт ${esc(EV.venue(to).short)}, всего выйдет ${sum}.`}`)}</p>
      <div class="mdl__f"><button class="btn btn--dark" type="button" data-x="1">Сменить площадку</button><button class="btn btn--soft" type="button" data-act="mclose">Оставить как есть</button></div>`, { label: 'Сменить площадку?', onClose: () => { if (!yes) { S.chosen = c0; EV.persist(); } } });
    /* пока не ответили, ничего не поменялось: «выбран» и «в смете» от нажатой кнопки были бы неправдой */
    queueMicrotask(() => { $('#toasts').innerHTML = ''; });
    $('[data-x]', w).addEventListener('click', () => {
      const take = (S.chosen || {}).catering === id; yes = true; S.chosen = c0; EV.closeModal();
      if (sent) { Object.assign(S.b.catering, { want: id, by: 0 }); ACT.swap('venue'); return; }
      const was = pair(); EV.unsettle('venue'); const from = (take ? EV.settle : EV.put)(`catering/${id}`), u = S.undo; EV.redraw({ from }); sayPair('catering', id, was, u);
    });
  };
  /* заявки ушли не всем: смена площадки может сделать чью-то лишней */
  const put0 = EV.put; EV.put = (key) => { const from = put0(key); if (S.sentAt) EV.sentFix(); return from; };
  /* площадка и кейтеринг меняются вместе: говорим, что теперь стоит, и даём вернуть */
  const pair = () => ({ at: EV.need('venue') && S.b.venue.pick, ate: EV.need('catering') && cook(), c0: { ...S.chosen } });
  /* вернуть как было; закладки, поставленные за это время, остаются */
  const undoTo = (u, c0) => { const { mine } = S.b; if (u) { S.undo = u; EV.unsnap(); S.b.mine = mine; } S.chosen = c0; };
  const sayPair = (k, id, { at, ate, c0 }, u) => {
    const now = EV.need('catering') && cook(), kind = EV.ven() ? EV.foodKind(EV.ven()) : '', moved = k === 'catering' && at && S.b.venue.pick !== at, fed = k === 'venue' && ate && now !== ate; if (!moved && !fed) return '';
    const two = moved ? 'venue' : 'catering', back = () => { const f = EV.total(), undo = () => undoTo(u, c0); if (EV.cur() === 'list' && EV.listHold) EV.listHold(id, undo); else { undo(); EV.redraw({ from: f }); onView(two); } };
    /* на странице мероприятия сумма и так перед глазами: в плашке, в шапке или в кнопке внизу */
    const sum = EV.cur() === 'project' ? '' : `. Всего ${money(EV.total())}`;
    $('#toasts').innerHTML = ''; EV.toast(ty(`${moved ? `${esc(EV.venue(at).short)} работает только со своим кейтерингом, поэтому площадка теперь ${esc(EV.venue(S.b.venue.pick).short)}` : now === 'own' ? kind === 'only' ? `${esc(EV.ven().short)} работает только со своим кейтерингом, он теперь в смете` : 'Вместе с площадкой сменился кейтеринг, теперь от площадки' : kind === 'none' ? `Своего кейтеринга там нет, в смете теперь ${esc(EV.caterer(now).short)}` : `Вместе с площадкой сменился кейтеринг, теперь ${esc(EV.caterer(now).short)}`}${sum}`), { btn: 'Вернуть', ms: 7000, onBtn: back });
    onView(two); return moved ? 'moved' : 'fed';
  };
  /* заявка в разделе уже ушла: другого ставим через окно замены, прежний получит отказ */
  const swaps = (k, id) => !!dealOf(k) && !(k === 'catering' && id !== 'own' && onlyV());
  const instead = (el, k) => { ACT.instead(el); const w = $('.mdl--one'); if (w && (S.deals[k] || {}).st === 'no') $('.mdl__s', w).textContent = 'Напишем сразу.'; return w; };
  ACT.put = (el) => {
    const [k, id] = el.dataset.v.split('/'); if (isCut(el) || isOn(k, id)) return; $('#toasts').innerHTML = ''; if (swaps(k, id)) { instead(el, k); return; }
    const was = pair(), at0 = el.closest('.rw__s') ? el.closest('.cd').getBoundingClientRect().left : null, from = EV.put(el.dataset.v), u = S.undo; EV.redraw({ from });
    /* карточка, на которую нажали, остаётся под рукой */
    const c = sayPair(k, id, was, u) === 'moved' && at0 !== null && $(`.rw[data-k="${k}"] .cd[data-id="${id}"]`, pg); if (c) c.parentElement.scrollLeft += c.getBoundingClientRect().left - at0;
  };
  /* «Выбрать»: человек решил сам. Раздел уходит в плашку сметы, доплату, если о ней просили, принимаем */
  ACT.take = (el) => {
    const key = el.dataset.v, [k, id] = key.split('/'), d = S.sentAt && S.deals[k]; if (isCut(el)) return; $('#toasts').innerHTML = '';
    if (!isOn(k, id) && swaps(k, id)) { const w = instead(el, k); if (w) $('.mdl__f button', w).addEventListener('click', () => EV.choice(key), true); return; }
    const under = !!el.closest('.rw--o'); if (under && EV.settled(key) && !(d && d.key === key && d.st === 'ask')) { EV.unsettle(k); stay(); return; }
    const on = isOn(k, id), was = pair(); if (!on) EV.snap(); const u = on ? '' : S.undo, from = EV.settle(key); if (!EV.settled(key)) return;
    if (d && d.key === key && d.st === 'ask') EV.agree(k); else if (under) stay(); else EV.redraw({ from });
    /* строку выбранного в плашке видно и так; если она за краем экрана, называем его и даём вернуть */
    const li = $(`.sm__l [data-k="${k}"]`, pg), r = li && li.getBoundingClientRect(); if (sayPair(k, id, was, u) || (!under && !$('.sm', pg)) || (r && r.top > headH() && r.bottom < innerHeight - 80)) return;
    EV.toast(ty(`Выбрано: ${esc(get(k, id).name)}${under ? `. Всего ${money(EV.total())}` : ''}`), { btn: 'Вернуть', onBtn: () => { const f = EV.total(); undoTo(u, was.c0); if (under && EV.cur() === 'item') { stay(); return; } EV.redraw({ from: f }); EV.toRow(k); } });
  };
  /* смета сменилась, а человек остаётся на странице варианта */
  const stay = () => { EV.itemTop(); paintOther(); EV.drawTabs(); EV.drawSum(); EV.persist(); };

  /* ---------------- скрыть ----------------
     занятый уходит из ряда и из списков. Стоял в смете — на его место встаёт следующий по порядку, кто не занят и помещается в бюджет */
  const nextOf = (k, id) => { const L = all(k).filter((i) => i !== id && !busy(k, i) && !EV.cantPut(k, get(k, i))); return L.find(inBudget(k)) || [...L].sort((a, b) => sumWith(k, a) - sumWith(k, b))[0] || ''; };
  /* само решение, без перерисовки: что сказать и как вернуть. Заменить некем — остаётся на месте */
  /* агентство скрывают в переписке: отсюда оно тоже уходит, здесь же и возвращают */
  ACT.agBack = () => {
    const L = EV.agencyList().map((a) => `agency/${a.id}`).filter(EV.hidden), y = scrollY; L.forEach(EV.unhide); render(); EV.persist(); scrollTo(0, y);
    const c = $(`.ag[data-k="ag-${L[0].slice(7)}"]`, pg); if (c) c.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  };
  EV.hideIt = (k, id) => {
    const x = get(k, id), key = hidKey(k, id), c0 = { ...S.chosen }, from = EV.total(), q = (y) => (/«[^»]+»/.exec(y.name) || [''])[0]; let u = '', tail = '';
    if (isOn(k, id)) {
      let to = nextOf(k, id);
      /* в бюджет не помещается никто из открытых, а среди ещё не открытых есть дешевле: открываем их, как по «Подобрать ещё» */
      if (EV.moreOf(k) === 'more' && (!to || (!inBudget(k)(to) && EV.openMore(k, true).some((y) => !busy(k, y.id) && !EV.cantPut(k, y) && sumWith(k, y.id) < sumWith(k, to))))) { const ids = EV.openMore(k).map((y) => y.id); ord[k] = [...ord[k].filter((i) => !ids.includes(i)), ...ids]; delete LM[k]; to = nextOf(k, id); }
      if (!to) return { t: 'Других вариантов пока нет' };
      const y = get(k, to); tail = `. В смете теперь ${y.own ? 'кейтеринг от площадки' : q(y) || y.name}${k === 'venue' ? also(to) : k === 'catering' ? moves(to) : ''}`;
      if (c0[k] === id) EV.unsettle(k); if (k === 'venue' && c0.catering === 'own') EV.unsettle('catering');
      /* снимок до замены: «Вернуть» ставит на место и того, кого скрыли, и прежнюю сумму */
      const u0 = S.undo; EV.snap(); u = S.undo; S.undo = u0;
      EV.put(`${k}/${to}`); if (!isOn(k, to)) { S.chosen = c0; return null; } if (EV.cur() !== 'project') tail += `. Всего ${money(EV.total())}`;
    }
    EV.hide(key);
    return { ok: 1, from, t: `Скрыли${x.own ? ' кейтеринг от площадки' : q(x) ? `: ${q(x)}` : `: ${x.name}`}${tail}`, back: () => { if (u) undoTo(u, c0); EV.unhide(key); } };
  };
  /* соседи съезжаются на освободившееся место, а не прыгают; раздвигаются так же */
  const seats = (s) => Object.fromEntries([...s.children].map((c) => [c.dataset.id || '+', c.getBoundingClientRect().left]));
  const glide = (s, at) => { if (!reduced) [...s.children].forEach((c) => { const x = at[c.dataset.id || '+'], d = x === undefined ? 0 : x - c.getBoundingClientRect().left; if (Math.abs(d) > 1) c.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 360, easing: 'cubic-bezier(.22, .8, .24, 1)' }); }); };
  ACT.hide = (el) => {
    const [k, id] = el.dataset.v.split('/'), v = EV.cur(), c = el.closest('.cd'); if (isCut(el)) return; $('#toasts').innerHTML = '';
    /* заявка ему уже уходила: замену выбирает человек, ей сразу уйдёт новая заявка. Выбрал — отказавшийся уходит из ряда */
    if (isOn(k, id) && dealOf(k)) { ACT.swap(k); $$('.mdl [data-x]').forEach((b) => b.addEventListener('click', () => EV.hide(hidKey(k, id)), true)); return; }
    if (v === 'list') { EV.listHide(k, id, el); return; }
    /* на своей странице прятать нечего: возвращаемся туда, откуда пришли, к тому же ряду, где остались остальные */
    if (!c) { const r = EV.hideIt(k, id); if (!r) return; if (r.ok) { const b = $('.back', pg), to = b && b.dataset.v; if (/^list/.test(to) || (to === 'project' && from0)) b.click(); else { nav('project'); EV.toRow(k); } } EV.toast(ty(esc(r.t)), r.ok ? { btn: 'Вернуть', ms: 7000, onBtn: () => { const f = EV.total(); r.back(); EV.redraw({ from: f }); } } : {}); return; }
    if (c.inert) return; const trackOf = () => $(`.rw[data-k="${k}"]:not(.is-out) .rw__s`, pg), redo = (from) => (v === 'item' ? stay() : EV.redraw({ from }));
    const away = () => {
      const s = c.parentElement, at = s && seats(s), on = isOn(k, id), r = s && EV.hideIt(k, id); if (!r || !r.ok) { c.inert = false; c.getAnimations().forEach((a) => a.cancel()); if (r) EV.toast(ty(r.t)); return; }
      const nx = c.nextElementSibling || c.previousElementSibling, w = s.closest('.rw'), own = w.dataset.s; c.remove(); if (own) w.dataset.s = rowSig(k); redo(r.from);
      const s2 = trackOf(); if (s2) { if (on && v === 'project') onView(k); glide(s2, at); if (foc) { const f = nx && (nx.isConnected ? nx : $(`[data-id="${nx.dataset.id}"]`, s2)), b = f && (f.matches('button') ? f : $('h3 button', f)); if (b) b.focus({ preventScroll: true }); } }
      EV.toast(ty(esc(r.t)), { btn: 'Вернуть', ms: 7000, onBtn: () => {
        const f = EV.total(), s3 = EV.cur() === v && trackOf(), a3 = s3 && seats(s3); r.back(); if (EV.cur() !== v) { EV.redraw({ from: f }); return; } redo(f);
        const s4 = trackOf(), b = s4 && $(`.cd[data-id="${id}"]`, s4); if (!b) return; if (a3) glide(s4, a3); b.classList.add('is-new'); const p = b.getBoundingClientRect(), z = s4.getBoundingClientRect(); if (p.left < z.left - 1 || p.right > z.right + 1) toCard(s4, b);
      } });
    };
    const foc = c.contains(document.activeElement); c.inert = true; if (reduced) away(); else c.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.96)' }], { duration: 200, easing: 'ease-out', fill: 'forwards' }).onfinish = away;
  };
  ACT.fav = (el) => {
    const key = el.dataset.v, [k, id] = key.split('/'), M = (S.b.mine = S.b.mine || {}), m = M[k] || [], on = m.includes(id);
    M[k] = on ? m.filter((i) => i !== id) : [...m, id]; reserve(k);
    $$(`.hrt[data-v="${key}"]`).forEach((b) => setHeart(b, !on));
    const r = $(`.rw[data-k="${k}"]:not(.rw--o)`, pg), f = r && $('.rw__f', r); if (!f) return;
    if (isFavs(k)) { const h = r.style.minHeight, foc = r.contains(document.activeElement), n = swap(r, row(k)); n.style.minHeight = h; wire(); if (foc) ($('.hrt', n) || $('.rw__f [aria-pressed="true"]', n)).focus({ preventScroll: true }); } else set(f, favSeg(k));
  };
  /* «Все» и «Закладки» меняют ряд на месте; высота остаётся, чтобы страница под ним не прыгала */
  ACT.rowFav = (el) => {
    const [k, v] = el.dataset.v.split('/'), on = v === '1', r = rowOf(k); if (!r) return;
    arrange(k); favOnly[k] = on; if (rowSig(k) === r.dataset.s) return;
    const h = r.offsetHeight, n = swap(r, row(k)), s = $('.rw__s', n), b = $(`[data-act="rowFav"][data-v="${k}/${v}"]`, n); if (on) n.style.minHeight = `${h}px`;
    s.scrollLeft = 0; s.classList.add('is-in'); if (b) b.focus({ preventScroll: true }); wire();
  };
  ACT.level = (el) => { const from = EV.total(); S.level = el.dataset.v; EV.refit(); EV.redraw({ from }); };

  /* ---------------- подобрать ещё ----------------
     короткий поиск прямо на плитке; новые встают в конец ряда, сначала те, с кем смета остаётся в бюджете */
  ACT.more = (el) => {
    const k = el.dataset.v, v = EV.cur(), { m, L } = moreIs(k); if (el.classList.contains('is-busy') || (el.classList.contains('mr') && isCut(el))) return;
    if (m === 'ask') { ACT.chatOpen(); return; }
    el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); $('b', el).textContent = 'Подбираем…'; $('i', el).innerHTML = '<span class="spin"></span>';
    setTimeout(() => {
      if (EV.cur() !== v || !el.isConnected) return;
      order(k); const near = inBudget(k), ids = m === 'place' ? widen(L) : EV.openMore(k).map((x) => x.id);
      ids.sort((a, b) => near(b) - near(a)); ord[k] = [...ord[k].filter((id) => !ids.includes(id)), ...ids]; delete LM[k]; const focus = document.activeElement === el;
      if (v === 'list') { if (EV.listMore) EV.listMore(k, ids); EV.persist(); return; }
      if (v === 'item') { swap(el.closest('.rw'), EV.otherRow(k, EV.args()[1])); wire(); EV.persist(); } else EV.redraw();
      const s = $(`.rw__s[data-k="${k}"]`, pg), N = ids.map((id) => $(`.cd[data-id="${id}"]`, s)).filter(Boolean); N.forEach((c) => c.classList.add('is-new')); toCard(s, N[0]);
      if (focus && N[0]) $('.cr, h3 button', N[0]).focus({ preventScroll: true });
    }, 900);
  };
  /* площадки соседнего города: то, что уже выбрано, остаётся на месте */
  const widen = (L) => {
    const b = S.brief, was = b.city, s0 = S.sig && { ...S.sig }, { pick, off } = S.b.venue, keepSig = () => { sig = sigNow(); };
    b.city = WIDE; if (S.sig) Object.assign(S.sig, { city: WIDE, limit: EV.workLimit() }); keepSig();
    EV.toast('Ищем в Москве и Подмосковье', { btn: 'Вернуть', onBtn: () => {
      const from = EV.total(); b.city = was; if (s0) S.sig = s0; if (L.includes(S.b.venue.pick)) { EV.setVenue(pick); if (off) EV.dropVenue(); }
      keepSig(); ord.venue = ord.venue.filter((id) => !L.includes(id) || favs('venue').includes(id)); delete LM.venue; reserve('venue'); EV.redraw({ from });
    }, ms: 8000 });
    return [...L];
  };

  /* окно «Написать» с мини-перепиской лежит в mini.js */
  ACT.write = (el) => { const key = el.dataset.v; EV.closeModal(); if (EV.openTalk) EV.openTalk(key); else nav(`messages/${key}`); };

  /* закладки теперь у каждого раздела свои, старый адрес ведёт на страницу мероприятия */
  VIEWS.fav = () => nav('project', { replace: true });
})();
