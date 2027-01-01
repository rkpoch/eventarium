/* мини-переписка: карточка на странице варианта и окно «Узнать доступность». На странице поле пустое, над ним две подсказки: про свободные дни
   и про запись на просмотр, дегустацию или созвон. Нажали — готовый текст встаёт в поле. В окне сообщение уже написано.
   Ответ приходит сюда же, звонок стоит строкой под карточкой */
(() => {
  const { $, $$, S, NB, esc, ty, icon, av, cap, low, plural, reduced, P, ACT, VIEWS } = EV;
  const talkOf = (key) => (S.talks || {})[key] || { msgs: [], read: 0 };
  const visitOf = (key) => (S.visits || {})[key];
  const byHover = matchMedia('(hover: hover)');
  const onG = (n = S.brief.guests) => `${n}${NB}${plural(n, ['гостя', 'гостей', 'гостей'])}`;
  let drafts = {};
  (EV.resets = EV.resets || []).push(() => { drafts = {}; });

  /* с кем разговор: менеджер площадки, сам подрядчик или человек из агентства */
  const whoOf = (key) => {
    const [k, id] = key.split('/'), ag = k === 'agency', x = ag ? EV.getOf(k, id) : EV.pk.get(k, id); if (!x) return null;
    const m = x.manager, p = ag && x.people && x.people[0];
    if (m) return { k, x, who: { name: m.name, ini: m.ini }, name: m.name, role: cap(m.role) };
    return p ? { k, x, who: { name: p[0], ini: p[2] }, name: p[0], role: cap(p[1]) } : { k, x, who: EV.pk.faceBy(x), name: x.name, role: EV.pk.roleTxt(k, x) };
  };

  /* ---------------- готовое сообщение: повод, сколько гостей и вопрос о дате. see — о чём ещё просят в том же письме: просмотр, дегустация, созвон ---------------- */
  const askWhen = (k, x, see) => {
    const at = EV.whenPrep(), b = S.brief, end = see ? ` и${NB}когда можно ${see}?` : '?'; if (!at) return `${see ? 'Какие' : 'Когда'} у${NB}вас ближайшие свободные дни${end}`; if (b.dateMode !== 'date') return `Какие дни у${NB}вас свободны${NB}${at}${end}`;
    if (k === 'venue' && EV.busyOnDate(x)) return `${cap(at)} у${NB}вас занято. Какие дни рядом свободны${end}`;
    return `${see ? (k === 'venue' ? `Свободно${NB}ли у${NB}вас` : `Свободны${NB}ли${NB}вы`) : k === 'venue' ? `У${NB}вас свободно` : 'Вы свободны'} ${at}${end}`;
  };
  const helloTo = EV.helloTo = (key, see) => {
    const [k] = key.split('/'), b = S.brief, w = P().w, what = `Планируем ${w.acc || w.nom}`, at = EV.whenPrep(), about = b.guestsKnown === false ? 'примерно ' : '', n = EV.headsTxt(), W = whoOf(key); if (S.past || !W) return '';
    if (k === 'agency') return `Здравствуйте! ${what}${at ? ` ${at}, будет ${about}${EV.guestsTxt(b.guests)}` : ` ${about}на${NB}${onG()}`}. Возьмётесь организовать всё под${NB}ключ?`;
    return `Здравствуйте! ${what}${n ? ` ${about}на${NB}${onG()}` : ''}. ${askWhen(k, W.x, see)}`;
  };
  /* уже переписывались: здороваться второй раз незачем, вопрос сразу о дате. Сменили её — о новой */
  const againTo = (key) => {
    const [k] = key.split('/'), K = talkOf(key), me = K.msgs.filter((m) => m.w === 'me'), W = whoOf(key), at = EV.whenPrep(); if (K.off || !W || (k !== 'agency' && EV.avail(key).st)) return '';
    if (me.some((m) => !m.on || EV.inDay(m.on))) return k === 'agency' || S.past ? '' : askWhen(k, W.x);
    if (!at) return '';
    if (!me.length) return K.msgs.some((m) => !m.dk || EV.inDay(m.dk)) ? '' : helloTo(key);
    const sure = EV.inDay(EV.dayKey(), me[me.length - 1].on);
    return k === 'agency' ? `${sure ? 'Определились с датой:' : 'Дата поменялась, теперь'} ${at}. Возьмётесь?` : `${sure ? 'Определились с датой.' : 'Дата поменялась.'} ${askWhen(k, W.x)}`;
  };
  EV.askTo = (key) => againTo(key) || helloTo(key);
  /* о записи: время предложат в ответе и сразу запишут. Свободен ли он, ещё не знаем: спрашиваем в том же письме, без этого его не выбрать */
  const seeTo = (key) => { const [k] = key.split('/'), w = P().w; return k !== 'agency' && !EV.avail(key).st ? helloTo(key, { venue: 'посмотреть площадку', catering: `прийти на${NB}дегустацию` }[k] || 'созвониться') : `Здравствуйте! ${k === 'venue' ? 'Хотим посмотреть площадку' : k === 'catering' ? 'Хотим прийти на дегустацию' : `Хотим созвониться и обсудить ${w.acc || w.nom}`}. Когда вам удобно?`; };
  /* свой день он уже подтвердил сам: спрашивать о нём незачем, разговор сразу о просмотре */
  const sure = (key) => S.brief.dateMode === 'date' && !key.startsWith('agency/') && EV.avail(key).st === 'free';
  const startsOf = (key) => {
    const [k] = key.split('/'), hi = helloTo(key), see = [(EV.VISIT[k] || EV.VISIT[''])[0], seeTo(key)]; if (!hi) return [];
    return sure(key) ? [see] : [[k === 'agency' ? 'Обсудить организацию' : /Какие|Когда/.test(hi) ? 'Узнать свободные дни' : 'Узнать доступность', hi], see];
  };

  /* свой набранный текст ждёт в поле и после смены даты, готовая фраза пишется под новую. win: в окне вопрос уже написан, на странице поле пустое, пока не нажали подсказку */
  const keep = (key, t, me) => { drafts[key] = { t, me: !!(me && t), on: EV.dayKey() }; };
  const draftOf = (key, win) => { const d = drafts[key]; return d && (d.me || d.on === EV.dayKey()) ? d.t : S.past || !win ? '' : talkOf(key).msgs.length ? againTo(key) : sure(key) ? seeTo(key) : helloTo(key); };

  /* ---------------- человек и звонок ---------------- */
  /* лицо, на его краю точка «в сети», рядом имя и должность; ночью вместо точки — часы и когда ответит */
  EV.person = (key, p, role) => {
    const W0 = whoOf(key), W = { ...W0, ...(p ? { who: { name: p[0], ini: p[2] }, name: p[0] } : {}), ...(role ? { role } : {}) }, l = EV.live(W.x);
    return `<div class="mc__w${l.on ? ' is-live' : ''}" data-who="${key}"><span class="mc__a">${av(W.who)}<i role="img" aria-label="В сети"></i></span><div class="mc__n"><b>${esc(W.name)}</b><small>${ty(esc(W.role))}</small><small class="mc__t">${EV.liveIn(l)}</small></div><button class="icon-btn mc__o" type="button" data-act="write" data-v="${key}" aria-label="Открыть переписку">${icon('i-expand')}</button></div>`;
  };
  /* в окне сверху само место: его фото, название и когда оно на связи. Кто пишет, видно у сообщений */
  EV.placeHead = (key) => { const { x } = whoOf(key), l = EV.live(x), f = EV.pk.faceBy(x); return `<div class="mc__w mc__w--at${l.on ? ' is-live' : ''}" data-who="${key}"><span class="mc__a">${av({ ...f, photo: (x.photos || [])[0] || x.cover || f.photo })}</span><div class="mc__n"><b>${esc(x.name)}</b><small class="mc__l">${EV.liveTag(x)}</small></div><button class="icon-btn mc__o" type="button" data-act="write" data-v="${key}" aria-label="Открыть переписку">${icon('i-expand')}</button></div>`; };
  /* кто пишет: маленькое лицо и имя над сообщением. Ведущий и фотограф пишут сами, их имя уже в шапке */
  EV.byOf = (key) => { const w = whoOf(key); return w && w.name !== w.x.name ? `<span class="tm__by">${av(w.who)}${esc(w.name.split(' ')[0])}</span>` : ''; };
  /* когда поздоровался: в ту минуту, когда переписку открыли, и не позже первого письма */
  EV.hiAt = (key) => {
    const H = S.hiAt || (S.hiAt = {}), f = talkOf(key).msgs[0], day = (t) => new Date(t).toDateString(), top = f ? f.ts : Date.now();
    if (!H[key] || H[key] > top || day(H[key]) !== day(top)) { H[key] = top; EV.persist(); }
    return new Date(H[key]).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
  };
  /* звонок: строкой под перепиской, на узком экране ещё и кнопкой рядом с «Написать» */
  const call = (key, cls, row) => { const n = EV.phoneOf(whoOf(key).x); return `<a class="${cls}" href="tel:${n.replace(/[^+\d]/g, '')}" data-key="${key}"${row ? '' : ` aria-label="Позвонить ${n}"`}>${icon('i-phone-f')}${row ? `<b>Позвонить</b><span class="num">${n}</span>` : ''}</a>`; };
  EV.callRow = (key) => call(key, 'mc__c', 1);
  EV.callBtn = (key) => call(key, 'icon-btn mb__c');

  /* ---------------- вид ---------------- */
  const dots = (by) => `<div class="tm tm--them tm--dots" role="status" aria-label="Печатает">${by}<p><i></i><i></i><i></i></p></div>`;
  /* короткое последнее слово или время не остаётся на строке одно */
  const tail = (s) => s.replace(/ (\S{1,4}|\d+:\d\d\.)$/, `${NB}$1`);
  const bubble = (by) => (m, i, L) => { const n = L[i + 1] && L[i + 1].w === m.w; return `<div class="tm tm--${m.w}${n ? ' tm--n' : ''}">${m.w === 'them' && !(i && L[i - 1].w === 'them') ? by : ''}${m.ph ? `<div class="mph">${m.ph.map((s) => `<img src="${s}" alt="Фото">`).join('')}</div>` : ''}${m.file ? `<p>${esc(m.file.n)}</p>` : ''}${m.t ? `<p>${tail(ty(esc(m.t)))}</p>` : ''}${n ? '' : `<time class="num">${m.ts ? EV.whenOf(m) : m.at}</time>`}</div>`; };
  /* первой стоит реплика человека: чем поможет. Это только вид, в переписку она не записывается. Написал сам — здоровается уже своим письмом */
  const HI = { venue: 'Расскажу о площадке, подскажу по дате и покажу всё на месте.', catering: 'Помогу с меню, подскажу по дате и позову на дегустацию.', photo: 'Расскажу, как проходит съёмка, и подскажу по дате.', video: 'Расскажу, как проходит съёмка, и подскажу по дате.', host: 'Расскажу, как веду вечер, и подскажу по дате.', music: 'Расскажу о программе и подскажу по дате.', decor: 'Обсудим оформление, посчитаю его и подскажу по дате.', tech: 'Подберу звук и свет под вашу площадку и подскажу по дате.', coord: 'Расскажу, как проходит подготовка, и подскажу по дате.', agency: 'Расскажу, как мы работаем, и посчитаю всё под ключ.' };
  EV.hiOf = (key) => { const L = talkOf(key).msgs, [k, id] = key.split('/'); return !id || (L.length && L[0].w !== 'me') ? '' : `Здравствуйте! ${S.past ? 'Если остались вопросы, пишите.' : HI[k] || 'Отвечу на вопросы и подскажу по дате.'}`; };
  /* поздоровался этой репликой — в первом своём письме второй раз не здоровается */
  EV.shownMsgs = (key, L) => { const n = EV.hiOf(key) ? L.findIndex((m) => m.w === 'them') : -1; return n < 0 ? L : L.map((m, i) => (i === n ? { ...m, t: String(m.t || '').replace(/^Здравствуйте! (?=.)/, '') } : m)); };
  const feedOf = (key, win) => { const L = EV.shownMsgs(key, talkOf(key).msgs), hi = L.length < 12 && EV.hiOf(key), by = win ? EV.byOf(key) : '', A = [...(hi ? [{ w: 'them', t: hi, at: EV.hiAt(key) }] : []), ...L.slice(-12)]; return A.map(bubble(by)).join('') + (EV.typingTo(key) ? dots(A.length && A[A.length - 1].w === 'them' ? '' : by) : ''); };
  /* переписка началась — подсказывать больше нечего */
  EV.startsOf = startsOf;
  const chipsOf = (key) => (talkOf(key).msgs.length ? '' : startsOf(key).map(([t], i) => `<button type="button" data-act="miniQ" data-v="${key}" data-i="${i}">${ty(t)}</button>`).join(''));
  const set = EV.setHtml = (el, h) => { if (!el || el.__h === h) return false; el.__h = h; el.innerHTML = h; return true; };
  /* win: окном поверх страницы. Там только место, переписка и поле */
  EV.mini = (key, win) => { const W = whoOf(key); return W ? `<div class="mc" data-mc="${key}"${win ? ' data-win' : ''}><div class="mc__h">${win ? EV.placeHead(key) : EV.person(key)}</div>
      <div class="mc__f" role="log" aria-label="Переписка"><div></div></div>${win ? '' : '<div class="mc__q" role="group" aria-label="С чего начать"></div>'}
      <form class="tin"><button class="icon-btn cin__i cin__c" type="button" data-act="miniClip" aria-label="Прикрепить файл">${icon('i-clip')}</button><textarea rows="1" aria-label="Сообщение" placeholder="Напишите сообщение" enterkeyhint="send"${win ? ' data-autofocus' : ''}>${esc(draftOf(key, win))}</textarea><button class="icon-btn cin__i cin__m" type="button" data-act="noop" aria-label="Надиктовать голосом">${icon('i-mic')}</button><button class="cin__s" type="submit" aria-label="Отправить">${icon('i-up')}</button><input type="file" multiple hidden></form></div>${win ? '' : EV.callRow(key)}` : ''; };

  /* сверху есть ещё сообщения: край уходит в прозрачность. Лента растёт снизу, поэтому прокрутка вверх отрицательная */
  const edge = (f) => f.classList.toggle('has-t', f.scrollHeight - f.clientHeight + f.scrollTop > 4);
  const seen = (key) => { const t = (S.talks || {})[key]; if (t && t.read !== t.msgs.length) { t.read = t.msgs.length; EV.persist(); EV.drawTabs(); setTimeout(() => EV.told(key)); } };
  /* now: рисуем в ответ на нажатие, ждать нечего. Иначе, пока палец на экране, кнопки под ним не меняем */
  const paint = EV.miniPaint = (now) => {
    const calm = now || !EV.pressed();
    $$('.mc__w').forEach((w) => { const l = EV.live(whoOf(w.dataset.who).x); if (w.classList.contains('is-live') !== l.on) { w.classList.toggle('is-live', l.on); const at = $('.mc__l', w); if (at) at.innerHTML = EV.liveTag(whoOf(w.dataset.who).x); else $('.mc__t', w).innerHTML = EV.liveIn(l); } });
    $$('.mc').forEach((m) => {
      const key = m.dataset.mc, K = talkOf(key), f = $('.mc__f', m), t = $('textarea', m), d = draftOf(key, 'win' in m.dataset), on = !!K.msgs.length, me = K.msgs.some((y) => y.w === 'me'), end = f.scrollTop > -24, ph = !on ? 'Напишите сообщение' : me ? 'Ещё вопрос' : 'Ответить';
      m.classList.toggle('is-on', on); m.classList.toggle('is-me', me); if (t.placeholder !== ph) t.placeholder = ph;
      m.classList.toggle('is-off', !!K.off);
      /* кто не листал вверх, видит последнее сообщение целиком */
      if (set(f.firstElementChild, feedOf(key, 'win' in m.dataset))) { EV.hug(f); if (end) f.scrollTop = 0; }
      edge(f);
      if (calm) set($('.mc__q', m), chipsOf(key));
      if (t.value !== d) t.value = d;
      /* поле то же, что в переписке: пусто — микрофон, написали — рядом стрелка */
      const fit = `${on}|${d}|${m.clientWidth}`; if (m.offsetParent && m.__fit !== fit) { m.__fit = fit; (m.__grow = m.__grow || EV.field(t.form, t))(); }
      if (m.offsetParent && !document.hidden) seen(key);
    });
    if (calm) EV.itemTop();
  };
  setInterval(() => { if ($('.mc__w')) paint(); }, 300);
  document.addEventListener('scroll', (e) => { if (e.target.matches && e.target.matches('.mc__f')) edge(e.target); }, { capture: true, passive: true });
  ['ev:talk', 'ev:touch', 'ev:avail'].forEach((n) => document.addEventListener(n, () => { if ($('.mc__w')) paint(); }));

  /* поле выросло или человек ушёл наверх: всё доезжает до нового места, а не перескакивает. Поле раскрывается вверх, низ у него на месте */
  const SPOTS = ['.mc__a', '.mc__n', '.mc__f .tm', '.mc__q', '.tin'];
  const glide = (box, fn) => {
    const at = () => SPOTS.map((s) => { const e = $(s, box), b = e && e.getBoundingClientRect(); return b && b.height ? [e, b] : null; }), was = reduced ? [] : at(); fn(); if (reduced) return;
    at().forEach((z, i) => {
      const o = was[i] && was[i][1]; if (!z || !o) return; const [e, b] = z, x = o.left - b.left, y = o.top - b.top, how = { duration: 340, easing: 'cubic-bezier(.2, .8, .2, 1)' };
      if (i === 4) { if (y > 1) e.animate({ clipPath: [`inset(${y}px 0 0 round 28px)`, 'inset(0 0 0 round 28px)'] }, how); return; }
      if (Math.abs(x) + Math.abs(y) > 1) (i === 2 ? e.parentElement : e).animate({ transformOrigin: ['0 0', '0 0'], transform: [`translate(${x}px, ${y}px) scale(${i ? 1 : o.width / b.width})`, 'none'] }, how);
    });
  };

  /* ---------------- написать ---------------- */
  const keyOf = (el) => el.closest('.mc').dataset.mc, field = (e) => e.target.matches && e.target.matches('.mc textarea') && e.target;
  const send = (form) => {
    const key = keyOf(form), t = $('textarea', form); if (!t.value.trim()) { t.focus(); return; }
    if (!EV.sayTo(key, t.value)) return;
    glide(form.parentElement, () => { keep(key, ''); paint(1); $('.mc__f', form.parentElement).scrollTop = 0; }); if (byHover.matches) t.focus({ preventScroll: true });
  };
  document.addEventListener('submit', (e) => { if (e.target.matches('.mc .tin')) { e.preventDefault(); send(e.target); } });
  document.addEventListener('click', (e) => { if (e.target.matches('.mc .tin')) $('textarea', e.target).focus(); });
  document.addEventListener('input', (e) => { if (field(e)) { keep(keyOf(e.target), e.target.value, true); paint(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && field(e)) { e.preventDefault(); send(e.target.form); } });
  /* подсказка встаёт в поле так, будто её напечатали, курсор в конце: можно поправить и отправить, а прежний текст возвращает обычная отмена. На телефоне клавиатура сама не выезжает */
  ACT.miniQ = (el) => {
    const key = el.dataset.v, m = el.closest('.mc'), t = $('textarea', m), s = startsOf(key)[+el.dataset.i][1];
    if ('win' in m.dataset) { delete drafts[key]; paint(1); return; } /* в окне этот вопрос и так стоит с самого начала */
    if (byHover.matches) { t.focus({ preventScroll: true }); t.select(); document.execCommand('insertText', false, s); }
    glide(m, () => { keep(key, s); paint(1); });
  };
  /* файл уходит сразу, как в «Сообщениях»; начатый текст остаётся в поле */
  ACT.miniClip = (el) => $('input[type="file"]', el.closest('.mc')).click();
  document.addEventListener('change', (e) => {
    if (!e.target.matches('.mc input[type="file"]')) return;
    const key = keyOf(e.target), L = [...e.target.files]; e.target.value = ''; keep(key, $('textarea', e.target.form).value, (drafts[key] || {}).me); EV.sendFiles(key, L);
  });
  /* то же самое окном. «Узнать доступность» с карточки: вопрос уже в поле, ждёт там только то, что человек набрал сам. Нижняя полоса страницы варианта на телефоне: то же, что рядом с фото на большом экране.
     О кейтеринге от площадки спрашивают площадку */
  ACT.contact = (el) => {
    const key = EV.askKey(el.dataset.v), W = whoOf(key), win = !(EV.cur() === 'item' && EV.args().join('/') === key); if (!W) return;
    if (win && !(drafts[key] || {}).me) delete drafts[key];
    const t = $('textarea', EV.modal(EV.mini(key, win), { label: `Написать: ${W.x.name}`, cls: 'mdl--mc' })); paint(1); if (win) t.setSelectionRange(t.value.length, t.value.length); fit();
  };
  /* клавиатура телефона: окно встаёт над ней целиком, переписка внутри ужимается, поле остаётся на виду */
  const vv = window.visualViewport;
  const fit = () => {
    const w = $('.mdl--mc') && $('#mdl'), kb = !!(w && vv && matchMedia('(max-width: 760px)').matches && innerHeight - vv.height > 120); if (!w) return;
    w.classList.toggle('is-kb', kb); w.style.top = kb ? `${vv.offsetTop}px` : ''; w.style.height = kb ? `${vv.height}px` : '';
  };
  if (vv) ['resize', 'scroll'].forEach((n) => vv.addEventListener(n, fit));

  /* ---------------- просмотр, дегустация, созвон ---------------- */
  /* ближайшие дни и часы: одни и те же в окне и в ответах подрядчика. Площадку показывают с пятницы по воскресенье, в праздники никто не работает */
  EV.slotsOf = (key) => {
    const [k] = key.split('/'), days = [], can = (d) => !(d.getMonth() === 11 ? d.getDate() > 29 : d.getMonth() === 0 && d.getDate() < 9) && (k !== 'venue' || [0, 5, 6].includes(d.getDay()));
    for (let i = 2; days.length < 6; i++) { const d = new Date(EV.T); d.setDate(d.getDate() + i); if (can(d)) days.push(d); }
    const hrs = k === 'venue' ? ['11:00', '14:00', '17:00'] : k === 'catering' ? ['12:00', '16:00', '19:00'] : ['11:00', '15:00', '19:00'];
    const lab = (d) => `${['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getDay()]}, ${EV.dayShort(d)}`;
    return { days, hrs, can, lab, at: (d, h) => `${low(lab(d))}, ${h}` };
  };
  const redo = () => (EV.cur() === 'item' ? paint() : VIEWS[EV.cur()](EV.args()));

  /* ---- о времени договариваются в переписке: подрядчик сразу предлагает его и записывает, другой день или час называют словами ---- */
  const D7 = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'], IN7 = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
  const RE7 = ['воскресен', 'понедельн', 'вторник', 'сред[ауеы]', 'четверг', 'пятниц', 'суббот'].map((w) => new RegExp(`(?:^|[^а-я])${w}`));
  const dayOf = (s) => s.slice(0, -7), hourOf = (s) => +s.slice(-5, -3), inWords = (s) => `${IN7[D7.indexOf(s.slice(0, 2))]}, ${dayOf(s).slice(4)}, в${NB}${s.slice(-5)}`;
  const kindV = (key) => { const [k] = key.split('/'); return k === 'venue' || k === 'catering' ? k : ''; };
  /* записи вместе с теми, что придут ближайшим ответом; две встречи на один час не ставят */
  const booked = () => (S.replies || []).reduce((V, r) => ('v' in r ? { ...V, [r.key]: r.v } : V), { ...S.visits });
  const clash = (key) => { const L = Object.entries(booked()).filter(([k, s]) => k !== key && s).map(([, s]) => s); return (s) => L.some((y) => dayOf(y) === dayOf(s) && Math.abs(hourOf(y) - hourOf(s)) < 2); };
  /* свободное время: сначала середина дня; was — уже предлагали, тогда со следующего дня */
  const freeSlot = (key, was) => {
    const { days, hrs, at } = EV.slotsOf(key), bad = clash(key), L = days.flatMap((d) => [1, 2, 0].map((i) => at(d, hrs[i]))), i = was ? L.map(dayOf).lastIndexOf(dayOf(was)) + 1 : 0;
    return [...L.slice(i), ...L.slice(0, i)].find((s) => s !== was && !bad(s)) || L[0];
  };
  const OPEN = { venue: [11, 17, 'Показываем'], catering: [12, 19, 'Приглашаем'], '': [9, 21, 'Созвониться можно'] };
  /* названные день и час: «в воскресенье», «10 января в 17», «завтра вечером». Дальше полутора месяцев это уже дата мероприятия */
  const askedSlot = (key, t, was) => {
    const { days, hrs, can, lab, at } = EV.slotsOf(key), [lo, hi, verb] = OPEN[kindV(key)], first = days[0], bad = clash(key);
    const soon = Array.from({ length: 46 }, (_, i) => { const d = new Date(EV.T); d.setDate(d.getDate() + i); return d; }), open = soon.filter((d) => d >= first && can(d)), old = was && open.find((d) => low(lab(d)) === dayOf(was));
    const iso = EV.got(t).date, num = /(?:^|[^\d])(\d{1,2})(?:-?го(?![а-я])| числ)/.exec(t), wd = RE7.flatMap((re, i) => (re.test(t) ? [i] : [])); if (/выходн/.test(t)) wd.push(6, 0);
    const on = iso ? soon.find((d) => EV.iso(d.getFullYear(), d.getMonth(), d.getDate()) === iso) : /послезавтра/.test(t) ? soon[2] : /завтра/.test(t) ? soon[1] : /сегодня/.test(t) ? soon[0] : num ? soon.slice(0, 31).find((d) => d.getDate() === +num[1]) : null;
    if (iso && !on) return null;
    const week = /следующ[а-я]* недел|через неделю|на неделю/.test(t) && soon[(old ? soon.indexOf(old) : 0) + 7], from = on || week || (wd.length && !open.some((d) => wd.includes(d.getDay())) && soon.find((d) => d >= first && wd.includes(d.getDay()))) || first;
    const day = (on || week || wd.length) && (open.find((d) => d >= from && (on || !wd.length || wd.includes(d.getDay()))) || open.find((d) => d >= from) || first);
    const m = /(\d{1,2}):([0-5]\d)/.exec(t) || (!iso && /(?:^|[^\d.])(\d{1,2})\.([0-5]\d)(?![\d.])/.exec(t)) || /(?:^|[^а-я\d])(?:в|к|на|с|после|до|около) (\d{1,2})(?![\d.:]| ?(?:янв|фев|мар|апр|ма[яй]|июн|июл|авг|сен|окт|ноя|дек|числ|-?го|гост|чел))/.exec(t);
    let h = m ? +m[1] : -1; if (h > 0 && h < 9 && !/утр/.test(t)) h += 12; if (h > 23) h = -1;
    const mm = (m && m[2]) || '00', off = h >= 0 && (h < lo || h > hi || (h === hi && +mm > 0)), part = /утр/.test(t) ? 0 : /днем|обед/.test(t) ? 1 : /вечер/.test(t) ? 2 : -1;
    if (!day && h < 0 && part < 0) return null;
    const L = h >= 0 ? [off ? `${String(h < lo ? lo : hi).padStart(2, '0')}:00` : `${String(h).padStart(2, '0')}:${mm}`] : part >= 0 ? [hrs[part]] : [...(was ? [was.slice(-5)] : []), hrs[1], hrs[2], hrs[0]];
    const d = day || old || open.find((y) => !bad(at(y, L[0]))) || first;
    const why = [on && on < first ? `Раньше ${EV.dayShort(first)} не получится.` : (on && +day !== +on) || (!on && wd.length && !wd.includes(day.getDay())) ? 'Показываем по пятницам и выходным.' : '', off ? `${verb} с ${lo}:00 до ${hi}:00.` : ''].filter(Boolean).join(' ');
    return { s: L.map((y) => at(d, y)).find((s) => !bad(s)) || at(d, L[0]), why };
  };
  const linesOf = (key, { n, vary }) => ({
    venue: { offer: (w) => `Давайте ${w}. Записали вас, встретим у входа. Если неудобно, напишите другой день.`, move: (w) => `Давайте ${w}. Если неудобно, напишите другой день.`, yes: (w) => `Хорошо, ждём вас ${w}.`, same: (w) => `Ждём вас ${w}, как договорились.`, ok: 'Отлично, до встречи.', more: ' За день напомним и пришлём, как проехать.' },
    catering: { offer: (w) => `Давайте ${w}. Записали вас, дегустация бесплатная, для двоих. Если неудобно, напишите другой день.`, move: (w) => `Давайте ${w}. Если неудобно, напишите другой день.`, yes: (w) => `Хорошо, ждём вас ${w}.`, same: (w) => `Ждём вас ${w}, как договорились.`, ok: 'Отлично, до встречи.', more: ' Накануне пришлём адрес и список блюд.' },
    '': { offer: (w) => vary([`Давайте созвонимся ${w}. Если неудобно, напишите другое время.`, `Конечно. ${n('Позвоню', 'Позвоним')} ${w}. Если неудобно, напишите другое время.`, `Да, так будет быстрее. ${n('Наберу', 'Наберём')} вас ${w}. Если неудобно, напишите другое время.`]), move: (w) => `${n('Позвоню', 'Позвоним')} ${w}. Если неудобно, напишите другое время.`, yes: (w) => `Хорошо, ${n('позвоню', 'позвоним')} ${w}.`, same: (w) => `${n('Позвоню', 'Позвоним')} ${w}, как договорились.`, ok: 'Отлично, до связи.', more: '' },
  }[kindV(key)]);
  const say = (t, s) => ({ t, b: 'visit', m: 1, ...(s === undefined ? {} : { v: s }) });
  const offer = (key, c) => { const s = freeSlot(key); return say(linesOf(key, c).offer(inWords(s)), s); };
  const NAMED = { venue: /просмотр|посмотр|показ/, catering: /дегустац|попробова/, '': /созвон|позвон|перезвон|набер/ };
  /* фраза только о времени: в ней нет ничего, кроме дней, часов и вежливых слов */
  const SMALL = /^(?:здравствуйте|привет|да|нет|ок|окей|ага|ну|а|и|но|или|то|тогда|лучше|можно|можем|могу|могли|бы|давайте|если|вас|вам|нам|нас|мне|меня|мы|я|это|этот|эту|так|будет|будем|буду|есть|ли|у|не|в|во|на|к|ко|с|со|до|от|за|по|после|около|примерно|только|уже|еще|раз|друг(?:ое|ой|ие|ую|ом)|как(?:ие|ое|ой)|когда|время|времени|дни|дня|дней|день|час|часа|часов|часам|ч|утр[а-я]*|днем|вечер[а-я]*|обед[а-я]*|сегодня|завтра|послезавтра|понедельн[а-я]*|вторник[а-я]*|сред[ауеы]|четверг[а-я]*|пятниц[а-я]*|суббот[а-я]*|воскресен[а-я]*|выходн[а-я]*|недел[а-я]*|через|следующ[а-я]*|ближайш[а-я]*|числ[а-я]*|го|январ[а-я]*|феврал[а-я]*|спасибо|пожалуйста|хорошо|отлично|супер|прекрасно|замечательно|удобн[а-я]*|неудобн[а-я]*|подходит|подойдет|годится|получ[а-я]*|смож[а-я]*|смогу|успе[а-я]*|договорились|приед[а-я]*|прид[а-я]*|приехать|прийти|подъед[а-я]*|заед[а-я]*|просмотр[а-я]*|дегустац[а-я]*|созвон[а-я]*|позвон[а-я]*|запиш[а-я]*|перенес[а-я]*|перенос[а-я]*|отмен[а-я]*|(?:по)?раньше|(?:по)?позже|позднее|свободн[а-я]*|вариант[а-я]*|никак|занят[а-я]*|работа(?:ем|ю)|уезжа[а-я]*)$/;
  const NEG = /(?:^|[^а-я])не(?:[^а-я]|$)|неудобн|отмен|занят|работа(?:ем|ю)|уезжа/;
  /* ответ на слова о записи: перенести, отменить, согласиться. c.last — последнее, что писал подрядчик */
  EV.meetNext = (key, text, c) => {
    const was = booked()[key] || '', L = linesOf(key, c), re = NAMED[kindV(key)], more = c.said(L.more.trim()) ? '' : L.more;
    const t = text.toLowerCase().replace(/ё/g, 'е').replace(/добр[а-я]+ (?:день|дня|вечер|вечера|утро|утра)/g, ' ').replace(/не раньше/g, 'после').replace(/не позже/g, 'до');
    const bits = t.split(/[,!?;\n]+|\.(?!\d)/).filter((b) => /[а-я\d]/.test(b)), small = (b) => (b.match(/[а-яa-z]+/g) || []).every((w) => SMALL.test(w)), named = (s) => /завтра|сегодня|выходн|недел/.test(s) || RE7.some((y) => y.test(s));
    /* речь о записи: подрядчик только что писал о ней или запись уже есть, а назвали только день */
    const hot = c.last.b === 'visit' || (!!was && bits.length > 0 && bits.every(small) && (named(t) || !!EV.got(t).date)); if (!hot && !re.test(t)) return null;
    const own = bits.filter((b) => small(b) || (re.test(b) && !/свадьб|мероприят|гост|начал|церемон|банкет|монтаж|фото|видео|меню/.test(b))), q = own.join(', '), at = askedSlot(key, own.filter((b) => !NEG.test(b)).join(', '), was);
    /* «вечером» без дня — ещё не просьба записать */
    if (at && (hot || /\d/.test(q) || named(q))) return at.s === was ? say(`${at.why ? `${at.why} ` : ''}${L.same(inWords(was))}`, was) : say(at.why ? `${at.why} ${L.move(inWords(at.s))}` : `${L.yes(inWords(at.s))}${more}`, at.s);
    if (was && /отмен|не приед|не прид|передума/.test(t) && !/свадьб|мероприят|брон|предоплат|договор|услови|аренд|возврат|верн/.test(t)) return say('Хорошо, отменили. Напишите, когда удобно.', '');
    if (!was) return hot && /созвон/i.test(c.last.t || '') && bits.every(small) && !NEG.test(t) && /(?:^|[^а-я])(?:да|ок|хорошо|давайте|можно|удобно|отлично)(?:[^а-я]|$)/.test(t) ? offer(key, c) : null;
    const shift = /раньше/.test(q) ? -1 : /позже|позднее/.test(q) ? 1 : 0;
    if (shift) {
      const { days, hrs, at: slot } = EV.slotsOf(key), A = days.flatMap((d) => hrs.map((h) => slot(d, h))), bad = clash(key), i = days.findIndex((d) => dayOf(slot(d, hrs[0])) === dayOf(was)), n = (s, j) => Math.floor(j / 3) * 24 + hourOf(s), now = i * 24 + hourOf(was);
      const C = A.filter((s, j) => i >= 0 && !bad(s) && (n(s, j) - now) * shift > 0), s = shift > 0 ? C[0] : C[C.length - 1];
      return s ? say(`${L.yes(inWords(s))}${more}`, s) : say(`${shift < 0 ? 'Раньше' : 'Позже'} не получится. ${L.same(inWords(was))}`, was);
    }
    if (NEG.test(q) || /друг(?:ое|ой|ие|ую)|перенес|перенос|еще (?:дни|время|вариант)/.test(q)) { const s = freeSlot(key, was); return say(`Тогда давайте ${inWords(s)}. Если и это неудобно, напишите, когда лучше.`, s); }
    return hot && bits.every(small) && !/\?/.test(text) && !c.said(L.ok) && /(?:^|[^а-я])(?:да|ок|окей|удобно|подходит|подойдет|годится|хорошо|отлично|супер|прекрасно|замечательно|договорились|приедем|придем|будем)(?:[^а-я]|$)/.test(t) ? say(`${L.ok}${more}`) : null;
  };
  /* просят показать, угостить или позвонить; «покажете фото?» и «спасибо за звонок» сюда не относятся */
  const PLACE = '(?:[а-я]+ ){0,3}(?:площадк|зал|террит|веранд|ресторан|усадьб|лофт|шат[её]р|помещ|место|вживую|лично|вас|вам)', CLEAR = {
    venue: new RegExp(`просмотр|(?:посмотр|показ|покаж)[а-я]* ${PLACE}|посмотреть\\s*(?:[?.!,]|$)|(?:приехать|подъехать|заехать)(?! (?:с|со|на|в|раньше|позже)(?:[^а-я]|$))`), catering: /дегустац|попробова/, '': /созвон(?!ил)|(?:по|пере)звон(?!ил)|набер(?:ите|ете)/ };
  EV.meetAsk = (key, text, c) => {
    const was = booked()[key], bits = text.toLowerCase().replace(/ё/g, 'е').split(/[.?!;\n]+/);
    if (!bits.some((t) => CLEAR[kindV(key)].test(t) && !/фото|видео|ролик|отзыв|работ[аыу](?:[^а-я]|$)|схем|договор|смет|прайс|пример|каталог|спасибо за|не (?:надо|нужно|звон|созвон|позвон)/.test(t))) return null;
    return was ? say(`${linesOf(key, c).same(inWords(was))} Если планы изменились, напишите другое время.`, was) : offer(key, c);
  };
  ACT.visit = (el) => {
    const key = el.dataset.v, { k, x } = whoOf(key), VT = EV.VISIT[k] || EV.VISIT[''], was = visitOf(key), sheet = !!(el.closest && el.closest('.mdl--mc'));
    const { days, hrs, lab, at: slot } = EV.slotsOf(key), at = (i, j) => slot(days[i], hrs[j]);
    let d = 0, h = 1; if (was) days.forEach((_, i) => hrs.forEach((_2, j) => { if (at(i, j) === was) { d = i; h = j; } }));
    const w = EV.modal(`<h2 class="mdl__t">${VT[1]}</h2><p class="mdl__s">${esc(x.name)}</p><div class="mdl__b" id="vis"></div><div class="mdl__f"><button class="btn btn--dark btn--block" type="button" id="visOk">${was ? 'Перенести' : k === 'venue' || k === 'catering' ? 'Записаться' : 'Договориться'}</button>${was ? '<button class="btn btn--soft btn--block" type="button" id="visNo">Отменить запись</button>' : ''}</div>`, { label: VT[1] });
    const draw = () => { $('#vis', w).innerHTML = `<div class="slots">${days.map((x2, i) => `<button type="button" data-d="${i}" aria-pressed="${i === d}">${lab(x2)}</button>`).join('')}</div><div class="slots slots--h">${hrs.map((t, i) => `<button type="button" data-h="${i}" aria-pressed="${i === h}">${t}</button>`).join('')}</div>`; if (was) $('#visOk', w).disabled = at(d, h) === was; };
    draw();
    const done = () => { EV.persist(); EV.closeModal(); redo(); if (sheet) ACT.contact({ dataset: { v: key } }); };
    w.addEventListener('click', (e) => { const a = e.target.closest('[data-d]'), b = e.target.closest('[data-h]'); if (a) { d = +a.dataset.d; draw(); $(`[data-d="${d}"]`, w).focus(); } if (b) { h = +b.dataset.h; draw(); $(`[data-h="${h}"]`, w).focus(); } });
    $('#visOk', w).addEventListener('click', () => { S.visits = { ...S.visits, [key]: at(d, h) }; if (EV.booked) EV.booked(key, S.visits[key]); done(); });
    if (was) $('#visNo', w).addEventListener('click', () => { ACT.visitOff({ dataset: { v: key } }); done(); });
  };
  ACT.visitOff = (el) => { const v = { ...S.visits }; delete v[el.dataset.v]; S.visits = v; if (EV.unbooked) EV.unbooked(el.dataset.v); EV.persist(); redo(); };
})();
