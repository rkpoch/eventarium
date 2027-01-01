/* общее для всех экранов: «В сети», фото, которые листаются наведением, ряды, которые тянутся мышью, и состояния «написали» и «выбран» */
(() => {
  const { $, $$, S, esc, ty, img, icon, ACT } = EV;
  const html = document.documentElement;

  /* ---------------- на связи ----------------
     днём в сети все; ночью — часть подрядчиков, у остальных стоит время, когда они отвечают.
     Кто пишет прямо сейчас или ответил в последние четверть часа, тот в сети и ночью. */
  const FROM = 8, TO = 22;
  const hour = () => (EV.hour === undefined ? new Date().getHours() : EV.hour);
  const seed = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const whoIs = (x) => { const id = (x.key ? x.key.split('/')[1] : x.id) || x.name; return id === 'own' && S.b ? S.b.venue.pick : id; };
  const fresh = (x) => { const id = whoIs(x), his = (key) => whoIs({ key }) === id; return EV.typers().some(his) || Object.entries(S.talks || {}).some(([key, v]) => his(key) && (v.msgs || []).some((m) => m.w === 'them' && Date.now() - m.ts < 9e5)); };
  EV.live = (x) => { const h = hour(), on = (h >= FROM && h < TO) || fresh(x) || (seed(`${whoIs(x)}n`) >>> 9) % 5 < 2; return { on, t: on ? 'В сети' : `На связи с ${FROM}:00 до ${TO}:00` }; };
  /* в сети — зелёная точка, иначе часы: строка не сливается с той, что над ней */
  EV.liveIn = (l) => `${l.on ? '' : icon('i-clock', 16)}<span>${ty(l.t)}</span>`;
  EV.liveTag = (x, cls = '') => { const l = EV.live(x); return `<span class="live${l.on ? ' is-on' : ''}${cls ? ` ${cls}` : ''}">${EV.liveIn(l)}</span>`; };

  /* ---------------- знакомство с подрядчиком ----------------
     в смете — только расчёт; написали, позвонили или записались — контакт; «выбран» — заказчик остановился на нём, и раздел закрыт */
  const pickIn = (k) => { const x = EV.slot(k); return x && !x.off && !x.self ? x.pick : ''; };
  EV.touch = (key, how) => { S.touch = { ...S.touch, [key]: { w: how, at: Date.now(), on: EV.dayKey() } }; EV.persist(); document.dispatchEvent(new CustomEvent('ev:touch', { detail: { key, how } })); };
  EV.touched = (key) => !!((S.touch || {})[key] || (S.visits || {})[key] || ((S.talks[key] || {}).msgs || []).some((m) => m.w === 'me'));
  /* говорили уже о нынешней дате: после такого разговора выбирают и без ответа «свободен» */
  const now = (x) => !x.on || EV.inDay(x.on);
  EV.calledNow = (key) => { const t = (S.touch || {})[key]; return !!t && now(t); };
  EV.metNow = (key) => { const K = S.talks[key] || {}, me = (K.msgs || []).filter((m) => m.w === 'me'); return EV.calledNow(key) || (me.length ? !K.off && me.some(now) : !!(S.visits || {})[key]); };
  /* выбран и стоит в смете. Выбор держится за дату: сменили её — раздел снова открыт, пока подрядчик не подтвердит новую */
  EV.chosenIn = (k) => { const id = (S.chosen || {})[k]; return id && pickIn(k) === id ? id : ''; };
  EV.settled = (key) => { const [k, id] = key.split('/'), on = (S.chosenOn || {})[key]; return EV.chosenIn(k) === id && (!on || EV.inDay(on) || EV.avail(key).st === 'free'); };
  EV.settledIn = (k) => { const id = (S.chosen || {})[k]; return id && EV.settled(`${k}/${id}`) ? id : ''; };
  /* выбрали: вариант встаёт в смету, если его там ещё нет; возвращает прежнюю сумму */
  EV.choice = (key) => { const [k, id] = key.split('/'); S.chosen = { ...S.chosen, [k]: id }; S.chosenOn = { ...S.chosenOn, [key]: EV.dayKey() }; };
  EV.settle = (key) => { const [k, id] = key.split('/'), from = pickIn(k) === id ? EV.total() : EV.put(key); EV.choice(key); EV.persist(); return from; };
  EV.unsettle = (k) => { const c = { ...S.chosen }; delete c[k]; S.chosen = c; EV.persist(); };
  /* ---------------- доступность ----------------
     Подрядчик отмечает свободные дни в своём календаре или сам откликается на новый проект: такой стоит первым и уже «свободен» (own).
     Остальных спрашивает заказчик. st: '' не спрашивали, wait ждём ответ, free свободен, busy занят; t — готовые слова для карточки;
     f — свободные дни из ответа. Ответ относится к тем датам, о которых спросили: сменили дату — спрашиваем заново, прежние ответы лежат в was.
     О кейтеринге от площадки спрашивают саму площадку. Событие ev:avail {key} */
  const dayKey = EV.dayKey;
  const askKey = EV.askKey = (key) => (key === 'catering/own' ? `venue/${S.b.venue.pick}` : key);
  const told = (key) => { EV.persist(); document.dispatchEvent(new CustomEvent('ev:avail', { detail: { key } })); };
  /* кто подтвердил сам: двое в главном разделе, один почти в каждом из остальных. Список живёт, пока не сменились дата, город и число гостей */
  const openSig = () => [dayKey(), S.brief.guests, S.brief.city, S.brief.type].join('|');
  const openIn = (k) => {
    if (!S.b || S.brief.dateMode === 'none' || !EV.need(k) || !EV.slot(k)) return [];
    const sig = openSig(); if (!S.open || S.open.sig !== sig) S.open = { sig };
    if (!S.open[k]) {
      const n = k === 'venue' ? 2 : seed(`${k}${sig}`) % 4 ? 1 : 0, x = EV.slot(k), L = EV.poolOf(k).map((v) => v.id), on = x && !x.off && x.pick !== 'own' ? x.pick : '';
      const inn = L.filter((id) => id !== on && EV.inBudget(k, id));
      S.open[k] = L.length < 3 ? [] : [on, ...inn].filter(Boolean).slice(0, n); EV.persist();
    }
    return S.open[k];
  };
  EV.openIn = openIn;
  const isOpen = (key) => { const [k, id] = key.split('/'); return openIn(k).includes(id); };
  /* кому в бюджете нет замены: стоит в смете, а все остальные в разделе дороже, чем осталось, заняты или скрыты */
  const sole = (k, id) => { const x = EV.slot(k); return !!x && !x.off && x.pick === id && !EV.poolOf(k).some((v) => v.id !== id && !EV.isGone(`${k}/${v.id}`) && EV.inBudget(k, v.id)); };
  /* что ответит тот, кого спросили: на точный день занят примерно каждый пятый, на весь месяц или сезон мало кто.
     Кому в бюджете нет замены, свободен: иначе «Скрыть» выводило бы смету за бюджет. Уже отвечал — ответит то же самое */
  EV.dayOk = (key0) => {
    const key = askKey(key0), [k, id] = key.split('/'), h = seed(`${id}?${dayKey()}`), day = S.brief.dateMode === 'date', a = EV.ansAt(key);
    if (a && a.st !== 'wait') return a.st === 'free';
    return isOpen(key) || S.brief.dateMode === 'none' || !((k === 'venue' && EV.busyOnDate(EV.venue(id))) || ((day ? (h >>> 7) % 5 : (h >>> 11) % 11) === 0 && !sole(k, id)));
  };
  /* своё «свободен» он уже сказал: человек прочитал письмо или услышал от Брифика. До этого у него, как у всех, сначала узнают доступность */
  const heard = (key) => { const t = (S.talks || {})[key]; return (S.heard || {})[key] === dayKey() || !!(t && t.msgs.slice(0, t.read).some((m) => m.av === 'free' && EV.inDay(m.dk || m.dq))); };
  EV.hear = (key0) => { const key = askKey(key0), a = EV.avail(key); if (!a.own || a.st) return; S.heard = { ...S.heard, [key]: dayKey() }; told(key); };
  EV.told = told;
  EV.avail = (key0) => {
    const key = askKey(key0), [k, id] = key.split('/'), x = EV.getOf(k, id); if (!x) return { st: '', t: '' };
    const d = EV.ansOf(k, id), cur = EV.ansAt(key), own = !d && !cur && isOpen(key);
    const st = d ? { no: 'busy', wait: 'wait' }[d.st] || 'free' : cur ? cur.st : own && (heard(key) || EV.chosenIn(k) === id) ? 'free' : '', g = (L) => EV.gv(x, L), at = EV.whenPrep(), day = S.brief.dateMode === 'date';
    const free = g(['Свободен', 'Свободна', 'Свободно', 'Свободны']), f = (cur && cur.f) || [];
    const t = st === 'free' ? (day ? `${free} ${at}` : f.length ? `${free} ${EV.daysTxt(f.map((i) => new Date(`${i}T00:00`)))}` : at ? `Есть даты ${at}` : '')
      : st === 'busy' ? (day ? `${g(['Занят', 'Занята', 'Занято', 'Заняты'])} ${at}` : `Нет дат ${at}`.trim()) : '';
    return { st, own, t, f };
  };
  /* спросили; ответили. Ответ приходит о той дате, о которой спрашивали (w), даже если её уже сменили */
  const answer = (key0, w, st, f) => {
    const key = askKey(key0), a = (S.avail || {})[key], { was = [], ...last } = a || {}, old = a ? [last, ...was].filter((x) => x.w !== w).slice(0, 8) : [];
    S.avail = { ...S.avail, [key]: { st, w, at: Date.now(), ...(f && f.length ? { f } : {}), ...(old.length ? { was: old } : {}) } }; told(key);
  };
  EV.askDay = (key) => answer(key, dayKey(), 'wait');
  EV.setDay = (key, st, f, w = dayKey()) => answer(key, w, st, f);
  /* занятого скрывают: он уходит из рядов и списков. Вернуть можно сразу и потом, из «Смотреть все»; на другую дату он снова на месте */
  const hidOf = (x) => { const i = x.lastIndexOf('|'); return [x.slice(0, i), x.slice(i + 1)]; };
  EV.hiddenAll = () => [...new Set((S.hid || []).map((x) => hidOf(x)[0]).filter(EV.hidNow))];
  EV.hidden = EV.hidNow;
  EV.hide = (key) => { S.hid = [...new Set([...(S.hid || []), `${key}|${dayKey()}`])]; told(key); };
  EV.unhide = (key) => { S.hid = (S.hid || []).filter((x) => { const [i, w] = hidOf(x); return i !== key || !EV.inDay(dayKey(), w); }); told(key); };

  /* ---------------- сменили дату ----------------
     Кто отмечает дни в календаре, остаётся выбранным, если свободен и теперь. Остальных выбранных о новой дате надо спросить: в смете они остаются.
     Говорим об этом один раз, когда дату сменили */
  EV.stale = () => (S.b && !S.past ? Object.keys(S.chosen || {}).filter((k) => EV.chosenIn(k)).map((k) => `${k}/${S.chosen[k]}`).filter((key) => key !== 'catering/own' && !EV.settled(key) && !EV.avail(key).st) : []);
  EV.staleTxt = () => {
    const L = EV.stale().map((key) => EV.getOf(...key.split('/'))).filter(Boolean), n = L.length, at = EV.whenPrep(); if (!n) return '';
    const N = L.slice(0, n > 3 ? 2 : 3).map((x) => (x.short || x.name).replace(/^(Мастерская|Студия|Прокат|Ресторан|Кейтеринг|Фургон|Цветы) (?=[«А-ЯЁA-Z])/, (w) => w.toLowerCase())), who = n > 3 ? `${N.join(', ')} и${EV.NB}ещё ${n - 2}` : N.length > 1 ? `${N.slice(0, -1).join(', ')} и ${N[N.length - 1]}` : N[0];
    return `Узнайте, ${n > 1 ? 'свободны' : EV.gv(L[0], ['свободен', 'свободна', 'свободно', 'свободны'])} ли ${at} ${who}.`;
  };
  EV.newDay = () => (S.dayTold === dayKey() ? '' : EV.staleTxt());

  /* звонок — тоже контакт */
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="tel:"]'); if (!a) return; const v = EV.cur(), key = a.dataset.key || (v === 'item' || v === 'messages' ? EV.args().slice(0, 2).join('/') : ''); if (key.includes('/')) setTimeout(() => EV.touch(key, 'call')); }, true);

  /* ---------------- фото, которые листаются наведением ----------------
     курсор левее — первое фото, правее — следующие; на телефоне листают пальцем; клик открывает фото на весь экран */
  const tall = EV.tall = (n) => /^p-|-portrait$/.test(n);
  EV.film = (L, { t = '', sz = 'm', cls = '' } = {}) => `<div class="film${cls ? ` ${cls}` : ''}" data-act="film" data-s="${L.join('|')}" data-t="${esc(t)}" role="button" tabindex="0" aria-label="${esc(t ? `${t}: открыть фото` : 'Открыть фото')}"><div class="film__s">${L.map((p, i) => `<img src="${img(p, sz)}" alt="" draggable="false" decoding="async"${tall(p) ? ' class="is-p"' : ''}${i ? ' loading="lazy"' : ''}>`).join('')}</div>${L.length > 1 ? `<div class="film__i" aria-hidden="true">${L.map((_, i) => `<i${i ? '' : ' class="is-on"'}></i>`).join('')}</div>` : ''}</div>`;
  EV.viewer = (L, i = 0, t = '') => { EV.setShots(L, t); ACT.photo({ dataset: { v: i } }); };
  ACT.film = (el) => EV.viewer(el.dataset.s.split('|'), el.__i || 0, el.dataset.t);
  const mark = (f, i) => { f.__i = i; const I = f.querySelector('.film__i'); if (I) [...I.children].forEach((x, j) => x.classList.toggle('is-on', j === i)); };
  /* следующее фото ещё грузится: до этого стоит прежнее, без серого прямоугольника */
  const show = (f, i) => {
    if ((f.__i || 0) === i) return; const s = f.firstElementChild, im = s.children[i]; mark(f, i);
    const go = () => { if (f.__i === i) s.scrollLeft = i * s.clientWidth; };
    if (!im || im.naturalWidth) go(); else im.decode().then(go, go);
  };
  const warm = (f) => { if (f.__w) return; f.__w = 1; $$('img[loading]', f).forEach((x) => { x.loading = 'eager'; }); };
  const byHover = matchMedia('(hover: hover)');
  let over = null;
  document.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !byHover.matches) return;
    const f = e.target.closest && e.target.closest('.film');
    if (over && over !== f) { show(over, 0); over = null; }
    if (!f || (drag && drag.on)) return; over = f; warm(f);
    const r = f.getBoundingClientRect(), n = f.dataset.s.split('|').length;
    show(f, Math.max(0, Math.min(n - 1, Math.floor((e.clientX - r.left) / r.width * n))));
  }, { passive: true });
  document.addEventListener('pointerleave', () => { if (over) { show(over, 0); over = null; } });
  document.addEventListener('keydown', (e) => { const f = e.target.closest && e.target.closest('.film'); if (!f || e.target !== f) return; const n = f.dataset.s.split('|').length; if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); warm(f); show(f, Math.max(0, Math.min(n - 1, (f.__i || 0) + (e.key === 'ArrowRight' ? 1 : -1)))); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f.click(); } });

  /* ---------------- ряд тянется мышью ---------------- */
  const ROW = '.rw__s, [data-drag]';
  let drag = null;
  EV.drag = (el) => { if (el) el.dataset.drag = ''; };
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button || e.target.closest('input, textarea, select')) return;
    const s = e.target.closest(ROW); if (s && s.scrollWidth - s.clientWidth > 8) drag = { s, x: e.clientX, l: s.scrollLeft, on: false, v: 0, p: e.clientX, t: e.timeStamp };
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; drag.s.classList.add('is-drag'); const q = getSelection(); if (q) q.removeAllRanges(); }
    if (e.timeStamp > drag.t) drag.v = (drag.p - e.clientX) / (e.timeStamp - drag.t); drag.p = e.clientX; drag.t = e.timeStamp;
    drag.s.scrollLeft = drag.l - dx;
  });
  const drop = (e) => {
    if (!drag) return; const { s, on, v, t } = drag; drag = null; if (!on) return;
    /* потянули, а не нажали: клик по карточке не срабатывает */
    const stop = (c) => { c.stopPropagation(); c.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true));
    const pad = parseFloat(getComputedStyle(s).scrollPaddingLeft) || 0, x0 = s.getBoundingClientRect().left + pad, aim = s.scrollLeft + (e.timeStamp - t < 80 ? v * 180 : 0), max = s.scrollWidth - s.clientWidth;
    const T = [...s.children].map((c) => c.getBoundingClientRect().left - x0 + s.scrollLeft), to = aim > max - 40 ? max : Math.max(0, Math.min(max, T.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a), 0)));
    const end = () => { clearTimeout(end.t); s.removeEventListener('scrollend', end); s.classList.remove('is-drag'); };
    if (Math.abs(to - s.scrollLeft) < 2) { end(); return; }
    s.addEventListener('scrollend', end); end.t = setTimeout(end, 700); s.scrollTo({ left: to, behavior: EV.reduced ? 'auto' : 'smooth' });
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', (e) => drop(e));
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest(`${ROW}, .film`)) e.preventDefault(); });

  /* ---------------- край ряда уходит в прозрачность, пока за ним что-то есть ---------------- */
  const fade = (s) => { const max = s.scrollWidth - s.clientWidth; s.classList.toggle('has-l', s.scrollLeft > 4); s.classList.toggle('has-r', s.scrollLeft < max - 4); };
  document.addEventListener('scroll', (e) => {
    const s = e.target; if (!s.classList) return;
    if (s.classList.contains('film__s')) { if (!over && s.clientWidth) mark(s.parentElement, Math.round(s.scrollLeft / s.clientWidth)); } else if (s.classList.contains('fade-r')) fade(s);
  }, { capture: true, passive: true });
  const near = new IntersectionObserver((L) => L.forEach((x) => { if (x.isIntersecting) { near.unobserve(x.target); setTimeout(() => warm(x.target), 400); } }));
  let raf = 0; const look = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { $$('.fade-r').forEach(fade); $$('.film').forEach((f) => { if (!f.__n) { f.__n = 1; near.observe(f); } }); }); };
  EV.fades = look; addEventListener('resize', look);
  ['#page', '#ovl'].forEach((q) => { const n = $(q); if (n) new MutationObserver(look).observe(n, { childList: true, subtree: true }); });

  /* ---------------- Брифик машет, пока с ним не познакомились ---------------- */
  let met = false;
  EV.meet = (on) => { if (on) { met = true; S.met = true; EV.persist(); } html.classList.toggle('bf-met', met || !!S.met); };
  (EV.resets = EV.resets || []).push(() => { if (S.met) met = true; EV.meet(); });
})();
