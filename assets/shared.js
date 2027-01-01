/* страница по ссылке из «Поделиться»: мероприятие глазами мамы, свидетеля или второго из пары, только смотреть.
   Здесь же окно, где хозяин решает, чем делится */
(() => {
  const { $, $$, S, D, P, esc, ty, icon, pic, money, plural, cap, gv, ACT, VIEWS, nav } = EV;
  const html = document.documentElement, pg = Object.assign(document.createElement('div'), { id: 'shared', className: 'shr', hidden: true }), TITLE = document.title;
  $('#ovl').before(pg);

  /* ---------------- что открыто ----------------
     переписка личная, поэтому сама не открывается. Цены стоят в смете, без неё их нет; оплаты в плане тоже цены */
  const OPEN = { est: true, price: true, msg: false, plan: true };
  const onOf = (s) => ({ ...OPEN, ...s.share }), some = (o) => o.est || o.msg || o.plan;

  /* ---------------- копия мероприятия ----------------
     всё, что видно по ссылке, собирается за один раз, дальше страница смотрит только в неё */
  /* кухня площадки стоит отдельной карточкой: у неё свои фото и своя сумма */
  const crew = (e) => {
    const own = EV.feeds() && EV.caterer('own'), food = (e.sections.find((x) => x.id === 'catering') || { sum: 0 }).sum;
    return EV.vendors().flatMap((v) => (own && v.id === 'venue' ? [{ ...v, role: 'Площадка', sum: v.sum - food }, { id: 'catering', key: 'catering/own', role: 'Еда и напитки', name: own.name, g: 'm', sum: food }] : [v]));
  };
  /* о себе: слова с его страницы, без советов тому, кто выбирает */
  const TIP = /другой кейтеринг|докупать|недорог|цена|оставляет деньги/i;
  const say = (k, x) => {
    const t = EV.kv((D.about || {})[`${k}/${x.id}`]) || (k === 'venue' && x.cold && !EV.warm() ? x.blurbCold : x.blurb) || (k === 'catering' ? `${cap(EV.cMenu(x))}.` : ''), A = String(t).match(/[^.]+\.?/g) || [], B = A.filter((s) => !TIP.test(s));
    return (B.length ? B : A).join('').trim();
  };
  const terms = (k, x) => (k !== 'venue' ? [] : [['Сезон', EV.seasonTxt(x)], ['Если дождь', EV.wet(x) ? x.rain : ''], ...x.conds.filter(([t]) => t !== 'Зал' && (P().wed || t !== 'Выездная регистрация')).map(([t, d]) => [t, t === 'Выездная регистрация' && x.cold && !EV.warm() ? EV.cer(x) : d])].filter((r) => r[1]));
  const card = (v, price) => {
    const [k, id] = v.key.split('/'), x = id && EV.getOf(k, id), o = { k, key: x ? v.key : '', role: v.role, name: v.name, g: v.g, on: !EV.late() && !!EV.pickedIn(k), sum: price ? v.sum : 0, ph: [v.photo], facts: [], say: '', terms: [] };
    /* у своей кухни отдельная карточка, поэтому у площадки о ней ни слова; закрыты цены — нет и строк с суммами */
    const free = (t) => price || !/₽/.test(t); if (!x) return { ...o, sub: cap(v.what) };
    return { ...o, ph: EV.shotsOf(k, x), facts: EV.factsOf(k, x).filter(([i, t]) => (k !== 'venue' || i !== 'i-food') && free(t)), say: say(k, x), terms: terms(k, x).filter(([, d]) => free(d)), sub: k === 'venue' ? EV.factsOf(k, x)[0][1] : '' };
  };
  const last = (L) => L[L.length - 1];
  const talksOf = () => Object.entries(S.talks || {}).filter(([key, t]) => key.includes('/') && t.msgs.length && !EV.hidden(key)).map(([key, t]) => ({ ...EV.talkCard(key), key, L: t.msgs })).filter((t) => t.name).sort((a, b) => last(b.L).ts - last(a.L).ts);
  /* нужен один подрядчик: говорим о нём, а не о «всех» */
  const lone = (k, on) => cap(on ? `${EV.partsTxt([k])} ${EV.partsGv([k], ['выбран', 'выбрана', 'выбраны'])}` : `${EV.partsTxt([k], 2)} ещё выбирают`);
  const shot = () => {
    const o = onOf(S), price = o.est && o.price, e = EV.est(), L = o.est ? crew(e).map((v) => card(v, price)) : [], b = S.brief, all = L.filter((v) => v.key).length, n = L.filter((v) => v.on).length;
    return {
      /* выбранных считаем так же, как плашка сметы; в день мероприятия и после него выбирать уже нечего */
      o, L, price, mix: n > 0 && n < all, stat: !all || EV.late() ? '' : EV.agNow() ? `Организует агентство «${EV.agNow().name}»` : all === 1 ? lone(L.find((v) => v.key).k, n) : !n ? 'Подрядчиков ещё выбирают' : n < all ? `Выбрано ${n} из ${all}, остальных ещё выбирают` : 'Все подрядчики выбраны', name: [cap(P().w.nom), EV.whenPrep()].filter(Boolean).join(' '), facts: [['i-cal', b.dateMode === 'none' ? '' : EV.dateFull()], ['i-pin', b.city || (S.b.venue.ok && EV.ven().city) || ''], ['i-users', EV.guestsLine()]].filter((f) => f[1]),
      sum: price && L.length ? { all: e.total, per: EV.perHead(e)[0], own: [...(EV.agNow() ? [['Работа агентства', EV.agWork(EV.agNow())]] : []), ...(EV.ownSum() ? [['Свои расходы', EV.ownSum()]] : [])], work: L.reduce((n, v) => n + v.sum, 0) } : null,
      plan: o.plan ? { ...EV.planOf(), left: S.past ? null : EV.daysLeft(), gen: P().w.gen } : null, talks: o.msg ? talksOf() : null, me: EV.me().name,
    };
  };

  /* ---------------- страница ---------------- */
  const page = (t, body, cls = '') => {
    document.title = t; pg.className = `shr${cls}`;
    pg.innerHTML = `<header class="shr__h"><a class="logo" href="#" data-go="start" aria-label="Ивентариум"><svg class="logo__mark" viewBox="0 0 32 32" aria-hidden="true"><use href="#mark"/></svg><span class="logo__word">ивентариум</span></a></header><main class="shr__m">${body}</main>`;
  };
  const tx = (t) => ty(esc(t)), link = (to) => `href="#${to}" data-go="${to}"`;
  const face = (t, cls = '') => (t.photo ? `<span class="av${cls}">${pic(t.photo, 's')}</span>` : `<span class="av av--i${cls}">${esc(t.ini || '')}</span>`);

  /* подрядчики. Ряды всегда полные: по три, а если не делится — сначала по двое */
  const span = (n, i) => (i < [0, 4, 2][n % 3] ? 3 : 2);
  const crewHTML = ({ L, mix }, url) => {
    if (!L.length) return '';
    const big = L[0].k === 'venue' && L.length !== 2 ? 1 : 0, n = L.length - big;
    return `<section class="shg" aria-label="Подрядчики">${L.map((v, i) => {
      const w = i < big ? 6 : n === 1 ? 6 : span(n, i - big), tag = v.key ? 'a' : 'div', p = v.ph[0];
      const st = mix && v.on ? `<span class="shc__s">${icon('i-check', 18)}${gv(v, ['Выбран', 'Выбрана', 'Выбрано', 'Выбраны'])}</span>` : '';
      return `<${tag} class="shc shc--${w}"${v.key ? ` ${link(`${url}/${v.key}`)}` : ''}><span class="shc__p">${pic(p, w === 2 ? 'm' : 'l', EV.tall(p) ? 'is-p' : '')}</span><span class="shc__r"><span>${tx(v.role)}</span>${st}</span><span class="shc__r shc__r--n"><b>${tx(v.name)}</b>${v.sum ? `<b class="num">${money(v.sum)}</b>` : ''}</span>${v.sub ? `<span class="shc__r shc__r--s">${tx(v.sub)}</span>` : ''}</${tag}>`;
    }).join('')}</section>`;
  };

  /* всё остальное: слева название, справа содержание */
  const sec = (t, sub, h) => `<section class="shr__c"><header><h2>${t}</h2>${sub ? `<p>${ty(sub)}</p>` : ''}</header><div>${h}</div></section>`;
  const grp = (t, h) => `<div class="shp"><h3>${ty(t)}</h3>${h}</div>`;
  const row = (a, b, c) => `<li><span>${tx(a)}${b ? `<small>${tx(b)}</small>` : ''}</span>${c ? `<span class="num">${ty(c)}</span>` : ''}</li>`;
  /* свои расходы одной строкой: среди них бывает и подарок, о котором другим знать не надо */
  const sumHTML = (s) => (s ? sec('Всего', '', `<p class="shr__s num">${money(s.all)}</p>${s.per ? `<p class="shr__n num">${money(s.per)}${ty(' на гостя')}</p>` : ''}${s.own.length ? `<ul>${[['Подрядчики', s.work], ...s.own].map(([t, n]) => row(t, '', money(n))).join('')}</ul>` : ''}`) : '');
  const planHTML = ({ plan: p, price }) => {
    if (!p) return '';
    const n = p.left;
    return (p.todo.length + p.done.length ? sec('План', n === null ? '' : n > 1 ? `${n} ${plural(n, ['день', 'дня', 'дней'])} до ${p.gen}` : n ? 'Завтра' : 'Сегодня', p.todo.map(([g, l]) => grp(g, `<ul>${l.map((t) => row(t.t, [t.s, price && t.sum ? money(t.sum) : ''].filter(Boolean).join(', '), t.d)).join('')}</ul>`)).join('') + (p.done.length ? grp('Сделано', `<ul class="is-done">${p.done.map((t) => row(t)).join('')}</ul>`) : '')) : '')
      + (p.prog ? sec('Программа', `С ${p.prog[0].t} до ${last(p.prog).end}`, `<ul>${p.prog.map((x) => row(x.title, '', `${x.t}–${x.end}`)).join('')}</ul>`) : '');
  };
  const lastTxt = (m) => m.t || (m.ph ? 'Фото' : m.file ? m.file.n : '');
  const talksHTML = ({ talks: T, o }, url) => (!T ? '' : T.length ? sec('Сообщения', '', T.map((t) => `<a class="sht" ${link(`${url}/talk/${t.key}`)}>${face(t)}<span><b>${tx(t.name)}</b><small>${esc(t.role)}</small></span><time class="num">${dayOf(last(t.L).ts, last(t.L).at)}</time><span class="sht__t">${tx(lastTxt(last(t.L)))}</span></a>`).join(''))
    : some({ ...o, msg: false }) ? '' : sec('Сообщения', '', '<p class="shr__n">Пока никому не писали</p>'));
  const home = (x, url) => page(x.name, `<div class="shr__t"><h1>${tx(x.name)}</h1><p class="shr__f">${x.facts.map(([i, t]) => `<span>${icon(i, 20)}${tx(t)}</span>`).join('')}</p>${x.stat ? `<p class="shr__q">${ty(x.stat)}</p>` : ''}</div>${crewHTML(x, url)}${sumHTML(x.sum)}${planHTML(x)}${talksHTML(x, url)}`);

  /* ---------------- один подрядчик ---------------- */
  const back = (x, url) => `<a class="back" href="#${url}" data-act="shUp" data-v="${url}">${icon('i-back')}${tx(x.name)}</a>`;
  ACT.shUp = (el) => nav(el.dataset.v, { keep: true });
  let shots = [];
  ACT.shPh = (el) => EV.viewer(shots, +el.dataset.v || 0);
  const one = (x, v, url) => {
    const L = shots = v.ph;
    page(v.name, `${back(x, url)}<div class="shi"><div class="shi__i"><div class="shi__h"><small>${tx(v.role)}</small><h1>${tx(v.name)}</h1>${v.sum ? `<b class="num">${money(v.sum)}</b>` : ''}</div><div class="shi__b">${v.facts.length ? EV.factsUl(v.facts) : ''}${v.say ? `<p>${tx(v.say)}</p>` : ''}${v.terms.length ? `<dl>${v.terms.map(([t, d]) => `<div><dt>${tx(t)}</dt><dd>${tx(cap(String(d)))}</dd></div>`).join('')}</dl>` : ''}</div></div>
      <div class="itg itg--${Math.min(L.length, 4)}">${L.map((p, i) => `<button type="button" data-act="shPh" data-v="${i}"${EV.tall(p) ? ' class="is-p"' : ''} aria-label="Фото ${i + 1} из ${L.length}">${pic(p, i ? 'm' : 'l')}</button>`).join('')}</div></div>`);
  };

  /* ---------------- одна переписка ---------------- */
  const dayOf = (ts, now) => { const d = new Date(ts), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(ts).setHours(0, 0, 0, 0)) / 864e5); return n < 1 ? now || 'Сегодня' : n === 1 ? 'Вчера' : EV.dayShort(d); };
  const talk = (x, t, url) => {
    let day = '', who = '';
    page(t.name, `${back(x, url)}<div class="shm"><div class="shm__h">${face(t, ' av--l')}<div><h1>${tx(t.name)}</h1><small>${esc(t.role)}</small></div></div><div class="shm__l">${t.L.map((m, i) => {
      const d = dayOf(m.ts), sep = d !== day, top = sep || m.w !== who, nx = t.L[i + 1], end = !nx || nx.w !== m.w || dayOf(nx.ts) !== d; day = d; who = m.w;
      return `${sep ? `<p class="tk__d8">${d}</p>` : ''}<div class="tm tm--${m.w}${end ? '' : ' tm--n'}">${top && m.w === 'me' ? `<small>${esc(x.me)}</small>` : ''}${m.ph ? `<div class="mph">${m.ph.map((s) => `<img src="${esc(s)}" alt="Фото">`).join('')}</div>` : ''}${m.file ? `<div class="tm__f">${icon('i-doc', 22)}<span><b>${esc(m.file.n)}</b><small>${esc(m.file.s)}</small></span></div>` : ''}${m.t ? `<p>${tx(m.t)}</p>` : ''}${end ? `<time class="num">${m.at}</time>` : ''}</div>`;
    }).join('')}</div></div>`);
  };

  /* ---------------- доступ закрыт ---------------- */
  const closed = () => page('Доступ закрыт', '<h1>Доступ закрыт</h1><p>Попросите новую ссылку у того, кто прислал эту</p>', ' shr--x');

  VIEWS.shared = ([code = '', ...a]) => {
    const url = `shared/${code}`, x = EV.peek((s) => !!code && !!s.share && s.share.code === code, shot); if (!x || !some(x.o)) return closed();
    const key = a.slice(-2).join('/'), t = a[0] === 'talk' && (x.talks || []).find((y) => y.key === key), v = a.length === 2 && x.L.find((y) => y.key === key);
    if (t) talk(x, t, url); else if (v) one(x, v, url); else home(x, url);
  };

  /* страница стоит вместо кабинета и главной. Остальные страницы о ней не знают и считают, что человек на главной */
  const route0 = EV.onRoute;
  EV.onRoute = (v, prev) => {
    const on = v === 'shared'; html.classList.toggle('in-shared', on); pg.hidden = !on;
    if (on) { html.classList.remove('in-quiz'); $('#landing').hidden = $('#quiz').hidden = true; } else { pg.innerHTML = ''; document.title = TITLE; }
    route0(on ? 'start' : v, prev === 'shared' ? 'start' : prev);
  };

  /* ---------------- чем поделиться ----------------
     в ссылке случайный код, галочки решают, что по ней видно */
  const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', code = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => ABC[n % ABC.length]).join('');
  const list = (L) => (L.length > 1 ? `${L.slice(0, -1).join(', ')} и ${last(L)}` : L[0] || '');
  const inEst = () => { const L = EV.asked().filter((k) => EV.inSum(k)).map((k) => EV.partsTxt([k])); return cap(L.length > 3 ? `${L[0]}, ${L[1]} и ещё ${L.length - 2}` : list(L)); };
  const inPlan = (o) => { const p = EV.planOf(); return cap(list(['задачи', o.est && o.price && p.todo.some(([, l]) => l.some((t) => t.sum)) ? 'оплаты' : '', p.prog ? 'программа' : ''].filter(Boolean))); };
  /* без галочки «Цены» суммы всё равно видны в переписке: об этом сказано в самой строке */
  const inMsg = (o) => (!(o.est && o.price) && talksOf().some((t) => t.L.some((m) => /₽/.test(m.t || ''))) ? 'Переписка, в ней есть суммы' : 'Переписка с подрядчиками');
  ACT.share = () => {
    const o = onOf(S), line = (k, t, s) => `<button class="shl__i" type="button" role="checkbox" data-sh="${k}"><span><b>${t}</b><small>${ty(s)}</small></span><i>${icon('i-check', 18)}</i></button>`;
    const x = EV.modal(`<h2 class="mdl__t">Чем поделиться</h2><div class="mdl__b shl">${line('est', 'Смета', inEst())}${line('price', 'Цены', 'Суммы по разделам и итог')}${line('msg', 'Сообщения', '')}${line('plan', 'План', '')}</div>
      <div class="mdl__f"><button class="btn btn--dark btn--block" type="button" id="shC">Скопировать ссылку</button><button class="lnk lnk--quiet" type="button" id="shX">Закрыть доступ</button></div><span class="sr" role="status" id="shS"></span>`, { label: 'Чем поделиться', cls: 'mdl--sh' });
    const at = (k) => $(`[data-sh="${k}"]`, x), go = $('#shC', x), off = $('#shX', x), said = $('#shS', x);
    const paint = () => {
      Object.keys(OPEN).forEach((k) => at(k).setAttribute('aria-checked', o[k]));
      at('price').classList.toggle('is-off', !o.est); $('small', at('msg')).textContent = inMsg(o); $('small', at('plan')).textContent = inPlan(o);
      go.disabled = !some(o); off.classList.toggle('is-off', !o.code);
    };
    const save = () => { S.share = { ...o }; EV.persist(); paint(); };
    paint(); at('est').dataset.autofocus = '';
    x.addEventListener('click', (e) => { const b = e.target.closest('[data-sh]'); if (!b) return; o[b.dataset.sh] = !o[b.dataset.sh]; save(); });
    /* код появляется вместе со ссылкой: пока её не скопировали, открывать нечего */
    go.addEventListener('click', async () => { said.textContent = ''; const c = o.code || code(), r = await EV.copyBy(go, `${location.href.split('#')[0]}#shared/${c}`); if (r.ok) { $('#toasts').innerHTML = ''; o.code = c; save(); } said.textContent = r.t; });
    off.addEventListener('click', () => { const c = o.code, id = S.id; delete o.code; save(); go.focus({ preventScroll: true }); EV.toast('Доступ закрыт', { btn: 'Вернуть', ms: 5000, onBtn: () => { if (S.id === id) { o.code = c; save(); } } }); });
    /* пока окно открыто, Tab ходит только по нему */
    x.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return; const L = $$('button:not([disabled])', x).filter((b) => b.offsetHeight), i = e.shiftKey ? 0 : L.length - 1;
      if (document.activeElement === L[i]) { e.preventDefault(); L[L.length - 1 - i].focus(); }
    });
  };
})();
