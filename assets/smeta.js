/* смета: сколько выходит на гостя и что ответил тот, кто сейчас в ней стоит */
(() => {
  const { S, gv, money } = EV, { sent } = EV.pk;
  /* [на гостя, из них на еду и напитки]; кроме еды в смете ничего нет или нет самой еды — второго числа нет. Одни фотограф и ведущий — на гостя не делим */
  EV.perHead = (e) => {
    if (EV.crewOnly()) return [0];
    const n = (x) => Math.round(x / S.brief.guests / 100) * 100, a = n(e.total), f = n((e.sections.find((s) => s.id === 'catering') || { sum: 0 }).sum);
    return f && f < a ? [a, f] : [a];
  };

  /* ответ того, кто сейчас в смете: нужен строке выбранного в плашке; hot — ждёт решения заказчика */
  const small = (v) => { const [k, id] = (v.key || '').split('/'), x = k === 'venue' && EV.venue(id); return !!x && x.cap < S.brief.guests; };
  const taken = (v) => (small(v) ? `не вмещает ${EV.guestsTxt(S.brief.guests).replace(/гость$/, 'гостя')}` : `${gv(v, ['занят', 'занята', 'занято', 'заняты'])} ${EV.whenPrep()}`);
  const reply = (v, d) => ({ ok: { t: `${gv(v, ['свободен', 'свободна', 'свободно', 'свободны'])} ${EV.whenPrep()}` }, ask: { t: `просит доплату ${money(d.plus)}`, hot: 1 }, no: { t: taken(v), hot: 1 } })[d.st] || { t: 'ждём ответа' };
  EV.answerIn = (k) => { const v = sent() && !S.past && EV.vendorOf(k), d = v && S.deals[k]; return d ? reply(v, d) : null; };
})();
