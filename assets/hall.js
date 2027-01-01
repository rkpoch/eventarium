/* Зал в объёме, в нём же двигают столы (#plan/hall). Вид сверху остался для браузеров без WebGL и для картинки площадке */
(() => {
  'use strict';
  const { S, $, $$, esc, ty, icon, plural, ACT, P } = EV;
  const { PI, min, max, abs, hypot, ceil, floor, round, sqrt, sin, cos, atan2 } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));

  /* ================= зал =================
     Внутри всё считается в метрах, человеку их не показываем: обмеров площадок у нас нет.
     x слева направо, y от стола пары к другому концу зала. */
  const CH = .44, DEP = .86, EDGE = .55, STEP = .5;   // стул за краем стола, глубина длинного стола, от стены до стульев, от танцпола до стульев
  const rOf = (n) => clamp(.4 + .05 * n, .5, 1.05);
  const lenOf = (n) => max(2, ceil(n / 2)) * .62 + .14;
  const PD = .82;                                                   // глубина стола пары
  /* на свадьбе во главе зала сидит пара, на остальных мероприятиях это просто главный стол */
  const MAIN = () => (P().wed ? 'стол пары' : 'главный стол');

  /* место под стол вместе со стульями */
  const foot = (t) => {
    if (t.hx || t.r) return t;                                      // танцпол, место ведущего и место перед входом
    if (t.k === 'h') return { r: .7 };
    if (t.k === 'r') return { r: rOf(t.n) + CH };
    const a = (t.k === 'p' ? t.w : lenOf(t.n)) / 2 + .06, b = (t.k === 'p' ? PD : DEP) / 2 + CH;
    return t.a ? { hx: b, hy: a } : { hx: a, hy: b };
  };
  const sup = (f, nx, ny) => f.r || abs(nx) * f.hx + abs(ny) * f.hy;
  /* сколько свободного места между двумя пятнами; меньше нуля значит, что они наехали друг на друга */
  const gap = (a, ax, ay, b, bx, by) => {
    const dx = abs(ax - bx), dy = abs(ay - by);
    if (a.r && b.r) return hypot(dx, dy) - a.r - b.r;
    if (!a.r && !b.r) { const ex = dx - a.hx - b.hx, ey = dy - a.hy - b.hy; return ex > 0 && ey > 0 ? hypot(ex, ey) : max(ex, ey); }
    const c = a.r ? a : b, q = a.r ? b : a, ex = dx - q.hx, ey = dy - q.hy;
    return (ex > 0 || ey > 0 ? hypot(max(0, ex), max(0, ey)) : max(ex, ey)) - c.r;
  };
  const inside = (h, f, x, y) => { let g = 9; for (const e of h.edges) g = min(g, (x - e.x) * e.nx + (y - e.y) * e.ny - sup(f, e.nx, e.ny)); return g; };

  const kindOf = (v) => {
    const k = v && v.id !== 'mine' ? v.kind || '' : '';
    if (!k) return 'room';
    if (v.tent || /шат[её]р|бесед/i.test(k)) return v.cap <= 130 ? 'dome' : 'tent';
    if (/террас|веранд|яхт/i.test(k)) return 'deck';
    if (/лофт|креатив/i.test(k)) return 'loft';
    if (/оранж/i.test(k)) return 'glass';
    if (/деревян/i.test(k)) return 'barn';
    if (/дом|камерн/i.test(k)) return 'room';
    return 'hall';
  };
  /* насколько зал вытянут */
  const LONG = { hall: 1.4, loft: 1.9, tent: 1.5, deck: 1.3, glass: 1.6, barn: 1.6, room: 1.25 };
  const seed = (s) => { let h = 7; for (const c of String(s || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  /* гости по столам: 6-10 за каждым, чем больше гостей, тем крупнее столы */
  const split = (g, long) => {
    if (g < 1) return [];
    if (long) {
      const t = ceil(g / 10), odd = g % 2, h = (g - odd) / 2, b = floor(h / t), ex = h - b * t;
      return Array.from({ length: t }, (_, i) => 2 * (b + (i < ex ? 1 : 0)) + (i === t - 1 ? odd : 0));
    }
    let t = ceil(g / 8);
    while (t > 1 && g / (t - 1) <= 10 && (g / t < 6 || g > 130)) t--;
    const b = floor(g / t), ex = g - b * t;
    return Array.from({ length: t }, (_, i) => b + (i < ex ? 1 : 0));
  };

  /* расстановка в прямоугольном зале: столы по бокам танцпола и рядами за ним */
  function rows(T, f, o) {
    const hx = f.r || f.hx, hy = f.r || f.hy, { d, g, A, st, off, pw, aisle = 0 } = o, top = off + st.h + .45;
    const wmin = 2 * (off + st.w + .45 + pw / 2);
    let B = null;
    for (let q = 0; q <= 3; q++) for (let r = q ? 1 : 0; r <= (q ? 9 : 0); r++) {
      const rest = T - 2 * q * r; if (rest < 0) break;
      for (let m = rest ? 1 : 0; m <= min(rest, 9); m++) {
        const b = m ? ceil(rest / m) : 0, last = m ? rest - m * (b - 1) : 0;
        const fh = r ? r * 2 * hy + (r - 1) * g : 0, mid = max(d, fh);
        const W = max(wmin, d + 2 * (q ? STEP + q * 2 * hx + (q - 1) * g + EDGE : 1.3), m ? m * 2 * hx + (m - 1) * g + 2 * EDGE : 0);
        const L = top + mid + b * (2 * hy + g) + (b ? EDGE : 1.2) + aisle, a = Math.log(L / W / A);
        const s = 2.2 * (a > 0 ? a : max(0, -a - .14)) + .3 * W * L / (T * 4 * hx * hy + d * d)
          + (b > 1 && last < m ? (m - last === 1 ? .05 : .08 + .09 * (m - last)) : 0) + (m === 1 && b > 1 ? .3 : 0)
          + max(0, fh / d - 1.2) * .6 + (!q && T > 3 ? .3 : 0) + (m && T > 4 && m * 2 * hx < W * .5 ? .15 : 0);
        if (!B || s < B.s) B = { s, q, r, m, b, last, fh, mid, W, L };
        if (!rest) break;
      }
    }
    const { q, r, m, b, last, mid, W } = B, L = max(B.L, min(W * A, B.L * 1.16)), add = (L - B.L) / (b + 1.5);
    const y0 = top + add * .5, yd = y0 + mid / 2, P = [];
    const side = (W - d) / 2 - STEP - EDGE, px = q > 1 ? min((side - 2 * hx) / (q - 1), 2 * hx + g * 1.8) : 0, py = 2 * hy + g + (r > 1 ? min(add, .4) : 0);
    for (let j = 0; j < r; j++) for (let i = 0; i < q; i++) { const x = EDGE + side / 2 + (i - (q - 1) / 2) * px, y = yd + (j - (r - 1) / 2) * py; P.push([x, y], [W - x, y]); }
    const pm = m > 1 ? min((W - 2 * EDGE - 2 * hx) / (m - 1), 2 * hx + g * (m === 2 ? 1.5 : 2.4)) : 0, y1 = y0 + mid + g + aisle + add + hy;
    for (let j = 0; j < b; j++) { const n = j === b - 1 ? last : m; for (let i = 0; i < n; i++) P.push([W / 2 + (i - (n - 1) / 2) * pm, y1 + j * (2 * hy + g + add)]); }
    return { W, L, P, dance: { x: W / 2, y: yd, hx: d / 2, hy: d / 2 }, stage: { x: off + st.w / 2, y: off + st.h / 2, hx: st.w / 2, hy: st.h / 2 }, pair: { x: W / 2, y: off + .95 } };
  }

  /* круглый шатёр: столы кольцами вокруг танцпола */
  function rings(T, f, o) {
    const R = f.r || max(f.hx, f.hy), { d, g, st, pw } = o, rd = d * .53, sr = st.w * .42;
    for (let H = rd + STEP + 2 * R + EDGE; ; H += .1) {
      const pr = H - 1.35, sd = H - sr - .5, fi = 2 * Math.asin(min(1, (pw / 2 + .55 + sr) / (pr + sd)));
      const at = (a, l) => [H + cos(a) * l, H + sin(a) * l], pair = at(-PI / 2, pr), stg = at(-PI / 2 - fi, sd), da = PI * .84, door = at(da, H - .7);
      const zones = [[foot({ k: 'p', w: pw }), pair, .3], [{ r: sr }, stg, .3], [{ r: .95 }, door, 0]], L = [];
      for (let l = H - EDGE - R; l >= rd + STEP + R; l -= 2 * R + g * .7) {
        const pitch = 2 * Math.asin(min(1, (R + g / 2) / l)), ok = (a) => { const p = at(a, l); return zones.every(([z, c, m]) => gap({ r: R }, p[0], p[1], z, c[0], c[1]) >= m); };
        /* начинаем обход с занятого угла: иначе свободная дуга разорвётся на две */
        const N = 720, st_ = 2 * PI / N; let i0 = 0; while (i0 < N && ok(i0 * st_)) i0++;
        if (i0 === N) { L.push({ l, from: -PI / 2, len: 2 * PI, pitch, c: floor(2 * PI / pitch), all: true }); continue; }
        const I = [];
        for (let i = 1, from = null; i <= N; i++) { const a = (i0 + i) * st_, y = i < N && ok(a); if (y && from === null) from = a; if (!y && from !== null) { I.push({ l, from, len: a - st_ - from, pitch }); from = null; } }
        /* соседние дуги разделяет узкое препятствие: крайние столы на них не должны задевать друг друга */
        for (let k = 1; k < I.length; k++) { const e = pitch - (I[k].from - I[k - 1].from - I[k - 1].len); if (e > 0) { I[k].from += e; I[k].len -= e; if (I[k].len < 0) I.splice(k--, 1); } }
        if (I.length) { const z = I[I.length - 1], e = pitch - (I[0].from + 2 * PI - z.from - z.len); if (e > 0) { z.len -= e; if (z.len < 0) I.pop(); } }
        I.forEach((z) => { z.c = floor(z.len / pitch) + 1; L.push(z); });
      }
      const C = L.reduce((s, z) => s + z.c, 0); if (C < T) continue;
      /* места заполняем поровну, чтобы кольцо было ровным */
      let left = T; L.forEach((z) => { z.n = min(z.c, floor(T * z.c / C)); left -= z.n; });
      while (left > 0) { const z = L.filter((x) => x.n < x.c).sort((a, b) => a.n / a.c - b.n / b.c)[0]; z.n++; left--; }
      const P = []; L.forEach((z) => { const e = z.all ? 0 : z.pitch, s = (z.len + e) / max(1, z.n); for (let j = 0; j < z.n; j++) P.push(at(z.from - e / 2 + s * (j + .5), z.l)); });
      return { W: 2 * H, L: 2 * H, P, dance: { x: H, y: H, r: rd }, stage: { x: stg[0], y: stg[1], r: sr }, pair: { x: pair[0], y: pair[1] }, da };
    }
  }

  const outline = (kind, W, L, rc) => {
    if (kind === 'dome') return Array.from({ length: 72 }, (_, i) => { const a = -PI + i * 2 * PI / 72; return [W / 2 + cos(a) * W / 2, L / 2 + sin(a) * L / 2]; });
    if (kind !== 'tent') return [[0, 0], [W, 0], [W, L], [0, L]];
    const P = [];
    [[rc, rc, PI], [W - rc, rc, -PI / 2], [W - rc, L - rc, 0], [rc, L - rc, PI / 2]].forEach(([x, y, a]) => { for (let i = 0; i <= 10; i++) { const b = a + i * PI / 20; P.push([x + cos(b) * rc, y + sin(b) * rc]); } });
    return P;
  };

  /* окна и вход */
  const WIN = { hall: [1.6, .75], loft: [2.1, .5], glass: [1.15, .12], barn: [1.1, 1.7], room: [1.5, 1.1], deck: [1.5, .7] };
  const cloth = (h) => h.kind === 'dome' || h.kind === 'tent', along = (e, d) => (d.x - e.x) * e.ux + (d.y - e.y) * e.uy;
  const inE = (e, d) => { const s = along(e, d); return abs((d.x - e.x) * e.nx + (d.y - e.y) * e.ny) < .02 && s > 0 && s < e.l; };
  const zoneOf = (h, d) => ({ x: d.x + d.nx * .7, y: d.y + d.ny * .7, ...(h.kind === 'dome' ? { r: .85 } : abs(d.ny) > .7 ? { hx: .95, hy: .7 } : { hx: .7, hy: .95 }) });
  /* вход бывает в любой стене: окна на его месте нет, перед ним свободно */
  function doorTo(h, d) {
    const q = d.w / 2 + .3; h.door = { id: 'e', k: 'e', ...d }; h.zone = zoneOf(h, d);
    h.edges.forEach((e) => { if (!e.all.length) return; const s = inE(e, d) ? along(e, d) : null; e.win = s === null ? e.all : e.all.filter(([a, b]) => b <= s - q || a >= s + q); });
  }

  function build(kind, G, cap, stand, id, ext = 0) {
    const long = kind === 'loft', guests = max(0, G - 2);
    const sizes = stand ? Array.from({ length: max(2, ceil(guests / 7)) }, () => 0) : split(guests, long);
    const mk = (n) => stand ? { k: 'h', n: 0 } : { k: long ? 'l' : 'r', n, a: long ? 1 : 0 };
    const T = sizes.length, big = foot(mk(max(...sizes, 2))), free = clamp(cap / max(10, G), 1, 3);
    const g = (stand ? 1.1 : long ? .75 : .7) + .28 * (free - 1), d = min(1.3 + .44 * sqrt(G), 8.4);
    const rc = 1.5 + .1 * sqrt(G), off = kind === 'tent' ? rc - (rc - .4) / Math.SQRT2 : .4;
    const st = { w: max(1.7 + .115 * sqrt(G), 1.4 + .17 * sqrt(G)), h: 0 }; st.h = st.w * .68; const pw = 1.75 + .075 * sqrt(G);
    const A = 1 + (LONG[kind] - 1) * clamp(T / 7, .45, 1);
    let m, door;
    if (kind === 'dome') { m = rings(max(1, T), big, { d, g, st, pw }); door = null; }
    else for (let k = 0; k < 5; k++) {
      m = rows(max(1, T), big, { d, g, A, st, off, pw, aisle: k * .35 });
      /* угол шатра скруглён: шатёр чуть длиннее, чтобы крайние столы последнего ряда стояли вровень с остальными */
      if (kind === 'tent') m.P.forEach(([x, y]) => { const q = rc - .37 - big.r, a = rc - min(x, m.W - x); if (a > 0 && a < q) m.L = max(m.L, y + rc - sqrt(q * q - a * a)); });
      /* вход слева, ближе к дальнему от пары концу: перед ним всегда свободно */
      let best = null; const z = { hx: .7, hy: 1 };
      for (let y = off + st.h + 1.6; y <= m.L - (kind === 'tent' ? rc + .8 : 1.35); y += .05) {
        const c = min(.55, ...m.P.map(([x, yy]) => gap(z, .7, y, big, x, yy))); const s = c + .5 * y / m.L;
        if (c >= .05 && (!best || s > best.s)) best = { s, y };
      }
      if (best) { door = best.y; break; }
    }
    /* столов добавили больше, чем помещалось: зал чуть длиннее, шатёр чуть шире */
    if (kind !== 'dome') m.L += ext; else if (ext) { m.W += ext; m.L += ext; [m.dance, m.stage, m.pair].forEach((o) => { o.x += ext / 2; o.y += ext / 2; }); m.P = m.P.map(([x, y]) => [x + ext / 2, y + ext / 2]); }
    const h = { kind, W: m.W, L: m.L, rc, stand, ext, dance: { id: 'd', k: 'd', ...m.dance }, stage: { id: 's', k: 's', o: 0, ...m.stage }, poly: outline(kind, m.W, m.L, rc) };
    /* стены по отрезкам: окна, вход, перила */
    const n = h.poly.length, da = m.da;
    h.edges = h.poly.map((p, i) => { const q = h.poly[(i + 1) % n], l = hypot(q[0] - p[0], q[1] - p[1]); return { x: p[0], y: p[1], ux: (q[0] - p[0]) / l, uy: (q[1] - p[1]) / l, nx: -(q[1] - p[1]) / l, ny: (q[0] - p[0]) / l, l, all: [], win: [], t: 'wall' }; }).filter((e) => e.l > 1e-6);
    if (door == null && !cloth(h)) door = m.L * .75;
    if (cloth(h)) h.edges.forEach((e) => { e.t = 'cloth'; });
    if (kind === 'deck') [0, 1, 2].forEach((i) => { h.edges[i].t = 'rail'; });
    if (WIN[kind]) h.edges.forEach((e, i) => {
      if (e.t !== 'wall' || (kind !== 'glass' && (i === 0 || i === 2))) return;
      const [w, s] = WIN[kind], c = max(1, floor((e.l - 1 + s) / (w + s))), x0 = (e.l - c * w - (c - 1) * s) / 2;
      for (let j = 0; j < c; j++) e.all.push([x0 + j * (w + s), x0 + j * (w + s) + w]); e.win = e.all;
    });
    doorTo(h, kind === 'dome' ? { x: m.W / 2 + cos(da) * m.W / 2, y: m.L / 2 + sin(da) * m.L / 2, nx: -cos(da), ny: -sin(da), w: 1.7 } : { x: 0, y: door, nx: 1, ny: 0, w: 1.6 });
    h.pair = { id: 'p', k: 'p', n: 2, a: 0, w: pw, x: m.pair.x, y: m.pair.y };
    const P = m.P.map(([x, y]) => ({ x, y })).sort((a, b) => abs(a.y - b.y) > .3 ? a.y - b.y : a.x - b.x);
    h.tables = sizes.map((s, i) => ({ id: `t${i + 1}`, ...mk(s), x: P[i].x, y: P[i].y }));
    h.tables.forEach((t) => { if (inside(h, foot(t), t.x, t.y) < .34) { for (let i = 0; i < 40 && inside(h, foot(t), t.x, t.y) < .34; i++) { t.x += (h.W / 2 - t.x) * .02; t.y += (h.L / 2 - t.y) * .02; } } });
    if (seed(id) % 2) { flip(h); const N = h.tables.map(({ x, y }) => ({ x, y })).sort((a, b) => abs(a.y - b.y) > .3 ? a.y - b.y : a.x - b.x); h.tables.forEach((t, i) => Object.assign(t, N[i])); }
    return h;
  }
  /* вторая половина площадок зеркальная: вход справа */
  function flip(h) {
    const X = (o) => { o.x = h.W - o.x; }; [h.dance, h.stage, h.zone, h.pair, h.door, ...h.tables].forEach(X); h.door.nx *= -1; h.mir = true;
    h.poly = h.poly.map(([x, y]) => [h.W - x, y]).reverse();
    h.edges = h.edges.map((e) => ({ ...e, x: h.W - e.x - e.ux * e.l, y: e.y + e.uy * e.l, ux: e.ux, uy: -e.uy, nx: -e.nx, ...Object.fromEntries(['all', 'win'].map((k) => [k, e[k].map(([a, b]) => [e.l - b, e.l - a]).reverse()])) })).reverse();
  }


  /* пара сидит лицом в зал, с какой бы стороны танцпола ни стоял её стол */
  const face = (h) => (h.pair.f = h.pair.y > h.dance.y);
  /* спиной к ближней стене: пара и ведущий смотрят в зал, у какой бы стены их ни поставили. Стороны по порядку: стена пары, правая, дальняя, левая.
     Пока соседняя стена ненамного ближе, разворота нет, иначе в углу он дёргался бы */
  const back4 = (h, x, y, o) => { const d = [y, h.W - x, h.L - y, x], b = d.indexOf(min(...d)); return d[b] < d[o] - .5 && d[b] < 2.6 ? b : o; };
  const sideOf = (t) => (t.k === 's' ? t.o : (t.f ? 2 : 0) + (t.a ? 1 : 0));
  const spinOf = (h, t) => (t.k === 's' && t.r ? atan2(t.x - h.dance.x, h.dance.y - t.y) : (t.k === 's' || t.k === 'p' ? sideOf(t) : t.a ? 1 : 0) * PI / 2);
  const turned = (h, t, x, y) => {
    if (h.kind === 'dome') return t.k === 'p' ? { ...t, f: y > h.dance.y } : t;
    const o = sideOf(t), n = back4(h, x, y, o); if (n === o) return t;
    return t.k === 'p' ? { ...t, a: n % 2, f: n > 1 } : { ...t, o: n, ...((n - o) % 2 ? { hx: t.hy, hy: t.hx } : {}) };
  };

  /* ---------------- куда можно поставить ---------------- */
  const all = (h) => [...h.tables, h.pair];
  const free = (h, t, x, y, m = .2) => {
    const f = foot(t), big = t.k === 'd' || t.k === 's';
    if (inside(h, f, x, y) < .14) return false;
    for (const z of [h.dance, h.stage, h.zone]) if (z.k !== (t.k || 0) && gap(f, x, y, z, z.x, z.y) < .04) return false;
    for (const o of all(h)) if (o.id !== t.id && gap(f, x, y, foot(o), o.x, o.y) < (big ? .04 : m)) return false;
    return true;
  };
  /* ближайшее свободное место; null значит, что рядом его нет */
  const near = (h, t, x, y, m, far = 1e3) => {
    if (free(h, t, x, y, m)) return [x, y];
    for (let r = .08, R = min(far, hypot(h.W, h.L)); r < R; r += .08) for (let i = 0, n = max(12, ceil(r * 40)); i < n; i++) { const a = i * 2 * PI / n, X = x + cos(a) * r, Y = y + sin(a) * r; if (free(h, t, X, Y, m)) return [X, Y]; }
    return null;
  };

  /* вход: ближайшее к (x, y) место на стенах, перед которым никто не сидит */
  const doorsBy = (h, x, y) => {
    const L = [], w = h.door.w, m = cloth(h) ? 0 : w / 2 + .3;
    if (h.kind === 'dome') { const R = h.W / 2, b = atan2(y - R, x - R); for (let i = 0; i < 120; i++) { const a = b + (i % 2 ? 1 : -1) * ceil(i / 2) * PI / 60; L.push([i, { x: R + cos(a) * R, y: R + sin(a) * R, nx: -cos(a), ny: -sin(a), w }]); } return L; }
    h.edges.forEach((e) => { if (e.l < 2 * m) return; const s0 = clamp((x - e.x) * e.ux + (y - e.y) * e.uy, m, e.l - m), put = (s) => { const X = e.x + e.ux * s, Y_ = e.y + e.uy * s; L.push([hypot(X - x, Y_ - y), { x: X, y: Y_, nx: e.nx, ny: e.ny, w }]); }; put(s0); for (let s = m; s < e.l - m; s += .1) put(s); });
    return L.sort((a, b) => a[0] - b[0]);
  };
  const nearDoor = (h, x, y) => { const q = doorsBy(h, x, y).find(([, d]) => { const z = zoneOf(h, d); return [h.dance, h.stage, ...all(h)].every((o) => gap(z, z.x, z.y, foot(o), o.x, o.y) >= .04); }); return q && q[1]; };

  /* новому столу ищем место посвободнее, недалеко от (X, Y) и на одной линии с соседями */
  const roomy = (h, t, X, Y) => {
    const f = foot(t), N = all(h), ax = [h.W / 2, ...N.flatMap((o) => [o.x, h.W - o.x])], ay = N.map((o) => o.y), grid = (n, L) => [...L, ...Array.from({ length: floor(n / .3) }, (_, i) => .3 * i + .3)]; let B = null;
    grid(h.W, ax).forEach((x, i) => grid(h.L, ay).forEach((y, j) => {
      const e = inside(h, f, x, y); if (e < .14 || !free(h, t, x, y)) return;
      const c = min(.75, e + .25, ...[h.dance, h.stage, h.zone].map((z) => gap(f, x, y, z, z.x, z.y) + .25), ...N.map((o) => gap(f, x, y, foot(o), o.x, o.y))), s = c - .05 * hypot(x - X, y - Y) + .08 * (i < ax.length) + .08 * (j < ay.length); if (!B || s > B.s) B = { s, x, y };
    }));
    return B && [B.x, B.y];
  };

  /* ================= вид сверху ================= */
  const f1 = (v) => (round(v * 10) / 10).toString();
  const pt = (p) => `${f1(p[0])} ${f1(p[1])}`;
  /* стулья: точка и поворот спинкой от стола */
  const seats = (t) => {
    const L = [];
    if (t.k === 'r') { const r = rOf(t.n) + .21; for (let i = 0; i < t.n; i++) { const a = -PI / 2 + (i + (t.n % 2 ? 0 : .5)) * 2 * PI / t.n; L.push([cos(a) * r, sin(a) * r, a + PI / 2]); } return L; }
    if (t.k === 'h') return L;
    const w = t.k === 'p' ? t.w : lenOf(t.n), y = (t.k === 'p' ? PD : DEP) / 2 + .21, A = t.k === 'p' ? 2 : ceil(t.n / 2), B = t.n - A;
    const put = (n, y_, a) => { const s = t.k === 'p' ? .82 : (w - .14) / max(2, ceil(t.n / 2)); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * s; L.push(t.a ? [-y_, x, a + PI / 2] : [x, y_, a]); } };
    if (t.f) put(A, y, PI); else { put(A, -y, 0); put(B, y, PI); } return L;
  };
  const chair = (k, [x, y, a]) => {
    const w = .42 * k, d = .4 * k, g = `transform="translate(${pt([x * k, y * k])}) rotate(${f1(a * 180 / PI)})"`; if (k < 26) return `<rect x="${f1(-w / 2)}" y="${f1(-d / 2)}" width="${f1(w)}" height="${f1(d)}" rx="${f1(.13 * k)}" fill="${G1}" ${g}/>`;
    const b = f1(w / 2 - .02 * k), t = f1(-d / 2 + .1 * k), c = f1(-d / 2 - .03 * k); return `<g ${g}><rect x="${f1(-w / 2 + .03 * k)}" y="${f1(-d / 2 + .04 * k)}" width="${f1(w - .06 * k)}" height="${f1(d - .04 * k)}" rx="${f1(.1 * k)}" fill="#fff" stroke="${G2}"/><path d="M-${b} ${t}Q0 ${c} ${b} ${t}" fill="none" stroke="${G3}" stroke-width="${f1(clamp(.05 * k, 1.5, 2.5))}" stroke-linecap="round"/></g>`;
  };

  const INK = '#111116', L1 = '#DADADD', L2 = '#EDEDEF', G1 = '#CDCDD3', G2 = '#B9BAC2', G3 = '#85868F', T3 = '#6E6F79', FONT = 'Onest, system-ui, sans-serif';
  const rule = document.createElement('canvas').getContext('2d');
  const wide = (t, s) => { rule.font = `500 ${s}px ${FONT}`; return rule.measureText(t).width; };
  /* подпись в ширину w: сначала мельче, в крайнем случае с многоточием */
  const fit = (t, w, top) => {
    for (let s = top; s >= 11; s--) if (wide(t, s) <= w) return { s, L: [t] };
    let x = t; while (x.length > 1 && wide(`${x}…`, 11) > w) x = x.slice(0, -1); return { s: 11, L: [`${x.trim()}…`] };
  };
  /* имя из нескольких слов в две строки, по возможности ровные. «И» и «с» в конце строки не висят */
  const two = (t, s) => { const W = t.split(' '); let b; for (let i = 1; i < W.length; i++) { const l = { s, L: [W.slice(0, i).join(' '), W.slice(i).join(' ')] }; if (W[i - 1].length > 2 && (!b || widest(l) < widest(b))) b = l; } return b; };
  const widest = (l) => max(...l.L.map((x) => wide(x, l.s))), more = (l) => (l.L.length - 1) * l.s * .58;
  /* номер стоит на столе, у всех столов в зале одинаково. Имя круглого стола под стульями, а если там занято, над ними; имя длинного вдоль него */
  const topS = (k) => clamp(round(8.5 + k * .2), 11, 16), numS = (w, k) => { let s = topS(k); while (s >= 11 && wide('00', s) > w) s--; return s >= 11 ? s : 0; };
  const inS = (t, k) => numS(t.k === 'h' ? .72 * k - 3 : rOf(t.n) * k * 1.72, k) || (t.k === 'h' ? 0 : 11), under = (t, k) => t.k !== 'l' && (t.nm || !inS(t, k));
  const tagsOf = (t, k) => {
    const top = topS(k), low = clamp(floor((DEP * k - 3) / .72), 11, top), id = t.id.slice(1), c = INK;
    if (t.k === 'p') { const w = t.w * k - 8; return [{ ...fit(P().wed ? 'Пара' : wide('Главный стол', 13) <= w ? 'Главный стол' : 'Главный', w, low), c: '#fff', turn: !!t.a }]; }
    if (t.k === 'l') { if (t.nm) return [{ ...fit(t.nm, lenOf(t.n) * k - 10, low), c, turn: !!t.a }]; const s = t.a ? numS(DEP * k - 2.5, k) : low; return [{ s: s || low, L: [id], c, turn: !s }]; }
    const s = inS(t, k), L = s ? [{ s, L: [id], c }] : [], l = under(t, k) && namesAt(k).get(t.id); return l ? [...L, { ...l, c, halo: true }] : L;
  };
  /* имена под столами раскладываем вместе, чтобы соседние не сходились. Размер один на весь зал, самому длинному можно чуть мельче. Имя встаёт в строку или в две, под столом или над ним, мимо столов,
     танцпола, сцены и входа; за середину к соседу по ряду заходит, только если иначе никак. С многоточием остаётся то, что не поместилось нигде */
  let NM = {};
  const namesAt = (k) => {
    const key = JSON.stringify([k, H.W, H.L, H.pair, H.tables, H.dance, H.stage, H.door]); if (NM.key === key) return NM.m;
    const L = H.tables.filter((t) => under(t, k)).sort((a, b) => a.y - b.y || a.x - b.x), r = (o) => (o.k === 'h' ? .36 : rOf(o.n) + .43), e = marks(H, k)[2], D_ = H.door, S1 = clamp(round(6.5 + k * .24), 11, 15);
    const O = [[H.dance, H.dance.x, H.dance.y], [H.stage, H.stage.x, H.stage.y], [{ hx: max(wide('Вход', e.s) / 2 / k, abs(D_.ny) * D_.w / 2), hy: max(e.s * .6 / k, abs(D_.nx) * D_.w / 2) }, e.x / k, e.y / k]], F = all(H).map((o) => [foot(o), o.x, o.y, o.id]);
    const box = ({ t }, l, d) => { const q = { hx: widest(l) / 2 / k + .08, hy: (l.s * .46 + more(l)) / k }; return [q, clamp(t.x, q.hx + 3 / k, H.W - q.hx - 3 / k), t.y + d * (r(t) + q.hy + 4 / k)]; };
    const run = (s0) => {
      const m = new Map(), B = []; let cut = 0;
      const T = L.map((t) => ({ t, nm: t.nm || t.id.slice(1) })); T.forEach((o) => { o.row = T.filter((x) => x !== o && abs(x.t.y - o.t.y) < .9); });
      /* место под столом, у которого имени ещё нет, не занимаем */
      const hold = ({ t }) => [{ hx: r(t) * .9, hy: 6 / k }, t.x, t.y + r(t) + 10 / k];
      const ok = ({ t, row }, [q, x, y], mid) => inside(H, q, x, y) >= 2 / k && [...O, ...F].every(([f, X, Y, id]) => id === t.id || gap(q, x, y, f, X, Y) >= 0) && [...B, ...T.filter((o) => o.t !== t && !o.hit).map(hold)].every(([f, X, Y]) => gap({ hx: q.hx + 6 / k, hy: q.hy + 5 / k }, x, y, f, X, Y) >= 0) && row.every((o) => (!mid && o.hit) || (o.t.x > t.x ? x + q.hx + 3 / k <= (o.t.x + t.x) / 2 : x - q.hx - 3 / k >= (o.t.x + t.x) / 2));
      const put = (o, l, d) => { const { t } = o, b = box(o, l, d); B.push(b); o.hit = true; m.set(t.id, { ...l, dx: (b[1] - t.x) * k, dy: d < 0 ? -(r(t) * k + 3 + l.s * .58 + more(l)) : r(t) * k + 4 + l.s * .37 + more(l) }); };
      const take = (o, l, d, mid) => l.forEach((x) => { if (x && !o.hit && ok(o, box(o, x, d), mid)) put(o, x, d); });
      /* сначала все, кому хватает своей половины до соседа, потом те, кому нужно побольше, а сосед уже встал и место осталось, и последними те, кого придётся обрезать */
      for (const mid of [true, false]) T.forEach((o) => { for (const d of [1, -1]) for (let s = s0; s >= max(11, s0 - 2); s--) take(o, [{ s, L: [o.nm] }, two(o.nm, s)], d, mid); });
      T.forEach((o) => { if (o.hit) return; cut++; for (let w = wide(o.nm, 11); w > 30; w -= 4) for (const d of [1, -1]) take(o, [fit(o.nm, w, 11)], d, true); if (!o.hit) put(o, fit(o.nm, min((2 * r(o.t) + .6) * k, ...o.row.map((x) => abs(x.t.x - o.t.x) * k - 6)), 11), 1); });
      return { m, cut };
    };
    let best; for (let s = S1; s >= 11 && !(best && !best.cut); s--) { const x = run(s); if (!best || x.cut < best.cut) best = x; }
    NM = { key, m: best.m }; return NM.m;
  };
  /* строки подписи: где стоит каждая */
  const linesOf = (l) => l.L.map((t, i) => [t, (l.dy || 0) + (i - (l.L.length - 1) / 2) * l.s * 1.16 + l.s * .35]);
  const textG = (l) => linesOf(l).map(([t, y]) => `<text text-anchor="middle"${l.dx ? ` x="${f1(l.dx)}"` : ''} y="${f1(y)}" font-size="${l.s}" fill="${l.c}"${l.turn ? ' transform="rotate(-90)"' : ''}${l.halo ? ' stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke"' : ''}>${esc(t)}</text>`).join('');
  /* подписи на полу: только танцпол, ведущий и вход */
  const marks = (h, k) => {
    const c = h.stage, z = h.dance, d = h.door, s = clamp(round(8 + k * .19), 11, 15), S2 = ['Ведущий', 'и музыка'], w = (c.r || c.hx) * 2 * k - 14, e = wide('Вход', s) / 2 + 9; let q = s; while (q > 11 && wide(S2[1], q) > w) q--;
    return [{ x: z.x * k, y: z.y * k, s, L: ['Танцпол'], c: T3 }, { x: c.x * k, y: c.y * k, s: q, L: S2, c: T3 }, { x: d.x * k + d.nx * e, y: d.y * k + d.ny * (abs(d.ny) > .2 ? e * .7 : 0), s, L: ['Вход'], c: T3 }];
  };

  const topG = (t, k) => {
    const pair = t.k === 'p', w = (pair ? t.w : lenOf(t.n)) * k, d = (pair ? PD : DEP) * k, x = t.a ? d : w, y = t.a ? w : d;
    return t.k === 'r' || t.k === 'h' ? `<circle r="${f1((t.k === 'r' ? rOf(t.n) : .36) * k)}"/>` : `<rect x="${f1(-x / 2)}" y="${f1(-y / 2)}" width="${f1(x)}" height="${f1(y)}" rx="${f1(.1 * k)}"/>`;
  };
  const tableG = (t, k, text = true) => `<g>${seats(t).map((c) => chair(k, c)).join('')}</g><g class="hl__o" fill="${t.k === 'p' ? INK : '#fff'}" stroke="${INK}" stroke-width="1.25">${topG(t, k)}</g>${text ? tagsOf(t, k).map(textG).join('') : ''}`;
  /* место стола вместе со стульями: след, куда он встанет, и область нажатия */
  const spotG = (t, k, min_ = 0) => { const f = foot(t), g = (v) => max(min_, v * k); return f.r ? `<circle r="${f1(g(f.r - .04))}"/>` : `<rect x="${f1(-g(f.hx))}" y="${f1(-g(f.hy))}" width="${f1(2 * g(f.hx))}" height="${f1(2 * g(f.hy))}" rx="${f1(.2 * k)}"/>`; };

  function floorG(h, k) {
    const w = clamp(.1 * k, 2.5, 4.5), P = h.poly.map(([x, y]) => [x * k, y * k]), path = `M${P.map(pt).join('L')}Z`, out = [], thin = h.edges.some((e) => e.t !== 'wall');
    const at = (e, s, u) => [(e.x + e.ux * s) * k - e.nx * u, (e.y + e.uy * s) * k - e.ny * u];
    /* стены рисуем двойной толщиной, внутреннюю половину закрывает пол */
    out.push(`<path d="${path}" fill="none" stroke="${INK}" stroke-width="${thin ? 2.5 : f1(w * 2)}" stroke-linejoin="${thin ? 'round' : 'miter'}"/>`);
    if (thin) h.edges.filter((e) => e.t === 'wall').forEach((e) => out.push(`<path d="M${pt(at(e, 0, w / 2))}L${pt(at(e, e.l, w / 2))}" stroke="${INK}" stroke-width="${f1(w)}" stroke-linecap="square"/>`));
    out.push(`<path d="${path}" fill="#fff"/>`);
    h.edges.forEach((e) => e.win.forEach(([a, b]) => out.push(`<path d="M${pt(at(e, a, .5))}L${pt(at(e, b, .5))}L${pt(at(e, b, w - .5))}L${pt(at(e, a, w - .5))}Z" fill="#fff" stroke="${INK}"/>`)));
    /* столбы шатра и перил */
    if (thin) {
      const E = h.edges.filter((e) => e.t !== 'wall'), T = E.reduce((x, e) => x + e.l, 0), D = T / round(T / 2.6); let s = 0;
      E.forEach((e) => { for (let j = ceil(s / D - 1e-6); j * D < s + e.l - 1e-6; j++) { const p = at(e, j * D - s, 0); if (hypot(p[0] / k - h.door.x, p[1] / k - h.door.y) < h.door.w / 2 + .15) continue; out.push(`<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(clamp(.09 * k, 2, 3.5))}" fill="${INK}"/>`); } s += e.l; });
    }
    /* вход: проём и две открытые створки */
    const d = h.door, q = d.w / 2, D = (s, u) => [(d.x - d.ny * s + d.nx * u) * k, (d.y + d.nx * s + d.ny * u) * k], o = (thin && h.kind !== 'deck' ? 4 : w + .5) / k;
    out.push(`<path d="M${pt(D(-q, -o))}L${pt(D(q, -o))}L${pt(D(q, .03))}L${pt(D(-q, .03))}Z" fill="#fff" class="hl__gap"/><path d="M${pt(D(-q, -o * .5))}L${pt(D(-q, q * .9))}M${pt(D(q, -o * .5))}L${pt(D(q, q * .9))}" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"/>`);
    const z = h.dance, r = z.r, X = (v) => f1((z.x + v) * k), Y_ = (v) => f1((z.y + v) * k);
    if (r) out.push(`<circle cx="${X(0)}" cy="${Y_(0)}" r="${f1(r * k)}" fill="#FAFAFA" stroke="${L1}"/>`);
    else { const n = max(3, round(z.hx * 2 / 1.1)), s = z.hx * 2 / n; let g = ''; for (let i = 1; i < n; i++) { const c = -z.hx + i * s; g += `M${X(c)} ${Y_(-z.hy)}V${Y_(z.hy)}M${X(-z.hx)} ${Y_(c)}H${X(z.hx)}`; } out.push(`<rect x="${X(-z.hx)}" y="${Y_(-z.hy)}" width="${f1(z.hx * 2 * k)}" height="${f1(z.hy * 2 * k)}" fill="#FAFAFA" stroke="${L1}"/><path d="${g}" stroke="${L2}" fill="none"/>`); }
    const c = h.stage; out.push(c.r ? `<circle cx="${f1(c.x * k)}" cy="${f1(c.y * k)}" r="${f1(c.r * k)}" fill="${L2}"/>` : `<rect x="${f1((c.x - c.hx) * k)}" y="${f1((c.y - c.hy) * k)}" width="${f1(c.hx * 2 * k)}" height="${f1(c.hy * 2 * k)}" rx="3" fill="${L2}"/>`);
    return out.join('');
  }

  /* ================= зал в объёме =================
     Свет собран из направлений: солнце из близких друг к другу (мягкий край тени), небо из разных (затенение в углах
     и под столами). Карты теней рисуются, только когда меняется расстановка, поэтому поворот ничего не пересчитывает.
     Кадр рисуется, только когда что-то поменялось. */
  const NS = 12, NK = 36, SUB = 4, BASE = .2, FOV = 25 * PI / 180;   // лучей солнца и неба на точку, наборов лучей (соседние точки берут разные), толщина основания, угол камеры

  /* ---------------- материалы ---------------- */
  /* цвет в линейном виде и глянец. У вершины свой материал, дробная часть меняет оттенок: лепестки и листья не одинаковые */
  const TONE = {
    wall: [.87, .845, .805, 0], floor: [.66, .5, .345, .15], dance: [.9, .89, .87, .35], wood: [.4, .25, .14, .12], cloth: [.94, .925, .9, 0], gear: [.03, .03, .036, .35], plate: [.95, .945, .93, .7], frame: [.92, .905, .88, .1], rim: [.92, .905, .88, .1],
    petal: [.96, .93, .87, 0], ground: [0, 0, 0, 0], tent: [.95, .935, .905, 0], brick: [.84, .8, .75, 0], leaf: [.2, .29, .16, .1], napkin: [.42, .5, .37, 0], pad: [.86, .81, .73, 0], gold: [.78, .56, .28, 1],
    glow: [1, .92, .74, 0], pane: [1, 1, 1, 0], board: [.74, .6, .44, 0], glass: [1, 1, 1, 1], steel: [.045, .045, .05, .3], wire: [.27, .24, .2, 0],
  };
  const MAT = Object.fromEntries(Object.keys(TONE).map((k, i) => [k, i])), MN = Object.keys(TONE).length;

  /* ---------------- сетки ---------------- */
  const nrm = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const plus = (p, ...L) => p.map((v, i) => L.reduce((s, [d, k]) => s + d[i] * k, v));
  /* случайность от своего счётчика: букет каждый раз один и тот же */
  const dice = (k) => () => { k = (k * 16807) % 2147483647; return k / 2147483647; };
  const VF = 9;   // чисел на вершину: место, нормаль, стена (наружу), материал
  function Mesh() {
    const d = [], O = [0, 0]; let mat = 0, T = null;
    const v = (p, n, w = O) => { if (T) { p = T(p, 1); n = T(n, 0); } d.push(p[0], p[1], p[2], n[0], n[1], n[2], w[0], w[1], mat); };
    const quad = (a, b, c, e, n, w = O) => { const N = Array.isArray(n[0]) ? n : [n, n, n, n], Q = Array.isArray(w[0]) ? w : [w, w, w, w]; [a, b, c, a, c, e].forEach((p, i) => { const j = [0, 1, 2, 0, 2, 3][i]; v(p, N[j], Q[j]); }); return M; };
    const M = {
      d, v, quad,
      m(k, t = 0) { mat = MAT[k] + min(.98, t); return M; },
      /* то же самое, но повёрнутое осью вверх вдоль z и уменьшенное */
      to(o, z, s, f) { const Z = nrm(z), X = nrm(cross(abs(Z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], Z)), Y_ = cross(Z, X); T = (a, q) => [0, 1, 2].map((i) => (X[i] * a[0] + Y_[i] * a[1] + Z[i] * a[2]) * (q ? s : 1) + (q ? o[i] : 0)); f(M); T = null; return M; },
      box(x0, y0, z0, x1, y1, z1, w) {
        quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], w); quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], w);
        quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [0, -1, 0], w); quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, 1, 0], w);
        quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], [-1, 0, 0], w); quad([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1], [1, 0, 0], w); return M;
      },
      /* брус вдоль отрезка: u вдоль, n поперёк (наружу), z вверх */
      bar(o, u, n, s0, s1, t0, t1, z0, z1, w) {
        const P = (s, t, z) => [o[0] + u[0] * s + n[0] * t, o[1] + u[1] * s + n[1] * t, z], U = [u[0], u[1], 0], N = [n[0], n[1], 0], neg = (a) => a.map((q) => -q);
        quad(P(s0, t0, z1), P(s1, t0, z1), P(s1, t1, z1), P(s0, t1, z1), [0, 0, 1], w); quad(P(s0, t0, z0), P(s1, t0, z0), P(s1, t1, z0), P(s0, t1, z0), [0, 0, -1], w);
        quad(P(s0, t0, z0), P(s1, t0, z0), P(s1, t0, z1), P(s0, t0, z1), neg(N), w); quad(P(s0, t1, z0), P(s1, t1, z0), P(s1, t1, z1), P(s0, t1, z1), N, w);
        quad(P(s0, t0, z0), P(s0, t1, z0), P(s0, t1, z1), P(s0, t0, z1), neg(U), w); quad(P(s1, t0, z0), P(s1, t1, z0), P(s1, t1, z1), P(s1, t0, z1), U, w); return M;
      },
      /* трубка через точки */
      tube(P, r, k = 6, w) {
        const R = P.map((p, i) => { const t = nrm(sub(P[min(i + 1, P.length - 1)], P[max(i - 1, 0)])), a = nrm(cross(t, abs(t[2]) > .9 ? [1, 0, 0] : [0, 0, 1])), b = cross(t, a), q = Array.isArray(r) ? r[i] : r; return Array.from({ length: k + 1 }, (_, j) => { const c = j * 2 * PI / k, n = [0, 1, 2].map((x) => a[x] * cos(c) + b[x] * sin(c)); return [n.map((x, e) => p[e] + x * q), n]; }); });
        for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < k; j++) quad(R[i][j][0], R[i][j + 1][0], R[i + 1][j + 1][0], R[i + 1][j][0], [R[i][j][1], R[i][j + 1][1], R[i + 1][j + 1][1], R[i + 1][j][1]], w); return M;
      },
      /* тело вращения: профиль [радиус, высота] */
      lathe(F, k = 24, x = 0, y = 0, w) {
        const n = F.map((_, i) => { const a = F[max(0, i - 1)], b = F[min(F.length - 1, i + 1)]; return nrm([-(b[1] - a[1]), b[0] - a[0]]); });
        for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < k; j++) {
          const A = j * 2 * PI / k, B = (j + 1) * 2 * PI / k, P = (q, a) => [x + cos(a) * F[q][0], y + sin(a) * F[q][0], F[q][1]], N = (q, a) => [cos(a) * n[q][0], sin(a) * n[q][0], n[q][1]];
          quad(P(i, A), P(i, B), P(i + 1, B), P(i + 1, A), [N(i, A), N(i, B), N(i + 1, B), N(i + 1, A)], w);
        } return M;
      },
      ball(x, y, z, r, k = 10, w, q = 1) { const F = Array.from({ length: k / 2 + 1 }, (_, i) => { const a = PI / 2 - i * PI / (k / 2); return [cos(a) * r, z + sin(a) * r * q]; }); return M.lathe(F, k, x, y, w); },
      /* плита по контуру */
      slab(P, z0, z1, w) {
        const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
        P.forEach((p, i) => { const q = P[(i + 1) % P.length], n = nrm([q[1] - p[1], -(q[0] - p[0]), 0]), s = (n[0] * (p[0] - c[0]) + n[1] * (p[1] - c[1])) < 0 ? -1 : 1, N = [n[0] * s, n[1] * s, 0]; v([...c, z1], [0, 0, 1], w || O); v([...p, z1], [0, 0, 1], w || O); v([...q, z1], [0, 0, 1], w || O); quad([...p, z0], [...q, z0], [...q, z1], [...p, z1], N, w); }); return M;
      },
      /* скатерть до пола со складками: at(u) даёт точку края и направление наружу */
      cloth(m, at, per, top = .75, A = .034) {
        const K = max(6, round(per / .34)), K2 = max(3, round(K * .62)), fold = (u) => .62 * cos(2 * PI * K * u) + .38 * cos(2 * PI * K2 * u + 1.7);
        const Z = [[top, -.03, 0], [top - .004, -.009, 0], [top - .015, 0, 0], [top * .93, .003, .12], [top * .76, .01, .42], [top * .54, .019, .7], [top * .3, .03, .92], [.008, .045, 1.12]];
        const G = Z.map(([z, o, f]) => Array.from({ length: m }, (_, i) => { const u = i / m, [x, y, nx, ny] = at(u), e = o + f * A * fold(u); return [x + nx * e, y + ny * e, z]; }));
        const N = G.map((g, j) => g.map((p, i) => { if (!j) return [0, 0, 1]; const a = sub(g[(i + 1) % m], g[(i + m - 1) % m]), b = sub(G[max(0, j - 1)][i], G[min(G.length - 1, j + 1)][i]), n = nrm(cross(a, b)), [, , nx, ny] = at(i / m); return n[0] * nx + n[1] * ny + n[2] * .2 < 0 ? n.map((q) => -q) : n; }));
        for (let i = 0; i < m; i++) { const q = (i + 1) % m; v([0, 0, top], [0, 0, 1], O); v(G[0][i], [0, 0, 1], O); v(G[0][q], [0, 0, 1], O); for (let j = 0; j < G.length - 1; j++) quad(G[j][i], G[j][q], G[j + 1][q], G[j + 1][i], [N[j][i], N[j][q], N[j + 1][q], N[j + 1][i]]); }
        return M;
      },
      /* занавеска вдоль стены: ткань складками от z0 до z1 */
      drape(o, u, n, s0, s1, t, z0, z1, w, A = .034, f = .115) {
        const c = max(4, round((s1 - s0) / .016)), k = max(1, round((s1 - s0) / f)), P = (i, z) => { const s = s0 + (s1 - s0) * i / c, q = t + A * (z > 1 ? .8 : 1) * cos(2 * PI * k * i / c); return [o[0] + u[0] * s + n[0] * q, o[1] + u[1] * s + n[1] * q, z]; };
        const N = (i) => { const a = sub(P(i + 1, 0), P(i - 1, 0)); return nrm([a[1], -a[0], 0]); };
        for (let i = 0; i < c; i++) quad(P(i, z0), P(i + 1, z0), P(i + 1, z1), P(i, z1), [N(i), N(i + 1), N(i + 1), N(i)], w); return M;
      },
      /* подвязанная занавеска: от края x0 в сторону g, наверху раскрыта, на высоте tie собрана */
      tied(o, u, n, x0, g, top, tie) {
        const c = 40, k = 18, W_ = (z) => (z > tie ? .1 + .44 * ((z - tie) / (top - tie)) ** 1.5 : .1 + .17 * ((tie - z) / tie) ** .7), P = (i, j) => { const z = top * (1 - j / k) + .01, a = W_(z), s = x0 + g * a * i / c, t = (.02 + .05 * a) * cos(10 * PI * i / c); return [o[0] + u[0] * s + n[0] * t, o[1] + u[1] * s + n[1] * t, z]; };
        const N = (i, j) => { const q = nrm(cross(sub(P(i + 1, j), P(i - 1, j)), sub(P(i, j + 1), P(i, j - 1)))); return q.map((e) => e * g); };
        for (let j = 0; j < k; j++) for (let i = 0; i < c; i++) quad(P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1), [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)]); return M;
      },
      /* лист: две половинки вдоль жилки. Нормаль смотрит наружу от ветки, поэтому зелень светлеет сверху, а не рябит */
      leaf(p, t, o, s, w) {
        const b = nrm(cross(t, o)), q = (k, x, z) => plus(p, [t, s * k], [b, s * x], [o, s * z]), n = (x) => nrm(plus(o, [t, .3], [b, x]));
        quad(p, q(.45, .25, .07), q(1, 0, -.06), q(.45, -.25, .07), [n(0), n(.45), n(0), n(-.45)], w); return M;
      },
      /* веточка: листья парами вдоль дуги, конец клонится вниз */
      sprig(p, dir, len, n, R, s = .062, o = [0, 0, 1]) {
        const up = [0, 0, 1], a = nrm(cross(dir, up)), P = (k) => plus(p, [dir, len * k], [up, -len * .34 * k * k]);
        for (let i = 0; i < n; i++) { const k = (i + .6) / n, c = P(k), t = nrm(sub(P(k + .05), P(k))), h = s * (1.15 - .5 * k) * (.8 + .4 * R()); [-1, 1].forEach((g) => M.m('leaf', R()).leaf(c, nrm(plus(t, [a, g * (.75 + .3 * R())], [up, .3 * (R() - .3)])), nrm(plus(o, [a, g * .35], [dir, .3])), h)); }
        return M.m('leaf', R()).leaf(P(1), nrm(sub(P(1.05), P(1))), o, s * .7);
      },
      /* цветок: сердцевина и три ряда лепестков, каждый чуть накрывает соседний. У основания лепестки темнее, поэтому ряды видны */
      bloom(p, dir, r, t) {
        return M.to(p, dir, r, () => {
          [[5, 0, [.2, -.3], [.78, -.12], [1.04, .08], .56, -.35], [5, .6, [.16, -.1], [.56, .2], [.76, .42], .46, -.75], [4, .2, [.08, .1], [.3, .42], [.38, .66], .32, -1.1]].forEach(([n, f, A, B, C, w, k]) => {
            for (let i = 0; i < n; i++) {
              const a = f + i * 2 * PI / n + t, X = [cos(a), sin(a)], at = ([q, z], s) => [X[0] * q - X[1] * s, X[1] * q + X[0] * s, z], N = (s) => nrm([X[0] * k - X[1] * s, X[1] * k + X[0] * s, 1]), L = [N(.5), N(-.5), N(-.35), N(.35)];
              M.m('petal', .04 + .2 * t).quad(at(A, -w * .4), at(A, w * .4), at(B, w), at(B, -w), L); M.m('petal', .4 + .5 * t).quad(at(B, -w), at(B, w), at(C, w * .55), at(C, -w * .55), L);
            }
          });
          M.m('petal', .1 + .3 * t).ball(0, 0, .3, .24, 6);
        });
      },
      /* свеча на блюдце, огонёк светится сам */
      candle(x, y, h = .1) { return M.m('gold').lathe([[.044, .752], [.046, .758], [.02, .762]], 10, x, y).m('petal', .1).lathe([[0, .752 + h], [.017, .752 + h], [.021, .748 + h], [.021, .754]], 9, x, y).m('glow').ball(x, y, .776 + h, .0095, 6, O, 2.3); },
    };
    return M;
  }
  /* край длинного стола: прямоугольник со скруглёнными углами, шаг по длине края одинаковый */
  const edgeOf = (w, d, r = .07) => { const a = w / 2 - r, b = d / 2 - r, q = PI * r / 2, S = [2 * a, q, 2 * b, q, 2 * a, q, 2 * b, q], per = S.reduce((x, y) => x + y, 0); return { per, at(u) {
    let s = u * per, i = 0; while (i < 7 && s > S[i]) s -= S[i++]; const k = s / S[i];
    if (i === 0) return [-a + s, -b - r, 0, -1]; if (i === 2) return [a + r, -b + s, 1, 0]; if (i === 4) return [a - s, b + r, 0, 1]; if (i === 6) return [-a - r, b - s, -1, 0];
    const [cx, cy, f] = i === 1 ? [a, -b, -PI / 2] : i === 3 ? [a, b, 0] : i === 5 ? [-a, b, PI / 2] : [-a, -b, PI], c = f + k * PI / 2; return [cx + cos(c) * r, cy + sin(c) * r, cos(c), sin(c)];
  } }; };
  /* где на столе горят свечи: по ним рисуется тёплый ореол */
  const CANDLE = [[.27, .5, .11], [.245, 2.55, .08], [.285, 4.5, .135]].map(([r, a, h]) => [cos(a) * r, sin(a) * r, h]);
  const RUN = (w, pair) => { const n = max(2, round(w / (pair ? .52 : .62))); return Array.from({ length: n }, (_, i) => [((i + .5) / n - .5) * w * (pair ? .92 : .84), pair ? -.1 : (i % 2 ? -.1 : .1), [.11, .085, .135][i % 3]]); };

  const GEO = {
    round() { return Mesh().m('cloth').cloth(132, (u) => { const a = u * 2 * PI; return [cos(a), sin(a), cos(a), sin(a)]; }, 5.2); },
    high() { return Mesh().m('cloth').cloth(96, (u) => { const a = u * 2 * PI; return [cos(a) * .36, sin(a) * .36, cos(a), sin(a)]; }, 2.3, 1.1, .03); },
    long(w, d) { const e = edgeOf(w, d); return Mesh().m('cloth').cloth(round(e.per / .036), e.at, e.per); },
    /* венский стул: гнутая спинка с крестом, круглое сиденье с подушкой */
    chair() {
      const m = Mesh().m('wood').lathe([[.165, .478], [.2, .466], [.203, .448], [.185, .432]], 18), H_ = [[-.165, .2, 0], [-.168, .168, .44], [-.182, .205, .68]];
      for (let i = 1; i < 10; i++) { const a = PI - i * PI / 10; H_.push([cos(a) * .185, .21 + .012 * sin(a), .7 + sin(a) * .2]); }
      H_.push([.182, .205, .68], [.168, .168, .44], [.165, .2, 0]); m.tube(H_, .0145, 6);
      [-1, 1].forEach((x) => { m.tube([[x * .14, -.14, .44], [x * .165, -.17, 0]], [.0155, .011], 6); m.tube([[x * .172, .178, .5], [x * .06, .187, .63], [-x * .08, .2, .74], [-x * .15, .212, .83]], .008, 5); });
      m.tube([[-.158, -.158, .2], [.158, -.158, .2]], .008, 5); m.tube([[-.166, .186, .2], [.166, .186, .2]], .008, 5);
      return m.m('pad').lathe([[0, .505], [.11, .503], [.155, .494], [.172, .478]], 18);
    },
    chairS() { const m = Mesh().box(-.16, -.11, .43, .16, .19, .47), P = [[.18, .19], [.1, .215], [-.1, .215], [-.18, .19]]; P.slice(1).forEach((q, i) => m.quad([...P[i], .62], [...q, .62], [...q, i === 1 ? .9 : .84], [...P[i], i === 1 ? .9 : .84], [0, 1, 0])); return m; },
    /* прибор: тарелка, салфетка, вилка и нож. Гость сидит со стороны +y */
    cover() {
      const m = Mesh().m('plate').lathe([[0, .758], [.088, .758], [.098, .763], [.139, .773], [.142, .769], [.12, .752]], 20);
      m.m('napkin', .4).box(-.034, -.1, .764, .034, .1, .775).m('napkin', .75).box(-.034, -.1, .775, .012, .1, .782);
      m.m('gold').box(.158, -.075, .752, .166, .085, .757).box(-.166, -.085, .752, -.157, .09, .757); return m;
    },
    glass() { const g = Mesh().m('glass'), F = [[.032, .944], [.036, .905], [.03, .866], [.006, .846], [.0045, .775], [.028, .756], [.03, .752]]; return g.lathe(F, 10, -.1, -.165).lathe(F.map(([r, z]) => [r * .82, .752 + (z - .752) * .82]), 10, -.165, -.135); },
    /* букет на круглый стол: низкая чаша, веточки наружу, цветы куполом, три свечи */
    posy() {
      const m = Mesh().m('plate').lathe([[.078, .845], [.09, .82], [.082, .775], [.05, .752]], 16), R = dice(7), n = 14;
      for (let i = 0; i < 13; i++) { const a = i * 2.39996 + R() * .5, e = .12 + .8 * R(); m.sprig([cos(a) * .05, sin(a) * .05, .85], [cos(a) * cos(e), sin(a) * cos(e), sin(e)], .17 + .07 * R(), 5, R); }
      for (let i = 0; i < n; i++) { const z = 1 - .98 * (i + .5) / n, c = sqrt(1 - z * z), a = i * 2.39996, d = [cos(a) * c, sin(a) * c, z]; m.bloom([d[0] * .1, d[1] * .1, .86 + z * .085], nrm(plus(d, [[R() - .5, R() - .5, .2], .5])), .037 + .015 * R(), R()); }
      CANDLE.forEach((c) => m.candle(...c)); return m;
    },
    posyS() { return Mesh().lathe([[0, .97], [.09, .94], [.17, .86], [.12, .8], [.05, .752]], 10); },
    /* гирлянда вдоль стола; на столе пары она лежит по переднему краю и свисает */
    run(w, pair) {
      const m = Mesh(), R = dice(round(w * 100) + 3), L = w * (pair ? .98 : .84), y = pair ? -PD / 2 + .12 : 0, n = round(L / .062), q = round(L / (pair ? .115 : .17));
      for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * L, a = R() * 2 * PI, k = .5 + .5 * R(); m.sprig([x, y, .772], nrm([cos(a), sin(a) * .8, .22 + .3 * R()]), .115 * k + .03, 3, R, .055); }
      if (pair) for (let i = 0, k = round(L / .036); i < k; i++) { const x = ((i + .5) / k - .5) * L; m.sprig([x, -PD / 2 - .012 - .02 * R(), .752], nrm([(R() - .5) * 1.1, -.3, -.8]), .09 + (.07 + .1 * R()) * (.6 + .4 * cos(6 * PI * x / L)), 4, R, .056, [0, -1, .45]); }
      for (let i = 0; i < q; i++) { const x = ((i + .5) / q - .5) * L * .96, g = R(); m.bloom([x, y + (g - .5) * .07, .795 + .02 * R()], nrm([R() - .5, (pair ? -.5 : 0) + R() - .5, 1.1]), .035 + .019 * R(), R()); if (pair && i % 3 === 1) m.bloom([x + .03, -PD / 2 - .055, .715 - .05 * R()], nrm([R() - .5, -1.3, .7]), .034 + .012 * R(), R()); }
      RUN(w, pair).forEach(([x, dy, h]) => m.candle(x, y + dy * (pair ? -1.6 : 1), h)); return m;
    },
    runS(w, pair) { const y = pair ? -PD / 2 + .12 : 0; return Mesh().box(-w * .42, y - .05, .75, w * .42, y + .05, .79); },
    unit() { return Mesh().lathe([[0, 1], [.97, 1], [.995, .995], [1, .97], [1, 0]], 56); },
    cube() { return Mesh().box(-.5, -.5, 0, .5, .5, 1); },
    unitS() { return Mesh().lathe([[0, 1], [1, 1], [1, 0]], 28); },
    cubeS() { return GEO.cube(); },
    /* пульт с рейками спереди, ноутбук, колонка на стойке, микрофон */
    desk() {
      const m = Mesh().m('frame').box(-.68, -.2, 0, .68, .27, .95).m('wood', .3).box(-.74, -.3, .95, .74, .3, .985); for (let i = 0; i < 21; i++) { const x = -.66 + i * .066; m.m('wood', .25 + .3 * ((i * 7) % 5) / 5).box(x - .021, -.235, .02, x + .021, -.2, .95); }
      m.m('gear').box(-.42, -.18, .985, .42, .17, 1.03); [-.25, .25].forEach((x) => m.m('steel').lathe([[0, 1.047], [.115, 1.047], [.125, 1.03]], 22, x, 0).m('plate').lathe([[0, 1.049], [.03, 1.049]], 12, x, 0)); return m.m('gear').box(-.05, -.12, 1.03, .05, .12, 1.036);
    },
    speaker() {
      const m = Mesh().m('gear').box(-.15, -.14, 1.18, .15, .14, 1.74).tube([[0, 0, 1.18], [0, 0, .3]], .016, 8); [[1.36, .105], [1.6, .05]].forEach(([z, r]) => m.to([0, -.141, z], [0, -1, 0], 1, () => m.m('steel').lathe([[0, -.02], [r * .3, -.012], [r * .85, .004], [r, .004], [r, 0]], 20)));
      m.m('gear'); [0, 1, 2].forEach((i) => { const a = i * 2 * PI / 3 + PI / 2; m.tube([[0, 0, .62], [cos(a) * .34, sin(a) * .34, .01]], .01, 6); }); return m;
    },
    mic() { return Mesh().m('gear').lathe([[0, .022], [.14, .022], [.15, 0]], 20).tube([[0, 0, .02], [0, 0, 1.42], [0, -.05, 1.49]], .009, 6).m('steel').ball(0, -.075, 1.52, .03, 10); },
    /* кольцо за столом пары: зелень и цветы внизу слева и сверху справа */
    ring() {
      const m = Mesh().m('gold'), R0_ = 1.16, z = 1.3, n = 84, R = dice(5), at = (a, r = R0_) => [cos(a) * r, 0, z + sin(a) * r]; m.tube(Array.from({ length: n + 1 }, (_, i) => at(i * 2 * PI / n)), .015, 8);
      [-.42, .42].forEach((x) => m.tube([[x, -.2, .012], [x, .2, .012]], .013, 6));
      [[PI * 1.21, .82, 66, 27], [PI * .21, .56, 42, 16]].forEach(([c, w, l, f]) => {
        const g = () => (R() + R() + R()) / 1.5 - 1;
        for (let i = 0; i < l; i++) { const t = g(), a = c + t * w, s = R() < .5 ? -1 : 1, T_ = [-sin(a) * s, 0, cos(a) * s], o = [cos(a), 0, sin(a)]; m.sprig(at(a, R0_ + (R() - .5) * .08), nrm(plus(T_, [o, (R() - .5) * 1.5], [[0, 1, 0], (R() - .5) * 1.7])), .16 + .12 * R() * (1.2 - abs(t)), 4, R, .072); }
        for (let i = 0; i < f; i++) { const t = g() * .8, p = at(c + t * w, R0_ + (R() - .5) * .19 * (1.3 - abs(t))), y = (R() - .6) * .2 * (1.3 - abs(t)); m.bloom([p[0], y, p[2]], nrm([(R() - .5) * .9, -1, .35 + R() * .5]), (.075 - .03 * abs(t)) * (.7 + .5 * R()), R()); }
      }); return m;
    },
    ringS() { const m = Mesh(), at = (a, r = 1.16) => [cos(a) * r, 0, 1.3 + sin(a) * r]; m.tube(Array.from({ length: 41 }, (_, i) => at(i * 2 * PI / 40)), .018, 5); [[PI * 1.21, .62], [PI * .21, .4]].forEach(([c, w]) => { for (let i = -3; i <= 3; i++) { const p = at(c + i * w / 3); m.ball(p[0], 0, p[2], .125 - .016 * abs(i), 6); } }); return m; },
  };

  /* ---------------- стены, окна, пол ---------------- */
  const Y = (p) => [p[0], -p[1]];
  const grow = (P, d_) => { const d = d_ * Math.sign(P.reduce((x, p, i) => { const q = P[(i + 1) % P.length]; return x + p[0] * q[1] - q[0] * p[1]; }, 0)); return P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n1 = nrm([p[1] - a[1], -(p[0] - a[0])]), n2 = nrm([b[1] - p[1], -(b[0] - p[0])]), s = [n1[0] + n2[0], n1[1] + n2[1]], k = d / (1 + n1[0] * n2[0] + n1[1] * n2[1]); return [p[0] + s[0] * k, p[1] + s[1] * k]; }); };
  /* отделка: пол (рисунок, цвет, глянец), стены, переплёты, окна от и до, сколько частей в переплёте. arch: окна с полукруглым верхом, rich: карниз и рамки на стенах, veil: занавески */
  const OAK = [.61, .49, .365, .09];
  const TRIM = {
    hall: { f: 0, c: OAK, wall: 'wall', fr: 'frame', win: (H_) => [.3, H_ - .4], nx: 2, nz: 3, arch: 1, rich: 1 },
    room: { f: 0, c: OAK, wall: 'wall', fr: 'frame', win: (H_) => [.7, H_ - .55], nx: 2, nz: 2, rich: 1, veil: 1 },
    loft: { f: 2, c: [.56, .55, .53, .1], wall: 'brick', fr: 'steel', win: (H_) => [.6, H_ - .4], nx: 3, nz: 4 },
    glass: { f: 3, c: [.76, .72, .66, .16], wall: 'wall', fr: 'frame', win: (H_) => [.12, H_ - .28], nx: 2, nz: 4, arch: 1 },
    barn: { f: 1, c: [.5, .35, .215, .08], wall: 'board', fr: 'wood', win: () => [.95, 2.15], nx: 2, nz: 2 },
    deck: { f: 4, c: [.52, .39, .265, .04], wall: 'wall', fr: 'frame', win: () => [.1, 2.45], nx: 2, nz: 3 },
    tent: { f: 1, c: [.68, .56, .42, .06] },
  };
  TRIM.dome = TRIM.tent;
  /* A: стены, которые видно, когда зал открыли; они и бросают тень. B: ближние к зрителю, их опускает камера, свет они не закрывают.
     В каждой: сама стена, переплёты и карнизы, стёкла и занавески (тени от них нет). gate: вход, он в полный рост и у опущенной стены */
  function roomMesh(h) {
    const T = TRIM[h.kind], soft = cloth(h), Hw = soft ? 2.6 : clamp(2.85 + .035 * h.W, 3.1, 3.8), th = .2, part = () => [Mesh(), Mesh(), Mesh()], A = part(), B = part(), gate = Mesh(), lamp = Mesh(), bulbs = [], d = h.door, q = d.w / 2, dh = 2.25, back = (e) => e.ny < -.9 || e.nx * (h.mir ? 1 : -1) > .9;
    const [sill, head] = T.win ? T.win(Hw) : [], plain = /board|brick/.test(T.wall) ? .1 : 0;   // снаружи доски и кирпич без швов: на узкой полосе опущенной стены они рябят
    h.edges.forEach((e, i) => {
      if (e.t !== 'wall') return; const [wall, fr, air] = back(e) ? B : A; fr.m(T.fr);
      const o = [e.x, -e.y], u = [e.ux, -e.uy], n = [-e.nx, e.ny], w = n, long = i % 2 === (h.mir ? 1 : 0), a0 = long ? -th : 0, a1 = long ? e.l + th : e.l;
      const on = inE(e, d), s = along(e, d), cut = [...e.win.map(([a, b]) => [a, b, sill, head]), ...(on ? [[s - q, s + q, 0, dh]] : [])];
      const X = [...new Set([a0, a1, ...cut.flatMap((c) => [c[0], c[1]])])].sort((a, b) => a - b), Z = [...new Set([0, Hw, ...cut.flatMap((c) => [c[2], c[3]])])].sort((a, b) => a - b);
      const hole = (x, z) => cut.some((c) => x > c[0] && x < c[1] && z > c[2] && z < c[3]), P = (x, t, z) => [o[0] + u[0] * x + n[0] * t, o[1] + u[1] * x + n[1] * t, z];
      const full = X.slice(1).map((b, j) => Z.slice(1).map((c, k) => !hole((X[j] + b) / 2, (Z[k] + c) / 2))), U = [u[0], u[1], 0], V = [-u[0], -u[1], 0], In = [-n[0], -n[1], 0], Out = [n[0], n[1], 0];
      full.forEach((c, j) => c.forEach((y, k) => {
        const [x0, x1, z0, z1] = [X[j], X[j + 1], Z[k], Z[k + 1]]; if (!y) return;
        wall.m(T.wall).quad(P(x0, 0, z0), P(x1, 0, z0), P(x1, 0, z1), P(x0, 0, z1), In, w).m(T.wall, plain).quad(P(x0, th, z0), P(x1, th, z0), P(x1, th, z1), P(x0, th, z1), Out, w);
        if (!j || !full[j - 1][k]) wall.quad(P(x0, 0, z0), P(x0, th, z0), P(x0, th, z1), P(x0, 0, z1), V, w);
        if (j === full.length - 1 || !full[j + 1][k]) wall.quad(P(x1, 0, z0), P(x1, th, z0), P(x1, th, z1), P(x1, 0, z1), U, w);
        if (k === c.length - 1 || !c[k + 1]) wall.quad(P(x0, 0, z1), P(x1, 0, z1), P(x1, th, z1), P(x0, th, z1), [0, 0, 1], w);
        if (k && !c[k - 1]) wall.quad(P(x0, 0, z0), P(x1, 0, z0), P(x1, th, z0), P(x0, th, z0), [0, 0, -1], w);
      }));
      e.win.forEach(([a, b]) => {
        const t0 = th * .5, t1 = t0 + .05, f = .045, r = (b - a) / 2, c = (a + b) / 2, z0 = T.arch ? head - r : head, bar = (x0, x1, y0, y1) => fr.bar(o, u, n, x0, x1, t0, t1, y0, y1, w);
        air.m('pane').quad(P(a, t1, sill), P(b, t1, sill), P(b, t1, head), P(a, t1, head), In, w);
        bar(a, a + f, sill, z0); bar(b - f, b, sill, z0); bar(a, b, sill, sill + f * 1.4); if (!T.arch) bar(a, b, head - f, head);
        for (let j = 1; j < T.nx; j++) { const x = a + (b - a) * j / T.nx; bar(x - f / 2, x + f / 2, sill, head - (T.arch ? .02 : 0)); }
        for (let j = 1; j < T.nz + (T.arch ? 1 : 0); j++) { const z = sill + (z0 - sill) * j / T.nz; bar(a, b, z - f / 2, z + f / 2); }
        /* полукруглый верх: углы проёма заложены стеной, по дуге рама */
        if (T.arch) for (let j = 0, N = 14; j < N; j++) {
          const g = (k, R) => { const y = PI - k * PI / N; return [c + cos(y) * R, z0 + sin(y) * R]; }, [x0, y0] = g(j, r), [x1, y1] = g(j + 1, r), [x2, y2] = g(j, r - f), [x3, y3] = g(j + 1, r - f), m = (k) => { const y = PI - k * PI / N; return [-u[0] * cos(y), -u[1] * cos(y), -sin(y)]; }, D = [m(j), m(j + 1), m(j + 1), m(j)];
          wall.quad(P(x0, 0, y0), P(x1, 0, y1), P(x1, 0, head), P(x0, 0, head), In, w); wall.quad(P(x0, th, y0), P(x1, th, y1), P(x1, th, head), P(x0, th, head), Out, w); wall.quad(P(x0, 0, y0), P(x1, 0, y1), P(x1, th, y1), P(x0, th, y0), D, w);
          fr.quad(P(x0, t0, y0), P(x1, t0, y1), P(x3, t0, y3), P(x2, t0, y2), In, w); fr.quad(P(x2, t0, y2), P(x3, t0, y3), P(x3, t1, y3), P(x2, t1, y2), D, w);
        }
        if (T.arch) [PI * .27, PI * .73].forEach((y) => fr.tube([P(c, t0 + .02, z0), P(c + cos(y) * r, t0 + .02, z0 + sin(y) * r)], .018, 4, w));
        if (T.veil) { air.m('tent').drape(o, u, n, a - .2, a + .1, -.1, .015, head + .16, w).drape(o, u, n, b - .1, b + .2, -.1, .015, head + .16, w); fr.m('gold').tube([P(a - .28, -.1, head + .18), P(b + .28, -.1, head + .18)], .014, 6, w).m(T.fr); }
      });
      /* плинтус, карниз и рамки */
      if (T.rich) {
        const E = .1, L = on ? [[a0, s - q - E], [s + q + E, a1]] : [[a0, a1]], up = (a, b, t, z0, z1) => fr.bar(o, u, n, a, b, -t, 0, z0, z1, w), box = (a, b, z0, z1) => { const f = .05, t = .014; up(a, b, t, z0, z0 + f); up(a, b, t, z1 - f, z1); up(a, a + f, t, z0, z1); up(b - f, b, t, z0, z1); };
        L.forEach(([a, b]) => up(a, b, .022, 0, .14)); up(a0, a1, .08, Hw - .07, Hw); up(a0, a1, .04, Hw - .14, Hw - .07);
        if (!e.all.length) { const c = max(2, round(e.l / 1.7)), k = e.l / c; L.forEach(([a, b]) => up(a, b, .026, .86, .905)); for (let j = 0; j < c; j++) { const a = j * k + .15, b = (j + 1) * k - .15; if (!on || b < s - q - .16 || a > s + q + .16) { box(a, b, .24, .76); box(a, b, 1.01, Hw - .3); } } }
      }
      if (on) {
        const f = .1, fb = (x0, x1, z0, z1) => gate.m(T.fr).bar(o, u, n, x0, x1, -.035, th + .035, z0, z1); fb(s - q - f, s - q, 0, dh + f); fb(s + q, s + q + f, 0, dh + f); fb(s - q, s + q, dh, dh + f);
        [[s - q, 1], [s + q, -1]].forEach(([x, g]) => {
          const c = cos(1.95) * g, z = -sin(1.95), v = [u[0] * c + n[0] * z, u[1] * c + n[1] * z], m = [-v[1], v[0]], p = P(x, -.03, 0), L = q - .02, bar = (...a) => gate.bar(p, v, m, ...a); gate.m(T.fr); bar(.01, L, -.02, .02, .012, dh - .02);
          [[.17, .95], [1.09, dh - .19]].forEach(([z0, z1]) => [-1, 1].forEach((k) => { const t = k > 0 ? [.02, .031] : [-.031, -.02], a = .12, b = L - .12; bar(a, b, ...t, z0, z0 + .025); bar(a, b, ...t, z1 - .025, z1); bar(a, a + .025, ...t, z0, z1); bar(b - .025, b, ...t, z0, z1); }));
          gate.m('gold').bar(p, v, m, L - .085, L - .055, -.065, .065, .97, 1.13);
        });
      }
    });
    /* ткань шатра */
    if (soft) {
      const E = h.edges, P = [], side = h.mir ? -.5 : .5, W_ = (p) => (p.w[0] * side - p.w[1] * .85 > 0 ? B : A); let S0 = 0; const per = E.reduce((a, e) => a + e.l, 0), K = round(per / .42);
      E.forEach((e, i) => { const nx = E[(i + 1) % E.length], pv = E[(i + E.length - 1) % E.length], c = max(1, round(e.l / .07)); for (let j = 0; j < c; j++) { const s = j / c * e.l, t = s / e.l, a = nrm([(pv.nx + e.nx) / 2, (pv.ny + e.ny) / 2]), b = nrm([(nx.nx + e.nx) / 2, (nx.ny + e.ny) / 2]), n = nrm([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]), f = .055 * cos(2 * PI * K * (S0 + s) / per) + .02 * cos(2 * PI * round(K * .37) * (S0 + s) / per + 1); P.push({ x: e.x + e.ux * s - n[0] * (f + .1), y: -(e.y + e.uy * s - n[1] * (f + .1)), o: [e.x + e.ux * s, -(e.y + e.uy * s)], w: [-n[0], n[1]], d: hypot(e.x + e.ux * s - d.x, e.y + e.uy * s - d.y), s: S0 + s }); } S0 += e.l; });
      const N = P.map((_, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = nrm([b.y - a.y, -(b.x - a.x)]), k = n[0] * P[i].w[0] + n[1] * P[i].w[1] < 0 ? -1 : 1; return [n[0] * k, n[1] * k, 0]; }); [A, B].forEach((m) => { m[0].m('tent'); m[1].m('frame'); });
      P.forEach((p, i) => { const j = (i + 1) % P.length, r = P[j], z0 = p.d < q && r.d < q ? dh : 0; const wall = W_(p)[0], v = (a, z, n) => wall.v([a.x, a.y, z], n, a.w); [[p, z0, N[i]], [r, z0, N[j]], [r, Hw, N[j]], [p, z0, N[i]], [r, Hw, N[j]], [p, Hw, N[i]]].forEach((a) => v(...a)); });
      /* гладкий обруч по верху закрывает складки */
      P.forEach((p, i) => {
        const r = P[(i + 1) % P.length], fr = W_(p)[1], z0 = Hw - .04, z1 = Hw + .03, w = [p.w, r.w, r.w, p.w], A_ = (o, z) => [p.o[0] + p.w[0] * o, p.o[1] + p.w[1] * o, z], B_ = (o, z) => [r.o[0] + r.w[0] * o, r.o[1] + r.w[1] * o, z], n = (k) => w.map((q_) => [q_[0] * k, q_[1] * k, 0]);
        fr.quad(A_(.01, z1), B_(.01, z1), B_(.2, z1), A_(.2, z1), [0, 0, 1], w); fr.quad(A_(.2, z0), B_(.2, z0), B_(.2, z1), A_(.2, z1), n(1), w); fr.quad(A_(.01, z0), B_(.01, z0), B_(.01, z1), A_(.01, z1), n(-1), w);
      });
      /* гирлянда фестонами под обручем */
      const c = max(6, round(per / 1.9)), sag = .34; let last = null;
      P.forEach((p) => { const t = (p.s / per * c) % 1, z = Hw - .1 - sag * 4 * t * (1 - t), a = [p.o[0] - p.w[0] * .12, p.o[1] - p.w[1] * .12, z]; if (last) lamp.m('wire').tube([last, a], .006, 3, p.w); last = a; });
      const k = round(per / .33); for (let j = 0; j < k; j++) { const p = P[floor(j / k * P.length)], t = (p.s / per * c) % 1; bulbs.push([p.o[0] - p.w[0] * .12, p.o[1] - p.w[1] * .12, Hw - .13 - sag * 4 * t * (1 - t), ...p.w]); }
      /* вход: деревянная рама и подвязанные занавески */
      const n = [-d.nx, d.ny], u = [-n[1], n[0]], o = [d.x - n[0] * .1, -d.y - n[1] * .1]; gate.m('wood', .3).bar(o, u, n, -q - .04, q + .04, -.04, .04, dh, dh + .08);
      [-1, 1].forEach((g) => gate.m('wood', .3).bar(o, u, n, g * q - .04, g * q + .04, -.04, .04, 0, dh).m('tent').tied(o, u, n, g * (q - .03), -g, dh, 1.1).m('gold').bar(o, u, n, g * (q - .08) - .065, g * (q - .08) + .065, -.035, .035, 1.085, 1.115));
    }
    /* перила террасы */
    h.edges.forEach((e) => {
      if (e.t !== 'rail') return; const fr = A[1].m('wood', .3), o = [e.x, -e.y], u = [e.ux, -e.uy], n = [-e.nx, e.ny], s = inE(e, d) ? along(e, d) : null;
      (s === null ? [[0, e.l]] : [[0, s - q], [s + q, e.l]]).forEach(([a, b]) => {
        const c = max(1, round((b - a) / 1.5)); for (let j = 0; j <= c; j++) { const x = a + j * (b - a) / c; fr.bar(o, u, n, x - .03, x + .03, .02, .08, 0, 1); }
        fr.bar(o, u, n, a - (a ? 0 : .07), b + (b < e.l ? 0 : .07), 0, .1, 1, 1.045); [.28, .52, .76].forEach((z) => fr.bar(o, u, n, a, b, .04, .058, z, z + .018));
      });
    });
    /* гирлянды в дальнем углу: от стены к стене. На террасе они висят на столбах вдоль перил */
    const cx = h.mir ? h.W : 0, k = h.mir ? -1 : 1, line = (a, b, sag, w) => { const l = hypot(b[0] - a[0], b[1] - a[1]), n = max(4, round(l / .36)), P = Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)]; }); lamp.m('wire').tube(P, .006, 3, w); P.slice(1, -1).forEach((p) => bulbs.push([p[0], p[1], p[2] - .035, ...(w || [0, 0])])); };
    let pinned = null;
    if (h.kind === 'deck') { const c = max(2, round(h.W / 3.4)); for (let i = 0; i <= c; i++) A[1].m('wood', .3).bar([i * h.W / c, .05], [1, 0], [0, 1], -.035, .035, -.035, .035, 0, 2.7); for (let i = 0; i < c; i++) line([i * h.W / c, .05, 2.66], [(i + 1) * h.W / c, .05, 2.66], .42); }
    else if (!soft) { const a = min(h.W * .42, 4.6), b = min(h.L * .55, 6); [.4, .7, 1].forEach((t) => line([cx + k * a * t, -.03, Hw - .16], [cx + k * .03, -b * t, Hw - .16], .16 + .4 * t)); pinned = [[0, 1], [-k, 0]]; }
    bulbs.forEach(([x, y, z, ...w]) => lamp.m('glow').ball(x, y, z, .026, 6, w, 1.2));
    return { A, B, gate, lamp, bulbs, pinned, Hw, th, soft, T, ahead: h.edges.some((e) => e.t !== 'rail' && inE(e, d) && !back(e)) };
  }

  /* ---------------- свет, камера, кадр ---------------- */
  const HEAD = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2DArrayShadow;`;
  /* ближние стены опускаются под пол, как только повернулись к зрителю спиной. Гирлянда на ткани шатра не опускается, а гаснет вместе с ней */
  const PLACE = `
  layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 aW; layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in float iZ;
  vec3 place() { vec3 p = aP * iB.xyz; return vec3(p.x * iA.z - p.y * iA.w + iA.x, p.x * iA.w + p.y * iA.z + iA.y, p.z + iZ); }`;
  const VSH = `${HEAD}${PLACE}
  uniform vec4 uM; uniform vec2 uS; uniform float uH;
  void main() { vec3 p = place(); gl_Position = vec4(((p.xy + p.z * uS) * uM.xy + uM.zw) * 2. - 1., 1. - 2. * p.z / uH, 1.); }`;
  const FSH = `${HEAD}
  void main() {}`;
  const VS = `${HEAD}${PLACE}
  uniform mat4 uVP; uniform vec4 uCam; uniform float uB, uR;
  out vec3 vP; out vec3 vN; out vec2 vL; out float vZ; flat out vec2 vM;
  void main() {
    vec3 p = place(), n = aN / iB.xyz; vP = p; vN = vec3(n.x * iA.z - n.y * iA.w, n.x * iA.w + n.y * iA.z, n.z); vL = aP.xy * iB.xy; vM = vec2(floor(aW.z) + floor(iB.w), fract(aW.z) + fract(iB.w)); vZ = 1.;
    if (dot(aW.xy, aW.xy) > 0.) { float s = smoothstep(-.04, uCam.w, dot(aW.xy, uCam.xy)); if (vM.x == ${MAT.wire}. || vM.x == ${MAT.glow}.) s = step(.02, s) * 2.; p.z -= s * uCam.z; vZ = p.z - uB; }
    if (uR > 0.) p.z = 2. * uB - p.z;
    gl_Position = uVP * vec4(p, 1.);
  }`;
  const IS = Object.entries(MAT).map(([k, i]) => `const int ${k.toUpperCase()} = ${i};`).join(' ');
  const FS = (cut) => `${HEAD}
  ${IS}
  in vec3 vP; in vec3 vN; in vec2 vL; in float vZ; flat in vec2 vM;
  uniform sampler2DArrayShadow uSun, uSky; uniform sampler2D uMir; layout(std140) uniform Lit { vec4 uL[${(NS + NK) * SUB}]; vec4 uM[${(NS + NK) * SUB}]; };
  uniform float uH, uB, uA, uW; uniform int uN, uF; uniform ivec2 uK; uniform vec3 uEye, uD, uSunC, uSkyC, uAmb; uniform vec4 uC[${MN}], uTx, uG, uV; uniform vec3 uE;
  out vec4 o;
  float hs(vec2 p) { vec3 q = fract(p.xyx * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float ns(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
  /* линия полушириной w на расстоянии d; тоньше точки экрана она бледнеет, а не рябит */
  float ln(float d, float w, float p) { float a = max(w, p * .5); return clamp((a - d) / p + .5, 0., 1.) * w / a; }
  float seam(vec2 g, vec2 s, float w, vec2 p) { return max(ln(min(g.x, s.x - g.x), w, p.x), ln(min(g.y, s.y - g.y), w, p.y)); }
  /* доска: s вдоль, g поперёк, w ширина, id своя у каждой */
  vec3 plank(vec3 A, float s, float g, float w, float id, float p) {
    float k = clamp(1.7 - p / w * 2., 0., 1.), q = clamp(1.6 - p * 60., 0., 1.);
    return A * (1. + k * (id - .5) * .2 + q * (ns(vec2(s * 2.4 + id * 91., g * 64. + id * 37.)) - .5) * .16) * mix(vec3(1.), vec3(1.04, 1., .94), k * fract(id * 7.3));
  }
  vec3 floorOf(vec3 A, vec2 p, vec2 x) {
    if (uF == 0) { float c = floor(p.x / .62), f = p.x - c * .62, s = mod(c, 2.) < 1. ? f : .62 - f, v = p.y + s * .8, b = floor(v / .14), g = v - b * .14, q = x.y + .8 * x.x; return plank(A, s * 1.28 + c, g, .14, hs(vec2(c, b)), q) * (1. - .34 * max(ln(min(g, .14 - g), .0021, q), ln(min(f, .62 - f), .0021, x.x))); }
    if (uF == 2) { float n = ns(p * .8) + .5 * ns(p * 2.1 + 7.) + .25 * ns(p * 5.7 + 3.) + .12 * ns(p * 23.); vec2 c = floor(p / 2.8); return A * (.86 + .15 * n + .03 * hs(c)) * (1. - .35 * seam(p - c * 2.8, vec2(2.8), .004, x)); }
    if (uF == 3) { vec2 c = floor(p / .6), g = p - c * .6; float n = ns(p * 1.7 + 9. * hs(c)) + .5 * ns(p * 4.3); return A * (.95 + .05 * n + .07 * hs(c)) * (1. - .3 * seam(g, vec2(.6), .0026, x)); }
    float w = uF == 4 ? .145 : .17, l = uF == 4 ? 3.2 : 2.1, c = floor(p.x / w), y = p.y + hs(vec2(c, 3.)) * l, b = floor(y / l);
    return plank(A, y, p.x - c * w, w, hs(vec2(c, b)), x.x) * (1. - (uF == 4 ? .72 : .5) * seam(vec2(p.x - c * w, y - b * l), vec2(w, l), uF == 4 ? .0045 : .0022, x));
  }
  void main() {
    ${cut ? 'if (vZ < 0.) discard;' : ''}
    int m = int(vM.x + .5); float t = vM.y, pz = fwidth(vP.z), R = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; vec2 px = max(abs(dFdx(vP.xy)) + abs(dFdy(vP.xy)), 1e-5);
    vec3 A = uC[m].rgb, V = normalize(uEye - vP), N = normalize(vN); float G = uC[m].a;
    if (m == GLOW) { o = vec4(pow(A, vec3(.4545)), 1.) * uA; return; }
    if (m != LEAF && dot(N, V) < -.25) N = -N;
    float nv = max(dot(N, V), 0.);
    if (m == GLASS) { float f = pow(1. - nv, 2.5), s = pow(max(dot(N, normalize(V + uD)), 0.), 90.), a = min(1., .07 + .5 * f + s); o = vec4(mix(vec3(.66, .7, .72), vec3(1.), min(1., s + .35 * step(.6, N.z))) * a, a); return; }
    /* за окном небо и размытая зелень */
    if (m == PANE) { float s = dot(vP.xy, vec2(-N.y, N.x)), z = vP.z - uB, n = ns(vec2(s, z) * 1.3 + 4.) + .5 * ns(vec2(s, z) * 3.1 + 9.), g = smoothstep(.45, -.5, z - 1.05 - (n - .75) * 1.5); o = vec4(pow(mix(vec3(.9, .955, 1.), mix(vec3(.5, .63, .38), vec3(.74, .82, .6), n * .7), g * .8), vec3(.4545)) + R, 1.); return; }
    /* rim: край основания за стеной. Тени стульев до него не доходят, иначе он кажется пунктиром */
    int k = uN * (((int(gl_FragCoord.x) + int(uV.z)) & 1) + 2 * ((int(gl_FragCoord.y) + int(uV.w)) & 1));
    float sun = 0., sky = 0., tr = m == TENT ? .75 : m == LEAF ? .5 : 0.; vec3 P = vP + N * uTx.x; float z = 1. - (P.z + uTx.z) / uH;
    if (m != GROUND) for (int j = k * ${NS}, e = j + ${NS}; j < e; j += uK.x) { vec4 l = uL[j], q = uM[j]; float c = dot(N, l.xyz); c = c > 0. ? c : -tr * c; if (c > 0.) sun += c * l.w * (m == RIM ? 1. : texture(uSun, vec4((P.xy - P.z * l.xy / l.z) * q.xy + q.zw, float(j), z))); }
    P = vP + N * uTx.y; z = 1. - (P.z + uTx.w) / uH;
    for (int j = k * ${NK}, e = j + ${NK}; j < e; j += uK.y) { vec4 l = uL[j + ${NS * SUB}], q = uM[j + ${NS * SUB}]; float c = dot(N, l.xyz); if (c > 0.) sky += c * l.w * texture(uSky, vec4((P.xy - P.z * l.xy / l.z) * q.xy + q.zw, float(j), z)); }
    sun *= float(uK.x); sky *= float(uK.y);
    if (m == GROUND) { vec2 b = min(gl_FragCoord.xy, uV.xy - gl_FragCoord.xy) / uV.y; float f = smoothstep(uG.w, uG.w * .4, length(vL)) * smoothstep(0., .1, min(b.x, b.y)), a = (1. - min(sky, 1.)) * uG.z * f; o = vec4(0., 0., 0., a > 1e-4 ? a + R : 0.); return; }
    if (m == FLOOR) A = floorOf(A, vP.xy, px);
    else if (m == DANCE) { vec2 g = vL / uG.x + uG.y, c = floor(g), w = px / uG.x; if (N.z > .5) { A *= (1. - .14 * mod(c.x + c.y, 2.)) * (1. - .14 * seam(g - c, vec2(1.), .003 / uG.x, w)); vec2 q = uE.xy - abs(vL); float e = uE.z > 0. ? uE.z - length(vL) : min(q.x, q.y); A = mix(uC[GOLD].rgb, A, smoothstep(-.5, .5, (e - .04) / max(px.x, px.y))); } else A = uC[GOLD].rgb; }
    else if (m == BRICK && t < .1 && abs(N.z) < .5) { float s = dot(vP.xy, vec2(-N.y, N.x)), y = (vP.z - uB) / .078, r = floor(y), x = s / .25 + .5 * mod(r, 2.), c = floor(x), i = hs(vec2(c, r)); A *= (.93 + .12 * i) * (1. - .2 * seam(vec2((x - c) * .25, (y - r) * .078), vec2(.25, .078), .005, vec2(fwidth(s), pz))); }
    else if (m == BOARD && t < .1 && abs(N.z) < .5) { float s = dot(vP.xy, vec2(-N.y, N.x)), c = floor(s / .17); A = plank(A, vP.z, s - c * .17, .17, hs(vec2(c, 5.)), fwidth(s)); A *= 1. - .45 * ln(min(s - c * .17, c * .17 + .17 - s), .003, fwidth(s)); }
    else if (m == LEAF) A *= mix(vec3(.62, .66, .66), vec3(1.75, 1.6, 1.35), t);
    else if (m == PETAL) A = mix(vec3(.8, .68, .53), A, smoothstep(0., .6, t));
    else A *= 1. + .35 * t;
    /* свет, отражённый от пола: стенам и низу достаётся больше, в углах меньше, теневой стороне чуть добавлено */
    float ao = min(1., sky * (2.1 - 1.1 * N.z)); vec3 c = A * (uSunC * sun + uSkyC * sky + uAmb * (1. - .62 * N.z + .3 * max(0., -dot(N.xy, normalize(uD.xy)))) * (.3 + .7 * ao));
    if (G > 0.) {
      vec3 E = reflect(-V, N); E = mix(vec3(.5, .41, .32), vec3(1.), smoothstep(-.3, .4, E.z)) * (.25 + .75 * ao); float e = exp2(3. + 6. * G), s = min(1., sun / max(dot(N, uD), .15)) * pow(max(dot(N, normalize(V + uD)), 0.), e) * (e + 8.) * .03;
      if (m == GOLD) c = A * (E * .85 + uSunC * s * .5 + .08);
      else { float f = G * (.05 + .75 * pow(1. - nv, 5.)); c = c * (1. - f) + E * f + uSunC * s * G * .4; }
      if (uW > 0. && N.z > .9 && (m == FLOOR || m == DANCE)) { vec2 u = gl_FragCoord.xy / uV.xy, d = 3. / uV.xy; vec4 r = (textureLod(uMir, u, 2.) * 2. + textureLod(uMir, u + d * vec2(1., .6), 2.5) + textureLod(uMir, u - d * vec2(1., .6), 2.5) + textureLod(uMir, u + d * vec2(-.6, 1.), 2.5) + textureLod(uMir, u - d * vec2(-.6, 1.), 2.5)) / 6.; float f = uW * G * (.35 + 2.4 * pow(1. - nv, 2.)); c = mix(c, r.rgb * r.rgb / max(r.a, .01), f * r.a); }
    }
    c = mix(c, .74 + .26 * (1. - exp(-(c - .74) / .26)), step(.74, c)); c = pow(c, vec3(1. / 2.2));
    o = vec4(c + R, 1.) * uA;
  }`;
  /* среднее прежних кадров поверх нового */
  const VM_ = `${HEAD}
  void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
  const FM_ = `${HEAD}
  uniform highp sampler2D uT; out vec4 o;
  void main() { o = texelFetch(uT, ivec2(gl_FragCoord.xy), 0); }`;
  /* отметка на полу: место, куда встанет вещь, и обводка под курсором */
  const VD_ = `${HEAD}
  uniform mat4 uVP; uniform vec4 uO; uniform float uZ; out vec2 vL;
  void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vL = q * (uO.zw + .25); gl_Position = uVP * vec4(uO.xy + vL, uZ, 1.); }`;
  const FD_ = `${HEAD}
  uniform vec4 uO; uniform vec4 uK; in vec2 vL; out vec4 o;
  void main() { vec2 q = abs(vL) - uO.zw + uK.x; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uK.x, w = fwidth(d), l = uK.y * w, a = max(uK.z * (1. - smoothstep(-w, w, d)), uK.w * (1. - smoothstep(l - w * .5, l + w * .5, abs(d + l)))); o = vec4(vec3(.066, .066, .086) * a, a); }`;
  /* тёплый ореол вокруг свечи и лампочки */
  const VG_ = `${HEAD}
  layout(location=0) in vec4 iP; layout(location=1) in vec3 iW; uniform mat4 uVP; uniform vec4 uCam; uniform vec3 uEye; uniform vec2 uS; uniform float uA; out vec3 vQ;
  void main() { vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float k = dot(iW.xy, iW.xy) > 0. ? step(.02, smoothstep(-.04, uCam.w, dot(iW.xy, uCam.xy))) : 0.; vQ = vec3(q, (1. - k) * (iW.z > 0. ? uA : 1.)); gl_Position = uVP * vec4(iP.xyz + normalize(uEye - iP.xyz) * iP.w, 1.); gl_Position.xy += q * iP.w * uS; }`;
  const FG_ = `${HEAD}
  in vec3 vQ; out vec4 o;
  void main() { float r = max(0., 1. - length(vQ.xy)), a = (.5 * r * r * r + .3 * r * r * r * r * r * r) * vQ.z; o = vec4(vec3(1., .79, .45) * a, a * .93); }`;
  const JIT = [[-.125, -.375, 0, 0], [.375, -.125, 1, 1], [-.375, .125, 1, 0], [.125, .375, 0, 1]];
  const LOOK = { sun: [.66, .605, .51], sky: [.33, .35, .365], amb: [.62, .585, .54], gnd: .26 };

  function volume(cv) {
    const gl = cv.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'high-performance' }); if (!gl) return null;
    /* без видеокарты кадр считает процессор: рисуем проще и один раз */
    const dbg = gl.getExtension('WEBGL_debug_renderer_info'), crude = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), LAST = crude ? 1 : JIT.length;
    const sh = (t, x) => { const q = gl.createShader(t); gl.shaderSource(q, x); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q) || 'shader'); return q; };
    const prog = (v, f) => { const p = gl.createProgram(), u = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link'); for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name; u[k.replace('[0]', '')] = gl.getUniformLocation(p, k); } return { p, u }; };
    const PS = prog(VSH, FSH), PM = prog(VS, FS(true)), PI_ = prog(VS, FS(false)), PA = prog(VM_, FM_), PD_ = prog(VD_, FD_), PG = prog(VG_, FG_), VA = gl.createVertexArray(), SUM = gl.createTexture(), SZ = [512, innerWidth < 760 ? 128 : 256];
    const tex = (n, size) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT16, size, size, n); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v)); return t; };
    const TX = [tex(NS * SUB, SZ[0]), tex(NK * SUB, SZ[1])], fb = gl.createFramebuffer(), ub = gl.createBuffer(); [PM, PI_].forEach((P) => gl.uniformBlockBinding(P.p, gl.getUniformBlockIndex(P.p, 'Lit'), 0));
    const attr = (o, b, size, L) => { gl.bindVertexArray(o.vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); L.forEach(([k, n, x, div]) => { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, n, gl.FLOAT, false, size * 4, x * 4); if (div) gl.vertexAttribDivisor(k, 1); }); };
    const up = (m) => { const o = { vao: gl.createVertexArray(), b: gl.createBuffer(), i: gl.createBuffer(), c: m.d.length / VF, n: 0 }; attr(o, o.b, VF, [[0, 3, 0], [1, 3, 3], [2, 3, 6]]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(m.d), gl.STATIC_DRAW); attr(o, o.i, 9, [[3, 4, 0, 1], [4, 4, 4, 1], [5, 1, 8, 1]]); return o; };
    const put = (o, L) => { o.n = L.length / 9; gl.bindBuffer(gl.ARRAY_BUFFER, o.i); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(L), gl.DYNAMIC_DRAW); };
    const drop = (o) => { gl.deleteVertexArray(o.vao); gl.deleteBuffer(o.b); gl.deleteBuffer(o.i); };
    const geo = {}, G = (k, f = GEO[k]) => geo[k] || (geo[k] = up(f())), ID = (m = 0, z = BASE, x = 0, y = 0, a = 0, sx = 1, sy = 1, sz = 1) => [x, y, cos(a), sin(a), sx, sy, sz, m, z];
    const NL = (NS + NK) * SUB, lit = { D: new Float32Array(8 * NL), H: 4 }; lit.L = lit.D.subarray(0, 4 * NL); lit.M = lit.D.subarray(4 * NL);
    const halo = { vao: gl.createVertexArray(), b: gl.createBuffer(), n: 0 }; attr(halo, halo.b, 7, [[0, 4, 0, 1], [1, 3, 4, 1]]);
    let room = null, R0 = null, hall = null, items = [], sets = 0, dead = false;
    const cam = { az: .52, el: .62, z: 1, px: 0, py: 0 };

    /* направления света: солнце светит в окна, на полу от них светлые пятна. Где окон мало или их нет, оно с открытой стороны.
       Чётные лучи тесным пучком, с ними рисуются стены, и переплёт на полу виден; нечётные шире, от них тени вещей мягкие */
    function lights(h, Hw) {
      const e = 50 * PI / 180, f = 26 * PI / 180, k = (h.mir ? 1 : -1) * (/deck|barn/.test(h.kind) ? -1 : 1), D = lit.S = [k * cos(e) * cos(f), -cos(e) * sin(f), sin(e)], a = nrm(cross(D, [0, 0, 1])), b = cross(D, a), A = [], K = [];
      for (let q = 0; q < SUB; q++) {
        for (let i = 0; i < NS; i++) { const r = sqrt((i + (q + .5) / SUB) / NS) * (i % 2 ? .056 : .022), t = i * 2.39996 + q * 1.1; A.push([...nrm([0, 1, 2].map((j) => D[j] + a[j] * cos(t) * r + b[j] * sin(t) * r)), 1]); }
        for (let i = 0; i < NK; i++) { const z = .22 + .78 * (i + (q + .5) / SUB) / NK, r = sqrt(1 - z * z), t = i * 2.39996 + q * .6; K.push([cos(t) * r, sin(t) * r, z, .4 + .6 * z]); }
      }
      [A, K].forEach((X) => { const n = X.length / SUB; for (let q = 0; q < SUB; q++) { const P = X.slice(q * n, q * n + n), S = P.reduce((s, d) => s + d[2] * d[3], 0); P.forEach((d) => { d[3] /= S; }); } });
      const m = .6, x0 = -m, x1 = h.W + m, y0 = -h.L - m, y1 = m; lit.H = Hw + BASE + .6;
      [...A, ...K].forEach((d, i) => { const sx = -d[0] / d[2], sy = -d[1] / d[2], X0 = x0 + min(0, sx * lit.H), X1 = x1 + max(0, sx * lit.H), Y0 = y0 + min(0, sy * lit.H), Y1 = y1 + max(0, sy * lit.H), q = 2 / SZ[i < A.length ? 0 : 1], kx = (1 - 2 * q) / (X1 - X0), ky = (1 - 2 * q) / (Y1 - Y0); lit.L.set(d, i * 4); lit.M.set([kx, ky, q - X0 * kx, q - Y0 * ky], i * 4); });
      gl.bindBuffer(gl.UNIFORM_BUFFER, ub); gl.bufferData(gl.UNIFORM_BUFFER, lit.D, gl.STATIC_DRAW);
      lit.tx = [0, 1].map((i) => max(...Array.from({ length: (i ? NK : NS) * SUB }, (_, j) => 1 / lit.M[(j + (i ? NS * SUB : 0)) * 4] / SZ[i])));
    }
    /* зал: коробка меняется редко, столы при каждом сдвиге */
    function set(h, mv) {
      const key = JSON.stringify([h.kind, h.poly, h.door]); hall = h;
      if (!room || room.key !== key) {
        if (room) room.all.forEach(drop); R0 = roomMesh(h); const all_ = [], box = (m, ...v) => { const o = up(m); put(o, ID(...v)); all_.push(o); return o; };
        room = { key, all: all_, A: R0.A.map((m) => box(m)), B: R0.B.map((m) => box(m)), gate: box(R0.gate), lamp: box(R0.lamp), base: box(Mesh().slab(grow(h.poly.map(Y), R0.soft ? .5 : R0.th + .06), 0, BASE - .012), MAT.rim, 0), floor: box(Mesh().slab(h.poly.map(Y), BASE - .02, BASE), MAT.floor, 0), ground: box(Mesh().quad([-90, -90, 0], [90, -90, 0], [90, 90, 0], [-90, 90, 0], [0, 0, 1]), MAT.ground, 0, h.W / 2, -h.L / 2) };
        lights(h, R0.Hw);
      }
      const M = new Map(), fire = [], add = (k, f, v) => { if (!M.has(k)) M.set(k, { f, L: [] }); M.get(k).L.push(...v); }, on = (k, ...v) => add(k, GEO[k], ID(...v));
      const local = (t) => { const th = t.th == null ? spinOf(h, t) : t.th, c = cos(th), q = sin(th); return [th, BASE + (t.z || 0), (x, y) => [t.x + x * c - y * q, -(t.y + x * q + y * c)]]; };
      all(h).forEach((t) => {
        const pair = t.k === 'p', w = pair ? t.w : t.k === 'l' ? lenOf(t.n) : 0, d = pair ? PD : DEP, S = seats({ ...t, a: 0, f: 0 }), [th, z, at] = local(t), c0 = at(0, 0), a0 = seed(t.id) % 628 / 100;
        S.forEach(([x, y, r], i) => { const p = at(x, y); on('chair', (i * 7 % 5) * .08, z, ...p, -r - th); on('chairS', 0, z, ...p, -r - th); });
        const posy = (z_) => { on('posy', 0, z_, ...c0, a0); on('posyS', 0, z_, ...c0); CANDLE.forEach(([x, y, q]) => fire.push(c0[0] + x * cos(a0) - y * sin(a0), c0[1] + x * sin(a0) + y * cos(a0), z_ + .776 + q, .17, 0, 0, 0)); };
        if (t.k === 'h') { on('high', 0, z, ...c0); on('unitS', 0, z, ...c0, 0, .37, .37, 1.1); posy(z + .35); return; }
        if (t.k === 'r') { const r = rOf(t.n); on('round', 0, z, ...c0, 0, r, r, 1); on('unitS', 0, z, ...c0, 0, r, r, .75); posy(z); }
        else {
          const k = `${round(w * 100)}:${pair ? 1 : 0}`, y = pair ? PD / 2 - .12 : 0; add(`long${k}`, () => GEO.long(w, d), ID(0, z, ...c0, -th)); add(`run${k}`, () => GEO.run(w, pair), ID(0, z, ...c0, -th)); add(`run${k}S`, () => GEO.runS(w, pair), ID(0, z, ...c0, -th)); on('cubeS', 0, z, ...c0, -th, w, d, .75);
          RUN(w, pair).forEach(([x, dy, q]) => fire.push(...at(x, y - dy * (pair ? -1.6 : 1)), z + .776 + q, .17, 0, 0, 0));
        }
        const e = t.k === 'r' ? rOf(t.n) - .2 : d / 2 - .19; S.forEach(([x, y, r]) => { const l = t.k === 'r' ? e / hypot(x, y) : 0, p = l ? at(x * l, y * l) : at(x, Math.sign(y) * e); on('cover', 0, z, ...p, -r - th); on('glass', 0, z, ...p, -r - th); });
        if (pair && P().wed) { const p = at(0, -(PD / 2 + CH - .02)); on('ring', 0, z, ...p, -th); on('ringS', 0, z, ...p, -th); }
      });
      const D = h.dance, c = h.stage, sh_ = .3, zd = BASE + (D.z || 0); if (D.r) on('unit', MAT.dance, zd, D.x, -D.y, 0, D.r, D.r, .02); else on('cube', MAT.dance, zd, D.x, -D.y, 0, D.hx * 2, D.hy * 2, .02);
      /* сцена смотрит в зал */
      const [sa, z0, sat] = local(c), sw = c.r ? c.r * 1.7 : max(c.hx, c.hy) * 2, sd = c.r ? c.r * 1.2 : min(c.hx, c.hy) * 2, z = z0 + sh_;
      const on2 = (k, x, y) => on(k, 0, z, ...sat(x, -y), -sa);
      if (c.r) on('unit', MAT.frame, z0, c.x, -c.y, 0, c.r, c.r, sh_); else on('cube', MAT.frame, z0, c.x, -c.y, -sa, sw, sd, sh_);
      on2('desk', 0, sd * .12); on2('speaker', -sw / 2 + .3, -sd / 2 + .34); on2('speaker', sw / 2 - .3, -sd / 2 + .34); on2('mic', sw * .2, -sd / 2 + .3);
      items = [...M].map(([k, v]) => { const o = G(k, v.f); put(o, v.L); return { k, o }; });
      const F = [...fire, ...R0.bulbs.flatMap(([x, y, q, ...w_]) => [x, y, q + BASE, .24, ...w_, 1])]; halo.n = F.length / 7; gl.bindBuffer(gl.ARRAY_BUFFER, halo.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(F), gl.DYNAMIC_DRAW);
      sets = 0; ask(mv);
    }
    /* в карты теней идут простые тела (имя на S), в кадр подробные; эти годятся и туда и туда */
    const BOTH = { unit: 1, cube: 1, desk: 1, speaker: 1, mic: 1 }, forShade = (i) => BOTH[i.k] || /S$/.test(i.k);
    const run = (o) => { if (!o.n) return; gl.bindVertexArray(o.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, o.c, o.n); };
    function shadows(n) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.useProgram(PS.p); gl.uniform1f(PS.u.uH, lit.H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      const I = [room.base, ...(R0.ahead ? [room.gate] : []), ...items.filter(forShade).map((i) => i.o)];
      /* стены закрывают солнце вполсилы, в половине карт: тень от них лёгкая, пятна окон мягкие */
      const L = (t, i) => (t ? [room.A[0], ...I] : R0.soft || i % 2 ? I : [room.A[0], room.A[1], ...I]);
      [[NS, 0], [NK, NS * SUB]].forEach(([c, o], t) => { gl.viewport(0, 0, SZ[t], SZ[t]); for (let i = sets * c; i < n * c; i++) { const j = (o + i) * 4; gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, TX[t], 0, i); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniform4fv(PS.u.uM, lit.M.subarray(j, j + 4)); gl.uniform2f(PS.u.uS, -lit.L[j] / lit.L[j + 2], -lit.L[j + 1] / lit.L[j + 2]); L(t, i).forEach(run); } });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); sets = n;
    }

    /* камера: зал всегда целиком в кадре, приближение только поверх этого, поэтому под пол и сквозь стены не попасть */
    function matrix(W, H_, pad, jx, jy) {
      const { az, el, z } = cam, ce = cos(el), D = [sin(az) * ce, -cos(az) * ce, sin(el)], f = D.map((v) => -v), r = [cos(az), sin(az), 0], u = cross(r, f), C = [hall.W / 2, -hall.L / 2, BASE + .4], ty_ = Math.tan(FOV / 2), tx = ty_ * W / H_, low = R0.soft ? 0 : .05;
      const sm = (v) => { const t = clamp((v + .04) / (R0.soft ? .2 : .34), 0, 1); return t * t * (3 - 2 * t); }, Q = [], O = R0.soft ? .5 : R0.th + .06;
      hall.edges.forEach((e) => { const n = [-e.nx, e.ny], top = e.t === 'rail' ? 1.05 : low + (R0.Hw + (R0.soft ? .3 : 0) - low) * (1 - sm(n[0] * sin(az) - n[1] * cos(az))); [0, e.l].forEach((s) => [0, BASE + top].forEach((h) => { const p = [e.x + e.ux * s + n[0] * O - C[0], -(e.y + e.uy * s) + n[1] * O - C[1], h - C[2]]; Q.push([r, u, f].map((v) => v[0] * p[0] + v[1] * p[1] + v[2] * p[2])); })); });
      const box = (d) => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; Q.forEach(([x, y, q]) => { const X_ = x / (d + q) / tx, Y_ = y / (d + q) / ty_; x0 = min(x0, X_); x1 = max(x1, X_); y0 = min(y0, Y_); y1 = max(y1, Y_); }); return [x0, x1, y0, y1]; };
      const mx = 2 - 2 * (pad[1] + pad[3]) / W, my = 2 - 2 * (pad[0] + pad[2]) / H_; let lo = 1 + max(...Q.map((q) => -q[2])), hi = 600;
      for (let i = 0; i < 34; i++) { const d = (lo + hi) / 2, b = box(d); if (b[1] - b[0] > mx || b[3] - b[2] > my) lo = d; else hi = d; }
      const d = hi, b = box(d), ox = (pad[3] - pad[1]) / W - (b[0] + b[1]) / 2, oy = (pad[2] - pad[0]) / H_ - (b[2] + b[3]) / 2, eye = C.map((c, i) => c + D[i] * d), n = max(.5, d - hypot(hall.W, hall.L)), F = d + 160;
      const V = [r, u, f].map((v) => [...v, -(v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2])]), A = (F + n) / (F - n), B = -2 * F * n / (F - n), SX = z / tx, SY = z / ty_, OX = ox * z + cam.px + jx, OY = oy * z + cam.py + jy, m = new Float32Array(16);
      for (let i = 0; i < 4; i++) { m[i * 4] = V[0][i] * SX + V[2][i] * OX; m[i * 4 + 1] = V[1][i] * SY + V[2][i] * OY; m[i * 4 + 2] = V[2][i] * A + (i === 3 ? B : 0); m[i * 4 + 3] = V[2][i]; }
      return { m, eye, r, u, f, SX, SY, OX, OY };
    }
    /* точка зала на экране и луч из точки экрана в зал */
    let eyeK = '', eyeM = null; const lens = () => { const k = [cam.az, cam.el, cam.z, cam.px, cam.py, w, h_, room && room.key, ...pad].join(); if (k !== eyeK) { eyeK = k; eyeM = matrix(w, h_, pad, 0, 0); } return eyeM; };
    const proj = (x, y, z) => { const { eye, r, u, f, SX, SY, OX, OY } = lens(), v = [x - eye[0], -y - eye[1], z - eye[2]], d = (a) => a[0] * v[0] + a[1] * v[1] + a[2] * v[2], q = d(f); return [(d(r) / q * SX + OX + 1) / 2 * w, (1 - d(u) / q * SY - OY) / 2 * h_, q]; };
    const ray = (x, y) => { const { eye, r, u, f, SX, SY, OX, OY } = lens(), a = (2 * x / w - 1 - OX) / SX, b = (1 - 2 * y / h_ - OY) / SY; return { o: eye, d: [0, 1, 2].map((i) => f[i] + r[i] * a + u[i] * b) }; };
    let w = 1, h_ = 1, pad = [24, 24, 24, 24], sumW = 0, sumH = 0, marks_ = [], before = null, after = null;
    /* зал, отражённый в полу: вдвое мельче кадра и упрощённый свет, пол всё равно размывает */
    const mir = { t: gl.createTexture(), z: gl.createRenderbuffer(), f: gl.createFramebuffer(), w: 0, h: 0 };
    function mirror(W, H) {
      if (mir.w !== W || mir.h !== H) {
        mir.w = W; mir.h = H; gl.bindTexture(gl.TEXTURE_2D, mir.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
        gl.bindRenderbuffer(gl.RENDERBUFFER, mir.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, mir.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mir.t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, mir.z);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, mir.f);
    }
    /* i: который по счёту кадр в покое, он ложится поверх среднего из прежних */
    function draw(q = 1, n = SUB, i = 0) {
      if (!hall || dead) return; if (sets < n) shadows(n);
      const r = min(devicePixelRatio || 1, crude ? 1 : 2) * q, W = max(1, round(w * r)), H = max(1, round(h_ * r)), J = JIT[i]; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const { m, eye, SX, SY } = matrix(w, h_, pad, 2 * J[0] / W, 2 * J[1] / H), tx = lit.tx, side = [sin(cam.az), -cos(cam.az)], cam4 = [...side, R0.soft ? R0.Hw + .5 : R0.Hw - .05, R0.soft ? .16 : .3], see = (R0.pinned || []).reduce((s, a) => { const k = clamp((a[0] * side[0] + a[1] * side[1] + .04) / (cam4[3] + .04), 0, 1); return s * (1 - k * k * (3 - 2 * k)); }, 1);
      const D = hall.dance, s = (D.r || D.hx) * 2, k = max(3, round(s / 1.1)), C = Object.values(TONE).flat(); C.splice(MAT.floor * 4, 4, ...R0.T.c);
      const use = ({ p, u: U }, back) => {
        gl.useProgram(p); gl.uniform1i(U.uSun, 0); gl.uniform1i(U.uSky, 1); gl.uniform1i(U.uMir, 3); gl.uniform1i(U.uN, sets === SUB ? 1 : 0); gl.uniform1i(U.uF, R0.T.f); gl.uniform2i(U.uK, ...(back ? [4, 6] : crude ? [2, 3] : [1, 1])); gl.uniform1f(U.uR, back ? 1 : 0); gl.uniform1f(U.uW, back || crude ? 0 : 1); gl.uniform1f(U.uA, 1);
        gl.uniformMatrix4fv(U.uVP, false, m); gl.uniform4f(U.uCam, ...cam4); gl.uniform1f(U.uB, BASE); gl.uniform4f(U.uV, W, H, J[2], J[3]); gl.uniform1f(U.uH, lit.H); gl.uniform3f(U.uEye, ...eye); gl.uniform3f(U.uD, ...lit.S);
        gl.uniform4fv(U.uC, C); gl.uniform3f(U.uSunC, ...LOOK.sun); gl.uniform3f(U.uSkyC, ...LOOK.sky); gl.uniform3f(U.uAmb, ...LOOK.amb); gl.uniform4f(U.uTx, tx[0] * 1.3, tx[1] * 1.1, tx[0] * .8, tx[1] * .8); gl.uniform4f(U.uG, s / k, k % 2 ? 0 : .5, LOOK.gnd, hypot(hall.W, hall.L) * .95); gl.uniform3f(U.uE, D.hx || 0, D.hy || 0, D.r || 0);
      };
      const things_ = items.filter((i) => i.k !== 'glass' && !/S$/.test(i.k)).map((i) => i.o), walls = [...room.A, ...room.B], clean = () => { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); };
      gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ub); TX.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); }); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
      if (!crude) { mirror(max(1, W >> 1), max(1, H >> 1)); gl.viewport(0, 0, mir.w, mir.h); clean(); use(PI_, true); [...things_, room.gate].forEach(run); use(PM, true); walls.forEach(run); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, mir.t); gl.generateMipmap(gl.TEXTURE_2D); }
      gl.viewport(0, 0, W, H); clean(); use(PM); walls.forEach(run); use(PI_); [...things_, room.gate, room.base, room.floor].forEach(run);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (see > .01) { gl.useProgram(PM.p); gl.uniform1f(PM.u.uA, see); run(room.lamp); gl.useProgram(PI_.p); }
      gl.depthMask(false); run(room.ground); const cup = items.find((i) => i.k === 'glass'); if (cup) run(cup.o);
      if (halo.n) { gl.useProgram(PG.p); const U = PG.u; gl.uniformMatrix4fv(U.uVP, false, m); gl.uniform4f(U.uCam, ...cam4); gl.uniform3f(U.uEye, ...eye); gl.uniform2f(U.uS, SX, SY); gl.uniform1f(U.uA, see); gl.bindVertexArray(halo.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, halo.n); }
      if (marks_.length) { gl.useProgram(PD_.p); gl.uniformMatrix4fv(PD_.u.uVP, false, m); gl.bindVertexArray(VA); marks_.forEach((k) => { const R = k.f.r, a = R || k.f.hx, b_ = R || k.f.hy; gl.uniform4f(PD_.u.uO, k.x, -k.y, a, b_); gl.uniform1f(PD_.u.uZ, BASE + .035); gl.uniform4f(PD_.u.uK, R || .22, k.on ? 1.6 * r : 1.1 * r, k.on ? .08 : 0, k.on ? .85 : .5); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); }
      gl.depthMask(true);
      if (i) { gl.useProgram(PA.p); gl.disable(gl.DEPTH_TEST); gl.blendColor(0, 0, 0, i / (i + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, SUM); gl.uniform1i(PA.u.uT, 2); gl.bindVertexArray(VA); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.bindVertexArray(null); if (q < 1 || n < SUB || i === LAST - 1) return;
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, SUM); if (sumW !== W || sumH !== H) { sumW = W; sumH = H; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); } gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H);
    }
    /* новый кадр ставим, когда готов прежний. Слабый компьютер в движении рисует грубее, а как только всё остановилось, полностью */
    let raf = 0, rest = 0, mv = false, sync = null, wish = 0, late = 0, slow = 0, easy = 1, step = 0, fl = 0, weak = false;
    const go = () => { if (!raf) { wish = performance.now(); raf = requestAnimationFrame(tick); } };
    const tick = () => {
      const now = performance.now(); raf = 0; if (dead || !hall) return;
      if (sync) { if (gl.clientWaitSync(sync, 0, 0) === gl.TIMEOUT_EXPIRED) { late = late || now; go(); return; } gl.deleteSync(sync); sync = null; }
      if (before) before(now);
      slow = now - (late || wish) > 34 ? slow + 1 : 0; late = 0; if (mv && slow > 1) { easy = max(.35, easy * .75); if (slow > 7 && easy === .35) weak = true; }
      if (mv) { draw(easy, max(1, sets)); step = 0; } else { draw(1, SUB, step); if (++step < LAST) go(); } sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); if (after && step < 2) after();
    };
    const ask = (m) => { if (dead) return; if (m) { if (!mv) { mv = true; slow = 0; easy = min(1, easy * 1.2); } clearTimeout(rest); rest = setTimeout(() => { mv = false; step = 0; go(); }, 140); } else step = 0; go(); };
    const still = () => { cancelAnimationFrame(fl); fl = 0; };
    /* облёт к виду to за ms; без времени сразу */
    const fly = (to, ms) => {
      still(); if (!ms) { Object.assign(cam, to); ask(); return; } const from = { ...cam }; let s0 = 0;
      const f = (t) => { s0 = s0 || t; const k = clamp((t - s0) / ms, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2; Object.keys(to).forEach((i) => { cam[i] = from[i] + (to[i] - from[i]) * e; }); ask(true); fl = k < 1 ? requestAnimationFrame(f) : 0; }; fl = requestAnimationFrame(f);
    };
    return { set, cam, still, fly, proj, ray, mark(L) { marks_ = L; ask(); }, on(f, g) { before = f; after = g; }, weak: () => weak, move: () => ask(true), home: () => { const t = clamp((h_ / w - .9) / .4, 0, 1); return { az: (hall.mir ? -1 : 1) * (.78 - .42 * t), el: .5 + .45 * t, z: 1, px: 0, py: 0 }; }, size(a, b, p) { w = a; h_ = b; if (p) pad = p; ask(); }, free() { dead = true; still(); clearTimeout(rest); cancelAnimationFrame(raf); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } };
  }

  /* ================= страница ================= */
  const mqWide = matchMedia('(min-width: 1100px)'), byHover = matchMedia('(hover: hover)'), PAD = 5;
  let H = null, I = null, K = 1, on = false, SPIN = false, SEL = null, HV = null, DR = null, VOL = null, POS = new Map(), gl2 = null, seen = false, falls = 0, wasWide = false, wrapBy = null;
  (EV.resets = EV.resets || []).push(() => { SEL = HV = DR = null; SPIN = false; POS = new Map(); });

  /* о каком зале речь: площадка из сметы, гости и еда из брифа */
  const info = () => { const v = EV.ven(), mine = !v || v.id === 'mine', stand = !EV.food().sit; return { v, mine, stand, G: max(2, S.brief.guests || 0), id: mine ? 'mine' : v.id, key: (mine ? 'mine' : v.id) + (stand ? '~f' : '') }; };
  const saved = () => (S.hall || {})[I.key] || {};
  const put = (x) => { S.hall = { ...S.hall, [I.key]: x }; };
  const make = (G, ext) => build(kindOf(I.v), G, I.mine ? G * 1.4 : I.v.cap, I.stand, I.id, ext);
  const r2 = (v) => round(v * 100) / 100;
  /* z: что двигали, кроме столов: танцпол, ведущий, вход, разворот стола пары. В старых записях этого нет, тогда всё на своих местах */
  const zOf = () => { const m = H.mv || {}, { dance: d, stage: s, door: e } = H, z = { ...(m.d ? { d: [r2(d.x), r2(d.y)] } : {}), ...(m.s ? { s: [r2(s.x), r2(s.y), s.o] } : {}), ...(m.e ? { e: [r2(e.x), r2(e.y)] } : {}), ...(m.p ? { p: sideOf(H.pair) } : {}) }; return Object.keys(z).length ? z : null; };
  const turnS = (h, o) => { const s = h.stage; if (!s.r && (o - s.o) % 2) [s.hx, s.hy] = [s.hy, s.hx]; s.o = o; };
  /* пока ничего не трогали, схема каждый раз считается под гостей, после первой правки живёт сама */
  function load() {
    I = info(); const s = saved(), z = s.z || {}; H = make(s.t ? s.g : I.G, s.x || 0); H.mv = {}; if (!s.t) return;
    H.tables = s.t.map((t) => ({ ...t })); [H.pair.x, H.pair.y] = s.p; H.mv = Object.fromEntries(Object.keys(z).map((k) => [k, 1]));
    if (z.d) [H.dance.x, H.dance.y] = z.d; if (z.s) { turnS(H, z.s[2]); [H.stage.x, H.stage.y] = z.s; } if (z.e) doorTo(H, doorsBy(H, ...z.e)[0][1]);
    face(H); if (z.p != null) { H.pair.a = z.p % 2; H.pair.f = z.p > 1; }
  }
  const save = () => { const { z: old, ...s } = saved(), z = zOf(); put({ ...s, g: s.t ? s.g : I.G, x: H.ext, t: H.tables.map((t) => ({ ...t, x: r2(t.x), y: r2(t.y) })), p: [r2(H.pair.x), r2(H.pair.y)], ...(z ? { z } : {}) }); EV.persist(); };
  /* всё, что можно двигать */
  const things = () => [...all(H), H.dance, H.stage, H.door], byId = (id) => things().find((t) => t.id === id), isT = (t) => /[rlh]/.test(t.k);
  const seatsN = () => H.tables.reduce((s, t) => s + t.n, 2);
  const nameOf = (t) => ({ d: 'Танцпол', s: 'Ведущий и музыка', e: 'Вход', p: EV.cap(MAIN()) }[t.k] || (t.nm ? `Стол «${t.nm}»` : `Стол ${t.id.slice(1)}`)), onN = (n) => `${n} ${plural(n, ['гость', 'гостя', 'гостей'])}`;
  const labOf = (t) => `${nameOf(t)}${t.n && t.k !== 'p' ? `, ${onN(t.n)}` : ''}`;
  /* по чему видно, что схема уже не та, которую отправляли */
  const sig = () => { const z = zOf(); return seed(JSON.stringify([I.G, all(H).map((t) => [t.id, t.k, t.n, t.a, t.nm || '', r2(t.x), r2(t.y)]), ...(z ? [z] : [])])); };

  const status = () => { if (I.stand) return ''; const n = seatsN(), G = I.G, x = n - G; return ty(`Рассажено ${min(n, G)} из ${G}${x > 0 ? `, свободно ${x} ${plural(x, ['место', 'места', 'мест'])}` : ''}`); };
  const btn = (c, act, t, i) => `<button class="btn ${c}" type="button" data-act="${act}">${i ? icon(i, 20) : ''}${ty(t)}</button>`;
  const sendB = (c = '') => { if (I.mine) return ''; const s = saved().sent; return s && s === sig() ? btn(`btn--white ${c}`, 'hlTalk', 'Открыть переписку') : btn(`btn--dark ${c}`, 'hlSend', s ? 'Отправить новую схему' : 'Отправить площадке'); };
  const footH = () => btn('btn--white btn--sm', 'hlAdd', 'Добавить стол', 'i-plus') + (saved().t ? btn('btn--white btn--sm', 'hlAgain', 'Расставить заново') : '');
  const TURN = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 16.6 5.8v5.2L12 13.6 7.4 11V5.8L12 3.2ZM7.6 5.9 12 8.4l4.4-2.5M12 8.4v5"/><path d="M4.6 12.2C3 13.1 2.2 14.1 2.2 15.2c0 2.6 4.4 4.7 9.8 4.7s9.8-2.1 9.8-4.7c0-1.1-.8-2.1-2.4-3"/><path d="m9.6 17.4 2.6 2.5-2.6 2.4"/></svg>';
  const spinB = () => `<button class="hl__r" type="button" data-act="hlSpin" aria-pressed="${SPIN}" aria-label="Вращать зал" title="Вращать зал">${TURN}</button>`;
  /* есть ли на этом компьютере чем рисовать объём */
  const can = () => { if (gl2 === null) { try { const g = document.createElement('canvas').getContext('webgl2'), x = g && g.getExtension('WEBGL_lose_context'); gl2 = !!g; if (x) x.loseContext(); } catch (e) { gl2 = false; } } return gl2; };

  /* схема нужна, пока мероприятие впереди. Кто ищет одного фотографа, зал с нами не выбирает и гостей не называл */
  EV.hallFits = () => !S.past && !EV.crewOnly();
  EV.hallView = (wrap) => {
    wrapBy = wrap; on = true; SEL = HV = DR = barH = null; SPIN = false; load(); wasWide = mqWide.matches; const v = can();
    EV.page(wrap(`<section class="hl${v ? '' : ' is-flat'}" aria-label="Схема зала"><p class="hl__n" role="status"></p><div class="hl__g"></div>${v ? `<div class="hl__vol"><div class="hl__tags"></div>${spinB()}</div>` : '<div class="hl__top"></div>'}<div class="hl__f"></div></section>`), 'pg--pl pg--hall');
    TG.clear(); if (!v) hands($('.hl__top')); bits(); if (v) room3(); else plan(); EV.drawChat();
  };
  /* строка о местах и кнопки меняются вместе со схемой */
  const html = (el, h) => { if (el && el.__h !== h) { el.__h = h; el.innerHTML = h; } };
  let barH = null;
  function bits() {
    html($('.hl__n'), status()); html($('.hl__f'), footH());
    if (mqWide.matches) { html($('.hl__g'), sendB()); return; }
    const b = sendB('btn--lg'); if (b !== barH || (b && !$('#mb [data-act^="hl"]'))) { barH = b; if (b) EV.bar2(b); else EV.bar(); }
  }

  /* ---------------- зал в объёме: кто где стоит ---------------- */
  /* где вещь видна сейчас: к своему месту она подъезжает, а поднятая держится под курсором */
  const TAG = { r: 1.36, l: 1.16, h: 1.62, p: 1.3, d: .04, s: 2.16, e: 2.5 }, UP = { r: .26, l: .26, h: .26, p: .26, d: .1, s: .16 };
  const goal = (t) => { const d = DR && DR.on && DR.v.id === t.id ? DR : null, m = !d && DR && DR.on && DR.away && DR.away.get(t.id); return d ? { x: d.x, y: d.y, z: d.up, a: spinOf(H, d.v) } : { x: m ? m[0] : t.x, y: m ? m[1] : t.y, z: 0, a: spinOf(H, t) }; };
  let last = 0;
  const glide = (now) => {
    const dt = clamp(now - last, 4, 40); last = now; if (DR && DR.on) haul(); let go = false;
    [...all(H), H.dance, H.stage].forEach((t) => {
      const g = goal(t), p = POS.get(t.id); if (!p) { POS.set(t.id, g); go = true; return; }
      const k = EV.reduced ? 1 : 1 - Math.exp(-dt / (DR && DR.on && DR.v.id === t.id ? 26 : 90)); g.a += 2 * PI * round((p.a - g.a) / (2 * PI));
      for (const c in g) { const e = g[c] - p[c]; if (!e) continue; go = true; p[c] = abs(e) < .002 ? g[c] : p[c] + e * k; }
    });
    return go;
  };
  const shown = () => {
    const at = (t) => { const p = POS.get(t.id); return p ? { ...t, x: p.x, y: p.y, z: p.z, th: p.a } : t; }, h = { ...H, tables: H.tables.map(at), pair: at(H.pair), dance: at(H.dance), stage: at(H.stage) };
    if (DR && DR.on && DR.v.k === 'e') { h.edges = H.edges.map((e) => ({ ...e })); doorTo(h, DR.v); } return h;
  };
  let doorK = '';
  const step3 = (now) => { const go = glide(now), d = DR && DR.on && DR.v.k === 'e' ? DR.v : H.door, k = `${f1(d.x * 10)} ${f1(d.y * 10)}`; if (go || k !== doorK) { doorK = k; VOL.v.set(shown(), true); } };
  const wake = () => { if (!VOL) return; last = performance.now(); VOL.v.move(); };

  /* подписи стоят над вещами. У столов и у пары видны всегда, у остального под курсором, в руке и с клавиатуры */
  const TG = new Map();
  const capOf = (t) => (isT(t) ? t.nm || t.id.slice(1) : t.k === 'p' ? (P().wed ? 'Пара' : 'Главный стол') : nameOf(t));
  function tags() {
    const box = $('.hl__tags'); if (!box) return; const L = things(), ids = new Set(L.map((t) => t.id)); TG.forEach((b, id) => { if (!ids.has(id)) { b.remove(); TG.delete(id); } });
    L.forEach((t) => {
      let b = TG.get(t.id); if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = `hl__tag${/[dse]/.test(t.k) ? ' is-low' : ''}`; b.dataset.t = t.id; b.innerHTML = '<span></span>'; box.append(b); TG.set(t.id, b); }
      const c = capOf(t); if (b.firstChild.textContent !== c) b.firstChild.textContent = c; b.setAttribute('aria-label', labOf(t)); b.classList.toggle('is-on', SEL === t.id); b.classList.toggle('is-over', HV === t.id); b.classList.toggle('is-up', !!(DR && DR.on && DR.v.id === t.id));
    });
  }
  const seen3 = (t) => (t.k === 'e' ? (DR && DR.on && DR.v.k === 'e' ? DR.v : H.door) : POS.get(t.id) || t);
  /* вход в перилах террасы без дверей, поэтому невысокий */
  const inRail = (t) => t.k === 'e' && H.edges.some((e) => e.t === 'rail' && inE(e, seen3(t)));
  /* длинные имена не заходят на соседей: кому тесно, тот короче, а целиком имя видно под курсором. Номера не сокращаются */
  let fitK = '';
  function pin() {
    if (!VOL) return; const L = [];
    things().forEach((t) => { const b = TG.get(t.id), p = seen3(t); if (!b) return; const [x, y] = VOL.v.proj(p.x, p.y, BASE + (p.z || 0) + (inRail(t) ? 1.25 : TAG[t.k])); b.style.transform = `translate(${f1(x)}px,${f1(y)}px) translate(-50%,-100%)`; if (isT(t) || t.k === 'p') { const w = max(28, wide(capOf(t), 14) + 20); L.push({ b, x: x / VOL.k, y: y / VOL.k, w, m: t.nm || w > 70 ? 32 : w }); } });
    const k = L.map((o) => `${round(o.x / 3)},${round(o.y / 3)},${round(o.w)}`).join(); if (k === fitK) return; fitK = k; L.forEach((o) => { o.f = o.w; });
    for (let n = 0; n < 4; n++) L.forEach((a, i) => L.slice(i + 1).forEach((b) => { if (abs(a.y - b.y) > 30) return; const r = 2 * (abs(a.x - b.x) - 3); if (a.w + b.w <= r) return; const s = min(a.w, b.w), g = s * 2 > r ? r / 2 : r - s; [a, b].forEach((o) => { if (o.w > g) o.w = max(g, o.m); }); }));
    L.forEach((o) => { o.b.style.maxWidth = o.w < o.f - .5 ? `${floor(o.w) / 16}rem` : ''; });
  }
  /* отметки на полу: место под вещью в руке, обводка под курсором */
  const spotOf = (t) => (t.k === 'e' ? zoneOf(H, t) : { x: t.x, y: t.y, ...foot(t) });
  const mark = () => { if (!VOL) return; const d = DR && DR.on ? DR : null, t = d ? null : byId(HV || SEL); VOL.v.mark(d ? [{ ...(d.v.k === 'e' ? zoneOf(H, d.v) : { x: d.land[0], y: d.land[1] }), f: d.v.k === 'e' ? zoneOf(H, d.v) : foot(d.v), on: true }] : t ? [{ ...spotOf(t), f: spotOf(t) }] : []); };
  const over = (id) => { if (HV === id) return; HV = id; $('.hl__vol').classList.toggle('is-over', !!id); tags(); mark(); };

  /* ---------------- вещь под курсором ---------------- */
  const TALL = { r: .92, l: .92, p: 1, h: 1.25, d: .03, s: 1.2, e: 2.25 };
  const ray3 = (x, y) => { const r = VOL.cv.getBoundingClientRect(); return VOL.v.ray(x - r.left, y - r.top); };
  /* точка под курсором на высоте z */
  const onZ = (x, y, z) => { const { o, d } = ray3(x, y), s = (z - o[2]) / d[2]; return [o[0] + d[0] * s, -(o[1] + d[1] * s)]; };
  /* луч против простых тел: стол берётся вместе со стульями. m: запас для пальца */
  function pick(x, y, m = 0) {
    const { o, d } = ray3(x, y); let B = null;
    things().forEach((t) => {
      const p = seen3(t), z = BASE + (p.z || 0), f = t.k === 'e' ? (abs(p.nx) > .7 ? { hx: .3, hy: p.w / 2 } : abs(p.ny) > .7 ? { hx: p.w / 2, hy: .3 } : { r: p.w / 2 }) : foot(t); let a = max(0, (z + (inRail(t) ? 1.05 : TALL[t.k]) - o[2]) / d[2]), b = (z - o[2]) / d[2]; const X = o[0] - p.x, Y_ = o[1] + p.y;
      if (f.r) { const R = f.r + m, A = d[0] ** 2 + d[1] ** 2, q = X * d[0] + Y_ * d[1], D_ = q * q - A * (X * X + Y_ * Y_ - R * R); if (D_ < 0) return; const s = sqrt(D_); a = max(a, (-q - s) / A); b = min(b, (-q + s) / A); }
      else [[X, d[0], f.hx + m], [Y_, d[1], f.hy + m]].forEach(([c, v, h]) => { const s = (-h - c) / v, e = (h - c) / v; a = max(a, min(s, e)); b = min(b, max(s, e)); });
      if (a <= b && (!B || a < B.a)) B = { a, t };
    });
    return B && { t: B.t, z: o[2] + d[2] * B.a };
  }
  /* сначала сам номер, потом вещь под курсором и только потом поля вокруг номера: в тесном зале они заходят на соседний стол */
  const hit = (e, m = 0) => {
    const x = e.clientX, y = e.clientY, g = e.target.closest && e.target.closest('.hl__tag'), t = g && byId(g.dataset.t), r = t && g.getBoundingClientRect(), on = r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    return (!on && pick(x, y)) || (t ? { t, z: BASE + (seen3(t).z || 0) + (inRail(t) ? 1.25 : TAG[t.k]) } : m ? pick(x, y, m) : null);
  };

  /* ---------------- вещь двигают ---------------- */
  /* почти на одной линии с соседом: встаёт ровно */
  const line = (t, x, y) => { let X = x, Y = y, a = .12, b = .12; [...all(H), { id: '', x: H.W / 2, y: H.dance.y }].forEach((o) => { if (o.id === t.id || (!o.id && t.k === 'd')) return; if (abs(o.x - x) < a) { a = abs(o.x - x); X = o.x; } if (abs(o.y - y) < b) { b = abs(o.y - y); Y = o.y; } }); return [X, Y]; };
  /* танцпол и место ведущего большие: столы перед ними расступаются, каждый на ближайшее свободное место */
  const make4 = (v, x, y) => {
    const h = { ...H, tables: H.tables.map((t) => ({ ...t })), [v.k === 'd' ? 'dance' : 'stage']: { ...v, x, y } }, big = foot(v), A = new Map(), hurt = h.tables.filter((t) => gap(big, x, y, foot(t), t.x, t.y) < .04).sort((a, b) => hypot(b.x - x, b.y - y) - hypot(a.x - x, a.y - y)), wait = new Set(hurt.map((t) => t.id));
    for (const t of hurt) { const o = { ...h, tables: h.tables.filter((q) => q === t || !wait.has(q.id)) }, p = near(o, t, t.x, t.y, .2, 9); if (!p) return null; [t.x, t.y] = p; wait.delete(t.id); A.set(t.id, p); } return A;
  };
  const noT = (v) => (v.k === 'd' || v.k === 's' ? { ...H, tables: [] } : H);
  /* раз в кадр: где вещь под курсором и куда она встанет. Подъём на место не влияет: вещь садится ровно туда, где её отпустили */
  function haul() {
    const d = DR, [x0, y0] = onZ(d.cx, d.cy, d.z), X = x0 + d.dx, Y_ = y0 + d.dy, k = `${r2(X)} ${r2(Y_)}`; if (k === d.k) return; d.k = k;
    if (d.v.k === 'e') { const q = nearDoor(H, X, Y_); if (q) d.v = { ...d.v, ...q }; mark(); return; }
    d.v = turned(H, d.v, clamp(X, 0, H.W), clamp(Y_, 0, H.L)); const f = foot(d.v), hx = f.r || f.hx, hy = f.r || f.hy; [d.x, d.y] = line(d.v, clamp(X, hx * .6, H.W - hx * .6), clamp(Y_, hy * .6, H.L - hy * .6));
    const p = near(noT(d.v), d.v, d.x, d.y, .2, 7);
    if (p && (d.v.k === 'd' || d.v.k === 's')) { const A = make4(d.v, ...p); if (A) { d.land = p; d.away = A; } } else if (p) d.land = p;
    /* над чужим столом пролетает, а не проходит сквозь него */
    d.up = isT(d.v) || d.v.k === 'p' ? (things().some((o) => o.id !== d.v.id && /[rlhps]/.test(o.k) && gap(f, d.x, d.y, foot(o), o.x, o.y) < -.1) ? 1.15 : UP[d.v.k]) : UP[d.v.k];
    mark();
  }
  const moved = (v, x, y, away) => {
    if (v.k === 'e') { doorTo(H, v); H.mv.e = 1; }
    else { const t = byId(v.id), o = sideOf(v); if (v.k === 's') turnS(H, v.o); else if (v.k === 'p') { t.a = v.a; t.f = v.f; if (o || H.mv.p) H.mv.p = 1; } t.x = x; t.y = y; if (v.k === 'd' || v.k === 's') H.mv[v.k] = 1; if (away) away.forEach(([X, Y_], id) => { const q = byId(id); q.x = X; q.y = Y_; }); }
    done();
  };

  /* мышь и палец: в обычном виде двигают вещи, в режиме вращения крутят зал. Колесо и щипок приближают */
  function grip(box) {
    const P_ = new Map(), EL = [.3, 1.42], V = () => VOL && VOL.v; let vx = 0, vy = 0, tm = 0, an = 0, two = null, turn = null;
    const pos = (x, y) => { const r = box.getBoundingClientRect(); return [2 * (x - r.left) / r.width - 1, 1 - 2 * (y - r.top) / r.height]; };
    const lim = (c) => { const m = c.z - 1; c.px = clamp(c.px, -m, m); c.py = clamp(c.py, -m, m); c.el = clamp(c.el, ...EL); };
    const zoom = (k, x, y) => { const c = V().cam, z = clamp(c.z * k, 1, 3.2), q = z / c.z; if (abs(q - 1) < 1e-4) return false; c.px = x - (x - c.px) * q; c.py = y - (y - c.py) * q; c.z = z; lim(c); V().move(); return true; };
    const spin = (x, y) => { const c = V().cam; c.az -= x; c.el += y; lim(c); V().move(); };
    const pan = (x, y) => { const c = V().cam, r = box.getBoundingClientRect(); c.px += 2 * x / r.width; c.py -= 2 * y / r.height; lim(c); V().move(); };
    const pair = () => { const [a, b] = [...P_.values()]; return { l: hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
    const drift = () => { let t0 = performance.now(); const f = (t) => { if (!V()) return; const d = min(60, t - t0); t0 = t; const k = Math.exp(-d / 160); spin(vx * d, vy * d); vx *= k; vy *= k; an = hypot(vx, vy) > 2e-5 ? requestAnimationFrame(f) : 0; }; an = requestAnimationFrame(f); };
    const finger = () => 10 / max(8, hypot(...[0, 1].map((i) => V().proj(H.W / 2 + 1, H.L / 2, BASE)[i] - V().proj(H.W / 2, H.L / 2, BASE)[i])));
    const hold = (id) => { try { box.setPointerCapture(id); } catch (x) { /* указатель уже отпущен */ } };
    const drop = (ok) => { const d = DR; DR = null; box.classList.remove('is-drag'); if (d && d.on) { if (ok) moved(d.v, ...d.land, d.away); else show(); } return d; };
    /* палец мимо столов прокручивает страницу, на столе, вдвоём и в режиме вращения нет */
    box.addEventListener('touchstart', (e) => { if (!V()) return; const t = e.touches[0]; if (e.target.closest('.hl__r')) return; if (SPIN || e.touches.length > 1 || V().cam.z > 1.01 || hit({ target: e.target, clientX: t.clientX, clientY: t.clientY }, finger())) e.preventDefault(); }, { passive: false });
    box.addEventListener('pointerdown', (e) => {
      if (e.button || !V() || e.target.closest('.hl__r')) return; V().still(); cancelAnimationFrame(an); vx = vy = 0; tm = e.timeStamp; P_.set(e.pointerId, [e.clientX, e.clientY]);
      if (P_.size > 1) { drop(false); turn = null; two = P_.size === 2 ? pair() : null; P_.forEach((_, id) => hold(id)); return; }
      const mouse = e.pointerType === 'mouse', h = hit(e, mouse ? 0 : finger());
      if (h && !SPIN) { const p = seen3(h.t), [x, y] = onZ(e.clientX, e.clientY, h.z); hold(e.pointerId); if (mouse) e.preventDefault(); DR = { id: e.pointerId, t: h.t, v: { ...h.t }, z: h.z, dx: p.x - x, dy: p.y - y, sx: e.clientX, sy: e.clientY, cx: e.clientX, cy: e.clientY, x: p.x, y: p.y, up: 0, land: [h.t.x, h.t.y], open: shut0 === h.t.id, m: mouse ? 4 : 8 }; return; }
      turn = { sx: e.clientX, sy: e.clientY, t: h && h.t, mouse }; if (SPIN || V().cam.z > 1.01) { hold(e.pointerId); box.classList.add('is-turn'); }
    });
    box.addEventListener('pointermove', (e) => {
      if (!V()) return; const p = P_.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && !P_.size) { const h = SPIN || e.target.closest('.hl__r') ? null : hit(e); over(h ? h.t.id : null); } return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; P_.set(e.pointerId, [e.clientX, e.clientY]);
      if (two && P_.size === 2) { const n = pair(), a = pos(two.x, two.y), b = pos(n.x, n.y), c = V().cam; zoom(n.l / two.l, ...b); c.px += b[0] - a[0]; c.py += b[1] - a[1]; lim(c); V().move(); two = n; return; }
      if (DR && DR.id === e.pointerId) {
        const d = DR; d.cx = e.clientX; d.cy = e.clientY; if (!d.on) { if (hypot(d.cx - d.sx, d.cy - d.sy) < d.m) return; d.on = true; HV = null; box.classList.remove('is-over'); box.classList.add('is-drag'); tags(); last = performance.now(); } V().move(); return;
      }
      if (!turn) return;
      if (SPIN) { const c = V().cam, k = .0062 / sqrt(c.z), d = max(1, e.timeStamp - tm); tm = e.timeStamp; vx = .6 * vx + .4 * dx * k / d; vy = .6 * vy + .4 * dy * k * .8 / d; spin(dx * k, dy * k * .8); } else if (V().cam.z > 1.01) pan(dx, dy);
    });
    const up = (e) => {
      if (!P_.delete(e.pointerId)) return; two = null; if (P_.size) return; box.classList.remove('is-turn'); const go = e.type === 'pointerup', t = turn; turn = null; if (!V()) return;
      if (DR) { const d = drop(go); if (!d.on && go && !d.open && isT(d.t)) openP(d.t); if (go && e.pointerType === 'mouse') { const h = pick(e.clientX, e.clientY); over(h ? h.t.id : null); } return; }
      if (go && t && t.t && isT(t.t) && SPIN && hypot(e.clientX - t.sx, e.clientY - t.sy) < 6 && shut0 !== t.t.id) { openP(t.t); return; }
      if (SPIN && !EV.reduced && go && e.timeStamp - tm < 60 && hypot(vx, vy) > 2e-4) drift();
    };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up); box.addEventListener('pointerleave', () => { if (!P_.size) over(null); });
    box.addEventListener('wheel', (e) => { if (!V() || !(SPIN || e.ctrlKey || V().cam.z > 1.01)) return; V().still(); if (zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .012 : .0022)), ...pos(e.clientX, e.clientY)) || SPIN || e.ctrlKey) e.preventDefault(); }, { passive: false });
    /* с клавиатуры: Enter открывает панель стола, стрелки двигают туда, куда показывают на экране */
    const ent = (e) => { const g = e.target.closest('.hl__tag'), t = g && byId(g.dataset.t); if (!t) return; e.preventDefault(); e.stopPropagation(); if (isT(t)) openP(t, true); };
    box.addEventListener('click', (e) => { if (e.target.closest('.hl__tag') && !e.detail) ent(e); });
    box.addEventListener('focusin', (e) => { const g = e.target.closest('.hl__tag'); if (g && g.matches(':focus-visible')) over(g.dataset.t); }); box.addEventListener('focusout', (e) => { if (e.target.closest('.hl__tag') && !DR) over(null); });
    box.addEventListener('keydown', (e) => {
      const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!V()) return;
      if (SPIN && e.target.closest('.hl__r')) { if (v) { e.preventDefault(); V().still(); spin(-v[0] * .12, -v[1] * .08); } else if (/^[+=-]$/.test(e.key)) { e.preventDefault(); zoom(e.key === '-' ? .8 : 1.25, 0, 0); } return; }
      const g = e.target.closest('.hl__tag'), t = g && byId(g.dataset.t); if (!t) return; if (e.key === 'Enter' || e.key === ' ') { ent(e); return; } if (!v) return; e.preventDefault();
      const q = round(V().cam.az / (PI / 2)) * PI / 2, cx = round(cos(q)), sx = round(sin(q)), vx_ = v[0] * cx + v[1] * sx, vy_ = -v[0] * sx + v[1] * cx;
      for (let s = .25; s < 9; s += .1) {
        const x = t.x + vx_ * s, y = t.y + vy_ * s;
        if (t.k === 'e') { const d = nearDoor(H, x, y); if (d && (d.x - t.x) * vx_ + (d.y - t.y) * vy_ > .15) { moved({ ...t, ...d }); break; } continue; }
        const w = turned(H, t, x, y); if (!free(noT(w), w, x, y)) continue; const A = w.k === 'd' || w.k === 's' ? make4(w, x, y) : null; if ((w.k === 'd' || w.k === 's') && !A) continue; moved(w, x, y, A); break;
      }
      if (SEL) shutP();
    });
  }
  ACT.hlSpin = (el) => { if (!VOL) return; SPIN = !SPIN; shutP(); over(null); el.setAttribute('aria-pressed', SPIN); el.title = SPIN ? 'Двигать столы' : 'Вращать зал'; $('.hl__vol').classList.toggle('is-spin', SPIN); if (!SPIN) home3(700); };
  document.addEventListener('keydown', (e) => { if (on && SPIN && !SEL && e.key === 'Escape' && !$('.mdl, .menu')) ACT.hlSpin($('.hl__r')); });
  /* назад к основному виду, кратчайшим поворотом */
  const home3 = (ms) => { const h = VOL.v.home(), c = VOL.v.cam; h.az += 2 * PI * round((c.az - h.az) / (2 * PI)); VOL.v.fly(h, EV.reduced ? 0 : ms); };

  /* ---------------- объём на странице ---------------- */
  function room3() {
    const box = $('.hl__vol'); if (!box || !on) return;
    if (!VOL) { const cv = document.createElement('canvas'); cv.className = 'hl__cv'; cv.setAttribute('aria-hidden', 'true'); let v = null; try { v = volume(cv); } catch (e) { v = null; } if (!v) { gl2 = false; EV.hallView(wrapBy); return; }
      VOL = { cv, v }; cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!VOL || VOL.cv !== cv) return; VOL = null; cv.remove(); if (++falls > 2) { gl2 = false; if (on) EV.hallView(wrapBy); } else setTimeout(room3, 400); }); }
    if (VOL.cv.parentNode !== box) box.prepend(VOL.cv); if (!box.__grip) { box.__grip = 1; grip(box); } size3(); POS.clear(); doorK = ''; tags(); glide(performance.now()); VOL.v.on(step3, pin); VOL.v.set(shown());
    if (!VOL.at) { VOL.at = 1; const h = VOL.v.home(), W = mqWide.matches; if (EV.reduced || seen) VOL.v.fly(h, 0); else { VOL.v.fly(W ? { ...h, az: h.az * 1.5, el: h.el + .1 } : { ...h, el: h.el + .3 }, 0); VOL.v.fly(h, 1200); } seen = true; }
  }
  const size3 = () => { const b = $('.hl__vol'), W = mqWide.matches; if (VOL && b) { fitK = ''; const k = VOL.k = EV.scale(); VOL.v.size(b.clientWidth, b.clientHeight, (W ? [30, 40, 30, 40] : [22, 12, 22, 12]).map((n) => n * k)); } };
  /* зал поменялся: в объёме всё само доедет до новых мест */
  const show = (from) => { if (!on) return; if (can()) { doorK = ''; tags(); mark(); wake(); } else plan(from); };

  /* ---------------- схема сверху: когда объём рисовать нечем ---------------- */
  const place = (t, x = t.x, y = t.y) => `translate(${f1(x * K)}px,${f1(y * K)}px)`;
  const inG = (t) => `<g class="hl__hit" fill="transparent">${spotG(t, K, 22)}</g><g class="hl__b">${tableG(t, K)}</g>`;
  const outG = (t) => `<g class="hl__t${SEL === t.id ? ' is-on' : ''}" data-t="${t.id}" role="button" tabindex="0" aria-label="${esc(labOf(t))}" style="transform:${place(t)}">${inG(t)}</g>`;
  function plan(from) {
    const box = $('.hl__top'); if (!box) return; const w = box.clientWidth, h = mqWide.matches ? box.clientHeight : innerWidth > 760 ? max(560, innerHeight - 360) : 1e4;
    K = min((w - 2 * PAD) / H.W, (h - 2 * PAD) / H.L, 62); const W = f1(H.W * K + 2 * PAD), L = f1(H.L * K + 2 * PAD);
    box.innerHTML = `<svg class="hl__s" width="${W}" height="${L}" viewBox="${-PAD} ${-PAD} ${W} ${L}" role="group" aria-label="Столы"><defs><filter id="hlS" x="-.3" y="-.3" width="1.6" height="1.7"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#111116" flood-opacity=".22"/></filter></defs>${floorG(H, K)}${marks(H, K).map((l) => `<g transform="translate(${pt([l.x, l.y])})">${textG(l)}</g>`).join('')}<g class="hl__gh"></g><g>${all(H).map(outG).join('')}</g></svg>`;
    if (from && !EV.reduced) $$('.hl__t').forEach((g) => { const o = from[g.dataset.t], to = g.style.transform; if (!o || o === to) return; g.style.transition = 'none'; g.style.transform = o; g.getBoundingClientRect(); g.style.transition = ''; g.style.transform = to; });
  }
  const gOf = (t) => $(`.hl__t[data-t="${t.id}"]`), spots = () => Object.fromEntries($$('.hl__t').map((g) => [g.dataset.t, g.style.transform]));
  /* один стол поменялся: остальные не перерисовываем */
  const redo = (t) => { const g = gOf(t); if (!g) return; g.innerHTML = inG(t); g.setAttribute('aria-label', labOf(t)); g.style.transform = place(t); };
  /* имена делят место между собой: сдвинулся один стол, пересчитались все */
  const names = () => H.tables.forEach((t) => { const g = under(t, K) && gOf(t); if (g) $('.hl__b', g).innerHTML = tableG(t, K); });
  const done = () => { if (!can()) names(); save(); bits(); show(); };
  /* стол вырос или повернулся: если стало тесно, отъезжает на ближайшее свободное место, в крайнем случае зал чуть длиннее */
  function widen() {
    const q = H.kind === 'dome' ? .8 : 0, h = make(saved().t ? saved().g : I.G, H.ext + 1.6), to = (o) => ({ x: o.x + q, y: o.y + q }), { door: d, stage: c } = H;
    h.tables = H.tables.map((t) => ({ ...t, ...to(t) })); Object.assign(h.pair, { a: H.pair.a, f: H.pair.f }, to(H.pair)); Object.assign(h.dance, to(H.dance)); Object.assign(h.stage, c, to(c)); doorTo(h, doorsBy(h, d.x + q, d.y + (d.ny < -.9 && !q ? 1.6 : q))[0][1]);
    h.mv = H.mv; H = h; POS.forEach((p) => { p.x += q; p.y += q; });
  }
  const findOr = (find) => { let p = find(), n = 0; while (!p && n++ < 12) { widen(); p = find(); } return p; };
  const spot = (t, x, y, m) => findOr(() => near(H, t, x, y, m)) || [x, y];
  const settle = (t) => { const e = H.ext; [t.x, t.y] = spot(t, t.x, t.y, .1); if (H.ext !== e) { const b = byId(t.id); b.x = t.x; b.y = t.y; b.n = t.n; b.a = t.a; if (!can()) plan(); } else if (!can()) redo(t); done(); if (SEL) tieP(); };

  /* ---------------- стол двигают ---------------- */
  const at = (e) => { const r = $('.hl__s').getBoundingClientRect(); return [(e.clientX - r.left - PAD) / K, (e.clientY - r.top - PAD) / K]; };
  const ghost = (t, p) => { const g = $('.hl__gh'); if (!g) return; if (!p) { g.innerHTML = ''; return; } if (!g.firstChild) g.innerHTML = `<g fill="none" stroke="#A6A7B0" stroke-dasharray="3 5" stroke-linecap="round">${spotG(t, K)}</g>`; g.style.transform = place(t, ...p); };
  const look = (y) => { const f = y > H.dance.y; if (f === !!H.pair.f) return; H.pair.f = f; $('.hl__b', gOf(H.pair)).innerHTML = tableG(H.pair, K); };
  const lift = (g, up) => { g.classList.toggle('is-up', !!up); $('.hl__b', g).style.filter = up ? 'url(#hlS)' : ''; };
  function hands(box) {
    box.addEventListener('touchstart', (e) => { if (e.target.closest('[data-t]')) e.preventDefault(); }, { passive: false });
    box.addEventListener('pointerdown', (e) => {
      const g = e.target.closest('[data-t]'); if (!g || e.button || DR) return; const t = byId(g.dataset.t), [x, y] = at(e); if (!t) return;
      DR = { id: e.pointerId, t, g, dx: t.x - x, dy: t.y - y, sx: e.clientX, sy: e.clientY, land: [t.x, t.y], open: shut0 === t.id, m: e.pointerType === 'mouse' ? 4 : 8 }; try { box.setPointerCapture(e.pointerId); } catch (x_) { /* указатель уже отпущен */ }
    });
    box.addEventListener('pointermove', (e) => {
      const d = DR; if (!d || e.pointerId !== d.id) return;
      if (!d.on) { if (hypot(e.clientX - d.sx, e.clientY - d.sy) < d.m) return; d.on = true; d.g.parentNode.appendChild(d.g); lift(d.g, true); box.classList.add('is-drag'); }
      const p = at(e), f = foot(d.t), hx = f.r || f.hx, hy = f.r || f.hy, [x, y] = line(d.t, clamp(p[0] + d.dx, hx * .6, H.W - hx * .6), clamp(p[1] + d.dy, hy * .6, H.L - hy * .6));
      d.g.style.transform = place(d.t, x, y); d.land = near(H, d.t, x, y, .2, 7) || d.land; ghost(d.t, hypot(d.land[0] - x, d.land[1] - y) > .06 && d.land); if (d.t === H.pair) look(d.land[1]);
    });
    const up = (e) => {
      const d = DR; if (!d || e.pointerId !== d.id) return; DR = null; ghost(); box.classList.remove('is-drag'); lift(d.g);
      if (!d.on) { if (e.type === 'pointerup' && !d.open && d.t.k !== 'p') openP(d.t); return; }
      const ok = e.type === 'pointerup' && hypot(d.land[0] - d.t.x, d.land[1] - d.t.y) > .01; if (ok) [d.t.x, d.t.y] = d.land; if (d.t === H.pair) look(d.t.y); d.g.style.transform = place(d.t); if (ok) done();
    };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    /* с клавиатуры: Enter открывает панель, стрелки двигают */
    const ent = (e) => { const g = e.target.closest('[data-t]'), t = g && byId(g.dataset.t); if (!t) return; e.preventDefault(); e.stopPropagation(); if (t.k !== 'p') openP(t, true); };
    box.addEventListener('click', (e) => { if (!e.detail) ent(e); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { ent(e); return; }
      const g = e.target.closest('[data-t]'), v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!g || !v) return; e.preventDefault(); const t = byId(g.dataset.t);
      for (let s = .25; s < 9; s += .1) { const x = t.x + v[0] * s, y = t.y + v[1] * s; if (free(H, t, x, y)) { t.x = x; t.y = y; if (t === H.pair) look(y); g.style.transform = place(t); done(); if (SEL) shutP(); return; } }
    });
  }

  /* ---------------- панель стола ---------------- */
  let shut0 = null;
  const pan = () => $('.hl__p');
  const panH = (t) => `<label class="hl__i"><input type="text" value="${esc(t.nm || '')}" placeholder="Стол ${t.id.slice(1)}" maxlength="24" aria-label="Название стола" autocomplete="off" enterkeyhint="done">${icon('i-edit', 18)}</label>
      ${t.k === 'h' ? '' : `<div class="hl__q"><button type="button" data-act="hlN" data-d="-1" aria-label="Меньше гостей">${icon('i-minus', 20)}</button><output></output><button type="button" data-act="hlN" data-d="1" aria-label="Больше гостей">${icon('i-plus', 20)}</button></div>`}
      <div class="hl__a">${t.k === 'l' ? '<button type="button" data-act="hlTurn">Повернуть</button>' : ''}<button type="button" data-act="hlOut">Убрать</button></div>`;
  const TOP = { r: 12, l: 20 };
  const count = (t) => { const o = $('.hl__q output'); if (!o) return; o.textContent = onN(t.n); const [a, b] = $$('.hl__q button'); a.disabled = t.n <= (t.k === 'l' ? 2 : 1); b.disabled = t.n >= TOP[t.k]; };
  function openP(t, key) {
    shutP(); SEL = t.id; if (can()) { tags(); mark(); } else gOf(t).classList.add('is-on');
    const p = document.createElement('div'); p.className = 'hl__p'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', nameOf(t)); p.innerHTML = panH(t); $('.hl').append(p); count(t); tieP();
    if (key) $('input', p).focus({ preventScroll: true });
  }
  /* сколько места занимает стол на экране, от края панели */
  const area = (t) => {
    const b = $('.hl').getBoundingClientRect(), f = foot(t), hx = f.r || f.hx, hy = f.r || f.hy; if (!VOL) { const s = $('.hl__s').getBoundingClientRect(); return { b, x: s.left - b.left + PAD + t.x * K, y: s.top - b.top + PAD + t.y * K, hx: hx * K, hy: hy * K, top: s.top - b.top, end: s.bottom - b.top }; }
    const c = VOL.cv.getBoundingClientRect(), Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => [0, .9].map((z) => VOL.v.proj(t.x + i * hx * (f.r ? .72 : 1), t.y + j * hy * (f.r ? .72 : 1), BASE + z))), X = Q.map((q) => q[0]), Y_ = Q.map((q) => q[1]), x0 = min(...X), x1 = max(...X), y0 = min(...Y_), y1 = max(...Y_);
    return { b, x: c.left - b.left + (x0 + x1) / 2, y: c.top - b.top + (y0 + y1) / 2, hx: (x1 - x0) / 2, hy: (y1 - y0) / 2, top: c.top - b.top, end: c.bottom - b.top };
  };
  /* рядом со столом: справа, слева, а если там нет места, снизу или сверху */
  function tieP() {
    const p = pan(), t = byId(SEL); if (!p || !t) return; const { b, x, y, hx, hy, top, end } = area(t), w = p.offsetWidth, h = p.offsetHeight, m = 10;
    let X, Y; if (mqWide.matches) { X = x + hx + m; Y = clamp(y - h / 2, m, b.height - h - m); if (X + w > b.width - m) X = x - hx - m - w; }
    else { X = clamp(x - w / 2, m, b.width - w - m); Y = y + hy + m; if (Y + h > end && y - hy - m - h > top - 60) Y = y - hy - m - h; }
    p.style.left = `${round(X)}px`; p.style.top = `${round(Y)}px`;
  }
  function shutP(back) { const p = pan(), t = SEL && byId(SEL), was = SEL; if (p) p.remove(); SEL = null; $$('.hl__t.is-on').forEach((g) => g.classList.remove('is-on')); if (was && VOL) { tags(); mark(); } const g = back && t && (TG.get(t.id) || gOf(t)); if (g) g.focus({ preventScroll: true }); }
  document.addEventListener('pointerdown', (e) => { shut0 = null; if (!on || !SEL || e.target.closest('.hl__p')) return; const g = e.target.closest('.hl__t'), h = !g && VOL && e.target.closest('.hl__vol') && hit(e); if (g || h) shut0 = SEL === (g ? g.dataset.t : h.t.id) ? SEL : null; shutP(); }, true);
  document.addEventListener('keydown', (e) => { if (!on || !SEL) return; if (e.key === 'Escape' || (e.key === 'Enter' && e.target.closest('.hl__i'))) { e.preventDefault(); e.stopPropagation(); shutP(true); } }, true);
  document.addEventListener('input', (e) => { if (!on || !SEL || !e.target.closest('.hl__i')) return; const t = byId(SEL), v = e.target.value.trim(); if (v) t.nm = v; else delete t.nm; if (can()) { tags(); fitK = ''; pin(); } else { redo(t); names(); } save(); bits(); });
  ACT.hlN = (el) => { const t = byId(SEL); if (!t) return; const n = clamp(t.n + +el.dataset.d, 1, TOP[t.k]); if (n === t.n) return; t.n = n; settle(t); count(byId(SEL)); };
  ACT.hlTurn = () => { const t = byId(SEL); if (t) { t.a = t.a ? 0 : 1; settle(t); } };

  /* ---------------- добавить, убрать, расставить заново ---------------- */
  const spotsF = () => (can() ? null : spots());
  const back = (old, text, key = I.key) => EV.toast(ty(text), { btn: 'Вернуть', ms: 7000, onBtn: () => { S.hall = { ...S.hall, [key]: old }; EV.persist(); if (on && key === I.key) { shutP(); const f = spotsF(); load(); bits(); show(f); } } });
  ACT.hlOut = () => { const t = byId(SEL); if (!t) return; const old = saved(); shutP(); H.tables = H.tables.filter((x) => x !== t); POS.delete(t.id); if (HV === t.id) over(null); const g = !can() && gOf(t); if (g) g.remove(); done(); back(old, `${esc(nameOf(t))} убран`); };
  ACT.hlAgain = () => { const { t, p, x, g, z, ...old } = saved(), f = spotsF(), was = saved(); shutP(); put(old); load(); bits(); show(f); back(was, 'Столы расставлены заново'); };
  const addT = (k) => {
    let n = 1; while (H.tables.some((t) => t.id === `t${n}`)) n++; const need = I.G - seatsN(), t = { id: `t${n}`, k, n: k === 'h' ? 0 : clamp(need > 0 ? need : 8, 2, 10), a: k === 'l' && H.kind === 'loft' ? 1 : 0 }, e = H.ext;
    if (k === 'l' && t.n % 2) t.n++; [t.x, t.y] = findOr(() => roomy(H, t, H.W / 2, H.dance.y + (H.dance.r || H.dance.hy) + 1.6)) || [H.W / 2, H.dance.y]; H.tables.push(t);
    /* новый стол опускается на своё место */
    if (can()) { POS.set(t.id, { x: t.x, y: t.y, z: EV.reduced ? 0 : 1.1, a: spinOf(H, t) }); done(); const b = $('.hl__vol'), r = b.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) b.scrollIntoView({ block: 'center', behavior: EV.reduced ? 'auto' : 'smooth' }); return; }
    if (H.ext !== e) plan(); else { $('.hl__s > g:last-child').insertAdjacentHTML('beforeend', outG(t)); } gOf(t).classList.add('is-new'); done(); const r = gOf(t).getBoundingClientRect(); if (r.top < 90 || r.bottom > innerHeight - 110) gOf(t).scrollIntoView({ block: 'center', behavior: EV.reduced ? 'auto' : 'smooth' });
  };
  ACT.hlAdd = (el) => { shutP(); if (I.stand) addT('h'); else EV.menu(el, [{ t: 'Круглый', fn: () => addT('r') }, { t: 'Длинный', fn: () => addT('l') }]); };

  /* ---------------- схема уходит площадке ---------------- */
  const keyV = () => `venue/${I.id}`, NAME = 'Схема зала';
  /* картинка для переписки: тот же рисунок, подписи поверх него нашим шрифтом */
  async function picture() {
    const k = min(460 / H.W, 580 / H.L, 46), p = 26, W = ceil(H.W * k) + 2 * p, L = ceil(H.L * k) + 2 * p, i = new Image(), cv = document.createElement('canvas'), c = cv.getContext('2d');
    i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${L * 3}" viewBox="${-p} ${-p} ${W} ${L}">${floorG(H, k)}${all(H).map((t) => `<g transform="translate(${pt([t.x * k, t.y * k])})">${tableG(t, k, false)}</g>`).join('')}</svg>`)}`;
    await i.decode(); cv.width = W * 3; cv.height = L * 3; c.fillStyle = '#F6F6F6'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(i, 0, 0); c.scale(3, 3); c.translate(p, p); c.textAlign = 'center';
    const put_ = (l, x, y) => { c.save(); c.translate(x, y); if (l.turn) c.rotate(-PI / 2); c.fillStyle = l.c; c.font = `500 ${l.s}px ${FONT}`; linesOf(l).forEach(([t, y_]) => { if (l.halo) { c.strokeStyle = '#fff'; c.lineWidth = 4; c.lineJoin = 'round'; c.strokeText(t, l.dx, y_); } c.fillText(t, l.dx || 0, y_); }); c.restore(); };
    marks(H, k).forEach((l) => put_(l, l.x, l.y)); all(H).forEach((t) => tagsOf(t, k).forEach((l) => put_(l, t.x * k, t.y * k)));
    const u = cv.toDataURL('image/webp', .86); return /^data:image\/webp/.test(u) ? u : cv.toDataURL('image/png');
  }
  const WORD = { r: ['круглый', 'круглых'], l: ['длинный', 'длинных'], h: ['высокий', 'высоких'] };
  const what = () => [...Object.keys(WORD).map((k) => [WORD[k], H.tables.filter((t) => t.k === k).length]).filter((x) => x[1]).map(([[a, b], n]) => `${n}${EV.NB}${plural(n, [a, b, b])} ${plural(n, ['стол', 'стола', 'столов'])}`), MAIN()].join(', ').replace(/, (?=(?:стол пары|главный стол)$)/, ' и ');
  const talkV = () => (S.talks || {})[keyV()] || { msgs: [] }, isMap = (m) => m.w === 'me' && (m.pn || [])[0] === NAME, wasSent = () => talkV().msgs.some(isMap);
  /* схема уже в переписке с нынешней площадкой: задача о столах закрывается сама */
  EV.hallSent = () => { const v = EV.ven(), t = v && (S.talks || {})[`venue/${v.id}`]; return !!t && t.msgs.some(isMap); };
  const letter = () => (wasSent() ? `Обновили схему зала: ${what()}. Посмотрите, пожалуйста.` : talkV().msgs.length ? `Отправляем схему зала: ${what()}, всего ${onN(I.G)}. Так можно расставить?` : `${EV.helloTo(keyV())} И${EV.NB}сразу схема зала: ${what()}. Так можно расставить?`);
  /* площадка смотрит на саму схему: хватает ли мест, не стоит ли стол у входа, пройдут ли официанты */
  const answer = (again) => {
    const T = H.tables, lab = (t) => (t.nm ? `«${t.nm}»` : t.id.slice(1)), n = seatsN(), G = (a, b) => gap(foot(a), a.x, a.y, foot(b), b.x, b.y);
    if (!I.stand && n < I.G) return `Посмотрели схему: на ней ${n} ${plural(n, ['место', 'места', 'мест'])}, а гостей ${I.G}. Добавьте, пожалуйста, ещё стол или стулья к соседним.`;
    const z = H.zone, d = T.map((t) => [gap(foot(t), t.x, t.y, z, z.x, z.y), t]).sort((a, b) => a[0] - b[0])[0]; if (d && d[0] < .35) return `Посмотрели схему. Стол ${lab(d[1])} стоит близко ко входу, отодвиньте его немного: там заходят гости.`;
    if (again) return 'Получили новую схему, так хорошо. К вашему приезду всё расставим.';
    let B = [9]; T.forEach((a, i) => T.slice(i + 1).forEach((b) => { const g = G(a, b); if (g < B[0] - .02) B = [g, a, b]; }));
    return `Посмотрели схему, всё помещается. ${B[0] > .95 ? 'Проходы свободные, к вашему приезду так и расставим.' : `Между столами ${lab(B[1])} и${EV.NB}${lab(B[2])} ${I.stand ? 'гостям будет тесно, раздвиньте их немного.' : 'официанты понесут блюда, проход там лучше сделать шире.'}`}`;
  };

  /* текст в поле переписки попадает так, будто его набрали */
  const type = (key, t) => { const d = document.createElement('div'); d.hidden = true; d.innerHTML = `${EV.mini(key, true)}<i></i>`; document.body.append(d); const x = $('textarea', d); if (t === EV.helloTo(key)) { const b = document.createElement('button'); b.dataset.v = key; b.dataset.i = 0; $('.mc', d).append(b); ACT.miniQ(b); } else { x.value = t; x.dispatchEvent(new Event('input', { bubbles: true })); } d.remove(); };
  let ATT = null;
  ACT.hlSend = async () => {
    if (ATT) return; shutP(); const key = keyV(); ATT = { key }; try { ATT.u = await picture(); } catch (e) { ATT = null; return; } if (!on || key !== keyV()) { ATT = null; return; }
    const w = EV.modal(EV.mini(key, true), { label: `Написать: ${I.v.name}`, cls: 'mdl--mc', onClose: () => { if (ATT) { const { was } = ATT; ATT = null; type(key, was); } } }), t = $('textarea', w), f = t.form; EV.miniPaint(1); ATT.was = t.value; f.classList.add('hl__fm');
    f.insertAdjacentHTML('afterbegin', `<img class="hl__at" src="${ATT.u}" alt="${NAME}">`); t.value = letter(); t.dispatchEvent(new Event('input', { bubbles: true })); EV.miniPaint(1); t.setSelectionRange(t.value.length, t.value.length);
  };
  const post = (f) => {
    const { key, u } = ATT, t = $('textarea', f).value.trim(), own = t !== letter().trim(), again = wasSent(), A = new Set(S.replies || []); if (t && !EV.sayTo(key, t)) return; if (!t) EV.post(key, 'venue', 'me', ''); ATT = null;
    const m = S.talks[key].msgs.filter((x) => x.w === 'me').pop(); m.ph = [u]; m.pn = [NAME];
    /* на свои слова и на вопрос о дате отвечают как обычно, о самой схеме отдельно */
    const soon = (r) => /ответим сегодня/.test(r.t), ask = own && (S.replies || []).some((r) => !A.has(r) && soon(r)); S.replies = (S.replies || []).filter((r) => A.has(r) || (own ? !soon(r) : r.av)); const hi = !S.talks[key].msgs.some((x) => x.w === 'them') && !(S.replies || []).some((r) => r.key === key) && /^Здравствуйте/.test(t); EV.reply(key, 'venue', `${hi ? 'Здравствуйте! ' : ''}${answer(again)}${ask ? ' Про ваш вопрос уточним и напишем сегодня.' : ''}`, { ms: 3200 });
    put({ ...saved(), sent: sig() }); const k = (S.tasks || {}).seats; if (k && k.done === false) delete k.done; /* новая схема снова закрывает задачу о столах */
    EV.persist(); $('.hl__at', f).remove(); f.classList.remove('hl__fm'); type(key, ''); EV.miniPaint(1); bits(); if (byHover.matches) $('textarea', f).focus({ preventScroll: true });
  };
  document.addEventListener('submit', (e) => { if (ATT && e.target.matches('.hl__fm')) { e.preventDefault(); e.stopPropagation(); post(e.target); } }, true);
  document.addEventListener('keydown', (e) => { if (ATT && e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest('.hl__fm') && e.target.matches('textarea')) { e.preventDefault(); e.stopPropagation(); post(e.target.form); } }, true);
  ACT.hlTalk = () => EV.openTalk(keyV());

  /* картинка из переписки крупно; переписка под ней остаётся на месте */
  const big = (i) => {
    const o = document.createElement('div'), from = document.activeElement; o.className = 'hl__z'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); o.setAttribute('aria-label', NAME); o.innerHTML = `<img alt=""><button class="icon-btn" type="button" aria-label="Закрыть">${icon('i-close')}</button>`; $('img', o).src = i.src; document.body.append(o); $('button', o).focus({ preventScroll: true });
    const key = (e) => { if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') end(); } }, end = () => { document.removeEventListener('keydown', key, true); o.remove(); if (from && from.isConnected) from.focus({ preventScroll: true }); };
    document.addEventListener('keydown', key, true); o.addEventListener('click', (e) => { e.stopPropagation(); end(); }); addEventListener('hashchange', end, { once: true });
  };
  document.addEventListener('click', (e) => { const i = e.target.closest('.tm .mph img, .hl__at'); if (i && !$('.menu')) big(i); });

  /* ---------------- уход и возвращение ---------------- */
  const off = () => { on = false; SEL = HV = DR = null; SPIN = false; TG.clear(); if (VOL) { VOL.v.free(); VOL.cv.remove(); VOL = null; } };
  const route0 = EV.onRoute;
  EV.onRoute = (v, prev) => { if (on && !(v === 'plan' && EV.args()[0] === 'hall')) off(); return route0(v, prev); };
  /* смета, гости или площадка поменялись, пока зал открыт */
  const plan0 = EV.redrawPlan;
  EV.redrawPlan = () => { if (!on) return plan0(); if (!EV.hallFits()) return EV.nav('plan', { replace: true }); const n = info(); if (!DR && (n.key !== I.key || n.G !== I.G)) { const v = n.key !== I.key; shutP(); if (v) POS.clear(); load(); bits(); show(); if (v && VOL && !SPIN) home3(0); } else bits(); };
  let lastW = 0;
  addEventListener('resize', () => { if (!on) return; if (mqWide.matches !== wasWide) { EV.hallView(wrapBy); return; } if (!mqWide.matches && innerWidth === lastW) return; lastW = innerWidth; if (can()) size3(); else plan(); if (SEL) tieP(); });
})();
