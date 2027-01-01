/* Свои расходы: платье, кольца, дорога для гостей. Добавляют их кнопкой в плашке сметы. Каждый расход сам по себе: своя часть полосы и своя строка под ней, общего слова «Своё» нет.
   Небольшое окно с названием и суммой и добавляет, и правит. Сами данные и суммы в core.js: EV.ownAdd, EV.ownDel, EV.ownList, EV.ownSum */
(() => {
  const { $, S, esc, ty, icon, money, num, cap, low, ACT } = EV;

  /* что обычно покупают сами, чтобы не вспоминать; дорога есть у всех, а когда площадка за городом, она первая. Что уже вписали, второй раз не предлагаем */
  const ROAD = 'Дорога для гостей', TIPS = { Свадьба: ['Платье', 'Кольца', 'Костюм', 'Приглашения'], 'День рождения': ['Наряд', 'Подарок', 'Приглашения'] };
  const isRoad = (s) => /дорог|проезд|автобус|микроавтобус|такси|трансфер/i.test(s), far = () => { const v = EV.inSum('venue') && EV.ven(); return !!(v && v.out) && !EV.ownList().some((x) => isRoad(x.t)); };
  const tips = () => { const has = EV.ownList().map((x) => low(x.t).trim()), L = TIPS[S.brief.type] || ['Призы', 'Подарки']; return (far() ? [ROAD, ...L] : [...L, ROAD]).filter((t) => (t === ROAD ? !has.some(isRoad) : !has.includes(low(t)))); };

  /* ---------------- смета ---------------- */
  /* часть полосы у каждого расхода своя. Помещается шесть, на планшете три; когда их больше, самые маленькие собраны в последнюю */
  EV.ownParts = () => {
    const L = EV.ownList().map((x) => ({ p: `own-${x.id}`, t: x.t === ROAD ? 'Дорога' : cap(x.t), sum: x.sum })), max = innerWidth > 760 && innerWidth < 1100 ? 3 : 6; if (L.length <= max) return L;
    const big = [...L].sort((x, y) => y.sum - x.sum).slice(0, max - 1), rest = L.filter((x) => !big.includes(x));
    return [...L.filter((x) => big.includes(x)), { p: 'own-rest', t: `Ещё ${rest.length}`, sum: rest.reduce((n, x) => n + x.sum, 0) }];
  };
  const ICON = [[/плать|костюм|наряд|туфл|обув|фат[ауы]/i, 'i-hanger'], [/кольц|серьг|украшен/i, 'i-ring'], [/приглаш|открыт/i, 'i-mail'], [/подар|приз|бонбоньер/i, 'i-gift'], [/торт/i, 'i-cake'], [/цвет|букет/i, 'i-flower'], [/билет|перел[её]т|путешеств|медов/i, 'i-plane']];
  const iconOf = (t) => (isRoad(t) ? 'i-bus' : (ICON.find(([re]) => re.test(t)) || ['', 'i-wallet'])[1]);
  EV.ownLi = () => { const P = EV.ownParts(); return EV.ownList().map((x) => { const k = `own-${x.id}`, go = `data-act="ownEdit" data-v="${x.id}" aria-label="${esc(`Изменить расход: ${x.t}`)}"`; return `<li data-k="${k}" data-q="${P.some((y) => y.p === k) ? k : 'own-rest'}"><button class="sm__i" type="button" ${go}><i class="sm__w">${icon(iconOf(x.t), 22)}</i><span><b>${ty(esc(cap(x.t)))}</b></span></button><span class="sm__r"><b class="num">${money(x.sum)}</b><button class="lnk lnk--quiet" type="button" ${go}>Изменить</button></span></li>`; }).join(''); };

  /* ---------------- поля ---------------- */
  /* цифры с пробелами по ходу набора; курсор остаётся у той же цифры, даже если правят середину */
  const digits = (v) => v.replace(/[.,]\d{1,2}(?!\d)/, '').replace(/\D/g, '').slice(0, 9);
  const group = (i, ev) => {
    const right = digits(i.value.slice(i.selectionStart)).length, d = digits(i.value), v = d && num(+d); if (v === i.value) return;
    let at = v.length, n = 0; while (at > 0 && n < right) if (/\d/.test(v[--at])) n++;
    if (ev.inputType !== 'deleteContentForward') while (at > 0 && !/\d/.test(v[at - 1])) at--;
    i.value = v; i.setSelectionRange(at, at);
  };
  /* причина стоит на месте подписи поля, как в профиле */
  const LAB = { t: 'Название', s: 'Сумма, ₽' };
  const bad = (i, why) => { const f = i.closest('.fld'); f.classList.toggle('is-bad', !!why); $('.lab', f).textContent = why || LAB[i.name]; if (why) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); };

  /* ---------------- окна ---------------- */
  /* одно и то же окно: без id добавляет, с id правит. Открыли из списка: после него снова список */
  function form(id, back) {
    const x = EV.ownList().find((y) => y.id === id), h = x ? 'Изменить расход' : 'Добавить расход', L = x ? [] : tips();
    const w = EV.modal(`<h2 class="mdl__t">${h}</h2><form class="mdl__b" novalidate><label class="fld"><span class="lab">${LAB.t}</span><input class="inp" name="t" autocomplete="off" maxlength="60" enterkeyhint="next" value="${esc(x ? x.t : '')}"${x ? '' : ' data-autofocus'}></label>${L.length ? `<div class="chips own__t">${L.map((n) => `<button class="chip" type="button" aria-pressed="false">${ty(n)}</button>`).join('')}</div>` : ''}
      <label class="fld"><span class="lab">${LAB.s}</span><input class="inp num" name="s" inputmode="numeric" autocomplete="off" maxlength="11" enterkeyhint="done" value="${x ? num(x.sum) : ''}"${x ? ' data-autofocus' : ''}></label>
      <div class="mdl__f"><button class="btn btn--dark btn--block" type="submit">${x ? 'Сохранить' : 'Добавить'}</button>${x ? `<button class="lnk lnk--quiet" type="button" data-act="ownDel" data-v="${x.id}">Удалить</button>` : ''}</div></form>`, { label: h, cls: 'mdl--ed mdl--own', onClose: back });
    /* окно открыли мышью: Enter в поле не повод обводить потом кнопку рамкой */
    const f = $('form', w), t = f.elements.t, s = f.elements.s, root = document.documentElement, mouse = root.classList.contains('by-mouse');
    /* подсказка ставит название и ведёт к сумме; своё слово её отпускает */
    const chips = [...f.querySelectorAll('.chip')], same = () => chips.forEach((c, i) => c.setAttribute('aria-pressed', low(t.value).trim() === low(L[i])));
    chips.forEach((c, i) => c.addEventListener('click', () => { t.value = L[i]; bad(t); same(); s.focus(); }));
    t.addEventListener('input', () => { bad(t); same(); }); s.addEventListener('input', (ev) => { group(s, ev); bad(s); });
    t.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && t.value.trim() && !s.value) { ev.preventDefault(); s.focus(); } });
    f.addEventListener('submit', (ev) => {
      ev.preventDefault(); const n = +digits(s.value); bad(t, t.value.trim() ? '' : 'Напишите название'); bad(s, n ? '' : s.value ? 'Сумма должна быть больше нуля' : 'Напишите сумму');
      const no = $('.is-bad .inp', f); if (no) { no.focus(); return; }
      root.classList.toggle('by-mouse', mouse); const from = EV.total(); EV.ownAdd(t.value, n, id); EV.closeModal(); EV.redraw({ from });
    });
  }
  const list = () => {
    const L = EV.ownList(); if (!L.length) return;
    EV.modal(`<h2 class="mdl__t">Свои расходы</h2><div class="rows own__ls">${L.map((x) => `<button class="row" type="button" data-act="ownEdit" data-v="${x.id}"><span class="row__t"><b>${ty(esc(cap(x.t)))}</b></span><span class="row__p num">${money(x.sum)}</span><span class="row__c">${icon('i-chev-r', 20)}</span></button>`).join('')}</div><div class="mdl__f"><button class="btn btn--dark btn--block" type="button" data-act="ownNew" data-v="list">Добавить ещё</button></div>`, { label: 'Свои расходы', cls: 'mdl--ed mdl--own' });
  };
  ACT.ownNew = (el) => form('', el.dataset.v && list);
  ACT.ownEdit = (el) => form(el.dataset.v, el.closest('.own__ls') && list);
  /* назван расход — его и правим, иначе список */
  EV.ownOpen = (id) => (EV.ownList().some((x) => x.id === id) ? form(id) : EV.ownList().length ? list() : form(''));
  ACT.ownDel = (el) => {
    const id = el.dataset.v, t = EV.ownList().find((x) => x.id === id).t, from = EV.total(), undo = EV.ownDel(id); EV.closeModal(); EV.redraw({ from });
    EV.toast(ty(esc(`Убрали: ${low(t)}`)), { btn: 'Вернуть', ms: 7000, onBtn: () => { const f = EV.total(); undo(); EV.redraw({ from: f }); if ($('.own__ls')) list(); } });
  };
})();
