/* Видео в портфолио: плитка среди фото на странице подрядчика и ролик в просмотре на весь экран.
   Данные у подрядчика: video: [{ src, poster, len }]. Файлы лежат в assets/video, обложка — кадр из самого ролика, len — секунды.
   Свадебный ролик на корпоративе не нужен: kinds: ['wedding'] оставляет его только на свадьбах, без kinds он виден везде.
   Ролик загружается только после нажатия, до этого и пока он грузится, стоит обложка */
(() => {
  const { $, $$, icon } = EV;
  const file = (f) => (/^(?:[a-z]+:|\/)/.test(f) ? f : `assets/video/${f}`);
  const clock = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
  let quiet = false;   // выключенный звук остаётся выключенным и у следующего ролика

  EV.clipTile = (d) => `<img src="${file(d.poster)}" alt="" decoding="async"><span class="vt">${icon('i-play', 18)}<span class="num">${clock(Math.round(d.len))}</span></span>`;
  EV.clipFig = (d) => `<div class="vd"><img src="${file(d.poster)}" alt=""><button class="vd__b" type="button" aria-label="Смотреть видео">${icon('i-play', 34)}</button></div>
    <div class="vb"><button class="icon-btn" type="button" data-vb="play"></button><input class="rng" type="range" min="0" max="${d.len}" step="any" value="0" aria-label="Перемотка"><span class="vb__t num"></span><button class="icon-btn" type="button" data-vb="snd"></button></div>`;

  /* один ролик в просмотре */
  const player = (f, d) => {
    const box = $('.vd', f), bar = $('.vb', f), go = $('.vd__b', f), [play, snd] = $$('[data-vb]', f), r = $('.rng', f), pic = $('img', box);
    let v = null, held = false, was = false, tick = 0, told = '';
    const len = () => (v && isFinite(v.duration) && v.duration) || d.len;
    const on = () => !!v && (held ? was : !v.paused);
    const shape = (w, h) => { if (w && h) f.style.setProperty('--ar', w / h); };
    const time = () => {
      const all = len(), t = Math.min(v ? v.currentTime : 0, all);
      if (!held) { r.max = all; r.value = t; }
      const x = held ? +r.value : t; r.style.setProperty('--p', `${(x / all) * 100}%`);
      const whole = clock(Math.round(all)), say = `${clock(x)} / ${whole}`; if (say !== told) { told = say; $('.vb__t', bar).textContent = say; r.setAttribute('aria-valuetext', `${clock(x)} из ${whole}`); }
    };
    const paint = () => {
      const p = on(); f.classList.toggle('is-play', p); if (!p) f.classList.remove('is-wait'); play.innerHTML = icon(p ? 'i-pause' : 'i-play', 24); play.setAttribute('aria-label', p ? 'Пауза' : 'Смотреть');
      snd.innerHTML = icon(quiet ? 'i-mute' : 'i-sound', 24); snd.setAttribute('aria-label', quiet ? 'Включить звук' : 'Выключить звук'); go.setAttribute('aria-label', p ? 'Пауза' : 'Смотреть видео'); time();
    };
    const run = () => { cancelAnimationFrame(tick); const step = () => { if (!v || v.paused) return; time(); tick = requestAnimationFrame(step); }; step(); };
    const drop = () => { if (!v) return; const x = v; v = null; x.pause(); x.remove(); x.removeAttribute('src'); x.load(); f.classList.remove('is-on', 'is-wait', 'is-open'); paint(); };
    const make = () => {
      v = document.createElement('video'); v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.disablePictureInPicture = true; v.disableRemotePlayback = true;
      const me = v, mine = (fn) => () => { if (v === me) fn(); };
      v.addEventListener('loadedmetadata', mine(() => { shape(v.videoWidth, v.videoHeight); time(); }));
      v.addEventListener('playing', mine(() => { f.classList.add('is-on'); f.classList.remove('is-wait'); run(); }));
      v.addEventListener('waiting', mine(() => f.classList.add('is-wait')));
      v.addEventListener('seeked', mine(() => { if (v.paused) f.classList.remove('is-wait'); time(); }));
      v.addEventListener('play', mine(paint));
      /* окно закрыли: браузер сам останавливает убранный ролик, а мы прекращаем загрузку */
      v.addEventListener('pause', mine(() => { if (v.isConnected) paint(); else drop(); }));
      v.addEventListener('ended', mine(() => { v.currentTime = 0; f.classList.remove('is-on', 'is-open'); paint(); }));
      v.addEventListener('error', mine(() => { drop(); EV.toast('Видео не открылось. Попробуйте ещё раз'); }));
      v.src = file(d.src); box.insertBefore(v, go);
    };
    const start = () => {
      if (!v) make();
      f.classList.add('is-open'); if (v.readyState < 3) f.classList.add('is-wait');
      v.muted = quiet;
      const me = v, p = v.play(); paint();
      /* браузер не дал включить со звуком: играет без него, звук включается кнопкой */
      if (p) p.catch((e) => { if (v !== me || e.name !== 'NotAllowedError' || v.muted) return; quiet = v.muted = true; v.play().catch(() => {}); paint(); });
    };
    const stop = () => { if (v && !v.paused) v.pause(); };
    const toggle = () => (on() ? stop() : start());
    const seek = (t) => { if (!v) return; v.currentTime = Math.max(0, Math.min(len() - .05, t)); time(); };
    go.addEventListener('click', toggle); play.addEventListener('click', toggle);
    snd.addEventListener('click', () => { quiet = !quiet; if (v) v.muted = quiet; paint(); });
    /* пока ползунок держат, ролик стоит на выбранном месте, отпустили — играет дальше */
    r.addEventListener('input', () => { if (!v) { r.value = 0; return; } if (!held) { was = !v.paused; held = true; v.pause(); } v.currentTime = Math.min(+r.value, len() - .05); time(); });
    const free = () => { if (!held) return; held = false; if (was) start(); else paint(); };
    r.addEventListener('change', free);
    r.addEventListener('keydown', (e) => { const k = { ArrowLeft: -2, ArrowDown: -2, ArrowRight: 2, ArrowUp: 2 }[e.key]; if (!k || !v) return; e.preventDefault(); e.stopPropagation(); seek(v.currentTime + k); });
    /* пальцем можно нажать в любое место полосы, а не только попасть в кружок */
    const byX = (e) => { const b = r.getBoundingClientRect(); r.value = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)) * r.max; r.dispatchEvent(new Event('input')); };
    r.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; e.preventDefault(); r.setPointerCapture(e.pointerId); byX(e); });
    r.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' && r.hasPointerCapture(e.pointerId)) byX(e); });
    /* после мыши стрелки на клавиатуре снова листают */
    ['pointerup', 'pointercancel'].forEach((n) => r.addEventListener(n, (e) => { if (e.pointerType !== 'mouse') free(); setTimeout(() => r.blur()); }));
    const size = () => shape(pic.naturalWidth, pic.naturalHeight); if (pic.complete) size(); else pic.addEventListener('load', size, { once: true });
    paint();
    return { start, stop, toggle };
  };

  /* w — окно просмотра, L — всё, что в нём листается. Возвращает «включить ролик номер i» */
  EV.clips = (w, L) => {
    const s = $('.view__s', w), all = [...s.children].map((f, i) => (L[i].src ? player(f, L[i]) : null)), at = () => Math.round(s.scrollLeft / (s.clientWidth || 1));
    if (!all.some(Boolean)) return () => {};
    s.addEventListener('scroll', () => { const i = at(); all.forEach((p, j) => { if (p && j !== i) p.stop(); }); }, { passive: true });
    /* пробел ставит на паузу, где бы ни остался фокус после мыши; кнопку, выбранную с клавиатуры, нажимает её же */
    const key = (e) => {
      if (!w.isConnected) { ['keydown', 'keyup'].forEach((n) => document.removeEventListener(n, key, true)); return; }
      const p = all[at()]; if (e.key !== ' ' || !p || (w.contains(e.target) && e.target.matches('button:focus-visible'))) return;
      e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown' && !e.repeat) p.toggle();
    };
    ['keydown', 'keyup'].forEach((n) => document.addEventListener(n, key, true));
    return (i) => { if (all[i]) all[i].start(); };
  };
})();
