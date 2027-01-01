/* кабинет: каркас и страница мероприятия, выбор по шагам */
(() => {
  const { $, S, esc, ty, icon, bfSvg, money, cap, P, ACT, nav } = EV;
  const html = document.documentElement, cab = $('#cab'), pg = $('#page');

  /* ---------------- каркас ---------------- */
  const OUT = ['start', 'quiz', 'match', 'login'];
  const TABS = [['project', 'Смета'], ['messages', 'Сообщения'], ['plan', 'План']];
  const TAB = { messages: 'messages', plan: 'plan', profile: '' };
  let view = '';
  /* «Смотреть все»: чат стоит справа и подсказывает по этому разделу; на остальных страницах он в углу */
  const side = (v) => v === 'list' || v === 'compare';
  EV.page = (h, cls = '') => { pg.className = `pg ${cls}`; pg.innerHTML = h; };
  EV.back = (to, t) => `<button class="back" type="button" data-go="${to}">${icon('i-back')}${esc(t)}</button>`;
  EV.onRoute = (v, prev) => {
    view = v; html.classList.remove('chat-open', 'chat-full', 'sum-up'); fullLab();
    if (OUT.includes(v)) { html.classList.remove('in-cab', 'in-talk'); cab.hidden = true; return; }
    $('#landing').hidden = true; $('#quiz').hidden = true; cab.hidden = false;
    html.classList.remove('in-quiz'); html.classList.add('in-cab');
    const lm = (S.chat || [])[(S.chat || []).length - 1];
    if ((prev === 'item' || side(prev) || (!prev && lm && lm.it)) && v !== 'item' && !side(v) && !S.sentAt) EV.leaveItem();
    EV.holder(v); shell();
  };
  /* черта стоит под открытой вкладкой и переезжает вслед за ней */
  const tabs = $('#tabs');
  const pill = () => {
    const b = tabs.querySelector('[aria-current]'), i = tabs.firstElementChild; if (!i) return;
    i.hidden = !b; if (!b || !b.offsetWidth) return;
    const still = !i.style.width; if (still) i.style.transition = 'none';
    i.style.width = `${b.offsetWidth}px`; i.style.transform = `translateX(${b.offsetLeft}px)`;
    if (still) requestAnimationFrame(() => { i.style.transition = ''; });
  };
  /* «Свадьба 17 июля»; не помещается вместе с датой — остаётся одно слово */
  const evName = () => {
    const x = S.b && EV.events().find((y) => y.on), el = $('#chEv'), t = el.firstElementChild; el.hidden = !x; if (!x) return;
    t.textContent = x.name; el.setAttribute('aria-label', `${x.name}: все мероприятия`);
    if (t.scrollWidth > t.clientWidth) t.textContent = cap(P().w.nom);
  };
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (!cab.hidden) { pill(); evName(); } }).observe($('.ch__in'));
  /* сумма и сколько выбрано в шапке, пока числа сметы на экране не видно (html.sum-up ставит страница мероприятия); нажатие на сумму возвращает к плашке */
  EV.drawSum = () => {
    const box = $('#chSum'), n = EV.pickedTxt(), was = box.querySelector('small');
    box.innerHTML = `<button class="ch__s" type="button" data-act="toSum"><b class="num">${money(EV.total())}</b>${n ? `<small${was && was.textContent === n ? '' : ' class="is-in"'}>${n}</small>` : ''}</button>`;
  };
  ACT.toSum = () => scrollTo({ top: 0, behavior: EV.reduced ? 'auto' : 'smooth' });
  /* после мероприятия: вместо сметы с вариантами те, с кем работали */
  EV.late = () => !!S.past && (!!S.sentAt || !!EV.progAg());
  EV.drawTabs = () => {
    const on = view === 'after' ? EV.lateTab() : view in TAB ? TAB[view] : 'project', un = EV.unread ? EV.unread() : 0, first = !tabs.firstElementChild;
    const talk = view === 'messages' ? EV.args()[0] : '';
    cab.classList.toggle('is-talks', view === 'messages'); cab.classList.toggle('is-bf', talk === 'brifik'); cab.classList.toggle('is-solo', view === 'profile'); cab.classList.toggle('is-item', view === 'item'); const deal = view === 'project' && EV.late(); cab.classList.toggle('is-wide', view === 'fav' || view === 'project' && !deal); cab.classList.toggle('is-deal', deal); cab.classList.toggle('is-side', side(view)); cab.classList.toggle('is-fold', side(view) && !!S.fold); html.classList.toggle('in-talk', !!talk && talk !== 'brifik');
    if (first) tabs.innerHTML = `<i aria-hidden="true"></i>${TABS.map(([k, t]) => `<button type="button" data-go="${k}"><span>${t}</span></button>`).join('')}`;
    tabs.querySelectorAll('button').forEach((b) => {
      const k = b.dataset.go, c = b.querySelector('b');
      if (on === k) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
      if (k === 'messages') { if (un && c) c.textContent = un; else if (un) b.insertAdjacentHTML('beforeend', `<b>${un}</b>`); else if (c) c.remove(); }
    });
    /* в сравнении у чата свой признак: таблице нужна вся ширина, и Брифик ждёт в углу, пока его не позвали */
    if (EV.cmpOn()) cab.classList.toggle('is-fold', !S.cmpChat);
    pill(); evName();
  };
  function shell() {
    EV.drawTabs(); tabs.hidden = !S.opened; // мероприятий нет, а профиль открыт
    const me = $('#chMe'), who = EV.me(); me.textContent = who.ini; me.setAttribute('aria-label', who.name);
    if (!S.opened) return;
    if (!S.chat.length) EV.hint(true);
    EV.drawChat(); EV.bar();
  }
  EV.shell = shell;
  /* низ экрана на телефоне: одно поле к Брифику или одна кнопка страницы */
  EV.bar = (h) => { $('#mb').innerHTML = h !== undefined ? h : view === 'messages' ? '' : `<button class="mb__q" type="button" data-act="chatOpen">${bfSvg()}Спросите Брифика</button>`; };
  /* кнопка страницы и рядом Брифик: чат всегда под рукой */
  EV.bar2 = (btn) => EV.bar(`<div class="mb__2">${btn}<button class="mb__bf" type="button" data-act="chatOpen" aria-label="Спросить Брифика">${bfSvg('bf--hi')}</button></div>`);
  EV.onEsc = () => { if (EV.cur() === 'quiz') { if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) document.activeElement.blur(); else ACT.qback(); return; } if (html.classList.contains('chat-full')) { html.classList.remove('chat-full'); fullLab(); } else html.classList.remove('chat-open'); };
  ACT.noop = () => {};
  /* чат рядом со списком складывается: Брифик ждёт в углу, нажатие возвращает чат на место. Ширина фото меняется, кадр остаётся тем же */
  const fold = (on) => { if (EV.cmpOn()) S.cmpChat = !on; else S.fold = on; EV.listHold('', () => cab.classList.toggle('is-fold', on)); document.querySelectorAll('.film__s').forEach((s) => { s.scrollLeft = (s.parentNode.__i || 0) * s.clientWidth; }); };
  ACT.chatFold = () => { fold(true); $('#fab').focus({ preventScroll: true }); };
  ACT.chatOpen = () => { EV.meet(true); if (cab.classList.contains('is-fold') && innerWidth >= 1100) fold(false); else html.classList.add('chat-open'); EV.drawChat(); EV.backTo($('#cinT')); };
  ACT.chatClose = () => { html.classList.remove('chat-open', 'chat-full'); fullLab(); };
  /* развернуть чат на весь экран и обратно */
  const fullLab = () => { const b = document.querySelector('[data-act="chatFull"]'); if (b) b.setAttribute('aria-label', html.classList.contains('chat-full') ? 'Свернуть чат' : 'Развернуть чат'); };
  ACT.chatFull = () => { html.classList.toggle('chat-full'); fullLab(); EV.drawChat(); EV.backTo($('#cinT')); };
  /* у каждого мероприятия своя смета, переписка и план; сменили — страницы забывают прежнее */
  EV.resets = EV.resets || [];
  EV.onEvent = () => EV.resets.forEach((f) => f());
  ACT.me = (el) => EV.menu(el, [{ t: 'Профиль', fn: () => nav('profile') }, { t: 'Выйти', fn: () => ACT.pOut() }], { right: true });

  /* ---------------- слова и числа ---------------- */
  EV.guestsLine = () => EV.headsTxt() && (S.brief.guestsKnown ? '' : '≈ ') + EV.headsTxt();
  EV.guestsFor = () => EV.headsTxt() && (S.brief.guestsKnown ? 'на ' : 'примерно на ') + EV.headsTxt().replace(/гость$/, 'гостя');
  /* площадка утверждена: место уже известно, даже если город в брифе не называли */
  EV.cityTxt = () => S.brief.city || (S.b && S.b.venue && S.b.venue.ok && EV.ven().city) || 'город не выбран';
  EV.briefLine = () => [EV.guestsLine(), EV.cityTxt(), EV.whenTxt(), ...S.brief.styles.slice(0, 2)].filter(Boolean).join(', ');
  const onDate = () => S.brief.dateMode === 'date' && !!S.brief.date;
  /* «Свободна 17 июля» и так сказано над карточками, а близкие даты занятой площадки важны */
  const clean = (l) => l.filter((x) => !(onDate() && /^Свобод/.test(x) && !/ рядом: /.test(x)));
  EV.cleanWhy = clean;
  /* адрес одной короткой строкой: в городе метро, за городом километры */
  const inCity = () => S.brief.city === 'Москва';
  /* километры от МКАД имеют смысл только за городом под Москвой */
  EV.byRoad = () => P().msk && !inCity();
  EV.placeOf = (v) => v.metro ? `Метро «${v.metro}»` : v.out && EV.byRoad() ? `${v.km} км от МКАД` : v.where.split(' · ')[0];

  /* ---------------- карточка варианта ---------------- */
  const whyLi = (l) => l.length ? `<ul class="why">${l.map((x) => `<li>${icon('i-check', 17)}${ty(esc(x))}</li>`).join('')}</ul>` : '';
  EV.whyLi = whyLi;
  const isoOf = (d) => EV.iso(d.getFullYear(), d.getMonth(), d.getDate());
  EV.isoOf = isoOf;
  /* ---------------- страница мероприятия ---------------- */
  const head = () => `<header class="ph"><h1>${esc(P().w.your)}</h1><div class="ph__a"><button class="btn btn--soft btn--sm" type="button" data-act="share">Поделиться</button></div></header>
    <p class="ph__s"><span class="ph__w">${ty(esc(EV.briefLine()))}</span>${S.past ? '' : ' <button class="lnk lnk--quiet" type="button" data-act="brief">Изменить</button>'}</p>`;
  EV.head = head;

  /* ---------------- действия ---------------- */
  const addShort = (x, id) => { if (id && !x.short.includes(id)) x.short.push(id); };
  /* выбрать вариант; ok — утвердить шаг и перейти к следующему */
  EV.choose = (key, quiet) => {
    const [k, id] = key.split('/'), from = EV.total(), B = S.b;
    S.undo = null;
    if (k === 'venue' || k === 'catering') {
        const x = B[k]; if (k === 'venue') EV.setVenue(id); else { x.pick = id; delete x.want; }
        if (id !== 'own') addShort(x, id); x.ok = true; x.by = 1; x.off = false;
      S.step = EV.nextStep();
    } else if (k === 'tech') { const x = B.tech; x.pick = id; x.by = 1; x.off = false; addShort(x, id); S.step = 'tech'; } else if (k === 'concept') { B.concept.pick = id; B.concept.by = 1; addShort(B.concept, id); S.step = 'concept'; S.sub = { ...S.sub, concept: 'decor' }; } else if (k === 'decor') { B.concept.decor.pick = id; B.concept.decor.by = 1; B.concept.decor.off = false; addShort(B.concept.decor, id); S.step = 'concept'; S.sub = { ...S.sub, concept: '' }; } else {
      const x = B.team.roles[k]; if (!x) return; x.pick = id; x.by = 1; x.off = false; x.self = false; addShort(x, id); S.step = 'team';
      const R = EV.roles(), i = R.findIndex((r) => r.id === k), n = R.slice(i + 1).find((r) => !B.team.roles[r.id].off && B.team.roles[r.id].short.length > 1);
      S.sub = { ...S.sub, team: n && !B.team.ok ? n.id : '' };
    }
    if (!quiet && (k === 'venue' || k === 'catering')) EV.hint();
    return from;
  };
  ACT.item = (el) => nav(`item/${el.dataset.v}`);
  ACT.role = (el) => { const k = el.dataset.v, x = EV.slotOf(k), from = EV.total(); if (k !== 'venue') x.off = !x.off; else if (x.off) EV.setVenue(x.pick); else EV.dropVenue(); x.self = false; x.by = 1; EV.redraw({ from, run: false, to: false }); };
  /* параметры мероприятия правятся теми же вопросами, что и в начале */
  ACT.brief = (el) => EV.briefMenu(el, 'project');
  EV.howTxt = () => ({ self: 'самостоятельно', agency: 'через агентство', both: 'оба варианта' })[EV.howOf()];
  EV.briefMenu = (el, back) => {
    const b = S.brief, it = (t, s, k) => ({ t, s: cap(s), fn: () => EV.editBrief(k, back) }), sum = b.budget && !['none', 'guest'].includes(b.bmode) ? `до ${money(b.budget)}` : EV.budgetTxt();
    const w = [b.place, EV.need('catering') && b.format, ...(b.conds || []), ...(b.wishes || [])].filter(Boolean), wish = `${w.slice(0, 2).map((x, i) => (i ? EV.low(x) : x)).join(', ')}${w.length > 2 ? ` и ещё ${w.length - 2}` : ''}`;
    EV.menu(el, [it('Гости', b.guestsKnown ? EV.guestsTxt(b.guests) : 'пока не знаем', 'guests'), ...(S.sentAt ? [] : [it('Место', b.city || 'не выбрано', 'where')]), it('Дата', EV.whenTxt(), 'when'), it('Бюджет', sum, 'budget'), ...(S.sentAt ? [] : [it('Что подобрать', EV.needTxt(), 'need'), it('Как организовать', EV.howTxt(), 'how'), ...(P().wed ? [it('Эстетика', EV.lookLine(), 'look')] : [])]), it('Что важно', wish || 'не указано', 'wish')]);
  };
  EV.onBrief = (from, dropped, v0) => {
    const ask = EV.newDay(), t = EV.total(), v = EV.venue(S.b.venue.pick), old = dropped[0] || EV.venue(v0), L = [`Пересчитал: ${EV.briefLine()}. Итог ${money(t)}${from && from !== t ? ` вместо ${money(from)}` : ''}.`];
    if (old && old.id !== v.id) L.push(EV.movedTxt(old, v));
    if (!S.sentAt && EV.inSum('venue') && EV.relaxTxt()) L.push(EV.relaxTxt());
    if (ask) L.push(ask); S.dayTold = EV.dayKey();
    EV.say(L); EV.rollFrom = from; S.step = EV.nextStep();
  };
  /* сменили способ. Вместе с работой агентства смета вышла за бюджет — укладываем подбор заново и говорим об этом; вышел за бюджет сам человек — не трогаем */
  EV.setWay = (way) => {
    const from = EV.total(), v0 = S.b.venue.pick, fits = () => !(EV.est().left < 0), was = fits(); S.brief.how = way;
    if (!was || fits()) return [];
    const gone = EV.refit(), v = EV.venue(S.b.venue.pick), old = gone[0] || EV.venue(v0);
    EV.rollFrom = from; S.step = EV.nextStep();
    return [`Подобрал заново, чтобы ${EV.ownSum() ? 'подрядчики вместе с работой агентства уложились' : 'вместе с работой агентства уложиться'} в бюджет. Смета ${money(EV.total())} вместо ${money(from)}.`, ...(old && v && old.id !== v.id ? [EV.movedTxt(old, v)] : [])];
  };
})();
