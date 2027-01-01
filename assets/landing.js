/* Ивентариум — лендинг (перенесён из одобренной демки 09.12), бриф с Брификом, сборка черновика, вход. */
(() => {
  'use strict';
  const { $, $$, NB, sleep, reduced, esc, plural, icon, num, money, mln, ty, img, bfSvg } = EV;
  const mqMobile = matchMedia('(max-width: 760px)');
  const mqTall = matchMedia('(min-width: 761px) and (max-width: 1010px) and (orientation: portrait)');
  const isMobile = () => mqMobile.matches;
  const tick = (s = 12) => `<span class="tick">${icon('i-check', s)}</span>`;
  const shortMoney = (n) => n >= 1e6
    ? `${(n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: 1 })}${NB}млн${NB}₽`
    : `${Math.round(n / 1e3)}${NB}тыс.${NB}₽`;
  const sheetOpen = () => !!document.getElementById('mdl');

  /* ---------------- rail of frame cards ---------------- */
  // Desktop: one full screen, the cards page one by one. Mobile: a horizontal swipe carousel.
  const stage = $('#stage');
  const rail = $('#rail');
  const track = $('#track');
  const cards = $$('.card', track);
  const bgs = $$('.bg__img');
  const tabs = $$('#pager button');
  const STEPS = cards.length - 1;
  const GAP = 28;
  let mode = 'intro';
  let pos = 0;
  let shownBg = 0;
  let geo = { top: 150, h: 520, z: 1 };
  let lastBottom = 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const LIGHT = bgs.findIndex((b) => b.hasAttribute('data-light-fallback'));
  function setBg(i) {
    // desktop quiz keeps the photo that was on screen when the brief was sent (blurred and lightened by .dim)
    if (mode !== 'intro' && !isMobile()) return;
    i = clamp(i, 0, bgs.length - 1);
    let dark = bgs[i].dataset.tone === 'dark';
    // the quiz and the mobile hero always sit on a light photo
    if (dark && (mode !== 'intro' || isMobile())) { i = LIGHT; dark = false; }
    stage.classList.toggle('is-dark', dark);
    stage.classList.toggle('no-veil', bgs[i].dataset.veil === 'off');
    stage.classList.toggle('soft-veil', bgs[i].dataset.veil === 'soft');
    stage.classList.toggle('strong-veil', bgs[i].dataset.veil === 'strong');
    if (i === shownBg) return;
    shownBg = i;
    bgs.forEach((b, k) => b.classList.toggle('is-active', k === i));
  }
  function setTabs(i) {
    tabs.forEach((t, k) => { t.classList.toggle('is-active', k === i); t.setAttribute('aria-selected', String(k === i)); });
  }

  function renderRail() {
    if (isMobile()) return;
    const step = geo.h + GAP * geo.z;
    cards.forEach((c, k) => {
      const o = k - pos;
      const op = o < 0 ? 0 : o > 1 ? 0 : 1;
      const sc = o < 0 ? 0.94 : 1;
      c.style.transform = `translate3d(0, ${(o * step).toFixed(1)}px, 0) scale(${sc})`;
      c.style.opacity = String(op);
      c.style.pointerEvents = op ? '' : 'none';
      c.setAttribute('aria-hidden', String(pos !== k));
      $$('button, a', c).forEach((b) => { b.tabIndex = pos === k ? 0 : -1; });
    });
    setTabs(pos);
    if (mode === 'intro') setBg(pos);
  }

  // Desktop: full-screen paging. One gesture (a mouse notch or a trackpad swipe) = one card.
  // Each gesture flips at most once; its trackpad inertia is swallowed, and a new swipe is told
  // from that inertia by a pause, a change of direction or a fresh rise after the decay.
  const FLIP_GAP = 320;
  let lastFlip = -1e4, flipTimer = 0;
  function setActive(i) {
    i = clamp(i, 0, STEPS);
    if (i === pos) return false;
    pos = i;
    lastFlip = performance.now();
    renderRail();
    return true;
  }
  function flipBy(dir) {
    const wait = FLIP_GAP - (performance.now() - lastFlip);
    clearTimeout(flipTimer);
    if (wait > 0) flipTimer = setTimeout(() => { if (mode === 'intro') setActive(pos + dir); }, wait);
    else setActive(pos + dir);
  }
  // the gesture model works on speed (px/ms), so wheel events Chrome merges under load don't look like a new swipe
  const G = { t: -1e4, start: 0, dir: 0, ema: 0, peak: 0, low: 0, decay: false, rises: 0, acc: 0, used: false, native: false };
  function newGesture(now, dir, v) {
    Object.assign(G, { start: now, dir, ema: v, peak: v, low: v, decay: false, rises: 0, acc: 0, used: false, native: false });
    return true;
  }
  function feed(now, dir, abs) {
    const gap = now - G.t;
    G.t = now;
    const v = abs / clamp(gap, 8, 60);
    if (gap > 180 || dir !== G.dir) return newGesture(now, dir, abs / 16);
    G.ema = G.ema * 0.5 + v * 0.5;
    if (!G.decay) {
      if (G.ema > G.peak) G.peak = G.ema;
      else if (G.ema < G.peak * 0.62) { G.decay = true; G.low = G.ema; }
      return false;
    }
    if (G.ema < G.low) { G.low = G.ema; G.rises = 0; return false; }
    // a new swipe on top of the previous one's inertia
    if (v > Math.max(G.low * 2.4, G.low + 0.5) && now - G.start > 220) {
      if (++G.rises >= 2) return newGesture(now, dir, v);
    } else G.rises = 0;
    return false;
  }
  stage.addEventListener('wheel', (e) => {
    if (isMobile() || mode !== 'intro' || sheetOpen()) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const ta = e.target.closest('textarea');
    if (ta && ta.scrollHeight > ta.clientHeight + 2) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    const dir = Math.sign(dy);
    if (!dir) return;
    const now = performance.now();
    feed(now, dir, Math.abs(dy));

    // the footer is in view: plain page scroll, and that gesture never flips a card
    if (window.scrollY > 1) { G.native = true; G.used = true; return; }
    if (G.native || G.used) { e.preventDefault(); return; }
    const target = pos + dir;
    if (target < 0) return;
    if (target > STEPS) {
      // the swipe that brought the last card in must not run on into the footer
      if (now - lastFlip < 600) { G.used = true; e.preventDefault(); return; }
      G.native = true; G.used = true; return;
    }
    e.preventDefault();
    G.acc += Math.abs(dy);
    if (G.acc >= 4) { G.used = true; flipBy(dir); }  // a single macOS mouse notch is ~4px
  }, { passive: false });

  document.addEventListener('keydown', (e) => {
    if (isMobile() || mode !== 'intro' || $('#landing').hidden || sheetOpen()) return;
    if (e.target.closest('textarea, input, select, [contenteditable]')) return;
    if (e.key === ' ' && e.target.closest('button, a')) return;
    if (window.scrollY > 1) return;
    if (['ArrowDown', 'PageDown', ' '].includes(e.key) && pos < STEPS) { e.preventDefault(); setActive(pos + 1); }
    else if (['ArrowUp', 'PageUp'].includes(e.key) && pos > 0) { e.preventDefault(); setActive(pos - 1); }
  });

  // touch screens wider than the phone layout: a vertical swipe on the photo flips a card
  let touchY = null;
  stage.addEventListener('touchstart', (e) => {
    touchY = (!isMobile() && mode === 'intro' && !e.target.closest('#left')) ? e.touches[0].clientY : null;
  }, { passive: true });
  stage.addEventListener('touchmove', (e) => {
    if (touchY == null || window.scrollY > 1) return;
    const dir = Math.sign(touchY - e.touches[0].clientY);
    if (dir && pos + dir >= 0 && pos + dir <= STEPS) e.preventDefault();
  }, { passive: false });
  stage.addEventListener('touchend', (e) => {
    if (touchY == null || isMobile() || mode !== 'intro') return;
    const dy = touchY - e.changedTouches[0].clientY; touchY = null;
    if (Math.abs(dy) > 40) setActive(pos + (dy > 0 ? 1 : -1));
  }, { passive: true });

  function goTo(i) {
    i = clamp(i, 0, STEPS);
    if (isMobile()) {
      const c = cards[i];
      track.scrollTo({ left: c.offsetLeft - (track.clientWidth - c.clientWidth) / 2, behavior: reduced ? 'auto' : 'smooth' });
      return;
    }
    if (window.scrollY > 1) window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    setActive(i);
  }
  tabs.forEach((t, k) => t.addEventListener('click', () => goTo(k)));
  cards.forEach((c, k) => c.addEventListener('click', (e) => {
    if (isMobile() || e.target.closest('button')) return;
    if (pos !== k) goTo(k);
  }));

  // Cards stand on the same baseline as the brief field
  function measure() {
    if ($('#landing').hidden) return;
    if (isMobile()) { rail.style.removeProperty('--card-top'); rail.style.removeProperty('--card-h'); return; }
    const head = EV.lenOf('--head') || 84, z = EV.scale();
    const stTop = stage.getBoundingClientRect().top;
    let bottom = lastBottom;
    if (!intro.hidden) { bottom = composer.getBoundingClientRect().bottom - stTop; lastBottom = bottom; }
    if (!bottom) bottom = stage.clientHeight * 0.74;
    // the white plate (not the frame) sits on the field's baseline: plate inset 16 + frame border 3
    const frameBottom = bottom + 19 * z;
    // портретный планшет: заголовок стоит над кадром, поэтому верх кадра считаем от высоты экрана
    const top = mqTall.matches ? stage.clientHeight * 0.283 : Math.max(head + 70 * z, frameBottom - 560 * z);
    const h = Math.max(320 * z, frameBottom - top);
    geo = { top, h, z };
    rail.style.setProperty('--card-top', top.toFixed(1) + 'px');
    rail.style.setProperty('--card-h', h.toFixed(1) + 'px');
    renderRail();
    focusBg();
  }

  // Photos with a focal object (data-focus="fx fy fh [fw k kw]", fractions of the image): the object is scaled
  // to fill k (default 78%) of the card window height — or kw of its width for wide objects — and centred in
  // the window at any screen size; the image always still covers the screen.
  let peak = { key: '', h: 0, d: 0 };
  function focusBg() {
    const list = bgs.filter((b) => b.dataset.focus);
    if (!list.length) return;
    if (isMobile() || !geo) { list.forEach((b) => ['left', 'top', 'right', 'bottom', 'width', 'height', 'maxWidth', 'maxHeight', 'objectFit'].forEach((k) => (b.style[k] = ''))); return; }
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const sr = stage.getBoundingClientRect(), rr = rail.getBoundingClientRect();
    const panel = cards[0].querySelector('.card__panel');
    const z = geo.z, winTop = geo.top + 3 * z, winBottom = geo.top + geo.h - 16 * z - (panel ? panel.offsetHeight : 100);
    const winW = rr.width - 6 * z;
    const cx = rr.left - sr.left + rr.width / 2, cy0 = (winTop + winBottom) / 2;
    list.forEach((img) => {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      if (!iw) return;
      // data-focus-sm: an alternative framing for narrow laptops (< 1400 px), where the text column sits close to the frame
      const spec = vw < 1400 * z && img.dataset.focusSm ? img.dataset.focusSm : img.dataset.focus;
      const [fx, fy, fh, fw = 0, k = 0.78, kw = 0.8] = spec.split(/\s+/).map(Number);
      // data-lift: raise the object above the window centre by a share of the window height
      let cy = cy0 - (parseFloat(img.dataset.lift) || 0) * (winBottom - winTop), ay = fy;
      if (mqTall.matches) cy = Math.min(cy, ay * vh); // фото и так во всю высоту: не увеличиваем его ради точного центра
      // data-top="ft cut": pin the object's top edge (ft) just above the frame instead, so the frame crops it
      // by `cut` of the window height (a portrait's crown slightly cut by the border)
      if (img.dataset.top) {
        const [ft, cut] = img.dataset.top.split(/\s+/).map(Number);
        ay = ft; cy = winTop - cut * (winBottom - winTop);
      }
      let fit = (k * (winBottom - winTop)) / (fh * ih);
      if (fw) fit = Math.min(fit, (kw * winW) / (fw * iw));
      const sc = Math.max(vw / iw, vh / ih, fit,
        cx / (fx * iw), (vw - cx) / ((1 - fx) * iw), cy / (ay * ih), (vh - cy) / ((1 - ay) * ih));
      const left = cx - fx * iw * sc;
      let top = cy - ay * ih * sc;
      // data-peak="x y": вершина шатра не торчит из щели над полем ввода — опускаем фото, чтобы она ушла за поле.
      // Считаем по пустому полю: пока человек пишет, поле растёт, а фото из-за этого не ездит
      if (img.dataset.peak && !mqTall.matches) {
        const f = composer.getBoundingClientRect(), key = vw + 'x' + vh;
        if (!intro.hidden && (peak.key !== key || f.height <= peak.h + 1)) {
          const [px, py] = img.dataset.peak.split(/\s+/).map(Number);
          const x = left + px * iw * sc, up = f.top - sr.top + 4 * z - (top + py * ih * sc);
          peak = { key, h: f.height, d: x > f.left - sr.left && x < f.right - sr.left && up > 0 && up < 70 * z ? up : 0 };
        }
        top = Math.min(0, top + peak.d);
      }
      Object.assign(img.style, { left: left.toFixed(1) + 'px', top: top.toFixed(1) + 'px',
        right: 'auto', bottom: 'auto', width: (iw * sc).toFixed(1) + 'px', height: (ih * sc).toFixed(1) + 'px', maxWidth: 'none', maxHeight: 'none', objectFit: 'fill' });
    });
  }
  bgs.forEach((b) => b.dataset.focus && b.addEventListener('load', focusBg));

  let scrollRaf = 0;
  track.addEventListener('scroll', () => {
    if (!isMobile()) return;
    cancelAnimationFrame(scrollRaf);
    scrollRaf = requestAnimationFrame(() => {
      const center = track.scrollLeft + track.clientWidth / 2;
      let best = 0, bd = Infinity;
      cards.forEach((c, k) => { const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - center); if (d < bd) { bd = d; best = k; } });
      setTabs(best);
      if (mode === 'intro') setBg(best);
    });
  }, { passive: true });

  mqMobile.addEventListener('change', () => {
    cards.forEach((c) => { c.style.transform = ''; c.style.opacity = ''; c.style.pointerEvents = ''; });
    shownBg = -1; setBg(isMobile() ? LIGHT : pos);
    measure();
  });

  /* ---------------- composer ---------------- */
  const composer = $('#composer');
  const brief = $('#brief');
  const intro = $('#intro');
  const dialog = $('#dialog');

  const RESTING = brief.placeholder;

  let twStop = true; // static placeholder, no typing animation
  const stopTypewriter = () => { if (!twStop) { twStop = true; brief.placeholder = RESTING; } };
  brief.addEventListener('focus', stopTypewriter);
  brief.addEventListener('input', () => { stopTypewriter(); autosize(brief); });

  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 200 * EV.scale()) + 'px'; }
  function shake() { composer.classList.remove('is-shake'); void composer.offsetWidth; composer.classList.add('is-shake'); }

  // Audience switcher above the brief: the white pill slides to the chosen tab
  const aud = $('.aud');
  if (aud) {
    const audIn = $('.aud__in', aud), thumb = $('.aud__thumb', aud), audTabs = $$('.aud__tab', aud);
    let busyUntil = 0;
    const setActive = (t) => audTabs.forEach((b) => { const on = b === t; b.classList.toggle('is-active', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    const moveThumb = (x, w, anim) => {
      thumb.classList.toggle('no-anim', !anim);
      thumb.style.setProperty('--x', x + 'px');
      thumb.style.setProperty('--w', w + 'px');
    };
    const placeThumb = (anim) => {
      if (performance.now() < busyUntil) return;
      const a = $('.aud__tab.is-active', aud);
      if (!a || !a.offsetWidth) return;
      moveThumb(a.offsetLeft, a.offsetWidth, anim);
    };
    const pick = (t, focus) => {
      const prev = $('.aud__tab.is-active', aud);
      if (t === prev) { if (focus) t.focus(); return; }
      // measure where everything ends up (paddings shift with the choice), then animate both together
      audIn.classList.add('no-anim');
      setActive(t);
      const x = t.offsetLeft, w = t.offsetWidth;
      if (!reduced && prev) { setActive(prev); void audIn.offsetWidth; audIn.classList.remove('no-anim'); void audIn.offsetWidth; setActive(t); }
      else audIn.classList.remove('no-anim');
      busyUntil = performance.now() + (reduced ? 0 : 520);
      moveThumb(x, w, !reduced);
      if (focus) t.focus();
      if (isMobile()) aud.scrollTo({ left: x - (aud.clientWidth - w) / 2, behavior: reduced ? 'auto' : 'smooth' });
    };
    /* заголовок и подсказка в поле меняются вместе с аудиторией */
    const AUD = {
      client: ['Всё для организации <br class="br-d">мероприятия <br class="br-d"><span class="nw">в&nbsp;одной AI-платформе</span>', 'Опишите ваш проект, и\u00A0мы подберём площадку, кейтеринг и\u00A0специалистов'],
      agency: ['Подрядчики, сметы <br class="br-d">и&nbsp;клиенты агентства <br class="br-d"><span class="nw">в&nbsp;одной AI-платформе</span>', 'Опишите проект клиента, и\u00A0мы соберём площадку, кейтеринг и\u00A0команду под его бюджет'],
      vendor: ['Заказы на ваши услуги <br class="br-d">от&nbsp;клиентов и&nbsp;агентств <br class="br-d"><span class="nw">в&nbsp;одной AI-платформе</span>', 'Расскажите, что вы делаете и\u00A0где работаете, и\u00A0мы пришлём подходящие заказы'],
    };
    const h1 = $('#intro .h1');
    const setAud = (t) => {
      const a = AUD[t.dataset.aud]; if (!a || !h1) return;
      if (h1.innerHTML === a[0]) return;
      h1.classList.add('is-swap');
      setTimeout(() => { h1.innerHTML = a[0]; brief.placeholder = a[1]; h1.classList.remove('is-swap'); }, reduced ? 0 : 160);
    };
    audTabs.forEach((t) => t.addEventListener('click', () => { pick(t); setAud(t); }));
    aud.addEventListener('keydown', (e) => {
      const i = audTabs.findIndex((b) => b.classList.contains('is-active'));
      const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (k) { e.preventDefault(); const t = audTabs[(i + k + audTabs.length) % audTabs.length]; pick(t, true); setAud(t); }
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => placeThumb(false)).observe(audIn);
    placeThumb(false);
  }

  // "+" on a card writes it into the prompt and turns into a check; a second click takes it out
  const PICKS = [
    { acc: 'площадку', label: 'Площадки', services: ['Площадка'] },
    { acc: 'кейтеринг', label: 'Кейтеринг', services: ['Кейтеринг'] },
    { acc: 'специалистов', label: 'Специалисты', services: ['Ведущий', 'Фото и видео'] },
    { acc: 'агентство под ключ', label: 'Ивент-агентства', services: ['Агентство под ключ'] },
  ];
  const picked = new Set();
  /* фраза «Нужно подобрать …» в тексте одна: «+» меняет в ней список, остальное написанное не трогает */
  const ONE = PICKS.map((x) => x.acc).join('|');
  const PHRASE = new RegExp(`(^|\\s)нужно подобрать (?:${ONE})(?:(?:, | и )(?:${ONE}))*`, 'i');
  const listText = () => { const L = [...picked].sort().map((i) => PICKS[i].acc); return L.length > 1 ? `${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : L[0] || ''; };
  function syncPrompt() {
    const t = brief.value, m = PHRASE.exec(t), list = listText();
    if (m) {
      const a = t.slice(0, m.index + m[1].length), b = t.slice(m.index + m[0].length);
      brief.value = list ? `${a}Нужно подобрать ${list}${b.replace(/^\s+для\s*$/i, ' для ')}` : `${a.trim()} ${b.replace(/^\s*для(?=\s|$)/i, '').trim()}`.trim();
    } else if (list) {
      const own = t.trim().replace(/[.,;\s]+$/, '');
      brief.value = own ? `${own}${/[!?]$/.test(own) ? '' : '.'} Нужно подобрать ${list}` : `Нужно подобрать ${list} для `;
    }
    stopTypewriter();
    autosize(brief);
    if (!isMobile()) { brief.focus({ preventScroll: true }); brief.setSelectionRange(brief.value.length, brief.value.length); }
  }
  /* отметки на карточках всегда повторяют текст: стёр фразу — отметки снялись, вернулся к запросу — вернулись */
  function follow() {
    const m = PHRASE.exec(brief.value), said = m ? m[0].toLowerCase() : '';
    picked.clear(); PICKS.forEach((x, i) => { if (said.includes(x.acc)) picked.add(i); }); renderPicked();
  }
  function renderPicked() {
    $$('[data-add]').forEach((b) => {
      const i = +b.dataset.add, on = picked.has(i);
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', (on ? 'Убрать из запроса: ' : 'Добавить в запрос: ') + PICKS[i].label.toLowerCase());
    });
  }
  $$('[data-add]').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    const i = +b.dataset.add;
    if (picked.has(i)) picked.delete(i); else picked.add(i);
    renderPicked();
    syncPrompt();
  }));
  brief.addEventListener('input', follow);

  composer.addEventListener('submit', (e) => {
    e.preventDefault();
    /* подрядчик рассказывает о себе, а опросник спрашивает заказчика о мероприятии: до кабинета подрядчика поле у этой роли молчит */
    if ($('.aud__tab.is-active').dataset.aud === 'vendor') return;
    /* «… для» ждало продолжения, а его не дописали: висящее слово дальше не идёт */
    const text = brief.value.trim().replace(/\s+для$/i, '');
    if (text.length < 3) { shake(); brief.focus(); return; }
    brief.value = text;
    EV.startQuiz(text);
  });
  brief.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); composer.requestSubmit(); }
  });

  /* ---------------- ссылки главной ---------------- */
  const signIn = () => EV.signIn();
  /* человек уже вошёл: в единственное мероприятие возвращаем сразу, из нескольких он выбирает сам, а если остались только удалённые, открываем корзину */
  const last = () => (EV.S.authed ? { L: EV.events(), bin: EV.binned().length } : { L: [], bin: 0 });
  const mine = () => { const { L, bin } = last(); return L.length === 1 ? (L[0].wed ? 'Моя свадьба' : 'Моё мероприятие') : L.length || bin ? 'Мои мероприятия' : EV.S.authed ? 'Профиль' : 'Войти'; };
  const enter = () => { const { L, bin } = last(); if (L.length > 1) EV.pickEvent(); else if (L.length) EV.goEvent(L[0].id); else if (bin) EV.openBin(); else if (EV.S.authed) EV.nav('profile'); else signIn(); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a, button');
    if (!a) return;
    if (a.hasAttribute('data-noop')) { e.preventDefault(); return; }
    if (a.hasAttribute('data-home')) { e.preventDefault(); EV.nav('start'); window.scrollTo(0, 0); return; }
    if (a.hasAttribute('data-signin')) { e.preventDefault(); enter(); return; }
    if (a.hasAttribute('data-focus-composer')) {
      e.preventDefault();
      if ($('#landing').hidden) { EV.nav('start'); setTimeout(() => brief.focus({ preventScroll: true }), 80); return; } // из каталога
      window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
      brief.focus({ preventScroll: true });
    }
    if (a.classList.contains('top__burger')) {
      e.preventDefault();
      EV.menu(a, [
        { t: 'Каталог', fn: () => EV.nav('catalog') }, { t: 'Биржа запросов' }, { t: 'Тендеры' }, { t: 'Комьюнити' },
      ], { right: true }); // «Войти» стоит рядом, в самой шапке
    }
  });

  /* ---------------- экран ---------------- */
  EV.VIEWS.start = () => {
    $('#cab').hidden = true; $('#quiz').hidden = true; $('#landing').hidden = false;
    document.documentElement.classList.remove('in-cab', 'in-quiz');
    $('.top [data-signin]').textContent = mine();
    if (!EV.S.opened && EV.S.quiz && EV.S.quiz.text && !brief.value) { brief.value = EV.S.quiz.text; follow(); stopTypewriter(); autosize(brief); }
    /* проект уже открыт: поле чистое, можно начать новый */
    if (EV.S.opened && brief.value && EV.S.brief && brief.value === EV.S.brief.text) { brief.value = ''; follow(); autosize(brief); }
    measure();
  };
  EV.LANDING = { mine, setText: (t) => { brief.value = t; follow(); stopTypewriter(); autosize(brief); if (!isMobile()) { brief.focus({ preventScroll: true }); brief.setSelectionRange(t.length, t.length); } } };

  /* ---------------- init (from the demo) ---------------- */
  renderPicked();
  shownBg = -1;
  setBg(isMobile() ? LIGHT : 0);
  window.addEventListener('resize', () => { if (!$('#landing').hidden) measure(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!$('#landing').hidden) measure(); });
  if ('ResizeObserver' in window) new ResizeObserver(() => { if (mode === 'intro' && !$('#landing').hidden) measure(); }).observe(composer);
})();
