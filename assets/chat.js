/* чат с Брификом: лента, подсказки и поле ввода; что ответить, решает ask.js */
(() => {
  const { $, S, esc, ty, bfSvg, icon, P, ACT, nav, sleep, reduced } = EV;
  const box = $('#chatIn'), sc = $('#chatSc'), form = $('#cin'), ta = $('#cinT');
  let busy = false, turn = 0;
  /* на компьютере ответ остаётся на виду, даже если Брифик открыл другую страницу; у списка и в сообщениях своё место для чата */
  const html = document.documentElement, wide = matchMedia('(min-width: 1100px)');
  let hold = false;
  const keep = () => { if (EV.cur() !== 'agency' && !$('#cab').matches('.is-side, .is-talks, .is-solo')) html.classList.add('chat-open'); };
  /* лицо и имя в шапке одной строкой */
  $('#chatN').insertAdjacentHTML('afterbegin', bfSvg());

  /* ---------------- пузырь по тексту ---------------- */
  /* строки переносятся красиво, раньше края, и справа в пузыре оставалось пустое место. Ширину берём по самой длинной строке; если текст от этого перенёсся иначе, пузырь остаётся прежним */
  const BUB = '.tm:not(.tm--dots) > p, .msg--u > p, .said > p', lanes = new WeakMap();
  const hug = (P) => {
    const r = document.createRange(); P.forEach((p) => { p.style.width = ''; });
    /* в узком пузыре строки иногда ложатся короче прежнего: примеряем ещё раз, пока справа не станет пусто */
    for (let n = 0; n < 4 && P.length; n++) {
      const M = P.map((p) => {
        const b = p.offsetWidth; if (!b) return null; r.selectNodeContents(p);
        const q = [...r.getClientRects()].filter((c) => c.width > 1), s = getComputedStyle(p), z = p.getBoundingClientRect().width / b, k = z && Math.abs(z - 1) > .01 ? z : 1; if (!q.length) return null;
        const w = Math.ceil((Math.max(...q.map((c) => c.right)) - Math.min(...q.map((c) => c.left))) / k + parseFloat(s.paddingLeft) + parseFloat(s.paddingRight));
        return b - w > 1 ? { p, w, hi: b, h: p.offsetHeight } : null;
      }).filter(Boolean);
      M.forEach((m) => { m.p.style.width = `${m.w}px`; }); const bad = M.filter((m) => m.p.offsetHeight !== m.h); P = M.filter((m) => !bad.includes(m)).map((m) => m.p);
      /* строка не влезла и добавилась лишняя: ищем самую узкую ширину с прежним числом строк */
      for (let i = 0; i < 4 && bad.length; i++) { bad.forEach((m) => { m.at = (m.w + m.hi) >> 1; m.p.style.width = `${m.at}px`; }); bad.forEach((m) => { if (m.p.offsetHeight === m.h) m.hi = m.at; else m.w = m.at; }); }
      bad.forEach((m) => { m.p.style.width = `${m.hi}px`; });
    }
  };
  EV.hug = (root) => hug(EV.$$(BUB, root));
  /* лента стала шире или уже: меряем заново. Новые сообщения меряем до того, как их покажут */
  const lane = new ResizeObserver((L) => L.forEach((e) => { const w = Math.round(e.contentRect.width); if (lanes.get(e.target) === w) return; lanes.set(e.target, w); EV.hug(e.target); }));
  new MutationObserver((L) => {
    const P = new Set(); L.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType !== 1 || !n.isConnected) return; if (n.matches(BUB)) P.add(n); EV.$$(BUB, n).forEach((p) => P.add(p)); }));
    if (!P.size) return; hug([...P].filter((p) => !p.style.width));
    P.forEach((p) => { const b = p.closest('.tk__i, .mc__f > div, #chatIn, .said'); if (b && !lanes.has(b)) { lanes.set(b, -1); lane.observe(b); } });
  }).observe(document.body, { childList: true, subtree: true });
  document.fonts.ready.then(() => EV.hug(document));

  /* ---------------- вид ---------------- */
  /* «DJ» не остаётся в конце строки без имени */
  const tel = (h) => h.replace(/DJ (?=[А-ЯЁ])/g, `DJ${EV.NB}`).replace(/\+7[\s\u00A0]\d{3}[\s\u00A0]\d{3}-\d\d-\d\d/g, (n) => `<a class="tel num" href="tel:${n.replace(/[^+\d]/g, '')}">${n}</a>`);
  /* «Изменить» есть, пока сообщение можно отозвать: после ответа ничего не меняли, подрядчикам ничего не ушло */
  const mark = () => JSON.stringify([S.b, S.brief, S.save, EV.hiddenAll(), S.chosen || {}, EV.ownList()]);
  const full = () => JSON.stringify({ ...S, chat: 0, ask: 0, wish: 0, note: 0 });
  const open = (m, i) => m.w === 'u' && m.t && !m.ph && !busy && i >= S.chat.length - 2 && !m.did && (S.sentAt ? !m.was : !m.end || m.end === mark());
  EV.drawChat = () => {
    const L = S.chat, last = L.length - 1;
    box.innerHTML = L.map((m, i) => m.w === 'u'
      ? `<div class="msg msg--u">${m.ph ? `<div class="mph">${m.ph.map((u) => `<img src="${u}" alt="">`).join('')}</div>` : ''}${m.t ? `<p>${ty(esc(m.t))}</p>` : ''}${open(m, i) ? `<button class="lnk lnk--quiet" type="button" data-act="chatEdit">${icon('i-edit', 18)}Изменить</button>` : ''}</div>`
      : `<div class="msg msg--b">${i === last ? bfSvg() : ''}${m.t.map((x) => `<p>${tel(ty(esc(x)))}</p>`).join('')}${(m.v || []).length ? EV.vsHTML(m.v) : ''}${i === last && (m.c || []).length ? `<div class="chips">${m.c.map((c) => (c === EV.attachChip ? `<button class="chip chip--i" type="button" data-act="attach">${icon('i-clip', 18)}${c}</button>` : `<button class="chip" type="button" data-act="chip">${esc(c)}</button>`)).join('')}</div>` : ''}</div>`).join('') + (busy ? `<div class="msg msg--b">${bfSvg('is-think')}</div>` : '');
    /* пока в ленте одна реплика, хватает лица в шапке: два рядом выглядели бы повтором */
    box.classList.toggle('is-one', L.length < 2 && !busy);
    if (hold) keep();
    tail();
    if (S.b && EV.holder) EV.holder(EV.cur());
  };
  /* короткий ответ стоит у поля; длинный читают с начала: сверху остаётся вопрос, и лицо у ответа не встаёт вплотную к лицу в шапке.
     Не хватает пары строк: докручиваем до конца, чтобы подсказки не заходили под поле */
  let to = 0, own = false;
  const tail = () => {
    const b = box.lastElementChild, u = b && b.previousElementSibling, q = u && u.matches('.msg--u') && u.offsetHeight < sc.clientHeight * .4 ? u : b && b.querySelector('p');
    const end = sc.scrollHeight - sc.clientHeight, top = q ? q.getBoundingClientRect().top - sc.getBoundingClientRect().top + sc.scrollTop - 8 : end;
    sc.scrollTop = S.chat.length > 1 || busy ? (top + 40 < end ? top : end) : 0; to = sc.scrollTop; own = false;
  };
  /* чат развернули, свернули или повернули планшет: последний ответ остаётся на виду, пока ленту не листали */
  sc.addEventListener('scroll', () => { own = Math.abs(sc.scrollTop - to) > 40; }, { passive: true });
  const ro = new ResizeObserver(() => { if (!own) tail(); }); ro.observe(box); ro.observe(sc);
  /* реплика Брифика на действия в проекте: новая заменяет прошлую, лента не растёт */
  EV.say = (t, c, o = {}) => {
    const L = S.chat, m = { w: 'b', t: [].concat(t).filter(Boolean), ...tips(c, o.n), ...(o.h ? { h: o.h } : {}), auto: true };
    if (L.length && L[L.length - 1].auto) L[L.length - 1] = m; else L.push(m);
    EV.drawChat();
  };
  /* подсказки о том, что сейчас на экране: о смете, об агентстве или о плане. Больше двух не показываем */
  function chips() {
    if (S.sentAt) return EV.sentChips ? EV.sentChips() : [];
    if (EV.cur() === 'agency') return ['Что они берут на себя?', 'Сколько стоит их работа?'];
    const plan = EV.planChips && EV.planChips(), ask = EV.exactDate() ? EV.restChip() : 'Когда лучше?';
    /* кого-то уже выбрали: дальше спрашивают остальных и смотрят, что делать */
    if (EV.begun()) return plan || ['Что дальше?', EV.restChip()];
    if (plan) return plan.length ? [ask] : [];
    const out = EV.waits();
    return [out.length ? `Добавь ${EV.partsTxt([out[0]], 2)}` : '', EV.canSave() ? 'На чём сэкономить?' : '', ask, EV.howOf() !== 'self' ? 'Сколько возьмёт агентство?' : ''];
  }
  /* только что заданный вопрос второй раз не предлагаем */
  const key = (s) => s.toLowerCase().replace(/[^а-яёa-z0-9 ]/g, '').trim();
  const pack = (l, n = 2) => { const u = S.chat.filter((m) => m.w === 'u').pop(), q = u ? key(u.t) : ''; return l.filter((x) => x && key(x) !== q && !(u && ((u.ph && x === EV.attachChip) || (EV.sameWish && EV.sameWish(x, u.t))))).slice(0, n); };
  /* подсказки без ответа (st) меняются вместе со страницей */
  const tips = (c, n) => (c ? { c: pack(c, n) } : { c: pack(chips()), st: 1 });
  EV.freshChips = () => {
    const n = (S.chat || []).length, m = n && S.chat[n - 1], u = n > 1 && S.chat[n - 2]; if (u && !!$('.msg--u .lnk', box) !== !!open(u, n - 2)) EV.drawChat();
    if (!m || m.w !== 'b' || !m.st || !S.b) return;
    if (!S.sentAt && m.hi && EV.begun() && m.t[0] !== EV.nextLine()) { EV.hint(); return; }
    const c = pack(chips()); if (c.join('|') !== (m.c || []).join('|')) { m.c = c; EV.drawChat(); }
  };
  /* что делать сейчас */
  EV.hint = (hello) => {
    if (S.sentAt) { if (EV.sentHint) EV.sentHint(); return; }
    const mine = () => { S.chat[S.chat.length - 1].hi = 1; };
    if (!hello || EV.begun()) { EV.say([EV.nextLine()]); mine(); return; }
    /* в смету встало не всё, что просили: так и говорим */
    const out = EV.waits(), on = EV.asked().filter((k) => EV.inSum(k)), few = out.length < 3;
    const has = !out.length ? 'Подобрал всё, что вы просили.' : !on.length ? 'Варианты подобрал, в смете пока пусто.' : on.length < 4 ? `В смете сейчас ${EV.partsTxt(on, 0)}, ${few ? EV.partsTxt(out, 2) : 'остальное'} можно добавить.` : few ? `В смете всё, кроме ${EV.partsTxt(out, 1)}.` : 'В смете сейчас главное, остальное можно добавить.';
    const say = out.length ? `«добавь ${EV.partsTxt([out[0]], 2)}»` : EV.inSum('venue') && S.brief.city === 'Подмосковье' ? '«площадка ближе к Москве»' : EV.inSum('photo') ? '«фотограф подешевле»' : '«покажи других»';
    const and = EV.headsTxt() ? `«${S.brief.guests + 20} гостей»` : say === '«покажи других»' ? '«подешевле»' : '«покажи других»';
    EV.say([has, `Напишите, что поменять: например, ${say} или ${and}. Подборка и смета обновятся сразу.`]); mine();
  };
  /* вышли из пункта или списка: подсказки снова про весь проект. Страницу открыл сам ответ — его подсказки уже про неё */
  let led = null;
  EV.leaveItem = () => { S.step = 'send'; const m = S.chat[S.chat.length - 1]; if (!m || m.auto) EV.hint(true); else if (m.w === 'b') { if (m !== led) { m.c = pack(chips()); m.st = 1; } delete m.it; } led = null; };

  /* ---------------- поле ввода ---------------- */
  /* пусто — справа микрофон; написали — за ним встаёт «Отправить», а микрофон уступает место.
     Текст в одну строку не поместился — он сверху на всю ширину, кнопки под ним. Одно поле на чат и переписку */
  EV.field = (f, t) => {
    let ready = false;
    return () => {
      const has = !!t.value.trim(), move = ready && !reduced && has !== f.classList.contains('has-t'), k = EV.scale(); ready = true;
      f.classList.toggle('has-t', has); f.classList.remove('is-tall'); t.style.height = `${44 * k}px`;
      if (t.scrollHeight > 46 * k) f.classList.add('is-tall');
      t.style.height = `${Math.max(44 * k, Math.min(148 * k, t.scrollHeight))}px`;
      if (!move) return;
      const o = { duration: 200, easing: 'cubic-bezier(.2, .8, .2, 1)' }, m = f.querySelector('.cin__m'), s = f.querySelector('.cin__s');
      m.animate([{ transform: `translateX(${has ? 3 : -3}rem)` }, { transform: 'none' }], o); if (has) s.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], o);
    };
  };
  const grow = EV.field(form, ta); grow();
  ta.addEventListener('input', grow);
  /* после отправки кнопка исчезает: курсор остаётся в поле, на телефоне клавиатура закрывается */
  EV.backTo = (t) => { if (matchMedia('(hover: hover)').matches) t.focus({ preventScroll: true }); };
  /* нажали мимо кнопок, но внутри поля: можно писать */
  form.addEventListener('click', (e) => { if (!e.target.closest('button, textarea')) ta.focus(); });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } });
  /* написали, пока Брифик думает: текст ждёт в поле и уходит сразу после ответа */
  let after = null;
  /* сменили мероприятие, пока Брифик думал: в новое ответ и правка не попадают, а в прежнем он ответит, когда к нему вернутся */
  (EV.resets = EV.resets || []).push(() => {
    const my = ++turn, m = (S.chat || []).slice(-1)[0]; busy = false; after = null;
    if (m && m.w === 'u' && S.opened) setTimeout(() => { if (my !== turn || busy) return; S.chat.pop(); send(m.t, m.ph ? { ph: m.ph, tags: m.tags } : {}); }, 400);
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (!ta.value.trim()) { ta.focus(); return; } if (busy) { after = () => form.requestSubmit(); return; } const t = ta.value; ta.value = ''; grow(); EV.backTo(ta); send(t); });
  ACT.chip = (el) => { if (!(EV.chipAct && EV.chipAct(el.textContent))) send(el.textContent); };
  ACT.chatEdit = () => {
    const i = S.chat.map((m) => m.w).lastIndexOf('u'); if (i < 0) return;
    const m = S.chat[i]; S.chat.splice(i);
    if (m.was) { const u = JSON.parse(m.was); S.b = u.b; S.save = u.save; S.brief = u.brief; S.step = u.step; S.chosen = u.chosen || {}; S.chosenOn = u.on || {}; S.dayTold = u.told; S.own = u.own;
      const h = u.hid || [], H = EV.hiddenAll(); H.filter((x) => !h.includes(x)).forEach((x) => EV.unhide(x)); h.filter((x) => !H.includes(x)).forEach((x) => EV.hide(x)); EV.quiet = Date.now(); EV.redraw({ to: false }); }
    if (!S.chat.length) EV.hint(true); else EV.drawChat();
    ta.value = m.t; grow(); ta.focus();
  };
  async function send(text, o = {}) {
    text = text.trim(); if (!text && !o.ph) return;
    if (busy) { after = () => send(text, o); return; }
    const was = S.sentAt ? null : JSON.stringify({ b: S.b, save: S.save, brief: S.brief, step: S.step, hid: EV.hiddenAll(), chosen: S.chosen || {}, on: S.chosenOn || {}, told: S.dayTold, own: EV.ownList() }), from = EV.total(), item = EV.cur() === 'item' ? EV.args() : null, slot = item && EV.slot(item[0]), pick = slot && slot.pick;
    const me = { w: 'u', t: text, was, ...(o.ph ? { ph: o.ph, tags: o.tags } : {}) }; S.chat.forEach((m) => { if (m.w === 'u') { delete m.was; delete m.end; m.did = 1; } });
    S.chat.push(me); busy = true; EV.drawChat(); EV.persist(); const mine = turn;
    await sleep(reduced ? 40 : 1000); if (mine !== turn) return;
    const a = S.sentAt ? full() : '', said = EV.askWord(EV.mend(text)); let r; try { r = (!o.ph && EV.reach(said)) || EV.itemAnswer(said, item, o.tags) || EV.answer(said); r = EV.keepAsk(r, said); } catch (e) { busy = false; EV.drawChat(); throw e; }
    if (r.sent || (a && full() !== a)) me.did = 1;
    /* на странице пункта и в списке подсказки остаются и после ответа без своих, кроме вопроса и перехода */
    const sec = item ? '' : EV.listOn(), here = item || sec, own = r.c && (r.c.length || !here || r.go || r.fn || /\?$/.test([].concat(r.t).filter(Boolean).pop() || ''));
    const c = own ? r.c : item ? EV.itemChips([item[0], pick === item[1] && EV.slot(item[0]) ? EV.slot(item[0]).pick : item[1]]) : sec ? EV.listChips(sec) : undefined;
    busy = false; S.chat.push({ w: 'b', t: [].concat(r.t).filter(Boolean), ...(r.v && r.v.length ? { v: r.v } : {}), /* свои кнопки ответа, например три свободных дня, остаются все */ ...tips(c, own || (sec && !S.sentAt) ? 3 : 2), ...(r.h ? { h: r.h } : {}), ...(here && !own ? { it: 1 } : {}), at: Date.now() }); led = here && own && r.c.length && r.go && !/^(?:item|list|compare)/.test(r.go) ? S.chat[S.chat.length - 1] : null; EV.drawChat();
    /* внутри пункта остаёмся на месте; сменился вариант — открываем новый */
    const now = item && !S.sentAt && EV.slot(item[0]);
    EV.quiet = Date.now();
    if (wide.matches && (sec || html.matches('.chat-open, .chat-full'))) { hold = true; setTimeout(() => { hold = false; }, 400); }
    if (r.fn) r.fn(); else if (r.row) { if (EV.cur() !== 'project') nav('project'); else if (EV.isMob()) ACT.chatClose(); EV.toRow(r.row); } else if (r.go) nav(r.go); else if (now && !r.stay && pick === item[1] && now.pick !== pick) nav(`item/${item[0]}/${now.pick}`, { replace: true }); else if (r.ch && !item && !['project', 'list'].includes(EV.cur())) nav('project'); else EV.redraw({ from });
    if (!S.sentAt) { me.end = mark(); EV.persist(); }
    if (after) { const f = after; after = null; f(); }
  }
  EV.ask = send;

})();
