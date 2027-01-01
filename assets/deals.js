/* договорённости с подрядчиками: кто на какой стадии, общая заявка от Брифика, ответы и замена запасным вариантом */
(() => {
  const { $, $$, S, D, P, esc, ty, icon, pic, money, num, cap, low, plural, gv, ACT, VIEWS, nav } = EV;
  const DAY = 864e5;
  const PEOPLE = ['подрядчик', 'подрядчика', 'подрядчиков'];
    /* кейтеринг от площадки: тогда всё в одной заявке, ей */
    const own = () => !!EV.feeds();
  const dated = () => S.brief.dateMode === 'date' && !!S.brief.date;

  /* ---------------- кому пишем: от важного к менее важному ---------------- */
  EV.vendors = () => {
    const b = S.b, e = EV.est(), sec = (id) => e.sections.find((x) => x.id === id) || { sum: 0, rows: [] }, v = EV.ven(), o = own(), fee = EV.feeSum(e), L = [];
    const line = (s, role) => (sec(s).rows.find((r) => r.role === role) || {}).sum || 0;
      if (EV.inSum('venue')) L.push({ id: 'venue', key: `venue/${v.id}`, role: o ? 'Площадка и кейтеринг' : 'Площадка', name: v.name, g: v.g, photo: v.photos[0], who: v.manager, phone: v.phone, sum: sec('venue').sum + (o ? sec('catering').sum : fee), what: o ? 'аренда и кейтеринг' : fee || sec('venue').rows.length > 1 ? 'аренда и сбор за кейтеринг' : 'аренда' });
      if (!o && EV.inSum('catering')) { const c = EV.caterer(b.catering.pick); L.push({ id: 'catering', key: `catering/${c.id}`, role: 'Кейтеринг', name: c.name, g: c.g, photo: c.photos[0], who: c.manager, phone: EV.phoneOf(c), sum: sec('catering').sum - fee, what: 'меню, бар, обслуживание' }); }
    EV.roles().forEach((r) => { const x = b.team.roles[r.id], m = x && !x.off && EV.member(r.id, x.pick); if (m) L.push({ id: r.id, key: `${r.id}/${m.id}`, role: EV.roleOf(r, m), name: m.name, g: m.g, photo: m.photo || m.work, ini: m.ini, phone: EV.phoneOf(m), sum: line('team', r.id), what: r.id === 'video' && S.save && S.save.clip && !EV.clipOnly(m.id) ? (P().corp ? 'Только ролик' : 'Только клип') : EV.mPack(m) }); });
    const d = EV.inSum('decor') && EV.member('decor', b.concept.decor.pick); if (d) L.push({ id: 'decor', key: `decor/${d.id}`, role: 'Декоратор', name: d.name, g: d.g, photo: d.photo || d.work, ini: d.ini, phone: EV.phoneOf(d), sum: line('concept', 'decor'), what: EV.mPack(d) });
    const t = EV.inSum('tech') && EV.member('tech', b.tech.pick); if (t) L.push({ id: 'tech', key: `tech/${t.id}`, role: P().corp && !v.stage ? 'Сцена, звук и свет' : 'Звук и свет', name: t.name, g: t.g, photo: t.photo || t.work, who: t.manager, ini: t.ini, phone: EV.phoneOf(t), sum: e.kit.price, what: 'комплект, монтаж, техник' });
    return L;
  };
  /* кому общая заявка не ушла: до неё это все */
  const rest = () => EV.vendors().filter((v) => !S.sentAt || !S.deals[v.id]);
  /* на какой стадии подрядчик: ok свободен, wait ждём ответ, ask просит доплату, no занят, '' ещё не спрашивали.
     Ответ на общую заявку, ответ на свой вопрос о дате и выбор человека считаются одинаково */
  const stage = EV.stageOf = (v) => { const d = (S.deals || {})[v.id]; return d ? d.st : EV.settledIn(v.id) ? 'ok' : (v.key.includes('/') && { free: 'ok', wait: 'wait', busy: 'no' }[EV.avail(v.key).st]) || ''; };
  /* с кем ещё не говорили и кого не скрыли: только им Брифик и пишет, когда просят написать всем */
  const quiet = (v) => !stage(v) && !EV.hidden(v.key);
  EV.unsent = () => (S.sentAt && !S.past ? rest().filter(quiet) : []);
  /* заявки у роли нет: вариант ещё меняется без переписки. Кухня площадки идёт вместе с площадкой */
  EV.free = (id) => !S.sentAt || (!S.past && rest().some((v) => v.id === id || (id === 'catering' && v.id === 'venue' && own())));
  EV.sendTxt = () => 'Узнать доступность';
  /* договорились: человек выбрал подрядчика сам или тот подтвердил общую заявку. От этого зависят договоры, оплаты и всё, что дальше */
  EV.sure = (k) => !!EV.pickedIn(k) || ((S.deals || {})[k] || {}).st === 'ok';
  EV.begun = () => !!S.sentAt || EV.vendors().some((v) => EV.sure(v.id));
  /* день прошёл: с кем договорились по одному, те работали наравне с ответившими на общую заявку */
  EV.toDay = () => {
    const L = !EV.begun() ? [] : EV.vendors().filter((v) => EV.sure(v.id) && !(S.deals || {})[v.id]), at = S.sureAt || Date.now(); if (!L.length) return;
    if (!S.sentAt) Object.assign(S, { talks: S.talks || {}, sentAt: at, hinted: '', deals: {}, queue: [], sentBrief: snapBrief() });
    L.forEach((v) => { S.deals[v.id] = { st: 'ok', key: v.key, at, sum: v.sum, tried: [], hand: 1 }; }); EV.persist();
  };
  /* сроки в «Плане» идут от первой договорённости */
  const settle0 = EV.settle, unsettle0 = EV.unsettle;
  EV.settle = (key) => { const from = settle0(key); if (!S.sureAt) { S.sureAt = Date.now(); EV.persist(); } return from; };
  EV.unsettle = (k) => { if (((S.deals || {})[k] || {}).hand) delete S.deals[k]; unsettle0(k); if (!S.sentAt && !Object.keys(S.chosen).length) { S.sureAt = 0; EV.persist(); } };
  const vendor = (id) => EV.vendors().find((v) => v.id === id);
  EV.vendorOf = vendor;
  const face = (v) => (v.photo ? `<span class="row__ph">${pic(v.photo, 's')}</span>` : `<span class="row__ph row__ph--i">${esc(v.ini || '')}</span>`);
  EV.vFace = face;
  /* варианты роли: сначала отмеченные, потом все подходящие */
  const slotOf = (id) => EV.slotOf(id);
  const poolOf = (id, all) => (id === 'venue' ? EV.venuePool().fit : id === 'catering' ? [...(EV.ownV() ? [{ id: 'own' }] : []), ...EV.caterPool()] : EV.teamPool(id, all));
  const getOf = (id, x) => (id === 'venue' ? EV.venue(x) : id === 'catering' ? EV.caterer(x) : EV.member(id, x));
  /* кого можно предложить взамен: вмещает гостей, в этот день не занят, человек его не скрывал */
  const freeOn = (id, x) => (id !== 'venue' || (!EV.busyOnDate(getOf('venue', x)) && getOf('venue', x).cap >= S.brief.guests)) && EV.avail(`${id}/${x}`).st !== 'busy' && !EV.hid(id, x);
  /* резерв: сначала те, с кем смета остаётся в бюджете, среди них раньше те, что в закладках, потом те, кто сам подтвердил дату. Небольшую разницу закрывают свободные деньги бюджета.
     Никто не помещается: первым стоит самый недорогой из всей подборки, но заявку ему отправляет уже человек */
  const costOf = (id, x) => (!x || !getOf(id, x) ? 0 : id === 'venue' || id === 'catering' ? EV.totalWith(id, x) : EV.mPrice(getOf(id, x)));
  /* о кейтеринге уже договорились: кормит площадка, значит и у новой нужна кухня; приглашённому написали, значит новая должна его пустить */
  const keeps = (id, x) => { if (id !== 'venue' || !EV.inSum('catering')) return true; const k = EV.foodKind(EV.venue(x)); return own() ? k !== 'none' : !(S.deals || {}).catering || k !== 'only'; };
  const fitsIn = (id, x) => { const e = EV.est(); return (id === 'venue' && !e.budget) || costOf(id, x) - costOf(id, slotOf(id).pick) <= Math.max(0, e.budget ? e.left : e.work * 0.05, e.budget ? 0 : EV.limitOf() - e.total); };
  const spares = (id, tried = []) => {
    const o = slotOf(id); if (!o) return [];
    /* вместо диджея на вечер нужен диджей, а не вокалист на два выхода */
    const dj = (x) => /^DJ/.test((getOf(id, x) || {}).name || ''), kin = (x) => keeps(id, x) && (id !== 'music' || dj(x) === dj(o.pick));
    const fits = (x) => fitsIn(id, x), good = (x) => kin(x) && fits(x), cheap = (x, y) => costOf(id, x) - costOf(id, y);
    const ok = (x) => x !== o.pick && !tried.includes(x) && freeOn(id, x), fav = (S.b.mine || {})[id] || [], L = o.short.filter(ok);
    if (!L.some(good)) { const M = poolOf(id, true).map((x) => x.id).filter((x) => ok(x) && !L.includes(x)), more = M.find(good) || (!L.some(fits) && (M.find(fits) || M.sort(cheap)[0])); if (more) L.push(more); }
    const rank = (x) => (fits(x) ? 0 : 8) + (kin(x) ? 0 : 4) + (fav.includes(x) ? 0 : 2) + (EV.avail(`${id}/${x}`).st === 'free' || EV.avail(`${id}/${x}`).own ? 0 : 1);
    return L.sort((x, y) => rank(x) - rank(y) || (fits(x) ? 0 : cheap(x, y)));
  };

  /* отдельных страниц заявки и сметы нет: всё на странице мероприятия */
  VIEWS.send = VIEWS.estimate = () => nav('project', { replace: true });
  const wishes = () => [...S.brief.conds, ...(S.brief.wishes || [])];

  /* ---------------- письмо подрядчику ---------------- */
  const RN0 = { venue: 'Площадка', catering: 'Кейтеринг', decor: 'Декоратор', agency: 'Агентство', host: 'Ведущий', photo: 'Фотограф', video: 'Видеограф', music: 'Музыка', coord: 'Координатор', tech: 'Звук и свет' };
  const card = (key, id = key.split('/')[0]) => {
    const v = vendor(id); if (v && v.key === key) return { role: v.role, name: v.name, photo: v.photo, ini: v.ini, phone: v.phone, g: v.g, who: v.who };
    const [k, i] = key.split('/'), x = i && RN0[k] && EV.getOf(k, i); if (!x) return null;
    return { role: EV.roleOf({ id: k, name: RN0[k] }, x), name: x.name, photo: x.photos ? x.photos[0] : x.photo || x.work || x.cover, ini: x.ini, phone: EV.phoneOf(x), g: x.g, who: x.manager || (x.people && { name: x.people[0][0], ini: x.people[0][2] }) };
  };
  EV.talkCard = card;
  const talk = (key, id) => (S.talks[key] = S.talks[key] || { id, msgs: [], read: 0, c: card(key, id) });
  EV.post = (key, id, w, t, ex = {}) => { const k = talk(key, id); k.msgs.push({ w, t, at: EV.clk(), ts: Date.now(), ...(w === 'me' ? { on: EV.dayKey() } : {}), ...ex }); if (w === 'me') k.read = k.msgs.length; setTimeout(() => document.dispatchEvent(new CustomEvent('ev:talk', { detail: { key, id, w } })), 0); return k; };
  /* каждому только то, что касается его работы */
  const words = (t) => low(t).replace(/ \+ /g, ' и ').replace(/(\d+)\s*ч(?![а-яё])/g, (_, n) => `${n}${EV.NB}${plural(+n, ['час', 'часа', 'часов'])}`);
  EV.words = words;
  /* «8 ч × 12 000 ₽» и «250+ фото» словами, как на карточках и в «Смете» */
  const plain = (t) => words(t).replace(/ × /g, ' по ').replace(/(\d+)\+ /, 'от $1 '), packW = (m) => cap(plain(EV.mPack(m))); EV.plain = plain;
  /* на сколько берём площадку: «на 12 часов», «на вечер», «на сутки» */
  const span = (pl) => { const u = pl.unit || '', h = /(\d+)\s*ч/.exec(u); return h ? ` на ${h[1]}${EV.NB}${plural(+h[1], ['час', 'часа', 'часов'])}` : (/ на .+$/.exec(u) || [''])[0]; };
  /* что войдёт в кейтеринг: алкоголь в смете бывает и свой */
  const meal = () => `${low(S.brief.format || 'Банкет')} ${S.save && S.save.bar ? 'с напитками и обслуживанием, алкоголь привезём свой' : 'с баром и обслуживанием'}`;
  /* письмо площадке: кто кормит гостей и учтён ли её сбор. Всё, что в её сумме сверх аренды, это сбор */
  const lease = (v) => {
    const pl = EV.ven(), when = span(pl); if (own()) return `Нужны площадка${when} и ваш кейтеринг: ${meal()}`;
    const fee = v.sum - pl.price, who = EV.have().includes('catering') ? 'кейтеринг у нас свой' : EV.inSum('catering') ? `кейтеринг приглашаем: ${EV.caterer(S.b.catering.pick).short}` : '';
    return [`Нужна площадка${when}`, who, fee ? `ваш сбор ${money(fee)} в сумме учтён` : ''].filter(Boolean).join(', ');
  };
  const need = (v) => {
    const h = /(\d+)\s*ч/.exec(v.what), hrs = h ? `${h[1]} ${plural(+h[1], ['час', 'часа', 'часов'])}` : '', fem = v.g === 'f';
    return ({
      venue: () => lease(v), catering: () => `${/ и /.test(S.brief.format || '') ? 'Нужны' : 'Нужен'} ${meal()}`,
      host: () => `${fem ? 'Нужна ведущая' : 'Нужен ведущий'}${hrs ? ` на ${hrs}` : ''}${/\+ DJ/.test(v.what) ? ' и DJ' : ''}`, photo: () => `Нужна фотосъёмка${hrs ? `, ${hrs}` : ''}`,
      video: () => (/фильм/i.test(v.what) ? 'Нужны клип и фильм' : `${/ \+ /.test(v.what) ? 'Нужны' : 'Нужен'} ${words(v.what)}`),
      music: () => (/^DJ\s/.test(v.name) ? `Нужен DJ${hrs ? ` на ${hrs}` : ''}${/пульт/.test(v.what) ? ' со своим пультом' : ''}` : `Нужна живая музыка: ${words(v.what)}`), coord: () => 'Нужен координатор на весь день',
      decor: () => `Нужно оформление${EV.hasLook() ? `: ${low(EV.lookLine())}` : S.brief.styles.length ? ` в стиле: ${low(S.brief.styles.join(', '))}` : ''}`, tech: () => { const L = low(EV.kitOf(EV.getOf('tech', v.key.split('/')[1])).name).split(', '); return `Нужны ${L.length > 2 ? `${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : 'звук и свет'} с монтажом и техником`; },
    }[v.id] || (() => `Нужно: ${low(v.what)}`))();
  };
  const wrote = EV.wrote = (key, w) => ((S.talks[key] || {}).msgs || []).some((m) => !w || m.w === w);
  /* слова человека отдельным предложением, даже если точку он не поставил */
  const note = () => { const t = cap((S.note || '').trim()); return !t || /[.!?…)]$/.test(t) ? t : `${t}.`; };
  const letter = (v) => {
    const b = S.brief, pl = EV.venue(S.b.venue.pick), reg = b.conds.includes('Выездная регистрация') && !['venue', 'catering', 'music'].includes(v.id), w = (v.id === 'venue' ? wishes() : b.wishes || []).filter((x) => x !== EV.ANYC);
    const again = ((S.talks[v.key] || {}).msgs || []).some((m) => m.w === 'me' && /Подтвердите, пожалуйста, дату и сумму/.test(m.t));
    return [`${again ? `Вернулись к вашему варианту: ${low(P().w.nom)}` : wrote(v.key) ? `Теперь подробно: ${low(P().w.nom)}` : `Здравствуйте! ${cap(P().w.nom)}`}, ${EV.whenTxt()}${EV.headsTxt() && `, ${EV.headsTxt()}`}${v.id === 'venue' ? '' : `, ${EV.inSum('venue') ? low(pl.name) : (S.place || '').trim() || EV.cityTxt()}`}. ${need(v)}${reg ? ', регистрация выездная' : ''}.`, w.length ? `Пожелания: ${w.map((x) => low(x)).join(', ')}.` : '', note(), `Подтвердите, пожалуйста, дату и сумму ${money(v.sum)}.`].filter(Boolean).join(' ');
  };
  const snapBrief = () => { const b = S.brief; return { date: b.date, year: b.year, month: b.month, guests: b.guests, format: b.format, styles: [...b.styles], conds: [...b.conds], wishes: [...(b.wishes || [])] }; };
  const ask = (id, ms, ev = 'ok', why) => { const v = vendor(id); if (v) S.queue.push({ at: Date.now() + ms, id, key: v.key, ev, ...(why ? { why } : {}) }); };
  const DELAY = { venue: 3000, coord: 5000, tech: 6000, catering: 7200, photo: 9600, decor: 10800, music: 12000, video: 13200, host: 15000 };
  /* заявка одному: письмо, статус «ждём ответ» и сам ответ по часам */
  const mail = (v, ms, ev, why) => { if (S.talks[v.key]) S.talks[v.key].off = false; S.deals[v.id] = { st: 'wait', key: v.key, at: Date.now(), tried: [v.key.split('/')[1]].filter(Boolean), ...(v.id === 'venue' ? { own: own() } : {}) }; EV.post(v.key, v.id, 'me', letter(v)); ask(v.id, ms, ev, why); };
  /* общая заявка запоминает, о чём просили. Начатые переписки идут своим чередом */
  const start = () => {
    EV.blocks().forEach((b) => { S.b[b.id].ok = true; });
    S.talks = S.talks || {}; Object.assign(S, { sentAt: Date.now(), hinted: '', noBy: '', undo: null, step: null, sub: {}, deals: {}, queue: [], sentBrief: snapBrief() });
  };
  /* первые письма или следом тем, кого добавили позже: отвечают и отказывают одинаково */
  const sendTo = (L) => {
    const first = !S.sentAt, at = (v) => DELAY[v.id] || 9000; if (first) start();
    /* откажет один на всё мероприятие, и только тот, кому есть замена в бюджете: сначала кто ещё не обещал эту дату в переписке; если обещали все, дату успели занять */
    const can = S.noBy ? [] : ['video', 'photo', 'music', 'decor'].filter((id) => { const x = L.some((v) => v.id === id) && spares(id)[0]; return x && fitsIn(id, x); }), said = (id) => ((S.talks[L.find((v) => v.id === id).key] || {}).msgs || []).some((m) => [].concat(m.f || []).includes(S.brief.date)), no = can.find((id) => !said(id)) || can[0];
    S.noBy = S.noBy || no || '';
    [...L].sort((a, b) => at(a) - at(b)).forEach((v, i) => mail(v, first ? at(v) : Math.min(at(v), 3000 + 1500 * i), v.id === no ? 'no' : v.id === 'host' ? 'ask' : 'ok', v.id === no && said(no) ? 'late' : ''));
    if (first) { EV.sentHint(); return; }
    /* попросили в чате: об этом скажет сам ответ */
    S.hinted = 'wait'; if ((S.chat[S.chat.length - 1] || {}).w !== 'u') EV.say(wroteTxt(L));
  };
  const to = (n) => `${n} ${plural(n, ['подрядчику', 'подрядчикам', 'подрядчикам'])}`;
  const wroteTxt = (L) => (L.length > 1 ? `Написал ещё ${to(L.length)}. Ответят в течение суток.` : `Написал: ${EV.nm(L[0])}, ${money(L[0].sum)}. Ответ придёт в течение суток.`);
  /* Брифик пишет всем, с кем ещё не говорили. День известен: каждый за сутки подтверждает дату и сумму, вместо отказавшего спросим запасного.
     Дня ещё нет: спрашиваем, когда свободно. Возвращает, скольким написали */
  ACT.sendAll = () => {
    let L = S.past ? [] : EV.vendors().filter(quiet);
    if (!dated()) L = L.filter((v) => v.key.includes('/') && EV.sayTo(v.key, askDays(v))); else if (L.length) sendTo(L);
    if (!L.length) return 0;
    if (!dated()) L.forEach((v, i) => { if (!EV.avail(v.key).st) EV.askDay(v.key); S.replies.forEach((r) => { if (r.key === v.key) r.at += 1300 * i; }); });
    EV.persist(); changed(L.map((v) => v.id), 1);
    EV.toast(ty(L.length > 1 ? `Написали ${to(L.length)}, ответят в течение суток` : `Написали: ${esc(EV.nm(L[0]))}`), EV.cur() === 'messages' ? {} : { btn: 'Сообщения', ms: 7000, onBtn: () => nav('messages') });
    return L.length;
  };
  /* одному: Брифик пишет сам, когда об этом попросили в чате */
  EV.sendOne = (id) => { const v = EV.unsent().find((x) => x.id === id); if (v) sendTo([v]); return v; };
  /* вопрос о свободных днях, пока точной даты нет */
  const askDays = (v) => { const b = S.brief, w = P().w, at = EV.whenPrep(); return (EV.helloTo && EV.helloTo(v.key)) || `Здравствуйте! Планируем ${w.acc || w.nom}${EV.headsTxt() && `, будет ${EV.headsTxt()}`}. ${at ? `Какие дни у вас свободны ${at}?` : 'Когда у вас ближайшие свободные дни?'}`; };
  /* назвал свободные дни в переписке: значит, свободен */
  document.addEventListener('ev:talk', ({ detail: { key, w } }) => {
    if (w !== 'them' || !key.includes('/')) return;
    setTimeout(() => { const m = [...((S.talks[key] || {}).msgs || [])].reverse().find((x) => x.w === 'them' && x.f); if (m && EV.avail(key).st === 'wait' && !Object.values(S.deals || {}).some((d) => d.key === key)) EV.setDay(key, 'free', [].concat(m.f)); }, 0);
  });

  /* ---------------- что отвечают ---------------- */
  const okText = (v) => {
    const w = EV.whenPrep(), m = money(v.sum), nx = EV.MPREP[(EV.T.getMonth() + 1) % 12], set = v.id === 'tech' ? EV.member('tech', v.key.split('/')[1]).conds.find(([t]) => t === 'Монтаж')[1] : '';
    return ({
      venue: `${wrote(v.key, 'them') ? '' : 'Здравствуйте! '}${cap(w)} за вами, держим дату до подписания договора. ${cap(v.what)} ${m}. ${(S.visits || {})[v.key] ? `Ждём вас на просмотр: ${S.visits[v.key]}.` : 'На просмотр ждём по пятницам и выходным.'}`,
      catering: `Подтверждаем: ${low(S.brief.format || 'Банкет')} на ${EV.guestsTxt(S.brief.guests)}, ${m} вместе с баром и обслуживанием. Дегустацию можем провести в ${nx}.`,
      host: `${cap(w)} за вами, ${m}. Перед сценарием предлагаю созвониться: расскажете о гостях и о том, чего точно не хочется.`,
      photo: `Подтверждаю ${w}, ${m}. Пришлите кадры, которые вам нравятся: подберу под них свет и места для съёмки.`,
      video: `Подтверждаем ${w}: ${words(v.what)}, ${m}. За две недели пришлём план съёмки.`,
      music: /^(?:DJ|Вокалист|Саксофонист)/.test(v.name) ? `${cap(w)} ${gv(v, ['свободен', 'свободна'])}, бронирую, ${m}. Пришлите любимые песни, добавлю их в программу.` : `${cap(w)} свободны, бронируем, ${m}. Пришлите любимые песни, добавим их в программу.`,
      coord: `Дата свободна, беру. Составлю программу дня и созвонюсь со всеми подрядчиками за неделю.`,
      decor: `Берём оформление в работу, ${m}. Эскиз пришлём в течение недели после предоплаты.`,
      tech: `Комплект под ${EV.guestsTxt(S.brief.guests)} держим за вами, ${m}. Приедем ${set}, к их приезду всё настроим.`,
    })[v.id] || `Подтверждаем ${w}, ${m}.`;
  };
  const hours = (v) => { const h = /(\d+)\s*ч/.exec(v.what); return h ? `${h[1]} ${plural(+h[1], ['час', 'часа', 'часов'])}` : 'вечер'; };
  /* сколько минут пакета ведущего не хватает до финала: на свадьбе он работает с банкета, на корпоративе со сбора гостей */
  const since = (L) => (P().corp ? L[0] : L.find((x) => /^(?:Банкет|Ужин|Фуршет, первый|Фуршет$)/.test(x.title)) || L[0]);
  /* «6 часов с начала банкета» */
  const pack = EV.packTxt = (v) => { const L = EV.timing(), k = L.length && (/^(?:Банкет|Ужин|Фуршет)/.exec(since(L).title) || [])[0]; return `${hours(v)} ${k ? `с начала ${low(k)}а` : 'со сбора гостей'}`; };
  const lack = (v) => {
    const L = EV.timing(), h = /(\d+)\s*ч/.exec(v.what || ''); if (!h || !L.length) return 0;
    const a = since(L);
    return Math.max(0, (EV.tm.mm(L[L.length - 1].end) - EV.tm.mm(a.t) + 1440) % 1440 - h[1] * 60);
  };
  const LACK = { 30: ['получаса', 'его', 'Эти полчаса стоят', 'полчаса'], 60: ['часа', 'его', 'Этот час стоит', 'час'], 90: ['полутора часов', 'их', 'Эти полтора часа стоят', 'полтора часа'], 120: ['двух часов', 'их', 'Эти два часа стоят', 'два часа'] };
  const lk = (v) => LACK[Math.min(120, Math.max(30, Math.round(lack(v) / 30) * 30))], extra = (v) => Math.max(1, Math.round(lack(v) / 30)) * 5000;
  EV.lack = lack;
  const askText = (v) => `Дата свободна. В пакете ${pack(v)}, до финала не хватает ${lk(v)[0]}. Добавлю ${lk(v)[1]} за ${money(extra(v))}, подойдёт?`;
  const noText = (v, why) => why === 'cap' ? `Спасибо, что написали! ${cap(EV.guestsTxt(S.brief.guests))} у нас, к сожалению, не поместятся.` : why === 'late' ? `К сожалению, пока мы переписывались, ${EV.whenPrep()} забронировали. Простите, что так вышло.` : `Спасибо, что написали! К сожалению, ${EV.whenPrep()} уже ${['video', 'photo'].includes(v.id) ? 'занято другой съёмкой' : 'занято другим заказом'}.`;

  /* поставить другого и сразу написать ему */
  function replace(id, x, ms = 5000) {
    const s = slotOf(id), d = S.deals[id], L0 = EV.vendors(), was = vendor(id), later = rest().map((v) => v.id), h0 = vendor('host') ? lack(vendor('host')) : 0;
      if (id === 'venue') EV.setVenue(x); else s.pick = x;
      if (!s.short.includes(x)) s.short.push(x);
    if (id === 'host') S.hostChange = false;
    const v = vendor(id);
    S.deals[id] = { st: 'wait', key: v.key, at: Date.now(), tried: [...new Set([...(d ? d.tried : []), x])], nos: d ? d.nos || [] : [], was: { key: was.key, name: was.name, g: was.g, no: !!(d && d.no) }, ...(id === 'venue' ? { own: own() } : {}) };
    S.queue = S.queue.filter((q) => q.id !== id);
    if (S.talks[v.key]) S.talks[v.key].off = false;
    EV.post(v.key, id, 'me', letter(v)); ask(id, ms); if (id !== 'venue') return [];
    /* что стало с кейтерингом: словами для чата */
    const f = fixFood(later), c = f.catering; moved(L0, Object.keys(f), h0);
    return !c ? [] : c === 'off' ? ['Кейтеринг там только свой, поэтому прежнему отказал.'] : [`${EV.foodKind(EV.ven()) === 'none' ? 'Своего кейтеринга там нет' : 'Кейтеринг от этой площадки не помещается в бюджет'}, поэтому написал ещё одной компании: ${EV.nm(c)}, ${money(c.sum)}.`];
  }
  const recall = (id) => { const { key: k, st } = S.deals[id]; if (st !== 'no') EV.post(k, id, 'me', 'Спасибо! Планы поменялись, дату держать не нужно.'); S.talks[k].off = true; delete S.deals[id]; S.queue = S.queue.filter((q) => q.id !== id); };
  /* новая площадка может прийти со своей кухней или пустить чужую. later: кого человек оставил на потом, им сами не пишем */
  function fixFood(later) {
    const v = vendor('catering'), d = S.deals.catering;
    if (!v && d) { recall('catering'); return { catering: 'off' }; }
    if (v && !d && !later.includes('catering')) { mail(v, 7000); return { catering: v }; }
    return {};
  }
  /* площадка сменилась: остальные узнают новое место; у кого от него изменилась сумма, подтверждают заново */
  const moved = (was, skip, h0, say) => {
    const pl = EV.ven(), t = say || `Площадка поменялась: ${low(pl.name)}, ${EV.plc(pl)}.`; let i = 0;
    EV.vendors().forEach((v) => {
      const d = S.deals[v.id], o = was.find((y) => y.id === v.id); if (v.id === 'venue' || skip.includes(v.id) || !d || d.st === 'no' || !o || o.key !== v.key) return;
      /* с новой площадкой вечер короче или длиннее: ведущий смотрит, хватает ли пакета. Кто ещё не ответил, посчитает сразу под неё */
      const h1 = v.id === 'host' && d.st !== 'wait' ? lack(v) : h0, plus = v.id !== 'host' ? 0 : d.st === 'ask' ? d.plus : S.hostChange ? Math.max(5000, +S.hostChange) : 0;
      if (h1 !== h0 && (plus || h1 > h0)) {
        S.hostChange = false; Object.assign(d, { st: 'wait', at: Date.now() }); const base = vendor('host');
        EV.post(v.key, v.id, 'me', `${t} Вечер теперь ${h1 < h0 ? 'короче' : 'длиннее'}${plus ? ', посчитайте, пожалуйста, доплату заново.' : '. Посмотрите, пожалуйста, хватит ли пакета.'}`);
        S.queue.push({ at: Date.now() + 5000 + 1100 * ++i, id: 'host', key: v.key, ev: h1 ? 'ask' : 'ok', ...(h1 ? {} : { t: `Теперь пакета хватает, доплата не нужна. Сумма прежняя, ${money(base.sum)}, дата за вами.` }) });
      }
      else if (o.sum === v.sum) EV.post(v.key, v.id, 'me', `${t} Остальное без изменений.`); else resend([v.id], `${t} Сумма с ней ${money(v.sum)}. Подтвердите, пожалуйста.`, '', ++i);
    });
  };
  /* площадка начинает или перестаёт кормить: пишем ей и ждём ответ. Уже подтвердившая отвечает коротко */
  const tellVenue = () => {
    const d = S.deals.venue, o = own(), v = d && vendor('venue'); if (!v || d.st === 'no' || d.own === undefined || d.own === o) return false;
    const m = money(v.sum), w = low(v.what), left = `${/ и /.test(w) ? 'остаются' : 'остаётся'} ${w}, ${m}`;
    resend(['venue'], o ? `Кейтеринг тоже берём у вас: ${meal()}, ${EV.guestsTxt(S.brief.guests)}. Вместе с арендой ${m}. Подтвердите, пожалуйста.` : `Кейтеринг будет другой, у вас ${left}. Подтвердите, пожалуйста.`, d.st === 'ok' ? `${o ? `Подтверждаем: ${w}, ${m}` : `Хорошо, ${left}`}. Дата по-прежнему за вами.` : '');
    return true;
  };
  /* кейтеринг после отправки: прежнему отказ, новому заявка, площадке письмо, если она начинает или перестаёт кормить */
  function refood(x) {
    const s = S.b.catering, was = S.deals.catering, dv = S.deals.venue; if (dv && dv.own === undefined) dv.own = own();
    if (was) recall('catering');
    Object.assign(s, { pick: x, by: 1, off: false }); delete s.want; if (x !== 'own' && !s.short.includes(x)) s.short.push(x);
    const v = vendor('catering'); if (v) mail(v, 4000); const told = tellVenue();
    return v ? `Написал: ${EV.nm(v)}, ${money(v.sum)}.${told ? ' Площадку попросил подтвердить аренду без кейтеринга.' : was ? ' Прежним отказал.' : ''}` : `Кейтеринг теперь от площадки${told ? ', попросил её подтвердить новую сумму' : ''}.${was ? ' Прежним отказал.' : ''}`;
  }
  /* площадку, которой ещё не писали, поменяли прямо в смете: заявки, ставшие лишними, отзываем */
  EV.sentFix = () => { if (!S.sentAt) return; fixFood(['catering']); tellVenue(); };
  function apply(q) {
    const d = S.deals[q.id], v = vendor(q.id); if (!d || !v || d.key !== q.key) return null;
    if (q.ev === 'ok' || (q.ev === 'ask' && !lack(v))) { d.st = 'ok'; d.sum = v.sum; EV.post(v.key, q.id, 'them', q.t || okText(v), { q: 1 }); return q.id; }
    if (q.ev === 'ask') { d.st = 'ask'; d.plus = extra(v); EV.post(v.key, q.id, 'them', askText(v)); return q.id; }
    /* есть кем заменить в том же бюджете: переписка закрыта, заявка ушла следующему. Нет: ждём решения, ответ считается новым */
    const x = spares(q.id, d.tried)[0], fit = !!x && fitsIn(q.id, x), n = fit && keeps(q.id, x) ? x : null; d.no = true; d.nos = [...(d.nos || []), d.key.split('/')[1]]; d.dear = !x || n ? '' : !fit ? 'price' : own() ? 'own' : 'food'; EV.post(v.key, q.id, 'them', noText(v, q.why), n ? { q: 1 } : {});
    if (n) { S.talks[v.key].off = true; replace(q.id, n); } else d.st = 'no';
    return q.id;
  }

  /* ---------------- ход ответов: по часам, переживает перезагрузку ---------------- */
  let down = false;
  EV.pressed = () => down;
  addEventListener('pointerdown', () => { down = true; }, true);
  ['pointerup', 'pointercancel'].forEach((t) => addEventListener(t, () => setTimeout(() => { down = false; }, 60), true));
  function tick() {
    if (!S.sentAt || !S.queue || !S.queue.length || down) return;
    const now = Date.now(), due = S.queue.filter((q) => q.at <= now).sort((a, b) => a.at - b.at);
    if (!due.length) return;
    S.queue = S.queue.filter((q) => q.at > now);
    changed(due.map(apply).filter(Boolean));
  }
  setInterval(tick, 400);
  /* by: сделал сам человек, Брифик уже ответил */
  function changed(ids, by) {
    if (!ids.length) return;
    const v = EV.cur(); if (!by) EV.sentHint(); EV.drawTabs();
    if (v === 'project') keepFocus(() => EV.sentPage(ids)); else if (v === 'messages' && EV.talksLive) EV.talksLive(ids, by); else if (by && v === 'plan') keepFocus(() => EV.redrawPlan()); else if (by && (v === 'item' || v === 'list')) keepFocus(() => VIEWS[v](EV.args()));
    EV.persist();
  }
  /* перерисовка не должна отбирать фокус с кнопки */
  function keepFocus(fn) {
    const a = document.activeElement, pg = $('#page'), sel = a && pg.contains(a) ? ['data-act', 'data-go'].filter((k) => a.hasAttribute(k)).map((k) => `[${k}="${CSS.escape(a.getAttribute(k))}"]`).join('') + (a.dataset.v ? `[data-v="${CSS.escape(a.dataset.v)}"]` : '') : '';
    fn(); const b = sel && $(sel, pg); if (b) b.focus({ preventScroll: true });
  }
  EV.keepFocus = keepFocus;

  /* ---------------- страница мероприятия после отправки ---------------- */
  /* n: с кем уже говорили или договорились; rest: кого ещё не спрашивали */
  const count = () => { const L = EV.vendors(), M = L.filter(stage), st = (x) => M.filter((v) => stage(v) === x); return { L, n: M.length, rest: S.past ? [] : L.filter(quiet), ok: st('ok').length, wait: st('wait'), ask: st('ask')[0], no: st('no')[0] }; };
  EV.dealCount = count;
  /* сутки у каждого свои: считаем от последнего письма, на которое ждём ответ */
  const until = () => { const t = new Date(Math.max(S.sentAt || 0, ...count().wait.map((v) => ((S.deals || {})[v.id] || EV.ansAt(v.key) || {}).at || 0)) + DAY), n = new Date(), same = (a, b) => a.toDateString() === b.toDateString(); return `${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')} ${same(t, n) ? 'сегодня' : same(t, new Date(+n + DAY)) ? 'завтра' : EV.dayShort(t)}`; };
  const ROLE = { venue: ['другую площадку', 'Площадка'], catering: ['другой кейтеринг'], host: ['другого ведущего'], photo: ['другого фотографа'], video: ['другого видеографа'], music: ['других музыкантов'], coord: ['другого координатора'], decor: ['другого декоратора'], tech: ['другой прокат'] };
  const other = (id) => (ROLE[id] || ['замену'])[0];
  EV.otherOf = other;
  /* почему замену выбирает человек */
  const rival = (v) => ({ own: 'у остальных нет своего кейтеринга', food: 'остальные не пускают ваш кейтеринг' })[(S.deals[v.id] || {}).dear] || 'остальные дороже';
  EV.leftTxt = (v) => ((S.deals[v.id] || {}).dear ? `${rival(v)}, выбрать лучше вам` : 'других свободных нет');
  EV.dealTxt = (d) => (!d ? 'Ещё не спрашивали' : d.st === 'ok' ? 'Подтверждено' : d.st === 'ask' ? 'Ждёт вашего ответа' : d.st === 'no' ? 'Дата занята' : 'Ждём ответ');
  const stHTML = (d) => `<span class="ds ds--${d ? d.st : 'off'}">${d && d.st === 'ok' ? icon('i-check', 16) : ''}${EV.dealTxt(d)}</span>`;
  EV.dealSt = stHTML;
  /* то же словами в ответах Брифика, вместе с теми, кого спросили по одному */
  const stTxt = (v) => low(EV.dealTxt(S.deals[v.id] || (stage(v) ? { st: stage(v) } : null)));
  /* одна и та же кнопка во всех местах, где виден подрядчик, которого ещё не спрашивали: открывает окно с готовым вопросом */
  EV.oneBtn = (id, cls = 'btn--soft btn--sm') => { const v = vendor(id); return v && v.key.includes('/') ? `<button class="btn ${cls}" type="button" data-act="contact" data-v="${v.key}">Узнать доступность</button>` : ''; };
  /* после мероприятия: смета, строка об отзывах и все, кто работал */
  EV.sentPage = () => EV.page(`${EV.head()}${EV.mnyHTML(EV.est())}${EV.lateHTML()}`);

  /* ---------------- решения ---------------- */
  ACT.agree = (el) => EV.agree(el.dataset.v);
  EV.agree = (id, text) => {
    const d = S.deals[id], v = vendor(id); if (!d || d.st !== 'ask') return;
    const more = lk(v)[3]; S.hostChange = d.plus; S.hostMore = more; d.st = 'ok'; d.sum = v.sum + d.plus;
    /* согласились на условия, значит на этом подрядчике и остановились */
    if (!EV.settled(v.key)) EV.settle(v.key);
    EV.post(v.key, id, 'me', text || `Согласны, добавляем ${more}.`); EV.reply(v.key, id, `Спасибо! ${cap(EV.whenPrep())} за вами, ${money(vendor(id).sum)}. Перед сценарием предлагаю созвониться.`, { q: 1, ms: 2000 });
    changed([id]);
  };
  const newSum = (id, x) => `итог ${money(EV.totalWith(['venue', 'catering', 'decor'].includes(id) ? id : 'team', x, id))}`;
  /* up: сколько гостей будет теперь, если прежняя площадка им мала */
  ACT.swap = (el, up) => {
    const id = typeof el === 'string' ? el : el.dataset.v;
    const d = S.deals[id], cur = slotOf(id).pick;
    /* у кейтеринга площадки своей заявки нет, о нём знает она. Вернуться можно к любому, кто сам не отказал */
    const eat = id === 'catering' && !!S.sentAt && !EV.free(id), used = d && !eat ? d.nos || [] : [];
    if (typeof up !== 'number') up = 0;
    /* кто подтвердил дату сам, от числа гостей не зависит: список остаётся прежним */
    const as = (fn) => { if (!up) return fn(); const o = S.open; try { return EV.withBrief({ ...S.brief, guests: up, guestsKnown: true }, fn); } finally { S.open = o; } };
    const L = as(() => { const mine = spares(id, used); return [...mine, ...poolOf(id).map((x) => x.id).filter((x) => x !== cur && !mine.includes(x) && !used.includes(x) && freeOn(id, x)).slice(0, 4)].sort((x, y) => (y === 'own') - (x === 'own')); });
    const nm = (x) => { const m = getOf(id, x); return `<button class="row row--v row--m" type="button" data-x="${x}">${face({ photo: id === 'venue' || id === 'catering' ? m.photos[0] : m.photo || m.work, ini: m.ini })}<span class="row__t"><b>${esc(m.name)}</b><small>${ty(esc(id === 'venue' ? `${EV.placeOf(m)}, до ${m.cap} гостей${EV.need('catering') && EV.foodKind(m) === 'only' ? ', кейтеринг только от площадки' : ''}` : id === 'tech' ? m.about : id !== 'catering' ? packW(m) : m.own ? 'Готовит кухня площадки' : EV.cMenu(m).split(':')[0]))}</small></span><span class="row__p"><b class="num">${id === 'catering' ? money(EV.withPick(id, x)) : money(id === 'venue' ? m.price : EV.mPrice(m))}</b><small>${ty(as(() => newSum(id, x)))}</small></span></button>`; };
    const w = EV.modal(L.length ? `<h2 class="mdl__t">Выберите ${other(id)}</h2><p class="mdl__s">${ty(`${up ? `На ${EV.guestsTxt(up)}. ` : ''}${d || eat ? 'Напишем сразу, ответят за сутки' : 'Под ценой указан новый итог всей сметы'}`)}</p><div class="rows">${L.map(nm).join('')}</div>` : `<h2 class="mdl__t">Свободных больше нет</h2><p class="mdl__s">${ty(`${cap(EV.whenPrep())} заняты все, кто подходит вам по условиям`)}</p><div class="mdl__f"><button class="btn btn--dark btn--block" type="button" data-go="messages/brifik">Написать Брифику</button></div>`, { label: `Выберите ${other(id)}` });
    $$('[data-x]', w).forEach((b) => b.addEventListener('click', () => {
      const x = b.dataset.x, was = vendor(id); let first, note = [];
      if (up) Object.assign(S.brief, { guests: up, guestsKnown: true });
      if (eat) first = refood(x);
      /* заявки ещё не было: меняем только смету */
      else if (!d) EV.put(`${id}/${x}`);
      else {
        if (d.st !== 'no') EV.post(was.key, id, 'me', d.st === 'wait' ? 'Планы поменялись, мы выбрали другой вариант. Спасибо!' : 'Спасибо за ответ! Мы выбрали другой вариант.'); S.talks[was.key].off = true;
        note = replace(id, x, 4000); S.deals[id].was = null;
      }
      const v = vendor(id) || vendor('venue'), more = up ? rebrief(id) : [], got = `${money(v.sum)}${id === 'venue' && own() ? ' вместе с кейтерингом' : ''}`; EV.closeModal();
      EV.say([[first || `${d ? 'Написал' : 'Поставил в смету'}: ${EV.nm(v)}, ${got}.`, ...note, `Итог сейчас ${money(EV.total())}.`].join(' '), ...more], []);
      /* человек остаётся там, где менял: в «Плане», на странице варианта, в смете */
      if (EV.cur() === 'messages') nav(`messages/${v.key}`); else { changed([v.id], 1); if (d || eat) EV.toast(ty(esc(x === 'own' ? 'Кейтеринг теперь от площадки' : `Написали: ${EV.nm(v)}, ${got}`))); }
      EV.drawTabs(); EV.persist();
    }));
  };
  /* роль больше не нужна. fn: что ещё поменять в самой смете */
  EV.dropRole = (id, fn) => {
    const v = vendor(id); if (!v) return null;
    const was = EV.vendors(), h0 = vendor('host') ? lack(vendor('host')) : 0; if (fn) fn();
    if (id === 'venue') EV.dropVenue(); else Object.assign(slotOf(id), { off: true, by: 1 });
    if (S.deals[id]) recall(id);
    if ((S.chosen || {})[id]) EV.unsettle(id);
    /* площадка теперь своя: остальные узнают про новое место, новый кейтеринг заказчик подтверждает сам */
    if (id === 'venue' && S.sentAt) moved(was, Object.keys(fixFood(['catering'])), h0, 'Площадка у нас теперь своя, адрес пришлём.');
    return v;
  };

  /* ---------------- правки после отправки ---------------- */
  /* новые условия уходят тем, кого они касаются; каждый подтверждает заново */
  function resend(ids, text, t, i = 0) {
    ids.forEach((id) => {
      const v = vendor(id), d = v && S.deals[id]; if (!d) return;
      d.st = 'wait'; d.no = false; d.was = null; d.at = Date.now(); if (id === 'venue') d.own = own(); S.hinted = 'wait'; S.queue = S.queue.filter((q) => q.id !== id);
      EV.post(v.key, id, 'me', text);
      const pl = id === 'venue' && EV.venue(S.b.venue.pick), why = pl && EV.busyOnDate(pl) ? 'date' : pl && pl.cap < S.brief.guests ? 'cap' : '';
      S.queue.push({ at: Date.now() + 2600 + 1100 * i++, id, key: v.key, ev: why ? 'no' : 'ok', why, ...(t && !why ? { t } : {}) });
    });
  }
  function rebrief(skip) {
    const o = S.sentBrief, b = S.brief, out = [];
    if (b.dateMode !== 'date' || !b.date) {
      const none = b.dateMode !== 'date'; Object.assign(b, { dateMode: 'date', date: o.date, year: o.year, month: o.month, season: null });
      if (none) out.push(`Подрядчикам нужен точный день. Оставил ${EV.whenPrep()}.`);
    }
    const L = EV.vendors(), all = L.map((v) => v.id).filter((id) => id !== skip && S.deals[id]), part = L.some((v) => !S.deals[v.id]), day = b.date !== o.date, g = b.guests !== o.guests, f = b.format !== o.format;
    if (day) { if (EV.retask) EV.retask(); resend(all, `Планы поменялись: новая дата ${EV.whenTxt()}${g ? `, ${EV.guestsTxt(b.guests)}` : ''}. Подтвердите, пожалуйста.`); out.push(`Отправил новую дату, ${EV.whenPrep()}, ${part ? 'тем, кому уже писали' : 'всем'}. Каждый подтвердит её заново.`); }
    else if (g || f) {
      const ids = all.filter((id) => (g ? ['venue', 'catering', 'decor', 'tech'] : ['venue', 'catering']).includes(id) && (id !== 'venue' || g || own()));
      const what = [g ? EV.guestsTxt(b.guests) : '', f ? low(b.format) : ''].filter(Boolean).join(', ');
      resend(ids, `Уточнение: ${what}. Пересчитайте, пожалуйста, и подтвердите.`);
      out.push(!ids.length ? `Учёл: ${what}.` : ids.length < 3 ? `Передал: ${ids.map((id) => low(vendor(id).role)).join(', ')}. Ответ придёт в сообщения.` : `Передал изменения тем, кого они касаются: ${ids.map((id) => low(vendor(id).role)).join(', ')}.`);
    }
    const add = [...b.conds.filter((c) => !o.conds.includes(c)), ...(b.wishes || []).filter((c) => !o.wishes.includes(c))];
    if (add.length) { all.forEach((id) => EV.post(vendor(id).key, id, 'me', `Ещё одно пожелание: ${low(add.join(', '))}.`)); out.push(part ? 'Пожелание передал тем, кому уже писали.' : 'Пожелание передал всем подрядчикам.'); }
    S.sentBrief = snapBrief(); EV.drawTabs();
    return out;
  }
  const onBrief0 = EV.onBrief;
  EV.onBrief = (from, dropped, v0) => {
    if (!S.sentAt) { onBrief0(from, dropped, v0); return; }
    const out = rebrief(), t = EV.total();
    if (from && from !== t) out.push(`Итог ${money(t)} вместо ${money(from)}.`);
    if (out.length) EV.say(out);
  };

  /* ---------------- Брифик после отправки ---------------- */
  /* подтверждения и отказы видны на странице свадьбы, в счётчик идёт только то, что ждёт человека */
  EV.unread = () => Object.values(S.talks || {}).filter((k) => !k.off && k.msgs.slice(k.read).some((m) => m.w === 'them' && !m.q)).length;
  EV.sentChips = () => {
    const c = count();
    if (c.ask) return ['Согласиться на доплату', ANEW[c.ask.id] || cap(other(c.ask.id))];
    if (c.no) return ['Показать варианты'];
    const pc = EV.planChips && EV.planChips(); if (pc) return pc;
    return ['Что дальше?'];
  };
  /* одна подсказка на событие: не повторяется ни после ответа, ни после перезагрузки */
  EV.sentHint = () => {
    if (S.past) return;
    const c = count(), n = c.L.find((v) => { const d = S.deals[v.id]; return d && d.was && d.was.no && !d.was.told; }), sw = n && S.deals[n.id], L = S.chat, m = L[L.length - 1], hint = S.hinted || '';
    if (!c.n || (m && m.w === 'u')) return;
    const ph = !c.ask && !c.no && !c.wait.length && S.planSeen && EV.planHint && EV.planHint(), key = ph ? ph.key : c.ask ? `ask/${c.ask.id}` : c.no ? `no/${c.no.id}` : !c.wait.length ? allKey(c) : sw ? `sw/${sw.key}` : !hint || hint.startsWith('item/') ? 'go' : /^(?:ask|no)\//.test(hint) ? 'wait' : hint;
    if (key === S.hinted && m) { if (m.auto) m.c = EV.sentChips().filter(Boolean).slice(0, 3); return; }
    S.hinted = key; if (key.startsWith('sw/')) sw.was.told = 1;
    /* только что ответил человеку: подсказку плана поверх ответа не ставим */
    if (ph) { if (!m || m.auto || Date.now() - (m.at || 0) > 1500) EV.say(ph.t); return; }
    EV.say({
      go: [`Написал${c.wait.length > 1 ? ` ${to(c.wait.length)}. Если кто-то откажется` : '. Если откажут'}, сам спрошу следующего из ваших вариантов.`],
      wait: ['Ждём остальные ответы, от вас сейчас ничего не нужно.'],
      [allKey(c)]: [allTxt(c), nextAll()],
    }[key] || (c.ask ? [`${c.no || c.wait.length ? 'Ведущий ждёт вашего решения.' : 'Осталось одно решение.'} ${EV.nm(c.ask)} просит ${money(S.deals[c.ask.id].plus)} за ${lk(c.ask)[3]}: без доплаты финал придётся сокращать.`] : c.no ? [(S.deals[c.no.id] || {}).dear ? `${EV.nm(c.no)}: дата занята. ${cap(rival(c.no))}, поэтому выбрать лучше вам. Подобрал варианты, посмотрите.` : `${EV.nm(c.no)}: дата занята, а следующих в списке больше нет. Подобрал ещё, посмотрите.`] : [`${EV.nm(sw.was)} ${gv(sw.was, ['занят', 'занята', 'занято', 'заняты'])} ${EV.whenPrep()}. Написал следующему в списке: ${EV.nm(n)}, ${money(n.sum)}. Итог сейчас ${money(EV.total())}.`]));
  };
  const allKey = (c) => (c.rest.length ? `all/${c.n}` : 'all');
  /* ответ подрядчика ещё не выбор: кто ответил и кого заказчику осталось выбрать */
  const toPick = () => EV.vendors().filter((v) => stage(v) === 'ok' && !EV.pickedIn(v.id)).map((v) => v.id);
  const pickTxt = (L = toPick()) => (L.length < 4 ? EV.partsTxt(L, 2) : `${L.length} ${plural(L.length, PEOPLE)}`);
  const allTxt = (c) => {
    const L = toPick(), v = c.L.find(stage); if (c.n > 1) return L.length ? `Ответили все. Осталось выбрать ${pickTxt(L)}.` : 'Все ответили, и все выбраны.';
    return `${EV.nm(v)} ${gv(v, ['ответил', 'ответила', 'ответило', 'ответили'])}: дата свободна.${L.length ? ` Если всё устраивает, выберите ${pickTxt(L)}.` : ''}`;
  };
  const nextAll = () => `${toPick().length ? 'Потом' : 'Дальше'} договоры${S.deals.venue ? '. Начните с площадки' : ''}: пока нет договора и предоплаты, дату держат только на словах.`;
  const OUT = { video: 'видеографа', music: 'музыкантов', coord: 'координатора' };
  const ANEW = { venue: 'Другая площадка', catering: 'Другой кейтеринг', host: 'Другой ведущий', photo: 'Другой фотограф', decor: 'Другой декоратор', tech: 'Другой прокат' }; EV.anew = ANEW;
  /* последние слова Брифика там, где с ним сейчас говорят */
  const saidB = () => [...((EV.cur() === 'messages' && EV.args()[0] === 'brifik' ? (S.bf || {}).L : S.chat) || [])].reverse().find((m) => m.w === 'b') || {}, saidTxt = () => [].concat(saidB().t || []).join(' ').trim();
  EV.saidTxt = saidTxt;
  EV.payOn = () => { const a = S.sentAt && count().ask; return !!a && (/доплат|(?:^|[^а-яё])просит(?![а-яё])|до финала/i.test(saidTxt()) || (saidB().rows || []).includes(a.key)); };
  /* на что ответит «да»: первая подсказка под вопросом «Отозвать заявку?», «Спросить?», «Передать?» */
  EV.yesTo = () => { const t = saidTxt(), c = saidB().c || []; return c.length && (/(?:^|[.!»] )(?:Отозвать|Передать|Спросить|Перенести|Добавить|Поставить|Отправить)(?: [^?]*)?\?$/.test(t) || (c.length === 1 && /^Можно\. /.test(t))) ? c[0] : ''; };
  /* «Ведущий Дмитрий Орлов», «Видеограф, студия «Минута»» */
  const who = (v) => `${v.role}${/«/.test(EV.nm(v)) ? ',' : ''} ${EV.nx(EV.nm(v))}`;
  EV.sentAnswer = (t, w, x = {}) => {
    const T = x.T || ` ${t} `, q = x.q, raw = x.raw || t, la = EV.lateAnswer && EV.lateAnswer(t, T, w, q); if (la) return la;
    if (S.past) return (x.n && x.n()) || EV.planAnswer(t, w, x) || EV.fact(T, w, q);
    const c = count(), id = w === 'concept' ? 'decor' : w, fed = id === 'catering' && EV.feeds(), v = id && vendor(fed ? 'venue' : id), wt = (l) => (l.length > 4 ? `Ждём ответа от ${l.length} подрядчиков` : `Ждём: ${l.map((y) => low(y.role)).join(', ')}`);
    const words = T.trim().split(' ').length;
    const swap = (k, up) => { setTimeout(() => ACT.swap(k, up), 200); return { t: `${k === 'catering' ? 'Выберите кейтеринг' : S.deals[k] ? 'Выберите, кому написать' : 'Выберите, кого поставить в смету'}. Под ценой указан новый итог.` }; };
    const big = T.match(/ другая площадка на (\d+) гост/); if (big) return { ...swap('venue', +big[1]), c: [] };
    /* кого ещё не спрашивали: «напиши остальным», «отправь заявку фотографу», «кому не отправили?» */
    const later = c.rest.length ? `Ещё не спрашивали: ${c.rest.map((y) => low(y.role)).join(', ')}.` : '';
    if (!id && (/ (?:не отправ[а-я]*|не ушл[аои]|без заявк[а-я]*|не разосла[а-я]*) /.test(T) || (q && / (?:все|всем) /.test(T) && / (?:заявк[а-я]*|отправ[а-я]*|ушли|разосла[а-я]*) /.test(T)))) return { t: later || 'Написали всем, кто в смете.', c: c.rest.length ? ['Написать остальным'] : [] };
    /* «кто отказался?», «почему другой видеограф?», «куда делся прежний?» */
    const lost = Object.keys(S.deals).filter((k) => (!id || k === (v || {}).id) && EV.gone(k).length), lostC = c.no && lost.includes(c.no.id) ? [ANEW[c.no.id] || cap(other(c.no.id))] : [];
    if ((/ (?:отказал[а-я]*|отказы|отказов|отказ|занят[аоы]?|заболел[а-я]*|пропал[а-я]*|молч(?:ит|ат)|не (?:смо|отвеча|прий?д|прие)[а-я]*) | не (?:может|могут)(?: в этот день)? $/.test(T) && (v || / (?:кто|кого|были|есть|много) /.test(T)) && !/ (?:если|я|мы) /.test(T))
      || (lost.length && v && / (?:почему|зачем|куда|где|что) /.test(T) && / (?:друг[а-я]*|нов[а-я]*|прежн[а-я]*|прошл[а-я]*|предыдущ[а-я]*|поменял[а-я]*|сменил[а-я]*|заменил[а-я]*|дел(?:ся|ась|ось|ись)|пропал[а-я]*|случилось) /.test(T)))
      return { t: lost.length ? lost.map((k) => EV.goneTxt(k)) : v ? `${who(v)}: ${stTxt(v)}.` : c.wait.length ? `Пока никто не отказался. ${wt(c.wait)}.` : 'Никто не отказался.', c: !lost.length && v && !q ? [`Написать ${EV.datOf(v.id)}`, ANEW[v.id] || cap(other(v.id))] : lostC };
    if (!q && c.rest.length && ((/ (?:отправ[а-я]*|разошли[а-я]*|пошли|пошлите) /.test(T) && (/ (?:заяв[а-я]*|остальн[а-я]*|всем) /.test(T) || (v && words < 3))) || (words < 5 && / (?:напиш[а-я]*|написать|спроси[а-я]*) (?:всем |всех )?остальны[а-я]+ /.test(T)) || / узна[а-я]* доступность /.test(T))) {
      const o = v || (!id && c.rest.length < 2 && c.rest[0]);
      if (o && stage(o)) return { t: `Уже спросили. ${who(o)}: ${stTxt(o)}.` };
      if (o && EV.sendOne(o.id)) return { t: wroteTxt([o]) };
      if (!id) { const L = c.rest; if (ACT.sendAll()) return { t: wroteTxt(L) }; }
    }
    /* «скажи фотографу, что…» уходит сразу */
    const one = v && raw.trim().match(/^(?:передай|передайте|скажи|скажите|напиши|напишите|сообщи|сообщите|попроси|попросите)\s+\S+(?:\s\S+)?[\s,:]+(что|чтобы)\s+(.{4,})$/i);
    if (one && EV.isRude(one[2])) return { t: EV.NOSEND };
    if (one) { const tx = one[1].toLowerCase() === 'что' ? cap(one[2]) : `Хотим, чтобы ${one[2]}`; setTimeout(() => ACT.talkAsk({ dataset: { v: tx } }), 380); return { t: `Передал: ${EV.nm(v)}.`, go: `messages/${v.key}`, c: [] }; }
    /* «что написал ведущий?», «покажи переписку с фотографом» */
    const y0 = v || (x.k && vendor(x.k)), box = y0 && (S.talks || {})[y0.key], last = box && [...box.msgs].reverse().find((m) => m.w === 'them');
    if (last && / (?:что|чего) /.test(T) && / (?:написал[аио]?|пишет|пишут|сказал[аио]?|говорит|говорят|ответил[аио]?|отвечает|отвечают|просит|просят) /.test(T) && !/ если /.test(T)) return { t: [`${who(y0)}: ${stTxt(y0)}. Последнее сообщение:`, last.t] };
    if (y0 && / (?:переписк[а-я]*|диалог[а-я]*|чат[а-я]{0,2}) /.test(T)) return { t: `Открыл переписку: ${EV.nm(y0)}.`, go: `messages/${y0.key}`, c: [] };
    /* подрядчик ждёт решения о доплате. Короткое «да», «нет» и «почему?» о ней, только если о ней и шла речь */
    if (c.ask && (!id || id === c.ask.id) && (!x.n || x.k === c.ask.id)) {
      const on = / (?:доплат|доплач|проси)/.test(T) || EV.payOn(), again = /^Согласиться на доплату\?/.test(saidTxt()), ack = /^ (?:(?:хорошо|ок|окей|ладно|отлично) )+$/.test(T);
      if (q && / (?:без доплат[а-я]*|не доплачива[а-я]*|не доплат[а-я]*|не плат[а-я]*|не соглас[а-я]*|не соглаш[а-я]*|отка(?:з|зать|заться|жу|жем|жусь|жемся|зываюсь|зываемся)) /.test(T) && (on || / доплат| доплач/.test(T))) return { t: `Без доплаты ${EV.nm(c.ask)} работает ${pack(c.ask)}, до финала не хватает ${lk(c.ask)[0]}. Можно закончить раньше или выбрать ${other(c.ask.id)}.`, c: ['Согласиться', ANEW[c.ask.id] || cap(other(c.ask.id))] };
      if ((on && / (?:за что|почему|зачем) /.test(T) && (!x.n || / (?:доплат|доплач|проси)/.test(T))) || (/ доплат/.test(T) && / (?:что за|узна[а-я]*|расскажи[а-я]*|объясни[а-я]*|поясни[а-я]*|какая|какую|сколько|откуда|про) /.test(T))) return { t: `В пакете ${pack(c.ask)}, до финала не хватает ${lk(c.ask)[0]}. ${lk(c.ask)[2]} ${money(S.deals[c.ask.id].plus)}.` };
      const no = / (?:не согла[сш][а-я]*|без доплат[а-я]*|не (?:готов[а-я]* )?допла[а-я]+|доплат[а-я]* не (?:буд|хо)[а-я]*) /.test(T)
        || (on && (/^ (?:(?:нет|мы|я|спасибо|пожалуй|это|нам|мне) )*(?:не (?:хочу|хотим|подходит|будем|буду|готовы?|надо|нужно)|отказ[а-я]*|нет)(?: (?:доплачивать|платить|соглашаться|спасибо|нам|мне|это|дорого|больше|столько))* $/.test(T) || (!id && / друг(?:ого|ой|их|ую) /.test(T))))
        || (id === c.ask.id && / (?:не подходит|не нравится|не устраивает|(?:не хочу|не хотим) (?:этого|его|такого)) /.test(T));
      const yes = / (?:согласен|согласна|согласны|согласиться|соглашаюсь|соглашаемся|соглашайся|доплатим|доплачу|доплатить|доплачиваем) /.test(T) || (on && (again || !ack) && /^ (?:(?:да|хорошо|ок|окей|ладно|давай|давайте|подходит|можно|конечно|отлично|пусть) )+$/.test(T));
      if (!q && no) return swap(c.ask.id);
      if (!q && yes) {
        ACT.agree({ dataset: { v: c.ask.id } });
        if (count().wait.length) return { t: 'Согласие отправил, дата закреплена. Ждём остальных.', c: ['Что дальше?'] };
        /* то же самое план уже не повторяет */
        S.hinted = allKey(c); return { t: [`Согласие отправил, дата закреплена. ${allTxt(c)}`, nextAll()], c: ['Что проверить в договоре?'] };
      }
      /* короткое «да» или «не хотим» без темы: ждёт решения только доплата, о ней и уточняем */
      if (!q && !id && ((on && ack) || /^ (?:(?:да|нет|давай|давайте|можно|не хочу|не хотим|не подходит|не будем|не буду|конечно|подходит) )+$/.test(T))) return { t: `Согласиться на доплату? ${EV.nm(c.ask)} просит ${money(S.deals[c.ask.id].plus)} за ${lk(c.ask)[3]} до финала.`, c: ['Согласиться', ANEW[c.ask.id] || cap(other(c.ask.id))] };
    }
    if (!id && !q && /^ (?:(?:давай|давайте|хочу|хотим|нужен|нужна|нужны|лучше|покажи|предложи|найди|подбери) )?друг(?:ой|ого|ую|их|ие) $/.test(T)) {
      const M = c.L.filter((v) => S.deals[v.id] && ANEW[v.id]).slice(0, 3); if (M.length) return { t: 'Кого поменять?', c: M.map((v) => ANEW[v.id]) };
    }
    /* «как дела?», «всё ли в порядке?» */
    if (!id && EV.HOWIS.test(T) && (q || / как /.test(T))) return c.ask || c.no ? { t: `Всё по плану, не хватает вашего решения. ${c.ask ? `${EV.nm(c.ask)} ждёт ответа о доплате.` : `Нужно выбрать ${other(c.no.id)}.`}` } : { t: c.wait.length ? `Всё по плану. ${wt(c.wait)}. На ответ у них время до ${until()}.` : `Всё по плану. ${allTxt(c)}${later ? ` ${later}` : ''}` };
    if ((/ (?:что|куда|а) дальше | что (?:теперь|потом) | (?:следующий|какой) шаг /.test(T) || EV.TODO.test(T)) && !/ если /.test(T)) {
      if (c.ask || c.no) return { t: c.ask ? `Ответьте на доплату: ${c.ask.name} ждёт. Остальное я веду сам.` : `Нужно выбрать ${other(c.no.id)}, остальное я веду сам.` };
      if (c.wait.length) return { t: `Сейчас от вас ничего не нужно. ${wt(c.wait)}. Когда ответят, выберите, с кем договариваетесь.` };
      const nt = S.planSeen && EV.nextSay();
      return { t: nt || (S.planSeen ? `Все задачи закрыты. Осталось дождаться ${P().w.gen}.` : `${toPick().length ? `Осталось выбрать ${pickTxt()}, потом` : 'Дальше'} договоры и предоплаты. ${later || 'Открыл план: задачи стоят по порядку.'}`), go: 'plan', c: [] };
    }
    /* «свободна ли площадка» после отправки: дату уже держат или ещё отвечают */
    if (q && !x.n && / свобод(?:на|ен|но|ны) /.test(T) && !EV.got(raw).dateMode) { const y = v || (!id && vendor('venue')), d = y && (S.deals[y.id] || (stage(y) && { st: stage(y) })), pl = y && y.id === 'venue', kind = y && !pl && /^«/.test(EV.nm(y)), g = kind ? {} : y, who = y && (pl ? `площадка ${EV.venue(S.b.venue.pick).short}` : kind ? `${low(y.role)} ${EV.nm(y)}` : EV.nx(EV.nm(y))); if (!y && OUT[id]) return { t: `${cap(OUT[id])} в смете нет.` }; if (y && !d) return { t: 'Пока не знаю, ещё не спрашивали. Спросить?', c: [`Узнать доступность: ${low(y.role)}`] }; if (d) return { t: d.st === 'ok' || d.st === 'ask' ? `Да, ${who} ${gv(g, ['держит', 'держит', 'держит', y.id === 'music' ? 'держат' : 'держит'])} для вас ${EV.whenTxt().replace(/\s\d{4}$/, '')}.` : d.st === 'no' ? `Нет, ${who} в этот день ${pl ? 'занята' : gv(g, ['занят', 'занята', 'занято', 'заняты'])}.` : `${cap(who)} ещё не ${pl ? 'ответила' : gv(g, ['ответил', 'ответила', 'ответило', 'ответили'])}. На ответ есть время до ${until()}.` }; }
    /* «напомни им», «поторопи ведущего»: напоминать не нужно, на ответ у каждого сутки */
    if (!q && / (?:поторопи[а-я]*|подгони[а-я]*|напомни(?:те)? (?:им|ему|ей|всем|ведущему|фотографу|видеографу|площадке|декоратору|координатору|кейтерингу|прокату|dj|музыкантам|подрядчикам)) /.test(T) && !/ (?:что|про|об|о) /.test(T)) return { t: v && stage(v) && stage(v) !== 'wait' ? `${who(v)}: ${stTxt(v)}.` : c.wait.length ? `На ответ у подрядчиков 24 часа, до ${until()}. Кто не успеет, того заменю из ваших вариантов.` : 'Напоминать некому: ответили все.' };
    if (/ (?:сколько (?:еще )?ждать|долго (?:еще )?ждать|когда (?:они |все |мне )?ответ[а-я]*|когда (?:[а-я]+ )?(?:придет|придут|будет|будут) ответ[а-я]*) /.test(T)) return { t: c.wait.length ? `На ответ у подрядчиков 24 часа, до ${until()}. ${wt(c.wait)}.` : c.ask ? `Ответили все. ${EV.nm(c.ask)} ждёт вашего решения по доплате.` : `${allTxt(c)}${later ? ` ${later}` : ''}` };
    if (/ (?:кто (?:еще )?(?:не )?ответ[а-я]*|статус[а-я]*|ответил[а-я]*|подтвердил[а-я]*|как там|что с заявк[а-я]*|(?:что|чего) (?:там )?(?:говорят|пишут|написали|нового)|новости|кто (?:то |нибудь |мне |нам )*(?:писал|написал|пишет)) /.test(T) && !/ гост/.test(T)) {
      if (v) return { t: `${who(v)}: ${stTxt(v)}.` };
      const all = c.wait.length && c.wait.length === c.n ? 'Пока никто не ответил: на ответ у подрядчиков 24 часа.' : c.wait.length ? `${c.n - c.wait.length === 1 ? 'Ответил' : 'Ответили'} ${c.n - c.wait.length} из ${c.n}. ${wt(c.wait)}.` : c.ask ? `${c.n > 1 ? 'Ответили все. ' : ''}${EV.nm(c.ask)} ждёт вашего решения по доплате.` : `${allTxt(c)}${later ? ` ${later}` : ''}`;
      return { t: [all, ...lost.filter((k) => (c.no || {}).id === k || / (?:нового|новости|статус[а-я]*|как там|что с заявк[а-я]*) /.test(T)).map((k) => EV.goneTxt(k))] };
    }
    if (/ показать вариант/.test(T) && c.no) { setTimeout(() => ACT.swap(c.no.id), 200); return { t: 'Вот кто ещё свободен в этот день.' }; }
    const pa = EV.planAnswer(t, w, x); if (pa) return pa;
    if (x.n) { const r = x.n(); if (r) return r; }
    const F = EV.fact(T, w, q); if (F) return F;
    if (/ (?:договор(?!ил|ен|им)[а-я]*|предоплат[а-я]*|задач[а-я]*|план|плане|плану) /.test(T)) return { t: 'Открыл план: договоры, предоплаты и сроки.', go: 'plan', c: [] };
    if (/ (?:напиши|написать|позвон[а-я]*|связаться|контакт[а-я]*|телефон[а-я]*) /.test(T) && v) return { t: `Открыл переписку: ${EV.nm(v)}. Там же телефон.`, go: `messages/${v.key}`, c: [] };
    if (/ (?:друг(?:ой|ая|ую|ие|ого|их)|замени[а-я]*|поменя[а-я]*|смени[а-я]*|сравн[а-я]*|еще вариант[а-я]*|вариант[а-я]*|дешевле|подешевле|не нравится|покажи|покажите|показать) /.test(T) && v) return fed && EV.foodKind(fed) === 'only' ? { t: `${fed.short} работает только со своим кейтерингом. Другой можно пригласить вместе с другой площадкой.`, c: ['Другая площадка'] } : swap(id);
    if (/ (?:дешевл[а-я]*|подешевле|сэконом[а-я]*|уложи[а-я]*|дорого) /.test(T) && !v) return { t: [`${c.wait.length ? 'Цены уже у подрядчиков на подтверждении' : 'Цены подрядчики уже подтвердили'}, но сэкономить ещё можно.`, 'Замените кого-то из команды: у каждого варианта указан новый итог.'], c: ['Другой ведущий', 'Другой видеограф'].filter((y) => vendor(/ведущ/.test(y) ? 'host' : 'video')) };
    if (/ (?:ближе|поближе|ночевк[а-я]*|свой кейтеринг|свою кухню) /.test(T)) return EV.unsent().some((y) => y.id === 'venue') ? swap('venue') : { t: `${vHeld()} Если хотите другую, посмотрите варианты: напишу сразу.`, c: ['Другая площадка'] };
    const all = raw.trim().match(/^(?:передай|передайте|передать|скажи|скажите|напиши|напишите|сообщи|сообщите)\s+всем(?:\s+подрядчикам)?[\s,:]*(?:что\s+)?(.{4,})$/i);
    if (all) S.wish = cap(all[1]);
    if (/ (?:передать|передай|передайте|скажи|скажите|напиши|напишите|сообщи|сообщите) всем /.test(T) && S.wish) { S.brief.wishes = [...(S.brief.wishes || []), S.wish]; S.wish = S.ask = null; rebrief(); return { t: c.rest.length ? 'Передал тем, кому уже писали.' : 'Передал всем подрядчикам.' }; }
    return null;
  };
  /* новые условия, пожелания и всё, чего не нашлось выше */
  const vHeld = () => ((S.deals.venue || {}).st === 'wait' ? 'Площадка ещё не ответила.' : (S.deals.venue || {}).st === 'no' ? 'Площадка в этот день занята.' : 'Площадка уже держит для вас дату.');
  EV.sentElse = (T, w, q, raw) => {
    const b = S.brief, from = EV.total();
    if (S.past) return EV.talk(T, w, q, raw) || (q ? EV.askOf(T, w, raw) : { t: `${P().w.done}, в смете уже ничего не меняется. Подрядчикам можно написать в сообщениях.`, c: [] });
    const f = / фуршет/.test(T) && !/ (?:без|вместо) фуршет/.test(T) ? 'Фуршет' : / банкет[а-я]? /.test(T) ? 'Банкет' : '', got = f ? {} : EV.got(raw);
    if (f) { if (f === b.format) return { t: `${f} и стоит в смете.` }; b.format = f; } else if (got.guests) {
      if (got.guests === b.guests) return { t: `Так и стоит: ${EV.guestsTxt(b.guests)}.` };
      const pl = EV.ven();
      if (pl && got.guests > pl.cap) return { t: `${pl.short} принимает до ${pl.cap} гостей. Для ${got.guests} нужна другая площадка.`, c: [`Другая площадка на ${EV.guestsTxt(got.guests)}`] };
      if (q) { const n = EV.withBrief({ ...b, guests: got.guests }, () => EV.total()); return { t: `Смета выйдет в ${money(n)} вместо ${money(from)}. Передать подрядчикам новое число?`, c: [`Гостей будет ${got.guests}`] }; }
      Object.assign(b, { guests: got.guests, guestsKnown: true });
    } else if (got.dateMode) {
      if (q && got.dateMode !== 'date' && !/ (?:перенес|перенест|сдвин|свобод)/.test(T) && !EV.onlyWhen(T)) return EV.talk(T, w, q, raw) || EV.askOf(T, w, raw);
      if (got.dateMode !== 'date') return { t: `${count().wait.length ? 'Подрядчиков спросили про' : 'Подрядчики держат для вас'} ${EV.whenTxt()}. Напишите новую дату, и я спрошу всех.` };
      if (got.date === b.date) return { t: 'Эта дата и стоит.' };
      const d = got.date.split('-').map(Number), dt = `${d[2]} ${EV.MGEN[d[1] - 1]}`;
      if (q) return { t: 'Можно. Каждый подрядчик подтвердит новую дату заново.', c: [`Перенести на ${dt}`] };
      /* новая дата уходит письмом всем: сразу пишем, только когда во фразе нет ничего, кроме неё */
      if (!EV.onlyWhen(T)) return { t: `Перенести ${P().w.acc} на ${dt}? Каждый подрядчик подтвердит дату заново.`, c: [`Перенести на ${dt}`] };
      Object.assign(b, { dateMode: 'date', date: got.date, month: d[1] - 1, year: d[0], season: null });
    } else if (got.bmode) {
      Object.assign(b, { bmode: got.bmode, budget: got.budget }); const e = EV.est();
      return { t: got.bmode === 'none' ? `Хорошо, считаю без бюджета. Смета сейчас ${money(e.total)}.` : `Бюджет теперь ${EV.budgetTxt()}. Смета сейчас ${money(e.total)}.${e.left >= 0 ? '' : ' Можно заменить кого-то из команды: у каждого варианта указан новый итог.'}`, ch: 1 };
    } else if ((got.city || got.place) && EV.free('venue')) { setTimeout(() => ACT.swap('venue'), 200); return { t: 'Выберите, какую площадку поставить в смету. Под ценой указан новый итог.', c: [] }; } else if (got.city || got.place) return { t: `${vHeld()} Если хотите другую, посмотрите варианты: напишу сразу.`, c: ['Другая площадка'] };
    else {
      const k = EV.talk(T, w, q, raw); if (k) return k; if (q) return EV.askOf(T, w, raw);
      const to = EV.wishFor(T, w, raw); S.wish = cap(raw);
      return { t: `Записал. Передать ${to || 'это всем подрядчикам'}?`, c: [to && `Передать ${to}`, 'Передать всем'].filter(Boolean) };
    }
    const out = rebrief(), d = EV.total() - from; if (d) out.push(`Итог ${money(EV.total())} вместо ${money(from)}.`);
    return { t: out.length ? out : 'Это уже учтено.', ch: 1 };
  };
})();
