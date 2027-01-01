/* После мероприятия: кто отработал, отзывы и напоминание о них */
(() => {
  const { $, $$, S, P, esc, ty, icon, money, cap, low, ACT, VIEWS, nav } = EV;

  /* ================ после ================
     S.past — день прошёл. S.after: off — кто не работал, conf — это подтвердили, rev — отзывы (n звёзды, t слова, ph фото),
     rated — отзывы отправили или пропустили, seen — напоминание открывали */
  const A = () => S.after || (S.after = { conf: false, off: {}, rated: false, rev: {} }), aft = () => S.after || {};
  /* отзывы пишут о тех, с кем договорились; свадьбу вело агентство — о нём */
  const all = () => [EV.progAg(), ...EV.vendors().filter((v) => EV.sure(v.id))].filter(Boolean);
  const off = (v) => !!(aft().off || {})[v.id], been = () => all().filter((v) => !off(v));
  const rev = (v) => (aft().rev || {})[v.id] || {}, marks = () => been().filter((v) => rev(v).n).length;
  const step = () => (!aft().conf ? 1 : aft().rated || !been().length ? 3 : 2), due = () => !!S.past && all().length > 0 && step() < 3;
  const how = () => `Как ${{ f: 'прошла', m: 'прошёл', n: 'прошло' }[P().w.g]} ${P().w.nom}?`;
  const plea = () => { const L = been(); return L.length > 1 ? 'Оставьте отзывы подрядчикам' : `Оставьте отзыв ${L[0] && L[0].id === 'agency' ? 'агентству' : 'подрядчику'}`; };
  const many = (a, b) => (been().length > 1 ? a : b), why = () => `Звёзды и пара слов помогут другим ${P().wed ? 'парам ' : ''}выбрать`;
  const goBtn = () => `<button class="btn btn--dark" type="button" data-go="after">Оставить ${many('отзывы', 'отзыв')}</button>`;

  /* ---------------- страница: сначала кто отработал, потом отзывы ---------------- */
  const FROM = { plan: ['plan', 'План'], messages: ['messages/brifik', 'Сообщения'] }, PH = 3;
  let from = ''; const came = () => FROM[from] || ['project', P().w.your];
  EV.lateTab = () => came()[0].split('/')[0];
  const face = (v) => `${EV.vFace(v)}<span class="row__t"><small>${esc(v.role)}</small><b>${ty(esc(v.name))}</b></span>`;
  const starN = (n) => (!n ? '' : `<span class="row__p num rvw__n"><span class="sr">Оценка </span>${icon('i-star', 18)}${n}</span>`);
  const stars = (id, n) => `<div class="strs" role="group" aria-label="Оценка">${[1, 2, 3, 4, 5].map((k) => `<button type="button" data-act="aStar" data-v="${id}/${k}" aria-label="${k} из 5" aria-pressed="${n >= k}">${icon('i-star', 26)}</button>`).join('')}</div>`;
  const confRow = (v) => `<button class="row row--v aft__r" type="button" role="checkbox" aria-checked="${!off(v)}" data-act="aOff" data-v="${v.id}">${face(v)}<span class="aft__c">${icon('i-check', 16)}</span></button>`;
  const photos = (v, L) => `<div class="rvw__g">${L.map((s, i) => `<span class="rvw__i"><img src="${s}" alt="Фото ${i + 1}"><button type="button" data-act="aPhDel" data-v="${v.id}/${i}" aria-label="Убрать фото ${i + 1}">${icon('i-close', 14)}</button></span>`).join('')}${L.length < PH ? `<button class="lnk lnk--quiet" type="button" data-act="aPhAdd" data-v="${v.id}">${icon('i-camera', 20)}Добавить фото</button>` : ''}</div>`;
  const rateRow = (v) => {
    const r = rev(v);
    return `<div class="rvw"><div class="rvw__p">${face(v)}</div>${stars(v.id, r.n || 0)}${r.n ? `<div class="rvw__t"><textarea class="inp" rows="1" data-rev="${v.id}" maxlength="400" aria-label="Отзыв: ${esc(v.name)}" placeholder="${r.n > 3 ? 'Что понравилось' : 'Что пошло не так'}">${esc(r.t || '')}</textarea>${photos(v, r.ph || [])}</div>` : ''}</div>`;
  };
  const doneRow = (v, end) => `<button class="row row--v" type="button" data-go="messages/${v.key}">${face(v)}${end}<span class="row__c">${icon('i-chev-r', 20)}</span></button>`;
  const btn = () => {
    const st = step(); if (st === 1) return `<button class="btn btn--dark btn--lg" type="button" data-act="aConf"${been().length ? '' : ' disabled'}>Подтвердить</button>`;
    if (st === 2) return `<button class="btn btn--dark btn--lg" type="button" data-act="aRate">${!marks() ? 'Пропустить' : marks() > 1 ? 'Отправить отзывы' : 'Отправить отзыв'}</button>`;
    return marks() ? '' : `<button class="btn btn--soft btn--lg" type="button" data-act="aBack">Оставить ${many('отзывы', 'отзыв')}</button>`;
  };
  const text = () => {
    const st = step(); if (st === 1) return [P().wed ? 'Поздравляем со свадьбой' : P().w.done, 'Подтвердите, кто отработал, и получите бонус 10% на следующее мероприятие'];
    if (st === 2) return ['Как всё прошло?', why()];
    return [marks() ? `Спасибо за ${marks() > 1 ? 'отзывы' : 'отзыв'}` : 'Готово, спасибо', 'Бонус 10% на следующее мероприятие лежит в вашем профиле'];
  };
  const fitText = (t) => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight + 2}px`; };
  const drawAfter = () => {
    const st = step(), [h, p] = text(), b = btn(), L = st === 1 ? all() : been(), [to, back] = came();
    $('#page').innerHTML = `${EV.back(to, back)}<header class="ph"><h1>${ty(h)}</h1></header><p class="ph__s">${ty(p)}</p><div class="rows aft">${L.map(st === 1 ? confRow : st === 2 ? rateRow : (v) => doneRow(v, starN(rev(v).n))).join('')}</div>${b ? `<div class="aft__f">${b}</div>` : ''}`;
    $$('[data-rev]').forEach(fitText); if (b) EV.bar2(b); else EV.bar();
  };
  VIEWS.after = () => {
    if (!all().length) return nav('project', { replace: true });
    EV.page('', 'pg--after'); drawAfter();
  };
  const redrawAfter = (up) => { EV.persist(); if (EV.cur() !== 'after') return; EV.keepFocus(drawAfter); if (up) scrollTo({ top: 0, behavior: EV.reduced ? 'auto' : 'smooth' }); };
  ACT.aOff = (el) => {
    const o = A().off, id = el.dataset.v; if (o[id]) delete o[id]; else o[id] = 1; EV.persist();
    el.setAttribute('aria-checked', !o[id]); document.querySelectorAll('[data-act="aConf"]').forEach((b) => { b.disabled = !been().length; });
  };
  ACT.aConf = () => { A().conf = true; my().bonus = true; keep(); redrawAfter(true); };
  ACT.aStar = (el) => { const [id, n] = el.dataset.v.split('/'), r = A().rev[id] || (A().rev[id] = {}); r.n = r.n === +n ? 0 : +n; redrawAfter(); };
  ACT.aRate = () => { A().rated = true; turn(); redrawAfter(true); EV.drawTabs(); };
  ACT.aBack = () => { A().rated = false; redrawAfter(true); };
  document.addEventListener('input', (e) => { const id = e.target.dataset && e.target.dataset.rev; if (!id) return; (A().rev[id] = A().rev[id] || {}).t = e.target.value; fitText(e.target); EV.persist(); });
  ACT.aPhAdd = (el) => {
    const id = el.dataset.v, f = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: true });
    f.addEventListener('change', async () => {
      const r = A().rev[id] || (A().rev[id] = {}), L = r.ph || [], add = (await Promise.all([...f.files].slice(0, PH - L.length).map((x) => EV.smallPhoto(x, 480)))).filter(Boolean);
      if (add.length) { r.ph = [...L, ...add]; redrawAfter(); }
    }); f.click();
  };
  ACT.aPhDel = (el) => { const [id, i] = el.dataset.v.split('/'), r = rev({ id }); if (r.ph) { r.ph = r.ph.filter((x, k) => k !== +i); redrawAfter(); } };

  /* ---------------- те же слова на соседних страницах ---------------- */
  /* напоминание: в «Сообщениях» строка в списке и первые слова Брифика, а на странице мероприятия кнопка над подрядчиками */
  EV.nudge = () => (due() ? plea() : '');
  EV.nudgeHTML = () => (due() ? `<div><div class="bfd__t"><p>${ty(`${how()} ${plea()}: ${low(why())}.`)}</p>${goBtn()}</div></div>` : '');
  EV.nudgeNew = () => due() && !aft().seen;
  EV.lateHTML = () => `${due() ? `<button class="aft__n" type="button" data-go="after"><span>${ty(`<b>${how()}</b> ${plea()}`)}</span>${icon('i-chev-r', 20)}</button>` : ''}<section class="sc sc--v"><div class="sc__h"><h2>${all().length > 1 ? 'Подрядчики' : EV.progAg() ? 'Организатор' : 'Подрядчик'}</h2></div><div class="rows">${all().map((v) => doneRow(v, v.sum ? `<span class="row__p num">${money(v.sum)}</span>` : '')).join('')}</div></section>`;
  EV.lateHead = () => `<div class="hr__t">${due() ? `<p>${ty(`${plea()}: ${low(why())}`)}</p>${goBtn()}` : `<p>${marks() ? `Спасибо, ${marks() > 1 ? 'отзывы отправлены' : 'отзыв отправлен'}` : ty(esc([cap(EV.whenTxt()), EV.whereNm()].filter(Boolean).join(', ')))}</p>`}</div>`;

  /* ================ день прошёл ================
     На следующий день после даты об отзывах напоминает Брифик в «Сообщениях» и строка на странице мероприятия.
     Отзывы оставили или пропустили, дату перенесли вперёд — напоминания нет нигде. Дня в брифе нет — ждать нечего */
  /* прежние сохранения: ответы гостей, программа по минутам и суммы по факту. Число ответивших уже стоит в смете, оно и остаётся в брифе */
  const tidy = () => {
    if (S.rsvp && S.rsvp.applied) { S.brief.guests = S.rsvp.yes; if (S.sentBrief) S.sentBrief.guests = S.rsvp.yes; }
    ['rsvp', 'guests', 'dayStep', 'dayUndo', 'seenAfter'].forEach((k) => { delete S[k]; });
    const a = S.after; if (a && a.sums) { delete a.sums; delete a.cur; if (!a.conf) a.off = {}; }
  };
  function turn() {
    if (!S.b || EV.cur() === 'shared') return; tidy();
    const on = EV.exactDate() && EV.party() < EV.T;
    if (on && !S.past && (EV.agNow() || all().length)) Object.assign(S, { past: true, pastOn: S.brief.date });
    else if (!on && S.past && S.pastOn) { S.past = false; delete S.pastOn; delete S.after; }
    if (S.past) EV.toDay();
    if (due() && !aft().seen && (EV.cur() === 'after' || (EV.cur() === 'messages' && EV.args()[0] === 'brifik'))) A().seen = 1;
  }
  const route0 = EV.onRoute, unread0 = EV.unread;
  EV.onRoute = (v, prev) => { if (prev !== 'after') from = prev; turn(); route0(v, prev); };
  EV.unread = () => unread0() + (EV.nudgeNew() ? 1 : 0);
  /* день сменился, пока страница открыта */
  const mark = () => [!!S.past, due(), EV.nudgeNew()].join();
  let was = null; (EV.resets = EV.resets || []).push(() => { was = null; });
  setInterval(() => {
    if (document.hidden || EV.pressed() || $('#mdl') || !S.opened) return;
    turn(); const m = mark(), same = m === was || was === null, v = EV.cur(); was = m; if (same) return;
    EV.persist(); EV.drawTabs(); if (v === 'project') EV.keepFocus(() => VIEWS.project([], v)); else if (v === 'plan') EV.redrawPlan(); else if (v === 'messages') EV.talksLive();
  }, 1000);

  /* что говорит Брифик, когда всё прошло */
  EV.lateAnswer = (t, T = ` ${t} `, w, q) => {
    if (!S.past || !all().length) return null;
    const id = w === 'concept' ? 'decor' : w, v = id && all().find((x) => x.id === id), st = step(), go = { go: 'after', c: [] };
    if (/ (?:что|а)(?: [а-я]+)? дальше | что (?:теперь|сейчас|потом) | следующ[а-я]* (?:шаг|пункт) | как(?:ие|ая) (?:[а-я]+ )?(?:задач|дела)[а-я]* /.test(T)) return { t: st === 1 ? 'Подтвердите, кто отработал, и оставьте отзывы.' : st === 2 ? `Осталось оставить ${many('отзывы', 'отзыв')}.` : 'Всё готово, спасибо.', ...go };
    if (v && !q && / (?:не (?:приехал[а-я]*|пришел|пришл[аи]|был[аои]?|отработал[а-я]*|явил[а-я]*)|подвел[а-я]*) /.test(T)) {
      if (aft().conf) return { t: st === 2 ? 'Напишите об этом в отзыве.' : 'Вы уже подтвердили, кто отработал.', ...go };
      A().off[v.id] = 1; EV.persist(); return { t: `Снял отметку: ${EV.nm(v)}.`, ...go };
    }
    if (/ (?:отзыв[а-я]*|оцен[а-я]*) /.test(T)) {
      if (st === 3 && !marks()) A().rated = false;
      return { t: st === 1 ? 'Сначала подтвердите, кто отработал, сразу после откроются отзывы.' : step() === 2 ? 'Поставьте звёзды и напишите пару слов.' : 'Отзывы уже отправлены, спасибо!', ...go };
    }
    if (/ (?:бонус[а-я]*|скидк[а-я]*) /.test(T)) return { t: my().bonus ? 'Бонус 10% на следующее мероприятие лежит в вашем профиле.' : 'Бонус 10% начислю, как только подтвердите, кто отработал.' };
    return null;
  };

  /* встроенному окну браузер буфер не открывает: тогда копируем через выделение, а если не вышло и так, кнопка об этом скажет */
  const copy = async (link) => {
    const url = /^\w+:/.test(link) ? link : `https://${link}`;
    try { await navigator.clipboard.writeText(url); return true; } catch (e) { /* буфер закрыт */ }
    const f = document.activeElement, a = Object.assign(document.createElement('textarea'), { className: 'sr', value: url });
    document.body.append(a); a.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (e) { /* копировать нельзя */ }
    a.remove(); if (f) f.focus({ preventScroll: true }); return ok;
  };
  /* отвечает сама кнопка, потом возвращает прежние слова */
  const copyBy = async (el, link) => {
    const ok = await copy(link), t = ok ? 'Ссылка скопирована' : 'Не удалось скопировать';
    el.dataset.t = el.dataset.t || el.textContent; clearTimeout(el.back); el.back = setTimeout(() => { el.textContent = el.dataset.t; delete el.dataset.t; }, 2400);
    el.innerHTML = `${ok ? icon('i-check', 20) : ''}${t}`; return { ok, t };
  };
  EV.copyBy = copyBy;

  /* бонус за подтверждённые сделки принадлежит человеку, его запись ведёт profile.js */
  const my = () => EV.acc.my(), keep = () => EV.acc.keep();
})();
