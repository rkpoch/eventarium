/* страницы выбора: один вариант и агентства; список и сравнение лежат в list.js */
(() => {
  const { $, S, D, NB, esc, ty, icon, pic, av, money, num, plural, cap, low, P, ACT, VIEWS, nav, gv, whyLi } = EV;
  const sent = () => !!S.sentAt;
  /* этой роли заявка уже ушла: менять вариант можно только через замену */
  const shut = (k) => !EV.free(k);
  /* назад на то же место, а не в начало страницы */
  const up = (to, t) => EV.back(to, t).replace('data-go', 'data-act="itUp" data-v'), home = () => up('project', P().w.your);
  ACT.itUp = (el) => nav(el.dataset.v, { keep: true });
  const isRole = (k) => !['venue', 'catering', 'concept', 'decor'].includes(k);

  /* где лежит выбор: площадка, кейтеринг, концепция, декоратор или роль в команде */
  const slot = (k) => EV.slotOf(k);
  const get = (k, id) => k === 'venue' ? EV.venue(id) : k === 'catering' ? EV.caterer(id) : k === 'concept' ? EV.concept(id) : EV.member(k, id);
  const isOn = (k, id) => { const x = slot(k); return k === 'catering' ? EV.isOnOf(k, id) : !!x && x.pick === id && !x.off && !x.self; };
  EV.slot = slot;
  /* этой роли в таком мероприятии нет: страницы её вариантов тоже нет */
  const none = (k) => ['host', 'photo', 'video', 'music', 'coord'].includes(k) && !slot(k);

  /* телефон открыт сразу, без посредников */
  EV.phoneOf = (x) => {
    if (x.phone) return x.phone;
    let h = 11; for (const c of `${x.id}${x.name}`) h = (h * 33 + c.charCodeAt(0)) % 8999983;
    const s = String(1000000 + h), code = ['903', '906', '915', '916', '917', '925', '926', '985'][h % 8];
    return `+7 ${code} ${s.slice(0, 3)}-${s.slice(3, 5)}-${s.slice(5, 7)}`;
  };

  /* общее для списка, сметы и мини-переписки */
  EV.pk = { home, slot, get, isOn, none, sent };

  /* ---------------- фото ----------------
     одно большое и до трёх рядом; остальные видны на весь экран и в ряду на телефоне */
  const tall = (n) => /^p-|-portrait$/.test(n);
  const gallery = (L) => `<div class="itg itg--${Math.min(L.length, 4)}${tall(L[0]) ? ' itg--p' : ''}">${L.map((p, i) => `<button type="button" data-act="itGal" data-v="${i}"${p.src ? ' class="is-v"' : tall(p) ? ' class="is-p"' : ''} aria-label="${p.src ? 'Видео' : 'Фото'} ${i + 1} из ${L.length}">${p.src ? EV.clipTile(p) : pic(p, i ? 'm' : 'l')}</button>`).join('')}</div>`;
  /* ведущего, музыкантов и видеографа без видео не выбирают: у видеографа оно первое, у остальных сразу после главного фото */
  const CLIP = { host: 1, music: 1, video: 0 };
  const mediaOf = (k, x, L = shotsOf(k, x)) => { const n = CLIP[k] || 0, V = k in CLIP ? (x.video || []).filter((v) => !v.kinds || v.kinds.includes(P().kind)) : []; return [...L.slice(0, n), ...V, ...L.slice(n)]; };
  /* нажали на видео: оно открывается и сразу играет */
  ACT.itGal = (el) => { const [k, id] = EV.args(); EV.setShots(mediaOf(k, get(k, id))); ACT.photo({ dataset: { v: +el.dataset.v || 0 }, play: !!el.closest('.itg') }); };
  let shots = [];
  EV.setShots = (l) => { shots = l; };
  /* фото и видео на весь экран: свайп, кнопки по бокам, стрелки на клавиатуре, Esc */
  ACT.photo = (el) => {
    const L = shots, n = L.length; let i = +el.dataset.v || 0, t = 0;
    const w = EV.modal(`<div class="view"><div class="view__s">${L.map((p, j) => (p.src ? `<figure class="vf">${EV.clipFig(p)}</figure>` : `<figure>${pic(p, 'l', '', `Фото ${j + 1}`)}</figure>`)).join('')}</div>${n > 1 ? `<button class="icon-btn view__a view__a--p" type="button" data-i="-1" aria-label="Назад">${icon('i-back', 22)}</button><button class="icon-btn view__a" type="button" data-i="1" aria-label="Дальше">${icon('i-arrow', 22)}</button><p class="view__n num" aria-live="polite"></p>` : ''}</div>`, { cls: 'mdl--ph', label: L.some((p) => p.src) ? 'Фото и видео' : 'Фото', onClose: el.back });
    const s = $('.view__s', w), clip = EV.clips(w, L);
    const say = () => { if (n < 2) return; $('.view__n', w).textContent = `${i + 1} из ${n}`; EV.$$('[data-i]', w).forEach((b) => { b.disabled = +b.dataset.i < 0 ? !i : i === n - 1; }); };
    const to = (j, quick) => { i = Math.max(0, Math.min(n - 1, j)); s.scrollTo({ left: i * s.clientWidth, behavior: quick || EV.reduced ? 'auto' : 'smooth' }); say(); };
    s.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => { i = Math.round(s.scrollLeft / (s.clientWidth || 1)); say(); }, 90); }, { passive: true });
    w.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) to(i + +b.dataset.i); else if (e.target.closest('figure') && e.target.tagName !== 'IMG' && !e.target.closest('.vd, .vb')) EV.closeModal(); });
    const keys = (e) => { if (!w.isConnected) document.removeEventListener('keydown', keys); else if (e.key === 'ArrowRight') to(i + 1); else if (e.key === 'ArrowLeft') to(i - 1); };
    document.addEventListener('keydown', keys); to(i, true); if (el.play) clip(i);
  };

  /* ---------------- кто это: лицо и роль ---------------- */
  const faceBy = (x) => ({ photo: x.photo || (D.faces || {})[x.name] || x.work, name: x.name, ini: x.ini });
  const roleTxt = (k, x) => (k === 'decor' ? 'Декоратор' : k === 'catering' ? 'Кейтеринг' : k === 'host' && /^дуэт/i.test(x.name) ? 'Ведущие' : EV.roleOf({ id: k, name: EV.roleName(k) }, x));
  Object.assign(EV.pk, { faceBy, roleTxt });

  /* ---------------- один вариант ---------------- */
  const sec = (t, h, cls = '') => h ? `<section class="sc${cls ? ` ${cls}` : ''}">${t ? `<h2>${t}</h2>` : ''}${h}</section>` : '';
  const dl = (rows) => `<dl class="dl">${rows.map(([a, b]) => `<div><dt>${ty(esc(a))}</dt><dd>${ty(esc(cap(String(b))))}</dd></div>`).join('')}</dl>`;
  const notes = (l) => l.length ? `<ul class="nts">${l.map((x) => `<li>${ty(esc(x))}</li>`).join('')}</ul>` : '';
  const VISIT = { venue: ['Записаться на просмотр', 'Просмотр площадки'], catering: ['Записаться на дегустацию', 'Дегустация'], '': ['Договориться о созвоне', 'Созвон'] };
  EV.VISIT = VISIT;
  /* район и метро часто называются одинаково: второй раз не пишем */
  const metroOf = (x) => { const [p, q = ''] = x.where.split(' · '), n = /(\d+) мин\S* от метро/.exec(q), t = n ? `, ${n[1]} ${plural(+n[1], ['минута', 'минуты', 'минут'])} пешком` : ''; return p === x.metro ? `Метро «${x.metro}»${t}` : `${p}, метро «${x.metro}»`; };
  /* площадка и кейтеринг показывают себя сами; у фотографа и декоратора важнее работа, у ведущего лицо */
  const shotsOf = (k, x) => {
    if (['venue', 'catering', 'concept'].includes(k)) return x.photos;
    const [a, ...r] = ['photo', 'video', 'decor'].includes(k) ? [EV.faceOf(k, x), x.photo, ...EV.picsOf(x)] : [x.photo, ...EV.picsOf(x), x.work];
    return [a, ...r].filter((p, i, A) => p && A.indexOf(p) === i);
  };
  EV.shotsOf = shotsOf;
  /* отзывы одни и те же на странице и в ответах Брифика; на свадьбе пары раньше компаний */
  const saidOf = (k, x) => (['venue', 'concept'].includes(k) ? (x.feedback || []).map((r) => [`${r.who}, ${r.when}`, r.text, r]) : EV.voicesOf(k, x)).filter(([, t]) => (P().wed || !/свадьб|регистрац/i.test(t)) && !(P().corp && /племянник|песню мамы/.test(t)))
    .sort((a, b) => (P().wed ? /«/.test(a[0]) - /«/.test(b[0]) : 0));
  EV.saidOf = saidOf;
  /* сумма на всех больше, чем меню на гостя: показываем, из чего она сложилась */
  const billOf = (id) => ((EV.estWith('catering', id).sections.find((s) => s.id === 'catering') || {}).rows || []).map((r, i) => [i ? r.who : 'Меню', /^(?:\d|1?\d%)/.test(r.calc) ? r.calc : '', r.sum]);
  EV.billOf = billOf;
  /* кейтеринг на странице площадки: есть ли свой, сколько выйдет на ваших гостей, можно ли другой и какой за это сбор */
  const foodSec = (v) => {
    if (!EV.need('catering')) return '';
    const f = EV.foodOf(v), own = f.kind !== 'none', e = own && EV.est({ ...S.b, venue: { ...S.b.venue, pick: v.id }, catering: { ...S.b.catering, pick: 'own' } });
    const row = (t, s, d, n) => `<div><dt>${t}${s ? `<small>${ty(esc(s))}</small>` : ''}</dt><dd class="num">${ty(d)}${n ? `<small>${ty(n)}</small>` : ''}</dd></div>`;
    return sec('Кейтеринг', `<dl class="dl dl--p">${own ? row('От площадки', EV.foodIn(f.per, e), money(f.sum), `на ${EV.guestsTxt(f.n)}`) : row('От площадки', '', 'Нет')}${f.fee && f.kind !== 'only' ? row('Другой кейтеринг', '', `Можно, сбор ${money(f.fee * f.n)}`, `${money(f.fee)} с гостя`) : row('Другой кейтеринг', '', cap(f.other))}</dl>`, 'sc--food');
  };
  /* ---------------- условия: у каждой строки своя иконка ---------------- */
  const ICO = { 'Вместимость': 'users', 'Сезон': 'sun', 'Если дождь': 'umbrella', 'Свой алкоголь': 'glass', 'Выездная регистрация': 'ring', 'Ночёвка': 'moon', 'Номера': 'moon', 'Парковка': 'park', 'Музыка': 'music', 'Музыка на улице': 'music', 'Сцена': 'light', 'Монтаж': 'clock', 'Двор': 'tree', 'Сад': 'tree', 'Гардероб': 'hanger', 'Вид': 'eye', 'Техника': 'screen', 'Тёплый пол и шатёр': 'tent', 'Свой торт': 'cake', 'Звук': 'speaker', 'Проверка звука': 'speaker', 'Причал': 'boat', 'Питание': 'bolt', 'Предоплата': 'wallet', 'Перенос и отмена': 'cal' };
  const conds = (rows) => { const L = rows.filter(([t, d]) => d && t !== 'Зал'); return L.length ? `<dl class="cn">${L.map(([t, d]) => `<div><dt>${icon(`i-${ICO[t] || (/кейтеринг/i.test(t) ? 'food' : 'check')}`, 24)}${ty(esc(t))}</dt><dd>${ty(esc(cap(String(d))))}</dd></div>`).join('')}</dl>` : ''; };
  const sums = (rows) => `<dl class="dl dl--p">${rows.map(([t, s, d, n]) => `<div><dt>${ty(esc(t))}${s ? `<small class="num">${ty(esc(s)).replace(/(\d) (?=[а-я×])/g, `$1${NB}`)}</small>` : ''}</dt><dd class="num">${d}${n || ''}</dd></div>`).join('')}</dl>`;

  /* прокат звука и света: из чего складывается его сумма, техник уже в ней */
  const kitSec = (x) => { const kit = EV.kitOf(x); return sec('Что входит', sums([...kit.items.map(([t, n]) => [t, '', money(n)]), [kit.man, '', 'в цене']])); };

  /* ---------------- отзывы ----------------
     сначала записанные в said.js, к ним фразы роли. Каждая фраза достаётся одному подрядчику, поэтому у двух соседей одинаковых отзывов нет; остальные поставили только звёзды */
  const seed = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; return h >>> 0; };
  const mix = (L, s) => L.map((t, i) => [seed(`${s}/${i}`), t]).sort((a, b) => a[0] - b[0]).map((r) => r[1]);
  const MON = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
  const only = { '*': (p) => p.wed, '+': (p) => !p.corp };
  const ours = (L) => [].concat(L || []).filter((t) => !only[t[0]] || only[t[0]](P())).map((t) => t.replace(/^[*+]/, ''));
  /* соседи: кого из раздела видно в одном проекте, по городу и виду мероприятия */
  const near = (k) => {
    const { msk, city, kind } = P(), L = k === 'venue' ? EV.allVenues() : k === 'catering' ? D.caterers : [...(k === 'coord' ? [EV.member(k, k)] : []), ...(D.team[k] || [])];
    return L.filter((v) => (v.region ? ['any', msk ? 'msk' : 'city'].includes(v.region) : msk ? v.city !== 'Казань' : v.city === city) && (!v.kinds || v.kinds.includes(kind)));
  };
  /* о чём отзыв: начала значимых слов. Похожи те, где общие хотя бы два слова и половина короткого или четыре слова подряд */
  const DULL = /^(гост|вечер|был|все|весь|даже|если|чтоб|когда|никт|ниче|после|перед|потом|очень|тоже|один|одн|кажд|прост|тольк|так|нужн|можн|стал|сам|себ|него|раньш|сразу|через|хот|ровно|вышл|утро|меньш|больш|наш|котор|здесь|есть|тогда|пока|лучш|сдел|друз|час|мину|дней|люди|людей|нас|нам|вас|этого|этом|того|этот)/;
  const words = (t) => t.toLowerCase().replace(/ё/g, 'е').split(/[^а-я]+/).filter(Boolean);
  const memo = {}, roots = (t) => memo[t] || (memo[t] = [...new Set(words(t).filter((w) => w.length > 3 && !DULL.test(w)).map((w) => w.slice(0, 4)))]);
  const common = (a, b) => roots(a).filter((w) => roots(b).includes(w)).length, alike = (a, b) => common(a, b) > 0;
  const twin = (a, b) => { const c = common(a, b), A = ` ${words(a).join(' ')} `; return (c > 1 && c * 2 >= Math.min(roots(a).length, roots(b).length)) || words(b).some((_, i, W) => i + 4 <= W.length && A.includes(` ${W.slice(i, i + 4).join(' ')} `)); };
  /* свои отзывы подрядчика; на свадьбе за парами идут его другие мероприятия, если ни у него, ни у соседей не сказано о том же. low — сколько ещё четвёрок, чтобы среднее вышло как в карточке */
  const hand = (k, v) => {
    const own = saidOf(k, v), any = P().wed && k !== 'venue' ? (D.said.any[k] || {})[v.id] || [] : [];
    const more = any.length ? any.filter((r) => ![v, ...near(k)].some((o) => saidOf(k, o).some((a) => twin(a[1], r[1])))) : any;
    const L = [...own, ...more].map(([by, text, o = {}]) => { const [who, ...w] = by.split(', '); return { who, when: w.join(', '), text, st: o.st || o.stars || 5, face: (folk().find((r) => r[1] === by) || [])[0] }; });
    const n = Math.max(L.length, v.reviews || 0);
    return { key: `${k}/${v.id}`, n, L, low: Math.max(0, Math.round((5 - (v.rating || 5)) * n) - L.reduce((s, r) => s + 5 - r.st, 0)) };
  };
  /* раздача: фраза со снимком идёт к своему подрядчику, дальше по одной берёт тот, у кого отзывов меньше, а четвёрку тот, у кого меньше четвёрок. Чего он не делает (D.saidNot), того ему не достанется.
     Первой берёт фразу на тему, о которой у него пока один отзыв: так в окне есть из чего выбирать */
  let deck = { id: '', H: {} };
  const dealt = (k) => {
    const id = `${k}/${P().kind}/${P().city}`; if (deck.id === id) return deck.H;
    const M = D.saidMore, H = Object.fromEntries(near(k).map((v) => [v.id, hand(k, v)])), all = Object.values(H), five = ours(M[k]);
    const about = (t) => (D.saidTopics[k] || []).filter((c) => c[1].test(t)), put = (h, text, st) => { h.L.push({ text, st }); h.T.push(...about(text)); if (st < 5) h.low--; };
    all.forEach((h) => { const S = ours(Object.values(D.saidPics[h.key] || {}).flat()); h.T = h.L.flatMap((r) => about(r.text)); five.filter((t) => S.some((s) => t.startsWith(s))).forEach((t) => put(h, t, 5)); });
    const taken = all.flatMap((h) => h.L.map((r) => r.text));
    const deal = (T, st) => {
      const few = (h) => h.L.filter((r) => st > 4 || r.st < 5).length;
      let Q = T.filter((t) => !taken.some((a) => a === t || twin(a, t))).map((t) => [t, about(t)]);
      for (let on = [...all]; Q.length && on.length;) {
        const h = on.reduce((a, b) => (few(b) < few(a) ? b : a)), not = D.saidNot[h.key], room = st < 5 ? h.low : h.n - h.L.length - h.low;
        const gain = ([, T]) => T.reduce((s, c) => { const n = h.T.filter((x) => x === c).length; return s + (n === 1 ? 2 : n > 2 ? -1 : 0); }, 0);
        const q = room > 0 && Q.map((r) => [gain(r), r]).sort((a, b) => b[0] - a[0]).map((r) => r[1]).find(([t]) => !(not && not.test(t)) && !h.L.some((r) => twin(r.text, t)));
        if (q) { put(h, q[0], st); Q = Q.filter((r) => r !== q); } else on = on.filter((a) => a !== h);
      }
    };
    deal(ours(M.minus[k]), 4); if (k === 'venue') deal(ours(M.minus.all), 4);
    deal(five, 5); if (k === 'venue') deal(ours(M.all), 5);
    deck = { id, H }; return H;
  };
  /* лицо закреплено за автором («кто, когда»), на всех страницах это один и тот же человек. Пара могла звать и ведущего, и фотографа, но двух фотографов на одной свадьбе не бывает:
     в разделе каждое лицо у одного подрядчика. У кого лица нет, там буква */
  const folk = () => [...D.saidMore.pairs, ...D.saidMore.folk];
  const signed = (k, x) => {
    const V = near(k), no = V.findIndex((v) => v.id === x.id), used = V.flatMap((v) => hand(k, v).L.map((r) => `${r.who}, ${r.when}`));
    const free = D.saidMore[P().wed ? 'pairs' : 'folk'].filter(([p, by]) => !used.includes(by) && !V.some((v) => p.startsWith(`c-${v.id}-`))), m = Math.max(1, Math.floor(free.length / V.length));
    return no < 0 ? [] : free.slice(no * m, (no + 1) * m).map(([face, by]) => { const [who, when] = by.split(', '); return { who, when, face }; });
  };
  let said = { id: '', L: [] };
  const reviewsOf = EV.reviewsOf = (k, x) => {
    const { wed, kind, city } = P(), id = `${k}/${x.id}/${kind}`; if (said.id === `${id}/${city}`) return said.L;
    const h = dealt(k)[x.id] || hand(k, x), S0 = signed(k, x), L = h.L.map((r) => ({ ...r, ph: [] })), rest = L.filter((r) => !r.who), m = rest.length - S0.length;
    const named = [...L, ...S0].map((r) => r.who || '').join(' ').split(/[^А-яё]+/), [F, G] = ['f', 'm'].map((s) => mix(D.saidMore[s], `${id}${s}`).filter((a) => !named.includes(a)));
    rest.forEach((r, i) => {
      if (S0[i]) { Object.assign(r, S0[i]); return; }
      const j = i - S0.length, t = seed(`${id}/${j}`), d = new Date(EV.T.getFullYear(), EV.T.getMonth() - 1 - Math.floor((j + t % 100 / 100) * 26 / m), 1);
      const f = F[j % F.length], g = G[(j + Math.floor(j / F.length)) % G.length]; r.who = wed ? (j % 2 ? `${g} и ${f}` : `${f} и ${g}`) : j % 2 ? g : f; r.when = `${MON[d.getMonth()]} ${d.getFullYear()}`;
    });
    Object.entries(D.saidPics[h.key] || {}).forEach(([p, t]) => { const r = L.find((a) => !a.ph.length && ours(t).some((s) => a.text.startsWith(s))); if (r) r.ph = [p]; });
    /* no — порядок для страницы: свои раньше розданных. В окне сверху отзывы со снимками, за ними свежие */
    const at = (r) => { const [a, y] = r.when.split(' '); return y * 12 + MON.indexOf(a); };
    L.forEach((r, no) => { r.no = no; }); L.sort((a, b) => b.ph.length - a.ph.length || at(b) - at(a));
    for (let i = L.length, q = h.low; i < h.n; i++) L.push({ st: q-- > 0 ? 4 : 5, text: '', ph: [] });
    said = { id: `${id}/${city}`, L }; return L;
  };
  const stars = (v, sz = 20) => { const row = icon('i-star', sz).repeat(5); return `<span class="st5" role="img" aria-label="${ty(`${EV.mark(v)} из 5`)}"><i>${row}</i><b style="width:${Math.round(v / 5 * 100)}%">${row}</b></span>`; };
  const seenTxt = (n) => `${n} ${plural(n, ['отзыв', 'отзыва', 'отзывов'])}`;
  /* отзыв одинаковый на странице и в окне: кто и когда, оценка с текстом, у края маленький снимок гостя. Нажали — он на весь экран */
  const rvFig = (r, i) => `<figure class="rv"><figcaption>${r.face ? `<span class="av"><img src="${EV.img(r.face, 's')}" alt="" loading="lazy"></span>` : `<span class="av av--i">${esc(r.who[0])}</span>`}<span><b>${esc(r.who)}</b><small>${esc(cap(r.when))}</small></span></figcaption><div>${stars(r.st)}<blockquote>${ty(esc(r.text))}</blockquote>${r.ph.length ? `<button class="rv__p" type="button" data-act="itSaid1" data-v="${i}" aria-label="Фото: ${esc(r.who)}">${pic(r.ph[0], 's')}</button>` : ''}</div></figure>`;
  /* на странице три отзыва: сначала со снимками, затем свои; двух об одном и том же рядом нет, четвёрка одна */
  const firstOf = (L) => {
    const T = L.filter((r) => r.text).sort((a, b) => a.no - b.no), got = T.filter((r) => r.ph.length).slice(0, 3), odd = (r) => got.some((a) => alike(a.text, r.text) || a.st + r.st < 9);
    while (got.length < Math.min(3, T.length)) { const R = T.filter((r) => !got.includes(r)); got.push(R.find((r) => !odd(r)) || R[0]); }
    return got;
  };
  const rvHead = (x, n) => `<h2>Отзывы</h2><p><b class="num">${EV.mark(x.rating || 5)}</b>${stars(x.rating || 5, 24)}<span>${seenTxt(n)}</span></p>`;
  const saidSec = (k, x) => {
    const L = reviewsOf(k, x), n = L.length, top = firstOf(L); if (!n) return '';
    return `<section class="sc sc--rv"><header class="rvs__h">${rvHead(x, n)}</header><div class="rvs">${top.map((r) => rvFig(r, L.indexOf(r))).join('')}</div>${n > top.length ? `<button class="btn btn--soft rvs__m" type="button" data-act="itSaid">Смотреть все ${seenTxt(n)}</button>` : ''}</section>`;
  };
  /* фильтры окна считаем по самим отзывам: снимок, звёзды и темы, о которых пишут об этой роли. В каждом хотя бы двое, повторяющих друг друга и «Все» нет.
     Оценки без текста есть только у «Все» и у звёзд */
  const cutsOf = (k, L) => {
    const T = L.filter((r) => r.text), cut = (name, of, test) => ({ name, L: of.filter(test) });
    const about = (D.saidTopics[k] || []).map(([name, re]) => cut(name, T, (r) => re.test(r.text))).sort((a, b) => b.L.length - a.L.length);
    const C = [cut('С фото', T, (r) => r.ph.length), cut('5 звёзд', L, (r) => r.st === 5), cut('4 и ниже', L, (r) => r.st < 5), ...about];
    return C.reduce((A, c) => (c.L.length > 1 && c.L.some((r) => r.text) && !A.some((a) => a.L.length === c.L.length && a.L.every((r) => c.L.includes(r))) ? [...A, c] : A), [{ name: 'Все', L }]).slice(0, 7);
  };
  /* все отзывы окном: заголовок с фильтрами стоит, список под ними листается. Фото открывается на весь экран, и окно возвращается на то же место */
  ACT.itSaid = (_el, _e, at) => {
    const [k, id] = EV.args(), x = get(k, id), L = reviewsOf(k, x), C = cutsOf(k, L);
    const list = (c) => { const T = c.L.filter((r) => r.text), mute = c.L.length - T.length; return `${T.map((r) => rvFig(r, L.indexOf(r))).join('')}${mute ? `<p class="rva__n">Ещё ${mute} ${plural(mute, ['оценка', 'оценки', 'оценок'])} без${NB}текста</p>` : ''}`; };
    const w = EV.modal(`<header class="rva__h">${rvHead(x, L.length)}</header>${C.length > 1 ? `<div class="rva__f fade-r" data-drag role="group" aria-label="Какие отзывы показать">${C.map((c, i) => `<button class="chip" type="button" data-f="${i}" aria-pressed="${!i}">${c.name} <i class="num">${c.L.length}</i></button>`).join('')}</div>` : ''}<div class="rva" tabindex="0" role="region" aria-label="Список отзывов">${list(C[0])}</div>`,
      { label: `Отзывы: ${x.name}`, cls: `mdl--rv${at ? ' is-still' : ''}`, onClose: () => { const b = $('[data-act="itSaid"]'); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); } });
    const box = $('.mdl', w), row = $('.rva__f', w), s = $('.rva', w);
    const edge = () => { s.classList.toggle('has-t', s.scrollTop > 4); s.classList.toggle('has-b', s.scrollTop < s.scrollHeight - s.clientHeight - 4); };
    const show = (b) => {
      EV.$$('.chip', row).forEach((c) => c.setAttribute('aria-pressed', c === b)); s.innerHTML = list(C[+b.dataset.f]); s.scrollTop = 0; edge();
      row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: EV.reduced || at ? 'auto' : 'smooth' });
    };
    /* размер окна берём по полному списку: на коротком оно не сжимается */
    box.style.height = `${box.offsetHeight}px`; s.addEventListener('scroll', edge, { passive: true });
    if (row) row.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) show(b); });
    if (at) { if (at.f) show($(`[data-f="${at.f}"]`, w)); s.scrollTop = at.y; const b = $(`[data-v="${at.v}"]`, s); if (b) b.focus({ preventScroll: true }); at = null; }
    edge();
  };
  ACT.itSaid1 = (el) => {
    const [k, id] = EV.args(), v = el.dataset.v, r = reviewsOf(k, get(k, id))[+v], w = el.closest('.mdl--rv');
    const at = w && { v, y: $('.rva', w).scrollTop, f: +$('.chip[aria-pressed="true"]', w)?.dataset.f };
    EV.setShots(r.ph, r.who); ACT.photo({ dataset: { v: 0 }, back: at && (() => ACT.itSaid(null, null, at)) });
  };

  /* ---------------- что с этим вариантом сейчас ---------------- */
  const stOf = (k, id) => {
    const key = `${k}/${id}`, x = get(k, id), need = EV.need(k), Z = S.deals || {}, fed = k === 'catering' && sent() && shut(k);
    /* под запрос не подходит: «почему подобрали» здесь было бы неправдой */
    const off = need && !isOn(k, id) && (fed ? EV.whyNot(k, x) : EV.cantPut(k, x)), live = !shut(k) && need, on = live && isOn(k, id);
    /* заявки уже ушли: этим вариантом можно заменить того, кто в проекте */
    const was = sent() && (Z[k] || (fed && Z.venue)), deal = was && (slot(k) || {}).pick === id ? was : null;
    return { off, live, on, deal, no: (live || fed) && !on ? off : null, alt: !!was && !deal && !off && !(was.nos || []).includes(id), set: EV.settled(key), hot: EV.touched(key), met: EV.calledNow(key) || !!(S.visits || {})[key] };
  };
  /* почему этого варианта на ваше мероприятие не взять. Имя стоит в названии страницы, здесь его не повторяем */
  const IN = { Москва: 'в Москве', Подмосковье: 'в Подмосковье', Казань: 'в Казани' };
  const why = (x, t) => EV.cap(IN[x.city] && / в другом месте: /.test(t) ? `${IN[x.city]}, а вы ищете ${P().ci.prep}.` : [x.name, x.short].reduce((s, n) => s.replace(`${n} `, ''), t)).replace(/^([^.]+)\.$/, '$1');
  /* строка названия: цена и закладка, рядом «Выбрать», когда доступность показана или о ней договорились по телефону, и «Скрыть», когда занят. О дате спрашивают в переписке рядом */
  const actsOf = (key) => {
    const [k, id] = key.split('/'), x = get(k, id); if (!x || S.past) return '';
    const Z = stOf(k, id), st = Z.deal && Z.deal.st, b = (act, v, t, dark) => `<button class="btn ${dark ? 'btn--dark' : 'btn--soft'}" type="button" data-act="${act}" data-v="${v}">${t}</button>`, is = (t) => `<span class="it__on">${icon('i-check', 20)}${t}</span>`;
    const like = Z.set ? '' : EV.heart(key, 'icon-btn it__hrt');
    if (st === 'no') return like + b('swap', k, 'Выбрать замену', 1);
    /* выбрать того, кто просит доплату, и значит согласиться на неё */
    if (st === 'ask') return like + b('itPick', key, Z.set ? 'Согласиться' : 'Выбрать', 1);
    if (Z.set && EV.avail(key).st !== 'busy') return is('Выбрано') + b('itFree', key, 'Изменить');
    /* пока молчит, выбирать рано, если с ним не говорили сами */
    if (Z.deal) return like + (st === 'ok' || Z.met ? b('itPick', key, 'Выбрать', 1) : '');
    if (Z.alt) return like + b('instead', key, 'Заменить в смете', Z.hot);
    /* занят или не подходит: почему, сказано под названием */
    const day = EV.avail(key).st; if (Z.live && EV.stOf(k, id) === 'busy') return like + b('hide', key, 'Скрыть');
    return like + (Z.live && !Z.no && (day === 'free' || (!day && EV.calledNow(key))) ? b('itPick', key, 'Выбрать', 1) : '');
  };
  /* под ценой и «Выбрать»: свободен ли он в день мероприятия, та же строка, что на карточке, свободен — зелёная. Просит доплату или не подходит — сказано это */
  const dayOf = (key) => {
    const [k, id] = key.split('/'), x = get(k, id); if (!x || S.past) return '';
    const Z = stOf(k, id), [d] = EV.dayLine(k, id); if (Z.deal && Z.deal.st === 'ask') return ty(esc(EV.ansTxt(k, id)));
    if (Z.no && !Z.deal && !Z.set && !(Z.live && EV.stOf(k, id) === 'busy')) return ty(esc(why(x, Z.no.t)));
    const a = EV.avail(key), at = EV.whenPrep(), two = (l, s) => `<span class="it__fl">${l}</span><span class="it__fs">${s}</span>`; if (a.st === 'wait') return EV.spin + two('Проверяем доступность', 'Проверяем');
    /* назвал несколько дней: перечень помещается не везде, рядом с ним короткая замена */
    const few = d && a.st === 'free' && a.f.length > 1 && !EV.exactDate() && two(ty(d[1]), ty(`Есть ${at ? `даты ${at}` : 'свободные дни'}`));
    return few ? `<span class="dt is-ok">${icon(d[0], 20)}${few}</span>` : EV.dayTag(k, id) || ty(EV.dayOld(key));
  };
  /* свободные дни рядом: только когда нужный день у площадки занят, по её календарю или по её ответу. Дни, в которые она уже отказала, не предлагаем.
     Выбран месяц или сезон — дни называет сама площадка в переписке */
  const nearOf = (key) => {
    const [k, id] = key.split('/'), x = k === 'venue' && get(k, id); if (!x || S.past || sent() || !EV.exactDate() || !(EV.busyOnDate(x) || EV.avail(key).st === 'busy')) return [];
    const a = (S.avail || {})[key] || {}, no = [a, ...(a.was || [])].filter((r) => r.st === 'busy' && r.w !== 'none'), from = new Date(EV.T); from.setDate(from.getDate() + 14);
    return EV.nearDays(x, 60, 1).filter((d) => d >= from && !no.some((r) => EV.inDay(EV.isoOf(d), r.w))).slice(0, 6).sort((p, q) => p - q);
  };
  const nearTxt = (key) => { const L = nearOf(key); return L.length ? `<h2>Свободные дни рядом</h2><p class="sc__p">${ty(`${cap(EV.whenPrep())} площадка занята. Нажмите на день, и он станет датой ${P().w.gen}`)}</p><div class="days days--n">${L.map((d) => `<button type="button" data-act="day" data-v="${EV.isoOf(d)}"><b>${EV.dayShort(d)}</b><small>${EV.WD[d.getDay()]}</small></button>`).join('')}</div>` : ''; };
  /* цена и за что она. Доплата ведущего видна в цене, как на карточке в ряду; согласились — складываем и часы */
  const MORE = { полчаса: .5, час: 1, 'полтора часа': 1.5, 'два часа': 2 };
  const foodSum = (x) => EV.withPick('catering', x.id) || EV.perGuest(x) * S.brief.guests;
  const costOf = (k, id) => {
    const x = get(k, id), food = k === 'catering', con = k === 'concept', more = k === 'host' && S.hostChange && isOn(k, id) ? MORE[S.hostMore || 'полчаса'] : 0;
    return `${food || con ? `<b class="num">${money(food ? foodSum(x) : EV.blockSum('concept'))}</b>` : EV.priceIn(k, id)}<small>${ty(esc(k === 'venue' ? x.unit : food ? `на ${EV.guestsTxt(S.brief.guests)}` : con ? 'декор целиком' : low(EV.mPack(x)).replace(' + ', ' и ').replace(/\d+/, (n) => (more ? String(+n + more).replace('.', ',') : n))))}</small>`;
  };
  /* на узком экране внизу связь: написать и позвонить. Кнопка чёрная, пока не написали или пришёл ответ; появилась «Выбрать» или он занят — серая */
  const barOf = (key, hot) => {
    const [k, id] = key.split('/'), Z = stOf(k, id), t = (S.talks || {})[key], fresh = t && t.msgs.slice(t.read).some((m) => m.w === 'them');
    return `<button class="btn ${hot || (!fresh && (Z.hot || EV.stOf(k, id) === 'busy')) ? 'btn--soft' : 'btn--dark'}" type="button" data-act="contact" data-v="${key}">${fresh ? 'Читать ответ' : Z.deal && Z.deal.st === 'ask' ? 'Ответить' : 'Написать'}</button>${EV.callBtn(key)}`;
  };
  /* строка о дате стоит вне потока, на высоте строки фактов: пришёл ответ, а фото и текст на месте. На планшете они делят одну строку: не помещаются вместе — уходит «Все фото»,
     за ним перечень дней, он есть в переписке. Меряем заново, когда сменился ответ или ширина */
  const oneRow = () => {
    const s = $('.it__s'), f = $('.it__f'), fit = `${f.textContent}|${s.clientWidth}`; if (s.__fit === fit) return; s.__fit = fit;
    const h = (c) => {
      s.className = `it__s${c}`; f.classList.toggle('is-tight', /tight/.test(c)); s.style.paddingRight = '';
      const a = f.getBoundingClientRect(), over = a.width && getComputedStyle(f).position === 'absolute' ? s.getBoundingClientRect().right - a.left : 0; if (over > 0) s.style.paddingRight = `${(over / EV.scale() + 20) / 16}rem`;
      return s.offsetHeight;
    }, min = h(' is-full is-tight'); if (h('') > min && h(' is-full') > min) h(' is-full is-tight');
  };
  /* пока страница открыта, подрядчик отвечает: строка названия, цена и нижняя полоса обновляются сами */
  EV.itemTop = () => {
    const [k, id] = EV.args(), a = $('.it__a'); if (EV.cur() !== 'item' || k === 'concept' || !a || !get(k, id)) return;
    const key = `${k}/${id}`, h = actsOf(key), hot = /btn--dark/.test(h), was = $('.btn--dark', a);
    const draw = () => { EV.setHtml(a, h); a.classList.toggle('is-in', hot && !was); };
    if (a.__h !== h) { if (a.contains(document.activeElement)) EV.keepFocus(draw); else draw(); }
    EV.setHtml($('.it__p'), costOf(k, id)); EV.setHtml($('.it__f'), dayOf(key)); EV.setHtml($('.mb__i'), barOf(key, hot)); oneRow();
    /* площадка ответила «занято»: под описанием встают дни, которые у неё свободны */
    const n = $('.sc--near'), had = n && n.__h; if (EV.setHtml(n, nearTxt(key))) n.classList.toggle('is-in', had === '');
  };
  const DONE = { venue: 'Площадка выбрана', catering: 'Кейтеринг выбран', photo: 'Фотограф выбран', video: 'Видеограф выбран', music: 'Музыка выбрана', decor: 'Декоратор выбран', coord: 'Координатор выбран', tech: 'Техника выбрана' };
  ACT.itPick = (el) => {
    const key = el.dataset.v, [k, id] = key.split('/'), x = get(k, id), y = scrollY, t = EV.total(), { deal } = stOf(k, id); EV.settle(key); if (deal && deal.st === 'ask') EV.agree(k);
    EV.drawTabs(); EV.keepFocus(() => VIEWS.item(EV.args())); window.scrollTo(0, y);
    EV.toast(ty(`${DONE[k] || `${roleTxt(k, x)} ${gv(x, ['выбран', 'выбрана', 'выбрано', 'выбраны'])}`}${EV.total() === t ? '' : `. Всего${NB}${money(EV.total())}`}`), { btn: P().w.your, onBtn: () => nav('project') });
  };
  /* «Взять кейтеринг от площадки». Сметы на этой странице не видно: называем новую сумму и даём вернуть прежний вариант. Страница рисуется заново, а фокус остаётся на той же ссылке */
  const onFd = () => { const b = $('.sc--food .lnk'); if (b && document.activeElement === document.body) b.focus({ preventScroll: true }); };
  ACT.itPut = (el) => {
    const [k, id] = el.dataset.v.split('/'), x = get(k, id), was = { ...S.chosen }, u0 = S.undo; if (isOn(k, id)) return; EV.snap(); const u = S.undo; ACT.put(el); if (!isOn(k, id)) { S.undo = u0; return; }
    onFd();
    if (!$('#toasts').firstChild) EV.toast(ty(`${esc(cap(x.short || x.name))} в смете. Всего${NB}${money(EV.total())}`), { btn: 'Вернуть', ms: 5000, onBtn: () => { const { mine } = S.b; S.undo = u; EV.unsnap(); S.b.mine = mine; S.chosen = was; EV.redraw(); } });
    const b = $('#toasts button'); if (b) b.addEventListener('click', onFd);
  };
  ACT.itFree = (el) => { $('#toasts').innerHTML = ''; EV.unsettle(el.dataset.v.split('/')[0]); EV.drawTabs(); EV.itemTop(); };

  /* откуда пришли и к какому варианту; now: чья страница открыта последней */
  let backTo = null, backKey = '', now = '';
  const UP = { plan: 'План' };
  const upTo = () => {
    if (backTo === 'messages') return up(`messages/${backKey}`, 'Переписка');
    if (backTo === 'list' || backTo === 'compare') { const to = EV.listAt(backKey.split('/')[0]); return up(to, /compare$/.test(to) ? 'Сравнение' : 'Все варианты'); }
    return UP[backTo] ? up(backTo, UP[backTo]) : home();
  };
  /* сайт и «ВКонтакте» словами, там, где читают о подрядчике. Самих адресов в данных нет, нажатие ничего не открывает */
  const links = ({ links: o = {} }) => { const L = [o.site && 'Сайт', o.vk && 'ВКонтакте'].filter(Boolean); return L.length ? `<p class="lks">${L.map((t) => `<a class="lnk" href="#" data-noop>${t}${icon('i-out', 15)}</a>`).join('')}</p>` : ''; };
  VIEWS.item = (a, prev) => {
    const [k, id] = a, key = `${k}/${id}`, x = get(k, id);
    if (!x || none(k)) { nav('project', { replace: true }); return; }
    /* раньше перехода с кейтеринга площадки на её страницу: вернуться нужно к кейтерингу. Открыли отсюда переписку и вернулись: ссылка ведёт туда же, куда и до неё */
    if (prev !== undefined && prev !== 'item' && !(prev === 'messages' && now === key)) { backTo = prev; backKey = key; }
    now = key;
    if (x.own) { nav(`item/${x.key}`, { replace: true, to: '.sc--food', block: 'start' }); return; }
    const venue = k === 'venue', food = k === 'catering', con = k === 'concept', kit = k === 'tech' && EV.kitFor, role = !venue && !food && !con, Z = con ? {} : stOf(k, id), L = mediaOf(k, x);
    const meta = venue ? [x.metro ? metroOf(x) : x.out && EV.byRoad() ? `${x.area}, ${x.km} км от МКАД` : x.where.replace(' · ', ', '), x.metro ? '' : x.road] : [con ? `Концепция ${P().w.gen}` : roleTxt(k, x)];
    /* о чём не просили и что ниже есть в «Условиях» и «Кейтеринге», в причины не ставим */
    const wish = S.brief.conds, cool = venue && x.cold && !EV.warm(), near = nearOf(key), A = con ? {} : EV.avail(key), day = con ? '' : EV.freeTxt(x), why = (venue ? EV.whyVenue(x, 8).filter((t) => !/^Вся смета/.test(t) && (wish.includes('Ночёвка') || !/^Ночёвка/.test(t)) && !/^Если дождь/.test(t) && (!EV.need('catering') || wish.includes(EV.ANYC) || !/кейтеринг/i.test(t)) && !(x.blurb && !cool && (x.plus || []).some((p) => p[0] === t))) : food ? EV.whyCater(x, 5) : con ? EV.whyConcept(x, 4).filter((t) => t !== cap(x.line || '')) : EV.whyMember(x, 5)).map((t) => (t !== day ? EV.lookFor(k, x, t) : A.st === 'free' ? A.t : '')).filter((t) => t && !(food && t === cap(EV.cMenu(x))) && !(venue && / просторно$/.test(t) && x.cap > S.brief.guests * 3));
    /* у людей строка о том, как они работают, стоит под фото, как описание у площадки */
    const about = role ? EV.mLine(x) || '' : '', at = why.indexOf(about); if (at > -1) why.splice(at, 1);
    /* сколько гостей помещается, говорим один раз: «Регистрация в зале, до 45 гостей» уже это сказала */
    const fits = venue ? why.findIndex((t) => /^До\s\d+\sгостей, для/.test(t)) : -1; if (fits > -1 && why.some((t, i) => i !== fits && new RegExp(`\\sдо\\s${x.cap}\\sгостей`).test(t))) why.splice(fits, 1);
    if (!con && Z.live && !Z.no) {
      const e = EV.est(), my = EV.withPick(k, id), rest = EV.orderOf(k).filter((i) => i !== id).map((i) => EV.withPick(k, i));
      if (e.budget && EV.sumWith(k, id) <= e.budget) why.push('Укладывается в ваш бюджет');
      if (rest.length && my < Math.min(...rest)) why.push('Цена ниже, чем у остальных');
    }
    /* оценка человека уже стоит под его именем: в причинах говорим, чем он отличается от соседей */
    if (role) {
      const by = EV.orderOf(k).filter((i) => i !== id).map((i) => get(k, i)).filter(Boolean), top = (f) => by.length > 1 && by.every((y) => (x[f] || 0) > (y[f] || 0));
      if (k === 'host' && /\+ DJ/.test(EV.kv(x.pack) || '') && !why.some((t) => /DJ/.test(t))) why.unshift('DJ уже в пакете');
      if (why.length < 3) { if (top('rating')) why.push('Оценка выше, чем у остальных'); else if (top('reviews')) why.push('Отзывов больше, чем у остальных'); }
      if (why.length < 2) why.push('Дорога уже в цене');
    }
    if (x.rating && (why.length < 2 || (!role && why.length < 3 && x.rating >= 4.7))) why.push(`Оценка ${EV.mark(x.rating)} по ${x.reviews} ${plural(x.reviews, ['отзыву', 'отзывам', 'отзывам'])}`);
    /* DJ в смете уже есть: искать его не нужно, а вместе с ведущим, у которого свой, он лишний */
    const dj = k === 'host' && ((((S.b || {}).team || {}).roles || {}).music || { off: true }).off === false, own = dj ? why.indexOf('DJ уже в пакете') : -1; if (own > -1) why[own] = 'DJ уже в пакете, отдельный не нужен';
    /* платный выезд это не причина, а то, что стоит учесть */
    const ride = food && /₽/.test(EV.trip(x)) ? why.findIndex((t) => /^Выезд .*₽/.test(t)) : -1, far = ride > -1 ? why.splice(ride, 1)[0].match(/^(Выезд .*?) ([\d\s]+₽)$/) : null;
    const warn = far ? [`${far[1]} ${far[2]}, в сумме уже учтён`] : venue ? EV.warnVenue(x).filter((t) => !(near.length && /^Занят/.test(t)) && !(EV.need('catering') && /кейтеринг/i.test(t))) : role ? [EV.warnMember(x)].filter((t) => t && !(dj && /^DJ нужно/.test(t))).map((t) => (/^(\d+|Только) час/.test(t) ? `В пакете ${low(t)}` : t)) : [];
    const bill = food ? billOf(id) : [];
    /* меню одно: его строка сразу в расчёте, отдельного раздела не нужно */
    const solo = food && bill.length > 1 && x.packs.length === 1 ? x.packs[0] : null;
    const told = EV.kv((D.about || {})[key]) || '';
    const lead = told || (String((cool ? x.blurbCold : x.blurb) || '').match(/[^.]+\./g) || []).filter((t) => !/прованс/i.test(t) || (S.brief.styles || []).includes('Прованс')).join('').trim() || (con ? cap((x.items || []).join(', ')) : food ? cap(EV.cMenu(x)) : about);
    const say = `${lead ? `<p class="ld">${ty(esc(lead.replace(/[^.!?…]$/, '$&.')))}</p>` : ''}${links(x)}`, face = L.length === 1 && tall(L[0]);
    const body = `${face ? '' : sec('', say)}
      ${con ? sec('Цвета', `<ul class="clr">${x.palette.map(([h, t]) => `<li><i style="background:${h}"></i>${cap(t)}</li>`).join('')}</ul>`) : ''}
      ${venue ? '<section class="sc sc--near"></section>' : ''}
      ${sec('Что учесть', notes(warn))}
      ${venue ? foodSec(x) : food && !solo ? sec('Меню и цены', sums(x.packs.map((p) => [p.name, p.note, ty(esc(p.price)), allOf(p)]))) : kit ? kitSec(x) : ''}
      ${bill.length > 1 ? sec(ty(`Из чего складывается ${money(bill.reduce((n, r) => n + r[2], 0))}`), sums(bill.map(([t, c, n], i) => (solo && !i ? [solo.name, `${solo.note}, ${c}`, money(n)] : [t, c, money(n)])))) : ''}
      ${venue ? sec('Условия', conds([['Вместимость', `до ${x.cap} гостей`], ['Сезон', EV.seasonTxt(x)], ['Если дождь', EV.wet(x) ? x.rain : ''], ...(EV.need('catering') ? [] : EV.foodConds(x)), ...x.conds.map(([t, d]) => (t === 'Выездная регистрация' ? [t, !P().wed ? '' : cool ? EV.cer(x) : d] : t === 'Музыка на улице' && cool ? ['Музыка', d] : /^(Двор|Сад|Причал)$/.test(t) && !EV.warm() ? [t, ''] : [t, d])), ['Перенос и отмена', x.cancel]])) : kit ? sec('Условия', conds([...EV.kitOf(x).conds, ['Перенос и отмена', x.cancel]])) : ''}
      ${con ? '' : saidSec(k, x)}
      ${sec(Z.off || (!con && !EV.need(k)) ? gv(x, ['Чем хорош', 'Чем хороша', 'Чем хорошо', 'Чем хороши']) : 'Почему подобрали', whyLi(why))}`;
    const tag = x.rating && !con ? `<span class="ph__r">${icon('i-star', 16)}${EV.mark(x.rating)}${x.reviews ? ` <button class="lnk lnk--quiet" type="button" data-act="toSaid">${seenTxt(x.reviews)}</button>` : ''}</span>` : '';
    EV.page(`${upTo()}
      <div class="it${con ? ' it--1' : ''}" data-k="${k}"><header class="it__h"><h1>${esc(x.name)}</h1><div class="it__b"><p class="it__p">${costOf(k, id)}</p>${con ? '' : '<p class="it__f" role="status"></p>'}<div class="it__a"></div></div></header>
      <div class="it__s"><div class="it__m"><p>${ty(esc(cap(meta.filter(Boolean).join(', '))))}${tag}</p>${L.length > 4 ? `<button class="lnk lnk--quiet" type="button" data-act="itGal" data-v="0">Все фото${L.some((p) => p.src) ? ' и видео' : ''} <span class="num">${L.length}</span></button>` : ''}</div></div>
      ${face ? `<div class="it__v">${gallery(L)}${say && `<div>${say}</div>`}</div>` : gallery(L)}
      ${con ? '' : `<aside class="it__c">${EV.mini(key)}</aside>`}
      <div class="it__l">${body}</div></div>${Z.live ? EV.otherRow(k, id) : ''}`, 'pg--i');
    EV.wireRows();
    if (con) return;
    EV.bar('<div class="mb__i"></div>');
    EV.miniPaint(1);
  };
  /* заменить того, кто в проекте: то же окно, что в сообщениях, но с одним этим вариантом */
  ACT.instead = (el) => {
    const [k, id] = el.dataset.v.split('/'), o = slot(k), L = o.short; if (!ACT.swap) return;
    o.short = [id, ...L.filter((x) => x !== id)]; ACT.swap(k); o.short = L;
    const r = $(`.mdl [data-x="${id}"]`), w = r && r.closest('.mdl'); if (!r) return;
    const y = EV.vendorOf(k), t = EV.otherOf(k).replace(/^друг\S+\s/, '');
    w.querySelectorAll('[data-x]').forEach((b) => { if (b !== r) b.remove(); });
    w.classList.add('mdl--one'); w.setAttribute('aria-label', `Заменить ${t}`); $('.mdl__t', w).textContent = `Заменить ${t}?`;
    const no = (z) => `${cap(esc(EV.nm(z)))} ${gv(z, ['получит', 'получит', 'получит', 'получат'])} отказ`, eat = k === 'venue' && (S.deals || {}).catering && EV.foodKind(EV.venue(id)) === 'only';
    $('.mdl__s', w).innerHTML = ty(id === 'own' ? `Площадке напишем сразу. ${no(y)}` : `Напишем сразу. ${!y ? 'У площадки останется аренда' : `${no(y)}${eat ? '. Кейтеринг там только свой, приглашённый тоже получит отказ' : ''}`}`);
    w.insertAdjacentHTML('beforeend', '<div class="mdl__f"><button class="btn btn--dark btn--block" type="button">Заменить</button></div>');
    $('.mdl__f button', w).addEventListener('click', () => r.click());
  };
  /* цена пакета сразу на всех гостей */
  const allOf = (p) => { const n = +String(p.price).replace(/\D/g, ''), g = S.brief.guests; return n && g ? `<small class="num">${money(n * g)} на ${EV.guestsTxt(g)}</small>` : ''; };
  EV.toSec = (q) => { const s = $(q); if (s) window.scrollTo({ top: s.getBoundingClientRect().top + scrollY - EV.lenOf('--ch') - 24 * EV.scale(), behavior: EV.reduced ? 'auto' : 'smooth' }); };
  ACT.toSaid = () => EV.toSec('.sc--rv');
  /* нажали на свободный день: он становится датой мероприятия, страница остаётся открытой. День площадка назвала сама, спрашивать о нём ещё раз незачем.
     Выбирать ли её, решает человек: «Выбрать» появляется в строке названия */
  ACT.day = (el) => {
    const key = EV.args().slice(0, 2).join('/'), date = el.dataset.v, [y, m] = date.split('-').map(Number), from = EV.total(), v0 = S.b.venue.pick, was = { ...S.chosen }; EV.snap(); const u = S.undo;
    S.brief = { ...S.brief, dateMode: 'date', date, year: y, month: m - 1, season: null }; EV.setDay(key, 'free');
    const gone = EV.refit(), at = EV.whenPrep(), ask = EV.newDay().replace(` ${at}`, '').replace(/\.$/, ''), sum = EV.total(); S.undo = u; EV.onBrief(from, gone, v0); EV.redraw(); EV.drawTabs();
    window.scrollTo({ top: 0, behavior: EV.reduced ? 'auto' : 'smooth' });
    EV.toast(ty(`Новая дата ${P().w.gen}: ${at}${sum === from ? '' : `. Всего${NB}${money(sum)}`}${ask ? `. ${esc(ask)}` : ''}`), { btn: 'Вернуть', ms: ask ? 8000 : 6000, onBtn: () => { S.undo = u; EV.unsnap(); S.chosen = was; EV.say([`Вернул ${EV.whenPrep()}. Итог ${money(EV.total())}.`]); EV.redraw(); EV.drawTabs(); } });
  };

  /* ---------------- агентства: страница агентства и страница кейса ---------------- */
  VIEWS.agencies = () => { nav('project', { replace: true }); EV.toRow('agency'); };
  const WAIT = 6000;
  /* возвращаемся туда, откуда пришли, и на то же место: с агентства в смету или сообщения, с кейса в смету или к агентству */
  const way = { ag: 'project', cs: 'ag' }; let last = '';
  const trail = (g, k, prev) => {
    const x = prev === 'agency' ? last : prev; last = k;
    if (k === 'cs') { if (x === 'project' || x === 'ag') way.cs = x; } else if (x !== undefined && x !== 'cs' && x !== 'ag') way.ag = x === 'messages' ? x : 'project';
    const [to, t] = { project: ['project', P().w.your], messages: [`messages/agency/${g.id}`, 'Сообщения'], ag: [`agency/${g.id}`, g.name] }[way[k]];
    return up(to, t);
  };
  const face = (p) => `<div class="agm">${av({ name: p[0], ini: p[2] }, 'av--l')}<div><b>${esc(p[0])}</b><small>${ty(esc(cap(p[1])))}</small></div></div>`;
  const quote = (who, t) => `<figure class="agq"><blockquote>${ty(esc(`«${t.replace(/\.$/, '')}»`))}</blockquote><figcaption>${ty(esc(who))}</figcaption></figure>`;

  /* агентство выбирают и отменяют теми же словами, что и подрядчика: так его понимают карточка, переписка и Брифик.
     Подбор при этом не трогаем: оно ответило по этой самой смете, и сумма после нажатия та же, что на его странице */
  const agId = (x) => (String(x).startsWith('agency/') ? String(x).slice(7) : ''), settledV = EV.settled, settleV = EV.settle, freeV = EV.unsettle;
  const noDeal = () => { const t = { ...(S.tasks || {}) }; delete t.agdeal; S.tasks = t; };
  EV.settled = (x) => (agId(x) ? (EV.agNow() || {}).id === agId(x) : settledV(x));
  EV.settle = (x) => {
    const id = agId(x), was = id && EV.agNow(); if (!id) return settleV(x);
    const from = EV.total(); if (!was) S.agWas = S.brief.how || null; else if (was.id !== id) noDeal();
    S.agPick = id; S.brief.how = 'agency'; if (S.sig) S.sig.limit = EV.workLimit(); if (!S.sureAt) S.sureAt = Date.now(); EV.persist(); return from;
  };
  /* передумали: договора с ним больше нет, способ организации возвращается прежний */
  EV.unsettle = (k) => {
    if (k !== 'agency') return freeV(k);
    noDeal(); S.agPick = null; if ('agWas' in S) { S.brief.how = S.agWas; delete S.agWas; }
    if (S.sig) S.sig.limit = EV.workLimit(); if (!S.sentAt && !Object.keys(S.chosen || {}).length) S.sureAt = 0; EV.persist();
  };
  /* смету отправили: ждём ответа. Не отправляли, но уже написали или позвонили: выбрать можно сразу */
  EV.agCan = (id) => { const at = (S.agency || {})[id], key = `agency/${id}`; return !S.past && !EV.settled(key) && (at ? Date.now() - at > WAIT : EV.metNow(key)); };
  /* правая колонка и низ экрана: обновляются сами, работы агентства стоят на месте */
  const agBox = (g) => {
    const work = EV.est().work, own = EV.ownSum(), sum = EV.agencySum(g), key = `agency/${g.id}`, at = (S.agency || {})[g.id], done = !!at && Date.now() - at > WAIT, on = EV.settled(key), can = EV.agCan(g.id);
    const btn = (cls, act, txt) => `<button class="btn ${cls}" type="button" data-act="${act}" data-v="${act === 'write' ? key : g.id}">${txt}</button>`;
    const ok = `<span class="it__on">${icon('i-check', 20)}Выбрано</span>`, free = (cls) => (S.past ? '' : btn(cls, 'agFree', 'Изменить')), all = `<small class="num">${money(sum)} с агентством</small>`;
    const said = done && !on ? `<p class="agb__m">${ty(`Посмотрели смету. Возьмём ${P().w.acc || P().w.nom} под ключ за ${money(sum - own)}: договоры, подрядчики и координация дня на нас. Когда удобно созвониться?`)}</p>` : '';
    const go = on ? `<p class="agb__on">${ok}${free('btn--white')}</p>` : can ? btn('btn--dark btn--block agb__go', 'agTake', 'Выбрать') : at ? (done ? '' : `<p class="agb__ok">${icon('i-check', 20)}<b>Смета отправлена</b><span>Ответ придёт в «Сообщения»</span></p>`) : btn('btn--dark btn--block agb__go', 'agAsk', 'Отправить смету агентству');
    return {
      h: `<p class="agb__s"><b class="num">${money(sum)}</b><span>вместе с агентством</span></p>
          <dl class="agb__d"><div><dt>${own || EV.agNow() ? 'Подрядчики' : 'Ваша смета'}</dt><dd class="num">${money(work)}</dd></div><div><dt>${ty(`Работа агентства, ${g.fee}%`)}</dt><dd class="num">${money(EV.agWork(g, work))}</dd></div>${own ? `<div><dt>Свои расходы</dt><dd class="num">${money(own)}</dd></div>` : ''}</dl>
          ${go}<div class="agb__c">${EV.person(key)}${said}${btn('btn--white btn--block', 'write', done && !on ? 'Ответить' : 'Написать')}${EV.callRow(key)}</div>`,
      bar: on ? ok + free('btn--soft') : can ? btn('btn--dark btn--lg mb__go', 'agTake', `<span>Выбрать</span>${all}`) : !at ? btn('btn--dark btn--lg mb__go', 'agAsk', `<span>Отправить смету</span>${all}`) : done ? btn('btn--dark btn--lg', 'write', 'Ответить') : '',
    };
  };
  let agT = 0;
  const agBar = (x) => { if (x.bar) EV.bar2(x.bar); else EV.bar(); };
  /* ответ придёт через несколько секунд */
  const agWait = (g) => { const at = (S.agency || {})[g.id], ms = at ? WAIT - (Date.now() - at) : 0; clearTimeout(agT); if (ms > 0) agT = setTimeout(() => agPaint(g), ms + 60); };
  function agPaint(g) {
    const b = $('.agb'); if (!g || !b || EV.hash() !== `agency/${g.id}`) return; const x = agBox(g), put = () => EV.setHtml(b, x.h);
    if (b.contains(document.activeElement)) EV.keepFocus(put); else put(); agBar(x); agWait(g);
  }
  const agView = (g, L, prev) => {
    const x = agBox(g);
    EV.page(`${trail(g, 'ag', prev)}<header class="agt"><h1>${esc(g.name)}</h1><div class="agt__f">${EV.agFacts(g, false)}${links(g)}</div></header>
      <div class="agp"><div class="agp__w">${L.map((c) => EV.caseCard(g, c)).join('')}</div>
        <aside class="agb">${x.h}</aside>
        <div class="agp__m"><section><h2>Что берёт на себя</h2><dl class="agd">${g.duty.map(([h, d]) => `<div><dt>${ty(esc(h))}</dt><dd>${ty(esc(d))}</dd></div>`).join('')}</dl></section>
          ${g.people.length > 1 ? `<section><h2>Ещё в команде</h2><div class="agk">${g.people.slice(1).map(face).join('')}</div></section>` : ''}
          ${g.quote ? quote(...g.quote) : ''}</div></div>`, 'pg--ag');
    $('.agb').__h = x.h; agBar(x); agWait(g);
  };
  /* выбирают на его странице, в переписке или на карточке в «Смете»: там вместо блока агентств в плашке встаёт строка */
  ACT.agTake = (el) => {
    const id = el.dataset.v, here = EV.cur() === 'project'; EV.settle(`agency/${id}`); EV.drawTabs();
    if (EV.hash() === `agency/${id}`) agPaint(EV.agency(id)); else EV.redraw();
    if (here) scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    EV.toast(ty(`Агентство выбрано. Всего${NB}${money(EV.total())}`), here ? { btn: 'Вернуть', ms: 7000, onBtn: () => ACT.unpick({ dataset: { v: 'agency' } }) } : { btn: P().w.your, onBtn: () => nav('project') });
  };
  ACT.agFree = () => { const g = EV.agNow(); $('#toasts').innerHTML = ''; EV.unsettle('agency'); EV.drawTabs(); if (g && EV.hash() === `agency/${g.id}`) agPaint(g); else EV.redraw(); };
  document.addEventListener('ev:touch', (ev) => { const id = agId((ev.detail || {}).key); if (id) setTimeout(() => agPaint(EV.agency(id)), 0); });

  /* похожую, эту, следующая: слово зависит от того, что за мероприятия в кейсах */
  const LIKE = { wedding: ['похожую свадьбу', 'эту свадьбу', 'Следующая свадьба'], corp: ['похожее мероприятие', 'это мероприятие', 'Следующее мероприятие'], event: ['похожий праздник', 'этот праздник', 'Следующий праздник'] };
  const like = () => LIKE[P().kind] || LIKE.corp;
  /* сколько фото осталось после главного, такой и порядок: w во всю ширину, p парой */
  const GRID = ['', 'w', 'ww', 'wpp', 'wppw', 'ppwpp', 'wppwpp', 'wppwppw', 'ppwppwpp', 'wppwppwpp'];
  const caseView = (g, L, i, prev) => {
    const c = L[i], next = L[(i + 1) % L.length], ph = c.ph.slice(0, GRID.length), row = GRID[ph.length - 1], p = g.people[c.led], [ask, it, nx] = like();
    const shot = (n, cls) => `<button class="${cls}"${EV.caseAt(ph[n])} type="button" data-act="photo" data-v="${n}" aria-label="Фото ${n + 1} из ${ph.length}">${pic(ph[n], 'l')}</button>`;
    const btn = (cls) => `<button class="btn btn--dark ${cls}" type="button" data-act="agLike" data-v="${g.id}/${c.n}">${ty(`Обсудить ${ask}`)}</button>`;
    EV.setShots(ph);
    EV.page(`${trail(g, 'cs', prev)}<header class="agt"><h1>${ty(esc(c.t))}</h1><p>${ty(esc([c.where, c.g, c.sum, c.when].join(', ')))}</p></header>
      ${shot(0, 'agh')}
      <div class="agp agp--c"><div class="agp__m"><p class="agx">${ty(esc(c.did))}</p>${row ? `<div class="agg">${[...row].map((w, n) => shot(n + 1, w === 'w' ? 'is-w' : '')).join('')}</div>` : ''}${quote(c.who, c.said)}</div>
        <aside class="agb">${EV.person(`agency/${g.id}`, p, `${p[3] === 'f' ? 'Вела' : 'Вёл'} ${it}`)}${btn('btn--block agb__go')}${way.cs === 'project' ? `<button class="lnk lnk--quiet" type="button" data-go="agency/${g.id}">Об агентстве «${esc(g.name)}»</button>` : ''}</aside></div>
      ${L.length > 1 ? `<section class="agn"><h2>${nx}</h2>${EV.caseCard(g, next)}</section>` : ''}`, 'pg--ag');
    EV.bar2(btn('btn--lg'));
  };

  VIEWS.agency = ([id, sub, n], prev) => {
    const g = EV.agencyList().find((x) => x.id === id), L = g ? EV.casesOf(g) : [], i = sub === 'case' ? L.findIndex((c) => String(c.n) === n) : -1;
    if (!g || (sub && i < 0)) nav(g ? `agency/${id}` : 'project', { replace: true }); else if (sub) caseView(g, L, i, prev); else agView(g, L, prev);
  };
  ACT.agAsk = (el) => {
    const g = EV.agencyList().find((x) => x.id === el.dataset.v);
    const w = EV.modal(`<h2 class="mdl__t">Отправить смету агентству</h2><p class="mdl__s">${ty(`«${g.name}» увидит ваши ответы и выбранные варианты`)}</p><div class="mdl__b">${dl([[P().w.your, EV.briefLine()], ['Смета', money(EV.est().work)]])}</div><div class="mdl__f"><button class="btn btn--dark btn--block" type="button" id="agOk">Отправить смету</button></div>`, { label: 'Отправить смету агентству' });
    $('#agOk', w).addEventListener('click', () => {
      S.agency = { ...S.agency, [g.id]: Date.now() }; EV.persist(); EV.closeModal(); if (EV.hash() === `agency/${g.id}`) agPaint(g); else VIEWS.agency([g.id]);
      /* на телефоне «Смета отправлена» стоит под всеми работами, его не видно */
      const ok = $('.agb__ok'); if (ok && ok.getBoundingClientRect().top > innerHeight) EV.toast(ty('Смета отправлена. Ответ придёт в «Сообщения»'));
    });
  };
  /* переписка открывается с готовым черновиком: человек прочитает, поправит и отправит сам */
  ACT.agLike = (el) => {
    const [id, n] = el.dataset.v.split('/'), g = EV.agencyList().find((x) => x.id === id), c = EV.casesOf(g).find((x) => String(x.n) === n), [a, b] = like()[0].split(' ');
    addEventListener('hashchange', () => {
      const t = $('#tkT'); if (!t) return;
      if (!t.value) { t.value = `Здравствуйте! Нам понравилась ваша работа «${c.t}». Хотим ${a} ${b}. Когда можно созвониться?`; t.dispatchEvent(new Event('input')); }
      if (!EV.isMob()) t.focus();
    }, { once: true });
    ACT.write({ dataset: { v: `agency/${id}` } });
  };
  /* те же разделы страницы берёт каталог */
  Object.assign(EV.pk, { sec, conds, sums, metroOf, saidSec, face, quote, GRID, gallery, mediaOf, links });
  void isRole; void num; void gv;
})();
