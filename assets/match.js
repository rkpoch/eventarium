/* подбор: крупно проценты, вокруг них ровным кольцом идут фото того, что нашлось */
(() => {
  const { $, $$, S, VIEWS, nav, pic, reduced, ty } = EV;
  const root = $('#quiz'), box = $('#qbox'), foot = $('#qfoot'), bar = $('#qbar'), cnt = $('#qnum');
  /* счёт до 100, пауза, уход, мс */
  const RUN = 1500, HOLD = 100, OUT = 320;
  let run = 0;
  const live = (id) => id === run && location.hash === '#match';
  const lim = (x) => Math.max(0, Math.min(1, x)), smooth = (x) => { const t = lim(x); return t * t * (3 - 2 * t); }, RAD = Math.PI / 180;

  /* Кольцо: одинаковые карточки идут вокруг числа друг за другом, через равные промежутки и с одной скоростью.
     n — сколько их, R — радиус, P — откуда смотрим, tilt — насколько сверху, градусы. R и P в ширинах карточки, сама карточка 4:5, её размер в стилях.
     Подобрано так: спереди карточка закрывает только низ числа, слой меняет сбоку, где числа уже нет, край экрана никого не режет */
  const WIDE = { n: 8, R: 3.14, P: 6.9, tilt: 17.8 }, TALL = { n: 6, R: 2.06, P: 4.9, tilt: 27 };
  const geo = () => (innerWidth > 760 && innerWidth > innerHeight * 0.8 ? WIDE : TALL);
  /* Градусы на кольце: 0 прямо перед числом, 90 справа, 180 за ним. Карточки появляются через равное время в одной и той же точке поверх числа, левее середины,
     и за это время кольцо поворачивается ровно на шаг: последняя замыкает его к 100% */
  const BORN = -9, FIRST = 30;
  const turn = (n) => { const step = 360 / n, gap = (RUN - 70 - FIRST) / (n - 1 || 1); return { gap, at: (j, t) => BORN + ((t - FIRST) / gap - j) * step }; };

  /* age — сколько карточка уже видна, end — уход, 0…1: кольцо поворачивается к нам кругом и раскрывается за края экрана, far — во сколько раз */
  function put(el, g, deg, age, end, far) {
    const a = deg * RAD, e = end ** 1.8, R = g.R * (1 + (far - 1) * e), i = (g.tilt + (90 - g.tilt) * smooth(end * 1.15)) * RAD, d = R * Math.cos(a);
    const m = g.P / (g.P + g.R * Math.cos(g.tilt * RAD) * (1 - e) - d * Math.cos(i)), s = 1 - 0.18 * (1 - lim(age / 160)) ** 3;
    el.style.transform = `translate(${(R * Math.sin(a) * m * 100 - 50).toFixed(2)}%, ${(d * Math.sin(i) * m * 80 - 50).toFixed(2)}%) scale(${(m * s).toFixed(4)})`;
    el.style.zIndex = 500 + Math.sign(d) + Math.round(d * 20); el.style.opacity = (1 - (1 - lim((age + 17) / 80)) ** 2).toFixed(3);
  }

  /* бледный кадр на нашем фоне кажется приглушённым, поэтому на кольцо берём снимок с цветом и ясным предметом. У кого такого нет, от того обычный */
  const EYE = `v-letny-1 orangery-hero kzn-restaurant venue-lipovy-tent lake-aisle kzn-veranda v-ksail-1 v-roof-1 v-prech-6 case-garden-dinner tent-table-lights v-kzhuravl-5 v-krasnaya-6 v-cech-2 v-prichal-2 corp-rooftop
    f-furshet-3 f-sous-4 f-seasons-1 f-stol-1 f-fire-2 f-mindal-1 f-dom-3 f-grill-3 f-teplo-3
    d-vetka-4 d-fleur-1 d-polevye-1 d-vaza-3 decor-balloons d-myata-2 d-sadstol-4 d-shar-2
    p-orlov p-host-maxim p-host-belov p-host-elena p-host-lilia p-host-ramil
    c-sever-2 c-lavrova-2 c-plenka-3 c-alsu-5 c-denis-4 couple-sunset corp-party c-lavrova-k-2 c-sever-k-2 c-sokolov-b-1 c-plenka-b-1 c-sever-b-1 c-lavrova-b-2
    c-minuta-1 c-kadr-4 c-lenta-3 c-mig-2 event-party c-minuta-k-1 c-lenta-k-2 c-kadr-k-2`.split(/\s+/);
  const vivid = (l) => [...l].sort((a, b) => EYE.includes(b) - EYE.includes(a));
  /* фото настоящих вариантов под этот запрос: поровну от каждого раздела, без повторов */
  function photos(max) {
    const all = (k, l) => [...l.map((x) => vivid([EV.faceOf(k, x), ...EV.picsOf(x)])[0]), ...vivid(l.flatMap(EV.picsOf))], L = [], out = new Set();
    [['venue', () => EV.venuePool().fit], ['catering', () => EV.caterPool()], ['decor', () => EV.teamPool('decor')]].forEach(([k, get]) => { if (EV.need(k)) L.push(all(k, get())); });
    const F = EV.roles().map((r) => all(r.id, EV.teamPool(r.id))), ph = [];
    for (let i = 0; F.some((f) => i < f.length); i++) F.forEach((f) => f[i] && ph.push(f[i]));
    L.push(ph);
    for (let more = true; more && out.size < max;) {
      more = false;
      L.forEach((l) => { const f = l.find((z) => z && !out.has(z)); if (f && out.size < max) { out.add(f); more = true; } });
    }
    return [...out];
  }
  /* медленный интернет: фото этого экрана просим заранее, пока человек отвечает на последние вопросы */
  const asked = new Set();
  EV.preMatch = (b) => EV.withBrief(b, () => photos(geo().n)).forEach((f) => {
    const u = EV.img(f, 'm'); if (asked.has(u)) return; asked.add(u);
    document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', href: u, fetchPriority: 'low' }));
  });
  /* ушли с вопроса раньше, чем загрузились его картинки: лишние отменяем, чтобы не держали интернет */
  EV.dropPics = () => $$('img', box).forEach((x) => { if (!x.complete && !asked.has(x.getAttribute('src'))) x.removeAttribute('src'); });
  const title = () => ((S.brief.need || []).length ? 'Подбираем варианты' : EV.have().length ? 'Подбираем остальное' : `Подбираем всё для ${EV.P().w.gen}`);

  /* цифры одной ширины, чтобы счёт не дрожал; только первой единице своя ширина, иначе после неё щель */
  const num = (v) => String(v).replace(/^1/, '<i>1</i>');

  function fly(id, g, els, done) {
    const n = $('.mt__n', box), c = $('.mt__c', box), { gap, at } = turn(els.length);
    const t0 = performance.now(), ready = [], free = els.map((_, j) => j), on = [];
    let next = FIRST, far = 0;
    els.forEach((el, k) => { $('img', el).decode().then(() => { ready[k] = el; }, () => {}); });
    (function frame() {
      if (!live(id)) return;
      const t = performance.now() - t0, end = lim((t - RUN - HOLD) / OUT), v = Math.round(smooth(t / RUN) * 100), k = t < next || t > RUN ? -1 : ready.findIndex(Boolean);
      if (n.textContent !== String(v)) { n.innerHTML = num(v); c.setAttribute('aria-valuenow', v); }
      /* новая карточка появляется поверх числа: встаёт на то свободное место кольца, которое сейчас ближе всех к нам. Фото опоздало — порядок и промежутки не сбиваются */
      if (k >= 0) {
        free.sort((a, b) => Math.cos(at(b, t) * RAD) - Math.cos(at(a, t) * RAD));
        on.push([ready[k], free.shift(), t]); ready[k] = null; next = Math.max(next + gap, t + 110);
      }
      if (end > 0) {
        if (!far && els[0]) { const w = els[0].offsetWidth, r = c.getBoundingClientRect(), y = (r.top + r.bottom) / 2; far = 1.15 * Math.hypot(innerWidth / w / 2 + 0.5, Math.max(y, innerHeight - y) / w + 0.7) / g.R; }
        root.classList.add('is-out'); c.style.transform = `translate(-50%, -50%) scale(${(1 + 0.12 * smooth(end * 2)).toFixed(4)})`; c.style.opacity = (1 - smooth(end * 2.2)).toFixed(3);
      }
      on.forEach(([el, j, b]) => put(el, g, at(j, t), t - b, end, far));
      if (end >= 1) done(); else requestAnimationFrame(frame);
    })();
  }

  VIEWS.match = (args, prev) => {
    const q = S.quiz, go = () => { if (S.authed && !S.again) { S.opened = true; nav('project', { replace: true }); EV.tellRelax(); } else nav('login', { replace: true }); };
    if (!S.b || !q || !q.done) { nav(S.opened ? 'project' : 'start', { replace: true }); return; }
    /* второй раз, после перезагрузки или «Назад», не крутим */
    if (prev !== 'quiz' && prev !== 'start') { go(); return; }
    const id = ++run, g = geo(), done = () => { if (!live(id)) return; run++; go(); };
    root.className = 'quiz quiz--match'; $('#landing').hidden = true; $('#cab').hidden = true; root.hidden = false;
    document.documentElement.classList.remove('in-cab'); document.documentElement.classList.add('in-quiz');
    bar.innerHTML = ''; cnt.textContent = ''; foot.innerHTML = '';
    EV.dropPics(); box.innerHTML = `<section class="mt"><h1 class="mt__h">${ty(title())}</h1><div class="mt__o${g === TALL ? ' is-tall' : ''}">${photos(g.n).map((f) => `<span class="mt__p">${pic(f, 'm')}</span>`).join('')}
        <p class="mt__c num" role="progressbar" aria-label="${title()}" aria-valuemin="0" aria-valuemax="100"><span class="mt__n">0</span>%</p></div></section>`;
    const els = $$('.mt__p', box); $$('.mt__p img', box).forEach((x) => { x.loading = 'eager'; x.decoding = 'async'; });
    /* без движения: сразу всё кольцо и 100% */
    if (reduced) { const { at } = turn(els.length); els.forEach((el, j) => put(el, g, at(j, RUN), 1e3, 0, 1)); $('.mt__n', box).innerHTML = num(100); setTimeout(done, 700); return; }
    fly(id, g, els, done);
  };
})();
