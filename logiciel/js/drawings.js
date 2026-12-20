/* Dessins SVG générés à partir des résultats du moteur (dans l'esprit de rapport/plans_a3.html).
   Unités : mm sur le papier. Encre noire, aciers en rouge foncé #9E1B1B (accent unique du rapport).
   Les longueurs d'arrêt et zones d'étriers sont celles de la maquette 3D (scene3d.js), pour rester cohérent.
   Export : PL.drawings.all(r) -> [{ id, ch, title, sub, svg, view }] ; ch = chapitre de la note (layout, slab, ps, pp). */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const INK = '#111', RED = '#9e1b1b', GREY = '#666', FILL = '#f1efec';
  const DA = '1.6 0.9', AX = '6 1.2 0.8 1.2';
  const f2 = x => +(+x).toFixed(2);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const lang = () => (PL.i18n && PL.i18n.lang) || 'fr';
  const L3 = (fr, zh, en) => ({ fr, zh, en })[lang()] || fr;
  const nf = (x, d = 0) => { const s = (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d); return lang() === 'fr' ? s.replace('.', ',') : s; };
  const CIRC = i => i < 20 ? String.fromCharCode(0x2460 + i) : String(i + 1);

  // ---------------- crayon SVG ----------------
  function pen() {
    let s = '';
    const o = {
      get s() { return s; },
      add(t) { s += t; return o; },
      L(x1, y1, x2, y2, w = .25, c = INK, da = '') { s += `<line x1="${f2(x1)}" y1="${f2(y1)}" x2="${f2(x2)}" y2="${f2(y2)}" stroke="${c}" stroke-width="${w}"${da ? ` stroke-dasharray="${da}"` : ''}/>`; return o; },
      P(pts, w = .25, c = INK, da = '', fill = 'none') { s += `<polyline points="${pts.map(p => f2(p[0]) + ',' + f2(p[1])).join(' ')}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${da ? ` stroke-dasharray="${da}"` : ''}/>`; return o; },
      R(x, y, w, h, sw = .25, fill = 'none', c = INK, da = '', rx = 0) { s += `<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}"${rx ? ` rx="${rx}"` : ''} fill="${fill}" stroke="${c}" stroke-width="${sw}"${da ? ` stroke-dasharray="${da}"` : ''}/>`; return o; },
      T(x, y, t, sz = 2.4, a = 'start', op = {}) { s += `<text x="${f2(x)}" y="${f2(y)}" font-size="${sz}" text-anchor="${a}"${op.w ? ` font-weight="${op.w}"` : ''}${op.c ? ` fill="${op.c}"` : ''}${op.rot ? ` transform="rotate(${op.rot} ${f2(x)} ${f2(y)})"` : ''}${op.cls ? ` class="${op.cls}"` : ''}>${esc(t)}</text>`; return o; },
      C(x, y, r, sw = .25, fill = 'none', c = INK) { s += `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(r)}" fill="${fill}" stroke="${c}" stroke-width="${sw}"/>`; return o; },
      D(x, y, r = .5, c = RED) { s += `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(Math.max(.28, r))}" fill="${c}"/>`; return o; },
      tick(x, y) { return o.L(x - .8, y + .8, x + .8, y - .8, .3); },
      dimH(x1, x2, y, t, ext = 0, sz = 2.1) { o.L(x1, y, x2, y, .15, GREY).tick(x1, y).tick(x2, y); if (ext) { o.L(x1, y - ext, x1, y + 1, .1, GREY); o.L(x2, y - ext, x2, y + 1, .1, GREY); } if (t !== '') o.T((x1 + x2) / 2, y - .7, t, sz, 'middle'); return o; },
      dimV(x, y1, y2, t, ext = 0, sz = 2.1) { o.L(x, y1, x, y2, .15, GREY); o.L(x - .8, y1 + .8, x + .8, y1 - .8, .3); o.L(x - .8, y2 + .8, x + .8, y2 - .8, .3); if (ext) { o.L(x - 1, y1, x + ext, y1, .1, GREY); o.L(x - 1, y2, x + ext, y2, .1, GREY); } if (t !== '') o.T(x - .7, (y1 + y2) / 2, t, sz, 'middle', { rot: -90 }); return o; },
      bub(x, y, t, r = 2.8) { o.C(x, y, r, .25, '#fff'); return o.T(x, y + r * .36, t, r * 1.15, 'middle'); },
      num(x, y, t) { o.C(x, y, 1.7, .2, '#fff', RED); return o.T(x, y + .75, t, 2, 'middle', { c: RED }); },
      brkV(x, y1, y2) { const m = (y1 + y2) / 2; return o.P([[x, y1], [x, m - 1.6], [x - 1.2, m - .5], [x + 1.2, m + .5], [x, m + 1.6], [x, y2]], .22); },
      brkH(y, x1, x2) { const m = (x1 + x2) / 2; return o.P([[x1, y], [m - 1.6, y], [m - .5, y - 1.2], [m + .5, y + 1.2], [m + 1.6, y], [x2, y]], .22); },
      lead(x1, y1, x2, y2, t, sz = 2.2, c = INK) { o.L(x1, y1, x2, y2, .13, GREY); o.L(x2, y2, x2 + (x2 >= x1 ? 1 : -1) * Math.max(6, t.length * sz * .48), y2, .13, GREY); return o.T(x2 + (x2 >= x1 ? .6 : -.6), y2 - .6, t, sz, x2 >= x1 ? 'start' : 'end', { c }); },
      title(x, y, t, sub) { o.T(x, y, t, 3, 'middle', { w: 700 }); o.L(x - Math.min(30, t.length * .9), y + 1.2, x + Math.min(30, t.length * .9), y + 1.2, .45); if (sub) o.T(x, y + 4.2, sub, 2.1, 'middle', { c: GREY }); return o; }
    };
    return o;
  }
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f2(w)} ${f2(h)}" class="dwg-svg" data-w="${f2(w)}" style="max-width:${f2(w)}mm" font-family="'Times New Roman', SimSun, serif">${body}</svg>`;
  const DEN = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 100, 125, 150, 200, 250, 300, 400, 500, 600, 750, 1000];
  /** Plus petite échelle normalisée 1/den qui fait tenir une longueur réelle len (mm) dans avail (mm papier). */
  const pick = (len, avail) => DEN.find(d => len / d <= avail) || 1000;

  // ---------------- textes des barres ----------------
  function bt(r) {
    const sym = r.m.sym, symv = r.m.symv;
    return {
      beam: b => b ? PL.RC.barTxt(b, sym) : '—',
      slab: b => b ? `${sym}${b.d}@${b.s}` : '—',
      st: b => b ? `${symv}${b.d}@${b.s}` : '—',
      sym, symv
    };
  }
  const layers = (bar, b, cb, dst) => (PL.scene3d && PL.scene3d.layers) ? PL.scene3d.layers(bar, b, cb, dst) : [];

  // =====================================================================
  // 1. Plan de disposition
  // =====================================================================
  function figLayout(M) {
    const r = M.r, I = r.inp, Ly = I.layout;
    const den = pick(Math.max(M.LX * 1000 / 140, M.LZ * 1000 / 100), 1);
    const k = 1000 / den;                        // mm papier par m
    const ox = 24, oy = 8, W = ox + M.LX * k + 16, H = oy + M.LZ * k + 28;
    const p = pen();
    const X = x => ox + x * k, Y = z => oy + (M.LZ - z) * k;
    // dalle
    p.R(X(0), Y(M.LZ), M.LX * k, M.LZ * k, .3, '#fbfaf8');
    // poutres (lignes cachées sous la dalle)
    const beamV = (x, b, c) => { const h = Math.max(.5, b * k / 2); p.L(X(x) - h, Y(0), X(x) - h, Y(M.LZ), c, INK, DA).L(X(x) + h, Y(0), X(x) + h, Y(M.LZ), c, INK, DA); };
    const beamH = (z, b, c) => { const h = Math.max(.5, b * k / 2); p.L(X(0), Y(z) - h, X(M.LX), Y(z) - h, c, INK, DA).L(X(0), Y(z) + h, X(M.LX), Y(z) + h, c, INK, DA); };
    if (M.oY) { M.X.forEach(x => beamV(x, M.bP, .3)); M.psV.forEach(q => beamH(q.v, M.bS, .2)); }
    else { M.Z.forEach(z => beamH(z, M.bP, .3)); M.psV.forEach(q => beamV(q.v, M.bS, .2)); }
    // poteaux
    const cs = Math.max(1, M.col * k);
    M.X.forEach(x => M.Z.forEach(z => p.R(X(x) - cs / 2, Y(z) - cs / 2, cs, cs, .2, '#333')));
    // axes et bulles
    M.X.forEach((x, i) => { p.L(X(x), Y(M.LZ) - 3, X(x), Y(0) + 6, .13, GREY, AX); p.bub(X(x), Y(0) + 9, CIRC(i)); });
    M.Z.forEach((z, j) => { p.L(X(0) - 6, Y(z), X(M.LX) + 3, Y(z), .13, GREY, AX); p.bub(X(0) - 9, Y(z), String.fromCharCode(65 + j)); });
    // cotes
    let yd = Y(0) + 15;
    M.X.slice(1).forEach((x, i) => p.dimH(X(M.X[i]), X(x), yd, nf(M.gx[i] * 1000), 2));
    p.dimH(X(0), X(M.LX), yd + 5, nf(M.LX * 1000), 0);
    let xd = X(0) - 15;
    M.Z.slice(1).forEach((z, j) => p.dimV(xd, Y(M.Z[j]), Y(z), nf(M.gy[j] * 1000), 2));
    p.dimV(xd - 5, Y(0), Y(M.LZ), nf(M.LZ * 1000), 0);
    // repères
    const lab = (x, y, t, rot) => { const w = t.length * 1.1 + 2; if (rot) p.R(x - 1.6, y - w / 2, 3.2, w, .1, '#fff', '#fff'); else p.R(x - w / 2, y - 1.9, w, 2.9, .1, '#fff', '#fff'); p.T(x, y + (rot ? 0 : .3), t, 2.1, 'middle', { rot: rot ? -90 : 0, c: RED, w: 700 }); };
    const ppL = `ZL1 ${Ly.bP}×${Ly.hP}`, psL = `CL1 ${Ly.bS}×${Ly.hS}`;
    const i1 = Math.min(1, M.X.length - 1), j1 = Math.min(1, M.Z.length - 1);
    if (M.oY) { lab(X(M.X[i1]), Y((M.Z[0] + M.Z[1]) / 2), ppL, true); const q = M.psV[1]; lab(X((M.X[0] + M.X[1]) / 2), Y(q.v), psL); }
    else { lab(X((M.X[0] + M.X[1]) / 2), Y(M.Z[j1]), ppL); const q = M.psV[1]; lab(X(q.v), Y((M.Z[0] + M.Z[1]) / 2), psL, true); }
    const pv = M.psV[1].v / 2, pu = (M.U[0] + M.U[1]) / 2;
    const bx = M.oY ? X(pu) : X(pv), by = M.oY ? Y(pv) : Y(pu);
    p.T(bx, by + .8, `B1 h=${Ly.hs}`, 2.1, 'middle', { w: 700 });
    return { svg: svg(W, H, p.s), scale: den };
  }

  // =====================================================================
  // 2. Dalle : plan de ferraillage (bande de rive / bande centrale) + coupes
  // =====================================================================
  function figSlabPlan(M) {
    const r = M.r, S = r.slab, Sb = M.bars.slab, B = bt(r), row = k => S.rows.find(x => x.k === k);
    const vEnd = Math.min(M.V[M.V.length - 1], (M.psV[3] ? M.psV[3].v : M.V[1]) + M.bS / 2 + .6);
    const nU = Math.min(2, M.U.length - 1), uEnd = M.U[nU] + (M.U.length - 1 > nU ? .6 : 0);
    const den = pick(Math.max(vEnd * 1000 / 140, uEnd * 1000 / 110), 1), k = 1000 / den;
    const ox = 22, oy = 12, Wd = ox + vEnd * k + 28, Hd = oy + uEnd * k + 24;
    const p = pen(), X = v => ox + v * k, Y = u => oy + u * k;
    p.R(X(0), Y(0), vEnd * k, uEnd * k, .25, '#fbfaf8');
    // bandes : rive (u ∈ [0, U1]) et centrale
    p.R(X(0), Y(0), vEnd * k, M.U[1] * k, 0, 'rgba(158,27,27,.05)', 'none');
    // poutres principales (le long de v, en u = U[i]) et secondaires (en v = psV)
    M.U.filter(u => u <= uEnd + 1e-6).forEach(u => { const h = Math.max(.6, M.bP * k / 2); p.L(X(0), Y(u) - h, X(vEnd), Y(u) - h, .25, INK, DA).L(X(0), Y(u) + h, X(vEnd), Y(u) + h, .25, INK, DA); });
    M.psV.filter(q => q.v <= vEnd + 1e-6).forEach(q => { const h = Math.max(.5, M.bS * k / 2); p.L(X(q.v) - h, Y(0), X(q.v) - h, Y(uEnd), .2, INK, DA).L(X(q.v) + h, Y(0), X(q.v) + h, Y(uEnd), .2, INK, DA); });
    const cs = Math.max(1, M.col * k);
    M.U.filter(u => u <= uEnd + 1e-6).forEach(u => M.V.filter(v => v <= vEnd + 1e-6).forEach(v => p.R(X(v) - cs / 2, Y(u) - cs / 2, cs, cs, .2, '#333')));
    p.brkV(X(vEnd), Y(0) - 2, Y(uEnd) + 2); if (uEnd > M.U[nU]) p.brkH(Y(uEnd), X(0) - 2, X(vEnd) + 2);
    // aciers inférieurs (ligne avec petits retours) et chapeaux (⊓) — barres représentatives
    const v0 = 0, v1 = M.psV[1].v, v2 = M.psV[2] ? M.psV[2].v : null, v3 = M.psV[3] ? M.psV[3].v : null, a = Sb.a, bS = M.bS;
    const bot = (va, vb, u, t, n) => { p.P([[X(va), Y(u) - 1], [X(va), Y(u)], [X(vb), Y(u)], [X(vb), Y(u) - 1]], .45, RED); p.num(X((va + vb) / 2) - 9, Y(u) - 2.6, n); p.T(X((va + vb) / 2) - 6.6, Y(u) - 1.8, t, 2.1, 'start', { c: RED }); };
    const top = (vc, u, t, n, half) => { const va = half ? vc : vc - bS / 2 - a, vb = vc + bS / 2 + a; p.P([[X(va), Y(u) + (half ? -1.2 : 1.2)], [X(va), Y(u)], [X(vb), Y(u)], [X(vb), Y(u) + 1.2]], .45, RED); const xl = half ? X(va) + 1 : X((va + vb) / 2) - 6; p.num(xl + 1.7, Y(u) - 2.6, n); p.T(xl + 3.9, Y(u) - 1.8, t, 2.1, 'start', { c: RED }); };
    const uR = M.U[1] * .32, uR2 = M.U[1] * .62, uC = M.U[1] + (M.U[nU] - M.U[1]) * .32, uC2 = M.U[1] + (M.U[nU] - M.U[1]) * .62;
    const b2e = row('2') ? row('2').be : Sb.bot, b2m = Sb.inner || b2e, bCe = row('C') ? row('C').be : Sb.topB, bCm = row('C') ? row('C').bm : bCe;
    bot(v0 + .1, v1 + .15, uR, B.slab(Sb.bot), '1');
    if (v2) bot(v1 - .15, v2 + .15, uR, B.slab(b2e), '2');
    top(v0, uR2 + M.U[1] * .2, B.slab(Sb.topA), '3', true);
    if (v1) top(v1, uR2, B.slab(Sb.topB), '4');
    if (v2 && v3 && X(v2) + 30 < X(vEnd)) top(v2, uR2 + .9, B.slab(bCe), '5');
    if (nU >= 2) {
      bot(v0 + .1, v1 + .15, uC, B.slab(Sb.bot), '1');
      if (v2) bot(v1 - .15, v2 + .15, uC, B.slab(b2m), '2′');
      if (v1) top(v1, uC2, B.slab(Sb.topB), '4');
      if (v2 && v3 && X(v2) + 30 < X(vEnd)) top(v2, uC2 + .9, B.slab(bCm), '5′');
    }
    // aciers constructifs au-dessus de la poutre principale (perpendiculaires à la PP)
    const lc = Math.ceil(Sb.ln / 4 * 20) / 20, vk = v1 * .55, uk = M.U[1];
    p.P([[X(vk) - 1.2, Y(uk - M.bP / 2 - lc)], [X(vk), Y(uk - M.bP / 2 - lc)], [X(vk), Y(uk + M.bP / 2 + lc)], [X(vk) - 1.2, Y(uk + M.bP / 2 + lc)]], .45, RED);
    p.num(X(vk) + 2.4, Y(uk) - 3, '6'); p.T(X(vk) + 4.6, Y(uk) - 2.2, B.slab(Sb.constr), 2.1, 'start', { c: RED });
    // cotes
    p.dimH(X(v1 - bS / 2 - a), X(v1 - bS / 2), Y(0) - 4, nf(a * 1000), 2).dimH(X(v1 + bS / 2), X(v1 + bS / 2 + a), Y(0) - 4, nf(a * 1000), 2);
    const yb = Y(uEnd) + 6;
    M.psV.filter(q => q.v <= vEnd + 1e-6).forEach((q, i, arr) => { if (i) p.dimH(X(arr[i - 1].v), X(q.v), yb, nf((q.v - arr[i - 1].v) * 1000), 2); });
    M.U.filter(u => u <= M.U[nU] + 1e-6).forEach((u, i, arr) => { if (i) p.dimV(X(0) - 6, Y(arr[i - 1]), Y(u), nf((u - arr[i - 1]) * 1000), 2); });
    p.T(X(vEnd) + 2, Y(M.U[1] / 2), L3('rive', '边区板带', 'edge'), 2.2, 'start', { c: RED, w: 700 });
    if (nU >= 2) p.T(X(vEnd) + 2, Y((M.U[1] + M.U[2]) / 2), L3('centrale', '中间板带', 'middle'), 2.2, 'start', { c: GREY, w: 700 });
    // bulles des axes
    const uLab = i => M.oY ? CIRC(i) : String.fromCharCode(65 + i), vLab = j => M.oY ? String.fromCharCode(65 + j) : CIRC(j);
    M.U.filter(u => u <= M.U[nU] + 1e-6).forEach((u, i) => { p.L(X(0) - 12, Y(u), X(0) - 2, Y(u), .12, GREY, AX); p.bub(X(0) - 15, Y(u), uLab(i), 2.4); });
    M.V.filter(v => v <= vEnd + 1e-6).forEach((v, j) => { p.L(X(v), Y(uEnd) + 2, X(v), Y(uEnd) + 12, .12, GREY, AX); p.bub(X(v), Y(uEnd) + 15, vLab(j), 2.4); });
    const notes = [
      L3(`Répartition : ${B.slab(Sb.dist)} sous les aciers principaux (et sous les chapeaux).`, `分布筋：${B.slab(Sb.dist)}（位于受力筋及负筋内侧）。`, `Distribution: ${B.slab(Sb.dist)} under main bars and top bars.`),
      L3(`Chapeaux : a = ${nf(a * 1000)} mm depuis le nu de la poutre (q/g = ${nf(Sb.qg, 2)}). Constructifs ⑥ : l0/4 de part et d'autre de la PP.`, `板面负筋自梁边伸出 a = ${nf(a * 1000)} mm（q/g = ${nf(Sb.qg, 2)}）；⑥ 号构造筋伸出主梁边 l0/4。`, `Top bars: a = ${nf(a * 1000)} mm from beam face (q/g = ${nf(Sb.qg, 2)}). Bars ⑥: l0/4 each side of the main beam.`)
    ];
    let yN = Hd + 1; notes.forEach(t => { p.T(ox - 14, yN, t, 2.1, 'start', { c: GREY }); yN += 3.4; });
    return { svg: svg(Wd, yN + 1, p.s), scale: den };
  }

  function figSlabSections(M) {
    const r = M.r, Sb = M.bars.slab, B = bt(r), hs = r.inp.layout.hs, c = r.cov.slab;
    const k = 1 / 5, wStrip = 600, ox = 20, p = pen();
    let y0 = 8;
    const strip = (lab, sub, botBar, topBar) => {
      const w = wStrip * k, h = hs * k;
      p.R(ox, y0, w, h, .35, FILL); p.brkV(ox, y0 - 1.5, y0 + h + 1.5); p.brkV(ox + w, y0 - 1.5, y0 + h + 1.5);
      // aciers inférieurs (points), répartition (ligne)
      const d1 = botBar.d, dd = Sb.dist.d, yb = y0 + h - (c + d1 / 2) * k;
      for (let x = botBar.s / 2; x < wStrip; x += botBar.s) p.D(ox + x * k, yb, d1 / 2 * k);
      p.L(ox + 1, yb - (d1 / 2 + dd / 2) * k, ox + w - 1, yb - (d1 / 2 + dd / 2) * k, Math.max(.3, dd * k), RED);
      const xLast = ox + (Math.floor((wStrip - botBar.s / 2) / botBar.s) * botBar.s + botBar.s / 2) * k;
      p.lead(xLast, yb, ox + w + 4, yb + 4, `${B.slab(botBar)}`, 2.2, RED);
      p.lead(ox + w - 6, yb - (d1 / 2 + dd / 2) * k, ox + w + 4, yb - 3, `${B.slab(Sb.dist)}`, 2.2, RED);
      if (topBar) {
        const dT = topBar.d, yt = y0 + (c + dT / 2) * k;
        for (let x = topBar.s / 2; x < wStrip; x += topBar.s) p.D(ox + x * k, yt, dT / 2 * k);
        p.L(ox + 1, yt + (dT / 2 + dd / 2) * k, ox + w - 1, yt + (dT / 2 + dd / 2) * k, Math.max(.3, dd * k), RED);
        p.lead(ox + (Math.floor((wStrip - topBar.s / 2) / topBar.s) * topBar.s + topBar.s / 2) * k, yt, ox + w + 4, y0 - 4, `${B.slab(topBar)}`, 2.2, RED);
      }
      p.dimV(ox - 4, y0, y0 + h, nf(hs), 1.5);
      p.dimH(ox + (botBar.s / 2) * k, ox + (botBar.s * 1.5) * k, y0 + h + 4, nf(botBar.s), 0, 1.9);
      p.T(ox + w + 4, y0 + h + 9, `c = ${c} mm`, 2, 'start', { c: GREY });
      p.title(ox + w / 2, y0 + h + 11, lab, sub);
      y0 += h + 26;
    };
    strip('1–1', L3('travée 1 (milieu de panneau)', '边跨跨中', 'span 1 (mid-panel)'), Sb.bot, null);
    strip('2–2', L3('appui B (au-dessus de la PS)', 'B 支座（次梁上方）', 'support B (over the SB)'), Sb.bot, Sb.topB);
    return { svg: svg(ox + wStrip * k + 40, y0 - 6, p.s), scale: 5 };
  }

  // =====================================================================
  // 3. Coupes transversales des poutres (1/20)
  // =====================================================================
  function section(p, x0, y0, o) {
    // o : { b, h, hf, bf, cb, st:{d,s}, bot:[layers], top:[layers], skin, lab, sub, k }
    const k = o.k, b = o.b * k, h = o.h * k, hf = o.hf * k, fl = Math.min(220, (o.bf - o.b) / 2) * k;
    p.P([[x0 - fl, y0], [x0 + b + fl, y0], [x0 + b + fl, y0 + hf], [x0 + b, y0 + hf], [x0 + b, y0 + h], [x0, y0 + h], [x0, y0 + hf], [x0 - fl, y0 + hf], [x0 - fl, y0]], .4, INK, '', FILL);
    if (fl > 0) { p.brkV(x0 - fl, y0 - 1.2, y0 + hf + 1.2); p.brkV(x0 + b + fl, y0 - 1.2, y0 + hf + 1.2); }
    const sd = o.st.d, ins = (o.cb + sd / 2) * k;
    p.R(x0 + ins, y0 + ins, b - 2 * ins, h - 2 * ins, Math.max(.25, sd * k), 'none', RED, '', 1.2);
    p.L(x0 + b - ins - 1.6, y0 + ins, x0 + b - ins - .2, y0 + ins + 1.6, Math.max(.25, sd * k), RED);
    const cx = x0 + b / 2, put = (lays, fromTop) => lays.forEach((ly, i) => {
      const d0 = lays[0].d, y = fromTop ? y0 + (o.cb + sd + d0 / 2 + (i ? d0 / 2 + 25 + ly.d / 2 : 0)) * k : y0 + h - (o.cb + sd + d0 / 2 + (i ? d0 / 2 + 25 + ly.d / 2 : 0)) * k;
      ly.xs.forEach((dx, j) => p.D(cx + dx * k, y, (ly.ds ? ly.ds[j] : ly.d) / 2 * k));
    });
    put(o.bot, false); put(o.top, true);
    if (o.skin) {
      const n = o.skin.n, lo = y0 + hf + 3, hi = y0 + h - (o.cb + sd + 40) * k;
      for (let i = 1; i <= n; i++) { const y = lo + i * (hi - lo) / (n + 1); p.D(x0 + ins + sd * k / 2 + o.skin.d / 2 * k, y, o.skin.d / 2 * k); p.D(x0 + b - ins - sd * k / 2 - o.skin.d / 2 * k, y, o.skin.d / 2 * k); }
    }
    p.dimH(x0, x0 + b, y0 + h + 4, nf(o.b), 1.5, 2);
    p.dimV(x0 - fl - 3.5, y0, y0 + h, nf(o.h), 1.5, 2);
    p.title(cx, y0 + h + 10, o.lab, o.sub);
    // légende des barres sous la coupe
    let yy = y0 + h + 18.5;
    o.lines.forEach(t => { p.T(cx, yy, t, 2.05, 'middle', { c: RED }); yy += 3; });
    return yy;
  }
  function figSections(M, which) {
    const r = M.r, I = r.inp.layout, B = bt(r), cb = r.cov.beam, p = pen(), k = 1 / 20;
    const isPS = which === 'ps';
    const bW = isPS ? I.bS : I.bP, hH = isPS ? I.hS : I.hP, bf = isPS ? r.ps.bf : r.pp.bf;
    const P = isPS ? M.bars.ps : M.bars.pp, st = P.st;
    const dst = Math.max(...st.map(s => s.d));
    const lay = bar => layers(bar, bW, cb, dst);
    const ero = { n: 2, d: 12 };                  // 架立筋 constructifs de la PS (comme le rapport)
    const items = isPS ? [
      { lab: '1–1', sub: L3('travée 1', '边跨跨中', 'span 1'), bot: lay(P.bot), top: lay(ero), st: st[0], lines: [L3('bas', '底筋', 'bottom') + ' : ' + B.beam(P.bot), L3('haut', '架立', 'top') + ' : 2' + B.sym + '12 (' + L3('constr.', '构造', 'constr.') + ')', B.st(st[0])] },
      { lab: '2–2', sub: L3('appui B', 'B 支座', 'support B'), bot: lay(P.bot), top: lay(P.topB), st: st[1], lines: [L3('haut', '负筋', 'top') + ' : ' + B.beam(P.topB), L3('bas', '底筋', 'bottom') + ' : ' + B.beam(P.bot), B.st(st[1])] }
    ] : [
      { lab: '3–3', sub: L3('travée 1', '边跨跨中', 'span 1'), bot: lay(P.bot1), top: lay(P.corner), st: st[0], skin: P.skin, lines: [L3('bas', '底筋', 'bottom') + ' : ' + B.beam(P.bot1), L3('haut', '通长筋', 'top') + ' : ' + B.beam(P.corner), B.st(st[0]) + (P.skin ? ` · G ${2 * P.skin.n}${B.sym}${P.skin.d}` : '')] },
      { lab: '4–4', sub: L3('appui B', 'B 支座', 'support B'), bot: lay(P.bot1).slice(0, 1), top: lay(P.topB), st: st[1], skin: P.skin, lines: [L3('haut', '负筋', 'top') + ' : ' + B.beam(P.topB), L3('bas', '底筋', 'bottom') + ' : ' + B.beam(P.bot1).replace(/.*/, s => s), B.st(st[1])] }
    ];
    const fl = Math.min(220, (bf - bW) / 2) * k, colW = bW * k + 2 * fl + 34;
    let x = 12 + fl, yMax = 0;
    items.forEach(it => { const y = section(p, x, 8, Object.assign({ b: bW, h: hH, hf: I.hs, bf, cb, skin: null, k }, it)); yMax = Math.max(yMax, y); x += colW; });
    p.T(6, yMax + 2, L3(`Enrobage ${cb} mm ; étriers fermés à 2 brins, crochets 135°.`, `保护层 ${cb} mm；双肢封闭箍筋，135° 弯钩。`, `Cover ${cb} mm; closed two-leg stirrups, 135° hooks.`), 2, 'start', { c: GREY });
    return { svg: svg(x - fl + 4, yMax + 5, p.s), scale: 20 };
  }

  // =====================================================================
  // 4. Élévations (ferraillage longitudinal)
  // =====================================================================
  function exOf(hReal, kx) { const need = 13 / (hReal * kx); return [1, 1.5, 2, 2.5, 3, 4, 5].find(e => e >= need) || 5; }
  function figPSElev(M) {
    const r = M.r, B = bt(r), I = r.inp.layout, cb = r.cov.beam, P = M.bars.ps, Pr = r.ps;
    const lnA = P.ln[0], lnB = Math.max(P.ln[0], P.ln[1] || P.ln[0]), U1 = M.U[1], bP = M.bP;
    const uEnd = Math.min(M.U[M.U.length - 1], U1 + bP / 2 + lnB / 3 + 1.0);
    const den = pick((uEnd + bP) * 1000, 150), kx = 1000 / den, ex = exOf(I.hS, kx / 1000), ky = kx * ex;
    const ox = 18, oy = 22, p = pen();
    const X = u => ox + (u + bP / 2) * kx, Yd = d => oy + d * ky;        // d : profondeur (m) sous le dessus de dalle
    const hs = M.hs, hS = M.hS, hP = M.hP;
    // béton : dalle + nervure, appuis (PP en coupe)
    p.R(X(-bP / 2), Yd(0), (uEnd + bP / 2) * kx, hs * ky, .35, FILL);
    p.R(X(-bP / 2), Yd(hs), (uEnd + bP / 2) * kx, (hS - hs) * ky, .35, FILL);
    [0, U1].forEach(u => p.R(X(u - bP / 2), Yd(0), bP * kx, Math.min(hP, hS * 1.35) * ky, .35, '#e4e0db'));
    p.brkV(X(uEnd), Yd(0) - 1.5, Yd(hS) + 1.5);
    const cbm = cb / 1000, dst = Math.max(...P.st.map(s => s.d)) / 1000;
    const yBot = Yd(hS - cbm - dst - .012), yTop = Yd(M.cs / 1000 + .012 + .012), yTop2 = yTop + 1;
    const bar = (u1, u2, y, w = .55) => p.L(X(u1), y, X(u2), y, w, RED);
    // ① bas travée 1, ② bas travée 2
    const row2 = Pr.rows.find(x => x.k === '2');
    bar(-bP / 2 + cbm, U1 + bP / 2 - cbm, yBot); p.L(X(-bP / 2 + cbm), yBot, X(-bP / 2 + cbm), yBot - 2.4, .55, RED);
    p.num(X(lnA * .3), yBot + 3.2, '1'); p.T(X(lnA * .3) + 2.4, yBot + 4, B.beam(P.bot), 2.2, 'start', { c: RED });
    if (row2) { bar(U1 - bP / 2 + cbm, uEnd, yBot - .7); p.num(X(U1 + lnB * .45), yBot + 3.2, '2'); p.T(X(U1 + lnB * .45) + 2.4, yBot + 4, B.beam(row2.bar), 2.2, 'start', { c: RED }); }
    // ③ chapeau d'about (ln/5), ④ chapeau sur B (ln/3 de chaque côté), ⑤ architecture 2C12
    const eA = bP / 2 + lnA / 5;
    p.P([[X(-bP / 2 + cbm), yTop + 6], [X(-bP / 2 + cbm), yTop], [X(eA), yTop]], .55, RED);
    p.num(X(eA * .55), yTop - 3, '3'); p.T(X(eA * .55) + 2.4, yTop - 2.2, B.beam(P.topA), 2.2, 'start', { c: RED });
    const b1 = U1 - bP / 2 - lnB / 3, b2 = U1 + bP / 2 + lnB / 3;
    bar(b1, b2, yTop); p.num(X(U1), yTop - 3, '4'); p.T(X(U1) + 2.4, yTop - 2.2, B.beam(P.topB), 2.2, 'start', { c: RED });
    bar(eA - .15, b1 + .15, yTop2, .4); p.num(X((eA + b1) / 2), yTop2 + 3, '5'); p.T(X((eA + b1) / 2) + 2.4, yTop2 + 3.8, `2${B.sym}12 (${L3('constructif', '架立', 'erection')})`, 2.1, 'start', { c: RED });
    // ⑥ étriers par zones
    const zones = [];
    let u = M.col / 2 + .05, last = null;
    for (; u < U1 - bP / 2 - .05;) { const s = u > U1 - lnA / 3 ? P.st[1].s : P.st[0].s; p.L(X(u), Yd(hs) + .4, X(u), Yd(hS) - .4, .12, RED); if (last !== s) zones.push([u, s]); last = s; u += s / 1000; }
    zones.push([U1 - bP / 2, null]);
    const zR = []; for (u = U1 + bP / 2 + .05; u < b2 + .1 && u < uEnd; u += P.st[2].s / 1000) p.L(X(u), Yd(hs) + .4, X(u), Yd(hS) - .4, .12, RED);
    const yz = Yd(hS) + 9;
    for (let i = 0; i < zones.length - 1; i++) { p.dimH(X(zones[i][0]), X(zones[i + 1][0]), yz, B.st({ d: P.st[i ? 1 : 0].d, s: zones[i][1] }), 0, 1.9); }
    p.dimH(X(U1 + bP / 2), X(Math.min(b2, uEnd)), yz, B.st(P.st[2]), 0, 1.9);
    void zR;
    // cotes et axes
    const yd = oy - 9;
    p.dimH(X(bP / 2), X(eA), yd, nf(lnA / 5 * 1000), 2).dimH(X(b1), X(U1 - bP / 2), yd, nf(lnB / 3 * 1000), 2).dimH(X(U1 + bP / 2), X(b2), yd, nf(lnB / 3 * 1000), 2);
    p.dimH(X(0), X(U1), yz + 7, nf((U1) * 1000), 2);
    p.dimV(X(uEnd) + 5, Yd(0), Yd(hS), nf(I.hS), 1.5);
    const lab = i => M.oY ? CIRC(i) : String.fromCharCode(65 + i);
    [0, U1].forEach((uu, i) => { p.L(X(uu), oy - 4, X(uu), yz + 11, .12, GREY, AX); p.bub(X(uu), yz + 14, lab(i), 2.4); });
    const W = X(uEnd) + 14, H = yz + 19;
    return { svg: svg(W, H, p.s), scale: den, ex };
  }

  function figPPElev(M) {
    const r = M.r, B = bt(r), I = r.inp.layout, cb = r.cov.beam, P = M.bars.pp;
    const V1 = M.V[1], l1 = M.lPP[0], l2 = M.lPP[1] || M.lPP[0], zE = V1 + l2 / 2, col = M.col;
    const den = pick((zE + col) * 1000, 150), kx = 1000 / den, ex = exOf(I.hP, kx / 1000), ky = kx * ex;
    const ox = 14, oy = 22, p = pen();
    const X = v => ox + (v + col / 2) * kx, Yd = d => oy + d * ky;
    const hs = M.hs, hP = M.hP, hS = M.hS;
    p.R(X(-col / 2), Yd(0), (zE + col / 2) * kx, hs * ky, .35, FILL);
    p.R(X(-col / 2), Yd(hs), (zE + col / 2) * kx, (hP - hs) * ky, .35, FILL);
    [0, V1].forEach(v => p.R(X(v - col / 2), Yd(0), col * kx, (hP + .35) * ky, .35, '#e4e0db'));
    p.brkV(X(zE), Yd(0) - 1.5, Yd(hP) + 1.5);
    // PS en coupe (pointillés)
    M.psV.filter(q => !q.grid && q.v < zE).forEach(q => p.R(X(q.v - M.bS / 2), Yd(0), M.bS * kx, hS * ky, .2, 'none', INK, DA));
    const cbm = cb / 1000, dst = Math.max(...P.st.map(s => s.d)) / 1000;
    const yB = Yd(hP - cbm - dst - .015), yB2 = yB - 1.1, yT = Yd(M.cs / 1000 + .035), yT2 = yT + 1.3;
    const bar = (a, b, y, w = .55) => p.L(X(a), y, X(b), y, w, RED);
    // ① bas travée 1 (lit 1), ①′ lit 2, ② bas travée 2
    bar(-col / 2 + cbm, V1 + .3, yB); p.L(X(-col / 2 + cbm), yB, X(-col / 2 + cbm), yB - 3, .55, RED);
    p.num(X(l1 * .25), yB + 3.3, '1'); p.T(X(l1 * .25) + 2.4, yB + 4.1, B.beam(P.bot1), 2.2, 'start', { c: RED });
    bar(V1 - .3, zE, yB2); p.num(X(V1 + l2 * .3), yB + 3.3, '2'); p.T(X(V1 + l2 * .3) + 2.4, yB + 4.1, B.beam(P.bot2), 2.2, 'start', { c: RED });
    // aciers hauts : ③ filants (recouvrement 150 avec ④), ④ chapeaux sur B (lit 1), ④′ lit 2
    const zA = V1 - .43 * l1, zB2 = V1 + .48 * l2, lap = .15;
    if (P.corner) {
      p.P([[X(-col / 2 + cbm), yT + 7], [X(-col / 2 + cbm), yT], [X(zA + lap), yT]], .5, RED); bar(zB2 - lap, zE, yT, .5);
      p.num(X(zA * .5), yT - 3, '3'); p.T(X(zA * .5) + 2.4, yT - 2.2, B.beam(P.corner), 2.2, 'start', { c: RED });
    }
    const LT = layers(P.topB, I.bP, cb, dst * 1000);
    bar(zA, zB2, yT + .6); p.num(X(V1) - 7, yT - 3, '4'); p.T(X(V1) - 4.8, yT - 2.2, LT.length > 1 ? `${LT[0].xs.length}${B.sym}${LT[0].d}` : B.beam(P.topB), 2.2, 'start', { c: RED });
    if (LT[1]) { bar(V1 - .30 * l1, V1 + .35 * l2, yT2 + .6); p.num(X(V1 - .15 * l1), yT2 + 3.6, '4′'); p.T(X(V1 - .15 * l1) + 2.4, yT2 + 4.4, `${LT[1].xs.length}${B.sym}${LT[1].d}`, 2.1, 'start', { c: RED }); }
    // ⑤ suspentes aux PS
    if (P.hang) {
      const top = yT + 1.2, bot = yB - 1.4, d = (bot - top) / Math.tan(P.alpha * Math.PI / 180) * (kx / ky), hw = (M.bS / 2 + .05) * kx;
      M.psV.filter(q => !q.grid && q.v < zE).forEach((q, i) => {
        const xc = X(q.v);
        p.P([[xc - hw - d - .4 * kx, top], [xc - hw - d, top], [xc - hw, bot], [xc + hw, bot], [xc + hw + d, top], [xc + hw + d + .4 * kx, top]], .45, '#c4302b');
        if (!i) { p.num(xc + hw + d + 3, top + 4.5, '5'); p.T(xc + hw + d + 5.2, top + 5.3, `${P.hang.n}${B.sym}${P.hang.d} (${P.alpha}°)`, 2.1, 'start', { c: RED }); }
      });
    }
    // ⑥ peau
    if (P.skin) { const ys = Yd(hs + (hP - hs) * .55); p.L(X(-col / 2 + cbm), ys, X(zE), ys, .3, RED, '2 1'); p.T(X(zE) - 2, ys - .8, `⑥ G ${2 * P.skin.n}${B.sym}${P.skin.d}`, 2, 'end', { c: RED }); }
    // ⑦ étriers par zones
    let z = col / 2 + .05;
    while (z < zE) {
      if (!(z > V1 - col / 2 - .05 && z < V1 + col / 2 + .05)) p.L(X(z), Yd(hs) + .5, X(z), Yd(hP) - .5, .1, RED);
      const s = z < V1 && z > V1 - l1 / 3 ? P.st[1].s : (z > V1 && z < V1 + l2 / 3 ? P.st[2].s : P.st[0].s); z += s / 1000;
    }
    const yz = Yd(hP) + 10;
    p.dimH(X(col / 2), X(V1 - l1 / 3), yz, B.st(P.st[0]), 0, 1.9).dimH(X(V1 - l1 / 3), X(V1 - col / 2), yz, B.st(P.st[1]), 0, 1.9).dimH(X(V1 + col / 2), X(V1 + l2 / 3), yz, B.st(P.st[2]), 0, 1.9).dimH(X(V1 + l2 / 3), X(zE), yz, B.st(P.st[0]), 0, 1.9);
    // cotes d'arrêt
    const yd = oy - 9;
    p.dimH(X(zA), X(V1), yd, nf((V1 - zA) * 1000), 2).dimH(X(V1), X(zB2), yd, nf((zB2 - V1) * 1000), 2);
    p.dimH(X(0), X(V1), yz + 7, nf(l1 * 1000), 2);
    p.dimV(X(zE) + 5, Yd(0), Yd(hP), nf(I.hP), 1.5);
    const lab = j => M.oY ? String.fromCharCode(65 + j) : CIRC(j);
    [0, V1].forEach((v, j) => { p.L(X(v), oy - 4, X(v), yz + 11, .12, GREY, AX); p.bub(X(v), yz + 14, lab(j), 2.4); });
    return { svg: svg(X(zE) + 14, yz + 19, p.s), scale: den, ex };
  }

  // =====================================================================
  // 5. Poutre principale : enveloppes M et V, épure d'arrêt (moments résistants)
  // =====================================================================
  function figPPDiagrams(M) {
    const r = M.r, Pp = r.pp, E = Pp.env, mt = r.m, B = bt(r), I = r.inp.layout, P = M.bars.pp;
    const ls = M.lPP, Ltot = ls.reduce((a, b) => a + b, 0), cumL = ls.reduce((o, v) => (o.push(o[o.length - 1] + v), o), [0]);
    const W0 = 150, ox = 22, kx = W0 / Ltot, p = pen();
    const Mabs = Math.max(...E.Msup.map(Math.abs), ...E.Mmax.flat().map(Math.abs), 1);
    const Vabs = Math.max(...E.Vmax.map(Math.abs), 1);
    const kM = 26 / Mabs, kV = 16 / Vabs;
    // ---- moments : positif vers le bas (côté tendu) ----
    const yM = 10 + Math.max(...E.Msup.map(m => -m), 0) * kM + 2;
    const X = x => ox + x * kx, YM = m => yM + m * kM;
    p.L(X(0), yM, X(Ltot), yM, .3);
    // enveloppe exacte : contour extérieur de tous les cas de charge (chaque diagramme est linéaire entre
    // deux points de calcul ; on ajoute les points où deux diagrammes se croisent, d'où les « coudes »)
    const ns = ls.length, diag = [], bx = [];
    for (let k = 0; k < (1 << ns); k++) {
      const pat = []; for (let i = 0; i < ns; i++) pat.push((k >> i) & 1);
      const rr = PL.RC.contBeam(ls, Pp.pos, pat.map((q, i) => Pp.G[i] + Pp.Q[i] * q)), d = [];
      ls.forEach((l, i) => { d.push(rr.Ms[i]); (Pp.pos[i] || []).forEach((a, j) => d.push(rr.Mp[i][j])); });
      d.push(rr.Ms[ns]); diag.push(d);
    }
    ls.forEach((l, i) => { bx.push(cumL[i]); (Pp.pos[i] || []).forEach(a => bx.push(cumL[i] + a)); }); bx.push(Ltot);
    const up = [], lo = [];
    for (let i = 0; i < bx.length - 1; i++) {
      const ts = [0];
      for (let a = 0; a < diag.length; a++) for (let c = a + 1; c < diag.length; c++) {
        const d0 = diag[a][i] - diag[c][i], d1 = diag[a][i + 1] - diag[c][i + 1]; if (d0 * d1 < 0) ts.push(d0 / (d0 - d1));
      }
      ts.sort((u, v) => u - v).forEach(t => {
        const x = bx[i] + (bx[i + 1] - bx[i]) * t, v = diag.map(d => d[i] + (d[i + 1] - d[i]) * t);
        up.push([x, Math.max(...v)]); lo.push([x, Math.min(...v)]);
      });
    }
    { const v = diag.map(d => d[d.length - 1]); up.push([Ltot, Math.max(...v)]); lo.push([Ltot, Math.min(...v)]); }
    // surface de l'enveloppe
    const poly = up.concat(lo.slice().reverse()).map(q => [X(q[0]), YM(q[1])]);
    p.P(poly.concat([poly[0]]), .1, 'none', '', 'rgba(158,27,27,.07)');
    p.P(up.map(q => [X(q[0]), YM(q[1])]), .45, INK);
    p.P(lo.map(q => [X(q[0]), YM(q[1])]), .45, INK, '1.4 .7');
    // valeurs
    ls.forEach((l, i) => { const j = E.Mmax[i][0] >= E.Mmax[i][1] ? 0 : 1, a = (Pp.pos[i] || [l / 2])[j]; p.T(X(cumL[i] + a), YM(E.Mmax[i][j]) + 3, nf(E.Mmax[i][j], 1), 2, 'middle'); });
    E.Msup.forEach((m, i) => { if (Math.abs(m) > 1) p.T(X(cumL[i]), YM(m) - 1.2, nf(m, 1), 2, 'middle'); });
    // moments résistants (épure d'arrêt)
    const Mu = (As, b, h0) => { if (!As) return 0; const x = mt.fy * As / (mt.a1 * mt.fc * b); return mt.fy * As * (h0 - x / 2) / 1e6; };
    const AsOf = b => b ? b.As || 0 : 0;
    const MuS1 = Mu(AsOf(P.bot1), Pp.bf, Pp.h01), MuS2 = Mu(AsOf(P.bot2), Pp.bf, Pp.h01);
    const LT = layers(P.topB, I.bP, r.cov.beam, 10), A = d => Math.PI * d * d / 4;
    const AsC = AsOf(P.corner), AsT1 = LT[0] ? LT[0].xs.length * A(LT[0].d) : AsOf(P.topB), AsT2 = LT[1] ? LT[1].xs.length * A(LT[1].d) : 0;
    const MuC = Mu(AsC, I.bP, Pp.h0B), MuT1 = Mu(AsT1, I.bP, Pp.h0B), MuT12 = Mu(AsT1 + AsT2, I.bP, Pp.h0B);
    const hl = (x1, x2, m, c, t, below) => { p.L(X(x1), YM(m), X(x2), YM(m), .35, c); if (t) p.T(X(x2) - .5, YM(m) + (below ? 2.6 : -.8), t, 1.9, 'end', { c }); };
    ls.forEach((l, i) => { const x0 = cumL[i], end = i === 0 || i === ls.length - 1; hl(x0 + .05 * l, x0 + .95 * l, end ? MuS1 : MuS2, RED, (i < 2 ? `Mu = ${nf(end ? MuS1 : MuS2, 0)}` : ''), true); });
    for (let i = 1; i < ls.length; i++) {
      const x = cumL[i], zA = x - .43 * ls[i - 1], zB = x + .48 * ls[i];
      hl(zA, zB, -MuT1, RED, i === 1 ? `Mu(④) = ${nf(MuT1, 0)}` : '');
      if (AsT2) hl(x - .30 * ls[i - 1], x + .35 * ls[i], -MuT12, RED, i === 1 ? `Mu(④+④′) = ${nf(MuT12, 0)}` : '');
      p.L(X(zA), YM(-MuT1) - 1.5, X(zA), yM, .12, GREY, '1 .6'); p.L(X(zB), YM(-MuT1) - 1.5, X(zB), yM, .12, GREY, '1 .6');
    }
    if (Pp.MB) for (let i = 1; i < ls.length; i++) { const x = cumL[i], m = -Math.abs(Pp.MB), w = (M.bP / 2) * kx + 1.2; p.L(X(x) - w, YM(m), X(x) + w, YM(m), .5, INK); if (i === 1) p.T(X(x) + w + .6, YM(m) + .8, L3('nu', '支座边', 'face') + ' ' + nf(Math.abs(Pp.MB), 1), 1.9, 'start'); }
    if (MuC) hl(0, Ltot, -MuC, '#c4302b', `Mu(③) = ${nf(MuC, 0)}`);
    p.T(X(0) - 2, yM + 1, 'M', 2.6, 'end', { w: 700 }); p.T(X(0) - 2, yM + 4, 'kN·m', 1.8, 'end', { c: GREY });
    // ---- efforts tranchants ----
    const yV0 = YM(Math.max(...E.Mmax.flat(), MuS1)) + 8 + Vabs * kV;
    const YV = v => yV0 - v * kV;
    p.L(X(0), yV0, X(Ltot), yV0, .3);
    ls.forEach((l, i) => {
      const x0 = cumL[i], pos = [0].concat(Pp.pos[i] || [], [l]), np = pos.length - 2;
      const Pf = (Pp.G[i] || 0) + (Pp.Q[i] || 0), Pg = Pp.G[i] || 0;
      const upS = [], loS = [];
      for (let j = 0; j <= np; j++) {
        upS.push(Math.max(E.VlMax[i] - j * Pf, E.VrMax[i] + (np - j) * Pg));
        loS.push(Math.min(E.VlMin[i] - j * Pg, E.VrMin[i] + (np - j) * Pf));
      }
      const stp = (vals, da) => { const pts = []; vals.forEach((v, j) => { pts.push([X(x0 + pos[j]), YV(v)], [X(x0 + pos[j + 1]), YV(v)]); }); p.P([[X(x0), yV0]].concat(pts, [[X(x0 + l), yV0]]), .4, INK, da); };
      stp(upS, ''); stp(loS, '1.4 .7');
      p.T(X(x0) + 1, YV(upS[0]) - .8, nf(E.VlMax[i], 1), 1.9, 'start'); p.T(X(x0 + l) - 1, YV(loS[np]) + 2.6, nf(E.VrMin[i], 1), 1.9, 'end');
    });
    p.T(X(0) - 2, yV0 + 1, 'V', 2.6, 'end', { w: 700 }); p.T(X(0) - 2, yV0 + 4, 'kN', 1.8, 'end', { c: GREY });
    // axes et portées
    const yA = yV0 + Vabs * kV + 6;
    cumL.forEach((x, i) => { p.L(X(x), 6, X(x), yA - 3, .12, GREY, AX); p.bub(X(x), yA, M.oY ? String.fromCharCode(65 + i) : CIRC(i), 2.3); });
    ls.forEach((l, i) => p.dimH(X(cumL[i]), X(cumL[i + 1]), yA + 6, nf(l * 1000), 0, 2));
    // légende
    const yl = yA + 11; p.L(X(0), yl, X(0) + 8, yl, .45); p.T(X(0) + 9.5, yl + .7, L3('enveloppe max', '包络上限', 'max envelope'), 2, 'start');
    p.L(X(0) + 36, yl, X(0) + 44, yl, .45, INK, '1.4 .7'); p.T(X(0) + 45.5, yl + .7, L3('enveloppe min', '包络下限', 'min envelope'), 2, 'start');
    p.L(X(0) + 74, yl, X(0) + 82, yl, .35, RED); p.T(X(0) + 83.5, yl + .7, L3('moment résistant des barres (épure d’arrêt)', '抵抗弯矩图（材料图）', 'resisting moment of bars'), 2, 'start', { c: RED });
    return { svg: svg(ox + W0 + 8, yl + 4, p.s) };
  }

  // =====================================================================
  function all(r) {
    if (!r || !r.pp || !r.qty || !PL.scene3d) return [];
    const M = PL.scene3d.model(r);
    const out = [], add = (id, ch, title, sub, fn, view) => { try { const d = fn(M); out.push({ id, ch, title, sub: typeof sub === 'function' ? sub(d) : sub, svg: d.svg, view }); } catch (e) { if (root.console) console.warn('drawing', id, e); } };
    const sc = d => d.scale ? '1/' + d.scale : '';
    const scE = d => L3(`horizontale 1/${d.scale}${d.ex > 1 ? ` ; verticale dilatée ×${nf(d.ex, 1)}` : ''}`, `水平 1:${d.scale}${d.ex > 1 ? `；竖向放大 ${nf(d.ex, 1)} 倍` : ''}`, `horizontal 1/${d.scale}${d.ex > 1 ? `; vertical ×${nf(d.ex, 1)}` : ''}`);
    add('layout', 'layout', L3('Plan de disposition : axes, poutres et portées', '结构布置图（轴网、梁及跨度）', 'Layout plan: axes, beams and spans'), d => L3('échelle ', '比例 ', 'scale ') + sc(d), figLayout, 'top');
    if (M.bars) {
      add('slabPlan', 'slab', L3('Dalle B1 : plan de ferraillage (bande de rive et bande centrale)', '板 B1 配筋平面图（边区板带与中间板带）', 'Slab B1: reinforcement plan (edge and middle strips)'), d => L3('échelle ', '比例 ', 'scale ') + sc(d), figSlabPlan, 'slabR');
      add('slabSec', 'slab', L3('Dalle B1 : coupes 1–1 et 2–2', '板 B1 剖面 1–1、2–2', 'Slab B1: sections 1–1 and 2–2'), '1/5', figSlabSections, 'slabR');
      add('psElev', 'ps', L3('Poutre secondaire CL1 : ferraillage longitudinal (travée 1 et appui B)', '次梁 CL1 纵向配筋图（边跨及 B 支座）', 'Secondary beam CL1: longitudinal reinforcement'), scE, figPSElev, 'psR');
      add('psSec', 'ps', L3('Poutre secondaire CL1 : coupes transversales', '次梁 CL1 截面配筋', 'Secondary beam CL1: cross-sections'), '1/20', M2 => figSections(M2, 'ps'), 'psR');
      add('ppDiag', 'pp', L3('Poutre principale ZL1 : enveloppes M et V et épure d’arrêt des barres', '主梁 ZL1 弯矩、剪力包络图及抵抗弯矩图', 'Main beam ZL1: M and V envelopes, bar curtailment'), L3('enveloppe exacte (tous les cas de charge, coudes compris) ; valeurs aux points de calcul', '精确包络线（全部荷载组合，含转折点）；标注为计算点数值', 'exact envelope (all load cases, kinks included); values at design points'), figPPDiagrams, 'supB');
      add('ppElev', 'pp', L3('Poutre principale ZL1 : ferraillage longitudinal (travée 1, appui B, demi-travée 2)', '主梁 ZL1 纵向配筋图（边跨、B 支座及半跨）', 'Main beam ZL1: longitudinal reinforcement'), scE, figPPElev, 'ppR');
      add('ppSec', 'pp', L3('Poutre principale ZL1 : coupes transversales', '主梁 ZL1 截面配筋', 'Main beam ZL1: cross-sections'), '1/20', M2 => figSections(M2, 'pp'), 'sect');
    }
    return out;
  }

  PL.drawings = { all };
})(typeof self !== 'undefined' ? self : globalThis);
