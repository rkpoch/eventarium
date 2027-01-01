/* сообщения: все, кто в смете, и все, кому уже написали. Брифик первым в списке, открыт один диалог */
(() => {
  const { $, $$, S, NB, P, esc, ty, icon, pic, av, money, cap, low, plural, gv, ACT, VIEWS, nav } = EV;
  const BF = 'brifik', html = document.documentElement, wide = matchMedia('(min-width: 1100px)');
  let drafts = {}, was = '', bfTop = 0, think = false;
  /* поиск в списке: что ищут, докуда долистали, какую находку открыли. hunt: поиск внутри переписки; jump: к какому сообщению перейти; lit: какое сейчас подсвечено; tack: какое из закреплённых стоит в строке, went: к какому по ней перешли */
  let openX = '', seek = '', seekY = 0, at = '', hunt = null, jump = null, lit = -1, litT = 0, tack = -1, went = -1;
  (EV.resets = EV.resets || []).push(() => { drafts = {}; was = ''; bfTop = 0; think = false; seek = at = ''; seekY = 0; hunt = jump = null; lit = tack = went = -1; });
  const key = () => (EV.cur() === 'messages' ? EV.args().join('/') : '');
  const solo = (v) => (['host', 'photo', 'coord'].includes(v.id) && !/«/.test(v.name)) || /^(?:DJ|Вокалист|Саксофонист)\s/.test(v.name);
  const talkOf = (x) => (S.talks || {})[x] || { msgs: [], read: 0 };
  const objOf = (x) => { const [k, i] = x.split('/'); return (i && EV.getOf(k, i)) || { id: k, g: 'm' }; };
  const dealOf = (v) => (v.d && v.d.key === v.key ? v.d.st : '');
  const visit = (x) => (S.visits || {})[x];
  /* переписку закрывали, а вариант снова в смете: она продолжается */
  const anew = (v) => !!(v.on && !v.d && !S.past);
  /* раздел свободен: вариант ещё можно поставить в смету, в том числе когда раздел ждёт рядом */
  const canAdd = (k) => EV.free(k) || (!S.past && !EV.inSum(k) && !(S.deals || {})[k]);
  const aside = (v) => !v.on && v.id !== 'agency' && canAdd(v.id);
  /* не поместились в бюджет и ждут рядом: написать им тоже можно */
  const waiting = () => (S.past ? [] : EV.waits().map((k) => [k, (EV.slot(k) || {}).pick]).filter(([k, i]) => i && i !== 'own').map((p) => p.join('/')));

  /* выбрали «через агентство»: агентства стоят первыми, и написать можно каждому */
  const led = () => !S.sentAt && S.brief.how === 'agency', agKeys = () => EV.agencyList().map((x) => `agency/${x.id}`);

  /* ---------------- кто в списке ---------------- */
  const rooms = () => {
    const L = EV.vendors().map((v) => ({ ...v, on: 1, d: (S.deals || {})[v.id], k: talkOf(v.key) })), has = L.map((v) => v.key), x = key();
    const more = [...new Set([...Object.keys(S.talks || {}).filter((y) => talkOf(y).msgs.length), ...waiting(), ...(led() ? agKeys().filter((y) => !EV.agNow() || EV.settled(y)) : []), ...(x && x !== BF ? [x] : [])])];
    more.filter((y) => !has.includes(y)).forEach((y) => { const c = EV.talkCard(y) || talkOf(y).c; if (c) L.push({ ...c, id: y.split('/')[0], key: y, k: talkOf(y) }); });
    if (led()) L.sort((a, b) => (b.id === 'agency') - (a.id === 'agency'));
    return L.filter((v) => v.on || v.key === x || !EV.hidden(v.key)).map((v) => ({ ...v, off: !!v.k.off && !anew(v) }));
  };
  const find = (x) => rooms().find((v) => v.key === x);
  /* закрытая переписка ничего не ждёт: ни в счётчике, ни первой при открытии */
  const news = (k) => (k.off ? 0 : k.msgs.slice(k.read).filter((m) => m.w === 'them' && !m.q).length);
  const last = (k) => k.msgs[k.msgs.length - 1];
  let lastX = '';   // вернулись на вкладку: открыта та же переписка
  const best = (R) => R.find((v) => dealOf(v) === 'ask') || R.find((v) => dealOf(v) === 'no') || R.find((v) => news(v.k)) || R.find((v) => v.key === lastX && !v.off) || R.filter((v) => !v.off && v.k.msgs.length).sort((a, b) => (last(b.k).ts || 0) - (last(a.k).ts || 0))[0] || R[0];

  /* ---------------- дни ---------------- */
  const dayKey = (ts) => { const d = ts ? new Date(ts) : new Date(); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  const dayName = (ts) => { const y = new Date(); y.setDate(y.getDate() - 1); return dayKey(ts) === dayKey() ? 'Сегодня' : dayKey(ts) === dayKey(y) ? 'Вчера' : EV.dayShort(new Date(ts)); };
  const stamp = (m) => (dayKey(m.ts) === dayKey() ? m.at : dayName(m.ts));
  EV.whenOf = (m) => (dayKey(m.ts) === dayKey() ? m.at : `${dayName(m.ts)}, ${m.at}`);

  /* ---------------- список: группы те же, что в смете ---------------- */
  const queue = () => [...(S.queue || []), ...(S.replies || []).filter((r) => !r.th || EV.settled(r.key))];
  const typers = () => queue().filter((r) => r.at - Date.now() < 2400).map((r) => r.key), typing = (x) => typers().includes(x);
  /* свободен ли в наши дни: те же слова, что на карточке; не поместимся — важнее даты. short: в списке и на телефоне без перечня дней, он не помещается */
  const dayTxt = (v, short) => {
    const { st, f } = EV.avail(v.key), g = S.brief.guests, some = st === 'free' && S.brief.dateMode !== 'date'; if ((EV.getOf(...v.key.split('/')) || {}).cap < g) return `Не вмещает ${EV.guestsTxt(g)}`;
    if (short && some && f.length > 1) return `Есть даты ${EV.whenPrep()}`;
    /* написал первым и назвал дни: в шапке и в сводке стоят они же */
    const D = !short && some && !f.length ? named(v.key).filter((d) => EV.inDay(d)).slice(0, 4) : [];
    return D.length ? `${gv(v, ['Свободен', 'Свободна', 'Свободно', 'Свободны'])} ${EV.daysTxt(D.map((d) => new Date(`${d}T00:00`)))}` : (EV.dayLine(...v.key.split('/'))[0] || [])[1] || '';
  };
  const themOf = (key) => ((S.talks || {})[key] || { msgs: [] }).msgs.filter((m) => m.w === 'them');
  /* свободные дни, которые он назвал в переписке: они в силе и после смены даты, второй раз о них не спрашивают */
  const named = (key) => [...new Set(themOf(key).flatMap((m) => [].concat(m.f || [])))].sort();
  const ansAt0 = EV.ansAt;
  EV.ansAt = (key) => {
    const a = ansAt0(key), f = a || S.past ? [] : named(key).filter((d) => EV.inDay(d)); if (!f.length) return a;
    const [k, id] = key.split('/'); return EV.openIn(k).includes(id) ? a : { st: 'free', w: EV.dayKey(), f: S.brief.dateMode === 'date' ? [] : f.slice(0, 4) };
  };
  /* что он уже говорил об этом дне: от своих слов не отказывается и занятый день больше не предлагает */
  const spoke = (key, day) => {
    const a = (S.avail || {})[key], L = a ? [a, ...(a.was || [])] : []; if (L.some((x) => x.st === 'busy' && x.w !== 'none' && EV.inDay(day, x.w))) return 'busy';
    return named(key).includes(day) || L.some((x) => x.st === 'free' && [x.w, ...(x.f || [])].includes(day)) ? 'free' : '';
  };
  /* отвечали о других днях, дату с тех пор поменяли: старый ответ сбивает, говорим о новой дате, что бы ни обсуждали потом */
  const stale = (m) => !!m && !!(m.dk || m.dq) && !EV.inDay(m.dk || m.dq);
  const unasked = EV.dayOld = (key) => (!EV.avail(key).st && ((S.talks || {})[key] || { msgs: [] }).msgs.some(stale) ? `Про ${S.brief.dateMode === 'date' ? '' : 'дни '}${EV.whenPrep()} ещё не спрашивали` : '');
  /* выбран, и день за ним */
  const holds = (v) => chosen(v) && EV.avail(v.key).st !== 'busy';
  const setTxt = (v) => (v.id === 'agency' ? 'Выбрано' : gv(v, ['Выбран', 'Выбрана', 'Выбрано', 'Выбраны']));
  const brief = (m) => `${m.w === 'me' ? 'Вы: ' : ''}${m.ph ? (m.ph.length > 1 ? `${m.ph.length} фото` : 'Фото') : m.file ? m.file.n : m.t.replace(/^Здравствуйте! (?=.)/, '')}`;
  const line = (v) => {
    const m = last(v.k), d = dealOf(v); if (typing(v.key) && !v.off) return 'Печатает…'; if (d === 'ask') return 'Ждёт вашего ответа'; if (d === 'no') return 'Дата занята, нужна замена';
    const t = m ? brief(m) : '';
    if (!v.key.includes('/') || v.off || S.past || d || (news(v.k) && !m.av)) return t;
    /* коротко, на чём остановились: выбран, ждём ответ, свободен или занят */
    return holds(v) ? setTxt(v) : EV.avail(v.key).st === 'wait' || (m && m.w === 'me') ? 'Ждём ответ' : dayTxt(v, 1) || unasked(v.key) || t;
  };
  /* ещё не писали: второй строкой его первая реплика, та же, что стоит в переписке */
  const hello = (v) => (v.off || v.k.msgs.length ? '' : EV.hiOf(v.key).replace(/^Здравствуйте! (?=.)/, ''));
  const row = (v, role) => {
    const n = news(v.k), m = last(v.k), now = line(v), hi = now ? '' : hello(v);
    return `<button class="tk__r" type="button" data-act="talk" data-v="${v.key}"${v.key === key() && !at ? ' aria-current="true"' : ''}><span class="tk__av">${av(v)}${!v.off && EV.live(v).on ? '<i role="img" aria-label="В сети"></i>' : ''}</span><span class="tk__rn"><b>${ty(esc(v.name))}</b>${role ? `<small>${esc(v.role)}</small>` : ''}</span><time class="num">${m ? stamp(m) : hi ? EV.hiAt(v.key) : ''}</time><span class="tk__rl${n || dealOf(v) === 'ask' || dealOf(v) === 'no' ? ' is-new' : ''}">${esc(now || hi)}</span>${n ? `<i class="tk__n num">${n}<span class="sr"> ${plural(n, ['новое', 'новых', 'новых'])}</span></i>` : ''}</button>`;
  };
  const GR = [['venue'], ['catering'], ['host', 'photo', 'video', 'music', 'coord'], ['decor', 'tech'], ['agency']], groups = () => (led() ? [GR[4], ...GR.slice(0, 4)] : GR);
  const title = (i, L) => { const has = (id) => L.some((v) => v.id === id), many = L.length > 1; return [many ? 'Площадки' : L[0].role, 'Кейтеринг', 'Команда', has('decor') ? (has('tech') ? 'Оформление и техника' : 'Оформление') : 'Техника', many ? 'Агентства' : 'Агентство'][i]; };
  const bfRow = () => `<button class="tk__r tk__r--bf" type="button" data-act="talk" data-v="${BF}"${key() === BF ? ' aria-current="true"' : ''}><span class="tk__bf">${EV.bfSvg()}</span><span class="tk__rn"><b>Брифик</b></span><span class="tk__rl${EV.nudgeNew() ? ' is-new' : ''}">${ty(EV.nudge() || 'Сводка по всем перепискам')}</span>${EV.nudgeNew() ? '<i class="tk__n num">1<span class="sr"> новое</span></i>' : ''}</button>`;
  const list = (R) => {
    const F = seek.trim() && (foundIn(R) || enough(seek)); if (F) return found(F);
    /* с кем ещё не переписывались и кого нет в смете, стоят отдельно в конце */
    const off = R.filter((v) => v.off), idle = R.filter((v) => !v.off && aside(v) && !v.k.msgs.length), live = R.filter((v) => !v.off && !idle.includes(v)), ord = groups().flat(), sec = (t, L, role) => `<h2 class="tk__g">${t}</h2>${L.map((v) => row(v, role)).join('')}`;
    return `${bfRow()}
      ${groups().map((ids) => { const L = live.filter((v) => ids.includes(v.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); return L.length ? sec(title(GR.indexOf(ids), L), L, ids.length > 1) : ''; }).join('')}${idle.length ? sec('Не в смете', idle.sort((a, b) => ord.indexOf(a.id) - ord.indexOf(b.id)), 1) : ''}${off.length ? sec('Закрытые переписки', off, 1) : ''}`;
  };

  /* ---------------- поиск: имена, разделы и слова внутри всех переписок ----------------
     Регистр, «ё» и неразрывные пробелы не мешают. Слово находится с начала и в другом падеже («аванса» и «аванс»), сумма и с пробелом, и без него */
  const PART = { venue: 'площадка', catering: 'кейтеринг', decor: 'оформление', tech: 'техника', agency: 'агентство' }, whoIs = (v) => `${v.name} ${v.role} ${EV.roleName(v.id)} ${PART[v.id] || 'команда'}`;
  const plain = (y) => norm(y).replace(/[–—−]/g, '-').replace(/[«»„“”]/g, '"'), enough = (q) => plain(q).trim().length > 1 || /\d/.test(q);
  const ENDS = 'а|я|ы|и|у|ю|е|о|ой|ей|ом|ем|ам|ям|ами|ями|ах|ях|ов|ев|ый|ий|ая|яя|ое|ее|ые|ие|ого|его|ому|ему|ым|им|ых|их|ыми|ими|ую|юю|ью|ь';
  /* loose: слово и посередине другого слова, когда с начала ничего не нашлось. Одна буква рядом с целым словом ничего не ищет: «свет и» */
  const solid = (w) => w.length > 1 || /\d/.test(w);
  const terms = (q, loose) => plain(q).replace(/(\d) (?=\d{3}(?!\d))/g, '$1').split(' ').map((w) => w.replace(/^[^a-zа-я0-9]+|[^a-zа-я0-9]+$/g, '')).filter((w, i, A) => w && (solid(w) || !A.some(solid))).map((w, i, A) => {
    const s = w.replace(/[^a-zа-я0-9]/g, '\\$&').replace(/\d(?=\d)/g, '$& ?'), z = /^[а-я]{4,}$/.test(w) && w.match(w.length > 4 ? new RegExp(`^(.{3,}?)(?:${ENDS})$`) : /^(...)[аыу]$/), whole = /^\d+$/.test(w) && i < A.length - 1 ? '(?! ?\\d)' : '';
    return new RegExp(loose ? `()(${s})` : `(^|[^a-zа-я0-9])(${s}${whole}${z ? `|${z[1]}(?:${ENDS})?(?![a-zа-я0-9])` : ''})`, 'g');
  });
  /* где в тексте стоят слова запроса. Нужны все; по имени и разделу (by) слово тоже считается: «громов аванс» */
  const hits = (y, W, by = '') => {
    const p = plain(y), n = plain(by), R = [];
    for (const r of W) { let m, k = 0; r.lastIndex = 0; while ((m = r.exec(p))) { const a = m.index + m[1].length; r.lastIndex = a + m[2].length; R.push([a, r.lastIndex]); k += 1; } if (!k && !n.match(r)) return null; }
    return R.length ? R.sort((a, b) => a[0] - b[0]) : null;
  };
  /* соседние слова подсвечиваются вместе с пробелом между ними */
  const glue = (T, R) => R.reduce((o, [a, b]) => { const l = o[o.length - 1]; if (l && !T.slice(l[1], a).trim()) l[1] = Math.max(l[1], b); else o.push([a, b]); return o; }, []);
  const paint = (y, R, from = 0) => { const T = ty(y); let p = from, h = ''; glue(T, R || []).forEach(([a, b]) => { if (a < p) return; h += `${esc(T.slice(p, a))}<mark>${esc(T.slice(a, b))}</mark>`; p = b; }); return h + esc(T.slice(p)); };
  const textOf = (m) => m.t || (m.file ? m.file.n : '');
  const twice = (q, fn) => { let r = null; for (const loose of [0, 1]) { const W = terms(q, loose); r = W.length ? fn(W) : null; if (r) break; } return r; };
  const foundIn = (R) => twice(seek, (W) => {
    const is = (y) => W.every((r) => plain(y).match(r)), bf = is('Брифик'), who = R.filter((v) => is(whoIs(v)));
    const said = enough(seek) ? R.flatMap((v) => v.k.msgs.map((m, i) => ({ v, m, i, r: hits(textOf(m), W, whoIs(v)) })).filter((z) => z.r)).sort((a, b) => (b.m.ts || 0) - (a.m.ts || 0)) : [];
    return bf || who.length || said.length ? { bf, who, said } : null;
  });
  /* сколько сообщений нашлось по слову: этим же поиском Брифик отвечает на «найди, где писали про…» */
  EV.talkFind = (q) => { const was = seek; seek = q; const F = foundIn(rooms()); seek = was; return F ? F.said.length || F.who.length : 0; };
  /* кусок сообщения начинается чуть раньше найденного слова */
  const rowSaid = ({ v, m, i, r }) => {
    const y = textOf(m), a = r[0][0], from = a > 28 ? plain(y).lastIndexOf(' ', a - 18) + 1 : 0, x = `${v.key}#${i}`;
    return `<button class="tk__r tk__r--m" type="button" data-act="talkTo" data-v="${x}"${x === at ? ' aria-current="true"' : ''}>${av(v)}<span class="tk__rn"><b>${ty(esc(v.name))}</b></span><time class="num">${stamp(m)}</time><span class="tk__rl">${m.w === 'me' ? 'Вы: ' : ''}${from ? '…' : ''}${paint(y, r, from)}</span></button>`;
  };
  const found = (F) => {
    if (F === true) return '<p class="tk__no">Ничего не нашлось</p>';
    const { bf, who, said } = F, H = (y) => (who.length && said.length ? `<h2 class="tk__g">${y}</h2>` : '');
    return `${bf ? bfRow() : ''}${H('Подрядчики')}${who.map((v) => row(v, 1)).join('')}${H('В переписке')}${said.map(rowSaid).join('')}`;
  };
  const drawList = () => { const L = $('#tkL'), n = $('#tkN'); if (!L) return; L.innerHTML = list(rooms()); n.textContent = !enough(seek) ? '' : $('.tk__no', L) ? 'Ничего не нашлось' : `Нашлось: ${$$('.tk__r', L).length}`; };
  /* поле поиска одно и то же в списке и внутри переписки */
  const findF = (id, name, v, more = '') => `<div class="tk__f">${icon('i-find', 20)}<input id="${id}" type="text" inputmode="search" enterkeyhint="search" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="${name}" placeholder="${name}" value="${esc(v)}">${more}</div>`;
  const X = (act, name) => `<button class="icon-btn" type="button" data-act="${act}" aria-label="${name}">${icon('i-close')}</button>`;
  const seekF = () => `<form class="tk__find" id="tkG" role="search" autocomplete="off">${findF('tkW', 'Поиск по переписке', seek, X('talkSeek', 'Закончить поиск'))}<span class="sr" id="tkN" role="status"></span></form>`;
  /* на телефоне поиск занимает весь экран: поле внизу, над клавишами, находки над ним */
  const seekOn = (on) => { const l = $('.tk__l'); if (!l) return; l.classList.toggle('is-seek', on); if (!on) l.style.top = l.style.height = ''; fit(); };
  const wireSeek = () => {
    const f = $('#tkG'), i = $('#tkW'), L = $('#tkL');
    i.addEventListener('focus', () => seekOn(true));
    /* ушли с пустого поля: список снова обычный. Не сразу, иначе он сдвинется под пальцем, который выбирает переписку */
    i.addEventListener('blur', () => setTimeout(() => { if (i.isConnected && !seek.trim() && document.activeElement !== i) seekOn(false); }, 300));
    i.addEventListener('input', () => { seek = i.value; at = ''; seekY = 0; drawList(); L.scrollTop = 0; });
    f.addEventListener('submit', (e) => { e.preventDefault(); const r = $('.tk__r', L); if (seek.trim() && r && wide.matches) r.click(); else if (!wide.matches) i.blur(); });
    f.addEventListener('mousedown', (e) => { if (!e.target.closest('input, button')) { e.preventDefault(); i.focus(); } });
    L.addEventListener('scroll', () => { if (seek) seekY = L.scrollTop; }, { passive: true });
  };
  ACT.talkSeek = () => { const i = $('#tkW'); seek = at = i.value = ''; seekY = 0; drawList(); if (wide.matches) { i.focus(); return; } i.blur(); seekOn(false); };

  /* ---------------- кто это и сколько стоит ---------------- */
  const cost = (v) => { const [k, i] = v.key.split('/'), x = objOf(v.key); return v.on ? v.sum : k === 'agency' ? EV.agencySum(x) - EV.ownSum() : !i ? 0 : EV.withPick(k, i) - (k === 'catering' ? EV.feeSum(EV.estWith(k, i)) : 0) || (k === 'venue' ? x.price : k === 'catering' ? EV.perGuest(x) * S.brief.guests : EV.mPrice(x)); };
  const rent = (x) => EV.words(x.unit || 'аренда').replace(/^(аренда(?: зала)?)\s(?=\d)/, '$1 на ');
  /* сверх аренды в сумме площадки стоит её кейтеринг или сбор за приглашённый */
  const extra = (v, x) => (!v.on || v.sum === x.price ? '' : EV.feeds() ? `кейтеринг на ${EV.guestsTxt(EV.foodOf(x).n)}` : `сбор за ${EV.have().includes('catering') ? 'ваш' : 'другой'} кейтеринг`);
  /* что в сумме кейтеринга кроме меню */
  const cake = () => P().wed || S.brief.type === 'День рождения', served = () => and([S.save && S.save.bar ? 'напитки' : 'бар', 'обслуживание', ...(cake() ? ['торт'] : [])]);
  const what = (v) => {
    const x = objOf(v.key), p = () => EV.words(v.what || EV.mPack(x)), h = (t, w) => t.replace(/^(\d+\sчас[а-я]*)/, `$1 ${w}`);
    return ({
      venue: () => { const e = extra(v, x); return e ? `${rent(x)} ${money(x.price)}, ${e} ${money(v.sum - x.price)}` : rent(x); },
      catering: () => `меню ${money(EV.perGuest(x))} на гостя, ${served()}`,
      host: () => h(p().replace(/^ведущ\S+\s/i, ''), 'работы'), photo: () => h(p(), 'съёмки').replace(/\s×\s(.+)$/, ', $1 за час'),
      agency: () => `всё мероприятие под ключ, работа агентства ${x.fee}%`, tech: () => `комплект, доставка и ${low(EV.kitOf(x).man)}`,
    }[v.id] || p)();
  };
  const link = (v) => (v.id === 'agency' ? `agency/${v.key.split('/')[1]}` : v.key.includes('/') ? `item/${v.key}` : '');
  /* ещё не писали: работы, цена у этой пары и отзывы. Фото открывают его страницу, там все работы; что спросить, подсказывают кнопки над полем */
  const intro = (v) => {
    const x = objOf(v.key), [k, i] = v.key.split('/'), ag = k === 'agency', sum = cost(v), to = link(v);
    const ph = (ag ? x.cases.map((c) => c[2]) : i ? [...(['host', 'music', 'coord'].includes(k) ? [x.photo] : []), ...EV.picsOf(x)] : [v.photo]).filter((p, j, A) => p && A.indexOf(p) === j).slice(0, 3);
    const go = step(v) === 'ask' ? '' : stepBtn(v), P = ph.map((p) => `<span>${pic(p, 'm')}</span>`).join(''), n = `style="--n:${ph.length}"`;
    /* еда не в его сумме: сказать, есть ли у площадки свой кейтеринг */
    const f = k === 'venue' && i && !extra(v, x) && EV.foodOf(x), food = f && (!v.on || f.kind !== 'none') ? f.txt : '';
    return `<div class="tk__e">${!P ? '' : to ? `<button class="tk__ph" type="button" data-go="${to}" ${n} aria-label="Открыть страницу: ${esc(v.name)}">${P}</button>` : `<div class="tk__ph" ${n}>${P}</div>`}
      ${sum ? `<p class="tk__sum num">${money(sum)}</p>` : ''}<p>${ty(esc(cap(what(v))))}</p>
      ${EV.factsUl([...(food ? [['i-food', food]] : []), ...EV.trustOf(x)])}
      ${go || to ? `<div class="tk__go">${go}${to ? `<button class="btn btn--soft btn--sm" type="button" data-go="${to}">Подробнее</button>` : ''}</div>` : ''}</div>`;
  };

  /* ---------------- диалог ---------------- */
  /* одна галочка: отправлено, две: прочитано. Прочитал тот, кто ответил, печатает или пару секунд в сети */
  const tick = (r) => `<svg class="tk__v" width="20" height="12" viewBox="0 0 20 12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${r ? 'M1.6 6.4l3.5 3.5L12 2M9.4 9.3l.7.6L17.8 2' : 'M6.6 6.4l3.5 3.5L17.8 2'}"/></svg><span class="sr">${r ? 'Прочитано' : 'Отправлено'}</span>`;
  const heard = (M) => { const lt = M.map((m) => m.w).lastIndexOf('them'); return (m, i) => !!m.r || i < lt; };
  const reading = () => Object.entries(S.talks || {}).reduce((n, [x, k]) => {
    const L = k.msgs.filter((m) => m.w === 'me' && !m.r); if (!L.length) return n;
    const rd = heard(k.msgs), c = EV.talkCard(x) || k.c || {}, on = EV.live({ key: x, name: c.name }).on, dots = typing(x);
    L.forEach((m) => { const age = Date.now() - (m.ts || 0); if (rd(m, k.msgs.indexOf(m)) || (dots && age > 600) || (on && age > 2000)) { m.r = 1; n += 1; } }); return n;
  }, 0);
  /* H: где в нём стоят слова, которые ищут внутри переписки */
  const body = (m, H) => `${m.ph ? `<div class="mph">${m.ph.map((s) => `<img src="${s}" alt="Фото">`).join('')}</div>` : ''}${m.file ? `<div class="tm__f">${icon('i-doc', 22)}<span><b>${m.t ? esc(m.file.n) : paint(m.file.n, H)}</b><small>${esc(m.file.s)}</small></span></div>` : ''}${m.t ? `<p>${paint(m.t, H)}</p>` : ''}`;
  const feed = (v) => {
    /* первой, как и на странице варианта, стоит его реплика */
    const M = EV.shownMsgs(v.key, v.k.msgs), hi = EV.hiOf(v.key), by = EV.byOf(v.key), hello1 = hi ? `<div class="tm tm--them">${by}<p>${ty(esc(hi))}</p><time class="num">${EV.hiAt(v.key)}</time></div>` : '', wait = typing(v.key) && !v.off ? `<div class="tm tm--them tm--dots" role="status" aria-label="Печатает">${(M.length ? M[M.length - 1].w === 'them' : hi) ? '' : by}<p><i></i><i></i><i></i></p></div>` : ''; if (!M.length) return intro(v) + hello1 + wait;
    const days = new Set(M.map((m) => dayKey(m.ts))).size > 1 || dayKey(M[0].ts) !== dayKey(), lastB = M.reduce((r, m, i) => (m.b ? i : r), -1), lastG = M.reduce((r, m, i) => (m.go ? i : r), -1), rd = heard(M);
    let day = '';
    return M.map((m, i) => {
      const nx = M[i + 1], end = !nx || nx.w !== m.w || dayKey(nx.ts) !== dayKey(m.ts) || (m.w === 'me' && rd(m, i) !== rd(nx, i + 1)), sep = days && dayKey(m.ts) !== day ? `<p class="tk__d8">${dayName(m.ts)}</p>` : ''; day = dayKey(m.ts);
      const b = m.b && !v.off && !S.past && i === lastB && (visit(v.key) || EV.avail(v.key).st !== 'busy') ? `<button class="btn btn--soft btn--sm" type="button" data-act="visit" data-v="${v.key}">${visit(v.key) ? 'Другое' : 'Выбрать'} время</button>` : m.go && !v.off && i === lastG ? `<button class="btn btn--soft btn--sm" type="button" data-go="${m.go}">Открыть программу</button>` : '';
      return `${sep}${i ? '' : hello1}<div class="tm tm--${m.w}${end ? '' : ' tm--n'}${i === lit ? ' is-lit' : ''}${hunt && i === hunt.i ? ' is-hit' : ''}" data-i="${i}">${m.w === 'them' && (!i || M[i - 1].w !== 'them' || sep) ? by : ''}${body(m, hunt && hunt.W && hits(textOf(m), hunt.W))}<button class="icon-btn tm__u" type="button" data-act="talkMsg" data-v="${i}" aria-haspopup="menu" aria-label="Действия с сообщением"${nx ? ' tabindex="-1"' : ''}>${icon('i-dots', 20)}</button>${end ? `<time class="num">${m.at}${m.w === 'me' ? tick(rd(m, i)) : ''}</time>` : ''}${b}</div>`;
    }).join('') + (dealOf(v) === 'ask' ? `<div class="tk__a"><button class="btn btn--dark btn--sm" type="button" data-act="agree" data-v="${v.id}">Согласиться</button><button class="btn btn--soft btn--sm" type="button" data-act="swap" data-v="${v.id}">${EV.anew[v.id] || cap(EV.otherOf(v.id))}</button></div>` : '') + wait;
  };
  const mark = (v) => {
    const d = dealOf(v); if (holds(v) && d !== 'wait') return `<em class="tk__s tk__s--set">${icon('i-check', 16)}${setTxt(v)}</em>`; if (v.off && d !== 'no') return '';
    if (d) return `<em class="tk__s tk__s--${d}">${d === 'ok' ? icon('i-check', 16) : ''}${{ ok: 'Подтверждено', wait: 'Ждём ответ', ask: 'Нужна доплата', no: 'Дата занята' }[d]}</em>`;
    /* свободен — дни уже названы в переписке, справа стоит «Выбрать» */
    const t = v.key.includes('/') && !S.past ? dayTxt(v) : ''; if (t && EV.avail(v.key).st === 'free' && !t.startsWith('Не вмещает')) return '';
    return t || aside(v) ? `<em class="tk__s">${t ? ty(t) : 'Не в смете'}</em>` : '';
  };
  /* выбирает человек: после первого сообщения, звонка или просмотра. Ответ подрядчика ещё не выбор */
  const chosen = (v) => v.key.includes('/') && !v.off && !['no', 'ask'].includes(dealOf(v)) && EV.settled(v.key);
  const canPick = (v) => v.key.includes('/') && v.id !== 'agency' && !S.past && !v.off && !['no', 'ask'].includes(dealOf(v)) && !!EV.slot(v.id) && (v.on || (EV.need(v.id) && canAdd(v.id) && !EV.cantPut(v.id, objOf(v.key))));
  /* то же место, что на карточке: спросить о дате, подождать, выбрать или скрыть. Выбрать можно и того, с кем созвонились; списались о другом — сначала доступность */
  const step = (v) => {
    if (holds(v)) return 'set'; if (S.past || v.off || !v.key.includes('/') || ['no', 'ask'].includes(dealOf(v))) return '';
    if (v.id === 'agency') return !v.k.msgs.length ? 'ask' : EV.agCan(v.key.slice(7)) ? 'free' : ''; const st = EV.stOf(...v.key.split('/')); return st === 'free' && !canPick(v) ? '' : st;
  };
  const STEP = { free: ['dark', 'talkPick', 'Выбрать'], busy: ['soft', 'talkHide', 'Скрыть'] };
  const stepBtn = (v) => { const b = STEP[step(v)]; return b ? `<button class="btn btn--${b[0]} btn--sm" type="button" data-act="${b[1]}" data-v="${v.key}">${b[2]}</button>` : ''; };
  /* готовые сообщения над полем: пока переписки нет, что спросить, потом вопрос о дате, если его ещё не задали */
  const starters = (v) => (!v.key.includes('/') || v.off || S.past || dealOf(v) === 'no' ? [] : !v.k.msgs.length ? EV.startsOf(v.key) : step(v) === 'ask' ? [['Узнать доступность', EV.askTo(v.key)]] : []);
  const hints = (v) => starters(v).map(([t], i) => `<button class="chip" type="button" data-act="talkHi" data-v="${v.key}" data-i="${i}">${ty(t)}</button>`).join('');
  /* «Выбрана» это состояние, оно стоит у имени; справа только действие */
  const choice = (v) => { const s = step(v); return s === 'set' ? (S.past ? '' : `<button class="tk__re" type="button" data-act="talkOff" data-v="${v.key}">Изменить выбор</button>`) : s === 'wait' ? `<span class="tk__ok tk__ok--w">${EV.spin}Проверяем доступность</span>` : !v.k.msgs.length ? '' : stepBtn(v); };
  const PHONE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8.2 3.8l1.9 3.9a1.2 1.2 0 0 1-.3 1.4l-1.5 1.3a10.5 10.5 0 0 0 5.3 5.3l1.3-1.5a1.2 1.2 0 0 1 1.4-.3l3.9 1.9a1.2 1.2 0 0 1 .6 1.4l-.6 2.2a2 2 0 0 1-2.1 1.5C10.5 20.4 3.6 13.5 3.1 5.9A2 2 0 0 1 4.6 3.8l2.2-.6a1.2 1.2 0 0 1 1.4.6z"/></svg>';
  const back = `<button class="icon-btn tk__b" type="button" data-go="messages" aria-label="Все сообщения">${icon('i-back')}</button>`;
  const head = (v) => {
    const to = link(v), act = choice(v), st = step(v), m = st === 'wait' ? '' : mark(v), who = `${av(v)}<span class="tk__t"><span class="tk__nm"><b>${ty(esc(v.name))}</b>${m}</span><small><span class="tk__ro">${esc(v.role).replace(' и кейтеринг', '<span class="tk__k"> и кейтеринг</span>')}</span>${v.off ? '' : EV.liveTag(v).replace(/(На\sсвязи\s)(с\s)/, '<i class="tk__hl">$1</i><i class="tk__hs">$2</i>')}</small></span>`;
    const call = v.phone ? `<a class="tk__p" href="tel:${v.phone.replace(/[^+\d]/g, '')}" aria-label="Позвонить ${v.phone}">${PHONE}<b class="num">${v.phone}</b></a>` : '';
    return `${back}${to ? `<button class="tk__who" type="button" data-go="${to}">${who}</button>` : `<div class="tk__who">${who}</div>`}${act ? `<div class="tk__c">${m}${act}</div>` : ''}<div class="tk__do">${call}<button class="icon-btn" type="button" data-act="talkMenu" aria-haspopup="menu" aria-label="Ещё">${icon('i-dots')}</button></div>`;
  };

  const onG = (n = S.brief.guests) => `${n}${NB}${plural(n, ['гостя', 'гостей', 'гостей'])}`;

  /* ---------------- поиск внутри переписки: на месте шапки, на телефоне на месте поля ---------------- */
  const huntF = () => `<form class="tk__u" id="tkB" role="search" autocomplete="off">${findF('tkY', 'Найти в переписке', hunt.q, `<span class="tk__uc num" id="tkC" role="status"></span><span class="tk__ua" id="tkA" hidden><button class="icon-btn" type="button" data-act="talkHit" data-v="1" aria-label="Раньше">${icon('i-chev')}</button><button class="icon-btn" type="button" data-act="talkHit" data-v="-1" aria-label="Позже">${icon('i-chev')}</button></span>`)}${X('talkHuntX', 'Закончить поиск')}</form>`;
  /* где нашлось, от нового к старому. Пришло новое сообщение: открытая находка остаётся открытой */
  const aim = (v) => {
    const M = v.k.msgs, r = enough(hunt.q) && twice(hunt.q, (W) => { const L = M.map((m, i) => i).filter((i) => hits(textOf(M[i]), W)).reverse(); return L.length ? { W, L } : null; });
    Object.assign(hunt, r || { W: null, L: [] }); if (!hunt.L.includes(hunt.i)) hunt.i = hunt.L.length ? hunt.L[0] : -1;
  };
  const huntN = () => { const n = hunt.L.length, c = $('#tkC'); if (!c) return; c.textContent = n ? `${hunt.L.indexOf(hunt.i) + 1} из ${n}` : enough(hunt.q) ? 'Ничего не нашлось' : ''; $('#tkA').hidden = n < 2; };
  const huntDraw = () => { const v = find(key()); if (!v) return; aim(v); $('#tkI').innerHTML = feed(v); huntN(); showMsg(hunt.i, 0); };
  const hop = (d) => { const L = hunt.L, n = L.length; if (n < 2) return; hunt.i = L[(L.indexOf(hunt.i) + d + n) % n]; $$('.tm', $('#tkI')).forEach((e) => e.classList.toggle('is-hit', +e.dataset.i === hunt.i)); huntN(); showMsg(hunt.i, 0); };
  const huntOn = () => {
    const f = $('#tkB'), i = $('#tkY'); if (!f) return;
    i.addEventListener('input', () => { hunt.q = i.value; hunt.i = -1; huntDraw(); });
    i.addEventListener('keydown', (e) => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key] || (e.key === 'Enter' && e.shiftKey ? -1 : 0); if (d) { e.preventDefault(); hop(d); } });
    f.addEventListener('submit', (e) => { e.preventDefault(); if (wide.matches) hop(1); else i.blur(); });
    /* стрелки не прячут клавиатуру и не уводят из поля */
    f.addEventListener('mousedown', (e) => { if (e.target !== i) { e.preventDefault(); if (!e.target.closest('button')) i.focus(); } });
    i.focus({ preventScroll: true }); i.select(); huntDraw();
  };
  const huntOff = () => { hunt = null; const v = find(key()), b = $('#tkB'); if (b) b.remove(); $('#tkD').classList.remove('is-hunt'); if (v) $('#tkI').innerHTML = feed(v); fit(); };
  ACT.talkHit = (el) => hop(+el.dataset.v);
  ACT.talkHuntX = () => { if (!hunt) return; huntOff(); const b = $('[data-act="talkMenu"]'); if (b && wide.matches) b.focus({ preventScroll: true }); };
  /* открыли из находки в списке: ищем то же слово и стоим на том же сообщении */
  const huntGo = () => { hunt = { q: at ? seek.trim() : '', W: null, L: [], i: at ? +at.split('#')[1] : -1 }; $('#tkD').classList.add('is-hunt'); $('#tkH').insertAdjacentHTML('afterend', huntF()); huntOn(); };
  const esc0 = EV.onEsc;
  EV.onEsc = () => {
    if (EV.cur() !== 'messages') { if (esc0) esc0(); return; }
    const a = document.activeElement, left = a && a.closest('.tk__l'); if (hunt && !left) ACT.talkHuntX(); else if (seek) ACT.talkSeek(); else if (hunt) ACT.talkHuntX(); else if (left) a.blur();
  };

  /* ---------------- закреплённые: одна строка под шапкой, она ведёт к сообщению. Их несколько: следующее нажатие ведёт к следующему ---------------- */
  const tacks = (v) => v.k.msgs.map((m, i) => i).filter((i) => v.k.msgs[i].pin).sort((c, d) => v.k.msgs[d].pin - v.k.msgs[c].pin);
  const tacked = (v) => {
    const L = tacks(v), n = L.length; if (!n) return ''; if (!L.includes(tack)) [tack] = L;
    return `<button class="tk__yt" type="button" data-act="talkPin">${icon('i-tack', 20)}<span class="sr">Закреплено: </span><b>${ty(esc(brief(v.k.msgs[tack])))}</b>${n > 1 ? `<small class="num">${L.indexOf(tack) + 1} из ${n}</small>` : ''}</button>${X('talkUnpin', 'Открепить')}`;
  };
  const inView = (i) => { const m = $('#tkM'), e = $(`[data-i="${i}"]`, m); if (!e) return false; const c = m.getBoundingClientRect(), d = e.getBoundingClientRect(); return d.bottom > c.top + 20 && d.top < c.bottom - 20; };
  ACT.talkPin = () => {
    const v = find(key()), L = v ? tacks(v) : []; if (!L.length) return; if (went === tack && inView(tack)) tack = L[(L.indexOf(tack) + 1) % L.length];
    went = tack; EV.keepFocus(() => { $('#tkP').innerHTML = tacked(v); }); showMsg(tack);
  };
  /* строка появилась или ушла: сообщения остаются там, где их читали */
  const setPin = (x, i, on) => {
    const m = talkOf(x).msgs[i]; if (!m) return; if (on) { m.pin = on; tack = i; went = -1; } else delete m.pin; EV.persist();
    const v = key() === x && find(x), s = $('#tkM'), h = s && s.clientHeight, y = s && s.scrollTop; if (!v) return; $('#tkP').innerHTML = tacked(v); if (end && !hunt) down(); else s.scrollTop = y + h - s.clientHeight;
  };
  const unpin = (x, i) => { const { pin } = talkOf(x).msgs[i]; setPin(x, i, 0); EV.toast('Сообщение откреплено', { btn: 'Вернуть', ms: 5000, onBtn: () => setPin(x, i, pin) }); };
  ACT.talkUnpin = () => unpin(key(), tack);

  /* ---------------- действия: «…» в шапке для всей переписки, «…» у сообщения для него одного ---------------- */
  /* пока меню открыто, видно, к чему оно */
  const held = (e, by, M) => {
    if (!M) return; e.classList.add('is-on'); if (by) by.setAttribute('aria-expanded', 'true'); if (!html.classList.contains('by-mouse') && by) $('button', M).focus();
    const o = new MutationObserver(() => { if (M.isConnected) return; o.disconnect(); e.classList.remove('is-on'); if (by) by.setAttribute('aria-expanded', 'false'); }); o.observe(document.body, { childList: true });
  };
  /* занятому «Скрыть» уже стоит в шапке */
  const canHide = (v) => v.key.includes('/') && !S.past && step(v) !== 'busy';
  ACT.talkMenu = (el) => {
    const v = find(key()); if (!v) return; const to = link(v), n = v.k.msgs.length;
    held(el, el, EV.menu(el, [...(n ? [{ t: 'Найти в переписке', fn: huntGo }] : []), ...(to ? [{ t: 'Открыть страницу', fn: () => nav(to) }] : []), ...(n ? [{ t: 'Скачать переписку', fn: () => save(v) }] : []), ...(n || to ? ['-'] : []), ...(canHide(v) ? [{ t: 'Скрыть', fn: () => drop(v) }] : []), { t: 'Пожаловаться', fn: () => claim(v) }], { right: 1 }));
  };
  const msgMenu = (e, by) => {
    const v = find(key()), i = +e.dataset.i, m = v && v.k.msgs[i]; if (!m) return;
    held(e, by, EV.menu(by || $('p, .mph, .tm__f', e), [{ t: m.pin ? 'Открепить' : 'Закрепить', fn: () => (m.pin ? unpin(v.key, i) : setPin(v.key, i, Date.now())) },
      /* пальцем текст не выделить: удержание открывает это меню */
      ...(!by && m.t ? [{ t: 'Скопировать', fn: () => copy(m.t) }] : []), ...(m.w === 'them' ? [{ t: 'Пожаловаться', fn: () => claim(v, i) }] : [])], { right: m.w === 'me' }));
  };
  ACT.talkMsg = (el) => msgMenu(el.closest('.tm'), el);
  const copy = (y) => {
    const ok = () => EV.toast('Скопировано'), old = () => { const e = document.createElement('textarea'); e.value = y; e.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(e); e.select(); const r = document.execCommand('copy'); e.remove(); if (r) ok(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(y).then(ok, old); else old();
  };
  /* сообщение держат пальцем: открываются его действия. С клавиатуры по сообщениям ходят стрелками */
  const press = (M) => {
    let tm = 0, x = 0, y = 0, on = false; const off = () => { clearTimeout(tm); tm = 0; };
    M.addEventListener('pointerdown', (e) => { off(); on = false; const b = e.pointerType !== 'mouse' && e.isPrimary && !e.target.closest('a, button') && e.target.closest('.tm[data-i]'); if (!b) return; x = e.clientX; y = e.clientY; tm = setTimeout(() => { tm = 0; on = true; msgMenu(b); }, 430); });
    M.addEventListener('pointermove', (e) => { if (tm && Math.hypot(e.clientX - x, e.clientY - y) > 8) off(); }, { passive: true });
    ['pointerup', 'pointercancel', 'scroll'].forEach((n) => M.addEventListener(n, off, { passive: true }));
    M.addEventListener('touchend', (e) => { if (on) { on = false; e.preventDefault(); } });
    M.addEventListener('contextmenu', (e) => { if (on || tm) e.preventDefault(); });
    M.addEventListener('keydown', (e) => { const d = { ArrowUp: -1, ArrowDown: 1 }[e.key], b = d && e.target.closest('.tm__u'), L = b ? $$('.tm__u', M) : [], n = L[L.indexOf(b) + d]; if (n) { e.preventDefault(); n.focus(); } });
  };

  /* ---------------- скачать переписку: обычный текстовый файл, он откроется на любом компьютере и телефоне ---------------- */
  const save = (v) => {
    const D8 = (ts) => { const d = new Date(ts); return `${d.getDate()} ${EV.MGEN[d.getMonth()]} ${d.getFullYear()}`; }, me = EV.me().name || 'Вы', ev = EV.events().find((e) => e.on), now = new Date(), O = [`Переписка: ${v.name}, ${low(v.role)}`, ...(v.phone ? [`Телефон: ${v.phone}`] : []), ...(ev ? [`Мероприятие: ${ev.name}, ${ev.line}`] : []), `Сохранено ${D8(now)}`]; let day = '';
    v.k.msgs.forEach((m) => {
      if (dayKey(m.ts) !== day) { day = dayKey(m.ts); O.push('', '', D8(m.ts || now)); }
      const n = (m.ph || []).length, p = (m.pn || []).filter(Boolean); O.push('', `${m.at}  ${m.w === 'me' ? me : v.name}`, ...(n ? [p.length ? `Фото: ${p.join(', ')}` : n > 1 ? `Фото, ${n} шт.` : 'Фото'] : []), ...(m.file ? [`Файл: ${m.file.n}, ${m.file.s}`] : []), ...(m.t ? [m.t] : []));
    });
    const u = URL.createObjectURL(new Blob([`\ufeff${O.join('\n').replace(/\u00a0/g, ' ').replace(/\r?\n/g, '\r\n')}\r\n`], { type: 'text/plain;charset=utf-8' })), l = document.createElement('a');
    l.href = u; l.download = `Переписка, ${v.name.replace(/[«»"]/g, '').replace(/[\\/:*?<>|]+/g, ' ')}, ${D8(now)}.txt`; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  };

  /* ---------------- пожаловаться на сообщение или на самого подрядчика; после жалобы его можно скрыть ---------------- */
  const ELSE = 'Другая причина', whomOf = (v) => ({ venue: 'площадку', agency: 'агентство' }[v.id] || 'подрядчика');
  const claim = (v, i) => {
    const m = i === undefined ? null : v.k.msgs[i], id = m ? `${v.key}#${i}` : v.key, R = [m ? 'Реклама' : 'Не отвечает', 'Грубость или оскорбления', 'Цена или условия изменились', 'Похоже на обман', ELSE]; let why = '';
    const w = EV.modal(`<h2 class="mdl__t">${ty(`Пожаловаться на ${m ? 'сообщение' : whomOf(v)}`)}</h2><p class="mdl__s tk__cq">${ty(esc(m ? brief(m) : v.name))}</p><form id="tkZ" autocomplete="off"><div class="tk__cw" role="radiogroup" aria-label="Причина">${R.map((y) => `<button class="chip" type="button" role="radio" aria-checked="false">${y}</button>`).join('')}</div><label class="fld"><span class="lab">Что случилось</span><textarea class="inp" id="tkZt" rows="3" maxlength="1000"></textarea></label><div class="mdl__f"><button class="btn btn--dark btn--lg btn--block" type="submit" disabled>Отправить</button></div></form>`, { label: 'Жалоба', cls: 'mdl--cl' });
    const box = $('.mdl', w), t = $('#tkZt', w), go = $('[type=submit]', w), able = () => { go.disabled = !why || (why === ELSE && !t.value.trim()); };
    const done = () => {
      [...box.children].forEach((c) => { if (!c.matches('.mdl__x')) c.remove(); }); const can = canHide(v) || step(v) === 'busy';
      box.insertAdjacentHTML('beforeend', `<h2 class="mdl__t" tabindex="-1">Жалоба отправлена</h2><p class="mdl__s">${ty(`Спасибо, что сообщили. Мы всё проверим.${can ? ` ${v.id === 'agency' ? 'Скрыть переписку с этим агентством?' : `Скрыть ${v.id === 'venue' ? 'эту площадку' : 'этого подрядчика'} из подбора и сообщений?`}` : ''}`)}</p><div class="mdl__f">${can ? '<button class="btn btn--dark" type="button" data-hd>Скрыть</button><button class="btn btn--soft" type="button" data-act="mclose">Оставить</button>' : '<button class="btn btn--dark" type="button" data-act="mclose">Готово</button>'}</div>`);
      $('h2', box).focus({ preventScroll: true }); const h = $('[data-hd]', box); if (h) h.addEventListener('click', () => { EV.closeModal(); drop(v); EV.persist(); });
    };
    if ((S.claims || {})[id]) { done(); return; }
    const L = $$('.chip', w), pick = (b) => { why = b.textContent; L.forEach((c) => { c.setAttribute('aria-checked', String(c === b)); c.tabIndex = c === b ? 0 : -1; }); able(); if (why === ELSE) t.focus(); };
    L.forEach((b, j) => { b.tabIndex = j ? -1 : 0; b.addEventListener('click', () => pick(b)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); const n = L[(j + d + L.length) % L.length]; pick(n); if (why !== ELSE) n.focus(); } }); });
    t.addEventListener('input', able); $('#tkZ', w).addEventListener('submit', (e) => { e.preventDefault(); able(); if (go.disabled) return; S.claims = { ...S.claims, [id]: { why, t: t.value.trim(), at: Date.now() } }; EV.persist(); done(); });
  };
  /* кому уже ушла заявка, того сначала меняют на другого; агентства в смете не стоят */
  const drop = (v) => {
    const [k, i] = v.key.split('/');
    if (v.on && v.d) { ACT.swap(k); $$('.mdl [data-x]').forEach((b) => b.addEventListener('click', () => EV.hide(EV.hidKey(k, i)), true)); return; }
    if (k !== 'agency') { ACT.talkHide({ dataset: { v: v.key } }); return; }
    const on = EV.settled(v.key), deal = (S.tasks || {}).agdeal; if (on) EV.unsettle('agency');
    EV.hide(v.key); nav('messages', { replace: true });
    EV.toast(ty(`Скрыли: ${esc(v.name)}`), { btn: 'Вернуть', ms: 7000, onBtn: () => { EV.unhide(v.key); if (on) { EV.settle(v.key); if (deal) S.tasks = { ...S.tasks, agdeal: deal }; EV.persist(); EV.drawTabs(); } if (EV.cur() === 'messages') nav(`messages/${v.key}`, { replace: true }); } });
  };

  const field = (x) => { const bf = x === BF; return `<form class="tin" id="tkF" autocomplete="off"><button class="icon-btn cin__i cin__c" type="button" data-act="${bf ? 'noop' : 'talkClip'}" aria-label="Прикрепить файл">${icon('i-clip')}</button><label class="sr" for="tkT">${bf ? 'Сообщение Брифику' : 'Сообщение'}</label><textarea id="tkT" rows="1" placeholder="${bf ? 'Напишите Брифику' : 'Сообщение'}" enterkeyhint="send">${esc(drafts[x] || '')}</textarea><button class="icon-btn cin__i cin__m" type="button" data-act="noop" aria-label="Надиктовать голосом">${icon('i-mic')}</button><button class="cin__s" type="submit" id="tkS" aria-label="Отправить">${icon('i-up')}</button>${bf ? '' : '<input type="file" id="tkFile" multiple hidden>'}</form>`; };
  const foot = (v) => {
    if (dealOf(v) === 'no') return `<div class="tk__x"><p>${ty(cap(EV.leftTxt(v)))}</p><button class="btn btn--dark btn--sm" type="button" data-act="swap" data-v="${v.id}">Выбрать ${EV.otherOf(v.id)}</button></div>`;
    if (v.off) { const n = EV.vendorOf(v.id); return `<div class="tk__x"><p>${n && n.key !== v.key ? `Переписка закрыта. ${esc(n.role)} теперь: <button class="lnk" type="button" data-act="talk" data-v="${n.key}">${ty(esc(n.name))}</button>` : 'Переписка закрыта'}</p></div>`; }
    return field(v.key);
  };
  /* кто был внизу, внизу и остаётся: пришло новое, окно сжали, фото догрузилось */
  let end = true;
  const down = () => { const s = $('#tkM'); end = true; if (s) s.scrollTop = s.scrollHeight; }, near = (m) => m.scrollHeight - m.scrollTop - m.clientHeight < 80;
  const ro = window.ResizeObserver ? new ResizeObserver(() => { if (end && !hunt) down(); }) : null;
  /* у Брифика сверху сводка: он открывается там, где его оставили; письмо ждёт отправки внизу */
  const hold = (x) => {
    const m = $('#tkM'), bf = x === BF, full = () => (bf ? B().L : talkOf(x).msgs).length; if (ro) ro.disconnect(); end = false; if (!m) return;
    if (!bf) press(m); if (bf && !think && (tailB() || {}).w !== 'd') m.scrollTop = bfTop; else if (full()) down();
    m.addEventListener('scroll', () => { end = !!full() && near(m); if (bf) bfTop = m.scrollTop; }, { passive: true }); if (ro) [m, $('#tkI')].forEach((e) => ro.observe(e));
  };
  const wire = (x) => {
    const f = $('#tkF'), t = $('#tkT'), bf = x === BF; if (!f) return; const grow = EV.field(f, t);
    t.addEventListener('input', () => { drafts[x] = t.value; grow(); });
    t.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', (e) => { e.preventDefault(); const y = t.value.trim(); if (!y) { t.focus(); return; } if (bf && think) return; t.value = ''; drafts[x] = ''; grow(); EV.backTo(t); if (bf) bfAsk(y); else send(y); });
    f.addEventListener('click', (e) => { if (e.target === f) t.focus(); });
    if (!bf) $('#tkFile').addEventListener('change', (e) => { const L = [...e.target.files]; e.target.value = ''; files(x, L); });
    grow();
  };
  const seen = (v) => { if (v) v.k.read = v.k.msgs.length; };
  /* top: поиск и закреплённое под шапкой; q: ответы под письмом Брифика */
  const frame = (h, top, i, q, o) => `<header class="tk__h" id="tkH">${h}</header>${top}<div class="tk__m" id="tkM"><div class="tk__i" id="tkI" aria-live="polite">${i}</div></div>${q}<div class="tk__o" id="tkO">${o}</div>`;

  /* шапку меняем, только когда она стала другой: открытое меню «…» и фокус остаются на месте */
  const drawHead = (v) => { const e = $('#tkH'), h = head(v); if (e.__h !== h) { e.innerHTML = h; e.__h = h; } };

  VIEWS.messages = (a, prev) => {
    const x = a.join('/'), bf = x === BF, R = rooms(), v = R.find((r) => r.key === x);
    if (x && !bf && !v) { nav('messages', { replace: true }); return; }
    /* со страницы подрядчика возвращаются к тем же находкам, из других мест поиск начинают заново */
    if (prev && !['messages', 'item', 'agency'].includes(prev)) { seek = ''; seekY = 0; }
    if (!x && wide.matches) { const b = best(R); nav(`messages/${b ? b.key : BF}`, { replace: true }); return; }
    if (at.split('#')[0] !== x || !seek) at = '';
    if (x !== openX) { openX = x; hunt = null; lit = tack = went = -1; }
    seen(v); if (v) lastX = x;
    const old = $('#tkL'), y = old ? old.scrollTop : 0, sec = bf ? `<section class="tk__d" id="tkD" aria-label="Брифик">${frame(bfHead(), '', bfFeed(), `<div class="tk__q fade-r" id="tkQ" data-drag>${bfChips()}</div>`, field(BF))}</section>` : v ? `<section class="tk__d${hunt ? ' is-hunt' : ''}" id="tkD" aria-label="${esc(v.name)}">${frame(head(v), `${hunt ? huntF() : ''}<div class="tk__y" id="tkP">${tacked(v)}</div>`, feed(v), `<div class="tk__q" id="tkQ" role="group" aria-label="Готовые сообщения">${hints(v)}</div>`, foot(v))}</section>` : '';
    /* на большом экране при смене собеседника список стоит на месте */
    if (old && prev === 'messages' && wide.matches) { old.innerHTML = list(R); const d = $('#tkD'); if (d) d.remove(); $('.tk').insertAdjacentHTML('beforeend', sec); }
    else { EV.page(`<div class="tk"><div class="tk__l${seek.trim() ? ' is-seek' : ''}"><header class="tk__lt"><h1>Сообщения</h1></header>${seekF()}<nav class="tk__ls" id="tkL" aria-label="Переписка">${list(R)}</nav></div>${sec}</div>`, 'pg--tk'); wireSeek(); }
    const L = $('#tkL'), on = $('[aria-current]', L); L.scrollTop = seek.trim() ? seekY : y; if (on && wide.matches && (on.offsetTop < L.scrollTop || on.offsetTop + on.offsetHeight > L.scrollTop + L.clientHeight)) L.scrollTop = on.offsetTop - L.clientHeight / 3;
    was = busy(); EV.drawTabs(); EV.bar(); if (sec) wire(x); if (bf) letterWire(); if (v) { $('#tkH').__h = head(v); $('#tkQ').__h = hints(v); } hold(x); fit();
    if (hunt) huntOn(); else if (jump && jump.x === x) showMsg(jump.i); jump = null;
  };
  wide.addEventListener('change', () => { if (EV.cur() === 'messages') VIEWS.messages(EV.args()); });

  /* новое сообщение не трогает набранное и не сдвигает того, кто читает переписку выше */
  EV.talksLive = (ids, by) => {
    if (EV.cur() !== 'messages' || !$('#tkL')) return;
    const x = key(), bf = x === BF, v = find(x), m = $('#tkM'), stay = m && !hunt && (end || (!bf && near(m)));
    seen(v);
    EV.keepFocus(() => {
      drawList(); if (!m) return;
      if (bf) { bfLive(); return; } if (!v) return; if (hunt) aim(v);
      drawHead(v); $('#tkP').innerHTML = tacked(v); $('#tkI').innerHTML = feed(v); EV.setHtml($('#tkQ'), hints(v));
      if ((v.off || dealOf(v) === 'no') === !!$('#tkF')) { $('#tkO').innerHTML = foot(v); wire(x); }
    });
    if (hunt) huntN(); else if (stay || (by && !bf)) down(); EV.drawTabs();
  };

  /* смета поменялась отсюда: обновляется то, что изменилось, страница не мигает */
  const redraw0 = EV.redraw;
  EV.redraw = (o) => { const x = key(); if (EV.cur() !== 'messages' || !$('#tkL') || (x && x !== BF && !find(x))) { redraw0(o); return; } EV.talksLive(); EV.persist(); };

  /* клавиатура телефона: диалог или поиск занимает видимую часть экрана, поле стоит над клавишами */
  const vv = window.visualViewport;
  const fit = () => {
    const d = $('#tkD') || $('.tk__l.is-seek'), kb = !!(d && vv && !wide.matches && innerHeight - vv.height > 120); html.classList.toggle('kb', kb); if (!d) return;
    d.style.top = kb ? `${vv.offsetTop}px` : ''; d.style.height = kb ? `${vv.height}px` : ''; if (kb && !hunt && d.id) down();
  };
  if (vv) ['resize', 'scroll'].forEach((e) => vv.addEventListener(e, fit));

  ACT.talk = (el) => {
    const x = el.dataset.v;
    if (x === key()) { if (at) { at = ''; drawList(); down(); rowFocus(x); } return; }
    nav(`messages/${x}`, wide.matches ? { replace: true } : {}); rowFocus(x);
  };
  const rowFocus = (x) => { const f = wide.matches && $(`.tk__r[data-v="${x}"]`); if (f) f.focus({ preventScroll: true }); };
  /* находка ведёт прямо к своему сообщению */
  ACT.talkTo = (el) => {
    const x = at = el.dataset.v, [k, i] = x.split('#');
    if (k === key()) { drawList(); if (hunt) huntOff(); showMsg(+i); } else { jump = { x: k, i: +i }; nav(`messages/${k}`, wide.matches ? { replace: true } : {}); }
    rowFocus(x);
  };
  /* сообщение встаёт в середину экрана, длинное началом, и на секунду выделяется */
  const showMsg = (i, glow = 1) => {
    const m = $('#tkM'), e = m && $(`[data-i="${i}"]`, m); if (!e) return; const H = m.clientHeight, h = e.offsetHeight, y0 = e.getBoundingClientRect().top - m.getBoundingClientRect().top;
    if (y0 < 16 || y0 + h > H - 24) { const y = m.scrollTop + y0 - (h > H - 48 ? 24 : (H - h) / 2); end = false; m.scrollTo({ top: y, behavior: EV.reduced || Math.abs(y - m.scrollTop) > H * 1.5 ? 'auto' : 'smooth' }); }
    if (!glow) return; const off = () => { lit = -1; $$('.tm.is-lit', $('#tkI')).forEach((z) => z.classList.remove('is-lit')); }; clearTimeout(litT); off(); lit = i; e.classList.add('is-lit'); litT = setTimeout(() => { if ($('#tkI')) off(); else lit = -1; }, 1500);
  };
  ACT.talkAsk = (el) => send(el.dataset.v);
  /* написать любому подрядчику, в том числе тому, кого нет в смете */
  EV.openTalk = (x) => { if (EV.talkCard(x) || talkOf(x).msgs.length) nav(`messages/${x}`); };
  ACT.openTalk = (el) => EV.openTalk(el.dataset.v);

  /* ---------------- вложения: фото уменьшаем, чтобы переписка пережила перезагрузку ---------------- */
  const small = EV.smallPhoto = (f, max = 720) => new Promise((ok) => { const i = new Image(), u = URL.createObjectURL(f), end = (r) => { URL.revokeObjectURL(u); ok(r); }; i.onload = () => { const k = Math.min(1, max / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); end(c.toDataURL('image/jpeg', .7)); }; i.onerror = () => end(''); i.src = u; });
  const size = (n) => (n < 1048576 ? `${Math.max(1, Math.round(n / 1024))}${NB}КБ` : `${(n / 1048576).toFixed(1).replace('.', ',')}${NB}МБ`);
  ACT.talkClip = () => { const f = $('#tkFile'); if (f) f.click(); };
  const files = EV.sendFiles = async (x, L) => {
    const v = room(x); if (!v || v.off || !L.length) return;
    const ph = (await Promise.all(L.filter((f) => /^image\//.test(f.type)).slice(0, 4).map(async (f) => [await small(f), f.name]))).filter((p) => p[0]);
    if (ph.length) EV.post(x, v.id, 'me', '', { ph: ph.map((p) => p[0]), pn: ph.map((p) => p[1]) });
    L.filter((f) => !/^image\//.test(f.type)).slice(0, 4).forEach((f) => EV.post(x, v.id, 'me', '', { file: { n: f.name, s: size(f.size) } }));
    const got = solo(v) ? gv(v, ['олучил', 'олучила', 'олучили', 'олучили']) : 'олучили', on = v.k.msgs.some((m) => m.w === 'them' && / ?[Пп]олучил/.test(m.t || ''));
    EV.reply(x, v.id, on ? `Это тоже п${got}.` : `П${got}, спасибо. ${solo(v) ? 'Посмотрю и отвечу' : 'Посмотрим и ответим'} сегодня.`);
    EV.talksLive(); down(); EV.persist();
  };

  /* ---------------- что отвечают ---------------- */
  const condOf = (x, re) => { const c = (x.conds || []).find(([k]) => re.test(k)); return c ? c[1] : ''; };
  const and = (L) => (L.length > 1 ? `${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : L[0] || '');
  /* одно сообщение часто уходит сразу всем, поэтому слова у каждого свои */
  const turn = (v, L) => { const i = Math.max(0, EV.vendors().findIndex((y) => y.id === v.id)) % L.length; return [...L.slice(i), ...L.slice(0, i)]; }, nth = (v, L) => turn(v, L)[0];
  const hour = (v) => (new Date().getHours() < 17 ? `сегодня в ${nth(v, ['18:00', '18:30', '19:00'])}` : `завтра в ${nth(v, ['12:00', '14:00', '16:00'])}`);
  const till = (v) => nth(v, new Date().getHours() < 17 ? ['сегодня до 18:00', 'сегодня вечером', 'завтра до обеда'] : ['завтра до обеда', 'завтра днём', 'завтра до 18:00']);
  const deed = (v) => {
    const s = solo(v), n = (a, b) => (s ? a : b), w = till(v), E = 'Подписать можно электронно.';
    if (!dealOf(v) && !S.past && v.id !== 'agency' && !chosen(v)) return nth(v, [`Договор ${n('пришлю', 'пришлём')} сразу, как выберете ${n('меня', 'нас')}. ${E}`, `Как только выберете ${n('меня', 'нас')}, ${n('пришлю', 'пришлём')} договор. ${E}`, `${n('Пришлю', 'Пришлём')}, как только решите, что работаем вместе. ${E}`]);
    return { venue: `Договор аренды пришлём ${w}. ${E}`, catering: `Пришлём ${w} вместе с меню, чтобы подписать всё сразу.`, host: `Хорошо, договор будет у вас ${w}. ${E}`, photo: `Да, ${n('пришлю', 'пришлём')} ${w}. Сроки и состав съёмки там же.`, video: `Готовим, отправим ${w}. ${E}`, music: `Договор ${n('пришлю', 'пришлём')} ${w}, к нему список техники для площадки.`, coord: `Договор короткий, две страницы. ${n('Пришлю', 'Пришлём')} ${w}.`, decor: `Пришлём ${w}, к договору приложим список всего, что привезём.`, tech: `Договор и список оборудования пришлём ${w}.` }[v.id] || `Договор пришлём ${w}, в нём весь состав работ. ${E}`;
  };
  /* что входит в цену и за что доплачивают */
  const incl = (v) => {
    const id = v.id, x = objOf(v.key), w = cap(what(v)), b = S.brief;
    if (id === 'venue') {
      const park = condOf(x, /Парковка/), al = condOf(x, /алкоголь/).replace(/^пробковый /, ''), e = extra(v, x), fed = e && EV.feeds(), fee = EV.foodOf(x).fee;
      return [`${cap([rent(x), e].filter(Boolean).join(' и '))}${fed ? `: меню, ${served()}` : ''}.`, /^на \d/.test(park) ? `Парковка ${park}.` : '', /^сбор/.test(al) ? `Отдельно пробковый ${al}.` : /без|^можно/.test(al) ? 'За свой алкоголь доплаты нет.' : /нельзя/.test(al) ? 'Свой алкоголь привозить нельзя.' : '', fee && (!e || fed) ? `За ${EV.have().includes('catering') ? 'ваш' : 'другой'} кейтеринг сбор ${money(fee)} с гостя.` : ''].filter(Boolean).join(' ');
    }
    if (id === 'catering') { const L = x.packs || [], p = L.find((y) => low(b.format || 'Банкет').split(' ')[0].slice(0, 5) === low(y.name).slice(0, 5)) || L[0], n = p ? p.note.replace(/,\s[\d\s]+г на гостя/, '').replace(/ \+ /g, ', ') : 'меню'; return `Меню ${money(EV.perGuest(x))} на гостя${p ? `: ${n}` : ''}. ${cap(served())} уже в сумме. Выезд ${EV.trip(x)}.`; }
    if (id === 'host') return `${w}. Сценарий и подготовка входят${/без DJ/.test(w) ? ', DJ могу посоветовать' : ''}.`;
    if (id === 'photo') return `${w}. Обработка${/альбом/.test(EV.readyAt(id, x.id)) ? ' и альбом входят' : ' входит'}.`;
    if (id === 'video') return `${w}. Монтаж и музыка входят.`;
    if (id === 'music') return `${w}. ${/пульт|DJ/.test(`${w}${v.name}`) ? 'Пульт свой, звук возьмём у площадки или проката' : 'Инструменты и микрофоны свои'}.`;
    if (id === 'coord') return `Тайминг, созвоны с подрядчиками и ${low(w)}.`;
    if (id === 'decor') return `${w}. Эскиз, доставка и монтаж входят в сумму.`;
    if (id === 'tech') { const c = EV.kitOf(x); return `${cap(c.items.map(([t]) => low(t)).join(', '))}. Доставка и ${low(c.man)} уже в сумме.`; }
    if (id === 'agency') return `${/^всё/.test(x.takes[0]) ? 'Берём всё под ключ, подрядчиков приводим своих' : `Берём ${and(x.takes)}. Подрядчиков из вашей сметы можем оставить`}.`;
    return `${w}.`;
  };
  /* ---------------- свободна ли дата: своя, другая, месяц, сезон ----------------
     av: что стало известно о датах проекта (free или busy), af: какие именно дни. Пришёл ответ, и то же самое стоит на карточке */
  /* место в своём ряду: соседи отвечают разными словами и называют разные дни */
  const ix = (v) => { const [k, i] = v.key.split('/'), L = !i ? [] : k === 'agency' ? EV.agencyList() : EV.poolOf(k); return Math.max(0, L.findIndex((y) => y.id === i)); };
  const isoOf = (d) => EV.iso(d.getFullYear(), d.getMonth(), d.getDate()), yourW = () => `${{ f: 'вашу', m: 'ваш' }[P().w.g] || 'ваше'} ${P().w.acc || P().w.nom}`;
  const spanOf = (q) => (q.dateMode === 'month' ? [[q.year, q.month]] : q.dateMode === 'season' ? EV.SEAS[q.season].m.map((m) => [q.season === 'winter' && m === 11 ? q.year - 1 : q.year, m]) : []);
  /* год не назвали: речь о том, что ближе к датам проекта */
  const askedOf = (text) => {
    const b = S.brief, g = EV.got(text); if (!g.dateMode || g.dateMode === 'none') return b; if (!b.dateMode || b.dateMode === 'none' || /20\d\d/.test(text)) return g;
    const mid = (q) => { const Z = spanOf(q), [y, m] = Z[Z.length >> 1] || []; return +(q.dateMode === 'date' ? new Date(`${q.date}T00:00`) : new Date(y, m, 15)); }, far = (q) => Math.abs(mid(q) - mid(b));
    return [0, 1, 2].map((j) => (g.dateMode === 'date' ? { ...g, date: `${+g.date.slice(0, 4) + j}${g.date.slice(4)}` } : { ...g, year: g.year + j })).sort((c, e) => far(c) - far(e))[0];
  };
  /* свободные дни месяца, выходные вперёд: не раньше чем через две недели, веранда и сад только в свой сезон */
  const freeIn = (v, y, m, c = 31) => {
    const [k, i] = v.key.split('/'), from = new Date(EV.T); from.setDate(from.getDate() + 14); if (k === 'venue' && !EV.inSeason(objOf(v.key), { dateMode: 'month', year: y, month: m })) return [];
    const L = EV.bestDays(i || k, y, m, 31).filter((d) => new Date(y, m, d) >= from && spoke(v.key, EV.iso(y, m, d)) !== 'busy'); return (L.length ? EV.bestDays(L, y, m, c) : []).map((d) => new Date(y, m, d));
  };
  /* два-три дня из периода: первый почти у всех общий, остальные у каждого свои */
  const daysIn = (v, q) => {
    const M = spanOf(q).map(([y, m]) => freeIn(v, y, m, 4)).filter((L) => L.length), i = ix(v); if (!M.length) return [];
    if (M.length < 2) { const [a, ...R] = M[0]; if (R.length > 2) R.splice(i % R.length, 1); return [a, ...R.slice(0, 2)]; }
    return M.slice(0, 3).map((L, j) => (j ? L[(i + j) % L.length] : L[0]));
  };
  /* свободные выходные рядом с занятым днём; q: не выходя за период проекта */
  const nearTo = (v, D, q) => [-1, 0, 1].flatMap((j) => { const a = new Date(D.getFullYear(), D.getMonth() + j, 1), y = a.getFullYear(), m = a.getMonth(); return !q || spanOf(q).some(([c, e]) => c === y && e === m) ? freeIn(v, y, m) : []; }).filter((d) => +d !== +D).sort((a, b) => Math.abs(a - D) - Math.abs(b - D) || a - b).slice(0, 2).sort((a, b) => a - b);
  /* период занят целиком: последний свободный день до него и первый после */
  const beside = (v, q) => { const Z = spanOf(q), at = ([y, m], j) => { const a = new Date(y, m + j, 1); return freeIn(v, a.getFullYear(), a.getMonth()); }; return [at(Z[0], -1).pop(), at(Z[Z.length - 1], 1)[0]].filter(Boolean); };
  const soonest = (v, skip = []) => { let L = []; for (let j = 0; j < 12 && L.length < 3; j += 1) { const a = new Date(EV.T.getFullYear(), EV.T.getMonth() + j, 1); L = [...L, ...freeIn(v, a.getFullYear(), a.getMonth(), 6).filter((d) => !skip.includes(isoOf(d))).slice(0, L.length ? 1 : 2)]; } return L.slice(0, 3); };
  const dateAns = (v, text) => { const a = dateSay(v, text), t = norm(text); return /занят/.test(t) && !/не занят/.test(t) ? { ...a, t: a.t.replace(/^Да, /, 'Нет, ') } : a; };
  const dateSay = (v, text) => {
    const id = v.id, x = objOf(v.key), b = S.brief, q = askedOf(text), s = solo(v), n = (y, z) => (s ? y : z), me = (L) => (s ? gv(v, L) : L[3]), say = (L) => L[ix(v) % L.length], ag = id === 'agency', venue = id === 'venue', card = v.key.includes('/'), st = dealOf(v), sure = st === 'ok' || holds(v);
    const A = card ? EV.avail(v.key) : {}, ok = !card || ag || S.past || sure || A.st === 'free' || (A.st !== 'busy' && EV.dayOk(v.key)), sv = me(['свободен', 'свободна', 'свободны', 'свободны']), us = n('меня', 'нас'), chk = me(['Проверил', 'Проверила', 'Проверили', 'Проверили']), can = n('Могу', 'Можем');
    const both = EV.daysTxt, or = (D) => both(D).replace(`${NB}и${NB}`, ` или${NB}`), near = (D) => `${D.length > 1 ? 'Ближайшие свободные дни' : 'Ближайший свободный день'}: ${both(D)}.`, yes = ag && /возьм|бер[её]т|под\s?ключ|организ/i.test(text), WHAT = ['Что уже готово, а что нужно найти?', 'Что вы уже нашли сами, а что искать нам?', 'Пришлите, что уже подобрали, и созвонимся.'];
    /* «когда свободны» и «какие дни есть» ждут дней, а не «да» или «нет». said: об этих же датах он уже отвечал */
    const Q = norm(text), which = /когда[^.?!]*свобод|(?:как(?:ие|ой)|ближайш[а-я]*|друг(?:ие|ой)) (?:[а-я]+ ){0,3}(?:дни|день|дат[аы])/.test(Q), said = card && (b.dateMode === 'date' ? !!spoke(v.key, b.date) : themOf(v.key).some((c) => c.av && (c.dk || c.dq) === EV.dayKey()));
    if (!q.dateMode || q.dateMode === 'none') {
      const more = said && /еще|друг|кроме/.test(Q), D = soonest(v, more ? A.f : []), f = D.map(isoOf);
      if (said && !yes && D.length) return more ? { t: `Ещё ${sv} ${both(D)}.`, f } : { t: near(D), f, av: 'free', af: f };
      return { t: yes ? `${say(['Да, возьмёмся', 'С удовольствием возьмёмся', 'Да, берёмся'])}. ${near(D)} ${say(WHAT)}` : say([`${near(D)} Думаете о другом месяце, напишите, ${n('посмотрю', 'посмотрим')}.`, `Сейчас ${sv} ${both(D)}. А какой месяц вам ближе?`, `${can} уже ${or(D)}. Если нужно позже, назовите месяц.`, `${chk} календарь: ${sv} ${both(D)}. Какой месяц вы рассматриваете?`]), f, av: 'free', af: f };
    }
    if (q.dateMode !== 'date') {
      const Z = { ...b, ...q }, at = EV.whenPrep(Z), At = cap(at), sea = q.dateMode === 'season', mine = (d) => b.dateMode === 'date' && isoOf(d) === b.date, same = !b.dateMode || b.dateMode === 'none' || (b.dateMode !== 'date' && spanOf(q).every(([y, m]) => spanOf(b).some(([c, e]) => c === y && e === m)));
      const rep = same && said && spanOf(q).length === spanOf(b).length, D = same && !ok ? [] : daysIn(v, q).filter((d) => ok || !mine(d)), f = D.map(isoOf), L = both(D);
      if (!D.length) {
        const N = beside(v, q), closed = venue && !EV.inSeason(x, Z);
        if (rep && !closed) return { t: which && N.length ? near(N) : `К сожалению, ${at} по-прежнему всё занято.`, av: 'busy', nd: N.map(isoOf) };
        return { t: closed ? `${At} мы закрыты, работаем ${EV.seasonTxt(x)}.${N.length ? ` ${near(N)}` : ''}` : N.length ? say([`К сожалению, ${at} всё уже занято. ${near(N)}`, `К сожалению, ${at} свободных дней уже нет. Есть ${both(N)}, если дату можно сдвинуть.`, `${At} у ${us} уже всё занято. ${can} предложить ${or(N)}.`]) : say([`К сожалению, ${at} всё уже занято. Пусть всё пройдёт отлично!`, `К сожалению, ${at} свободных дней уже нет. Хорошего вам праздника!`]), nd: N.map(isoOf), ...(same ? { av: 'busy' } : {}) };
      }
      if (rep && !yes) {
        const M = spanOf(q), E = /еще|друг|кроме/.test(Q) ? M.flatMap(([y, m]) => freeIn(v, y, m, 6).filter((d) => !(A.f || []).includes(isoOf(d))).slice(0, M.length > 1 ? 1 : 3)) : [];
        return E.length ? { t: `Ещё ${sv} ${both(E)}.`, f: E.map(isoOf) } : { t: `По-прежнему ${D.length > 1 ? sv : 'один день,'} ${L}.`, f, av: 'free', af: f };
      }
      const t = yes ? `${say([`Да, возьмёмся. ${sea ? `${At} свободны` : 'Свободны'} ${L}.`, `С удовольствием возьмёмся. Можем ${or(D)}.`, `Да, берёмся. ${sea ? `${At} свободны` : 'Свободны'} ${L}.`])} ${say(WHAT)}`
        : D.length < 2 ? `${sea ? `${At} остался` : 'Остался'} один день, ${L}. Придержать его?`
          : say([`${sea ? `${At}${venue ? ' у нас' : ''} ${sv}` : cap(sv)} ${L}. Какой день вам ближе?`, `Да, есть свободные дни: ${L}. Напишите, какой вам подходит.`, `${can} ${or(D)}. Если дата уже есть, назовите, ${n('проверю', 'проверим')}.`, `${chk} календарь: ${sv} ${L}. Какой день удобнее?`, venue ? `Свободны ${L}. Захотите посмотреть площадку, напишите.` : `${sea ? `${At} у ${us} есть` : `У ${us} есть`} ${L}. Придержать какой-то из них?`]);
      return { t, f, ...(same ? { av: 'free', af: f } : D.some(mine) ? { av: 'free' } : {}) };
    }
    const mine = b.dateMode === 'date' && q.date === b.date, day = new Date(`${q.date}T00:00`), y = day.getFullYear(), m = day.getMonth(), D8 = EV.dayShort(day), f = q.date, free = !b.dateMode || b.dateMode === 'none', inn = free || spanOf(b).some(([c, e]) => c === y && e === m), one = { dateMode: 'month', year: y, month: m };
    if (mine && sure) return { t: `Да, ${D8} за вами.` };
    if (venue && !EV.inSeason(x, one)) return { t: `${D8} мы закрыты, работаем ${EV.seasonTxt(x)}.`, ...(mine ? { av: 'busy' } : { no: f }) };
    /* спросили, какие дни есть: называем соседние. Спросили о том же ещё раз: отвечаем коротко */
    const N1 = mine && which && (ok || said || /занят/.test(Q)) ? nearTo(v, day) : [];
    if (N1.length) return { t: ok ? `${D8} у ${us} свободно. Рядом ${N1.length > 1 ? 'свободны' : 'свободно'} ещё ${both(N1)}.` : near(N1), nd: N1.map(isoOf), av: ok ? 'free' : 'busy' };
    const was = mine ? '' : spoke(v.key, f), no = mine ? !ok : was === 'busy';
    if (mine ? said : no) return { t: no ? `К сожалению, ${D8} по-прежнему ${venue ? 'занято' : me(['занят', 'занята', 'заняты', 'заняты'])}.` : `Да, ${D8} по-прежнему ${venue ? 'свободно' : sv}.`, ...(mine ? { av: ok ? 'free' : 'busy' } : { no: f }) };
    /* занят весь период: отдельный день в нём тоже занят */
    if (inn && !ok) return dateSay(v, '');
    if (mine ? no : was !== 'free' && (venue ? EV.withBrief({ ...b, dateMode: 'date', date: f, year: y, month: m, season: null }, () => EV.busyOnDate(x)) : !['tech', 'agency'].includes(id) && !EV.isFree(v.key.split('/')[1], y, m, day.getDate()))) {
      const N0 = nearTo(v, day, inn && !free ? b : 0), N = N0.length || !inn || free ? N0 : daysIn(v, b), more = N.length > 1 ? 'свободны' : 'свободно';
      return { t: !N.length ? say(venue ? [`К сожалению, ${D8} уже занято. Пусть всё пройдёт отлично!`, `Увы, ${D8} площадка уже занята. Хорошего вам праздника!`] : [`К сожалению, ${D8} уже ${me(['занят', 'занята', 'заняты', 'заняты'])}. Пусть всё пройдёт отлично!`, `Увы, ${D8} у ${us} уже занято. Хорошего вам праздника!`])
        : say(venue ? [`К сожалению, ${D8} уже занято. Рядом ${more} ${both(N)}.`, `Увы, ${D8} площадка уже занята. ${near(N)}`, `На ${D8} нас уже забронировали. Если дату можно сдвинуть, ${more} ${both(N)}.`, `Спасибо, что написали. ${D8} у нас уже другое мероприятие, а ${both(N)} ${more}.`]
          : [`К сожалению, ${D8} ${n('я', 'мы')} уже ${me(['занят', 'занята', 'заняты', 'заняты'])}. ${cap(sv)} ${both(N)}, если дату можно сдвинуть.`, `Увы, ${D8} у ${us} уже занято. ${near(N)}`, `На ${D8} у ${us} уже есть заказ. ${can} ${or(N)}.`, `Спасибо, что написали. ${D8} у ${us} уже другое мероприятие, а ${both(N)} ${sv}.`]),
      nd: N.map(isoOf), ...(mine ? { av: 'busy' } : { no: f, ...(inn ? { av: 'free', af: N.map(isoOf) } : {}) }) };
    }
    const know = mine ? { av: 'free' } : inn ? { av: 'free', af: [f] } : {};
    if (venue && x.cap < b.guests) return { t: `${D8} свободно, но ${EV.guestsTxt(b.guests)} у нас не поместятся: принимаем до ${x.cap}.`, f, ...know };
    if (!mine && b.dateMode !== 'date') return { t: talkOf(v.key).msgs.some((c) => c.w === 'them' && /эту дату|определитесь с датой/.test(c.t || '')) ? `Да, ${D8} тоже ${venue ? 'свободно' : sv}.` : say([`Да, ${D8} ${venue ? 'свободно' : sv}. Поставьте эту дату, чтобы её увидели все.`, `Да, ${D8} ${low(can)}. Выберите эту дату, и ${n('закреплю', 'закрепим')} за вами.`, `Хорошо, ${D8} ${n('придержу', 'придержим')}. ${n('Жду', 'Ждём')}, когда определитесь с датой.`]), f, ...know };
    if (!mine) return { t: st === 'ok' ? say([`${D8} тоже ${venue ? 'свободно' : sv}. Поменяйте дату, и ${n('подтвержу', 'подтвердим')}.`, `Да, ${D8} ${low(can)}. Как смените дату, ${n('закреплю', 'закрепим')} за вами.`, `${D8} подходит. ${n('Жду', 'Ждём')} новую дату.`]) : venue ? `Да, ${D8} свободно.` : say([`Да, ${D8} ${sv}.`, `Да, ${D8} ${low(can)}, день свободен.`, `${D8} подходит, у ${us} этот день свободен.`]), f };
    /* дату сменили, и он снова свободен: знакомиться второй раз незачем */
    if (talkOf(v.key).msgs.some((c) => c.av === 'free' && c.dk !== EV.dayKey())) return { t: say([`Да, ${D8} тоже ${venue ? 'свободно' : sv}.`, `${chk}: ${D8} тоже ${venue ? 'свободно' : sv}.`, `Да, ${D8} подходит, день свободен.`]), f, av: 'free' };
    /* свой день свободен: у каждой роли своё продолжение */
    const W = yourW(), R = {
      venue: [`Да, ${D8} свободно. Будем рады вас принять!`, `Да, ${D8} у нас свободно. Приезжайте посмотреть, всё покажем.`, `Проверили: ${D8} свободно. Будем рады вас видеть.`, `Да, этот день свободен. С удовольствием примем ${W}.`, `${D8} свободно. Захотите посмотреть площадку, напишите, когда удобно.`, `Да, свободно. Ждём вас ${D8}!`, `Да, ${D8} свободны. Расскажите, каким представляете вечер.`],
      catering: [`Да, ${D8} свободны. Команду на ${onG()} соберём.`, `Да, ${D8} можем. Приходите на дегустацию, выберем меню вместе.`, `${D8} у нас свободно. Какую кухню любят ваши гости?`, 'Да, этот день свободен. Если у кого-то из гостей аллергия, напишите, учтём в меню.', `Да, ${D8} работаем. С удовольствием приготовим для вас.`],
      host: [`Да, ${D8} ${sv}. С радостью ${n('проведу', 'проведём')} ${W}.`, `Да, в этот день ${sv}. Расскажете немного о гостях?`, `${D8} ${sv}. Давайте созвонимся и познакомимся.`, `${chk} календарь: ${D8} ${sv}. Какой вечер вам хочется, спокойный или шумный?`],
      photo: [`Да, ${D8} ${sv}. Расскажите, что хочется снять в первую очередь.`, `Да, день свободен. С удовольствием ${n('сниму', 'снимем')} ${W}.`, `Да, ${D8} ${low(can)}. Заранее ${n('приеду', 'приедем')} на площадку и ${n('посмотрю', 'посмотрим')} свет.`, `${D8} ${sv}. ${P().wed ? 'Во сколько начинаются сборы?' : 'Во сколько начинаете?'}`],
      video: [`Да, ${D8} ${sv}. С радостью ${n('сниму', 'снимем')} ${W}.`, 'Да, этот день свободен. Пришлите ролик, который вам нравится, снимем в таком же настроении.', `Да, ${D8} ${low(can)}. Расскажите, как пройдёт день, подумаем над съёмкой.`, `${chk}, ${D8} у ${us} свободно. Будем рады поработать с вами.`],
      music: [`Да, ${D8} ${sv}. Программу ${n('подберу', 'подберём')} под ваш вечер.`, `Да, ${D8} ${low(can)}. Какую музыку вы любите?`, `Да, ${D8} ${sv}. Пришлите несколько любимых песен, ${n('пойму', 'поймём')} ваш вкус.`, `Да, этот день свободен. С радостью ${n('сыграю', 'сыграем')} у вас.`],
      decor: [`Да, ${D8} берём. Пришлите фото того, что вам нравится.`, `Да, ${D8} свободны. Какие цвета вам близки?`, `${D8} можем. Покажите площадку, подумаем над оформлением.`, `Да, день свободен. С радостью оформим ${W}.`],
      coord: [`Да, ${D8} ${sv}. Весь день буду с вами на площадке.`, `Да, ${sv}. ${D8} всё возьму на себя, вам останется отдыхать.`, `${D8} могу. Расскажите, что уже готово.`],
      tech: [`Да, комплект на ${D8} есть. Приедем ${condOf(x, /Монтаж/)} и всё настроим.`, `Да, ${D8} свободны. Техника на ${onG()} есть.`, `${D8} можем. Напишите, что за площадка, подберём звук под зал.`, `Да, на ${D8} всё есть. Привезём, подключим и заберём.`],
      agency: yes ? [`Да, возьмёмся. ${D8} свободны, расскажите, что уже готово, а что нужно найти.`, `Да, ${D8} свободны и берёмся. Что вы уже нашли сами, а что искать нам?`, `Возьмёмся с удовольствием, ${D8} у нас свободно. Пришлите, что уже подобрали, и созвонимся.`] : [`Да, ${D8} свободны. Расскажите, что уже готово, а что нужно найти.`, `Да, ${D8} можем. Что вы уже нашли сами, а что искать нам?`, `${D8} у нас свободно. Пришлите, что уже подобрали, и созвонимся.`],
    }[id] || [`Да, ${D8} ${sv}.`], t = say(R);
    return { t, f, ...know, ...(/^(?!.*Захотите).*(?:Приезжайте посмотреть|Приходите на|созвонимся и)/.test(t) ? { b: 'visit' } : {}) };
  };
  /* чем кормит площадка и можно ли пригласить других */
  const eats = (x) => {
    const f = EV.foodOf(x), fee = f.fee ? `сбор ${money(f.fee)} с гостя` : 'без сбора';
    if (f.kind === 'none') return `${EV.have().includes('catering') ? 'Ваш кейтеринг можно' : 'Кейтеринг можно пригласить любой'}, ${fee}. Место для кухни есть.`;
    return `Готовим сами, меню ${money(f.per)} на гостя. ${f.kind === 'only' ? 'Другой кейтеринг пригласить нельзя.' : `Можно пригласить и другой кейтеринг, ${fee}.`}`;
  };
  /* сколько человек приедет, цена лишнего часа, со скольки площадка пускает подрядчиков */
  const crew = (v) => ({ host: /двое/i.test(what(v)) ? 2 : 1, photo: /два фотографа/i.test(what(v)) ? 2 : 1, video: v.id === 'video' && !/один оператор/i.test(EV.mLine(objOf(v.key)) || '') ? 2 : 1, music: { дуэт: 2, трио: 3, квартет: 4, группа: 5 }[(/дуэт|трио|квартет|группа/.exec(v.name) || [])[0]] || 1, coord: 2, tech: v.id === 'tech' && objOf(v.key).kit.stay }[v.id] || 0);
  const perHour = (sum, h) => money(Math.round(sum / h / 1000) * 1000), opens = (x) => (/с (\d\d?:\d\d)/.exec(condOf(x, /Монтаж/)) || [])[1] || EV.tm.early();
  const BOOK = /(?:^|[^а-я])(?:вас (?:и |точно |все.?таки )?(?:выбра|выбира|берем|беру|брониру)|(?:выбрал[аи]?|выбира[а-я]+|берем|беру|брониру[а-я]+) (?:именно )?вас)|(?:как|хотим|хочу|хотели|можно|готовы|давайте) (?:[а-я]+ ){0,2}(?:заброниров|брониров)|(?:думаем|хотим|хотели|хочу|решили|планируем|готовы) (?:[а-я]+ ){0,2}(?:вас (?:пригласить|позвать|взять|выбрать|нанять)|(?:пригласить|позвать|взять|выбрать|нанять) (?:именно )?вас)|заброниру|закреп[а-я]* (?:за нами|за мной|дату|день|вас|бронь)|вы нам (?:(?:очень|полностью|точно|все|больше всех) )?(?:подходите|понравились)|что дальше|дальше что|(?:какие|какой) (?:следующ|дальнейш)|(?:^|[^а-я])(?:мы|я) соглас/;
  /* согласие одним словом: «берём», «подходит», «мы за» */
  const GO = /^(?:(?:да|ну|хорошо|отлично|супер|спасибо|тогда|все|вы|мы|я|нам|нас|это|вполне|полностью)[\s,.!]+)*(?:бронируем|бронирую|берем|беру|оформляем|соглас(?:ны|ен|на)|подходит|подходите|устраивает|(?:мы|я) за|по рукам|идет|(?:давайте|будем|готовы) работать(?: вместе| с вами)?)[.!)… ]*$/;
  const THINK = /(?:^|[^а-я])(?:подумаем|подумаю|посоветуемся|посоветуюсь|посовещаемся|(?:еще|пока) (?:думаем|думаю|решаем|выбираем|сравниваем))(?:[^а-я]|$)|(?:^|[^а-я])(?:думаем|думаю|решаем|выбираем|сравниваем)(?: еще| пока)?[.!… ]*$|(?:еще|пока) не (?:выбра|реши|определ)|решили (?:пока )?(?:подождать|повременить|подумать)|не (?:решили|выбрали|определились)|(?:выбираем|выбираю|думаем|сомневаемся) между|не знаю,? (?:выбер|возьм|подойд)|(?:напишем|ответим|вернемся|решим) (?:[а-я]+ )?(?:позже|потом|завтра|вечером)|(?:нужно|надо|хотим|хочу|дайте|хотелось бы) (?:[а-я]+ ){0,2}(?:подумать|посоветоваться|сравнить|обсудить (?:дома|с мужем|с женой|с родител[а-я]+|вдвоем))/;
  const NOPE = /(?:выбрали|выбираем|выберем|нашли|взяли|берем|остановились на) (?:[а-я]+ )?(?:друг(?:ого|ую|ой|их|ом)(?! (?:дат|ден|дня|врем|песн|цвет|меню|пакет|програм|сезон|месяц|числ))(?:[^а-я]|$))|договорились с (?:[а-я]+ )?друг(?:им|ой|ими)(?:[^а-я]|$)|(?:решили|хотим|думаем|планируем) (?:взять|выбрать|пригласить|позвать) друг(?:ого|ую|их)(?:[^а-я]|$)|(?:^|[^а-я])(?:вы|это|нам) (?:[а-я]+ ){0,2}не подход(?:ит|ите)|отказываемся|отказаться от вас|вынуждены отказать|не будем (?:вас )?(?:брать|заказывать|бронировать)/;
  const HIGH = /(?:не подход|не устраив|высок|сниз|снизьте)[а-я]* (?:[а-я]+ )?(?:цен|стоим|сумм)|(?:цен|стоим|сумм)[а-я]* (?:[а-я]+ ){0,2}(?:не подход|не устраив|высок|великоват)/;
  const OVER = /задерж|затян|продл|дольше|(?:лишн[а-я]*|дополнительн[а-я]*|сверхурочн[а-я]*|еще(?: один)?) час/, FEED = /^(?!.*у вас).*(?:(?:корм|накорм|покорм)[а-я]* (?:[а-я]+ )?вас|вас (?:[а-я]+ ){0,2}(?:корм|накорм|покорм)|вам (?:нужн[а-я]+|понадобится) (?:[а-я]+ )?(?:обед|ужин|еда|горячее))/;
  /* вопросы, которые задают всем: что дальше, когда приедете, а если задержимся, кормить ли, что нужно от нас */
  const usual = (v, text, t) => {
    const id = v.id, s = solo(v), n = (a, b) => (s ? a : b), is = (re) => re.test(t), wed = P().wed, b = S.brief, d = dealOf(v), g = EV.got(text), k = crew(v), h = +(/(\d+)\s*ч/.exec(what(v)) || [])[1];
    if (is(NOPE) && !is(/\?|(?:^|[^а-я])дат[ауеы](?:[^а-я]|$)|день|врем|меню|цвет|песн|пакет|программ|(?:^|[^а-я])цен[аыу]|стоимост|сумм/) && (!g.dateMode || g.dateMode === 'none')) return nth(v, ['Понимаю, спасибо, что написали. Хорошего вам праздника!', 'Спасибо, что предупредили. Если планы изменятся, пишите.', `Жаль, но понимаю. Передумаете, ${n('буду рад' + gv(v, ['', 'а', 'ы', 'ы']), 'будем рады')}.`]);
    /* выбирает человек сам, кнопкой */
    if ((is(BOOK) || (is(GO) && (is(/бронир|бер[еу]|оформл|работать/) || !/набер|созвон|удобн|врем/.test((talkOf(v.key).msgs.filter((m) => m.w === 'them').pop() || {}).t || '')))) && !S.past && d !== 'ask' && !is(/дорог|дешевл|скидк/) && (!g.dateMode || g.dateMode === 'none' || g.date === b.date)) {
      if (id === 'agency') return 'Отлично! Давайте созвонимся и обсудим договор. Когда вам удобно?';
      if (d || chosen(v)) return `${b.dateMode === 'date' ? `${cap(EV.whenPrep())} за вами. ` : ''}Договор ${n('пришлю', 'пришлём')} ${till(v)}, подписать можно электронно.`;
      if (canPick(v)) return b.dateMode === 'date' ? `Спасибо! Нажмите «Выбрать», и ${EV.whenPrep()} за вами. Следом ${n('пришлю', 'пришлём')} договор.` : `Спасибо! Нажмите «Выбрать» и назовите точную дату, ${n('закреплю', 'закрепим')} её за вами.`;
    }
    if (id !== 'venue' && is(/(?:приед|съезд|посмотр|побыва)[а-я]* (?:[а-я]+ ){0,3}(?:площадк|зал(?:[^а-я]|$))/)) return `${n('Приеду', 'Приедем')} за две недели, ${n('посмотрю', 'посмотрим')} зал и всё ${n('согласую', 'согласуем')} с площадкой.`;
    if (is(THINK) && !is(/\?/)) return nth(v, ['Конечно, решайте спокойно. Появятся вопросы, пишите.', `Хорошо, не торопитесь. Если что-то нужно уточнить, ${n('отвечу', 'ответим')} здесь.`, 'Понимаю, выбор непростой. Спрашивайте всё, что важно.']);
    if (is(/(?:во сколько|когда|за сколько|к какому времени)(?: [а-я]+){0,3} (?:приед|приез|прибуд|подъед|на месте)/) && !is(/посмотр|встрет|познаком/)) return { venue: `Мы на месте с самого утра, подрядчиков пускаем с ${opens(objOf(v.key))}.`, host: `${n('Приеду', 'Приедем')} за час до гостей: ${n('проверю звук и пройдусь', 'проверим звук и пройдёмся')} по программе.`, photo: wed ? `${n('Приеду', 'Приедем')} к началу сборов, точное время ${n('напишу', 'напишем')} за неделю.` : `${n('Приеду', 'Приедем')} за полчаса до гостей, чтобы посмотреть свет.`, video: wed ? 'Приедем к началу сборов, вместе с фотографом.' : 'Приедем за час до гостей: поставим камеры и свет.', music: `${n('Приеду', 'Приедем')} за два часа до гостей: ${n('поставлю и проверю', 'поставим и проверим')} звук.`, catering: 'Приедем за три часа до гостей: накроем столы и подготовим кухню.', agency: 'В день мероприятия мы на площадке с самого утра и до конца.' }[id] || '';
    if (!is(/сто[ия]т|стоить|стоимост|обойд|почем|(?:^|[^а-я])цен[ауы]|(?:следующ|втор|друг)[а-я]+ день/) && is(/(?:сколько|несколько|друг[а-я]+|еще)(?: [а-я]+){0,4} (?:мероприят|свад|праздник|заказ|проект|съем|банкет)[а-я]*(?: [а-я]+){0,5} (?:день|дня|вечер)|в (?:этот|тот|один|наш) (?:же )?день(?: [а-я]+){0,4} (?:мероприят|свад|праздник|заказ|проект|съем|банкет)|мы (?:у вас )?(?:[а-я]+ )?(?:одни|единственные)|одн[ауо] (?:[а-я]+ )?(?:мероприят|свад|праздник|заказ|съем)[а-я]* в день|кроме нас/)) return id === 'venue' ? `Только ${/свад|съем/.test(t) ? 'ваша' : 'ваше'}, весь день площадка в вашем распоряжении.` : s ? `Только ${/свад|съем/.test(t) ? 'ваша' : 'ваше'}, больше одного мероприятия в день не беру.` : 'На вас работает отдельная команда, с другими заказами она не пересекается.';
    /* час ведущего стоит столько же, сколько в его просьбе о доплате (deals.js) */
    const stay = is(/сколько|цен[аеуы]|сто[ия]т/) ? '' : `${n('Останусь', 'Останемся')} с вами. `;
    if (is(OVER) && !is(/фильм|клип|ролик/)) return { host: `${stay}Дополнительный час ${money(10000)}.`, ...(h && ['photo', 'music'].includes(id) ? { [id]: `${stay}Дополнительный час ${perHour(cost(v), h)}.` } : {}), video: 'Останемся. Час сверх договора посчитаем отдельно, сумму назовём заранее.', catering: 'Останемся. Дополнительный час команды посчитаем заранее и впишем в договор.', decor: 'Наша работа от этого не зависит, доплаты не будет.', tech: 'Техника остаётся до конца вечера, доплаты за час нет.', coord: 'Останусь до отъезда последних гостей, доплаты за это нет.', agency: 'Наша команда остаётся до конца. Дополнительные часы подрядчиков согласуем с вами заранее.' }[id] || '';
    if (is(FEED)) return k ? `Да, ${['одна порция', 'две порции', 'три порции', 'четыре порции', 'пять порций'][k - 1]} горячего и вода.` : { venue: 'Нет, о нас беспокоиться не нужно.', agency: 'Нет, свою команду кормим сами.', catering: 'Нет, свою команду кормим сами.' }[id] || 'Нет, всё поставим и уедем до приезда гостей.';
    if (is(/что (?:[а-я]+ ){0,3}(?:от нас|от меня|подготовить|приготовить)|что (?:нам|мне) (?:[а-я]+ ){0,2}(?:нужно|надо|сделать)/)) return { venue: 'Точное число гостей и время сбора. Остальное обсудим на просмотре.', catering: 'Точное число гостей за две недели и список особых блюд.', host: `Расскажите о себе и о гостях, этого хватит. Остальное ${s ? gv(v, ['подготовлю сам', 'подготовлю сама', 'подготовим сами', 'подготовим сами']) : 'подготовим сами'}.`, photo: 'Пара кадров, которые вам нравятся, и примерный план дня.', video: 'Две-три песни, которые вам нравятся, и примерный план дня.', music: 'Список любимых песен и тех, которых точно не нужно.', decor: 'Фото того, что нравится, и цвета, которых точно не хочется.', coord: `Ваши пожелания и список подрядчиков. Остальное сделаю ${gv(v, ['сам', 'сама', 'сама', 'сама'])}.`, tech: 'Скажите только, будет ли живая музыка. С площадкой всё согласуем сами.', agency: 'Расскажите, что для вас главное. Остальное возьмём на себя.' }[id] || '';
    const rev = objOf(v.key).reviews; if (is(/отзыв/) && rev) return `Да, на ${n('моей', 'нашей')} странице ${rev}${NB}${plural(rev, ['отзыв', 'отзыва', 'отзывов'])}, многие с фото.`;
    return '';
  };
  /* что обычно спрашивают своими словами: ответы из данных карточки, у каждого по делу */
  const OLD = /^(?!.*(?:когда|срок)).*(?:портфолио|промо|без монтажа|пример[аыу]?(?:[^а-я]|$)|сери[юи]|съемку целиком|есть (?:[а-я]+ ){0,2}(?:полн|цел)[а-я]+ (?:съемк|запис)|(?:ваши|других|прошл|последн)[а-я]* (?:работ|свад|съем|вечер|проект)|(?:посмотреть|увидеть|глянуть|показать|прислать|пришлете|покажете) [а-я ]*(?:работ|фильм|клип|фото|ролик|запис|видео)|видео с |покаж|отзыв|запис[а-я]* (?:[а-я]+ )?послуш|послушать (?:[а-я]+ )?запис)/;
  const years = (x) => { const y = Math.min(14, 4 + Math.floor(x.reviews / 10)); return `${y}${NB}${plural(y, ['год', 'года', 'лет'])}`; };
  /* какие цветы в сезон: месяц из вопроса или из проекта */
  const blooms = (t) => {
    const g = EV.got(t), b = g.dateMode && g.dateMode !== 'none' ? g : S.brief, m = EV.dParts(b).m;
    return b.dateMode === 'none' || !b.dateMode ? 'Зависит от сезона. Когда выберете дату, покажем на эскизе.' : `${{ winter: 'Зимой ставим амариллисы, эвкалипт и хвою', spring: 'Весной ставим тюльпаны, ранункулюсы и пионы', summer: 'Летом ставим пионы, розы и гортензии', autumn: 'Осенью ставим георгины, хризантемы и ягоды' }[Object.keys(EV.SEAS).find((z) => EV.SEAS[z].m.includes(m))]}. Точный набор увидите на эскизе.`;
  };
  /* ведущий включает музыку сам, но в смете уже стоят музыканты или DJ: лишними он их не называет. Спросили прямо «а если без DJ» — отвечает про себя */
  const withMus = (t, v) => { const m = !/без (?:[а-я]+ )?(?:dj|дидже|ди-дже|музык)/.test(t) && EV.inSum('music') && EV.vendorOf('music'); return !m ? '' : /^DJ/.test(m.name) ? `DJ у${EV.NB}вас уже есть, музыку включит он. О${EV.NB}программе договоримся с${EV.NB}ним заранее.` : `Музыканты у${EV.NB}вас уже есть, а между их выходами музыку ${solo(v) ? 'включу я' : 'включим мы'}.`; };
  const faq = (v, t) => {
    const id = v.id, x = objOf(v.key), s = solo(v), n = (a, b) => (s ? a : b), w = what(v), wed = P().wed, about = x.line ? EV.mLine(x) || '' : '', kit = id === 'tech' ? EV.kitOf(x).items.map(([y]) => y) : [], stay = id === 'tech' ? x.kit.stay : 0, own = kit.find((y) => /микрофон/.test(y)), lamp = kit.find((y) => /свет|гирлянд/i.test(y)), till1 = (/до (\d\d:\d\d)/.exec(condOf(x, /Музыка/)) || [0, '23:00'])[1], hrs = +(/(\d+)\s*ч/.exec(x.unit || '') || [])[1], hr = hrs ? `Дополнительный час ${perHour(x.price, hrs)}` : '', TEAM = /сколько (?:вас|человек|операторов|людей)|вас (?:будет )?(?:двое|трое|много)|вдвоем|(?:вы|будете|работаете|приедете) (?:[а-я]+ )?(?:один|одна|одни)(?:[^а-я]|$)/, N = (about.match(/(\d+)\+? фото/) || w.match(/(\d+)\+? фото/) || [])[1];
    const L = ({
      venue: () => [
        [/собак|кошк|животн|питом/, 'Можно, только на поводке и не в зале.'], [/(?:во сколько|когда)[а-я ]* (?:заех|заезд|пуска|открыва|начать)/, `Подрядчиков пускаем с ${opens(x)}, комнату для сборов откроем тогда же.`],
        [/(?:во сколько|когда)[а-я ]* (?:законч|заканч|закрыва|уех|уезж|освобо|выезж)/, /сутки/.test(x.unit) ? `Аренда на сутки, торопиться не нужно. Громкая музыка до ${till1}.` : `Обычно заканчиваем в ${till1}. ${hr ? `Дольше тоже можно: ${low(hr)}` : 'Дольше тоже можно, цену часа назовём заранее'}.`], [OVER, /сутки/.test(x.unit) ? `Аренда на сутки, доплачивать не нужно. Громкая музыка до ${till1}.` : hr ? `${hr}. Громкая музыка до ${till1}.` : `Аренда на весь вечер, до ${till1}. Дольше тоже можно, цену часа назовём заранее.`],
        [/фейерверк|салют|бенгал|холодн[а-я]+ фонтан/, 'Бенгальские огни и холодные фонтаны можно. Салют согласуем отдельно.'], [/^(?!.*детск).*(?:комнат|переодет|гример|для сборов|невест)/, `Да, есть отдельная комната для сборов. Откроем её с ${opens(x)}.`],
        [/сцен|танцпол|для танцев/, 'Место под сцену и танцы есть, покажем на просмотре.'], [/курить|курен|курящ/, 'Курят на улице, место покажем.'], [/гардероб|верхн/, 'Гардероб есть, у входа.'],
        [/коляск|лестниц|ступен|инвалид|пожил/, x.flat ? 'Всё на одном уровне, с коляской удобно.' : 'Есть несколько ступеней, встретим и поможем.'], [/детск[а-я]+ (?:комнат|уголок|зон)/, 'Отдельной детской комнаты нет, но уголок для детей в зале выделим. Стульчики для малышей дадим.'], [/(?:^|[^а-я])дет(?:и|ей|ям|ьми|ск)|ребен|малыш/, 'Детям здесь просторно, стульчики для малышей дадим.'],
        [/регистрац|церемон/, condOf(x, /регистрация/) ? `Регистрацию проводим ${condOf(x, /регистрация/)}.` : 'Место для регистрации есть, покажем на просмотре.'], [/украс|декор|(?:^|[^а-я])шар(?:ы|ами|ики)|свеч/, 'Украшайте как хотите, только без гвоздей и скотча на стенах.'],
        [/стуль|мебел|(?:^|[^а-я])стол(?:ы|ов)/, 'Столы и стулья входят в аренду.'], [/кейтеринг|кухн|кормит|накорм|своей едой|(?:^|[^а-я])(?:ед[аыу]|меню)(?:[^а-я]|$)/, eats(x)], [/обогрев|отоплен|кондиц/, x.tent ? 'Обогрев в шатре есть, вечером не холодно.' : 'Да, в зале можно и согреть, и охладить.'],
        [/уборк|убира|убрать/, 'Да, уборка входит в аренду.'], [/проектор|(?:^|[^а-я])экран|микрофон|колонк|(?:своя|ваша|есть|какая) (?:[а-я]+ )?(?:техник|аппаратур)|(?:свой|ваш|есть) (?:[а-я]+ )?звук/, condOf(x, /Техника/) ? `Да, ${condOf(x, /Техника/)}.` : condOf(x, /^Звук/) ? `Звук ${condOf(x, /^Звук/)}. Экран и микрофоны привезёт прокат.` : 'Экрана и звука у нас нет, их привезёт прокат.'],
        [/^(?!.*(?:музык|громк|дожд)).*(?:террас|веранд|(?:^|[^а-я])двор|(?:^|[^а-я])сад(?:[^а-я]|$)|на улице|под открытым|на воздухе)/, condOf(x, /^Двор/) ? `Да, ${condOf(x, /^Двор/)}.` : /террас|веранд|сад[^а-я]|полян|двор|берег/.test(x.setting || '') ? `Да, на просмотре покажем ${x.setting.replace(/ «[^»]*»/, '')}.` : EV.wet(x) ? 'Да, столы можно накрыть на улице.' : 'Нет, у нас всё под крышей.'],
      ],
      host: () => [
        [/(?:^|[^a-zа-я])(?:dj|дидже|ди-дже)/, /DJ/.test(w) && !/без DJ/.test(w) ? `${n('Работаю', 'Работаем')} вместе с DJ, он уже в цене.` : /музыку включает/.test(about) ? (withMus(t, v) || `Музыку ${s ? gv(v, ['включаю сам', 'включаю сама', 'включаем сами', 'включаем сами']) : 'включаем сами'}, DJ отдельно не нужен.`) : `DJ в цену не входит, ${n('могу', 'можем')} посоветовать.`], [/англи|иностран|на двух языках|двуяз/, 'Да, для иностранных гостей веду на двух языках.'],
        [/конкурс|интерактив|(?:^|[^а-я])игр[аыу]/, /интерактив/.test(about) ? 'Интерактива много, но никого не заставляю. Что именно оставить, решим вместе.' : 'Без конкурсов, если сами не попросите.'], [/костюм|одет|оден|дресс/, 'Оденусь под ваш дресс-код, фото костюма пришлю заранее.'], [TEAM, crew(v) > 1 ? 'Ведём вдвоём.' : `Веду ${gv(v, ['один', 'одна', 'один', 'один'])}.`],
        [/микрофон|колонк|(?:свой|своя|ваш|есть) (?:звук|аппаратур)|(?:звук|аппаратур)[а-я]* (?:свой|своя|ваш|есть)/, `Микрофон ${n('привезу', 'привезём')} свой, колонки понадобятся от площадки или проката.`], ...(wed ? [[/регистрац|церемон/, `Да, ${n('проведу', 'проведём')}. Текст церемонии напишем вместе.`]] : []), [/(?:^|[^а-я])(?:поете|споете|петь)(?:[^а-я]|$)/, `${s ? gv(v, ['Сам не пою', 'Сама не пою', 'Сами не поём', 'Сами не поём']) : 'Сами не поём'}, но ${n('посоветую', 'посоветуем')} вокалиста.`],
      ],
      photo: () => [
        [/^(?!.*(?:через|ждать|времени|дней|недел)).*сколько[а-я ]*(?:фото|кадр|снимк)/, N ? `От ${N} обработанных кадров.` : 'Около 400 обработанных кадров.'], [/где [а-я ]*(?:снима|фотограф|съемк|фотосесс)|локац|красивы[ех] мест/, 'Лучший свет за полтора часа до заката. Места на площадке покажу заранее.'],
        [/ретуш|обработ/, `Свет и цвет ${n('поправлю', 'поправим')} на всех кадрах, портреты ${n('отретуширую', 'отретушируем')}.`], [/дрон|коптер|с воздуха/, `С воздуха не ${n('снимаю', 'снимаем')}, это лучше спросить у видеографа.`], [/втор(?:ой|ого) фотограф/, crew(v) > 1 ? 'Нас уже двое, это в цене.' : `Можно добавить второго, цену ${n('пришлю', 'пришлём')} отдельно.`],
        [TEAM, crew(v) > 1 ? 'Снимаем вдвоём.' : s ? `Снимаю ${gv(v, ['один', 'одна', 'один', 'один'])}. Если нужно, приеду со вторым фотографом.` : 'Приедет один фотограф, второго можно добавить.'], [/исходник/, `Исходники ${n('отдам', 'отдадим')} вместе со всей съёмкой.`],
      ],
      video: () => [[/дрон|коптер|с воздуха/, 'Да, если площадка разрешит полёты.'], [/соцсет|reels|рилс|вертикал|инстаграм|короткий ролик/, 'Вертикальный ролик для соцсетей сделаем и пришлём первым.'], [/исходник/, 'Исходники отдадим, понадобится диск на 500 ГБ.'], [TEAM, crew(v) < 2 ? 'Снимает один оператор.' : 'Снимаем вдвоём, на две камеры.'], [/звук|клятв|тост/, 'Клятвы и тосты пишем отдельно, звук будет чистый.'], [/сколько[а-я ]*(?:длит|минут|идет)|длин[аыу]|хронометраж/, `${cap(w)}. ${/фильм/.test(w) ? 'Фильм идёт минут двадцать.' : 'Длиннее можно, пересчитаем сумму.'}`], [/песн|(?:какая|под какую|выбрать|выберем|своя|свою) музык|музык[уа] [а-я ]*(?:выбра|выбер|сво)/, 'Песню для клипа выбираете вы.']],
      music: () => [[/заказ[а-я]* (?:от )?гост|гост[а-я]* (?:[а-я]+ ){0,2}(?:закаж|заказ|попрос)|песни (?:по|на) заказ/, 'Да, если вы не против. Песни, которых быть не должно, напишите заранее.'], [/микрофон/, `Да, ${n('привезу', 'привезём')} свой, гости смогут говорить тосты.`], [/между (?:песн|сет|выступл|блок|танц|тост)|перерыв|пауз/, `В паузах ${n('включу', 'включим')} фоновую музыку.`], [/сколько[а-я ]*(?:игра|поет|пое|длит)/, `${cap(w)}. Дольше тоже можно, ${n('пересчитаю', 'пересчитаем')} сумму.`], [/^(?!.*(?:запис|демо|видео)).*(?:послушать|вживую|живьем)/, `${n('Играю', 'Играем')} в городе каждую неделю, ближайший адрес ${n('пришлю', 'пришлём')} сегодня.`], [/репертуар|что (?:вы )?(?:игра|пое)|какие песни|(?:посмотреть|прислать|пришлете|покажете|есть)[а-я ]* (?:плейлист|список песен)/, `Список песен ${n('пришлю', 'пришлём')} ${till(v)}, отметите любимые.`], [TEAM, crew(v) > 1 ? `Нас ${['двое', 'трое', 'четверо', 'пятеро'][crew(v) - 2]}.` : `Работаю ${gv(v, ['один', 'одна', 'один', 'один'])}.`], [/костюм|одет|оден|дресс/, `${n('Оденусь', 'Оденемся')} под ваш дресс-код.`]],
      catering: () => [
        [/официант/, `По одному на 12 гостей, у вас ${((n) => `${n > 1 && n < 5 ? 'будут' : 'будет'} ${n}${NB}${plural(n, ['официант', 'официанта', 'официантов'])}`)(Math.ceil(S.brief.guests / 12))}.`], [TEAM, `Приедет команда: повара и ${Math.ceil(S.brief.guests / 12)}${NB}${plural(Math.ceil(S.brief.guests / 12), ['официант', 'официанта', 'официантов'])}.`], [/^(?!.*сто[ия]т).*(?:сколько (?:[а-я]+ ){0,2}(?:еды|грамм|блюд|закусок|подач)|(?:еды|закусок) (?:[а-я]+ ){0,2}хватит|хватит (?:[а-я]+ ){0,2}(?:еды|закусок)|накорм[а-я]* (?:[а-я]+ ){0,2}гост|(?:какое|ваше|посмотреть|покажите|пришлите|пришлете|покажете) (?:[а-я]+ ){0,2}меню|в меню входит|что (?:[а-я]+ )?в меню)/, `На каждого гостя ${((x.packs || []).find((y) => low(S.brief.format || 'Банкет').slice(0, 5) === low(y.name).slice(0, 5)) || (x.packs || [])[0] || { note: 'полное меню' }).note.replace(/ на гостя/, '').replace(' + ', ' и ')}. ${/меню/.test(t) ? `Меню целиком пришлём ${till(v)}` : 'Этого хватит на весь вечер'}.`], [/торт|десерт/, cake() ? 'Торт уже в сумме. Начинку выберете на дегустации.' : 'Торт сделаем сами, или привезите свой.'], [/посуд|прибор|скатерт|текстил/, 'Посуда, приборы и скатерти входят.'],
        [/алкогол|(?:^|[^а-я])вин[оа]|напитк|(?:^|[^а-я])бар(?:[^а-я]|$)/, S.save && S.save.bar ? 'Напитки наши, алкоголь привозите свой, разольём без доплаты.' : 'Бар и напитки уже в сумме. Со своим алкоголем выйдет дешевле.'], [/останет|остатк|с собой/, 'Всё, что останется, упакуем вам с собой.'], [/накорм|(?:подрядчик|команд|музыкант|фотограф)[а-я ]*(?:корм|пита|обед|ед[уы])/, 'Накормим, обед для команды посчитаем отдельно.'], [/где [а-я ]*готов|кухн|электрич/, 'Готовим на месте, нужны навес и розетка рядом.'],
      ],
      decor: () => [[/без (?:[а-я]+ )?сухоцвет/, 'Можно. Соберём оформление на живых цветах и свечах.'], [/без (?:живы[хе] )?цвет|сухоцвет/, 'Можно. Соберём оформление на свечах, ткани и сухоцветах и пересчитаем сумму.'], [/живы[ех]|искусств/, 'Цветы живые, собираем утром в тот же день.'], [/цвет[а-я]* (?:[а-я]+ ){0,3}(?:себе|с собой|забрать|домой)|(?:оставить|забрать|взять) (?:[а-я]+ ){0,2}цвет/, 'Конечно, они ваши. Соберём в небольшие букеты, можно раздать гостям.'], [/какие цветы|сезонн|цвет[а-я]* (?:[а-я]+ )?(?:в сезон|бывают)|пион|гортенз|тюльпан|ранункул|георгин|хризантем|(?:^|[^а-я])роз(?:ы|ам|ами|ах)?(?:[^а-я]|$)/, blooms(t)], [/(?:^|[^а-я])(?:бел|красн|розов|желт|син[ие]|голуб|пудр|персик|бордов|пастел|беж)|в (?:одном|наш[а-я]+) цвет/, 'Да, соберём в этих цветах и покажем на эскизе.'], [/зелен/, 'Да, зелени добавим, увидите на эскизе.'], [/разбер|разбир|демонтаж|забер|убер|убир|увез|цветами после|после (?:свад|празд|мероп|вечер|банкет)/, 'Ночью всё разбираем сами. Цветы можно раздать гостям.'], ...(wed ? [[/букет|бутоньер/, 'Букет невесты и бутоньерки соберём, пришлите фото того, что нравится.']] : []), [/арк[аиу]|регистрац|церемон/, /арк/i.test(w + about) ? 'Место регистрации оформим, арка уже в сумме.' : `Место регистрации оформим. Арки в этой сумме нет: напишите, какую хотите, и ${n('пришлю', 'пришлём')} цену.`], [/монтаж|сколько времени|когда приед|во сколько/, 'Монтаж занимает четыре часа, закончим до приезда гостей.'], [TEAM, 'Приедем командой, монтаж занимает четыре часа.'], [/свеч/, 'Свечи поставим в стекле, так безопаснее.']],
      coord: () => [[/помощник/, 'Приеду с помощником, на месте будем с самого утра.'], [TEAM, 'Приеду с помощником, на месте будем с самого утра.'], [/(?:весь|целый) день|с утра|до конца|до скольк|сколько часов|во сколько/, /\d/.test(w) ? `${cap(w)}. Если вечер затянется, останусь.` : 'С самого утра и до отъезда последних гостей.'], [/(?:^|[^а-я])кто (?:[а-я]+ )*(?:встре|расстав|след|прим|отвеча|пуст|покаж)/, 'Я. Встречу каждого, покажу место и прослежу за временем.'], [/что (?:вы )?(?:[а-я]+ )?дела|чем (?:вы )?(?:[а-я]+ )?(?:занима|помо)/, 'Созвонюсь с каждым подрядчиком, соберу тайминг и проверю, что ничего не забыли.'], [/подар|конверт/, 'Подарки и конверты соберу и передам вам в конце вечера.'], [/опозд|задерж/, `Сдвину тайминг и ${gv(v, ['сам', 'сама', 'сама', 'сама'])} предупрежу всех.`]],
      tech: () => [[/микрофон/, own ? `${(own.match(/\d+ (?:радио)?микрофон[а-я]*/) || [own])[0]} уже в комплекте.` : 'Микрофоны добавим, сумму пришлём сегодня.'], [/экран|проектор/, kit.some((y) => /экран/i.test(y)) ? 'Экран уже в комплекте.' : 'Экран добавим, сумму пришлём сегодня.'], [/останет/, ['Техник всё поставит, проверит и покажет, как управлять. На вечер не остаётся, за техникой вернётся ночью.', 'Да, техник всё настроит и останется до конца вечера.', 'Да, останутся двое: один на звуке, второй на свете.'][stay]], [/кто [а-я ]*(?:работ|управл|след|включа|настра|стоит|будет|монтир|стави)/, ['Техник всё поставит, проверит и покажет, как управлять. На вечер не остаётся, за техникой вернётся ночью.', 'Наш техник. Всё настроит и останется до конца вечера.', 'Два наших техника: один на звуке, второй на свете. Останутся до конца вечера.'][stay]], [/генератор|отключ|выключ|выруб|обесточ/, kit.some((y) => /генератор/i.test(y)) ? 'Генератор уже в комплекте, свет не погаснет.' : 'Генератора в этом комплекте нет. Добавим, сумму пришлём сегодня.'], [/электрич/, 'Питание проверим с площадкой до монтажа.'], [/свет[а-я ]* для танц|танц[а-я ]* свет|дискотек|светов[а-я]+ шоу|лазер/, kit.some((y) => /танц|световое шоу/i.test(y)) ? 'Да, свет для танцев уже в комплекте.' : 'Света для танцев в этом комплекте нет. Добавим, сумму пришлём сегодня.'], [/свет|гирлянд|темно/, lamp ? `${lamp} уже в комплекте, дорожки тоже подсветим.` : 'Свет добавим, сумму пришлём сегодня.'], [/мощност|слышно|колонк|громк|хватит/, 'Звука хватит на всех гостей, проверим его до начала.'], [TEAM, ['Монтируем вдвоём, на вечер никто не остаётся.', 'Монтируем вчетвером, на вечер остаётся один техник.', 'Монтируем вчетвером, на вечер остаются два техника.'][stay]]],
      agency: () => [[/кто [а-я ]*(?:работ|веде|вест|занима|будет)|с кем/, `Вести вас будет ${x.people[0][0]}, ${x.people[0][1]}.`], [/(?:наши|свои|моих|наших|своих)[а-я ]*подрядчик|оставить/, 'Да, тех, кто вам уже нравится, оставим.'], [/опыт|сколько лет|давно|сколько [а-я ]*(?:свад|мероприят|проект)/, `Работаем с ${x.since} года, провели ${x.count} ${x.countW}.`]],
    }[id] || (() => []))().concat([
      ...(id !== 'venue' ? [[OLD, { photo: `${n('Пришлю', 'Пришлём')} две съёмки целиком${P().wed ? ', от сборов до вечера' : ''}.`, video: 'Пришлём два фильма целиком.', host: `Пришлю запись ${P().wed ? 'последней свадьбы' : 'последнего вечера'} без монтажа.`, music: `${n('Пришлю', 'Пришлём')} записи с последних вечеров.`, decor: 'Пришлём фото трёх последних площадок.', catering: 'Пришлём фото последних банкетов.', agency: 'Три последние работы есть на нашей странице, остальные покажем при встрече.', coord: `${n('Пришлю', 'Пришлём')} тайминг и фото с двух последних площадок.` }[id] || 'Да, пришлём сегодня.']] : []),
      [/заболе|не сможете|не приед|подвед|форс.?мажор/, s ? nth(v, ['Тогда приедет коллега того же уровня, это записано в договоре.', 'На такой случай есть замена, имя впишем в договор.', `Замену найду ${gv(v, ['сам', 'сама', 'сама', 'сама'])}, это есть в договоре.`]) : nth(v, ['Пришлём других людей из команды, это записано в договоре.', 'Замену найдём в тот же день, это записано в договоре.'])],
      [OVER, nth(v, ['Можно решить в тот же вечер, доплата по часам.', 'Да, продлить можно прямо на месте. Доплата по часам.'])], [/картой|наличн|переводом|рассроч|частями/, nth(v, ['Можно картой или по счёту, частями тоже.', 'Картой или по счёту, как удобнее. Частями тоже можно.'])],
      ...(id !== 'venue' ? [[/бывали|(?:работали|снимали|вели|играли) (?:[а-я]+ )?(?:на|в) |знаете (?:[а-я]+ )?(?:площадк|мест)/, `${n('Приеду', 'Приедем')} на площадку заранее и всё ${n('посмотрю', 'посмотрим')}.`]] : []), ...(x.reviews ? [[/опыт|сколько лет|давно/, `${n('Работаю', 'Работаем')} ${years(x)}. На странице ${x.reviews}${NB}${plural(x.reviews, ['отзыв', 'отзыва', 'отзывов'])}, почитайте.`]] : []),
    ]);
    /* «звук и свет» — это название услуги, а не вопрос про свет */
    const q = id === 'tech' ? t.replace(/звук и свет/g, '') : t, a = L.find(([re]) => re.test(q)); return a ? a[1] : '';
  };
  /* то, о чём обычно забывают спросить: у каждого ответ по делу */
  const NODANCE = /не (?:[а-я]+ )?(?:пойд|пош|хот|захот|буд)[а-я]* (?:[а-я]+ )?танц|никто не (?:[а-я]+ )?танц|танц[а-я]* не (?:пойд|хот|захот|буд)/, KEEP = /хран|сколько [а-я ]*(?:доступн|лежат|лежит)/, EDITS = /правк|исправ|передел|замечани|(?:по|под)править/;
  const SHY = /позир|стесн|фотоген|зажат|(?:боимся|не любим|не любл)[а-я ]* (?:камер|фотограф|снима)|не умеем/, HUSH = /меша|отвлека|незамет/, WILD = /дяд[яиюе]|разговорчив|болтлив|перебива|пьян|напь|перебр|скандал|конфликт|неловк|руга|ссор|подер|драк/;
  const keen = (v, t) => {
    const id = v.id, x = objOf(v.key), s = solo(v), n = (a, b) => (s ? a : b), w = what(v), wed = P().wed, about = x.line ? EV.mLine(x) || '' : '', dance = `Начн${n('у', 'ём')} с песен, которые знают все, обычно этого хватает.`;
    const me = (m, f, pl) => (s ? gv(v, [m, f, pl, pl]) : pl), ready = EV.readyAt(id, v.key.split('/')[1]) || '', hrs = (/\d+\sчас[а-я]*/.exec(w) || [])[0], dj = /^DJ/.test(v.name), sings = /голос|вокал|кавер|групп/i.test(`${v.name} ${about}`), stop = (/до (\d\d:\d\d)/.exec(condOf(EV.venue(S.b.venue.pick) || {}, /Музыка/)) || [])[1];
    const caveat = EV.warnMember(x) || '', page = EV.kv((EV.D.about || {})[v.key]) || '', h = +(/(\d+)\s*ч/.exec(w) || [])[1], more = h && /\d+ час|ещ[её] (?:на )?час/.test(t) ? `Дополнительный час ${id === 'host' ? money(10000) : perHour(cost(v), h)}.` : '', LONG = /(?:на|до|все|целых) \d+ час|\d+ час[а-я]* (?:[а-я]+ )?(?:сможете|получится|можно)/, ENOUGH = /час[а-я]* [а-я ]*хват|хват[а-я]* [а-я ]*час/, kit = id === 'tech' ? EV.kitOf(x).items.map(([y]) => y) : [], add = 'Добавим, сумму пришлём сегодня.';
    const L = {
      venue: [[/(?:^|[^а-я])одни(?:х|ми)?(?:[^а-я]|$)|только нас(?:[^а-я]|$)/, 'Да, весь день площадка только ваша.'],
        [/друг[а-я]+ (?:мероприят|свадьб|банкет|праздник)|только (?:мы|наш)|кроме нас/, 'Нет, весь день площадка только ваша.'],
        [/торт|десерт/, extra(v, x) && EV.feeds() ? (cake() ? 'Торт делает наш кондитер, он уже в сумме. Можно привезти и свой.' : 'Торт сделаем сами, или привезите свой.') : 'Да, торт можно привезти свой. До подачи уберём его в холодильник.'],
        [/депозит|минимальн[а-я]+ (?:чек|заказ|сумм)/, `Минимального чека нет: платите аренду${extra(v, x) && EV.feeds() ? ' и меню по числу гостей' : ''}.`], [/вай.?фай|wi.?fi|интернет/, 'Да, вайфай есть, пароль дадим на месте.'], [/охран/, 'Охрана на территории есть, она входит в аренду.'], [/рассад|(?:схем|план)[а-я]* (?:зал|стол)/, `План зала пришлём ${till(v)}, рассадку соберём вместе с вами.`],
        [/пош[её]?л[а-я]* в гости|посторонн|чужи[ех]/, 'Нет, весь день здесь только ваши гости.']],
      host: [[/спокойн|без шоу|камерн|(?:^|[^а-я])тих(?:о|ий|ого|им)(?:[^а-я]|$)/, /шоу/i.test(about) ? 'Можно спокойнее: игр будет меньше, тостов и историй больше. Но совсем тихий вечер не мой жанр.' : `Да, так и ${n('веду', 'ведём')}: без крика, гости спокойно общаются.`], [LONG, more && `Да, можно. ${more}`], [ENOUGH, 'Обычно хватает от встречи гостей до торта. Дольше тоже можно.'],
        [/стесня|скуч|молчат|зажат/, `Начина${n('ю', 'ем')} со столов: короткие истории и тосты. В круг никого не тян${n('у', 'ем')}.`], [NODANCE, dance], [/имен[а-я]* (?:[а-я]+ )?гост|гост[а-я]* (?:[а-я]+ )?(?:по имен|запомн)|запомните/, `Да. Пришлите список, выуч${n('у', 'им')} имена заранее.`],
        [WILD, `Мягко перевед${n('у', 'ём')} разговор на тост или музыку, неловко никому не будет.`], [/допла/, `Только за лишний час, это ${money(10000)}. Остальное уже в цене.`],
        [/(?:^|[^а-я])вы [а-я ]*(?:пьете|выпива)|пьющ/, `Нет, на работе не ${n('пью', 'пьём')}.`], [/шут(?:ите|ки|ок|ить)|юмор|пошл|тамад/, `${n('Шучу', 'Шутим')} по-доброму, без пошлостей. Темы, которых лучше не касаться, напишите заранее.`],
        [/традици|обыча|обряд|национальн|груз|армян|татар|казах|еврей|узбек|кавказ|азербайдж|дагестан|осетин/, `Расскажите, какие традиции для вас важны, ${n('впишу', 'впишем')} их в сценарий.`], [/старш|бабуш|пожил|(?:^|[^а-я])дет(?:и|ей|ям|ьми)|ребен|возраст/, `Программу ${n('соберу', 'соберём')} так, чтобы не скучали ни дети, ни бабушки.`],
        [/сколько (?:(?!стоит|стоят|дополн|лишн)[а-я]+ ){0,3}час|как долго|до скольк[а-я]*/, hrs ? `${cap(hrs)}. Дополнительный час ${money(10000)}.` : ''], [/тост/, `Тех, кто хочет сказать тост, ${n('предупрежу', 'предупредим')} заранее и микрофон ${n('подам', 'подадим')} вовремя.`],
        [/музык/, /DJ/.test(w) && !/без DJ/.test(w) ? `${n('Работаю', 'Работаем')} вместе с DJ, он уже в цене.` : /музыку включает/.test(about) ? (withMus(t, v) || `Музыку ${me('включаю сам', 'включаю сама', 'включаем сами')}, DJ отдельно не нужен.`) : 'DJ в цену не входит, могу посоветовать.']],
      photo: [[/(?:^|[^а-я])пленк/, `${n('Снимаю', 'Снимаем')} на цифру, ${/контраст/i.test(about) ? 'обработка контрастная' : `плёночный цвет ${n('делаю', 'делаем')} в обработке`}.`], [/черно.?бел|(?:^|[^а-я])чб(?:[^а-я]|$)/, `Да, часть кадров ${n('отдам', 'отдадим')} и в чёрно-белом.`], [/(?:дела|снима)[а-я]* (?:и |еще |тоже )*видео|видео (?:[а-я]+ )?(?:дела|снима)/, `Только фото. С видеографом ${n('договорюсь', 'договоримся')} заранее, чтобы не мешать друг другу.`],
        [/через сколько|сколько (?:[а-я]+ ){0,2}ждать/, ready && `${cap(ready)}.`], [/кто (?:[а-я]+ ){0,2}(?:приед|снима)|(?:сами|сама|лично) (?:[а-я]+ )?снима|снима[а-я]* (?:[а-я]+ )?(?:сами|сама|лично)/, /заболе|не сможете|замен/.test(t) ? '' : s ? `Снимаю ${me('сам', 'сама')}.` : 'Приедет один фотограф, второго можно добавить.'], [LONG, more && `Да, можно. ${more}`], [ENOUGH, `Обычно хватает: ${wed ? 'успеем сборы, регистрацию и первый танец' : 'успеем и встречу гостей, и главное за вечер'}. Дольше тоже можно.`], [/темн|при свечах|вспышк/, `${n('Приеду', 'Приедем')} со своим светом: две вспышки по сторонам, гостей не слепят.`], [KEEP, 'Год лежат в облаке, скачать можно сразу все.'], [EDITS, `Да, ${n('поправлю', 'поправим')}. Отметьте кадры, это входит в цену.`],
        [/дожд|ливень|ливн/, `Дождь не помешает: место под крышей ${n('найду', 'найдём')} заранее, а прозрачные зонты ${n('привезу', 'привезём')} с собой.`], [SHY, `Позировать не нужно: ${n('подскажу', 'подскажем')}, куда встать и что делать. Минут через десять о камере забудете.`],
        ...(wed ? [[/сбор(?:ы|ов|ах)|подготовк/, `Да, ${n('приеду', 'приедем')} к началу сборов.`]] : []), [/(?:следующ|тот же|этот же)[а-я]* (?:день|утр|вечер)|(?:пар|нескольк)[а-я]* (?:кадр|фото|снимк)|перв[а-я]+ (?:кадр|фото|снимк)/, /следующий день|к утру/.test(ready) ? `Да, ${ready.split(', ')[0]}.` : ready && `${cap(ready)}.`],
        [/альбом|фотокниг|печата/, /альбом/.test(ready) ? 'Альбом уже в цене, он будет через шесть недель.' : `Альбом из лучших кадров ${n('соберу', 'соберём')} отдельно, цену ${n('пришлю', 'пришлём')} сегодня.`], [/(?:в|для) (?:соцсет|инст)|публик|выклад|выложит|постить/, `Конечно, фото ваши. ${me('Буду рад', 'Буду рада', 'Будем рады')}, если отметите автора.`],
        [HUSH, `${n('Работаю', 'Работаем')} тихо, гости быстро перестают замечать камеру.`], [/потеря|слет(?:ит|ят)|испорт|сломает/, `Всё пишется сразу на две карты, копию ${n('сделаю', 'сделаем')} в тот же вечер.`], [/на что (?:вы )?снима|как(?:ая|ой|ую) (?:у вас )?(?:камер|техник|объектив)/, `${n('Снимаю', 'Снимаем')} на две камеры, ${n('вожу', 'возим')} с собой запасную.`]],
      video: [[/через сколько|сколько (?:[а-я]+ ){0,2}ждать/, ready && `${cap(ready)}.`], [KEEP, 'Год лежит в облаке, скачать можно сразу.'], [EDITS, 'Да, покажем черновой монтаж и внесём ваши правки, это в цене.'], [/провод|кабел/, 'Нет, камеры и микрофоны у нас без проводов.'], [/звук|клятв|тост/, `${wed ? 'Клятвы и тосты' : 'Тосты и речи'} пишем отдельно, звук будет чистый.`],
        [/интервью|поздравл|пожелани/, 'Да, запишем короткие поздравления гостей и добавим в монтаж.'], [/трансляц|прям[а-я]+ эфир|онлайн/, 'Трансляцию добавим, сумму пришлём сегодня.'], [/(?:дела|снима)[а-я]* (?:и |еще |тоже )*фото(?!граф)|(?:^|[^а-я])фото (?:[а-я]+ )?(?:дела|снима)/, 'Только видео. С фотографом договоримся заранее, чтобы не мешать друг другу.'],
        [/^(?!.*(?:сколько|длит|минут)).*(?:фильм|(?:полн|цел)[а-я]+ (?:[а-я]+ )?(?:запис|верси|видео|церемон)|вс[юяе] (?:церемон|запис|вечер))/, /фильм|запис/i.test(w) ? (/когда|срок|через/.test(t) ? '' : `Да, это уже в цене: ${low(w).replace(' + ', ' и ')}.`) : `В цене ${low(w)}. Запись целиком добавим, сумму пришлём сегодня.`],
        [HUSH, 'Работаем тихо и в стороне, гости камеру почти не замечают.'], [/4к|4k|качеств/, 'Да, снимаем в 4K.'], [/слома|потеря|сел[аи]? (?:камер|батаре)/, 'Запасную камеру возим с собой, запись сразу сохраняем на две карты.'], [SHY, 'Позировать не нужно, снимаем всё как есть. Где встать, подскажем.'], [/песн|музык/, 'Подберём сами и покажем вам, или поставим вашу песню.'], [/дожд|ливень|ливн/, 'Дождь не помешает, техника у нас защищена. Место под крышей найдём заранее.']],
      music: [[/только (?:\d+ |один |два )?час/, /Только час/.test(caveat) ? 'Да, играем час, на регистрации. Дальше лучше DJ или дуэт с вокалом.' : ''], [/(?:на|до) (?:\d+|полтора|два|три|четыре|весь) (?:час|вечер)|(?:подольше|дольше)(?:[^а-я]|$)/, /Только час/.test(caveat) ? 'Нет, только час, на регистрации. Дальше лучше DJ или дуэт с вокалом.' : ''], [/^(?:[^а-я]*(?:а|вы|сами|и|еще|кто)[ ,])*(?:поете|споете|поет)(?:[^а-я]|$)/, sings ? `Да, ${n('пою', 'поём')} живьём.` : dj ? `Нет, только ${n('ставлю', 'ставим')} музыку.` : 'Нет, только инструменты.'], ...(sings || dj ? [] : [[/микрофон/, `${n('Мне', 'Нам')} он не нужен, для тостов его привезёт прокат.`]]),
        [/не (?:ставить|играть|включать|петь|был[оаи])|стоп.?лист|запрет|черн[а-я]+ список|(?:^|[^а-я])без (?:шансон|рэп|попс|мат)/, 'Конечно. Пришлите список, этих песен не будет, даже если гости попросят.'], [NODANCE, dance], [/заявк[а-я]* [а-я ]*гост|гост[а-я ]* заявк/, 'Да, если вы не против. Песни, которых быть не должно, напишите заранее.'],
        [/(?:гост|мы|муж|жен|невест|жених|пап|мам|брат|сестр|подруг|друг|кто)[а-я]* [а-я ]*(?:спеть|спою|споет|споем|подпе|караоке)|спеть (?:с вами|само)/, dj ? `Да, микрофон ${n('дам', 'дадим')} и минус ${n('включу', 'включим')}. Название песни пришлите заранее.` : `Да, микрофон ${n('дам', 'дадим')} и ${n('подыграю', 'подыграем')}. Название песни пришлите заранее.`],
        [/колонк|(?:свой|свои|ваш|ваша|ваши|есть) (?:[а-я]+ )?(?:звук|аппаратур|пульт|оборудован)|(?:звук|пульт|аппаратур|оборудован)[а-я]* (?:[а-я]+ )?(?:свой|свои|ваш|ваша|ваши)/, /свой звук/.test(w) ? 'Звук на сцену свой, привезём вместе с инструментами.' : dj ? 'Пульт свой, колонки возьму у площадки или проката.' : `Инструменты и микрофоны свои, колонки ${n('возьму', 'возьмём')} у площадки или проката.`],
        [/гример|переодет|(?:нужн|понадоб)[а-я]* (?:[а-я]+ )?комнат/, `Комната, чтобы переодеться, и вода. Больше ничего не нужно.`], [/сосед|пожалу(?!йст)|громк|тише/, `${n('Сделаю', 'Сделаем')} тише по первой просьбе.${stop ? ` После ${stop} громкой музыки на площадке не будет.` : ''}`],
        [/слышно/, `Да, звук ${n('поставлю', 'поставим')} под ваш зал, слышно будет всем.`], [/слома|не заработа/, `Запасной микрофон и провода ${n('вожу', 'возим')} с собой.`], [/свет/, `Света у ${n('меня', 'нас')} нет, его привезёт прокат.`], [/ведущ/, `Нет, только музыка. С ведущим ${n('созвонюсь', 'созвонимся')} заранее, чтобы всё совпало по времени.`],
        [/(?:^|[^а-я])(?:рэп|рок|джаз|шансон|попс|классик|современн|популярн|саундтрек|из кино|техно|хаус|диско|регги|кавказск|лезгинк|вальс|(?:80|90)(?:-?х|-?е|-?ые)|восьмидесят|девяност|нулев)/, dj ? 'Да, поставлю. Напишите, под что вы сами любите танцевать.' : sings ? 'Напишите две-три песни, скажем, как они прозвучат у нас.' : `Напишите, что хочется услышать, ${n('подготовлю', 'подготовим')}.`],
        [/как(?:ую|ая|ой|ие) (?:[а-я]+ ){0,2}(?:музык|песн|стил|жанр)|что (?:вы )?(?:[а-я]+ )?(?:ставите|играете|поете|исполня)|репертуар/, dj ? 'Собираю под ваших гостей. Пришлите пять любимых песен, остальное подберу.' : `${about ? `${cap(about)}. ` : ''}Список песен ${n('пришлю', 'пришлём')} ${till(v)}.`], [/до скольк|сколько (?:[а-я]+ ){0,3}(?:час|сет|времен)|как долго/, /Только час/.test(caveat) ? `${cap(w)}. Дольше не играем.` : `${cap(w)}. Дольше тоже можно, ${n('пересчитаю', 'пересчитаем')} сумму.`],
        [/(?:^|[^а-я])(?:по)?танцева(?:ть|льн)|танц[а-я]* под (?:вас|это|ваш)/, dj ? `${n('Начну', 'Начнём')} спокойно, а к вечеру будет танцпол.` : `Можно, медленные танцы под ${n('меня', 'нас')} хорошо идут. Для долгого танцпола лучше DJ.`]],
      catering: [[/фуршет|шведск|барбекю|(?:^|[^а-я])гриль|вместо банкет/, `Да, пересоберём меню${/фуршет/.test(t) ? ' под фуршет' : ''} и пришлём новую сумму сегодня.`], [/(?:^|[^а-я])(?:кофе|ча[йяю]|вод[аыу]|морс|сок[аи]?|лимонад)(?:[^а-я]|$)/, 'Чай, кофе и вода на весь вечер, они уже в сумме.'], [/готов[а-я]+ (?:прямо )?на месте|на месте готов/, 'Да, горячее готовим на месте. Нужны навес и розетка рядом.'], [/чаевы/, 'Чаевые по желанию, в счёт их не включаем.'], [/(?:кто|какой|какие) (?:[а-я]+ ){0,2}(?:готов|повар|шеф)/, 'Готовит наша команда, на площадке будет шеф-повар.'],
        [/(?:кто|вы)(?: [а-я]+)* (?:убер|убир|помо[ею])|уборк|убер[а-я]+ (?:за|после)/, 'Мы. Столы, посуду и кухню уберём до отъезда.'], [/детск|(?:^|[^а-я])дет(?:и|ей|ям|ьми)|ребен/, `Да, детское меню сделаем: курица, паста, фрукты.${/\d|(?:^|[^а-я])(?:один|одн|дво|тро|четв|пят)/.test(t) ? '' : ' Напишите, сколько будет детей.'}`],
        [/(?:во сколько|когда|как скоро)[а-я ]* (?:горяч|пода|накро|закус|торт)|горяч[а-я]* (?:[а-я]+ ){0,2}(?:во сколько|когда)/, 'Закуски стоят к приходу гостей, горячее подаём часа через полтора. Точное время поставим по вашему плану.'], [/остын|холодн[а-я]+ (?:ед|блюд|горяч)|горячим/, 'Готовим на месте, горячее подаём сразу с кухни.'], [/(?:еды|блюд|порци[йи]|закусок|горячего) (?:[а-я]+ )?(?:не хват|мало)|(?:не хват|мало)[а-я]* (?:[а-я]+ )?(?:еды|блюд|порци|закусок|горячего)/, 'Готовим с запасом на пару гостей, голодным никто не останется.']],
      tech: [[/запасн|резервн/, 'Да, запасной берём с собой, доплаты нет.'], [/беспровод|без провод/, kit.some((y) => /радиомикрофон/.test(y)) ? 'Да, микрофоны без проводов.' : `В комплекте проводные. Беспроводные добавим, сумму пришлём сегодня.`], [/(?:музыкант|групп|дуэт|вокал|диджей|dj)[а-я]* [а-я ]*подключ|подключ[а-я]* [а-я ]*(?:музыкант|групп|дуэт|вокал|диджей|dj)/, 'Да, подключим к нашему звуку. Что им нужно, спросим у них сами.'], [/сцен(?:а|у|ы|ой)(?:[^а-я]|$)|подиум/, kit.some((y) => /^Сцена/.test(y)) ? 'Да, сцена уже в комплекте.' : (EV.venue(S.b.venue.pick) || {}).stage ? 'У площадки своя сцена, поставим всё на ней.' : `Сцены в комплекте нет. ${add}`], [/(?:^|[^а-я])дым|конфетти|спецэффект|фонтан/, `Можно, если площадка разрешит. ${add}`], [/сколько (?:[а-я]+ )?техник(?:ов|а)(?:[^а-я]|$)/, x.kit && x.kit.stay ? (x.kit.stay > 1 ? 'Два: один на звуке, второй на свете. Останутся до конца вечера.' : 'Один, он останется до конца вечера.') : 'Один. Всё поставит, проверит и вернётся за техникой ночью.'],
        [/провод|кабел/, 'Уложим вдоль стен и закроем, под ноги не попадут.'], [/успе(?:ете|ешь|ют|ем)|сколько (?:[а-я]+ ){0,3}(?:став|монтир|собира|настра|занима|длит)/, `Приедем ${condOf(x, /Монтаж/)}, к их приезду всё настроим и проверим.`], [/слома|не заработа|выйдет из строя/, x.kit && x.kit.stay ? 'Запасную технику привозим с собой, техник заменит её на месте.' : 'Запасное привозим с собой. Если что, техник на связи весь вечер.'], [/ноутбук|презентац|слайд|флешк|телефон[а-я]* подключ|подключ/, 'Да, переходники привезём. Файлы пришлите за день, проверим заранее.'],
        [/доставк|привез[а-я]* бесплат/, 'Доставка и монтаж уже в сумме, ночью всё заберём сами.'], [/без техник|(?:мы )?сами (?:настро|справ|будем|управ|включ)|самим/, x.kit && x.kit.stay ? 'Можно: техник всё настроит, покажет, как управлять, и уедет. Сумму пересчитаем.' : 'Так и будет: техник всё настроит, покажет, как управлять, и вернётся за техникой ночью.'], [/как(?:ие|ая|ой) (?:[а-я]+ )?(?:колонк|акустик|звук|техник|оборудован)/, incl(v)]],
      coord: [[/(?:сколько|несколько)[а-я ]*(?:мероприят|свад|праздник|проект)[а-я ]*(?:одновременно|сразу|параллельно)/, `${/свад/.test(t) ? 'Одну' : 'Одно'}: весь день только ваш.`], [/подар|конверт/, 'Подарки и конверты соберу и передам вам в конце вечера.'], [/(?:нужно|надо|должны)[а-я ]* (?:подготов|приготов|сделать)/, `Только список гостей и рассадку. Остальное соберу ${me('сам', 'сама', 'сами')}.`], [/тайминг|программ|расписани|по минутам|(?:^|[^а-я])план[ау]?(?= (?:дня|вечера|свадьбы)|[^а-я ]|$)/, !EV.settled(v.key) && 'Составлю программу, как только договоримся, и пришлю вам на согласование.']],
      decor: [[/букет|бутоньер/, !wed ? '' : /сколько|цен[аеу]|сто[ия]т|вход|включ|отдельно|есть/.test(t) ? (/букет/i.test(`${w} ${about}`) ? 'Букет невесты уже в сумме, бутоньерка тоже.' : `Букет невесты и бутоньерку соберём отдельно, цену пришлём сегодня.`) : ''], [/гирлянд|лампочк|(?:^|[^а-я])свет(?:а|ом)?(?:[^а-я]|$)/, /ламп/i.test(page) ? 'Лампы и люстры привозим и развешиваем сами, это уже в сумме.' : 'Общий свет и гирлянды привозит прокат. От нас свечи и фонари на столы.'], [/цветн(?:ые|ых|ое|ой|ыми)|ярк(?:ие|их|ий|ое|ими)|разноцвет/, /белыми/.test(caveat) ? 'В основном работаем с белыми цветами, но цветные акценты добавим. Покажем на эскизе.' : 'Да, подберём яркие цветы и покажем на эскизе.'], [/(?:^|[^а-я])шар(?:ы|ов|ики|иков|ами|иками)(?:[^а-я]|$)/, `Шары добавим, напишите цвета.`], [/фотозон/, /фотозон/i.test(`${w} ${about}`) ? 'Фотозона уже в сумме.' : `Фотозону соберём в тех же цветах. ${add}`], [/аллерг|запах|пахн/, /аллерг[а-я]* (?:[а-я]+ ){0,2}на [а-я]/.test(t) ? 'Учтём, таких цветов не будет. Остальные возьмём почти без запаха.' : `Подберём цветы почти без запаха.${/аллерг/.test(t) ? ' Напишите, на что аллергия.' : ''}`], [/скатерт|салфет|посуд/, /посуд/i.test(page) ? 'Посуду и текстиль для стола привезём свои, это уже в сумме.' : 'Скатерти и посуду даёт кейтеринг. Мы подберём к ним ленты, свечи и цветы.'], [/(?:на|для) (?:каждо[а-я]+ )?стол(?:ах|ы|ов|е)?(?:[^а-я]|$)|высок[а-я]+ (?:букет|композиц|цвет)/, 'На каждый стол поставим невысокие цветы и свечи, чтобы гости видели друг друга.'],
        [/нужн[а-я]+ цвет[а-я]* не|цвет[а-я]* не (?:будет|привез|найд|окаж)/, 'Заменим похожими по цвету и форме, сначала покажем вам.'], [/просто[ия]т|завян|продерж|доживут/, 'Да, стоят в воде и держатся до утра.'], [/эскиз[а-я ]* до |до [а-я ]*эскиз/, 'До оплаты соберём подборку фото. Точный эскиз будет через неделю после предоплаты.'],
        [/не понрав|понравится|(?:^|[^а-я])(?:наш|мой|моем|на) вкус|как вы (?:понима|узна|выбира)/, 'Пришлите три-пять фото того, что нравится. По ним соберём эскиз и поправим его, пока не понравится.'], [/урез|сократ|сэконом|экономи|что (?:можно )?(?:[а-я]+ )?убрать|попроще|без чего/, `Дешевле выйдет на сезонных цветах. Оформить можно только главный стол и ${wed ? 'место регистрации' : 'вход'}.`], [/(?:ваз|подсвечник|посуд|реквизит)[а-я]* [а-я ]*(?:верн|возвращ|отда|забер|забир|остан)|(?:верн|возвращ)[а-я]* [а-я ]*ваз/, 'Вазы и подсвечники наши, ночью заберём сами. Цветы остаются вам.']],
      agency: [[/комисс[а-я ]*подрядчик|подрядчик[а-я ]*комисс/, `Нет, только наши ${x.fee}%. Счета подрядчиков покажем как есть.`], [/не понрав/, 'Идею правим, пока вам не понравится, это входит в нашу работу. Каждого подрядчика утверждаете вы.'], [/успе(?:ете|ем|ют)|(?:за|через) (?:[а-я\d]+ )?(?:месяц|недел|полгода)|хватит времени/, 'Да, успеем. На подготовку обычно хватает трёх месяцев.'],
        [/(?:сами|лично|кто)(?: [а-я]+){0,3} на площадке|на площадке (?:[а-я]+ ){0,2}(?:будете|будет)|в (?:сам|этот) [а-я ]*день/, 'Да, в этот день мы на площадке с самого утра и до конца.']],
    }[id] || [], a = L.find(([y, r]) => r && y.test(t));
    return a ? a[1] : '';
  };
  /* общее для всех, если у самой роли ответа нет */
  const common = (v, t) => {
    const id = v.id, x = objOf(v.key), s = solo(v), n = (a, b) => (s ? a : b), me = (m, f, pl) => (s ? gv(v, [m, f, pl, pl]) : pl);
    if (/инст(?:аграм|а[^а-я]|у[^а-я])|(?:^|[^а-я])(?:сайт|телеграм|телега|телегу|ватсап|вотсап|вацап|вк)(?:[^а-я]|$)|whats|telegram|instagram/.test(t)) return `Все работы есть на ${n('моей', 'нашей')} странице, а писать удобнее сюда.`;
    if (/(?:нужн|надо|требу|понадоб)[а-я]* (?:[а-я]+ ){0,2}от (?:площадк|зал|ресторан)|от (?:площадк|зал|ресторан)[а-я]* (?:[а-я]+ ){0,2}(?:нужн|надо|требу|понадоб)/.test(t)) { const r = { host: 'Место, где меня видно всем, и колонки.', photo: `Ничего, всё ${n('привезу', 'привезём')} с собой.`, video: 'Розетка для зарядки, остальное привезём с собой.', catering: 'Навес для кухни, вода и розетка рядом.', decor: 'Пустить нас на монтаж за четыре часа до гостей.', coord: 'Телефон менеджера, дальше ' + me('договорюсь сам', 'договорюсь сама', 'договоримся сами') + '.' }[id]; if (r) return `${r}${id === 'coord' ? '' : ` С площадкой ${n('согласую', 'согласуем')} ${me('сам', 'сама', 'сами')}.`}`; }
    if (/как вас зовут|ваше имя|с кем (?:я )?(?:говорю|общаюсь|переписываюсь|разговариваю)|(?:^|[^а-я])(?:робот|бот)(?:[^а-я]|$)|жив(?:ой|ым) человек/.test(t)) return s ? `${me('Это я сам', 'Это я сама')}, ${v.name.replace(/^(?:DJ|Вокалист|Саксофонист)\s+/, '').split(' ')[0]}.` : x.manager ? `Меня зовут ${x.manager.first}, ${low(x.manager.role)}. Отвечаю на все вопросы здесь.` : 'Это администратор, передаю всё команде и отвечаю здесь.';
    if (/успе(?:ете|ешь)/.test(t)) return `Да, ${n('успею, приеду', 'успеем, приедем')} заранее.`;
    if (/гаранти|обман|кин(?:ете|ут|уть)|пропад[а-я]+ с|не выполн/.test(t)) return `Сроки и состав работ записаны в договоре. Если что-то сорвётся по ${n('моей', 'нашей')} вине, ${n('верну', 'вернём')} деньги.`;
    if (/сколько (?:[а-я]+ ){0,3}(?:свад|мероприят|проект|праздник|съем|банкет|вечер)[а-я]*(?: [а-я]+){0,2} (?:провел|сделал|снял|отработ|отыгра|оформ|было)/.test(t) && x.reviews) return `${n('Работаю', 'Работаем')} ${years(x)}. На странице ${x.reviews}${NB}${plural(x.reviews, ['отзыв', 'отзыва', 'отзывов'])}, почитайте.`;
    if (id !== 'venue' && /знаком[а-я]* [а-я ]*(?:площадк|ресторан|зал|мест|усадьб|лофт)|(?:с|на|в) (?:наш|эт)[а-я]+ (?:[а-я]+ )?(?:площадк|ресторан|зал|усадьб|лофт)[а-я]* [а-я ]*(?:знаком|работал|был)/.test(t)) return `${n('Приеду', 'Приедем')} на площадку заранее и всё ${n('посмотрю', 'посмотрим')}.`;
    if (!['venue', 'catering'].includes(id) && /за город|за мкад|(?:дорог[ауи]|проезд|такси|бензин)[а-я ]*(?:сколько|оплач|входит|отдельно|плат)|(?:оплач|плат)[а-я]* [а-я ]*(?:дорог|проезд|такси)/.test(t)) return 'Дорога уже в цене, отдельно платить не нужно.';
    return '';
  };
  /* спросили о дате готовым сообщением или своими словами. «Свободная парковка» и «свободный микрофон» не про дату */
  const FREEQ = /(?:^|[^а-я])(?:свободн[а-я]*|свободен|занят[аоы]?)(?![а-я])|(?:какие|ближайшие|другие) (?:[а-я]+ ){0,3}(?:дни|даты)/, SPACE = /свободн[а-я]* (?:парков|мест|рассадк|вход|врем|час|микрофон|стол|посадк|форм)/;
  const asksDay = (v, text) => norm(text).replace(/([.!?])\s+/g, '$1\n').split('\n').some((y) => /\?\s*$/.test(y) && ((FREEQ.test(y) && !SPACE.test(y) && !/отмен|перенос|перенес/.test(y)) || (v.id === 'agency' && /под ключ/.test(y))));
  const taken = (v) => v.key.includes('/') && v.id !== 'agency' && !dealOf(v) && !holds(v) && (EV.avail(v.key).st || (EV.dayOk(v.key) ? '' : 'busy')) === 'busy';
  /* «сколько будет стоить съёмка на весь день»: спросили о цене самой работы, а не о других заказах в этот день, монтаже или букете */
  const PRICED = /(?:^| )сколько (?:[а-я]+ ){0,7}(?:сто[ия]т|стоить|обойд[а-я]+|обойтись|возьмете|берете|просите|выйдет|платить|заплатить)(?= |$)|(?:^| )(?:цен[ау]|стоимость|почем)(?= |$)/;
  const PLAIN = /^(?:а|и|ну|же|бы|то|это|нам|мне|нас|у|вас|вы|ваш[а-я]*|в|во|на|за|с|со|до|от|для|по|под|ключ|здравствуйте|привет|приветствую|добрый|доброе|подскажите|скажите|напишите|назовите|уточните|пожалуйста|хотим|хотели|хочу|узнать|понять|какая|какова|какую|примерно|приблизительно|всего|вообще|итого|сейчас|тогда|будет|может|сколько|сто[ия]т|стоить|цен[ау]|стоимость|почем|обойд[а-я]+|обойтись|возьмете|берете|просите|выйдет|платить|заплатить|денег|работ[аеуы]|работать|поработать|услуг[аи]|наш[а-я]*|свад[а-я]*|мероприяти[а-я]*|праздник[а-я]*|торжеств[а-я]*|день|дня|вечер[а-я]*|утр[а-я]*|ноч[а-я]*|весь|целый|полный|этот|начала|конца)$/;
  const TRADE = { venue: /^(?:зал[а-я]?$|площадк|аренд|помещени|место$)/, catering: /^(?:банкет|ужин|фуршет|кейтеринг|питани|накорми)/, host: /^(?:вед|вест|провести|проведени)/, photo: /^(?:фото)?(?:съем|граф|сним|снять)/, video: /^(?:видео$|(?:видео)?(?:съем|граф|сним|снять))/, music: /^(?:диджей|ди$|джей|dj|сет$|выступ|игра|сыгра|отыгра|дуэт|трио|квартет|групп|жив(?:ая|ую)$|музык)/, decor: /^(?:оформ|декор|украс|украш|зал[а-я]?$)/, tech: /^(?:техник[аиу]$|оборудовани|комплект|аппаратур|звук|свет)/, coord: /^(?:координ|организ|вед|вест|провести)/, agency: /^(?:организ|агентств|провести|проведени|вед|вест)/ };
  const plainPrice = (v, text) => {
    const job = TRADE[v.id], g = EV.got(text), b = S.brief; let t = text.toLowerCase().replace(/ё/g, 'е');
    if (g.guests && g.guests === b.guests) t = t.replace(/\d+ (?:гост|человек|персон)[а-я]*/g, ' ');
    if (g.date && g.date === b.date) t = t.replace(/\d{1,2} [а-я]+(?: \d{4}(?: года)?)?/g, ' ');
    t = t.replace(/[^а-яa-z0-9]+/g, ' ').trim();
    return job && PRICED.test(t) && !(v.id === 'tech' && /звук/.test(t) !== /свет/.test(t)) && t.split(' ').every((w) => PLAIN.test(w) || job.test(w)) ? t : '';
  };
  const answer = (v, text) => {
    const t = text.toLowerCase().replace(/ё/g, 'е'), is = (re) => re.test(t), id = v.id, s = solo(v), x = objOf(v.key), pl = id === 'venue' ? x : EV.venue(S.b.venue.pick), n = (a, b) => (s ? a : b), T = (y, b) => ({ t: y, b }), K = talkOf(v.key).msgs, prev = K.filter((m) => m.w === 'them').pop(), one = (L) => ({ t: L.find((y) => !K.some((m) => m.w === 'them' && m.t === y)) || L[L.length - 1], a: 1 });
    const day = EV.got(text).dateMode && EV.got(text).dateMode !== 'none';
    /* о просмотре, дегустации или созвоне договариваются здесь же: время называют и сразу записывают */
    const meet = (f) => (v.key.includes('/') && id !== 'agency' && !S.past ? f(v.key, text, { n, vary: (L) => nth(v, L), last: (S.replies || []).filter((r) => r.key === v.key).pop() || K.filter((m) => m.w === 'them' && !/^(?:Пожалуйста! Появятся|Всегда пожалуйста|Хорошо(?:, на связи)?\.$)/.test(m.t || '')).pop() || {}, said: (y) => !!y && K.some((m) => m.w === 'them' && (m.t || '').includes(y)) }) : null), next = meet(EV.meetNext); if (next) return next;
    const price = plainPrice(v, text), fee = () => T(`${x.fee}% от суммы подрядчиков. По вашей смете это ${money(EV.agWork(x))}, всего выйдет ${money(EV.agencySum(x) - EV.ownSum())}.`);
    if (price && id === 'agency') return fee();
    /* занятого забронировать нельзя: он сразу говорит о дате */
    if (!S.past && (asksDay(v, text) || (is(BOOK) && taken(v)))) return dateAns(v, text);
    if (!day && !is(/отмен|перенос|перенес|вернут|возврат/) && is(/друг(?:ую|ой|ие) (?:дат|ден|дни)|нов(?:ую|ый) (?:дат|ден)|(?:поменя|сменит|смени|измени|передвин|сдвин)[а-я]* (?:[а-я]+ ){0,2}(?:дат[ауые]|день|дни)|дат[аы] (?:[а-я]+ ){0,2}не подход|не подход[а-я]* (?:[а-я]+ )?дат/)) return T(/\?|не подход/.test(t) ? `${/\?/.test(t) ? 'Да, можно. ' : ''}Назовите новую дату, ${n('проверю', 'проверим')} календарь.` : nth(v, [`Какую? ${n('Проверю', 'Проверим')} календарь и сразу ${n('отвечу', 'ответим')}.`, `Назовите новую дату, ${n('проверю', 'проверим')} календарь.`, `Напишите какую, сразу ${n('посмотрю', 'посмотрим')}, свободен ли день.`]));
    /* ждёт решения о доплате: про неё отвечает сразу, на остальное как обычно */
    const pay = dealOf(v) === 'ask' && T('Как решите с доплатой, напишите. Дату держу до завтра.');
    if (pay && (price || is(/сколько (?:[а-я]+ ){0,3}(?:стоит|стоят|будет|выйдет|выходит|обойд|получ|плат|доплат|доплач)|итог|(?:всего|общая сумма) (?:выйдет|будет|получ|с )/))) return T(`С доплатой ${money(cost(v) + v.d.plus)}, без неё ${money(cost(v))}.`);
    if (pay && is(/без (?:доплат|нее|них|этого)|обязательн[а-я]* [а-я ]*допл|допл[а-я]* [а-я ]*обязательн|(?:почему|зачем|за что|откуда)[а-я ]*(?:доплат|доплач|больше|дорож|дорог|сумм|\d|$|\?)/)) { const l = (/не хватает ([^.]+)\./.exec(K.map((m) => (m.w === 'them' && m.t) || '').join(' ')) || [])[1]; return T(`Без доплаты ${n('отработаю', 'отработаем')} ${EV.packTxt(v)}${l ? `, до финала не хватит ${l}` : ''}.`); }
    if (pay && is(/дорог|(?:^|[.!,]\s*)нет(?:[^а-я]|$)|не подход|не соглас|друг(?:ого|ую|их) (?!дат|ден|дня|врем|песн|цвет|меню|пакет|програм|сезон|месяц|числ)|скидк|дешевл/)) return T(`Понимаю. Решать вам, ${EV.whenPrep()} держу до завтра.`);
    if (pay && is(/доплат|подума|решим|решу|решаем|обсуд|посовет|позже|позднее/)) return pay;
    /* спросили про весь день, а в цене часы: сразу говорим, сколько стоит лишний */
    if (price) { const h = +(/(\d+)\s*ч/.exec(what(v)) || [])[1], all = h && !/за час/.test(what(v)) && / (?:весь|целый|полный|утра|конца)(?= |$)/.test(price); return { t: `${money(cost(v))}: ${what(v)}.${all && ['host', 'photo', 'music'].includes(id) ? ` Дополнительный час ${id === 'host' ? money(10000) : perHour(cost(v), h)}.` : ''}`, sum: 1 }; }
    if (S.past) {
      if (is(/спасибо|благодар|отлично|понрав|супер/)) { const g = s ? gv(v, ['был рад', 'была рада', 'были рады', 'были рады']) : 'были рады'; return one([...turn(v, [`Спасибо вам, ${g} работать вместе.`, 'И вам спасибо. С вами было легко работать.', `Спасибо, что написали. ${n('Мне', 'Нам')} тоже всё понравилось.`]), 'И вам ещё раз спасибо.']); }
      if (is(/(?:^|[^а-я])акт[ы]?(?:[^а-я]|$)|закрывающ|чек/)) return T(nth(v, [`${n('Пришлю', 'Пришлём')} ${till(v)}. Подписать можно электронно.`, `Акт ${n('пришлю', 'пришлём')} ${till(v)}, подписать можно электронно.`, `Хорошо, отправ${n('лю', 'им')} ${till(v)}.`]));
      if (is(/исходник/)) return T(`Да, ${n('пришлю', 'пришлём')} вместе со всей съёмкой.`);
    }
    /* назвали время после «Когда вам удобно?» */
    if (prev && /Когда (?:вам )?удобно(?: созвониться)?\?$/.test(prev.t || '') && is(/завтра|сегодня|понедельн|вторник|сред[ау]|четверг|пятниц|суббот|воскресен|\d/)) return T(`Договорились, ${s ? gv(v, ['записал', 'записала', 'записали', 'записали']) : 'записали'}. ${is(/сегодня|завтра/) ? `${n('Напомню', 'Напомним')} за час` : `За день ${n('напомню', 'напомним')}`}.`);
    if (pay && is(BOOK) && (EV.got(text).dateMode || 'none') === 'none') return pay;
    if (is(/договор(?!ил)|подпис/) && (S.past || !is(BOOK))) return T(deed(v));
    if (is(/перенос|перенес/) && day && !is(/отмен|вернут|возврат|услови/)) return dateAns(v, text);
    if (is(/отмен|перенос|перенес|верн[уеё]т|возврат|передума/)) return T(id === 'venue' ? pl.cancel.replace('удерживают', 'удерживаем').replace('возвращают', 'возвращаем') : nth(v, [`Перенести дату можно бесплатно за 30 дней. При отмене позже ${n('удерживаю', 'удерживаем')} 30% предоплаты, это есть в договоре.`, `За 30 дней и раньше ${n('перенесу', 'перенесём')} бесплатно. Если отменить позже, ${n('удержу', 'удержим')} 30% предоплаты.`, `Перенос бесплатный, если предупредить за месяц. При отмене позже ${n('оставляю', 'оставляем')} себе 30% предоплаты.`]));
    /* время приезда на площадку в сам день */
    if (is(/(?:приех|приед|приезж|подъех|подъед|заех|заезд|монтаж|на месте|начать|начн).*(?:за (?:час|полчаса|полтора|два|три|\d)|к \d|раньше|в \d)|пораньше|за (?:час|полчаса|полтора часа|два часа) до/)) return T(id === 'venue' ? `Подрядчиков пускаем с ${opens(x)}, на монтаж и подготовку хватит.` : `Договорились, ${n('буду', 'будем')} на месте к этому времени.`);
    if (is(/где вы|где наход|(?:ваш|какой) адрес|как (?:к вам |до вас |гостям )?(?:доехать|добраться|проехать)|(?:^|[^а-я])метро(?:[^а-я]|$)|далеко (?:[а-я]+ )?(?:ехать|от|до)|сколько (?:[а-я]+ )?ехать/)) return T(id === 'venue' ? `${pl.where.replace(' · ', ', ')}. Схему проезда пришлём перед просмотром.` : `На площадку ${s ? gv(v, ['приеду сам', 'приеду сама', 'приедем сами', 'приедем сами']) : 'приедем сами'}. До мероприятия можно встретиться в городе или созвониться.`);
    if (is(/телефон(?! водител)|ваш номер|(?:можно|как|когда|куда) (?:[а-я]+ ){0,2}(?:по)?звонить/) && v.phone) return T(`Звоните: ${v.phone}.`);
    if (id === 'catering' && is(/дегустац|попробова/)) return meet(EV.meetAsk) || T('Дегустация бесплатная, для двоих. Напишите, когда вам удобно.', 'visit');
    if (id === 'venue' && is(/просмотр|посмотр(?!им)|приехать(?! (?:с|со|на) )|пока[зж]/) && !is(/меню/)) return meet(EV.meetAsk) || T('Показываем зал и территорию по пятницам и выходным. Напишите, когда вам удобно, встретим у входа.', 'visit');
    if (id === 'agency' && is(/встрет(?!ит|ят)|встреч(?!а[ею]т|ать)|созвон|позвон|познаком/)) return T('Конечно. Можем у нас или по видеосвязи. Когда вам удобно?');
    if (!is(/спасибо за|благодар/) && is(/созвон|позвон|звон|встретимся|встретиться|встреч[ау](?![ею]т|ть)|познаком|(?:нужно|надо|хотим|хотели(?: бы)?|хочу|давайте|можно|можем|хотелось бы) (?:[а-я]+ )?обсудить(?! (?:дома|с мужем|с женой|с родител|вдвоем))/)) return v.key.includes('/') && !['venue', 'catering'].includes(id) ? meet(EV.meetAsk) || T(nth(v, ['Давайте созвонимся. Когда вам удобно?', `Конечно, давайте созвонимся. Когда ${n('мне', 'нам')} позвонить?`, 'Да, так будет быстрее. Когда созвонимся?']), 'visit') : T(`Давайте ${hour(v)}, ${n('наберу', 'наберём')} вас.`);
    if (is(/предоплат|аванс|(?:^|[^а-я])оплат|счет|реквизит/) && !is(/картой|наличн|переводом|рассроч|частями|эскиз/)) return T(nth(v, [`Счёт на предоплату ${n('пришлю', 'пришлём')} вместе с договором. Остаток нужен за две недели до мероприятия.`, 'Сначала договор, потом счёт на предоплату. Остальное нужно за две недели до мероприятия.', `Предоплату вносите после договора, счёт ${n('пришлю', 'пришлём')}. Остаток за две недели до мероприятия.`]));
    const ok = s ? gv(v, ['Записал', 'Записала', 'Записали', 'Записали']) : 'Записали', ask = /\?/.test(text) || is(/пришлите|скиньте|отправьте|вышлите|подскажите|расскажите|скажите|покажите|покажете/);
    /* рассказали или попросили: записывают и учитывают */
    if (!ask && !is(BOOK) && !is(THINK) && !is(NOPE) && !is(/гост|человек|скидк|дешевл|дорог|спасибо|благодар/) && !EV.got(text).dateMode && (is(/(?:^|[.!,\n]\s*)(?:(?:и|а|но|не|еще|также|плюс|мы|нам|я|мне|бы|очень|здравствуйте|добрый день|привет)[\s,!]+)*(?:хотим|хотели|хочу|хочется|хотелось|мечтаем|просим|прошу|не забудьте|нужно|надо|нужен|нужна|нужны|важно)(?:[^а-я]|$)|чтобы |пожалуйста|(?:^|[^а-я])(?:сделайте|поставьте|уберите|добавьте|встретьте|приготовьте|предупредите|учтите|возьмите|привезите|накройте|снимите)(?:[^а-я]|$)|^(?!.* вас(?:[^а-я]|$))(?:мы |я )?(?:уже )?(?:выбрали|решили|определились с|думаем (?:[а-я]+ )?[а-я]+ть)[ ,:]/) || (t.length > 24 && prev && /(?:Расскажите|Напишите|расскажете)/.test(prev.t || ''))))
      return one([`${ok}, ${{ venue: 'всё подготовим', catering: 'учтём в меню', host: 'учту в сценарии', photo: `${n('учту', 'учтём')} на съёмке`, video: 'учтём на съёмке', music: `${n('учту', 'учтём')} в программе`, coord: 'внесу в план', decor: 'учтём в эскизе', tech: 'всё подготовим', agency: 'учтём в плане' }[id] || 'учтём'}.`, `Хорошо, и это ${n('учту', 'учтём')}.`, 'Договорились, так и сделаем.']);
    const kn = keen(v, t) || usual(v, text, t); if (kn) return { ...T(kn), ...(S.brief.dateMode === 'date' && /за вами/.test(kn) ? { av: 'free', f: S.brief.date } : {}) };
    if (id === 'agency' && is(/сколько (?:[а-я]+ ){0,3}(?:стоит|стоят|будет|выйдет|берете|возьмете|платить)|стоит|стоимост|(?:^|[^а-я])цен[ауы]|процент|комисси/) && !is(/вход[яи]т/)) return fee();
    const qa = faq(v, t) || common(v, t); if (qa) return T(qa);
    if (is(/доплат/) && !is(/за что/)) return { t: `${['venue', 'catering', 'agency'].includes(id) ? '' : 'Доплаты нет. '}${incl(v)}`, set: 1 };
    if (is(/вход[яи]т|включен|берете на себя|за что доплач|доплачив|что в комплект|из чего|что (?:[а-я]+ ){0,3}(?:получ|на выходе|в итоге)/)) return { t: incl(v), set: 1 };
    if (is(/сколько (?:это )?(?:стоит|стоят|будет|выйдет)|сколько (?:[а-я]+ ){0,3}(?:стоит|стоят|стоить|берете|возьмете|просите|платить|заплатить|обойдется|обойдутся)(?:[^а-я]|$)|стоимост|прайс|расценк|гонорар|(?:^|[^а-я])почем(?:[^а-я]|$)|(?:^|[^а-я])цен[ауы]/) && !is(HIGH)) return { t: `${money(cost(v))}: ${what(v)}.`, sum: 1 };
    if ((is(/свобод|занят[аоы]?(?:[^а-я]|$)|(?:^|[^а-я])дат[аеуы]/) && !is(SPACE)) || (day && (/\?/.test(text) || t.length < 60))) return dateAns(v, text);
    if (id === 'venue' && /\?/.test(text) && !is(/машин|парков/) && is(/помест|помещ|вмест|вмеща|влез|(?:сколько|до скольк[а-я]*) (?:[а-я]+ )?(?:гостей|человек|мест)/)) { const g = EV.got(text).guests || +(text.match(/\d{2,3}/) || [])[0] || S.brief.guests; return T(`За столами до ${EV.guestsTxt(pl.cap)}. ${pl.cap >= g ? `Ваши ${g} поместятся${pl.cap >= g * 1.15 ? ' свободно' : ''}.` : `Для ${g} нужна площадка больше.`}`); }
    if (is(/дожд|ливень|ливн|гроз[аыу]|(?:^|[^а-я])снег|ветер|погод|холодно|похолод|замерз|(?:^|[^а-я])жар[аеуы]?(?:[^а-я]|$)/)) return T(id === 'venue' ? (EV.wet(pl) ? `Дождь не помешает: ${/^Сам /.test(pl.rain) ? `${low(pl.rain)}.` : `есть ${low(pl.rain)}, это входит в аренду.`}` : 'Всё проходит под крышей, погода не помешает.') : `Погода не помешает: запасной план ${n('согласую', 'согласуем')} с площадкой заранее.`);
    if (id === 'venue' && is(/парков|машин/)) return T(`Парковка ${condOf(pl, /Парковка/) || 'есть у входа'}.`);
    if (id === 'venue' && is(/ноч|останов|номера|номеров|гостиниц|отел[ьея]/)) return T(pl.night ? `На ночь можно остаться, есть ${pl.night} мест.` : 'Ночёвки у нас нет, посоветуем гостиницы рядом.');
    if (id === 'venue' && is(/алкогол|(?:^|[^а-я])вин[оа]|шампанск|пробк|напитк|(?:^|[^а-я])бар(?:[^а-я]|$)/)) { const al = condOf(pl, /алкоголь/).replace(/^пробковый /, ''); return T(/нельзя/.test(al) ? 'Свой алкоголь привозить нельзя.' : `Свой алкоголь привозить можно, ${/^сбор/.test(al) ? `пробковый ${al}` : 'сбора нет'}.`); }
    if (id === 'venue' && is(/музык|шум|громк|поздн|до скольк/)) { const c = (pl.conds || []).find(([y]) => /Музыка/.test(y)); return T(c ? `${c[0]} ${c[1]}.` : 'По музыке ограничений нет.'); }
    if (id === 'catering' && is(/мяс|вегет|веган|аллерг|детск|меню|халял|кошер|пост(?:н|ящ)|глютен|лактоз/)) return ask ? T('Да, сделаем. Пришлите список особых блюд за две недели, включим их в меню.') : one(['Записали, учтём в меню.', 'Хорошо, и это учтём.']);
    if (id === 'host' && is(/подготов|готовит(?:есь|ься)/)) return T('Созваниваемся, присылаю сценарий, правим его вместе. За неделю до даты проходим вечер по минутам.');
    if (id === 'host' && is(/сценари|программ|конкурс/)) return T(`${gv(v, ['Соберу', 'Соберу', 'Соберём', 'Соберём'])} первый вариант к пятнице. Напишите, чего точно не хочется.`);
    if (['photo', 'video'].includes(id) && (ask ? is(/(?:^|[^д])готов|когда|срок|снимк|фильм|клип|фото(?!граф)/) : is(/срок/))) return T(`${cap(EV.readyAt(id, v.key.split('/')[1]))}.`);
    if (id === 'music' && is(/песн|плейлист|репертуар|трек/)) return T(/^DJ/.test(v.name) ? 'Конечно. Пришлите название или ссылку, всё подготовлю.' : `Конечно. Пришлите до десяти песен за две недели, ${n('успею', 'успеем')} разучить.`);
    if (['music', 'tech'].includes(id) && is(/техник|аппарат|розет|звук|питани|райдер|от (?:площадк|зал|ресторан)/)) return T(id === 'music' ? `Две розетки и место три на три метра. Остальное ${s ? gv(v, ['привожу сам', 'привожу сама', 'привозим сами', 'привозим сами']) : 'привозим сами'}.` : EV.kitOf(x).items.some(([t]) => /Генератор/.test(t)) ? 'Нужен только подъезд к шатру, генератор привезём с собой.' : `Нужен подъезд к залу и ${condOf(x, /Питание/).replace(/^нужна /, '') || 'отдельная линия на 5 кВт'}. С площадкой согласуем сами.`);
    if (id === 'tech' && is(/монтаж|когда|начн|во скольк|приед/)) return T(`Приедем ${condOf(x, /Монтаж/)}, к их приезду всё настроим и проверим.`);
    if (id === 'decor' && is(/эскиз|цвет|палитр|когда/)) return T('Эскиз будет через неделю после предоплаты. В нём покажем палитру, цветы и расстановку.');
    if (is(/^(?!.*(?:^|[^а-я])у нас).*(?:^|[^а-я])нас (?:(?:не|уже|теперь|всего|около|примерно|будет|станет|получится|получается|окажется|придет|может|быть|человек) ){0,3}\d{1,3}(?![\d:.])|(?:гост|человек).*(?:больш|меньш|стан|добав|прибав|измен|поменя|убав)|(?:больш|меньш|стан|добав|прибав|измен|поменя|убав).*(?:гост|человек)|числ[оа] гост|количеств|\d+ (?:гост|человек)|(?:гост|человек)[а-я]* (?:[а-я]+ ){0,2}\d/)) {
      const g = EV.got(text).guests;
      if (id === 'venue' && g) return T(pl.cap >= g ? `Да, поместитесь: за столами до ${EV.guestsTxt(pl.cap)}.${extra(v, x) && EV.feeds() ? ' Меню пересчитаем.' : ''}` : `Для ${g} нужна площадка больше, у нас до ${pl.cap}.`);
      if (id === 'decor') return T('Пересчитаем столы и цветы, новую сумму пришлём завтра.');
      if (id === 'tech') return T('Проверим комплект под новое число гостей. Если понадобится больше техники, напишем.');
      return T(['host', 'photo', 'video', 'music', 'coord'].includes(id) ? nth(v, ['Хорошо, на цену это не влияет.', 'Спасибо, что предупредили. Цена та же.', `${s ? gv(v, ['Понял', 'Поняла', 'Поняли', 'Поняли']) : 'Поняли'}, цена не изменится.`]) : 'Точное число гостей нужно за две недели. До этого просто пересчитаем сумму.');
    }
    if (is(/скидк|дешевл|дорог/) || is(HIGH)) return T(nth(v, ['Давайте посмотрим, что можно упростить. Напишите, без чего готовы обойтись.', `Назовите сумму, в которую нужно уложиться, ${n('предложу', 'предложим')} вариант.`, `${n('Могу', 'Можем')} сделать дешевле, если убрать часть работ. Что для вас не обязательно?`]));
    if (is(/(?:можно|есть|задать|задам) (?:[а-я]+ )?вопрос|(?:хочу|можно|хотим|хотели) (?:[а-я]+ )?спросить/)) return one(['Конечно, спрашивайте.', 'Да, спрашивайте.']);
    if (is(/официальн|самозанят|юрлиц|(?:^|[^а-я])(?:ип|ооо)(?:[^а-я]|$)/)) return T(`Да, ${n('работаю', 'работаем')} официально: договор, счёт и чек.`);
    if (is(/спасибо|благодар/)) return one(['Пожалуйста! Появятся вопросы, пишите.', 'Всегда пожалуйста.']);
    if (is(/^(?:здорово|отлично|супер|класс|прекрасно|замечательно|понятно|ясно|хорошо|ок|окей|договорились|да|ага)(?:[^а-я]|$)/) || is(GO)) return pay || one(['Хорошо, на связи.', 'Хорошо.']);
    if (is(/здравств|привет|добрый/) && t.length < 40 && (!/\?/.test(text) || is(/на связи|вы (?:тут|здесь)|как дела/))) return T(nth(v, ['Здравствуйте! Слушаю вас.', 'Здравствуйте! Чем помочь?', 'Здравствуйте! На связи.']));
    if (is(/пришлите|скиньте|отправьте|вышлите/)) return T(nth(v, [`${n('Пришлю', 'Пришлём')} ${till(v)}.`, `Хорошо, отправ${n('лю', 'им')} ${till(v)}.`, `Да, ${till(v)} всё будет у вас.`]));
    /* вопрос уточнят, сказанное примут к сведению */
    if (ask || EV.isAsk(EV.normT(text), text)) return one([...turn(v, [`${n('Уточню', 'Уточним')} и ${n('отвечу', 'ответим')} сегодня.`, `${n('Проверю', 'Проверим')} и ${n('отвечу', 'ответим')} сегодня.`, `${n('Посмотрю', 'Посмотрим')} и ${n('отвечу', 'ответим')} сегодня.`]), `И на это ${n('отвечу', 'ответим')} сегодня.`]);
    return pay && !K.some((m) => m.t === pay.t) ? pay : one([...turn(v, [`${s ? gv(v, ['Принял', 'Приняла', 'Приняли', 'Приняли']) : 'Приняли'}, ${n('учту', 'учтём')}.`, `Хорошо, ${n('буду', 'будем')} иметь в виду.`, `Спасибо, что написали, ${n('учту', 'учтём')}.`]), 'Хорошо.']);
  };
  const later = /отвечу сегодня|ответим сегодня/;
  EV.reply = (x, id, t, ex = {}) => {
    const { ms = 2600, ...rest } = ex, L = (S.replies || []).filter((r) => r.key === x), prev = L[L.length - 1];
    if (prev && later.test(t)) return;
    S.replies = [...(S.replies || []).filter((r) => !(r.key === x && later.test(r.t))), { at: Math.max(Date.now() + ms, prev ? prev.at + 1800 : 0), key: x, id, t, ...rest }];
  };
  /* несколько вопросов в одном письме: на каждый свой ответ, цена и состав вместе */
  const MORE = /(?:,?\s+(?:и|а)\s+|,\s+)(?=(?:(?:и|а|ещ[её]|также)\s+)*(?:сколько|когда|где|как(?:ой|ая|ое|ие|ую)?|кто|что|чем|во сколько|до скольки|можно|нужн[аоы]?|есть|[а-яё]+ ли)(?![а-яё]))/i;
  /* «когда вам удобно?» рядом с просьбой о встрече — это она же, а не второй вопрос */
  const WHEN = /удобн|^\s*(?:(?:а|и)\s+)?(?:когда|во сколько)(?:\s+(?:вам|вы|мы|нам|к|можно|лучше|сможете|сможем|приехать|подъехать|созвониться|созвонимся|позвонить))*$/i;
  /* время встречи назначает соседний ответ: звать на неё ещё раз незачем */
  const CALL = /\s+(?:Захотите посмотреть площадку, напишите(?:, когда удобно)?|Приезжайте посмотреть, всё покажем|Приходите на дегустацию, выберем меню вместе|Давайте созвонимся и познакомимся)\.$/;
  const noCall = (a) => { if (a.m || !CALL.test(a.t)) return a; const { b, ...c } = a; return { ...c, t: a.t.replace(CALL, '') }; };
  const replies = (v, x) => {
    /* «если дождь, где снимать?» — один вопрос */
    const Q = x.replace(/([.!?])\s+/g, '$1\n').split('\n').filter((y) => /\?\s*$/.test(y)).map((y) => y.replace(/[?\s]+$/, '')).flatMap((y) => (/^(?:(?:а|и|ну|но) )*(?:что )?если /i.test(y.trim()) ? [y] : y.split(MORE)));
    const wait = (a) => /^Как решите с доплатой/.test(a.t), G0 = Q.map((y) => answer(v, `${y}?`)).filter((a) => !a.a && !later.test(a.t) && !wait(a)), G = G0.some((a) => a.m) ? G0.map(noCall) : G0;
    /* один вопрос или просто слова; рядом с «подумаем про доплату» вопрос тоже не теряется */
    if (G.length < 2) {
      let a = answer(v, x);
      /* «спасибо! а …?»: благодарность вопрос не заслоняет */
      if (a.a && Q.length) a = G[0] || answer(v, `${Q[Q.length - 1]}?`);
      const more = a.m ? Q.filter((y) => !WHEN.test(y)).map((y) => noCall(answer(v, `${y}?`))).filter((g) => !g.a && !g.b && !later.test(g.t)) : wait(a) ? G : [];
      return [a, ...more.slice(0, 1)];
    }
    const p = G.find((a) => a.sum), z = G.find((a) => a.set); if (p && z) z.t = `${money(cost(v))}. ${z.t}`;
    return G.filter((a, i) => (!z || a !== p) && G.findIndex((c) => c.t === a.t || (a.b && c.b)) === i).slice(0, 3);
  };
  /* спросили второй раз о том же: слова вопросов совпадают */
  const stems = (y) => (String(y || '').toLowerCase().replace(/ё/g, 'е').match(/[а-я]{4,}/g) || []).map((w) => w.slice(0, 5)).filter((w) => !/^(?:можно|будет|если|скольк|сколь|каки?|какой|какая|когда|нужно|есть|чтобы|здрав|добры|приве|спаси|пожал|подск|скажи|хотел|хотим|еще)/.test(w));
  const noHi = (t) => String(t || '').replace(/^Здравствуйте! (?=.)/, '');
  const again = (K, x, t) => { const i = K.map((m) => m.w === 'them' && noHi(m.t)).lastIndexOf(t), A = i < 0 ? [] : stems((K.slice(0, i).filter((m) => m.w === 'me').pop() || {}).t); return i < 0 || stems(x).some((w) => A.includes(w)); };
  /* ответ на сообщение человека: здороваются один раз, одно и то же дважды не пишут. Ответ о датах проекта (av) приходит на карточку вместе с сообщением */
  const respond = (v, x, ms) => {
    const K = talkOf(v.key).msgs, them = [...K.filter((m) => m.w === 'them').map((m) => noHi(m.t)), ...(S.replies || []).filter((r) => r.key === v.key).map((r) => noHi(r.t))], A = replies(v, x), N = A.filter((a) => !them.includes(a.t));
    const L = N.length ? N : A.slice(0, 1), card = v.key.includes('/'); if (card && L.some((a) => a.av) && !EV.avail(v.key).st && !dayTxt(v)) EV.askDay(v.key);
    L.forEach((a, i) => {
      const nd = card ? [].concat(a.nd || [], a.af ? [] : a.f || []).filter((d) => d !== EV.dayKey()) : [];
      if (!a.a && !a.m && them.includes(a.t) && (a.b || again(K, x, a.t))) a.t = a.b ? 'Да, напишите, когда вам удобно.' : `Всё так же, как ${solo(v) ? gv(v, ['писал', 'писала', 'писали', 'писали']) : 'писали'} выше.`;
      if (!i && !them.length && /здравств|добрый|привет/i.test(`${x} ${(K[K.length - 1] || {}).t || ''}`) && !/^Здравствуйте/.test(a.t)) a.t = `Здравствуйте! ${a.t}`;
      EV.reply(v.key, v.id, a.t, { ms: ms || 2200 + Math.min(1800, a.t.length * 14), ...(a.b ? { b: a.b } : {}), ...(a.f ? { f: a.f } : {}), ...(nd.length ? { nd } : {}), ...(card && a.no ? { no: a.no } : {}), ...('v' in a ? { v: a.v } : {}), ...(card && a.av ? { av: a.av, af: a.af, dk: EV.dayKey() } : {}) });
    });
  };
  /* согласие на доплату своими словами */
  const agrees = (x) => { const w = ` ${x.toLowerCase().replace(/ё/g, 'е').replace(/[^а-яa-z0-9]+/g, ' ').trim()} `; return !/\?/.test(x) && / (?:да|ок|окей|ага|соглас[а-я]*|подходит|подойдет|устраивает|годится|хорошо|договорились|давайте|берем|добавляем|добавляйте|добавьте|доплатим|доплачу) /.test(w) && !/ (?:не|нет|дорого|дороговато|скидк[а-я]*|дешевле|подума[а-я]*|обсуд[а-я]*|созвон[а-я]*|позвон[а-я]*|встрет[а-я]*|посмотрим|посовет[а-я]*|решим|цен[аеуы]|пополам|половин[а-я]*|меньше|если|но|только|друг[а-я]*|отказ[а-я]*|отмен[а-я]*|позже|потом|завтра|без (?:доплат[а-я]*|нее|них|этого)) /.test(w); };
  /* text уходит в переписку, q — сам вопрос без приветствия и вводных: на него и отвечают */
  const deliver = (v, text, q = text, ms) => {
    if (dealOf(v) === 'ask' && agrees(q)) { EV.agree(v.id, text); return; }
    if (anew(v)) v.k.off = false;
    EV.post(v.key, v.id, 'me', text); if (!EV.progHear(v.key, q)) respond(room(v.key) || v, q, ms);
  };
  function send(x) {
    const v = find(key()); if (!v || v.off) return;
    deliver(v, x); EV.talksLive(); down(); EV.persist();
  }

  /* написать из любого места, не открывая переписку: ответ придёт сам, событие ev:talk */
  const room = (x) => { const v = find(x); if (v) return v; const c = EV.talkCard(x); return c ? { ...c, id: x.split('/')[0], key: x, k: talkOf(x) } : null; };
  EV.sayTo = (x, text) => {
    const t = String(text || '').trim(), v = t && room(x); if (!v || v.off) return false;
    deliver(v, t); EV.persist(); return true;
  };
  EV.typingTo = (x) => typing(x); EV.typers = typers;

  /* выбрали: сообщаем об этом сами, если ещё не писали, и он один раз отвечает. Пока выбор можно вернуть, молчим */
  const thanks = (v, ms) => {
    const n = (a, b) => (solo(v) ? a : b), day = S.brief.dateMode === 'date', at = EV.whenPrep(), send1 = `договор ${n('пришлю', 'пришлём')} ${till(v)}`; talkOf(v.key).th = 1;
    EV.reply(v.key, v.id, `Спасибо, что выбрали ${n('меня', 'нас')}! ${day ? nth(v, [`${cap(at)} за вами, ${send1}.`, `${cap(send1)}, ${at} за вами.`, `${cap(at)} за вами. ${cap(send1)}, подписать можно электронно.`]) : nth(v, [`Назовите точную дату, и ${n('закреплю', 'закрепим')} её за вами.`, `Как определитесь с датой, напишите, ${n('закреплю', 'закрепим')} её за вами.`])}`, { th: 1, ms, ...(day && v.id !== 'agency' ? { f: S.brief.date, dq: EV.dayKey(), ...(EV.avail(v.key).st ? {} : { av: 'free', dk: EV.dayKey() }) } : {}) });
  };
  /* агентству, которое сметы ещё не видело, она уходит вместе с выбором */
  const noSm = (v) => v.id === 'agency' && !(S.agency || {})[v.key.slice(7)] && !v.k.msgs.some((m) => m.pr);
  const smTxt = () => `${low(P().w.nom)}, ${S.brief.dateMode === 'none' ? '' : `${EV.whenTxt()}, `}${EV.guestsTxt(S.brief.guests)}, ${money(EV.est().work)}`;
  const settle0 = EV.settle;
  EV.settle = (x) => {
    const [c, i] = x.split('/'), old = EV.settled(x), on = c === 'agency' ? EV.cur() !== 'project' : EV.isOnOf(c, i) || EV.cur() === 'item', from = settle0(x), k = talkOf(x), v = !old && !S.past && i !== 'own' && !k.off && !k.th && room(x); if (!v || !EV.settled(x) || dealOf(v)) return from;
    if (k.msgs.some((m) => m.w === 'me') && !noSm(v)) thanks(v, on ? 2600 : 7600); else S.outs = [...(S.outs || []).filter((o) => o.key !== x), { key: x, at: Date.now() + (on ? 300 : 7400) }];
    EV.persist(); return from;
  };
  /* наше «выбираем вас» уходит, когда вернуть выбор уже нельзя: подсказка с «Вернуть» погасла или с неё ушли. На странице варианта такой подсказки нет */
  const sendPicks = () => {
    const now = Date.now(), calm = !$('#toasts').firstChild, L = (S.outs || []).filter((o) => o.at <= now || (calm && o.at - now < 5900)); if (!L.length) return; S.outs = S.outs.filter((o) => !L.includes(o));
    const at = EV.whenPrep(), t = S.brief.dateMode === 'date' ? `Выбираем вас на ${at}. Пришлите, пожалуйста, договор.` : at ? `Выбираем вас. Точный день ${at} назовём чуть позже.` : 'Выбираем вас. С датой ещё определяемся.';
    L.map((o) => room(o.key)).filter((v) => v && !v.off && !dealOf(v) && EV.settled(v.key)).forEach((v) => {
      const me = v.k.msgs.some((m) => m.w === 'me'), [t1, ...t2] = t.split(/(?<=\.) /);
      if (noSm(v)) EV.post(v.key, v.id, 'me', `${me ? '' : 'Здравствуйте! '}${[t1, `Отправляем смету: ${smTxt()}.`, ...t2].join(' ')}`, { pr: 1 }); else if (!me) EV.post(v.key, v.id, 'me', `Здравствуйте! ${t}`);
      if (!talkOf(v.key).th) thanks(v, 2600);
    });
    EV.talksLive(); EV.drawTabs(); EV.persist();
  };
  ACT.talkPick = (el) => {
    if (el.dataset.v.startsWith('agency/')) { ACT.agTake({ dataset: { v: el.dataset.v.slice(7) } }); return; }
    const x = el.dataset.v, v = find(x), c = { ...S.chosen }; if (!v) return; if (!v.on) EV.snap(); const u = S.undo;
    ACT.take(el); if (v.on || !EV.settled(x) || $('#toasts').firstChild) return;
    EV.toast(ty(`${esc(v.name)} в смете. Всего${NB}${money(EV.total())}`), { btn: 'Вернуть', ms: 7000, onBtn: () => { const { mine } = S.b; S.undo = u; EV.unsnap(); S.b.mine = mine; S.chosen = c; EV.redraw(); } });
  };
  /* раздел возвращается в ряды: выбрать можно и другого */
  ACT.talkOff = (el) => { nav('project'); ACT.unpick({ dataset: { v: el.dataset.v.split('/')[0] } }); };
  /* готовое сообщение встаёт в поле: его можно поправить и отправить. На телефоне клавиатура сама не выезжает */
  ACT.talkHi = (el) => {
    const t = $('#tkT'), v = find(el.dataset.v), s = v && (starters(v)[+el.dataset.i] || [])[1]; if (!t || !s) return;
    if (matchMedia('(hover: hover)').matches) { t.focus({ preventScroll: true }); t.select(); document.execCommand('insertText', false, s); }
    else { t.value = s; t.dispatchEvent(new Event('input')); }
  };
  /* занятого убирают отсюда и из рядов; стоял в смете — на его место встаёт другой, а «Вернуть» возвращает и его, и прежнюю смету */
  ACT.talkHide = (el) => {
    const x = el.dataset.v, r = find(x) && EV.hideIt(...x.split('/')); if (!r) return;
    if (r.ok) nav('messages', { replace: true });
    EV.toast(ty(esc(r.t)), r.ok ? { btn: 'Вернуть', ms: 7000, onBtn: () => { const f = EV.total(); r.back(); if (EV.cur() === 'messages') nav(`messages/${x}`, { replace: true }); else EV.redraw({ from: f }); } } : {});
  };
  ['ev:touch', 'ev:avail'].forEach((n) => document.addEventListener(n, () => EV.talksLive()));

  /* ---------------- Брифик: главное из всех переписок и одно сообщение сразу нескольким ---------------- */
  const B = () => (S.bf = S.bf || { L: [] }), tailB = () => B().L[B().L.length - 1], canWrite = (v) => !v.off && dealOf(v) !== 'no', norm = (t) => String(t).toLowerCase().replace(/ё/g, 'е').replace(/\s/g, ' ');
  const sents = (t) => String(t || '').replace(/^Здравствуйте[!,.]\s*/, '').replace(/^Спасибо, что написали[.,]\s*/, '').replace(/([.!?])\s+(?=[А-ЯЁA-Z«\d])/g, '$1\n').split('\n').map((y) => y.trim()).filter(Boolean), bare = (t) => t.replace(/^(?:Да|К сожалению|Увы), /, '').replace(/[.!]+$/, '');
  const WAITS = /^(?:Пришлите|Назовите|Напишите|Расскажите|Выберите|Скажите|Поставьте|Отметьте|Поменяйте)(?=[\s,])/, isoTxt = (f) => `${+f.slice(8)}${NB}${EV.MGEN[+f.slice(5, 7) - 1]}`;
  const meet = (v, i) => ({ venue: ['просмотр', 'просмотра'], catering: ['дегустация', 'дегустации'] }[v.id] || ['созвон', 'созвона'])[i];
  /* суть ответа: первая содержательная фраза, не вопрос и не «Конечно» */
  const gistOf = (m) => { const L = sents(m.t).filter((y) => !/\?$|^(?:Спасибо, что выбрали|Посмотрели смету|Увидел[аи]?, что вы планируете|Возьмём .+ под ключ)/.test(y)); return bare(L.find((y) => /\s/.test(y)) || L[0] || ''); };
  /* ответ о датах: свободен или занят, какими бы словами он это ни написал; занят — вместе с днями, которые предложил взамен */
  const dayGist = (v, Th) => {
    const t = dayTxt(v), m = EV.avail(v.key).st === 'busy' && !/^Не /.test(t) && Th.filter((y) => y.av === 'busy' && y.nd && !stale(y)).pop(), D = ((m && m.nd) || []).map((d) => new Date(`${d}T00:00`));
    return D.length ? `${t.replace(/^(Занят\S*)\s(.+)$/, (_, w, at) => `${at} ${low(w)}`)}, ${D.length > 1 ? 'свободны' : 'свободно'} ${EV.daysTxt(D)}` : t;
  };
  /* рядом с фразой о дате вежливые ответы не нужны */
  const POLITE = /^(?:учт|Принял[аи]?, учт|Хорошо$|Хорошо, (?:на связи|буд)|Всегда пожалуйста|Появятся вопросы|Слушаю вас|На связи|(?:Конечно, )?спрашивайте)/i;
  /* главное из переписки и что ждёт ответа заказчика */
  const gist = (v) => {
    const M = v.k.msgs, d = dealOf(v), z = last(v.k), Th = M.filter((m) => m.w === 'them' && m.t), New = Th.filter((m) => M.indexOf(m) > M.map((y) => y.w).lastIndexOf('me')), them = Th[Th.length - 1], mine = z && z.w === 'me', vis = visit(v.key), sum = cost(v), when = S.brief.dateMode === 'date' ? EV.whenPrep() : '';
    if (d === 'ask') return { done: 'Дата свободна', need: `Доплата ${money(v.d.plus)}, согласны?`, hot: 2 };
    if (d === 'no') return { done: 'Дата занята', need: `Выбрать ${EV.otherOf(v.id)}`, hot: 2 };
    const met = vis ? `${meet(v, 0)} ${vis}` : '', A = New.flatMap((m) => sents(m.t)), day = Th.some((m) => m.av && !stale(m)) ? dayGist(v, Th) : Th.some(stale) ? dayTxt(v) || unasked(v.key) : '', head1 = New.filter((m) => !stale(m) && !(day && m.av)).map(gistOf).filter((y) => y && !(day && POLITE.test(y))).slice(0, day ? 1 : 2), whole = v.id === 'agency' && them && M.some((m) => m.pr) && `Под ключ за ${money(sum)}`;
    const done = holds(v) || d === 'ok' ? [when, sum ? money(sum) : '', met].filter(Boolean).join(', ') : typing(v.key) ? 'Печатает…' : mine ? 'Ждём ответ' : met || [whole, day, ...head1].filter(Boolean).map(cap).join('. ');
    /* занят в наш день или день уже прошёл: ответа от нас он не ждёт */
    const q = S.past || mine || !them || later.test(them.t) || EV.avail(v.key).st === 'busy' ? '' : New.some((m) => m.b === 'visit') || /предлага(?:ю|ем) созвониться/.test(them.t) ? (vis ? '' : `Выбрать время ${meet(v, 1)}`) : A.find((y) => /\?$/.test(y)) || A.find((y) => WAITS.test(y)) || '';
    return { done: cap(done), need: bare(q.replace(/(?::|, (?=(?:и )?(?:добав|подбер|закреп|пришл|провер|учт|включ|предлож|посчит|встрет))).*$/, '')), hot: q ? 1 : 0 };
  };
  const told = () => {
    const ord = groups().flat(), L = rooms().filter((v) => v.k.msgs.length && (!v.off || dealOf(v) === 'no'));
    /* Брифик пересказал, что подрядчик свободен: человек это услышал, и на карточке стоит то же самое */
    L.forEach((v) => { if (v.k.msgs.some((m) => m.av === 'free' && !stale(m))) EV.hear(v.key); });
    return L.map((v) => ({ v, g: gist(v) })).sort((a, b) => b.g.hot - a.g.hot || ord.indexOf(a.v.id) - ord.indexOf(b.v.id));
  };
  const board = (L) => { if (!L.length) return ''; const hot = L.some((r) => r.g.need); return `<div class="bfd__b${hot ? '' : ' bfd__b--2'}"><div class="bfd__h" aria-hidden="true"><span>${L.every((r) => r.v.id === 'agency') ? 'Агентство' : 'Подрядчик'}</span><span>Главное</span>${hot ? '<span>Ждёт вашего ответа</span>' : ''}</div>${L.map(({ v, g }) => `<button class="bfd__r" type="button" data-act="talk" data-v="${v.key}">${av(v)}<span class="bfd__n"><b>${ty(esc(v.name))}</b><small>${esc(v.role)}</small></span><span class="bfd__s">${ty(esc(g.done))}</span>${hot ? `<span class="bfd__w">${ty(esc(g.need))}</span>` : ''}</button>`).join('')}</div>`; };
  const alone = () => { const R = rooms().filter(canWrite); return R.length === 1 && R[0].id !== 'agency' ? R[0] : null; };
  const can = () => `Скажите, что спросить или передать, и я\u00a0отправлю${alone() ? '' : ' это сразу всем или тем, кого назовёте'}.`;
  const sumUp = () => { const L = told(); return `<div class="bfd__t"><p>${ty(L.length ? `Здесь главное из ${alone() ? 'переписки' : 'всех переписок'}. ${can()}` : rooms().some(canWrite) ? `Вы ещё никому не писали. ${can()} ${alone() ? 'Ответ покажу' : 'Ответы соберу'} здесь.` : 'Писать пока некому: в смете никого нет.')}</p></div>${board(L)}`; };
  /* письмо до отправки: кому, что и одна кнопка; после отправки там же ответы */
  const letter = (m) => { const L = m.to.map((x) => room(x)).filter(Boolean); return `<p>${ty(esc(m.note || 'Проверьте, и я отправлю.'))}</p><div class="bfd__d"><div class="bfd__to" role="group" aria-label="Кому">${L.map((v) => `<button class="bfd__p" type="button" data-act="bfOff" data-v="${v.key}" aria-label="Убрать: ${esc(v.name)}"${L.length < 2 ? ' disabled' : ''}>${av(v)}<span>${ty(esc(v.name))}</span>${L.length < 2 ? '' : icon('i-close', 14)}</button>`).join('')}</div><label class="sr" for="bfT">Текст сообщения</label><textarea class="bfd__x" id="bfT" rows="1">${esc(m.t)}</textarea><button class="btn btn--dark btn--sm" type="button" data-act="bfSend">Отправить</button></div>`; };
  const sentCard = (m) => {
    const R = m.to.map(([x, n]) => { const v = room(x); return v && { v, t: v.k.msgs.slice(n + 1).filter((y) => y.w === 'them' && y.t).map((y) => y.t.replace(/^Здравствуйте[!,.]\s*/, '')).join(' '), dots: typing(x) }; }).filter(Boolean), n = R.filter((r) => r.t).length;
    return `<p>${n && n === R.length ? (n > 1 ? 'Ответили все.' : 'Ответ пришёл.') : n ? `Ответили ${n} из ${R.length}.` : `Отправил. ${R.length > 1 ? 'Ответы появятся' : 'Ответ появится'} здесь.`}</p><div class="bfd__d bfd__d--s"><p>${ty(esc(m.t))}</p>${R.map(({ v, t, dots }) => `<button class="bfd__a" type="button" data-act="talk" data-v="${v.key}">${av(v)}<span><b>${ty(esc(v.name))}</b><small>${ty(esc(t || (dots ? 'Печатает…' : 'Ждём ответ')))}</small></span></button>`).join('')}</div>`;
  };
  const bfItem = (m, i, A) => {
    if (m.w === 'u') return `<div class="tm tm--me"><p>${ty(esc(m.t))}</p></div>`;
    const live = (h) => `<div data-s="${i}">${h}</div>`;
    return `<div class="bfd__t">${i === A.length - 1 && !think ? EV.bfSvg() : ''}${m.w === 'd' ? letter(m) : m.w === 's' ? live(sentCard(m)) : `${m.t.map((x) => `<p>${ty(esc(x))}</p>`).join('')}${(m.v || []).length ? EV.vsHTML(m.v) : ''}${m.rows ? live(board(told().filter((r) => m.rows.includes(r.v.key)))) : ''}`}</div>`;
  };
  const bfHead = () => `${back}<div class="tk__who tk__bn">${EV.bfSvg()}<b>Брифик</b></div>`;
  const bfFeed = () => `${EV.nudgeHTML()}<div id="bfS" aria-live="off">${sumUp()}</div>${B().L.map(bfItem).join('')}${think ? `<div class="bfd__t">${EV.bfSvg('is-think')}</div>` : ''}`;
  /* всем написали другое число гостей или другой день, а в проекте осталось прежнее */
  const lag = () => {
    const m = B().L.filter((y) => y.w === 's').pop(), b = S.brief, g = m && !S.past && !/\?/.test(m.t) ? EV.got(m.t) : {};
    return g.guests && g.guests !== b.guests && /(?:^|[^а-яё])нас(?:[^а-яё]|$)|гост|человек/i.test(m.t) ? [`Поставьте ${EV.guestsTxt(g.guests)}`] : g.dateMode === 'date' && b.dateMode === 'date' && g.date && g.date !== b.date ? [`Поставьте дату ${isoTxt(g.date)}`] : [];
  };
  const bfHints = () => {
    const R = rooms().filter(canWrite), b = S.brief, one = alone(), quiet = !one && R.some((v) => v.k.msgs.length && last(v.k).w === 'me' && !typing(v.key)) ? ['Кто ещё не ответил?'] : []; if (!R.length) return [];
    const all = led() && !EV.agNow() ? 'агентств' : 'всех', day = `Спросите у ${all}, ${b.dateMode === 'date' ? `свободны ли они ${EV.whenPrep()}` : !b.dateMode || b.dateMode === 'none' ? 'на какие даты они свободны' : `какие дни у них свободны ${EV.whenPrep()}`}`;
    if (one) {
      const free = gv(one.id === 'venue' ? { g: 'f' } : objOf(one.key), ['свободен', 'свободна', 'свободно', 'свободны']), at = !b.dateMode || b.dateMode === 'none' ? '' : ` ${EV.whenPrep()}`;
      return S.past ? ['Поблагодарите', 'Попросите прислать акт'] : [...lag(), S.sentAt || EV.avail(one.key).st ? 'Попросите прислать договор' : `Спросите, ${b.dateMode === 'date' ? `${free} ли` : `когда ${free}`} ${EV.nx(one.name)}${at}`, 'Узнайте, что входит в цену'];
    }
    return S.past ? ['Поблагодарите всех', 'Попросите всех прислать акт'] : S.sentAt ? [...lag(), 'Попросите всех прислать договор', ...quiet, 'Узнайте у всех, что входит в цену'] : [...lag(), day, `Узнайте у ${all}, что входит в цену`, ...quiet];
  };
  const bfChips = () => { const z = tailB(); if (think || (z && z.w === 'd')) return ''; const said = B().L.filter((m) => m.w === 'u').map((m) => norm(m.t).replace(/[?.! ]+$/, '')), L = z && z.c && z.c.length ? z.c : bfHints().filter((t) => !said.includes(norm(t).replace(/[?.! ]+$/, ''))).slice(0, 2); return L.slice(0, 3).map((t) => `<button class="chip" type="button" data-act="bfAsk" data-v="${esc(t)}">${ty(esc(t))}</button>`).join(''); };
  /* сводка и ответы живые, а письмо, которое правят, не трогаем */
  const bfLive = () => { const s = $('#bfS'); if (!s) return; s.innerHTML = sumUp(); EV.$$('[data-s]', $('#tkI')).forEach((e) => { const m = B().L[e.dataset.s]; if (m) e.innerHTML = m.w === 's' ? sentCard(m) : board(told().filter((r) => (m.rows || []).includes(r.v.key))); }); $('#tkQ').innerHTML = bfChips(); };
  const letterWire = () => {
    const t = $('#bfT'); if (!t) return; const h = () => { t.style.height = 'auto'; t.style.height = `${t.scrollHeight}px`; };
    t.addEventListener('input', () => { const m = tailB(); if (m && m.w === 'd') { m.t = t.value; EV.persist(); } h(); $('[data-act="bfSend"]').disabled = !t.value.trim(); }); h();
  };
  const bfDraw = () => { if (key() !== BF || !$('#tkI')) return; $('#tkI').innerHTML = bfFeed(); $('#tkQ').innerHTML = bfChips(); letterWire(); };

  /* ---------------- «спросите у ведущего и фотографа, …»: начало фразы это дело и адресаты, остальное текст ---------------- */
  const re = (w) => new RegExp(`^(?:${w})$`), END = '(?![а-яё])';
  const VERB = [['ask', re('спроси(?:те|ть)?|узна(?:й|йте|ть)|уточни(?:те|ть)?|выясни(?:те|ть)?')], ['beg', re('попроси(?:те|ть)?|запроси(?:те|ть)?')], ['mind', re('напомни(?:те|ть)?')], ['thx', re('поблагодари(?:те|ть)?')], ['tell', re('напиши(?:те)?|написать|переда(?:й|йте|ть)|сообщи(?:те|ть)?|скажи(?:те)?|сказать|предупреди(?:те|ть)?|ответь(?:те)?|ответить|разошли(?:те)?|разослать|отправь(?:те)?|отправить|свяжись|свяжитесь|связаться')], ['let', re('пусть')]];
  const ALLW = re('всем|всех|каждому|каждого|подрядчикам|подрядчиков|исполнителям|исполнителей|команде'), PRON = re('им|ему|ей|их|его|ее|них|него|нее'), PREP = re('у|к|ко|для|с|со|от|в|во'), SOFT = re('брифик|пожалуйста|плиз|можешь|можете|можно|надо|нужно|давай|давайте|а|и|ну|но|теперь|тогда|еще|сразу|также|тоже|только|именно|сообщение|сообщения|письмо|наш(?:ему|его|ей|им|их|у)?|мо(?:ему|его|ей|им|их|ю)|одно|одинаковое|хочу|хотим|хотел[аи]?|мне|нам|бы|привет|здравствуйте');
  const ROLE = [['venue', /^(?:площад(?:к|ок)|ресторан|усадьб|лофт|зал(?:у|а)?$|шатр)/], ['catering', /^(?:кейтеринг|повар)/], ['host', /^(?:ведущ|тамад)/], ['photo', /^фотограф(?:|а|у|ом|ам|ов|ами|ы|е)$/], ['video', /^(?:видео(?:граф|оператор)|оператор)/], ['music', /^(?:диджей|дидже|ди-джей|dj$|музыкант|вокалист|саксофонист|групп|певиц|певц|певец)/], ['coord', /^координатор/], ['decor', /^(?:декоратор|флорист|оформител)/], ['tech', /^(?:техник|прокат|звуковик|звукорежисс|световик)/], ['transfer', /^(?:водител|автобус|трансфер|перевозчик)/], ['agency', /^агентств/]];
  const GEN = { venue: 'Площадки', catering: 'Кейтеринга', host: 'Ведущего', photo: 'Фотографа', video: 'Видеографа', music: 'Музыкантов', coord: 'Координатора', decor: 'Декоратора', tech: 'Техники', transfer: 'Трансфера', agency: 'Агентства' };
  /* «Что передать ведущему и фотографу?»: видно, кому уйдёт */
  const DAT = { venue: 'площадке', catering: 'кейтерингу', host: 'ведущему', photo: 'фотографу', video: 'видеографу', music: 'музыкантам', coord: 'координатору', decor: 'декоратору', tech: 'прокату' };
  const datOf = (to) => and([...new Set(to.map((x) => { const v = room(x); return !v ? '' : v.id === 'agency' ? (to.length > 1 ? 'агентствам' : 'агентству') : /^DJ /.test(v.name) ? 'DJ' : DAT[v.id]; }))].filter(Boolean));
  /* в именительном это уже текст, а не адресат: «напишите всем, фотограф придёт раньше» */
  const NOMI = re('площадка|ресторан|кейтеринг|ведущий|ведущая|тамада|фотограф|видеограф|оператор|видеооператор|диджей|ди-джей|dj|музыкант|вокалист|вокалистка|саксофонист|группа|координатор|декоратор|флорист|техник|прокат|водитель|автобус|трансфер|агентство'), NOM1 = /^(?!(?:ресторан|кейтеринг|прокат|автобус|трансфер|агентство|dj)$)/;
  const MANY = /(?:ам|ям|ами|ями|ов|ок|ев|телей|ущих|ущим|ущие|ущими|агентств)$/, GENR = /^(?:кавер|студи|фотостуди|мастерск|усадьб|лофт|веранд|террас|пространств|особняк|клуб|дуэт|трио|квартет|бюро)/, NOTN = /^ни(?:кто|кого|кому|кем|когда|куда|как)$/;
  const GENW = /^(?:ресторан|усадьба|лофт|зал|мастерская|студия|фотостудия|прокат|группа|кавер|кейтеринг|банкетный|двор|дом|дача|сад|парк|отель|клуб|яхт|веранда|терраса|пространство|особняк|беседка|dj|вокалист|вокалистка|саксофонист|дуэт|трио|квартет|агентство|бюро|шатер|большой|камерный|проект)$/;
  const toks = (raw) => [...raw.matchAll(/[а-яёa-z0-9]+(?:-[а-яёa-z0-9]+)*/gi)].map((m) => ({ r: m[0], w: norm(m[0]), i: m.index, e: m.index + m[0].length }));
  const byName = (t, R) => (!t || NOTN.test(t.w) ? [] : R.filter((v) => (norm(v.name).replace('mirra', 'mirra мирра').match(/[а-яa-z]{3,}/g) || []).filter((y) => !GENW.test(y)).map((y) => y.replace(/(?:ый|ий|ой|ая|яя|ое|ее|ые|ие|[аяоеуыиюйь])$/, '')).some((s) => s.length > 2 && t.w.startsWith(s) && t.w.length - s.length < 4 && (s.length > 4 || /^[А-ЯЁA-Z]/.test(t.r)))));
  const one1 = (L) => (L.length < 2 ? L : [L.find((v) => v.on) || L.find((v) => v.k.msgs.length) || L[0]]);
  /* агентства стоят на странице проекта: написать можно и тому, с кем ещё не переписывались */
  const people = () => { const L = rooms(); return S.sentAt ? L : [...L, ...agKeys().filter((x) => !L.some((v) => v.key === x)).map(room)]; };
  const parse = (raw) => {
    const R = people(), T = toks(raw), r = { kind: '', to: [], but: [], miss: [], all: 0, rest: 0, pron: 0, who: '', hit: 0 };
    const gap = (i) => (T[i] ? raw.slice(i ? T[i - 1].e : 0, T[i].i) : ''), soft = (j) => { while (T[j] && SOFT.test(T[j].w)) j += 1; return j; }, live = (L) => L.filter(canWrite);
    /* «Две ладони»: первое слово короткое, узнаём по второму */
    const named = (j) => { const N = byName(T[j], R); if (N.length || !T[j + 1] || /[,;:.!?]/.test(gap(j + 1))) return [N, j]; const M = byName(T[j + 1], R).filter((v) => norm(v.name).startsWith(T[j].w.slice(0, 2))); return [M, j + 1]; };
    /* роль, имя или роль с именем: «фотографу», «Лавровой», «студии «Лента света»» */
    const person = (i, nom) => {
      const t = T[i]; if (!t || (!nom && NOMI.test(t.w) && NOM1.test(t.w))) return null;
      const z = ROLE.find(([, y]) => y.test(t.w)), gen = !z && GENR.test(t.w); let [N, j] = z || gen ? (/[,;:.!?]/.test(gap(i + 1)) ? [[], i] : named(i + 1)) : named(i);
      if (z) N = N.filter((v) => v.id === z[0]);
      if (N.length) { while (T[j + 1] && !/[,;:.!?]/.test(gap(j + 1)) && byName(T[j + 1], N).length) { j += 1; N = byName(T[j], N); } return { id: N[0].id, L: one1(live(N)), e: j, v: N[0] }; }
      if (!z) return null; let L = live(R.filter((v) => v.id === z[0])); if (!L.length && z[0] === 'catering' && EV.feeds()) L = live(R.filter((v) => v.id === 'venue')); return { id: z[0], L: MANY.test(t.w) ? L : one1(L), e: i };
    };
    const put = (p, o = r) => { if (p.L.length) o.to.push(...p.L.map((v) => v.key)); else { o.miss.push(p.id); if (p.v) o.shut = p.v; } };
    let cut = 0, neg = 0, i = 0;
    for (; i < T.length;) {
      const t = T[i], w = t.w, g = gap(i), n = T[i + 1], vb = VERB.find(([, y]) => y.test(w)); if (r.hit && /[:—–]/.test(g)) break;
      if (vb && (!r.kind || !r.hit || (T[i - 1].w === 'и' && vb[0] !== 'tell'))) { [r.kind] = vb; r.verb = w; cut = t.e; i += 1; continue; }
      const q = T.slice(i, i + 9).map((y) => y.w).join(' ').match(/^(?:тем|тех|всем|всех|кто|кому) кто (?:(?:еще|мне|нам|пока|до сих пор|так и) )*(не (?:ответил[аи]?|отвечает|отвечал[аи]?|написал[аи]?)|молчит|молчат|ответил[аи]?|написал[аи]?|подтвердил[аи]?)/);
      if (q && r.kind) { r.who = /^(?:не|мол)/.test(q[1]) ? 'me' : 'them'; r.hit = 1; i += q[0].split(' ').length; cut = T[i - 1].e; continue; }
      if (ALLW.test(w)) {
        if (n && !/[,:;.]/.test(gap(i + 1)) && /^(?:гост|друз|подруг|родствен|родител|коллег|сотрудник|участник|люд)/.test(n.w)) return null;
        if (n && !/[,:;.]/.test(gap(i + 1)) && (/^остальн/.test(n.w) || person(i + 1))) { i += 1; continue; }
        r.all = 1; r.hit = 1; cut = t.e; i += 1; continue;
      }
      if (/^остальн(?:ым|ых)$/.test(w)) { r.rest = 1; r.hit = 1; cut = t.e; i += 1; continue; }
      if (/^(?:кроме|исключая|без|минус)$/.test(w) && person(soft(i + 1))) { neg = 1; cut = t.e; i += 1; continue; }
      if (!r.hit && PRON.test(w)) { r.pron = 1; r.hit = 1; cut = t.e; i += 1; continue; }
      if (PREP.test(w)) { const j = soft(i + 1), m = T[j]; if (!m || !(ALLW.test(m.w) || /^остальн/.test(m.w) || (!r.hit && PRON.test(m.w)) || person(j)) || (r.hit && !neg && (r.all || (/,/.test(g) && !/^(?:у|к|ко)$/.test(w))))) break; i += 1; continue; }
      const p = (neg || !r.all) && person(i, r.kind === 'let'); if (p) { if (neg) r.but.push(...p.L.map((v) => v.key)); else put(p); r.hit = 1; cut = T[p.e].e; i = p.e + 1; continue; }
      if (!SOFT.test(w)) break; i += 1;
    }
    r.head = norm(raw.slice(0, i < T.length ? T[i].i : raw.length)); r.text = i < T.length ? raw.slice(cut) : '';
    if (r.kind && !r.hit) {
      /* адресат в конце: «есть ли парковка у площадки», «гостей будет 25, ведущему и фотографу» */
      const group = (s) => { const o = { to: [], miss: [], all: 0 }; let j = s; while (j < T.length) { const w = T[j].w, p = person(j); if (ALLW.test(w)) o.all = 1; else if (p) { put(p, o); j = p.e; } else if (!PREP.test(w) && !SOFT.test(w)) return null; j += 1; } return o.all || o.to.length || o.miss.length ? o : null; };
      for (let s = i + 1; s < T.length && !r.hit; s += 1) if (/^(?:у|к|ко)$/.test(T[s].w) || /,/.test(gap(s)) || (r.kind !== 'ask' && ALLW.test(T[s].w)) || (r.kind === 'tell' && /(?:[ую]|е|ам|ям|ой)$/.test(T[s].w))) { const o = group(s); if (o) { Object.assign(r, o, { hit: 1 }); r.text = raw.slice(cut, T[s - 1].e); } }
      /* адресат внутри вопроса: «свободен ли фотограф 5 июня», «есть ли у ведущего костюм» */
      const inside = r.kind === 'ask' || /^[\s,]*(?:чтобы?|пусть)\s/i.test(r.text);
      for (let j = i; inside && j < T.length && !r.hit; j += 1) {
        const at = T[j].w === 'у' ? j + 1 : j, any = T[j].w === 'все' || (at > j && T[at] && T[at].w === 'всех'), p = !any && (at > j || NOMI.test(T[j].w) || /^[А-ЯЁ]/.test(T[j].r)) && person(at, 1); if (!p && !any) continue;
        let e = any ? at : p.e; if (any) r.all = 1; else put(p); r.hit = 1;
        while (p && T[e + 1] && T[e + 1].w === 'и') { const y = person(e + 2, 1); if (!y) break; put(y); e = y.e; }
        r.text = `${raw.slice(cut, T[j].i)}${at > j ? 'у них' : 'они'}${raw.slice(T[e].e)}`;
      }
    }
    r.text = r.text.replace(/^[\s,.:;!?—–»”-]+/, '').replace(/^(?:пожалуйста|плиз)(?:[,\s]+|$)/i, '').replace(/[,\s]+(?:пожалуйста|плиз)(?=[\s.?!]*$)/i, '').trim();
    return r;
  };

  /* ---------------- из просьбы в письмо: «свободны ли они» → «Свободны ли вы» ---------------- */
  const FORM = { дадут: 'дадите', даст: 'дадите', хочет: 'хотите', хотят: 'хотите', может: 'можете', могут: 'можете', должен: 'должны', должна: 'должны', свободен: 'свободны', свободна: 'свободны', готов: 'готовы', готова: 'готовы', согласен: 'согласны', согласна: 'согласны', занят: 'заняты', занята: 'заняты', рад: 'рады', едят: 'едите', ест: 'едите' };
  const NOUN = /^(?:свет|цвет|банкет|букет|бюджет|буфет|билет|совет|ответ|привет|предмет|пакет|туалет|лет|нет|зачет|счет|отчет|маршрут|минут|формат|результат|салат|аппарат|сертификат|реквизит|лимит|визит|кредит|десерт|концерт|или|если|ли|были|опыт|торт|клиент|ассортимент|комплимент|инструмент|договорят)$/, IMPERS = /^(?:входит|входят|стоит|стоят|стан[еу]т|будет|будут|хватит|хватает|подходит|подходят|бывает|значит|идет|идут|пойдет|пройдет|зависит|происходит|произойдет|требует)$/;
  const NOW = /(?:[еую]т|ит|[ая]т)$/, isV = (l) => l.length > 3 && !NOUN.test(l) && (!!FORM[l] || NOW.test(l)), PAST = /[аяеиоуы]л[аи]?$/;
  const toYou = (w) => {
    const l = norm(w); if (FORM[l]) return FORM[l]; if (/^(?:да|отда|разда|сда|прода|переда|по)[ею]т$/.test(l) || /(?:бер|возьм|йд|прид|вез|вед|шл|начн|верн|жд|^ид)[еую]т$/.test(l)) return w.replace(/[еёую]т$/i, 'ёте');
    return PAST.test(l) ? w.replace(/л[аи]?$/i, 'ли') : w.replace(/гут$/i, 'жете').replace(/кут$/i, 'чете').replace(/[еёую]т$/i, 'ете').replace(/[ияа]т$/i, 'ите');
  };
  const you = (t, fact) => {
    const W = t.split(/([а-яё-]+)/i), n = (i) => (W[i] ? norm(W[i]) : ''), C = { у: 'вас', от: 'вас', для: 'вас', без: 'вас', о: 'вас', об: 'вас', на: 'вас', к: 'вам', ко: 'вам', с: 'вами', со: 'вами', за: 'вами', перед: 'вами' }; let did = 0;
    for (let i = 1; i < W.length; i += 2) {
      const w = n(i), p = n(i - 2), x = n(i + 2), join = !/[,.;:!?—]/.test(W[i + 1] || '');
      if (/^(?:он|она|они)$/.test(w)) {
        did = 1; W[i] = 'вы'; if (p === 'ли' && i > 4) { W[i - 4] = isV(n(i - 4)) || PAST.test(n(i - 4)) ? toYou(W[i - 4]) : W[i - 4]; continue; }
        for (let j = i + 2, c = 0; j < i + 8 && j < W.length; j += 2) { const y = n(j); if (FORM[y]) { W[j] = toYou(W[j]); c = 1; } else if (!c && (isV(y) || PAST.test(y))) { W[j] = toYou(W[j]); c = 1; } if (/[,.;:!?]/.test(W[j + 1] || '')) break; }
      } else if (/^(?:них|него|нее|ним|нему|ней|ними|нем)$/.test(w) && C[p]) { W[i] = C[p]; did = 1; }
      else if (/^(?:им|ему|ей)$/.test(w)) { W[i] = 'вам'; did = 1; }
      else if (/^(?:их|его|ее)$/.test(w)) { const obj = !x || !join || x.length < 3 || /(?:ть|ти)$/.test(x) || /(?:ть|ти)$/.test(p) || isV(x); W[i] = obj ? 'вас' : /[ая]$/.test(x) ? 'ваша' : /[ое]$/.test(x) ? 'ваше' : /[ыи]$/.test(x) ? 'ваши' : 'ваш'; did = 1; }
    }
    /* «когда приедут», «пришлют ли договор»: речь о том, кому пишем. «Работает ли кондиционер» и «что гости приедут» остаются как есть */
    for (let i = 1; !fact && !did && i < W.length; i += 2) {
      const l = n(i), x = n(n(i + 2) === 'ли' ? i + 4 : i + 2), d = (W[i + 1] || '').trim() || /\d/.test(W[i + 1] || ''); if (!isV(l) || IMPERS.test(l)) continue;
      if (!x || d || /^(?:в|во|до|на|с|со|за|от|из|к|ко|по|о|об|для|без|через|и|или|нам|мне|нас|это|все|весь|свой|свое|свои|свою|завтра|сегодня|договор|эскиз|фото|фотографии|видео|счет|смету|меню|список|сценарий|прайс|предоплату|аванс|скидку)$/.test(x) || /(?:ть|ти)$/.test(x)) { W[i] = toYou(W[i]); did = 1; } break;
    }
    return W.join('');
  };
  const IMP = Object.fromEntries('присла пришлите,высла вышлите,отправи отправьте,скину скиньте,подтверди подтвердите,позвони позвоните,перезвони перезвоните,ответи ответьте,написа напишите,приеха приезжайте,приезжа приезжайте,подъеха подъезжайте,прий приходите,приш приходите,подготови подготовьте,приготови приготовьте,посчита посчитайте,рассчита рассчитайте,показа покажите,рассказа расскажите,назва назовите,придержа придержите,привез привезите,взя возьмите,уч учтите,учес учтите,сдела сделайте,провери проверьте,постави поставьте,добави добавьте,убра уберите,нача начните,закончи закончите,сообщи сообщите,уточни уточните,предложи предложите,подписа подпишите,согласова согласуйте,остави оставьте,верну верните,поменя поменяйте,перенес перенесите,бы будьте,да дайте,помо помогите,подобра подберите,снизи снизьте,сня снимите,снима снимайте,сыгра сыграйте,спе спойте,принес принесите,накры накройте,забра заберите,запиш запишите,записа запишите,помн помните,связа свяжите,встрети встретьте'.split(',').map((y) => y.split(' ')));
  const fin = (t, e = '.') => { const y = cap(t.trim().replace(/[\s.,;:]+$/, '')); return !y || /[?!…)]$/.test(y) ? y : `${y}${e}`; };
  const QW = new RegExp(`^(?:(?:в|во|до|на|с|со|за|от|из|к|по|о|об|для|через)\\s+)?(?:что|чего|чем|чему|чём|кто|кого|кому|кем|где|куда|откуда|когда|как|как(?:ой|ая|ое|ие|ого|их|ую|им|ом|ими)|сколько|скольки|скольких|почему|зачем|котор[а-яё]+)${END}`, 'i'), LI = new RegExp(`^(?:[а-яё-]+\\s+){1,4}ли${END}`, 'i'), ABOUT = /^(?:про|о|об|насч[её]т|по поводу)\s/i, SAID = /^(?:про|насч[её]т|по поводу)\s+(?:\S+\s+)+\S+(?:ый|ий|ое|ее|ые|ие)$/i, INF = new RegExp(`^(?!(?:дети|части|сети|пути|скатерт[ьи]|кроват[ьи]|печат[ьи]|мать|дочь|ночь|речь|помощь|часть|пять|шесть|десять|двадцать|тридцать|есть|опять|[а-яё]+ост[ьи])${END})(?:не\\s+)?[а-яё]+(?:ть|ти|чь)(?:ся|сь)?${END}`, 'i');
  const plead = (t) => {
    const x = t.replace(/^чтобы?\s+/i, '').replace(/^(?:он|она|они|вы)\s+/i, ''), past = x !== t, m = x.match(new RegExp(`^(не\\s+)?([а-яё]+?)(ть|ти|чь|ла|ли|л)(ся|сь)?${END}\\s*(.*)$`, 'is')), y = m && !m[1] && IMP[norm(m[2])];
    if (/^созвон/i.test(x)) return 'Давайте созвонимся. Когда вам удобно?';
    if (y) { const [, me = '', w = ''] = (m[5] || '').match(/^(мне|нам|меня|нас)(?![а-яё])\s*(.*)$/is) || ['', '', m[5]]; return fin(`${y}${m[4] ? 'сь' : ''}${me ? ` ${me}` : ''}, пожалуйста${w ? `, ${you(w)}` : ''}`); }
    /* «чтобы не опаздывал» → «чтобы вы не опаздывали»; «чтобы не было конкурсов» остаётся */
    if (past && m && /^л$/i.test(m[3]) && !/^бы$/i.test(m[2])) return fin(`Просим, чтобы вы ${low(m[1] || '')}${low(m[2])}ли${m[4] ? 'сь' : ''}${m[5] ? ` ${you(m[5])}` : ''}`);
    return fin(`${past ? 'Просим, чтобы' : 'Просим вас'} ${low(you(x))}`);
  };
  const compose = (kind, raw, L) => {
    const lit = raw.match(/^[«"“](.+)[»"”][.!?]?$/s); if (lit) return fin(lit[1]); const t = raw.trim().replace(/[\s.]+$/, '');
    if (kind === 'let') return fin(t.replace(/^[а-яё]+/i, toYou), '?');
    if (/^(?:большое\s+)?спасибо$/i.test(t)) return 'Спасибо вам!'; const th = /^(?:большое\s+)?спасибо(?:\s+(?:всем|вам))?[\s,.!]*(?:и\s+)?(?:(?:ещ[её]|также)\s+)?(что\s.+)$/i.exec(t); if (th) return `Спасибо! ${compose('tell', th[1], L)}`; if (kind === 'ask' && /^(?:свободн[а-я]+\s+)?дат[уы]$/i.test(t)) return S.brief.dateMode === 'date' ? `Свободны ли вы ${EV.whenPrep()}?` : 'Подскажите, пожалуйста, свободные даты.';
    if (kind === 'thx') return !t ? `Спасибо вам!${S.past ? ' Всё прошло отлично.' : ''}` : /^за\s/i.test(t) ? `Спасибо вам ${t}!` : fin(t);
    if (kind === 'mind' && !t) return 'Подскажите, пожалуйста, когда сможете ответить?';
    if (/^чтобы?\s/i.test(t) || (kind !== 'ask' && INF.test(t))) return plead(t);
    if (kind === 'mind') return fin(ABOUT.test(t) ? `Напоминаем ${low(t)}` : /^что\s/i.test(t) ? `Напоминаем, ${low(you(t, 1))}` : `Напоминаем: ${low(you(t, 1))}`);
    if (/скидк/i.test(t) && t.split(/\s+/).length < 4 && kind !== 'tell') return 'Подскажите, пожалуйста, возможна ли скидка?';
    if (kind === 'beg') return /^(?:о|об)\s+(?:встреч|созвон|звонк)/i.test(t) ? 'Давайте созвонимся. Когда вам удобно?' : fin(ABOUT.test(t) ? `Просим вас ${low(t)}` : `Пришлите, пожалуйста, ${low(you(t))}`);
    /* «про дресс-код бежевый»: текст уже дан */
    if (kind === 'tell' && SAID.test(t)) return fin(t.replace(ABOUT, ''));
    if (ABOUT.test(t)) return fin(`Расскажите, пожалуйста, ${low(t)}`);
    if (kind === 'tell' && (/^что\s/i.test(t) || !(LI.test(t) || QW.test(t)))) return fin(you(t.replace(/^что\s+/i, ''), 1));
    if (/^сколько\s+(?:(?:это|он|она|они|вс[её])\s+)?(?:стоит|стоят|будет стоить|бер[её]т|берут|возьм[её]т|возьмут|просит|просят)\??$/i.test(t)) return `Подскажите, пожалуйста, сколько ${L.length && L.every((v) => v.id === 'venue') ? 'стоит аренда' : 'стоят ваши услуги'}?`;
    const y = you(t); return LI.test(t) || (!QW.test(t) && (/\?$/.test(t) || y !== t)) ? fin(y, '?') : fin(`Подскажите, пожалуйста, ${low(y)}`, QW.test(t) ? '?' : '.');
  };
  /* здороваются с теми, кому ещё не писали; дату и гостей называют, если их нет в самом письме */
  const greet = (L, t) => {
    if (S.past || !L.some((v) => !v.k.msgs.length) || /^(?:здравствуйте|добрый|привет)/i.test(t)) return ''; const g = EV.got(t), b = S.brief, when = b.dateMode && b.dateMode !== 'none' && !(g.dateMode && g.dateMode !== 'none') ? ` ${EV.whenPrep()}` : '', n = g.guests || /гост|человек|персон/i.test(t) ? '' : ` на ${onG()}`;
    return `Здравствуйте! ${when || n ? `Планируем ${P().w.acc}${when}${n}. ` : ''}`;
  };
  const draft = (kind, text, to, note) => { const L = to.map((x) => room(x)).filter(Boolean), t = compose(kind, text, L).replace(/([а-яё\d»)]) (а|но) (?=[а-яё])/g, '$1, $2 '), hi = kind === 'thx' || /^Спасибо/.test(t) ? '' : greet(L, t); return { w: 'd', to, hi, t: hi + t, ...(note ? { note } : {}) }; };
  const parse0 = (raw) => { const w = toks(raw).find((t) => !SOFT.test(t.w)); return { kind: w && (VERB.find(([, y]) => y.test(w.w)) || [''])[0] }; };
  const say = (t, c) => ({ w: 'b', t: [t], ...(c ? { c } : {}) }), WHOM = { ask: ['У кого спросить?', 'У всех'], beg: ['Кого попросить?', 'Всех'], thx: ['Кого поблагодарить?', 'Всех'], tell: ['Кому написать?', 'Всем'], let: ['Кому написать?', 'Всем'], mind: ['Кому напомнить?', 'Всем'] };
  /* поручение: письмо, уточнение или ничего, если просят о другом */
  const order = (raw, old) => {
    const q = B().q, cut = raw.match(/^(.{4,}?)[,.;]\s+([^,.;]+)[.!]?$/s), tail = cut && !parse0(raw).kind && parse(cut[2]), r = tail && tail.kind && tail.hit && !tail.text ? { ...tail, text: cut[1] } : parse(old ? raw.replace(/^\s*добавь(?:те)?\s/i, 'и ').replace(/^\s*(?:убери|исключи)(?:те)?\s/i, 'без ') : raw); B().q = null; if (!r || /^(?:заявк|приглашени|смет|проект$)/.test(norm(r.text)) || (r.kind === 'let' && (!r.hit || !isV(norm(r.text.split(/\s/)[0]))))) return null; if (EV.isRude(r.text)) return say(EV.NOSEND);
    const R = people().filter(canWrite), has = (x) => R.some((v) => v.key === x), base = R.filter((v) => v.on || v.k.msgs.length).map((v) => v.key), z = B().L.filter((m) => m.w === 's').pop(), prev = old ? old.to : z ? z.to.map(([x]) => x) : [], lastW = (x) => (last(talkOf(x)) || {}).w;
    let to = r.who ? base.filter((x) => lastW(x) === r.who) : r.rest ? (r.to.length ? r.to.filter((x) => !talkOf(x).msgs.length) : base.filter((x) => !prev.includes(x))) : r.all || (!r.to.length && r.but.length) ? base : r.pron ? prev : r.to; to = [...new Set(to)].filter((x) => has(x) && !r.but.includes(x));
    const now = r.shut && EV.vendorOf(r.shut.id), gone = r.shut ? `${EV.nm(r.shut)}: переписка закрыта.${now && now.key !== r.shut.key ? ` В смете теперь ${EV.nm(now)}.` : ''}` : r.miss.map((k) => (rooms().some((v) => v.id === k && dealOf(v) === 'no') ? `Сначала выберите ${EV.otherOf(k)}.` : `${GEN[k]} в смете пока нет.`))[0];
    /* письмо открыто: «отправь всем», «напиши и фотографу» меняют только адресатов */
    if (old && r.kind === 'tell' && r.hit && !r.text) r.kind = '';
    if (!r.kind) {
      if (old && r.hit && !r.text) { const y = r.but.length && !r.all ? old.to.filter((x) => !r.but.includes(x)) : / (?:и|еще|также|тоже|добавь(?:те)?) /.test(` ${norm(raw)} `) ? [...new Set([...old.to, ...to])] : to; return y.length ? { ...old, to: y, note: gone || '' } : { ...old, note: gone || 'Нужен хотя бы один получатель.' }; }
      if (q && q.to) return draft(q.kind, raw, q.to.filter(has)); if (q && q.text && to.length) return draft(q.kind, q.text, to);
      if (!(r.hit && r.text && /:/.test(raw.slice(0, raw.length - r.text.length)))) return null; r.kind = 'tell';
    }
    if (!to.length) {
      if (gone) return say(gone); if (r.who) return say(r.who === 'me' ? (base.some((x) => lastW(x)) ? 'Ответили все, напоминать некому.' : 'Вы ещё никому не писали.') : 'Пока никто не ответил.'); if (!base.length) return r.hit || r.kind !== 'tell' ? say('Писать пока некому: в смете никого нет.') : null;
      if (r.kind === 'tell' && !r.hit && (/^(?:скаж|сказ|ответ)/.test(r.verb) || / (?:мне|нам) /.test(` ${r.head} `))) return null;
      const who = r.text.match(/^[а-яёa-z-]+(?:\s+[а-яёa-z-]+)?,?\s+(что(?:бы)?\s.+)$/is); const said = who && !/^чтобы?\s/i.test(r.text) ? who[1] : r.text; if (base.length === 1 && (said || ['thx', 'mind'].includes(r.kind))) return draft(r.kind, said, base); B().q = { kind: r.kind, text: said }; return say(WHOM[r.kind][0], [WHOM[r.kind][1]]);
    }
    if ((!r.text && !['thx', 'mind'].includes(r.kind)) || (/^(?:отправ|разош|разос)/.test(r.verb) && r.text.split(/\s+/).length < 5 && !/[\d?:]|^(?:что|чтобы?|спасибо)(?:\s|$)/i.test(r.text)) || (r.kind === 'tell' && ABOUT.test(r.text) && !SAID.test(r.text) && r.text.split(/\s+/).length < 5)) { B().q = { kind: r.kind, to }; return say({ ask: 'Что спросить?', beg: 'О чём попросить?' }[r.kind] || `Что передать ${datOf(to)}?`); }
    return draft(r.kind, r.text, to, gone ? `${gone} Остальным отправлю.` : '');
  };
  /* вопросы о самих переписках */
  const known = (text) => {
    const t = ` ${norm(text).replace(/[^а-яa-z0-9]+/g, ' ').trim()} `, L = told(), rows = (y, R) => ({ w: 'b', t: y ? [y] : [], ...(R.length ? { rows: R.map((r) => r.v.key) } : {}) }), none = () => say('Вы ещё никому не писали.');
    if (/ (?:не ответил[аи]?|не отвеча[а-я]+|молчит|молчат|ждем ответ[а-я]*|жду ответ[а-я]*) /.test(t)) { const R = L.filter(({ v }) => last(v.k).w === 'me'); return L.length ? rows(R.length ? 'Ждём ответ.' : 'Ответили все.', R) : none(); }
    if (/ (?:моего|нашего) ответа | (?:ждет|ждут) (?:от )?(?:меня|нас) | (?:мне|нам) (?:нужно |надо )?ответить /.test(t)) { const R = L.filter((r) => r.g.need); return L.length ? rows(R.length ? 'Вот кому нужен ваш ответ.' : 'Сейчас никто не ждёт вашего ответа.', R) : none(); }
    if (/ (?:телефон|номер)[а-я]* /.test(t)) { const y = rooms().find((v) => v.phone && toks(text).some((z) => byName(z, [v]).length || (ROLE.find(([, e]) => e.test(z.w)) || [])[0] === v.id)); if (y) return say(`${y.name}: ${y.phone}`); }
    if (/ (?:что|чем|как) (?:[а-я]+ ){0,2}(?:умее[а-я]+|може[а-я]+|помо[а-я]+|работае[а-я]+) /.test(t) && t.split(' ').length < 9) return say(`${L.length ? `Слежу за ${alone() ? 'перепиской' : 'всеми переписками'} и показываю главное. ` : ''}${can()}`);
    if (/^ (?:привет|здравствуйте|добрый день|добрый вечер|доброе утро)(?: брифик)? $/.test(t)) return say(`Здравствуйте! ${can()}`);
    if (!/ (?:договорил[а-я]+|ответил[аи]?|написал[аи]?|пишет|пишут|сводк[а-я]*|резюме|итог[а-я]*|нового|новост(?:и|ей)|диалог[а-я]*|переписк[а-я]*|переписок) | (?:кто|никто) (?:[а-я]+ ){0,3}писал[аи]? $/.test(t)) return null; if (!L.length) return none();
    const T = toks(text), P1 = L.filter(({ v }) => T.some((y) => byName(y, [v]).length)), hit = P1.length ? P1 : L.filter(({ v }) => T.some((y) => (ROLE.find(([, e]) => e.test(y.w)) || [])[0] === v.id)), role = T.some((y) => ROLE.some(([, e]) => e.test(y.w)));
    if (!hit.length && role) return say('С ним вы ещё не переписывались.'); return rows(hit.length ? '' : 'Вот главное на сейчас.', hit.length ? hit : L);
  };
  /* «напиши всем смету»: кому писать, ясно, а что передать, спросит Брифик. Приглашения рассылают гостям, это не сюда */
  const TOALL = 'напишите всем', toAll = (t) => / (?:всем|всех|подрядчикам|подрядчиков) /.test(t) && / (?:напиш|напис|спрос|переда|уточн|узна|сообщ|попрос|скаж|напомн|поблагод|предупред)[а-я]* /.test(t) && !/^ (?:у |к )?(?:кто|кого|кому|кем) | приглашени/.test(t);
  const answer0 = EV.answer;
  /* ответ общего чата в этой переписке: те же слова, подсказки и переходы */
  const asIs = (r) => {
    const t = [].concat(r.t || []).filter(Boolean), go = r.fn || (r.row && (() => { nav('project'); EV.toRow(r.row); })) || (r.go && (() => nav(r.go)));
    if (go) setTimeout(() => { if (key() === BF) go(); }, EV.reduced ? 0 : 500); else if (r.ch || r.sent) EV.talksLive();
    if (r.sent) $('#toasts').innerHTML = '';   // кому написали, сказано в самом ответе
    return { w: 'b', t: t.length ? t : ['Скажите, кому написать и что передать.'], c: (r.c || []).filter((c) => c !== EV.attachChip).slice(0, 3), ...(r.v && r.v.length ? { v: r.v } : {}) };
  };
  const other = (text) => asIs(EV.keepAsk(answer0(text) || {}, text));
  /* письмо готово: «отправляй» отправляет, «не надо» убирает */
  const GO_ON = /^ (?:(?:да|ок|окей|хорошо|все|верно|отлично|супер|давай|давайте|можно|можешь|можете) )*(?:отправ(?:ь|ьте|ляй|ляйте|ляем|им|лять|ить)|высылай|посылай|шли)(?: (?:его|это|письмо|сообщение|так|пожалуйста))* $|^ (?:да|ок|окей|давай|(?:все )?верно) $/;
  const NOT_NOW = /^ (?:(?:нет|ой|а|все|лучше|пока|уже) )*(?:не (?:надо|нужно|отправляй|отправляйте|посылай|посылайте|пиши|пишите|будем)|отмен(?:а|и|ите|ить)|передумал[аи]?|удали|удалите|стоп|забудь|забудьте)(?: (?:отправлять|писать|это|его|письмо|сообщение|пожалуйста|спасибо|пока|никому|ничего))* $|^ нет(?: спасибо)? $/;
  const ALL = 'Передать всем', PASS = /^ (?:да )?(?:передать|передай|передайте) (?:это )?всем(?: подрядчикам)? $/;
  async function bfAsk(text) {
    const t = String(text || '').trim(); if (!t || think) return; const L = B().L, old = (tailB() || {}).w === 'd' ? L.pop() : null;
    L.push({ w: 'u', t }); think = true; bfDraw(); down(); EV.persist(); await EV.sleep(EV.reduced ? 40 : 700); think = false; if (B().L !== L) return;
    const f = EV.unslip(t), y = ` ${norm(f).replace(/[^а-яa-z0-9]+/g, ' ').trim()} `;
    if (old && GO_ON.test(y)) { L.push(old); ACT.bfSend(); return; }
    if ((old || B().q) && NOT_NOW.test(y)) { B().q = null; L.push(say(old ? 'Хорошо, не отправляю.' : 'Хорошо.')); bfDraw(); if (key() === BF) down(); EV.persist(); return; }
    /* «Передать это всем?», «Точно ответит фотограф. Спросить?»: и «да», и подсказка сразу готовят письмо */
    const c = !old && !B().q ? EV.yesTo() : '', yes = c && (f === c || GO_ON.test(y) || (c === ALL && PASS.test(y))), v = yes && S.ask && /^Спросить /.test(c) && EV.vendorOf(S.ask.k), own = yes && c === ALL && S.wish ? order(`Передайте всем: ${low(S.wish)}`, null) : v ? draft('ask', S.ask.t, [v.key]) : null;
    if (own) { S.wish = S.ask = null; L.push(own); bfDraw(); if (key() === BF) down(); EV.persist(); return; }
    const waits = B().q, k1 = !waits && (!parse0(f).kind || /телефон|номер/i.test(f)) && known(f);
    /* «напиши всем», «узнай, кто свободен», ответ на «Отправить?»: то же, что в чате на «Смете». Открытое письмо и свой вопрос «Что передать?» важнее */
    const same = !k1 && !old && !waits && EV.reach(EV.askWord(f)), o1 = !k1 && !same && order(f, old), r = k1 || (same ? asIs(same) : o1 || known(f) || (!old && toAll(y) && order(TOALL, null)) || other(f)); L.push(r); if (old && !o1) L.push(old); if (L.length > 24) L.splice(0, L.length - 24);
    bfDraw(); if (key() === BF) down(); EV.persist();
  }
  ACT.bfAsk = (el) => bfAsk(el.dataset.v);
  ACT.bfOff = (el) => { const m = tailB(); if (!m || m.w !== 'd' || m.to.length < 2) return; m.to = m.to.filter((x) => x !== el.dataset.v); bfDraw(); EV.persist(); };
  ACT.bfSend = () => {
    const m = tailB(), t = m && m.w === 'd' ? m.t.trim() : ''; if (!t) { const f = $('#bfT'); if (f) f.focus(); return; } const hi = (m.hi || '').trim(), own = hi && t.startsWith(hi) ? cap(t.slice(hi.length).trim()) : '', to = [];
    m.to.map((x) => room(x)).filter((v) => v && canWrite(v)).forEach((v, i) => { to.push([v.key, v.k.msgs.length]); deliver(v, own && v.k.msgs.length ? own : t, own || t, 2500 + i * 1800); });
    B().L.splice(-1, 1, { w: 's', to, t }); bfDraw(); $('#tkL').innerHTML = list(rooms()); down(); EV.drawTabs(); EV.persist();
  };
  /* опечатки правим до любого разбора, в переписке остаётся то, что человек написал */
  const item0 = EV.itemAnswer; if (item0) EV.itemAnswer = (text, item, ph) => { const t = EV.unslip(text); return !item && !ph && EV.cur() === 'project' && (EV.himQ(t) || EV.sexAsk(t) || EV.cutDJ(t) || EV.firmQ(t) || (!S.sentAt && / без алкогол/i.test(` ${t}`)) || / ещ[её] (?:по)?дешевле(?![а-яё])/i.test(` ${t}`) || (S.sentAt && / (?:дешевл|подешевле|недорог|попроще|бюджетн|отзыва(?:й|ем|ть)|отзов|отозв|лучш|посовет|порекоменд|рекоменд)/i.test(` ${t}`))) ? null : item0(t, item, ph); };
  /* то же из общего чата: «напишите всем, что…» открывает этот диалог с готовым письмом */
  EV.answer = (text) => {
    text = EV.unslip(text);
    const t = ` ${norm(text).replace(/[^а-яa-z0-9]+/g, ' ').trim()} `, all = toAll(t);
    /* «резюме переписок», «о чём договорились?»: ответ в диалоге Брифика, там главное по каждому */
    if (!/ смет/.test(t) && / (?:резюме|сводк[а-я]*) | о чем (?:мы |вы |я )?(?:уже )?договорил[а-я]+ | кто что (?:ответил|написал)[а-я]* | (?:итог[а-я]*|главное) (?:по |из )?(?:всех |всем )?(?:переписк[а-я]*|переписок|диалог[а-я]*|разговор[а-я]*) /.test(t)) {
      const k = told().length && known(text); if (!k) return { t: 'Вы ещё никому не писали. Как только напишете, соберу здесь, о чём договорились.' };
      const L = B().L, d = (tailB() || {}).w === 'd' ? L.pop() : null; L.push({ w: 'u', t: text.trim() }, k); if (d) L.push(d);
      bfTop = 1e6; return { t: 'Собрал главное из всех переписок.', go: `messages/${BF}`, c: [] };
    }
    /* кому пишут: до «что…» или до запятой после «всем» */
    const who = norm(text).replace(/(всем|всех|подрядчикам)\s*[,:].*$|\s(?:что|чтобы|есть|можно|когда|сколько|как)\s.*$/s, '$1').replace(/[^а-яa-z0-9]+/g, ' ');
    /* чат сам спросил «Передать всем?»: это пожелание и станет письмом. Друзья и родные это гости */
    if (S.wish && PASS.test(t)) { const w = S.wish; S.wish = S.ask = null; return EV.answer(`Передайте всем: ${low(w)}`); }
    if (/^ ?[а-я]+ (?:(?:пожалуйста|у|и|также|вс|наш|мо)[а-я]* )*(?:гост|друз|родн|родствен)[а-я]+(?= |$)/.test(who)) return answer0(text.replace(/(?:друз|родн|родственник)(ьям|ям|ым|ам|ей|ых|ов)(?![а-яё])/i, (m, e) => (/м$/i.test(e) ? 'гостям' : 'гостей')));
    if (!VERB.some(([, y]) => t.split(' ').some((w) => y.test(w)))) return answer0(text);
    const L = B().L, q = B().q, old = (tailB() || {}).w === 'd', r = order(text, null); if (!r || r.w !== 'd' ? !all : r.to.length < 2 && !all) { B().q = q; return answer0(text); }
    if (old) L.pop(); L.push({ w: 'u', t: text.trim() }, r || order(TOALL, null)); bfTop = 1e6; return { t: r && r.w === 'd' ? 'Подготовил сообщение. Проверьте и отправьте.' : 'Скажите, что передать, и я отправлю всем.', go: `messages/${BF}`, c: [] };
  };

  /* запись на просмотр, дегустацию или созвон попадает и в переписку */
  EV.booked = (x, when) => {
    const c = x.split('/')[0], k = talkOf(x); if (k.off) return;
    EV.post(x, c, 'me', `${k.msgs.length ? '' : 'Здравствуйте! '}${c === 'venue' ? 'Приедем на просмотр' : c === 'catering' ? 'Придём на дегустацию' : 'Давайте созвонимся'}: ${when}.`);
    EV.reply(x, c, c === 'venue' ? 'Записали, ждём вас. За день напомним и пришлём, как проехать.' : c === 'catering' ? 'Записали. Накануне пришлём адрес и список блюд.' : 'Договорились, буду на связи.', { b: 'visit', q: EV.cur() === 'messages' ? 0 : 1 });
  };
  EV.unbooked = (x) => {
    const c = x.split('/')[0], k = talkOf(x); if (!k.msgs.length || k.off) return;
    EV.post(x, c, 'me', `${c === 'venue' ? 'Просмотр' : c === 'catering' ? 'Дегустацию' : 'Созвон'} придётся отменить. Выберем другое время.`);
    EV.reply(x, c, 'Хорошо, отменили. Напишите, когда удобно.', { b: 'visit', q: EV.cur() === 'messages' ? 0 : 1 });
  };

  /* ---------------- ответы приходят по часам, до заявок и после ---------------- */
  const busy = () => [...new Set(queue().filter((r) => r.at - Date.now() < 2400).map((r) => r.key))].sort().join();
  /* смета, отправленная агентству, продолжается перепиской; ответ тот же, что на его странице */
  const sentTo = () => Object.entries(S.agency || {}).forEach(([i, at]) => {
    const x = `agency/${i}`, g = EV.getOf('agency', i), K = talkOf(x).msgs; if (!g || typeof at !== 'number' || K.some((m) => m.pr)) return;
    EV.post(x, 'agency', 'me', `${K.length ? '' : 'Здравствуйте! '}Отправляем смету: ${smTxt()}. Возьмёте под ключ?`, { pr: 1 });
    EV.reply(x, 'agency', `Посмотрели смету. Возьмём ${P().w.acc || P().w.nom} под ключ за ${money(EV.agencySum(g) - EV.ownSum())}: договоры, подрядчики и координация дня на нас. Когда удобно созвониться?`, { ms: Math.max(0, at + 6000 - Date.now()) });
    EV.talksLive(); EV.persist();
  });
  /* кто отметил наши даты свободными, пишет первым: один раз, когда впервые открыли «Вашу свадьбу». Это ещё не контакт: человек им не отвечал */
  const hi = (v) => {
    const b = S.brief, s = solo(v), me = (L) => (s ? gv(v, L) : L[3]), at = EV.whenPrep(), D = b.dateMode === 'date' ? [] : daysIn(v, b), days = EV.daysTxt(D), W = P().w.g === 'f' ? 'её' : 'его', sv = me(['свободен', 'свободна', 'свободны', 'свободны']), glad = me(['буду рад', 'буду рада', 'будем рады', 'будем рады']);
    const end = { host: `${W} провести`, photo: `${W} снять`, video: `${W} снять`, music: 'сыграть у вас', decor: `${W} оформить`, coord: 'помочь вам в этот день', tech: 'помочь со звуком и светом', catering: 'приготовить для вас' }[v.id];
    return { t: v.id === 'venue' ? `Здравствуйте! Увидели, что вы планируете ${P().w.acc || low(P().w.nom)} на ${onG()}. ${D.length ? `${b.dateMode === 'season' ? `${cap(at)} у` : 'У'} нас свободны ${days}` : `${cap(at)} у нас свободно`}, будем рады вас принять.`
      : `Здравствуйте! ${me(['Увидел', 'Увидела', 'Увидели', 'Увидели'])}, что вы планируете ${P().w.acc || P().w.nom} ${at}. ${D.length ? `${cap(sv)} ${days}, ${glad}` : `${s ? 'Я' : 'Мы'} в этот день ${sv} и ${glad}`} ${end}.`, av: 'free', f: D.length ? D.map(isoOf) : b.date, dq: EV.dayKey() };
  };
  const hail = () => {
    if (S.hail || S.past || S.sentAt || !S.b || EV.cur() !== 'project' || !EV.whenPrep()) return; S.hail = 1;
    [['venue'], ['host', 'photo', 'video', 'music', 'decor', 'coord', 'tech', 'catering']].map((G) => G.flatMap((k) => EV.openIn(k).map((i) => `${k}/${i}`)).find((x) => !talkOf(x).msgs.length && !EV.settled(x))).map((x) => x && room(x)).filter(Boolean).forEach((v, j) => { const { t, ...m } = hi(v); EV.reply(v.key, v.id, t, { ms: 2500 + 3500 * j, n: 1, ...m }); });
    EV.persist();
  };
  setInterval(() => {
    if (EV.pressed()) return;
    sentTo(); hail(); sendPicks();
    const now = Date.now(), due = (S.replies || []).filter((r) => r.at <= now);
    if (due.length) {
      S.replies = S.replies.filter((r) => r.at > now);
      due.forEach((r) => {
        const k = (S.talks || {})[r.key], d = (S.deals || {})[r.id]; if (r.th && !EV.settled(r.key)) { if (k) k.th = 0; return; }
        /* спросили сразу всех: сначала ответ на это письмо, потом на вопрос */
        if (d && d.key === r.key && d.st === 'wait') { S.replies.push({ ...r, at: now + 2300 }); return; }
        /* что он сказал о днях, встаёт на карточку: сначала названные по ходу, потом ответ о дате проекта. Кто подтвердил её сам, так и остаётся первым */
        if (r.no) EV.setDay(r.key, 'busy', 0, r.no);
        if (r.nd) EV.setDay(r.key, 'free', r.nd, r.nd[0]);
        const was = EV.avail(r.key); if (r.av && r.dk && !(r.dk === EV.dayKey() && r.av === 'free' && S.brief.dateMode === 'date' && was.own && was.st)) EV.setDay(r.key, r.av, r.af, r.dk);
        if (k ? k.off : !r.n) return;
        /* назвали время: запись встаёт в план вместе с ответом */
        if ('v' in r) { const V = { ...S.visits }; if (r.v) V[r.key] = r.v; else delete V[r.key]; S.visits = V; EV.redrawPlan(); }
        EV.post(r.key, r.id, 'them', r.t, { ...(r.q ? { q: 1 } : {}), ...(r.b ? { b: r.b } : {}), ...(r.f ? { f: r.f } : {}), ...(r.nd ? { nd: r.nd } : {}), ...(r.av ? { av: r.av, dk: r.dk } : {}), ...(r.dq ? { dq: r.dq } : {}), ...(r.go ? { go: r.go } : {}) });
      });
      was = busy(); EV.talksLive(); EV.drawTabs(); EV.persist();
    }
    if (reading()) { EV.talksLive(); EV.persist(); }
    const on = busy(); if (on !== was) { was = on; EV.talksLive(); }
  }, 400);
})();
