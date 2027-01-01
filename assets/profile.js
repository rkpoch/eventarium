/* Человек: его запись, поля и код для входа, страница «Профиль», файл с данными, удаление аккаунта */
(() => {
  const { $, $$, S, D, esc, ty, icon, money, plural, toast, reduced, sleep, isMob, ACT, VIEWS, nav, MGEN, NB } = EV;

  /* ================ человек ================ */
  /* имя, контакты, уведомления и бонус принадлежат человеку: во всех его мероприятиях они одни и те же. Сам пароль нигде не хранится, только когда его задали */
  const MINE = 'eventarium.me';
  let mine = null;
  const my = () => { if (!mine) { try { mine = JSON.parse(localStorage.getItem(MINE) || 'null'); } catch (e) { mine = null; } if (!mine) mine = { me: S.me || {}, notify: S.notify, bonus: !!(S.after && S.after.conf) }; } return mine; };
  const keep = () => { try { localStorage.setItem(MINE, JSON.stringify(my())); } catch (e) { /* хранилище недоступно: живём в памяти */ } };
  /* self — человек входил сам: чего он о себе не указал, то и пусто */
  EV.me = () => ({ ...(my().self ? {} : D.me), ...my().me });
  const setName = (v) => { const w = v.split(' '); Object.assign(my().me, { name: v, first: w[0], ini: w.slice(0, 2).map((x) => [...x][0]).join('').toUpperCase() }); };
  const notify = () => my().notify || (my().notify = { deals: true, due: true, guests: false, to: 'tg' });
  /* had — аккаунт уже был, имя и контакты приходят вместе с ним; Яндекс отдаёт их и при первом входе */
  const signed = ({ by, to, name }, had) => {
    const m = my(), fresh = !m.me.name;
    if (fresh && (had || by === 'yandex')) m.me = { ...D.me, ...m.me };
    if (name) setName(name); if (to) m.me[by] = to;
    if (fresh) notify().to = m.me.phone ? 'tg' : 'mail';
    m.self = true; keep();
  };
  EV.acc = { my, keep, signed };

  /* ================ поля ================ */
  const digits = (v) => v.replace(/\D/g, '');
  /* российский номер без кода страны, с чего бы его ни начали: +7, 8 или сразу 9. null — номер другой страны */
  const local = (v) => {
    let n = digits(v);
    if (/^\s*\+/.test(v)) { if (n && n[0] !== '7') return null; n = n.slice(1); }
    return /^[78]9/.test(n) || (n.length > 10 && /^[78]/.test(n)) ? n.slice(1) : n;
  };
  const shape = (v) => {
    const t = v.slice(Math.max(0, v.lastIndexOf('+'))), n = local(t);
    if (n === null) return `+${digits(t).slice(0, 15)}`; if (!n) return t.replace(/[^\d+ ]/g, '');
    return `+7 ${n.slice(0, 3)}${n[3] ? ` ${n.slice(3, 6)}` : ''}${n[6] ? `-${n.slice(6, 8)}` : ''}${n[8] ? `-${n.slice(8, 10)}` : ''}`;
  };
  const end = (el) => { try { el.setSelectionRange(99, 99); } catch (e) { /* у поля почты курсор не двигают */ } };
  /* номер сам встаёт в вид «+7 926 555-12-34», курсор остаётся у той же цифры */
  const reshape = (el) => {
    const k = digits(shape(el.value.slice(0, el.selectionStart))).length, v = shape(el.value); if (v === el.value) return;
    el.value = v; let i = 0; for (let n = k; n && i < v.length; i++) if (/\d/.test(v[i])) n--;
    if (v.startsWith('+7 ')) i = Math.max(3, i); el.setSelectionRange(i, i);
  };
  const CHECK = {
    name: (v) => (/\p{L}/u.test(v) ? '' : 'Напишите, как вас зовут'),
    phone: (v) => {
      const n = local(v), k = n === null ? 0 : 10 - n.length; if (n === '') return 'Введите номер телефона';
      return n === null ? (digits(v).length < 10 ? 'Номер короткий' : '') : k > 0 ? `Номер короткий, не хватает ${k} ${plural(k, ['цифры', 'цифр', 'цифр'])}` : '';
    },
    mail: (v) => (!v ? 'Введите адрес почты' : /^[^\s@,;]+@[^\s@.,;]+(?:\.[^\s@.,;]+)*\.[^\s@.,;]{2,}$/.test(v) ? '' : 'Не похоже на адрес почты'),
    pass: (v) => (!v ? 'Введите пароль' : v.length < 8 ? 'Неверный пароль' : ''),
    neu: (v) => (!v ? 'Придумайте пароль' : v.length < 8 ? 'Короткий пароль, нужно от 8 символов' : ''),
  };
  const FLD = {
    name: ['Как вас зовут', 'type="text" autocomplete="name" autocapitalize="words" maxlength="60"'],
    phone: ['Номер телефона', 'type="tel" inputmode="tel" autocomplete="tel" maxlength="40"'],
    mail: ['Адрес почты', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="80"'],
    pass: ['Пароль', 'type="password" autocomplete="current-password" maxlength="80"'],
    neu: ['Новый пароль', 'type="password" autocomplete="new-password" maxlength="80"'],
  };
  const secret = (k) => k === 'pass' || k === 'neu';
  const field = ([k, o = {}], last) => {
    const i = `<input class="inp" id="f-${k}" ${FLD[k][1]} enterkeyhint="${last ? 'go' : 'next'}" value="${esc(o.val || (k === 'phone' ? '+7 ' : ''))}">`;
    return `<div class="fld" data-fld="${k}"><label class="lab" for="f-${k}">${o.lab || FLD[k][0]}</label>${secret(k) ? `<span class="pw">${i}<button class="icon-btn" type="button" data-act="pwEye" aria-pressed="false" aria-label="Показать пароль">${icon('i-eye', 22)}</button></span>` : i}</div>`;
  };
  /* заполненную форму получает действие с её именем: ACT[имя](значения, форма). Рядом с новым паролем лежит почта: по ней его запомнит браузер */
  const form = (name, L, btn, more = '') => `<form class="frm" data-form="${name}" novalidate>${L.some(([k]) => k === 'neu') ? `<input class="sr" type="text" autocomplete="username" value="${esc(EV.me().mail || '')}" tabindex="-1" aria-hidden="true" readonly>` : ''}${L.map((f, i) => field(f, i === L.length - 1)).join('')}<button class="btn btn--dark btn--lg btn--block" type="submit">${btn}</button>${more}</form>`;
  const val = (f) => { const v = $('.inp', f).value; return secret(f.dataset.fld) ? v : v.replace(/\s+/g, ' ').trim(); };
  const wrong = (f) => CHECK[f.dataset.fld](val(f));
  /* ошибка встаёт на место подписи и уходит, как только человек начал исправлять: форма не прыгает */
  const bad = (f, t) => { const l = $('.lab', f); if (!f.classList.contains('is-bad')) l.dataset.t = l.textContent; f.classList.add('is-bad'); l.textContent = t; $('.inp', f).setAttribute('aria-invalid', 'true'); $('.inp', f).focus(); };
  const good = (f) => { if (!f.classList.contains('is-bad')) return; const l = $('.lab', f); f.classList.remove('is-bad'); l.textContent = l.dataset.t; $('.inp', f).removeAttribute('aria-invalid'); };
  /* курсор сразу в первом незаполненном поле, а если заполнено всё, то просто в первом */
  const first = (box) => { const L = $$('.frm .inp, .cod__i', box), i = L.find((x) => !x.value || x.value === '+7 ') || L[0]; if (i) { i.focus({ preventScroll: true }); end(i); } };
  const send = async (f) => {
    if (f.classList.contains('is-busy')) return;
    const L = $$('.fld', f), c = $('.cod__i', f), no = L.filter(wrong).reverse(), v = Object.fromEntries(L.map((x) => [x.dataset.fld, val(x)]));
    if (no.length) { no.forEach((x) => bad(x, wrong(x))); return; }
    if (c && c.value.length < 6) { c.focus(); return; }
    /* код и пароль сверяются мгновение, остальное открывает следующий шаг сразу */
    if (c || v.pass) { if (c) c.readOnly = true; f.classList.add('is-busy'); await sleep(reduced ? 60 : 500); if (!document.contains(f)) return; f.classList.remove('is-busy'); }
    ACT[f.dataset.form](v, f); EV.persist();
  };
  document.addEventListener('submit', (e) => { if (e.target.matches('.frm')) { e.preventDefault(); send(e.target); } });
  document.addEventListener('input', (e) => {
    const el = e.target, f = el.closest('.frm .fld'); if (el.matches('.cod__i')) typed(el); if (!f) return;
    if (f.dataset.fld === 'phone') reshape(el); good(f);
  });
  document.addEventListener('keydown', (e) => {
    const el = e.target; if (!el.matches || !el.matches('.frm input')) return;
    /* цифры кода идут по порядку: курсор всегда в конце */
    if (el.matches('.cod__i')) { if (/^(?:ArrowLeft|ArrowUp|Home)$/.test(e.key)) e.preventDefault(); return; }
    /* Enter ведёт к следующему пустому полю и отправляет, когда заполнено всё */
    if (e.key !== 'Enter' || e.isComposing) return; const L = $$('.fld', el.form), f = el.closest('.fld'), n = L.slice(L.indexOf(f) + 1).find(wrong); if (!n) return;
    e.preventDefault(); if (wrong(f)) bad(f, wrong(f)); else { $('.inp', n).focus(); end($('.inp', n)); }
  });
  document.addEventListener('click', (e) => { const el = e.target; if (el.matches('.cod__i') || (el.matches('.frm [type=tel]') && el.value === '+7 ')) end(el); });
  /* глаз не забирает курсор из поля */
  document.addEventListener('mousedown', (e) => { if (e.target.closest('.pw .icon-btn')) e.preventDefault(); });
  ACT.pwEye = (el) => {
    const i = $('.inp', el.parentNode), on = i.type === 'password', p = i.selectionStart; i.type = on ? 'text' : 'password';
    el.setAttribute('aria-pressed', on); el.innerHTML = icon(on ? 'i-eye-off' : 'i-eye', 22); if (document.activeElement === i) i.setSelectionRange(p, p);
  };

  /* ---------------- код из СМС или письма ---------------- */
  const WAY = {
    phone: { login: 'Вход по телефону', how: 'Пришлём код в СМС', sent: 'Отправили в СМС на' },
    mail: { login: 'Вход по почте', how: 'Пришлём письмо с кодом', sent: 'Отправили письмо на' },
  };
  const PAUSE = 30;
  let sent = null, line = null, tick = 0;
  /* p — куда и когда отправили: { by, to, at, n }. Одно настоящее поле лежит поверх шести клеток: вставка, подсказка из СМС и стирание работают сами */
  const code = (p, name, cls, fix) => {
    sent = p;
    return `<p class="${cls} cod__to">${WAY[p.by].sent} <span${p.by === 'phone' ? ' class="nw"' : ''}>${esc(p.to)}</span></p>${fix ? `<button class="lnk cod__x" type="button" data-act="${fix}">Изменить</button>` : ''}
      <form class="frm cod" data-form="${name}" novalidate><div class="cod__b"><input class="cod__i" type="text" inputmode="numeric" autocomplete="one-time-code" aria-label="Код из 6 цифр">${'<i aria-hidden="true"></i>'.repeat(6)}</div></form>
      <div class="cod__n num"></div><p class="sr" role="status"></p>`;
  };
  const cells = (el) => $$('i', el.parentNode).forEach((c, i) => { c.textContent = el.value[i] || ''; c.classList.toggle('is-at', i === el.value.length); });
  const typed = (el) => { const v = digits(el.value).slice(0, 6); if (el.value !== v) el.value = v; cells(el); if (v.length === 6) send(el.form); };
  /* вставили письмо целиком: берём из него шесть цифр, стоящих вместе */
  document.addEventListener('paste', (e) => {
    const el = e.target; if (!el.matches || !el.matches('.cod__i') || el.readOnly) return; e.preventDefault();
    const t = e.clipboardData.getData('text'), d = (t.match(/\d+/g) || []).find((x) => x.length === 6) || digits(t); if (!d) return;
    el.value = d.length < 6 ? el.value + d : d; typed(el);
  });
  /* строка под клетками: сколько подождать, потом кнопка */
  const again = () => {
    const s = document.contains(line) ? Math.ceil((sent.at - Date.now()) / 1000) + PAUSE : 0; if (s <= 0) { clearInterval(tick); tick = 0; }
    line.innerHTML = s > 0 ? `${sent.n ? 'Новый код отправлен. Ещё раз' : 'Отправить ещё раз'} через 0:${String(s).padStart(2, '0')}` : '<button class="lnk" type="button" data-act="codeNew">Отправить ещё раз</button>';
    if (s > 0 && !tick) tick = setInterval(again, 1000);
  };
  const codeOn = (box) => { line = $('.cod__n', box); cells($('.cod__i', box)); again(); };
  ACT.codeNew = () => { sent.at = Date.now(); sent.n++; again(); line.nextElementSibling.textContent = 'Новый код отправлен'; $('.cod__i', line.parentNode).focus({ preventScroll: true }); };

  /* ---------------- клавиатура телефона ---------------- */
  /* страница входа и окно занимают только то, что видно над клавиатурой: поле и кнопка всегда на виду */
  const vv = window.visualViewport;
  const fit = () => {
    const h = vv ? vv.height * vv.scale : innerHeight, kb = isMob() && innerHeight - h > 120, q = $('#quiz'), m = $('#mdl');
    const put = (el, on) => { el.classList.toggle('is-kb', on); el.style.top = on && kb ? `${vv.offsetTop}px` : ''; el.style.height = on && kb ? `${h}px` : ''; };
    put(q, q.matches('.quiz--login') && isMob() && h < 520); if (m && $('.mdl--me', m)) put(m, kb);
  };
  if (vv) ['resize', 'scroll'].forEach((n) => vv.addEventListener(n, fit)); addEventListener('resize', fit);
  EV.frm = { form, code, codeOn, bad, first, fit, WAY };

  /* ================ профиль ================ */
  const dd = (t) => { const d = new Date(t), y = d.getFullYear(); return `${d.getDate()}${NB}${MGEN[d.getMonth()]}${y === new Date().getFullYear() ? '' : ` ${y}`}`; };
  const hm = (t) => { const d = new Date(t); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const when = (t) => { const k = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return k < 2 ? `${k < 1 ? 'сегодня' : 'вчера'} в${NB}${hm(t)}` : dd(t); };
  const ROW = { name: ['Имя', 'Не указано'], phone: ['Телефон', 'Не указан'], mail: ['Почта', 'Не указана'] };
  const NOTE = [['deals', 'Ответы подрядчиков', 'Подтверждения и отказы'], ['due', 'Сроки и оплаты', 'За неделю и за день']], TO = [['tg', 'Telegram'], ['wa', 'WhatsApp'], ['max', 'MAX'], ['mail', 'Почта']];
  /* под каждым переключателем словами написано, что стоит сейчас */
  const SEEN = ['Видят только те, кому вы написали', 'Видят все подрядчики'], PRI = [['name', 'Имя', SEEN], ['phone', 'Телефон', SEEN], ['news', 'Новости и предложения', ['Не присылаем', 'Присылаем']]];
  const pri = () => my().pri || (my().pri = { name: true, phone: false, news: false });
  /* это устройство и ещё два, где человек входил раньше */
  const here = () => {
    const is = (r) => r.test(navigator.userAgent);
    return `${is(/YaBrowser/) ? 'Яндекс Браузер' : is(/Edg/) ? 'Edge' : is(/OPR/) ? 'Opera' : is(/Firefox|FxiOS/) ? 'Firefox' : is(/SamsungBrowser/) ? 'Samsung Internet' : is(/Chrome|CriOS/) ? 'Chrome' : 'Safari'} на ${is(/iPad/) || (is(/Macintosh/) && navigator.maxTouchPoints > 1) ? 'iPad' : is(/iPhone/) ? 'iPhone' : is(/Android/) ? 'Android' : is(/Windows/) ? 'Windows' : is(/Mac/) ? 'Mac' : 'Linux'}`;
  };
  const dev = () => {
    const m = my(), ago = (k, h, n) => { const d = new Date(); d.setDate(d.getDate() - k); return d.setHours(h, n, 0, 0); };
    if (!m.dev) { m.dev = [['Safari на iPhone', 'Москва', ago(1, 21, 40)], ['Chrome на Windows', 'Санкт-Петербург', ago(6, 14, 5)], ['Chrome на Mac', 'Москва', ago(9, 10, 20)]].filter((x) => x[0] !== here()).slice(0, 2); keep(); }
    return m.dev;
  };
  const set = (k, t, s, r) => `<div class="set" data-r="${k}"><span class="row__t"><b>${t}</b><small>${s}</small></span>${r}</div>`;
  const lnk = (t, act, v, lab) => `<button class="lnk" type="button" data-act="${act}" data-v="${v}" aria-label="${lab}">${t}</button>`;
  const sw = (on, act, v, t) => `<button class="sw" type="button" role="switch" aria-checked="${!!on}" aria-label="${t}" data-act="${act}" data-v="${v}"></button>`;
  const gr = (t, h) => `<section class="gr"><div class="gr__h"><h2>${t}</h2></div><div class="gr__l">${h}</div></section>`;
  VIEWS.profile = () => {
    const m = EV.me(), n = notify(), p = pri(), L = dev(), pw = my().pass;
    EV.page(`<header class="ph"><h1>Профиль</h1></header>
      ${my().bonus ? `<section class="pan pan--s"><header class="pan__h"><div><h2>Бонус 10%</h2><p>${ty('На следующее мероприятие')}</p></div></header></section>` : ''}
      ${gr('Личные данные', Object.entries(ROW).map(([k, [t, no]]) => { const a = m[k] ? 'Изменить' : 'Добавить'; return set(k, t, m[k] ? esc(m[k]) : no, lnk(a, 'myEd', k, `${a}: ${t}`)); }).join(''))}
      ${gr('Вход и безопасность', `${set('pass', 'Пароль', pw ? `Задан ${dd(pw)}` : 'Не задан', lnk(pw ? 'Сменить' : 'Задать', 'myEd', 'pass', pw ? 'Сменить пароль' : 'Задать пароль'))}
        <h3 class="lab prf__s">Устройства</h3>${set('here', here(), 'Москва, сейчас', '<span class="prf__n">Это устройство</span>')}${L.map(([t, c, at], i) => set(`dev${i}`, t, `${c}, ${when(at)}`, lnk('Выйти', 'myDev', i, `Выйти: ${t}`))).join('')}
        ${L.length > 1 ? '<button class="lnk prf__all" type="button" data-act="myAll">Выйти на всех, кроме этого</button>' : ''}`)}
      ${gr('Уведомления', `${NOTE.map(([k, t, s]) => set(k, t, ty(s), sw(n[k], 'mySw', k, t))).join('')}
        <div class="prf__to"><span class="lab">Куда присылать</span><div class="chips">${TO.map(([k, t]) => `<button class="chip" type="button" data-act="myTo" data-v="${k}" aria-pressed="${n.to === k}">${t}</button>`).join('')}</div></div>`)}
      ${gr('Приватность', PRI.map(([k, t, s]) => set(k, t, ty(s[+p[k]]), sw(p[k], 'myPri', k, t))).join(''))}
      ${gr('Данные', set('file', 'Скачать мои данные', ty('Контакты, мероприятия и переписка одним файлом'), lnk('Скачать', 'myFile', '', 'Скачать мои данные')) + set('del', 'Удалить аккаунт', ty('Вместе со всеми мероприятиями'), lnk('Удалить', 'myDel', '', 'Удалить аккаунт')))}
      <button class="btn btn--soft prf__x" type="button" data-act="pOut">Выйти</button>`, 'pg--prf');
  };
  ACT.mySw = (el) => { const n = notify(), k = el.dataset.v; n[k] = !n[k]; el.setAttribute('aria-checked', n[k]); keep(); };
  ACT.myPri = (el) => { const p = pri(), k = el.dataset.v; p[k] = !p[k]; el.setAttribute('aria-checked', p[k]); $('small', el.closest('.set')).innerHTML = ty(PRI.find((x) => x[0] === k)[2][+p[k]]); keep(); };
  /* присылать некуда, пока нет почты или телефона: сначала спрашиваем их */
  ACT.myTo = (el) => {
    const v = el.dataset.v, k = v === 'mail' ? 'mail' : 'phone', on = () => { notify().to = v; keep(); };
    if (EV.me()[k]) { on(); $$('.prf__to .chip').forEach((b) => b.setAttribute('aria-pressed', b === el)); } else ask(k, { then: () => { on(); saved(k); } });
  };
  ACT.myDev = (el) => { my().dev.splice(+el.dataset.v, 1); keep(); VIEWS.profile(); };
  ACT.myAll = () => { my().dev = []; keep(); VIEWS.profile(); };
  /* вышел: мероприятие отложено в список и закрыто, вернуться к нему можно только через вход. Запрос прошлого человека в поле на главной не остаётся */
  const leave = () => { nav('start'); const t = $('#brief'); t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); };
  ACT.pOut = () => { if (!my().self) { my().me = EV.me(); my().self = true; keep(); } EV.stash(); S.authed = S.opened = false; S.quiz = null; leave(); };

  /* ---------------- окна ---------------- */
  /* следующий шаг встаёт на место прежнего, само окно не закрывается. keys — окно открыли с клавиатуры: туда же вернётся и курсор */
  let keys = false;
  const win = (t, s, h) => {
    const html = `<h2 class="mdl__t">${t}</h2>${s ? `<p class="mdl__s">${ty(s)}</p>` : ''}${h}`, w = $('#mdl .mw');
    if (w) { w.innerHTML = html; w.closest('.mdl').setAttribute('aria-label', t); } else {
      keys = !document.documentElement.classList.contains('by-mouse');
      EV.modal(`<div class="mw">${html}</div>`, { label: t, cls: 'mdl--me' }).addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return; const L = $$('button, input', e.currentTarget).filter((x) => !x.disabled && x.offsetHeight && x.tabIndex >= 0), i = e.shiftKey ? 0 : L.length - 1;
        if (document.activeElement === L[i]) { e.preventDefault(); L[L.length - 1 - i].focus(); }
      });
    }
    first($('#mdl')); fit();
  };
  const done = (k, t) => {
    EV.closeModal(); VIEWS.profile(); const c = $('#chMe'), m = EV.me(); c.textContent = m.ini; c.setAttribute('aria-label', m.name);
    if (keys) $(`[data-r="${k}"] button`).focus({ preventScroll: true }); toast(t);
  };
  const saved = (k) => done(k, k === 'mail' ? 'Почта сохранена' : 'Телефон сохранён');
  /* новый телефон или почта: ввели, подтвердили кодом, сохранили. want — что подтверждаем и что делать потом */
  let want = null;
  const put = () => { const { by: k, t, s, to } = want; win(t || ROW[k][0], s || WAY[k].how, form('mySend', [[k, { lab: EV.me()[k] && (k === 'mail' ? 'Новый адрес' : 'Новый номер'), val: to }]], 'Получить код')); };
  const ask = (by, o) => { want = { by, ...o }; put(); };
  const check = (fix) => { Object.assign(want, { at: Date.now(), n: 0 }); win('Введите код', '', code(want, 'myCode', 'mdl__s', fix)); codeOn($('#mdl')); };
  const fresh = () => win('Придумайте пароль', '', form('myNew', [['neu', { lab: 'Не короче 8 символов' }]], 'Сохранить'));
  ACT.myEd = (el) => {
    const k = el.dataset.v, m = EV.me(); if (k === 'name') { win('Имя', '', form('myName', [['name', { val: m.name }]], 'Сохранить')); return; } if (k !== 'pass') { ask(k); return; }
    /* пароль работает вместе с почтой: без неё сначала спрашиваем почту */
    if (!m.mail) ask('mail', { then: fresh, t: 'Сначала почта', s: 'По почте и паролю вы будете входить. Пришлём письмо с кодом' });
    else if (!my().pass) fresh();
    else win('Сменить пароль', '', form('myOld', [['pass', { lab: 'Старый пароль' }], ['neu', { lab: 'Новый пароль, не короче 8 символов' }]], 'Сохранить', '<button class="lnk frm__l" type="button" data-act="myLost">Не помню пароль</button>'));
  };
  ACT.myFix = put;
  ACT.myLost = () => { want = { by: 'mail', to: EV.me().mail, then: fresh }; check(); };
  ACT.myName = (v) => { setName(v.name); keep(); done('name', 'Имя сохранено'); };
  ACT.mySend = (v) => { const k = want.by; if (v[k] === EV.me()[k]) { EV.closeModal(); return; } want.to = v[k]; check('myFix'); };
  ACT.myCode = () => { const { by, to, then } = want; my().me[by] = to; keep(); if (then) then(); else saved(by); };
  ACT.myNew = () => { my().pass = Date.now(); keep(); done('pass', 'Пароль сохранён'); };
  ACT.myOld = (v, f) => { if (v.pass === v.neu) bad($('[data-fld="neu"]', f), 'Новый пароль совпадает со старым'); else ACT.myNew(); };

  /* ---------------- удаление аккаунта ---------------- */
  const spoke = () => Object.entries(S.talks || {}).filter(([, k]) => (k.msgs || []).length);
  ACT.myDel = () => {
    const all = EV.eachEvent((c) => [c.name, spoke().length, c.it], true), L = all.filter((x) => !x[2]), bin = all.length - L.length, n = all.reduce((a, x) => a + x[1], 0), m = EV.me();
    const gone = [...(L.length < 4 ? L.map((x) => esc(x[0])) : [`${L.length} ${plural(L.length, ['мероприятие', 'мероприятия', 'мероприятий'])}`]), bin && `${bin} ${plural(bin, ['мероприятие', 'мероприятия', 'мероприятий'])} в корзине`, 'Сметы, планы и закладки', n && `Переписка с ${n} ${plural(n, ['подрядчиком', 'подрядчиками', 'подрядчиками'])}`, my().bonus && 'Бонус 10%', ['Имя', m.phone && 'телефон', m.mail && 'почта'].filter(Boolean).join(', ').replace(/, (?=[^,]*$)/, ' и ')];
    win('Удалить аккаунт?', 'Исчезнет всё, что в нём есть', `<ul class="prf__l">${gone.filter(Boolean).map((t) => `<li>${ty(t)}</li>`).join('')}</ul>
      <button class="shl__i" type="button" role="checkbox" aria-checked="false" data-act="mySure"><span><b>Понимаю, что вернуть нельзя</b></span><i>${icon('i-check', 18)}</i></button>
      <button class="btn btn--dark btn--lg btn--block" type="button" data-act="myGone" disabled>Удалить аккаунт</button>`);
  };
  ACT.mySure = (el) => { const on = el.getAttribute('aria-checked') !== 'true'; el.setAttribute('aria-checked', on); $('[data-act="myGone"]').disabled = !on; };
  ACT.myGone = () => { EV.wipe(); mine = null; leave(); toast('Аккаунт удалён'); };

  /* ---------------- файл с данными ---------------- */
  /* обычная страница: открывается двойным щелчком на любом компьютере и телефоне, читается без интернета и печатается */
  const CSS = 'body{max-width:720px;margin:0 auto;padding:56px 24px 80px;font:16px/1.5 -apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#111116}h1{margin:0;font-size:34px;line-height:1.15;font-weight:600;letter-spacing:-.03em}h2{margin:56px 0 12px;font-size:24px;line-height:1.2;font-weight:600;letter-spacing:-.02em}h3{margin:36px 0 8px;font-size:18px;font-weight:600}h4{margin:28px 0 0;font-size:16px;font-weight:600}p{margin:0}small,.g{font-size:14px;color:#6e6f79}table{width:100%;border-collapse:collapse}td{padding:8px 0;vertical-align:top}td+td{padding-left:24px;text-align:right;white-space:nowrap}.f td{width:140px;color:#6e6f79}.f td+td{width:auto;padding:8px 0;text-align:left;white-space:normal;color:#111116}.s td{padding-top:20px;font-weight:600}.t td{padding-top:16px;border-top:1px solid #dadadd;font-weight:600}tr:nth-last-child(2) td{padding-bottom:16px}.m{margin-top:14px}.m p{white-space:pre-line;overflow-wrap:anywhere}';
  const plain = (t) => esc([].concat(t || '').join('\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'));
  const facts = (L) => `<table class="f">${L.filter((x) => x[1]).map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>`;
  const at = (t) => `${dd(t)}, ${hm(t)}`, said = (who, t, x) => `<div class="m"><small>${[who, t].filter(Boolean).join(', ')}</small><p>${x}</p></div>`;
  const talk = ([key, t]) => {
    const p = EV.talkCard(key) || t.c || {}, nm = esc(p.name || '');
    return `<h4>${nm}</h4><p class="g">${esc([p.role, p.phone].filter(Boolean).join(', '))}</p>${t.msgs.map((x) => said(x.w === 'me' ? 'Вы' : nm, x.ts ? at(x.ts) : x.at, [plain(x.t), x.ph && x.ph.length && `Фото: ${x.ph.length}`, x.file && `Файл: ${esc(x.file.n)}`].filter(Boolean).join('\n'))).join('')}`;
  };
  const about = (c) => {
    const b = S.brief, e = EV.est(), T = spoke().map(talk), bf = (S.chat || []).some((x) => x.w === 'u') ? S.chat.map((x) => said(x.w === 'u' ? 'Вы' : 'Брифик', x.at > 1e9 && at(x.at), plain(x.t))) : [];
    const rows = e.sections.map((s) => [s.title, s.rows.filter((r) => !r.off)]).filter((s) => s[1].length).map(([t, R]) => `<tr class="s"><td colspan="2">${esc(t)}</td></tr>${R.map((r) => `<tr><td>${plain(r.who)}${r.calc ? `<br><small>${plain(r.calc)}</small>` : ''}</td><td>${r.sum ? money(r.sum) : ''}</td></tr>`).join('')}`).join('');
    return `<h2>${esc(c.name)}${c.it ? ' (в корзине)' : ''}</h2>${facts([['Дата', EV.cap(EV.dateFull().replace(/^Дата /, ''))], ['Город', b.city], ['Гости', EV.headsTxt()], ['Бюджет', e.budget ? money(e.budget) : ''], ['Пожелания', [...b.conds, ...(b.wishes || [])].join(', ')]])}
      <h3>Смета</h3><table>${rows}<tr class="t"><td>Итого</td><td>${money(e.total)}</td></tr></table>${T.length || bf.length ? `<h3>Переписка</h3>${T.join('')}${bf.length ? `<h4>Брифик</h4>${bf.join('')}` : ''}` : ''}`;
  };
  const file = () => { const m = EV.me(); return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Мои данные в Ивентариуме</title><style>${CSS}</style></head><body><h1>Мои данные</h1><p class="g">Ивентариум, ${dd(Date.now())} ${new Date().getFullYear()}</p><h2>Контакты</h2>${facts([['Имя', m.name], ['Телефон', m.phone], ['Почта', m.mail]])}${EV.eachEvent(about, true).join('')}</body></html>`; };
  ACT.myFile = () => {
    const u = URL.createObjectURL(new Blob([file()], { type: 'text/html;charset=utf-8' })), a = Object.assign(document.createElement('a'), { href: u, download: 'Мои данные в Ивентариуме.html' });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 6e4);
  };
})();
