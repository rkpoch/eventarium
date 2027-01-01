/* список мероприятий и корзина: удалённое лежит в ней, пока его не вернут или не удалят насовсем */
(() => {
  const { $, $$, S, esc, icon, ACT, nav } = EV;
  const inCab = () => !$('#cab').hidden;

  /* ---------------- список мероприятий ---------------- */
  /* внутри мероприятия слева знаки одной колонкой: что открыто, «новое», корзина. На главной, в каталоге и профиле человек ни в одном
     из мероприятий, там нет ни галочки, ни места под неё. «Удалить» — отдельная кнопка в стороне от названия */
  const inEv = () => inCab() && S.opened && EV.cur() !== 'profile';
  const row = (x) => `<div class="evs__r" role="none"><button class="evs__b" type="button" role="menuitem" data-act="evGo" data-v="${x.id}"${inEv() ? x.on ? ` aria-current="true"><i>${icon('i-check', 18)}</i>` : '><i></i>' : '>'}<span>${esc(x.name)}<small>${esc(x.line)}</small></span></button>`
    + (inCab() ? `<button class="evs__x" type="button" role="menuitem" data-act="evDrop" data-v="${x.id}" title="Удалить" aria-label="Удалить: ${esc(x.name)}, ${esc(x.line)}">${icon('i-bin', 20)}</button>` : '') + '</div>';
  const item = (act, ic, t, n) => `<button type="button" role="menuitem" data-act="${act}"><i>${icon(ic, 20)}</i><span>${t}</span>${n ? `<b>${n}</b>` : ''}</button>`;
  const list = () => { const n = EV.binned().length; return EV.events().map(row).join('') + (inCab() || n ? '<hr>' : '') + (inCab() ? item('evNew', 'i-plus', 'Новое мероприятие') : '') + (n ? item('evBin', 'i-bin', 'Корзина', n) : ''); };
  /* btn: откуда открыли список, by: ссылка на главной, key: нажали клавишей, а не мышью.
     С клавиатуры фокус сразу в списке, а после списка и корзины снова на той же кнопке */
  let btn = null, by = null, key = false;
  document.addEventListener('click', (e) => { by = e.target.closest ? e.target.closest('[data-signin]') : null; key = !e.detail; }, true);
  const toBtn = () => { if (btn && document.contains(btn)) btn.focus({ preventScroll: true }); };
  ACT.events = (el) => {
    const m = EV.menu(el, [], { cls: 'evs', html: list(), right: !inCab() }); btn = el; if (!m) return;
    if (key) $('button', m).focus({ preventScroll: true });
    m.addEventListener('keydown', (e) => { if (e.key === 'Escape') setTimeout(toBtn); });
  };
  /* на главной список открывается у той кнопки, которую нажали; на телефоне это меню справа вверху, у каждой открытой страницы своё */
  EV.pickEvent = () => ACT.events(by || $$('.top__burger').find((x) => x.offsetParent));
  EV.goEvent = (id) => { EV.closeMenu(); if (S.opened && S.id === id) nav('project'); else EV.openEvent(id); };
  ACT.evGo = (el) => EV.goEvent(el.dataset.v);
  /* новое начинается там же, где начинали в первый раз: чистое поле на главной. Открытое мероприятие ждёт под ссылкой вверху */
  ACT.evNew = () => {
    EV.closeMenu(); S.quiz = null; nav('start');
    setTimeout(() => { const t = $('.aud__tab[data-aud="client"]'); if (t) t.click(); EV.LANDING.setText(''); }, 60);
  };

  /* мероприятие сменилось: подсказка с «Вернуть» относится к прежнему и переписала бы это. Прежний запрос не остаётся в поле на главной,
     а недописанное — в поле чата. Начинают новое — запрос в поле и есть новый, его не трогаем.
     Скрытое поле себя не меряет, поэтому высоту возвращаем к исходной */
  (EV.resets = EV.resets || []).push(() => {
    const b = $('#brief'), c = $('#cinT'), wipe = (t) => { t.value = ''; t.dispatchEvent(new Event('input', { bubbles: true })); };
    $('#toasts').innerHTML = '';
    if (b.value && (S.opened || $('#landing').hidden)) { wipe(b); b.style.height = ''; }
    if (c.value) wipe(c);
  });

  /* ---------------- удалить ---------------- */
  let at = 0;
  ACT.evDrop = (el) => {
    if (Date.now() - at < 500) return; at = Date.now();   // двойное нажатие не удаляет соседнее
    const r = el.closest('.evs__r'), i = [...r.parentNode.children].indexOf(r), x = EV.dropEvent(el.dataset.v); if (!x) return;
    EV.toast(`${/\sв\s/.test(x.name) ? `«${esc(x.name)}»` : esc(x.name)} в&nbsp;корзине`, { btn: 'Вернуть', ms: 7000, onBtn: () => { EV.undrop(x.id, x.on); if (!x.on) ACT.events($('#chEv')); } });
    if (x.on) return;
    r.style.height = `${r.offsetHeight}px`; void r.offsetHeight; r.classList.add('is-out');
    setTimeout(() => { const m = $('#menu.evs'); if (!m) return; m.innerHTML = list(); const L = m.querySelectorAll('.evs__b'), b = L[Math.min(i, L.length - 1)]; if (b) b.focus({ preventScroll: true }); }, EV.reduced ? 0 : 200);
  };

  /* ---------------- корзина ---------------- */
  /* окно одно: вопрос «насовсем?» встаёт на место списка и после ответа уступает ему */
  const name = (x) => `<div class="bin__n"><b>${esc(x.name)}</b><small>${esc(x.line)}</small></div>`;
  const bin = () => `<h2 class="mdl__t">Корзина</h2><ul class="bin">${EV.binned().map((x) => `<li class="bin__r">${name(x)}<button class="lnk lnk--quiet bin__x" type="button" data-act="binAsk" data-v="${x.id}" aria-label="Удалить насовсем: ${esc(x.name)}">Удалить насовсем</button><button class="btn btn--soft btn--sm" type="button" data-act="binBack" data-v="${x.id}" aria-label="Вернуть: ${esc(x.name)}">Вернуть</button></li>`).join('')}</ul>`;
  const paint = (h, t) => { const m = $('#mdl .mdl'), x = m.querySelector('.mdl__x'); m.innerHTML = `<div class="bin__p">${h}</div>`; m.prepend(x); m.setAttribute('aria-label', t); const f = m.querySelector('[data-autofocus]') || x; f.focus({ preventScroll: true }); };
  EV.openBin = () => $('.mdl__x', EV.modal(bin(), { label: 'Корзина', cls: 'mdl--w' })).focus({ preventScroll: true });
  ACT.evBin = () => { EV.closeMenu(); toBtn(); EV.openBin(); };
  ACT.binList = () => paint(bin(), 'Корзина');
  ACT.binBack = (el) => { EV.closeModal(true); EV.undrop(el.dataset.v, true); };
  /* пропадёт то, что в этом мероприятии есть */
  const has = (o) => !!o && Object.values(o).some((v) => (Array.isArray(v) ? v.length : v));
  const lost = (s) => ['смета', has(s.talks) && 'переписка', s.b && has(s.b.mine) && 'закладки', has(s.tasks) && 'план'].filter(Boolean);
  ACT.binAsk = (el) => {
    const x = EV.binned().find((y) => y.id === el.dataset.v); if (!x) return;
    const L = lost(x.it), t = L.length > 1 ? `Пропадут ${L.slice(0, -1).join(', ')} и ${L[L.length - 1]}` : `Пропадёт ${L[0]}`;
    paint(`<h2 class="mdl__t">Удалить насовсем?</h2>${name(x)}<p class="mdl__s">${t}. Вернуть будет нельзя.</p><div class="mdl__f"><button class="btn btn--dark" type="button" data-act="binWipe" data-v="${x.id}">Удалить насовсем</button><button class="btn btn--soft" type="button" data-act="binList" data-autofocus>Оставить</button></div>`, 'Удалить насовсем?');
  };
  ACT.binWipe = (el) => {
    const x = EV.binned().find((y) => y.id === el.dataset.v); EV.dropForever(el.dataset.v);
    if (EV.binned().length) { ACT.binList(); return; }
    EV.closeModal(); if (x) EV.toast(`${esc(x.name)}: удалено насовсем`);
    if (!inCab()) EV.VIEWS[EV.cur()](EV.args());
  };
})();
