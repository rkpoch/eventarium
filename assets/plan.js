/* План: задачи по времени, оплаты среди них. Программа дня в program.js */
(() => {
  const { $, S, D, NB, P, esc, ty, icon, pic, money, num, cap, low, plural, gv, ACT, VIEWS, nav } = EV;
  const DAY = 864e5;

  /* ---------------- даты ---------------- */
  const at = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = (d) => EV.iso(d.getFullYear(), d.getMonth(), d.getDate());
  const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const diff = (a, b) => Math.round((a - b) / DAY);
  /* сроки идут от первой договорённости, до неё от сегодняшнего дня */
  const day0 = () => { const s = S.sentAt || S.sureAt, d = new Date(s || Date.now()), x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); return x > EV.T ? x : new Date(Math.min(+EV.T, +x > 0 && s ? Math.max(+x, +new Date(D.today.y, D.today.m, D.today.d)) : +EV.T)); };
  const party = () => { const p = EV.dParts(); return p && p.y ? new Date(p.y, p.m === undefined || p.m === null ? 5 : p.m, p.d || 15) : add(EV.T, 180); };
  /* в новогодние каникулы никто договоры не подписывает */
  const work = (d) => { const j = d.getMonth() === 0 && d.getDate() <= 10 ? d.getDate() : d.getMonth() === 11 && d.getDate() === 31 ? 0 : -1; return j < 0 ? d : new Date(d.getFullYear() + (j ? 0 : 1), 0, 11 + Math.floor(j / 2)); };
  EV.party = party;
  /* день прошёл, а никого не выбрали: мероприятия не было, зовём выбрать новый день */
  const gone = () => EV.exactDate() && party() < EV.T && !held();

  /* ---------------- люди и подрядчики ---------------- */
  /* договорились: подрядчика выбрали или он подтвердил общую заявку. До этого нет ни договора, ни оплаты */
  const ok = (id) => EV.sure(id), got = (id) => !!vend(id) && ok(id);
  /* кухня площадки входит в её договор, но кейтеринг выбирают отдельно: можно позвать и другой */
  const chefs = () => (EV.inSum('catering') && !EV.vendorOf('catering') && ok('venue') && !EV.pickedIn('catering') && !(S.deals || {}).venue ? [{ id: 'catering', key: 'catering/own', role: 'Кейтеринг', name: 'Кейтеринг от площадки', photo: EV.caterer('own').photos[0], sum: EV.est().sections.find((x) => x.id === 'catering').sum }] : []);
  /* кому и сколько платить: пока кейтеринг не выбран, договор с площадкой только об аренде */
  const bills = () => { const [c] = chefs(); return EV.vendors().flatMap((v) => (c && v.id === 'venue' ? [{ ...v, role: 'Площадка', sum: v.sum - c.sum }, c] : [v])); };
  const vend = (id) => (id === 'venue' ? bills().find((v) => v.id === id) : EV.vendorOf(id));
  const DAT = { venue: 'площадке', catering: 'кейтерингу', host: 'ведущему', photo: 'фотографу', video: 'видеографу', music: 'музыкантам', decor: 'декоратору', coord: 'координатору', tech: 'прокату' };
  const toWhom = (v) => (v.id === 'music' && isDJ() ? 'DJ' : v.id === 'host' ? lead(v)[2] : DAT[v.id] || '');
  const whose = (v) => ({ decor: 'декоратора', music: isDJ() ? 'DJ' : 'музыкантов', host: v.g === 'f' ? 'ведущей' : 'ведущего' })[v.id] || EV.partsTxt([v.id], 1);
  const team = () => EV.vendors().filter((v) => !['venue', 'catering'].includes(v.id) && (v.id !== 'decor' || !SET[kind()].includes('decor')));
  /* кто отвечает за еду: кейтеринг, кухня площадки или никто, если еду не просили */
  const cook = () => (vend('catering') ? 'catering' : EV.feeds() ? 'venue' : ''), chef = () => (cook() === 'venue' ? 'площадка' : 'кейтеринг');
  /* нужен только один подрядчик: везде единственное число */
  const lone = () => EV.vendors().length === 1, few = (a, b) => (lone() ? b : a);
  /* разделы называются так же, как на «Смете» */
  const SEC = { decor: 'оформление', tech: 'техника' }, names = (l) => cap(l.map((v) => SEC[v.id] || low(v.role).replace(' дня', '')).join(', '));
  const ownerOf = (id) => (id === 'bf' ? 'Брифик' : id === 'coord' && got('coord') ? `${vend('coord').name.split(' ')[0]}, координатор` : '');
  /* программу дня собирает координатор, без него ведущий */
  const dayV = () => vend('coord') || vend('host');
  const lead = (v) => (v.id === 'coord' ? ['Координатор', 'с координатором', 'координатору'] : v.g === 'f' ? ['Ведущая', 'с ведущей', 'ведущей'] : ['Ведущий', 'с ведущим', 'ведущему']);

  /* ---------------- оплаты ---------------- */
  const PART = { decor: .5, music: .5 };
  /* мероприятие прошло: счета закрыты, задач подготовки больше нет */
  const held = () => !!S.past;
  const raw = (v) => { const p = S.pays && S.pays[v.id]; return p && p.key === v.key ? p : { key: v.key, pre: 0, rest: 0 }; };
  const preOf = (v) => raw(v).pre || Math.round(v.sum * (PART[v.id] || .3) / 1000) * 1000;
  const restOf = (v) => raw(v).rest || Math.max(0, v.sum - preOf(v));
  const sumOf = (v, k) => (k === 'pre' ? preOf(v) : restOf(v));
  const pay = (v) => (held() ? { key: v.key, pre: preOf(v), rest: restOf(v) } : raw(v));
  const paid = () => bills().reduce((s, v) => s + pay(v).pre + pay(v).rest, 0);
  const owed = () => bills().reduce((s, v) => s + preOf(v) + restOf(v), 0);
  /* остаток вносят после предоплаты: отметили его — внесено всё, сняли предоплату — снят и он */
  const setPay = (v, k, on) => { const p = { ...raw(v) }, K = on ? (k === 'rest' ? ['pre', 'rest'] : ['pre']) : k === 'pre' ? ['pre', 'rest'] : ['rest'], n = K.map((x) => sumOf(v, x)); K.forEach((x, i) => { p[x] = on ? p[x] || n[i] : 0; }); S.pays = { ...(S.pays || {}), [v.id]: p }; };

  /* ---------------- задачи ----------------
     срок: +N дней от первой договорённости или -N дней до мероприятия; короткий срок сжимает оба конца */
  const W = {
    venue: ['Договор и предоплата площадке', 5, 'Пока договора нет, дату держат только на словах'],
    catering: ['Договор и предоплата кейтерингу', 10, 'Проверьте, что цена за гостя записана в договоре'],
    taste: ['Дегустация меню', 30, 'Попробуйте блюда до того, как утвердите меню'],
    team: ['Договоры и предоплаты команде', 14, 'Подписанный договор закрепляет за вами день и цену'],
    boss: ['Согласовать смету с руководителем', 14, 'Итог и состав уже собраны, осталось показать'],
    decor: ['Эскиз и предоплата декоратору', -120, 'Декоратор покажет зал и церемонию до того, как закажет цветы'],
    screen: ['Логотип и макеты для сцены и фотозоны', -60, 'Их печатают около двух недель'],
    invite: ['Приглашения гостям', -90, 'Гостям нужно время, чтобы освободить день'],
    script: ['Сценарий и список награждения', -30, 'Ведущий соберёт сценарий, от вас нужны имена'],
    menu: ['Финальное меню', -35, 'Утвердите блюда и напитки'],
    seats: ['Расстановка столов', -30, 'Проверьте схему зала и отправьте её площадке'],
    music: ['Список любимых песен для музыкантов', -14, 'Хватит десяти песен, остальное они предложат сами'],
    count: ['Точное число гостей кейтерингу', -14, 'После этого порции уже не меняют'],
    rest: ['Остатки оплат', -14, 'По договорам остаток нужен за две недели'],
    slides: ['Презентации и видео на экран', -7, 'Техники проверят файлы до приезда гостей'],
    call: ['Контрольные звонки подрядчикам', -7, 'Все ещё раз подтвердят время приезда'],
    train: ['Репетиция регистрации', -1, 'Полчаса на площадке: выход, музыка, кольца'],
  };
  const SET = {
    wedding: ['venue', 'catering', 'taste', 'team', 'decor', 'invite', 'menu', 'seats', 'rest', 'call', 'train'],
    corp: ['venue', 'catering', 'boss', 'team', 'screen', 'invite', 'script', 'count', 'rest', 'slides', 'call'],
    event: ['venue', 'catering', 'team', 'decor', 'invite', 'menu', 'seats', 'music', 'count', 'rest', 'call'],
  };
  const WHEN = { corp: { invite: -45, call: -5 }, event: { decor: -60, invite: -35, menu: -21, seats: -14, count: -7, call: -3 } };
  const NAME = { corp: { invite: 'Приглашения сотрудникам' }, event: { menu: 'Меню и торт' } };
  const kind = () => (P().corp ? 'corp' : P().wed ? 'wedding' : 'event');
  const off = (id) => (WHEN[kind()] || {})[id] || W[id][1];
  /* кому и что платят: договоры с предоплатой по одному, остатки одним сроком */
  const PAYS = { venue: () => [vend('venue')], catering: () => [vend('catering')], decor: () => [vend('decor')], team: () => team(), rest: () => bills() };
  const payees = (id) => PAYS[id]().filter((v) => v && ok(v.id));
  const need = {
    music: () => !!vend('music'), menu: () => !!cook(), count: () => !!cook(), slides: () => !!vend('tech'), script: () => !!dayV(),
    taste: () => !!cook() && !chefs().length && (agy() || ok(cook())) && (vend('catering') ? EV.caterer(S.b.catering.pick) : EV.feeds()).tasting !== false,
    train: () => !!vend('venue') && (S.brief.conds || []).includes('Выездная регистрация'),
    seats: () => !!vend('venue') && EV.hallFits(),
    /* нужен только фотограф, и гостей человек не называл: приглашения не наше дело */
    invite: () => !!EV.headsTxt(),
  };
  /* куда ведёт кнопка: адрес, подпись; «=ключ» открывает переписку */
  const talk = (id, t) => { if (agy()) { const g = agOn(); return g ? [`=agency/${g.id}`, 'Написать агентству'] : null; } const v = vend(id); return v && (v.key.includes('/') || (S.deals || {})[id]) ? [`=${v.key}`, t] : null; };
  const kitchen = () => talk(cook(), cook() === 'venue' ? 'Написать площадке' : 'Написать кейтерингу');
  const GO = {
    taste: kitchen, menu: kitchen, count: kitchen, seats: () => ['plan/hall', 'Открыть зал'], boss: () => ['project', 'Открыть смету'], music: () => talk('music', isDJ() ? 'Написать DJ' : 'Написать музыкантам'),
    script: () => talk(dayV().id, `Написать ${lead(dayV())[2]}`), screen: () => (vend('decor') ? talk('decor', 'Написать декоратору') : null), slides: () => talk('tech', 'Написать прокату'),
    call: () => (got('coord') ? talk('coord', 'Написать координатору') : null), train: () => talk('venue', 'Написать площадке'),
  };
  const st = (id) => (S.tasks && S.tasks[id]) || {};
  /* через агентство: договоры, предоплаты и звонки оно берёт на себя, у заказчика остаются выбор и его собственные решения */
  const agy = () => !!EV.agNow() || (!EV.begun() && S.brief.how === 'agency'), agOn = () => EV.agNow();
  const HIS = ['venue', 'catering', 'team', 'decor', 'rest', 'call'], AGW = { script: ['Сценарий и список награждения', 'Агентство соберёт сценарий, от вас нужны имена'], count: ['Точное число гостей агентству', 'После этого порции уже не меняют'] };
  const put = (id, o) => { S.tasks = { ...(S.tasks || {}), [id]: { ...st(id), ...o } }; };

  function dues(ids) {
    const s = day0(), e = party(), n = Math.max(2, diff(e, s)), a = Math.min(1, n / 120), b = Math.min(1, n / 180), out = {};
    ids.forEach((id) => { const w = off(id), x = w > 0 ? Math.max(1, Math.round(w * a)) : n + Math.round(w * b); let d = add(s, Math.min(n - 1, Math.max(1, x))); const k = work(d); if (k < e) d = k; out[id] = iso(d); });
    return out;
  }
  /* род ведущего и музыкантов в названиях задач */
  const isDJ = () => /^DJ/.test((vend('music') || {}).name || '');
  const hostW = (t) => {
    const v = dayV(); if (!t) return t;
    if (v) { const [a, b] = lead(v); t = t.replace('с ведущим', b).replace('Ведущий', a); }
    return isDJ() ? t.replace('для музыкантов', 'для DJ').replace('они предложат сами', 'он предложит сам') : t;
  };
  /* записались на просмотр, дегустацию или созвон с тем, кто в смете: встреча сама встаёт в план */
  const meets = () => Object.keys(S.visits || {}).filter((key) => EV.vendors().some((v) => v.key === key)).map((key) => {
    const [k, id] = key.split('/'), x = EV.getOf(k, id), d = x && dateIn(S.visits[key].toLowerCase()); if (!d) return null;
    return { id: `m:${key}`, key, t: EV.VISIT[k === 'venue' || k === 'catering' ? k : ''][1], sub: x.name, due: iso(d), tm: (/\d\d:\d\d/.exec(S.visits[key]) || [''])[0], go: S.talks && S.talks[key] ? [`=${key}`, 'Открыть переписку'] : [`item/${key}`, 'Подробнее'], pin: 1 };
  }).filter(Boolean);
  /* что решить, пока договорились не со всеми: кто ждёт ответа, площадка, дата, остальные. Первое по порядку и есть следующий шаг.
     go — кнопка шага; lock — решается делом, а не галочкой */
  const steps = (M) => {
    const X = EV.exactDate(), at_ = EV.whenPrep(), ag = agy(), g = ag && agOn(), asked = ag && !g && EV.agencyList().find((x) => (S.agency || {})[x.id] && !EV.hidden(`agency/${x.id}`)), v0 = vend('venue'), c = EV.dealCount();
    const L = ag ? [] : c.L.filter((v) => v.key.includes('/') && !ok(v.id)), of = (s) => L.filter((v) => EV.stageOf(v) === s), rest = (s) => of(s).filter((v) => v.id !== 'venue' && !EV.hidden(v.key));
    /* созвонились или уже списались: на карточке стоит «Выбрать», и здесь тоже */
    const met = (v) => EV.stOf(...v.key.split('/')) === 'free', V = L.find((v) => v.id === 'venue'), vs = V && (EV.stageOf(V) || (met(V) ? 'ok' : '')), free = [...chefs(), ...rest('ok'), ...rest('').filter(met)], quiet = rest('').filter((v) => !met(v)), told = free.every((v) => v.key === 'catering/own' || EV.stageOf(v)), wait = of('wait'), row = (v) => ['!pRow', 'Посмотреть варианты', v.id], says = (v) => { const a = EV.avail(v.key).t; return `${EV.nm(v)}${a ? `: ${low(a)}` : ''}`; };
    const parts = (l, f) => EV.partsTxt(l.map((v) => v.id), f).replace(/декор(?![а-я])/, 'оформление'), one = (l) => l.length === 1 && l[0];
    /* на просмотр едут до выбора площадки, поэтому он стоит рядом с ней */
    const look = V && vs !== 'no' && !M.some((m) => m.key.startsWith('venue/')) && { id: 'look', v: V, t: 'Посмотреть площадку', note: cap(EV.nx(V.name)), go: ['!visit', 'Записаться на просмотр', V.key] };
    const now = [
      c.ask && { id: 'ask', r: 0, v: c.ask, t: 'Ответить на доплату', note: `${EV.nm(c.ask)} просит ${money(S.deals[c.ask.id].plus)}`, go: [`=${c.ask.key}`, 'Открыть переписку'], lock: 1 },
      ...of('no').map((v, i) => ({ id: i ? `swap:${v.id}` : 'swap', r: 0, v: V || v0, t: `Выбрать ${EV.otherOf(v.id)}`, note: `${EV.nm(v)}: ${X ? 'дата занята' : `нет дат ${at_}`}`, go: [(S.deals || {})[v.id] ? '!swap' : '!pRow', 'Посмотреть варианты', v.id], lock: 1 })),
      ag && !g && { id: 'agency', t: 'Выбрать агентство', note: asked ? `Агентство «${asked.name}» получило вашу смету` : 'Посмотрите их работы и итоговую сумму', go: asked ? [`agency/${asked.id}`, 'Открыть агентство'] : ['!pRow', 'Посмотреть агентства', 'agency'], lock: 1 },
      V && !vs && { id: 'askv', v: V, t: X ? 'Узнать, свободна ли площадка' : 'Узнать свободные дни площадки', note: `${EV.nm(V)}. От ответа зависят ${X ? '' : 'и день, и '}остальные подрядчики`, go: ['!contact', 'Узнать доступность', V.key], lock: 1 },
      V && vs === 'ok' && { id: 'pick', v: V, t: 'Выбрать площадку', note: says(V), go: ['!take', 'Выбрать', V.key], lock: 1 },
    ].filter(Boolean);
    /* точная дата: одна задача, от неё считаются все сроки. Пока даты нет, она сразу под ближайшим шагом, а решать больше нечего — сама и есть ближайший шаг. Выбрали — остаётся в сделанных; дата была с самого начала — такой задачи нет */
    if (!X) S.noDay = 1;
    return [
      ...now,
      (S.noDay || gone()) && { id: 'when', r: gone() ? -1 : now.length ? 2 : 0, v: v0, t: gone() ? 'Выбрать новую дату' : 'Выбрать дату', note: 'По ней посчитаем сроки остальных задач', go: ['!when', 'Открыть календарь'], lock: 1, ok: X && !gone() },
      g && { id: 'agdeal', t: 'Договор с агентством', note: `«${g.name}», ${money(EV.agWith(g, EV.est().work))} под ключ`, go: [`=agency/${g.id}`, 'Открыть переписку'] },
      vs === 'ok' && look,
      free.length && { id: 'picks', v: free[0], t: `Выбрать ${free.length > 3 ? 'подрядчиков' : parts(free, 2)}`, sub: free.length > 3 ? names(free) : '', note: one(free) ? says(free[0]) : !told ? (free.length > 3 ? names(free) : '') : `${X ? 'Свободны' : 'Есть даты'} ${at_}${free.length > 3 ? `: ${low(names(free))}` : ''}`, go: one(free) ? ['!take', 'Выбрать', free[0].key] : row(free[0]), lock: 1 },
      quiet.length && { id: 'asks', v: quiet[0], t: one(quiet) ? `Узнать доступность ${whose(quiet[0])}` : 'Узнать доступность', sub: one(quiet) ? '' : names(quiet), note: one(quiet) ? EV.nm(quiet[0]) : '', go: one(quiet) ? ['!contact', 'Узнать доступность', quiet[0].key] : row(quiet[0]), lock: 1 },
      vs !== 'ok' && look,
      wait.length && { id: 'waits', v: wait[0], t: 'Ждём ответ', sub: names(wait), go: one(wait) ? [`=${wait[0].key}`, 'Открыть переписку'] : ['messages', 'Открыть сообщения'], lock: 1 },
    ].filter(Boolean);
  };
  /* все живые задачи: что решить сейчас, договоры и оплаты с теми, кого выбрали, потом остальное по сроку */
  function tasks() {
    const k = kind(), X = EV.exactDate(), M = meets(), ag = agy(), ids = SET[k].filter((id) => !(ag && HIS.includes(id)) && (!need[id] || need[id]()) && !(id === 'taste' && M.some((m) => m.key.startsWith('catering/')))), due = dues(ids), out = [];
    /* договор подписывают, когда решено с площадкой; близкая встреча или своё дело тоже не ждут */
    const base = !vend('venue') || ok('venue'), near = (d, n) => (diff(at(d), EV.T) <= n ? 1 : 3);
    /* дата мероприятия открыта: срок называем месяцем или совсем не называем */
    const look = (own, soon) => (own ? 'day' : soon ? (EV.begun() ? 'day' : '') : X ? 'day' : S.brief.dateMode === 'month' ? 'month' : '');
    if (!held()) steps(M).forEach((t, i) => out.push({ r: 2, i, due: '', who: 'me', note: '', ...t, now: 1, pin: 1, done: t.lock ? !!t.ok : !!st(t.id).done }));
    ids.forEach((id, i) => {
      const soon = off(id) > 0, w = { i, off: off(id) };
      if (PAYS[id]) {
        const p = id === 'rest' ? 'rest' : 'pre', set = ['team', 'rest'].includes(id) ? id : '';
        payees(id).forEach((v, j) => {
          const key = set ? `${p}:${v.id}` : id, d = st(key).due || st(id).due, sum = sumOf(v, p); if (!sum) return;
          out.push({ ...w, id: key, i: i + j / 100, r: soon && base ? 1 : 3, t: p === 'rest' ? `Остаток ${toWhom(v)}` : id === 'decor' ? W.decor[0] : `Договор и предоплата ${toWhom(v)}`, pay: p, set, v, sum, sub: v.name, note: id === 'rest' && lone() ? 'По договору остаток нужен за две недели' : W[id][2], due: d || due[id], look: look(d, soon), who: 'me', done: !!pay(v)[p], go: talk(v.id, `Написать ${toWhom(v)}`) });
        });
        return;
      }
      const o = st(id); if (o.del) return;
      out.push({ ...w, id, r: 3, t: o.t || hostW((ag && AGW[id] && AGW[id][0]) || (id === 'call' && lone() && 'Контрольный звонок подрядчику') || (NAME[k] || {})[id] || W[id][0]), due: o.due || due[id], look: look(o.due, soon), who: o.who || (id === 'call' ? (got('coord') ? 'coord' : 'bf') : 'me'), done: held() || (id === 'seats' && o.done === undefined ? EV.hallSent() : !!o.done), next: ag && soon,
        note: id === 'call' && !got('coord') ? few('Брифик обзвонит всех и напишет, если что-то изменилось', 'Брифик позвонит и напишет, если что-то изменилось') : ag && AGW[id] ? AGW[id][1] : hostW(W[id][2]), go: GO[id] && GO[id]() });
    });
    const prog = EV.progTask(); if (prog) out.push(prog);
    if (!held()) M.forEach((m, i) => out.push({ r: near(m.due, 21), i: 50 + i, who: 'me', note: '', look: 'day', ...m, done: !!st(m.id).done }));
    Object.keys(S.tasks || {}).filter((id) => S.tasks[id].own).forEach((id, i) => { const o = S.tasks[id]; out.push({ id, r: near(o.due, 3), i: 100 + i, t: o.t, due: o.due, who: o.who || 'me', done: held() || !!o.done, own: 1, look: 'day', note: '' }); });
    out.sort((x, y) => x.r - y.r || (x.due < y.due ? -1 : x.due > y.due ? 1 : x.i - y.i));
    const n = out.findIndex((x) => x.id === 'when' && !x.done); if (n > 1) out.splice(1, 0, ...out.splice(n, 1));
    return out;
  }
  /* договоры подписаны: «Смета» зовёт уже не к ним, а просто в «План» */
  EV.dealsDone = () => (EV.agNow() ? !!st('agdeal').done : tasks().every((t) => t.pay !== 'pre' || t.done));
  const find = (id) => tasks().find((x) => x.id === id);
  const setDone = (id, on) => { const t = find(id); if (t && t.pay) setPay(t.v, t.pay, on); else if (id === 'prog') EV.progOk(); else put(id, { done: on }); };
  const dueTxt = (t) => { if (!t.due) return 'Сейчас'; const d = at(t.due), n = diff(d, EV.T); return t.tm ? `${EV.dayShort(d)}, ${t.tm}` : n < 0 ? `Срок прошёл ${EV.dayShort(d)}` : n === 0 ? 'Сегодня' : n === 1 ? 'До завтра' : `До ${EV.dayShort(d)}`; };
  /* срок в строке: день, месяц или ничего */
  const dueRow = (t) => { if (!t.due || !t.look) return ''; const d = at(t.due), n = diff(d, EV.T); return t.look === 'month' ? low(EV.MNOM[d.getMonth()]) : t.tm ? `${EV.dayShort(d)}, ${t.tm}` : n === 0 ? 'сегодня' : n === 1 ? 'завтра' : EV.dayShort(d); };
  const isLate = (t) => !t.done && t.look === 'day' && !!t.due && diff(at(t.due), EV.T) < 0;
  EV.nextTask = () => { const t = EV.begun() && tasks().find((x) => !x.done); return t ? { id: t.id, title: t.sub ? `${t.t}${t.now ? ':' : ','} ${t.now ? low(t.sub) : EV.nx(t.sub)}` : t.t, due: t.due, dueTxt: dueTxt(t), note: t.note } : null; };
  /* срок задачи словами: «когда отправлять приглашения?» */
  EV.dueBy = (id) => { const t = tasks().find((x) => x.id === id); return t && t.due && !t.done && diff(at(t.due), EV.T) >= 0 ? low(dueTxt(t)) : ''; };
  /* то же словами в ответе Брифика; у того, что решают сейчас, срока нет */
  EV.nextSay = (h = 'Следующий шаг:') => { const t = EV.nextTask(); return t ? `${h} ${low(t.title)}${t.due ? `, ${low(t.dueTxt)}` : ''}.` : ''; };
  EV.retask = () => { const e = party(); Object.keys(S.tasks || {}).forEach((id) => { const o = S.tasks[id]; if (o.due && at(o.due) >= e) o.due = iso(add(e, -1)); }); };

  /* ---------------- общий каркас страницы ---------------- */
  const tabs = () => [['', 'Задачи'], ...(EV.progFits() ? [['program', 'Программа']] : []), ...(EV.hallFits() ? [['hall', 'Зал']] : [])];
  const ck = (o) => `<button class="ck" type="button" role="checkbox" aria-checked="${!!o.on}" aria-label="${esc(o.label)}" data-act="${o.act}" data-v="${esc(o.v)}"${o.off ? ' disabled' : ''}><i>${icon('i-check', 16)}</i></button>`;
  const wrap = (on, html) => `<h1 class="sr">План</h1>${tabs().length < 2 ? '' : `<nav class="pl__t" aria-label="Разделы плана">${tabs().map(([k, t]) => `<button type="button" data-go="plan${k ? `/${k}` : ''}"${on === k ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`}${html}`;
  /* верх раздела: главное число, ближайший шаг с одной кнопкой и фото того, о чём речь */
  const hero = (o) => `<section class="hr${o.ph ? '' : ' hr--t'}${o.cls ? ` ${o.cls}` : ''}" id="pan"><div class="hr__l"><div class="hr__a"><p class="hr__n">${o.n}</p>${o.a || ''}</div>${o.b ? `<div class="hr__b">${o.b}</div>` : ''}</div>${o.ph ? `<div class="hr__p${o.face || face(o.ph) ? ' is-face' : ''}">${o.ph}</div>` : ''}</section>`;
  /* лицо в низком кадре держим выше середины */
  const face = (h) => EV.vendors().some((v) => !['venue', 'catering', 'decor', 'tech'].includes(v.id) && v.photo && h.includes(v.photo));
  /* группа: подпись слева, строки справа */
  const group = (h, s, rows, cls = '') => `<section class="gr${cls ? ` ${cls}` : ''}"><header class="gr__h"><h2>${ty(h)}</h2>${s ? `<small>${ty(s)}</small>` : ''}</header><div class="gr__l">${rows}</div></section>`;
  const fold = (act, on, t, s = '') => `<button class="pl__o" type="button" data-act="${act}" aria-expanded="${on}"><span>${t}</span>${s ? `<span class="num">${s}</span>` : ''}${icon('i-chev-d', 20)}</button>`;
  const goAttr = (g) => (g[0][0] === '=' ? `data-act="pTalk" data-v="${g[0].slice(1)}"` : g[0][0] === '!' ? `data-act="${g[0] === '!when' ? 'pWhen' : g[0].slice(1)}"${g[2] ? ` data-v="${g[2]}"` : ''}` : `data-go="${g[0]}"`);
  const goBtn = (g, cls) => (g ? `<button class="btn ${cls}" type="button" ${goAttr(g)}>${g[1]}</button>` : '');
  ACT.pTalk = (el) => (EV.openTalk ? EV.openTalk(el.dataset.v) : nav(`messages/${el.dataset.v}`));
  /* раздел на странице мероприятия */
  ACT.pRow = (el) => { nav('project'); EV.toRow(el.dataset.v); };
  /* точная дата: тот же вопрос, что «Когда» в «Изменить», сразу на календаре. Месяц он берёт из прежнего ответа */
  const byDay = () => { const on = EV.hash() === 'quiz/when'; if (on) ACT.qwhen({ dataset: { v: 'date' } }); return on; };
  ACT.pWhen = () => { EV.editBrief('when', TAB ? `plan/${TAB}` : 'plan'); if (!byDay()) addEventListener('hashchange', byDay, { once: true }); };
  /* что раскрыто: задача, новая строка, календарь, сделанное, платежи одного рода */
  let TAB = '', OPEN = '', ADD = false, opened = false, newDue = ''; const wide = new Set();
  const shut = () => { OPEN = ''; ADD = false; newDue = ''; };
  (EV.resets = EV.resets || []).push(() => { shut(); TAB = ''; opened = false; wide.clear(); });
  EV.pl = { hero, goBtn, ck, vend, agy, agOn, st };

  /* ---------------- задачи ---------------- */
  /* на фото тот, с кем связано ближайшее дело; площадка своя: оформление или концепция, не тарелка */
  function shot(t) {
    const L = EV.vendors(), con = EV.concept(S.b.concept.pick), v = L.find((x) => x.id === 'venue') || vend('decor') || (con && con.photos && { photo: con.photos[0] }), by = { taste: vend(cook()), menu: vend(cook()), count: vend(cook()), invite: vend('decor') || v, script: dayV(), call: got('coord') && vend('coord'), music: vend('music'), slides: vend('tech') };
    const m = t.key ? t.key.split('/') : null, x = m && EV.getOf(m[0], m[1]), y = t.v || by[t.id];
    return (x && (x.photos ? x.photos[0] : EV.faceOf(m[0], x))) || (y && y.photo) || (v && v.photo) || (L.find((q) => q.photo) || {}).photo || '';
  }
  const pill = (t) => `<button class="pil" type="button" data-act="tDue" aria-expanded="false">${icon('i-cal', 18)}<span>${t}</span></button>`;
  const dayLab = (s) => { const d = at(s); return `${EV.dayShort(d)}, ${['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'][d.getDay()]}`; };
  /* раскрытая задача: зачем она и одно действие. Название меняют на месте, сохраняется сразу; срок меняют только у своей; когда есть координатор, задачу можно отдать ему */
  function edit(t, cls) {
    const ro = t.pin || t.pay, p = why(t, 1), his = t.who === 'coord', hand = !ro && got('coord') && t.id !== 'boss' ? `<button class="lnk lnk--quiet ed__w" type="button" data-act="tWho" data-v="${his ? 'me' : 'coord'}">${his ? 'Взять на себя' : 'Поручить координатору'}</button>` : '';
    return `<div class="ed" id="ed" tabindex="-1" role="group" aria-label="${esc(t.t)}">${ro ? `<b class="ed__t">${ty(esc(t.t))}</b>` : `<input class="ed__t" id="edT" value="${esc(t.t)}" maxlength="80" autocomplete="off" aria-label="Что сделать">`}${p ? `<p>${ty(esc(p))}</p>` : ''}
      ${t.own ? `<div class="ed__o">${pill(dayLab(t.due))}${hand}</div><div class="ed__c" id="edC" hidden></div>` : t.go || hand ? `<div class="ed__f">${t.go ? goBtn(t.go, cls) : ''}${hand}</div>` : ''}${ro ? '' : `<button class="icon-btn ed__x" type="button" data-act="tDel" title="Удалить" aria-label="Удалить задачу">${icon('i-bin', 20)}</button>`}</div>`;
  }
  /* кому и сколько, причина; в раскрытой задаче ещё и к какому сроку. Задачу отдали координатору — вместо причины его имя */
  const why = (t, due) => [t.pay ? `${EV.nm(t.v)}, ${money(t.sum)}` : t.note ? '' : t.sub, due && !t.own && t.due && t.look && (t.look === 'month' ? `В ${EV.MPREP[at(t.due).getMonth()]}` : dueTxt(t)), t.who === 'coord' && got('coord') ? `Делает ${ownerOf('coord')}` : t.note].filter(Boolean).join('. ');
  /* то, что решается делом, галочкой не закрыть: кружок раскрывает задачу, а отметится она сама */
  const tick = (t) => (t.lock ? `<span class="ck${t.done ? ' is-on' : ''}" data-act="tRow" data-v="${t.id}" aria-hidden="true"><i>${t.done ? icon('i-check', 16) : ''}</i></span>`
    : ck({ on: t.done, label: `${t.pay ? 'Оплачено' : 'Готово'}: ${t.t}`, act: held() ? 'noop' : 'tDone', v: t.id, off: held() }));
  /* справа сумма и срок: у платежей они стоят ровными столбцами */
  const right = (t, sum, d = 1) => `<span class="tsk__r">${sum ? `<b class="num">${money(sum)}</b>` : ''}${d ? `<span class="tsk__d${isLate(t) ? ' bad' : ''}">${isLate(t) ? '<span class="sr">Срок прошёл </span>' : ''}${dueRow(t)}</span>` : ''}</span>`;
  /* in_ — строка внутри раскрытых платежей: там важны имя и сумма */
  const row = (t, in_) => {
    const s = in_ ? t.v.role : t.sub || ownerOf(t.who), h = `<b>${ty(esc(in_ ? EV.nm(t.v) : t.t))}</b>${s && (!t.done || t.pay) ? `<small>${ty(esc(s))}</small>` : ''}`;
    if (OPEN === t.id && !held()) return `<div class="tsk is-open">${tick(t)}${edit(t, 'btn--white btn--sm')}</div>`;
    if (t.done) return `<div class="tsk is-done">${tick(t)}${t.lock ? `<button class="tsk__b" type="button" data-act="pWhen">${h}</button>` : `<div class="tsk__b">${h}${t.pay ? right(t, t.sum, 0) : ''}</div>`}</div>`;
    return `<div class="tsk">${tick(t)}<button class="tsk__b" type="button" data-act="tOpen" data-v="${esc(t.id)}">${h}${right(t, t.sum, !in_)}</button></div>`;
  };
  /* больше двух платежей одного рода к одному сроку стоят одной строкой с общей суммой и раскрываются на месте */
  const pack = (t, l) => { const L = t.set ? l.filter((x) => x.set === t.set && x.due === t.due) : []; return L.length < 3 ? null : { L, t: W[t.set][0], s: L.length > 4 ? `${L.length} ${plural(L.length, ['подрядчик', 'подрядчика', 'подрядчиков'])}` : names(L.map((x) => x.v)), sum: L.reduce((n, x) => n + x.sum, 0) }; };
  const rows = (l) => l.map((t) => {
    const g = pack(t, l); if (!g) return row(t); if (g.L[0] !== t) return '';
    const k = `${t.set}/${t.due}`, on = wide.has(k);
    return `<button class="tsk tsk--f" type="button" data-act="pFold" data-v="${k}" aria-expanded="${on}"><span class="ck" aria-hidden="true"><i></i></span><span class="tsk__b"><b>${g.t}</b><small>${ty(esc(g.s))}</small>${right(t, g.sum)}</span></button>${on ? `<div class="tsk__in">${g.L.map((x) => row(x, 1)).join('')}</div>` : ''}`;
  }).join('');
  const addRow = () => (!ADD ? `<button class="tsk tsk--a" type="button" data-act="tAdd"><span>${icon('i-plus', 20)}</span><b>Добавить задачу</b></button>`
    : `<form class="tsk tsk--n" id="tNew"><span class="ck" aria-hidden="true"><i></i></span><div class="ed"><input class="ed__t" id="edN" maxlength="80" autocomplete="off" placeholder="Что нужно сделать" aria-label="Новая задача"><div class="ed__o">${pill(dayLab(newDue))}<button class="btn btn--dark btn--sm" type="submit">Добавить</button></div><div class="ed__c" id="edC" hidden></div></div></form>`);
  const SEA = ['зим', 'весн', 'лет', 'осен'], sea = (d) => Math.floor(((d.getMonth() + 1) % 12) / 3);
  /* группа по времени: что сейчас, дальше по временам года, в конце последний месяц и последняя неделя */
  function groupOf(t) {
    if (t.now) return 'Сейчас'; if (t.next) return !agOn() ? 'Когда выберете агентство' : st('agdeal').done ? 'Сейчас' : 'После договора';
    const w = P().w.gen.replace(' ', EV.NB), d = at(t.due), e = party(), a = diff(d, EV.T), b = diff(e, d);
    if (!t.look) { const n = -t.off; return n < 0 ? 'Сейчас' : n >= 75 ? 'За три-четыре месяца' : n >= 40 ? 'За два месяца' : n >= 8 ? 'За месяц' : 'Последняя неделя'; }
    if (EV.exactDate() && b <= 7 && a > 0) return 'Последняя неделя';
    if (a <= 21) return 'Сейчас';
    if (b <= 35) return diff(e, EV.T) <= 35 ? 'Следом' : `За месяц до ${w}`;
    const s = sea(d), near = a < 200;
    return s === sea(EV.T) && near ? `До ${['весны', 'лета', 'осени', 'зимы'][s]}` : `${cap(SEA[s])}${['ой', 'ой', 'ом', 'ью'][s]}${near || d.getFullYear() === EV.T.getFullYear() ? '' : ` ${d.getFullYear()}`}`;
  }
  /* подпись над ближайшим делом */
  const stepTxt = (t, any) => {
    if (t.id === 'ask' || t.id === 'prog') return 'Ждёт вашего ответа'; if (t.id === 'swap') return 'Нужна замена'; if (t.id === 'waits') return 'Сейчас';
    /* человек ещё ничего не закрыл и ни у кого ничего не спросил */
    const fresh_ = !any && !EV.begun() && t.id !== 'agdeal' && !EV.vendors().some((v) => EV.stageOf(v) && !EV.avail(v.key).own);
    return `${fresh_ ? 'Первый' : 'Следующий'} шаг${t.due && t.look ? `, ${t.look === 'month' ? dueRow(t) : low(dueTxt(t))}` : ''}`;
  };
  function tasksHTML() {
    const L = tasks(), todo = L.filter((x) => !x.done), done = L.filter((x) => x.done), t = held() ? null : todo[0], w = P().w, n = EV.daysLeft(), sum = paid();
    let h = '';
    if (held()) { const ph = shot({}); h = hero({ n: ty(w.done), ph: ph ? pic(ph, 'm') : '', b: EV.lateHead() }); }
    else {
      const big = n === null ? (S.brief.dateMode === 'none' ? 'Дата не выбрана' : cap(EV.whenTxt())) : gone() ? 'Дата уже прошла' : n < 2 ? `${cap(w.nom)} ${n ? 'завтра' : 'сегодня'}` : `<span class="num">${n}</span> ${plural(n, ['день', 'дня', 'дней'])} до ${w.gen.replace(' ', EV.NB)}`, ph = shot(t || {});
      h = hero({ n: ty(big), a: sum ? `<p class="num">${ty(`${EV.ownSum() ? 'Подрядчикам оплачено' : 'Оплачено'} ${money(sum)} из ${money(owed())}`)}</p>` : '', ph: ph ? pic(ph, 'm') : '', b: !t ? `<h2>Все задачи закрыты</h2><p>${ty(`Осталось дождаться ${w.gen}`)}</p>`
        : `<div class="tsk${OPEN === t.id && !t.pin ? ' is-open' : ''}">${t.lock ? '' : tick(t)}${OPEN === t.id && !t.pin ? edit(t, 'btn--dark') : `<div class="hr__t"><small>${ty(stepTxt(t, done.length))}</small><h2>${t.pin ? ty(esc(t.t)) : `<button type="button" data-act="tOpen" data-v="${esc(t.id)}">${ty(esc(t.t))}</button>`}</h2>${why(t) ? `<p>${ty(esc(why(t)))}</p>` : ''}${goBtn(t.go, 'btn--dark')}</div>`}</div>` });
    }
    const G = []; todo.filter((x) => x !== t).forEach((x) => { const g = groupOf(x), l = G.find((y) => y[0] === g); if (l) l[1].push(x); else G.push([g, [x]]); });
    if (!held()) { if (!G.length) G.push(['Ваши задачи', []]); h += G.map(([g, l], i) => group(g, '', rows(l) + (i ? '' : addRow()))).join(''); }
    if (done.length) h += `<div class="pl__e">${fold('tShow', opened, `Сделано ${done.length}`)}${opened ? `<div class="gr__l">${done.map((x) => row(x)).join('')}</div>` : ''}</div>`;
    return h;
  }

  /* ---------------- времена дня ----------------
     расчёт по составу сметы: из него организатор собирает программу, по нему же отвечают подрядчики */
  const mm = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
  const hm = (n) => { const x = (n + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
  const len = (a, b) => (mm(b) - mm(a) + 1440) % 1440;
  function fresh() {
    const have = EV.vendors().map((v) => v.id), cer = (S.brief.conds || []).includes('Выездная регистрация'), own = !!EV.feeds();
    let L = D.timing[kind()].map((x, i) => ({ id: `s${i}`, t: x.t, end: x.end, title: x.title, who: x.who.map((w) => (w === 'catering' && own ? 'venue' : w)).filter((w) => have.includes(w)) }));
    if (P().wed && !cer) { L = L.filter((x) => x.title !== 'Выездная регистрация'); L[0].t = '14:15'; L[0].end = '15:15'; }
    if (S.brief.format === 'Фуршет') L.forEach((x) => { x.title = x.title.replace('Банкет, первый тост', 'Фуршет, первый тост').replace('Фуршет и фотосессия', 'Встреча гостей и фотосессия').replace(/^Ужин$/, 'Фуршет'); });
    /* танцуют под музыку: диджей или группа работают и на первом танце, и в конце */
    if (have.includes('music')) L.forEach((x) => { if (/танц|танец/i.test(x.title) && !x.who.includes('music')) x.who.unshift('music'); });
    if (!have.includes('music') || !/^Кавер/.test(vend('music').name)) L.forEach((x) => { x.title = x.title.replace('Кавер-группа и танцы', 'Танцы'); });
    /* съёмка идёт с первых гостей: в программе это видно так же, как в строке фотографа */
    L.forEach((x, i) => ['photo', 'video'].forEach((w) => { if ((!i || x.title === 'Выездная регистрация') && have.includes(w) && !x.who.includes(w)) x.who.push(w); }));
    return inHours(L);
  }
  /* площадку сдают на свои часы и закрывают в своё время: программа укладывается в оба */
  function inHours(L) {
    const lim = till(), h = /(\d+)\s*ч/.exec(EV.ven().unit || ''); if (!L.length) return L;
    const a = L[0].t, z = L[L.length - 1].end, D0 = len(a, z), D1 = h ? Math.min(D0, h[1] * 60) : D0, e = mm(a) + (lim ? Math.min(D0, len(a, lim)) : D0);
    if (D1 === D0 && e === mm(a) + D0) return L;
    const at1 = (t) => hm(e - Math.round((D0 - len(a, t)) * D1 / D0 / 15) * 15);
    L.forEach((x) => { const s = x.t, f = x.end; x.t = at1(s); x.end = at1(f); });
    return L;
  }
  /* после правок времена и этапы из программы, а люди из нынешней сметы, кроме тех, кого пара поставила сама (w) */
  const timing = () => { const B = fresh(); return !S.timing || !S.timing.length ? B : S.timing.map((x) => { const y = !x.w && B.find((z) => z.id === x.id); return y ? { ...x, who: y.who } : x; }); };
  EV.timing = timing;
  const till = () => { const c = EV.ven().conds.map((x) => /до (\d\d:\d\d)/.exec(x[1])).find(Boolean); return c ? c[1] : ''; };
  /* подрядчики монтируют за четыре часа до гостей */
  const early = () => { const L = timing(); return hm((L.length ? mm(L[0].t) : 840) - 240).replace(/^0/, ''); };
  /* когда у фотографа или видеографа кончается пакет; пусто — снимает до финала */
  EV.shootEnd = (v) => { const L = timing(), h = /(\d+)\s*ч/.exec((v && v.what) || ''); return h && L.length && h[1] * 60 < len(L[0].t, L[L.length - 1].end) ? hm(mm(L[0].t) + h[1] * 60) : ''; };

  /* план для того, кому прислали ссылку: те же дела и программа, только читать; рисует shared.js. Сумма отдельно: цены по ссылке могут быть закрыты */
  EV.planOf = () => {
    /* доплату подрядчика решают хозяева */
    const T = tasks().filter((t) => t.id !== 'ask'), todo = T.filter((t) => !t.done), G = [], whole = (t) => { const p = pack(t, T); return p && p.L.every((x) => x.done) ? p : null; };
    todo.forEach((t) => {
      const p = pack(t, todo); if (p && p.L[0] !== t) return;
      const g = groupOf(t), x = G.find((y) => y[0] === g), o = { t: p ? p.t : t.t, s: p ? p.s : t.sub || (t.who === 'bf' ? '' : ownerOf(t.who)), sum: p ? p.sum : t.pay ? t.sum : 0, d: dueRow(t) };
      if (x) x[1].push(o); else G.push([g, [o]]);
    });
    return { todo: G, done: T.filter((t) => t.done && (!whole(t) || whole(t).L[0] === t)).map((t) => (whole(t) || t).t), prog: EV.progOn() ? timing().map((x) => ({ t: x.t, end: x.end, title: x.title })) : null, pays: [], was: [], guests: null };
  };

  /* ---------------- страница ---------------- */
  const body = () => wrap(TAB, TAB ? EV.progHTML() : tasksHTML());
  VIEWS.plan = (a = []) => {
    if (a[0] === 'hall' && EV.hallFits()) { if (TAB !== 'hall') shut(); TAB = 'hall'; return EV.hallView((h) => wrap(TAB, h)); }
    const t = a[0] || ''; if (!tabs().some(([k]) => k === t)) return nav('plan', { replace: true });
    if (t !== TAB) { opened = false; wide.clear(); shut(); } TAB = t;
    if (EV.begun() && !EV.dealCount().wait.length) S.planSeen = true;
    fit(); sigD = deals(); EV.page(body(), 'pg--pl'); if (TAB) EV.progBar(); if (S.sentAt) EV.sentHint(); EV.drawChat();
  };
  /* прежний адрес дня мероприятия */
  VIEWS.day = () => nav('plan', { replace: true });
  /* сделанное и удалённое само сворачивается */
  function fit() { const t = OPEN && !TAB && find(OPEN); if (OPEN && !TAB && (!t || t.done)) OPEN = ''; }
  /* перерисовка не стирает то, что человек сейчас пишет */
  EV.redrawPlan = () => {
    if (EV.cur() !== 'plan') return; fit(); sigD = deals();
    const keep_ = ['edT', 'edN'].map((id) => { const x = $(`#${id}`); return x && [id, x.value, document.activeElement === x, x.selectionStart, x.selectionEnd]; }).filter(Boolean);
    EV.keepFocus(() => { $('#page').innerHTML = body(); }); if (TAB) EV.progBar();
    keep_.forEach(([id, v, on, a, b]) => { const x = $(`#${id}`); if (!x) return; if (id !== 'edT') x.value = v; if (on) { x.focus({ preventScroll: true }); x.setSelectionRange(Math.min(a, x.value.length), Math.min(b, x.value.length)); } });
  };
  /* ответы подрядчиков и программа приходят сами, свою правят и словами в чате */
  const deals = () => EV.vendors().map((v) => `${v.key}${v.sum}${EV.stageOf(v)}${ok(v.id) ? 1 : 0}`).join() + JSON.stringify([S.prog, S.self, S.timing]); let sigD = '';
  setInterval(() => {
    if (EV.cur() !== 'plan' || document.hidden || busy || $('#mdl') || (EV.pressed && EV.pressed())) return;
    if (!OPEN && !ADD && deals() !== sigD) EV.redrawPlan();
  }, 700);

  /* ---------------- действия ---------------- */
  let busy = 0;
  const after = () => { if (S.sentAt) EV.sentHint(); EV.drawChat(); };
  const save = () => { EV.persist(); EV.redrawPlan(); after(); };
  /* галочка встаёт сразу, строка уходит чуть позже */
  const tickOff = (el, on, fn) => { if (busy) return; const go = () => { busy = 0; fn(); }; if (!el.classList.contains('ck')) return go(); el.setAttribute('aria-checked', on); busy = 1; setTimeout(go, EV.reduced ? 0 : 380); };
  ACT.tDone = (el) => { const id = el.dataset.v, t = find(id); if (t) tickOff(el, !t.done, () => { setDone(id, !t.done); save(); }); };
  ACT.tShow = () => { opened = !opened; EV.redrawPlan(); };
  ACT.pFold = (el) => { const k = el.dataset.v; if (!wide.delete(k)) wide.add(k); EV.redrawPlan(); };

  /* календарь прямо в строке */
  function calendar(host, value, max, pick) {
    let cur = value, y = at(value).getFullYear(), m = at(value).getMonth();
    const draw = () => {
      const first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), lo = EV.T, idx = y * 12 + m;
      host.innerHTML = `<div class="yr"><button class="icon-btn" type="button" data-m="-1" aria-label="Предыдущий месяц"${idx <= lo.getFullYear() * 12 + lo.getMonth() ? ' disabled' : ''}>${icon('i-back')}</button><b class="num">${cap(EV.MNOM[m])} ${y}</b><button class="icon-btn yr__n" type="button" data-m="1" aria-label="Следующий месяц"${idx >= max.getFullYear() * 12 + max.getMonth() ? ' disabled' : ''}>${icon('i-back')}</button></div>
        <div class="cal__g">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map((d) => `<i>${d}</i>`).join('')}${'<span></span>'.repeat(first)}${Array.from({ length: n }, (_, i) => { const d = new Date(y, m, i + 1), s = iso(d); return `<button class="day num${s === cur ? ' is-on' : ''}" type="button" data-d="${s}"${d < lo || d > max ? ' disabled' : ''}${s === cur ? ' aria-pressed="true"' : ''}>${i + 1}</button>`; }).join('')}</div>`;
    };
    host.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) { m += +b.dataset.m; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } draw(); const x = $(`[data-m="${b.dataset.m}"]`, host); if (x) x.focus(); } else if (b.dataset.d) { cur = b.dataset.d; draw(); pick(cur); }
    });
    draw();
  }

  /* правка на месте: сохраняется сразу, строка закрывается по клику мимо, Enter или Escape */
  const lastDay = () => { const d = add(party(), -1); return d < EV.T ? EV.T : d; };
  const newTask = (n) => put(`u${Date.now()}`, { own: 1, t: cap(n), due: newDue, who: 'me' });
  function keep() {
    const t = $('#edT'), n = $('#edN'), x = OPEN && t && find(OPEN);
    if (x && t.value.trim() && cap(t.value.trim()) !== x.t) put(x.id, { t: cap(t.value.trim()) });
    if (ADD && n && n.value.trim()) newTask(n.value.trim());
    EV.persist();
  }
  function close(ok_) {
    if (ok_) keep(); const id = OPEN, a = ADD; shut(); EV.redrawPlan(); after();
    const b = a ? $('[data-act=tAdd]') : id && $(`[data-act=tOpen][data-v="${CSS.escape(id)}"]`); if (b) b.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    if (!OPEN && !ADD || EV.cur() !== 'plan' || e.target.closest('.is-open, .tsk--n, #mdl, .menu, .toasts')) return;
    keep(); shut(); setTimeout(() => { if (!OPEN && !ADD && !busy) EV.redrawPlan(); after(); });
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!OPEN && !ADD || EV.cur() !== 'plan' || $('#mdl')) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } else if (e.key === 'Enter' && e.target.id === 'edT') { e.preventDefault(); close(true); }
  }, true);
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'tNew') { e.preventDefault(); const n = $('#edN'); if (!n.value.trim()) return n.focus(); newTask(n.value.trim()); n.value = ''; save(); $('#edN').focus(); }
  });
  /* раскрытое видно целиком: не под нижним краем и не под строкой Брифика */
  const reveal = (q) => { const el = $(q), r = el && el.getBoundingClientRect(), low = innerHeight - (EV.isMob() ? 104 : 24), top = $('.ch').offsetHeight + 12; if (r && r.bottom > low) window.scrollBy({ top: Math.min(r.bottom - low, r.top - top), behavior: EV.reduced ? 'auto' : 'smooth' }); };
  const openRow = (id) => { OPEN = id; ADD = false; EV.redrawPlan(); const b = $('#ed'); if (b) b.focus({ preventScroll: true }); reveal('#page .is-open'); };
  ACT.tOpen = (el) => (OPEN === el.dataset.v ? close(true) : openRow(el.dataset.v));
  ACT.tRow = (el) => { const t = find(el.dataset.v); if (t) (t.done ? ACT.pWhen : ACT.tOpen)(el); };
  ACT.tAdd = () => { OPEN = ''; ADD = true; newDue = iso(new Date(Math.min(+add(EV.T, 14), +lastDay()))); EV.redrawPlan(); const n = $('#edN'); if (n) { n.focus({ preventScroll: true }); reveal('#tNew'); } };
  ACT.tDue = (el) => {
    const box = $('#edC'), on = box.hidden; box.hidden = !on; el.setAttribute('aria-expanded', on); if (!on) return box.replaceChildren();
    const t = OPEN && find(OPEN), h = document.createElement('div'); box.replaceChildren(h);
    calendar(h, t ? (t.due && at(t.due) >= EV.T ? t.due : iso(EV.T)) : newDue, lastDay(), (d) => { if (t) { put(t.id, { due: d }); EV.persist(); } else newDue = d; $('span', el).textContent = dayLab(d); box.hidden = true; box.replaceChildren(); el.setAttribute('aria-expanded', 'false'); el.focus({ preventScroll: true }); });
    reveal(t ? '#page .is-open' : '#tNew');
  };
  ACT.tWho = (el) => { put(OPEN, { who: el.dataset.v }); keep(); EV.redrawPlan(); const b = $('#ed .ed__w'); if (b) b.focus({ preventScroll: true }); };
  ACT.tDel = () => {
    const t = find(OPEN), o = t && (S.tasks || {})[t.id]; if (!t) return; shut();
    const set = (x) => { const c = { ...(S.tasks || {}) }; if (x) c[t.id] = x; else delete c[t.id]; S.tasks = c; save(); };
    set(t.own ? null : { ...o, del: 1 }); EV.toast('Задача удалена', { btn: 'Вернуть', onBtn: () => set(o) });
  };

  /* пункты программы по порядку: день начинается с первого, а не с полуночи */
  const inOrder = (M) => { const s0 = M.length ? Math.min(...M.map((i) => mm(i.t)).filter((n) => n >= 360).concat(1440)) : 0; M.sort((i, j) => (mm(i.t) - s0 + 1440) % 1440 - (mm(j.t) - s0 + 1440) % 1440); };

  /* ---------------- что говорит Брифик ---------------- */
  const HINT = {
    venue: ['Начните с площадки: пока нет договора и предоплаты, дату держат только на словах.'],
    catering: ['С площадкой решено. Дальше кейтеринг: проверьте, что в договоре записана цена за гостя.'],
    taste: ['Следом дегустация. Возьмите с собой тех, чьё мнение важно: меню потом менять сложнее.'],
    team: ['Теперь договоры с командой. Сумма и срок стоят рядом с каждым.'],
    boss: ['Покажите смету руководителю: она на одной странице, итог сверху.'],
    decor: ['Дальше декор. На эскизе проверьте вход, зал и место церемонии.'],
    rest: ['Остались финальные оплаты. После них всё закреплено.'],
  };
  EV.planHint = () => {
    if (S.past || !EV.begun()) return null;
    const t = S.tasks !== undefined && tasks().find((x) => !x.done); if (!t) return { key: 'end', t: [`Всё готово. Осталось дождаться ${P().w.gen}.`] };
    if (t.now || t.id === 'venue') return null;
    if (t.id === 'catering' && !vend('venue')) return { key: 't/catering', t: ['Начните с кейтеринга: проверьте, что в договоре записана цена за гостя.'] };
    if (t.id === 'script') return { key: 't/script', t: [`${lead(dayV())[0]} соберёт сценарий. Напишите, что для вас важно и чего точно не нужно.`] };
    return { key: `t/${t.id}`, t: HINT[t.set && !lone() ? t.set : t.id] || [`Следующий шаг: ${low(t.t)}, ${low(dueTxt(t))}.`] };
  };
  EV.planChips = () => (S.past || ['after', 'profile'].includes(EV.cur()) ? [] : EV.cur() !== 'plan' ? null : TAB ? [] : ['Что проверить в договоре?']);
  /* договаривались по одному, без общей заявки: что дальше, договоры и оплаты Брифик всё равно берёт из плана */
  const byOne = () => !S.sentAt && !S.past && EV.begun(), line0 = EV.nextLine, fact0 = EV.fact, DUES = / (?:договор|контракт|предоплат|оплат|оплач|плат(?:ить|им)|заплат|аванс|внес|остат(?:ок|к))/;
  EV.nextLine = (...a) => (byOne() && EV.nextSay()) || line0(...a);
  EV.fact = (T, w, q, raw = T) => (byOne() && DUES.test(T) && EV.planAnswer(T.trim(), w, { T, q, raw })) || fact0(T, w, q, raw);
  const MON = 'январ|феврал|март|апрел|ма[йя]|июн|июл|август|сентябр|октябр|ноябр|декабр';
  const dateIn = (t) => {
    const r = /(?:^|\s)через\s+(?:(\d+)\s+)?(д|н|м)(?:ень|ня|ней|едел|есяц)/.exec(t), n = /послезавтра/.test(t) ? 2 : /завтра/.test(t) ? 1 : r ? +(r[1] || 1) * { д: 1, н: 7, м: 30 }[r[2]] : 0;
    if (n) return add(EV.T, n) < party() ? add(EV.T, n) : null;
    const m = new RegExp(`(\\d{1,2})\\s*(${MON})`).exec(t); if (!m) return null; const mo = MON.split('|').findIndex((x) => new RegExp(`^${x}`).test(m[2])), y = EV.T.getFullYear();
    let d = new Date(y, mo, +m[1]); if (d < EV.T) d = new Date(y + 1, mo, +m[1]); return d < party() ? d : null;
  };
  EV.dueIn = dateIn;
  const noDate = (s) => s.replace(new RegExp(`(?:^|\\s+)(?:(?:до|к|на|с)\\s+)?(?:\\d{1,2}\\s*(?:${MON})[а-я]*|послезавтра|завтра|через\\s+(?:\\d+\\s+)?(?:ден|дн|недел|месяц)[а-я]*)`, 'i'), '');
  /* о какой задаче или пункте речь: сравниваем слова без окончаний; ужин и банкет — одно и то же */
  const STOP = /^(?:дава|пере|сдел|пост|начн|нача|пуст|буде|хочу|можн|нужн|сдви|лучш|доба|зада|когд|скол|пунк|врем|мину|часо|тайм|прог|план)/;
  const base = (s) => (s.toLowerCase().replace(/ё/g, 'е').replace(/ужин/g, 'банкет').match(/[а-яa-z0-9]{4,}/g) || []).map((a) => a.slice(0, Math.max(4, a.length - 2))).filter((a) => !STOP.test(a));
  const like = (s, L, txt) => {
    const A = base(s); let best = null, top = 0;
    L.forEach((x) => { const K = base(txt(x)), n = A.filter((a) => K.some((b) => a.startsWith(b) || b.startsWith(a))).length; if (n > top) { top = n; best = x; } });
    return top && top * 2 >= A.length ? best : null;
  };
  /* «в 22:00», «в 9 вечера», «на 17»; время без уточнения берём ближайшее к ref */
  const CLOCK = `(?:^|\\s)(?:в|на|к|с)\\s+(\\d{1,2})(?:[:.](\\d\\d))?(?:\\s+час(?:а|ов|ам)?)?(?:\\s+(утра|дня|вечера|ночи))?(?![\\d:.]*\\d)(?!\\s*(?:мин|час|гост|чел|дн|тыс|руб|кг|кило|ярус|стол|порци|персон|${MON}))(?=[\\s,.!?]|$)`;
  const clock = (s, ref = '19:00') => {
    const m = new RegExp(CLOCK, 'i').exec(s); if (!m) return null; let h = +m[1]; const n = +(m[2] || 0), p = (m[3] || '').toLowerCase(); if (h > 23 || n > 59) return null;
    if ((p === 'дня' || p === 'вечера') && h < 12) h += 12; else if (p === 'ночи' && h === 12) h = 0; else if (!p && !m[2] && h < 12) { const far = (x) => Math.abs(x * 60 - mm(ref)); if (far(h + 12) < far(h)) h += 12; }
    return hm(h * 60 + n);
  };
  const LONG = /\s*(?:на\s+)?(?:(\d{1,3})\s*мин[а-я]*|(полчаса)|(полтора\s+часа)|(?:(\d)\s*час[а-я]*)|на\s+(час)(?![а-я]))/i;
  const longer = (s) => { const m = LONG.exec(s); return !m ? 0 : m[1] ? +m[1] : m[2] ? 30 : m[3] ? 90 : m[4] ? m[4] * 60 : 60; };
  /* программа кончается позже, чем закрывается площадка */
  const over = (L = timing()) => { const lim = till(), z = L.length && L[L.length - 1].end; return !!lim && !!z && len(L[0].t, z) > len(L[0].t, lim); };
  EV.tm = { mm, hm, len, till, early, clock, longer, like, inOrder, over, CLOCK, LONG };

  /* с подрядчиком ещё не договорились: договор и деньги потом */
  const notYet = (v) => ({ t: EV.stageOf(v) === 'wait' ? `${EV.nm(v)}: ждём ответ. Сначала подтверждение, потом договор и предоплата.` : `${EV.nm(v)}: сначала выберите, потом договор и предоплата.`, c: [] });

  EV.planAnswer = (t, w, x = {}) => {
    const raw = (x.raw || t).trim(), T = x.T || ` ${t} `, q = !!x.q, id = w === 'concept' ? 'decor' : w, V = id ? vend(id) : null;
    const addTask = (s) => {
      const d = dateIn(s.toLowerCase()) || new Date(Math.min(+add(EV.T, 14), +add(party(), -1))), n = cap(noDate(s).replace(/\s+/g, ' ').replace(/^[\s:,]+|[\s:,.]+$/g, '')); if (!n) return null;
      put(`u${Date.now()}`, { own: 1, t: n, due: iso(d), who: 'me' }); return { t: `Добавил в план: «${n}», до ${EV.dayShort(d)}.`, go: 'plan', c: [] };
    };
    let m = /^(?:добав(?:ь|ить|им)|запиши|поставь|создай)(?:те)?\s+(?:новую\s+|в\s+план\s+)?(?:задач[уи]|напоминание)\s*[:,]?\s*(.*)$/i.exec(raw);
    if (m) { const r = m[1] && addTask(m[1]); if (r) return r; return { t: 'Запишите задачу и срок.', fn: () => { if (EV.isMob() && ACT.chatClose) ACT.chatClose(); nav('plan'); ACT.tAdd(); }, c: [] }; }
    m = /^напомни(?:те)?\s+(?:мне\s+)?(?:(?:про|об?|насч[её]т)\s+)?(.+)$/i.exec(raw);
    if (m && !/^(?:какой|какая|какую|какое|какие|бюджет|дат[уаы]|адрес|телефон|сколько|когда|где|кто|что)(?![а-яё])/i.test(m[1])) {
      const k = like(noDate(m[1]), tasks().filter((z) => !z.done), (z) => z.t); if (k) return { t: `Это уже в плане: «${k.t}», ${low(dueTxt(k))}.${/^сейчас/i.test(dueTxt(k)) ? '' : ' Напомню заранее.'}`, go: 'plan', c: [] };
      const r = addTask(m[1]); if (r) return r;
    }
    /* убрать задачу или пункт */
    m = !q && /^(?:удал(?:и|ить)|убер(?:и|ите)|убрать|вычеркни)\s+(?:(задачу|пункт)|из\s+(плана|тайминга|программы))\s*[:,]?\s*(.+)$/i.exec(raw);
    if (m) {
      const inT = /пункт/i.test(m[1] || '') || /тайм|прог/i.test(m[2] || ''), k = !inT && like(m[3], tasks(), (z) => z.t), i = !k && like(m[3], timing(), (z) => z.title);
      if (k) { if (k.own) { const c = { ...S.tasks }; delete c[k.id]; S.tasks = c; } else put(k.id, { del: 1 }); return { t: `Убрал из плана: «${k.t}».`, go: 'plan', c: [] }; }
      if (i) return EV.progTell(raw, i.id);
      return { t: inT ? 'Такого пункта в программе дня нет.' : 'Такой задачи в плане нет.', go: inT ? undefined : 'plan', c: [] };
    }
    const hr = q && EV.hourAnswer(T, w); if (hr) return hr;
    /* деньги: когда, сколько уже, отметить */
    if ((q || / (?:когда|сколько) /.test(T)) && / (?:оплат[а-я]*|оплач[а-я]*|предоплат[а-я]*|платить|платим|заплат[а-я]*|внести|внесли|аванс[а-я]*) /.test(T)) {
      const L = tasks(), of = (k) => V && L.find((z) => z.pay === k && z.v.id === V.id), r = of('rest'), a = of('pre'), p = V && pay(V);
      if (/ (?:уже|оплатили|оплачен[ао]?|заплатили|внесли) /.test(T) && !/ когда /.test(T)) {
        if (V) return { t: p.rest ? `${EV.nm(V)}: оплачено полностью.` : p.pre ? `${EV.nm(V)}: внесли ${money(p.pre)}, осталось ${money(restOf(V))}.` : `${EV.nm(V)}: пока ничего не оплачено. Предоплата ${money(preOf(V))}.`, go: 'plan', c: [] };
        return { t: paid() ? `Оплатили ${money(paid())} из ${money(owed())}.` : `Пока ничего. Всего подрядчикам ${money(owed())}: сначала предоплаты, остатки перед мероприятием.`.replace('мероприятием', P().wed ? 'свадьбой' : 'мероприятием'), go: 'plan', c: [] };
      }
      if (V) return { t: p.rest ? `${EV.nm(V)}: всё оплачено.` : `${EV.nm(V)}: ${p.pre ? `предоплату внесли, остаток ${money(restOf(V))}${r ? ` ${low(dueTxt(r))}` : ''}` : `предоплата ${money(preOf(V))}${a ? ` ${low(dueTxt(a))}` : ''}, остаток ${money(restOf(V))}${r ? ` ${low(dueTxt(r))}` : ''}`}.`, go: 'plan', c: [] };
      if (!EV.vendors().some((v) => ok(v.id))) return { t: `Пока ничего. Предоплату вносят после договора, остаток за две недели до ${P().w.gen}.`, go: 'plan', c: [] };
      const n = L.find((k) => !k.done && k.pay);
      return n ? { t: `Ближайшая оплата: ${low(n.t)}, ${low(dueTxt(n))}. Сумма ${money(n.sum)}.`, go: 'plan', c: [] } : { t: 'Всё оплачено.', go: 'plan', c: [] };
    }
    if (!q && / (?:оплатил[аи]?|заплатил[аи]?|оплачен[ао]?|внес|внесли|внесла|перевел[аи]?|отметь предоплат[а-я]*) /.test(T) && V) {
      if (!ok(V.id)) return notYet(V);
      const rest = / (?:остат[а-я]*|полност[а-я]*) /.test(T); setPay(V, rest ? 'rest' : 'pre', true);
      return { t: `Отметил: ${EV.nm(V)}, ${rest ? 'оплачено полностью' : `предоплата ${money(pay(V).pre)}`}.`, go: 'plan', c: [] };
    }
    /* задача сделана */
    if (!q && V && !ok(V.id) && / договор[а-я]* /.test(T) && / (?:отметь|отметить|готово|сделано|подписал[аи]?) /.test(T)) return notYet(V);
    if (!q && / (?:отметь|отметить|закрой|готово|сделано|сделал[аи]?|провели|прошла|прошло|закончили|подписал[аи]?|согласовал[аи]?|утвердил[аи]?|выполнен[ао]?) /.test(T)) {
      const k = like(raw.replace(/отметь|отметить|закрой|готово|сделано|сделал[аи]?|провели|прошл[ао]|закончили|подписал[аи]?|согласовал[аи]?|утвердил[аи]?|выполнен[ао]?/gi, ' '), tasks().filter((z) => !z.done), (z) => z.t);
      if (k && k.pay === 'pre' && !/ (?:предоплат|оплат|внес)/.test(T)) return { t: `Отлично. Осталась предоплата, ${money(k.sum)}: внесёте, и дата закреплена.`, c: [`Оплатили: ${low(k.v.role)}`] };
      if (k) { setDone(k.id, true); return { t: `Отметил: «${k.t}». ${EV.nextSay('Следом')}`.trim(), go: 'plan', c: [] }; }
    }
    /* отправить */
    if (!q && / (?:отправ[а-я]*|разошли|разослать|перешли) /.test(T)) {
      if (/ (?:тайминг[а-я]*|программ[а-я]*|расписани[а-я]*) /.test(T)) return { t: EV.progSay(), go: 'plan/program', c: [] };
    }
    if (/ (?:закрыва[а-я]*|закро[а-я]*|до скольки|до какого часа) /.test(T) && till()) return { t: [`Площадка открыта до ${till()}, финал по программе в ${timing()[timing().length - 1].end}.`, over() ? 'Сократите последние пункты или попросите продлить.' : ''].filter(Boolean), c: [] };
    /* когда и во сколько */
    if (/ (?:когда|во сколько|в котором часу|сколько длится|сколько идет) /.test(T) && !/ (?:закр|приглас|приглаш|просмотр|посмотреть|ответ|подтверд|прогноз|дедлайн|монтаж|заезд|застройк)/.test(T)) {
      const L = timing(), i = like(raw, L, (z) => z.title); if (i) return { t: `${i.title}: ${i.t}–${i.end}.`, c: [] };
      const k = like(raw, tasks(), (z) => z.t); if (k && !V) return { t: `${k.t}: ${k.done ? 'уже сделано' : low(dueTxt(k))}.`, c: [] };
      if (V) { const f = L.find((z) => z.who.includes(V.id)); if (f) return { t: `${EV.nm(V)}: с ${f.t}, ${low(f.title)}.`, c: [] }; if (k) return { t: `${k.t}: ${k.done ? 'уже сделано' : low(dueTxt(k))}.`, c: [] }; }
      if (/ (?:начало|начина[а-я]*|начнем|начнется|старт[а-я]*|приезж[а-я]*|прие[дх][а-я]*|гост[а-я]*) /.test(T)) return { t: `Начало в ${L[0].t}: ${low(L[0].title)}.`, c: [] };
      if (/ (?:конец|заканчива[а-я]*|закончи[а-я]*|финал[а-я]*|разъез[а-я]*) /.test(T)) return { t: `Финал в ${L[L.length - 1].end}.${till() ? ` Площадка открыта до ${till()}.` : ''}`, c: [] };
    }
    if (/ рассад/.test(T) && EV.hallFits()) return { t: EV.hallSent() ? 'Схема зала уже у площадки. Столы можно поправить и отправить её ещё раз.' : 'Открыл схему зала: столы можно двигать, добавлять и убирать.', go: 'plan/hall', c: [] };
    if (/ проверить в договор/.test(T)) return { t: ['Проверьте четыре вещи: точную дату и часы, что входит в цену, когда вернут предоплату и что будет, если подрядчик заболеет.', 'Для площадки ещё план на случай дождя.'], c: [] };
    if (/ (?:дожд|погод|непогод)/.test(T)) { const v = EV.ven(); return { t: EV.inSum('venue') ? `${EV.rainTxt(v)}${EV.wet(v) ? ' Решение принимают утром, программа не меняется.' : ''}` : EV.need('venue') ? 'Сначала выберите площадку: у каждой на случай дождя своё место.' : 'Если что-то будет под открытым небом, приготовьте на случай дождя зал или шатёр.', c: [] }; }
    if (/ (?:текст приглашен|напиши приглашен|приглашение гост)/.test(T)) {
      const p = P(), first = p.wed ? `Дорогие друзья! ${cap(EV.whenPrep())} мы женимся и очень хотим видеть вас рядом.` : p.corp ? `Коллеги, приглашаем на ${p.w.acc || 'корпоратив'} ${EV.whenPrep()}!` : `Друзья! ${cap(EV.whenPrep())} собираю близких на праздник, буду рад${D.me.g === 'm' ? '' : 'а'} вам.`;
      return { t: [`${first} Ждём к ${timing()[0].t}${EV.whereNm() ? `, ${EV.nx(EV.whereNm())}` : ''}.`], c: [] };
    }
    return null;
  };
})();
