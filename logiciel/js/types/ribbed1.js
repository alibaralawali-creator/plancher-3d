/* Type 1 — Plancher nervuré unidirectionnel (单向板肋梁楼盖).
   Interface commune à tous les types :  design(input, opts) → résultats (+ r.steps si opts.note).
   Méthode (consignes de l'enseignant, BA.pdf / exemple 11.1) :
     - combinaison 1,3G + 1,3Q (×γL sur Q) ;
     - dalle et poutres secondaires (PS) : redistribution plastique, coefficients « coulé avec la poutre »,
       travée de rive l0 = ln (pas de murs en maçonnerie) ;
     - poutre principale (PP) : calcul élastique (équation des trois moments, toutes les dispositions de Q).
   Le chiffrage reprend exactement la méthode de rapport/optimisation/optim.py. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const { GB, RC } = PL;
  const { area, flex, stirrups, fitRows, slabBar, beamBars, barsUp, deqOf, stirrupBars, crack, stiffness, contBeam, envelope } = RC;
  const STEEL_RHO = 7850;                      // kg/m³
  const sum = a => a.reduce((x, y) => x + y, 0);
  const max = a => Math.max.apply(null, a), min = a => Math.min.apply(null, a);

  const DEFAULTS = {
    type: 'ribbed1',
    title: '',
    grid: { x: [7500, 7500, 7500, 7500, 7500], y: [8100, 8100, 8100] },     // mm
    loads: { qk: 10, finish: 0.60, plasterT: 15, plasterG: 17, gc: 25, psiQ: 0.8 },
    factors: { gG: 1.3, gQ: 1.3 },
    mat: { concrete: 'C40', steel: 'HRB400', stirrup: 'HPB300' },
    col: 400, env: 'I', life: 50, hsMin: 70,
    prices: { conc: 600, steel: 5800, form: 70 },
    layout: { orient: 'Y', nsub: 3, hs: 90, bS: 250, hS: 550, bP: 300, hP: 850 },
    options: { sls: true, slsInCost: true },
    // Armatures retenues dans le rapport et sur les plans (choix du projeteur, après ELS).
    // Elles ne s'appliquent qu'à ce projet (clé = géométrie + charges) ; le logiciel les vérifie.
    // Poutres : lits séparés par « / » (1er lit = lit extérieur), barres d'un même lit par « + ».
    bars: {
      slab: { A: [8, 180], '1': [10, 200], B: [10, 200], '2': [[8, 180], [8, 200]], C: [[8, 160], [8, 200]] },
      ps: { A: '2C20', '1': '3C22', B: '3C25', '2': '3C20', C: '3C22' },
      pp: { span: '4C32/2C25', B: '2C25+1C32/3C32', span2: '4C25', top: '2C25', skin: '3C12', hang: '2C20' }
    }
  };
  const sigOf = inp => [inp.layout.orient, inp.layout.nsub, inp.layout.hs, inp.layout.bS, inp.layout.hS, inp.layout.bP, inp.layout.hP,
    inp.grid.x.join('x'), inp.grid.y.join('x'), inp.col, inp.loads.qk, inp.loads.finish, inp.factors.gG, inp.factors.gQ, inp.mat.concrete, inp.mat.steel, inp.env, inp.life].join('|');
  DEFAULTS.bars.key = sigOf(DEFAULTS);
  /** « 2C25+1C32/3C32 » → objet barre (mêmes champs que beamBars ; `parts` si un lit mélange deux diamètres). */
  function parseBeam(t) {
    const rows = t.split('/').map(rw => rw.split('+').map(p => { const k = p.trim().match(/^(\d+)\D+(\d+)$/); return [+k[1], +k[2]]; }));
    const all = [].concat.apply([], rows);
    const b = { As: sum(all.map(([n, d]) => area(n, d))), rows: rows.length, imposed: true };
    if (rows.every(rw => rw.length === 1)) {
      b.n = rows[0][0][0]; b.d = rows[0][0][1];
      if (rows[1]) { b.n2 = rows[1][0][0]; b.d2 = rows[1][0][1]; } else b.per = b.n;
    } else { b.parts = rows; b.n = sum(all.map(p => p[0])); b.d = Math.max.apply(null, all.map(p => p[1])); }
    return b;
  }
  const slabOf = ([d, s]) => ({ d, s, As: area(1, d) * 1000 / s, imposed: true });

  // Coefficients de moment (redistribution plastique), appuis coulés avec la poutre
  function slabCoefs(n) {
    const c = [['A', -1 / 16], ['1', 1 / 14], ['B', n === 2 ? -1 / 10 : -1 / 11]];
    if (n >= 3) c.push(['2', 1 / 16]);
    if (n >= 4) c.push(['C', -1 / 14]);
    return c;
  }
  function beamCoefs(n) {
    const c = [['A', -1 / 24], ['1', 1 / 14], ['B', n === 2 ? -1 / 10 : -1 / 11]];
    if (n >= 3) c.push(['2', 1 / 16]);
    if (n >= 4) c.push(['C', -1 / 14]);
    return c;
  }
  const FRAC = { '1/14': 1 / 14, '1/16': 1 / 16 };
  const fracTxt = c => { const d = Math.round(1 / Math.abs(c)); return (c < 0 ? '−' : '') + '1/' + d; };

  /** Longueur caractéristique pour chaque position de coefficient (portées inégales). */
  function lnFor(k, ln) {
    const n = ln.length, ends = [ln[0], ln[n - 1]];
    if (k === 'A' || k === '1') return max(ends);
    if (k === 'B') return max([ln[0], ln[1], ln[n - 1], ln[n - 2]]);
    const inner = ln.slice(1, n - 1);
    return max(inner.length ? inner : ln);
  }

  function design(inp, opts) {
    opts = opts || {};
    const fast = !!opts.fast;
    const m = GB.materials(inp.mat);
    const cov = GB.cover(inp.env, inp.mat.concrete, inp.life);
    const cs = cov.slab, cb = cov.beam;
    const gL = GB.gammaL(inp.life);
    const ld = inp.loads, f = inp.factors, P = inp.prices;
    const L = inp.layout, nsub = L.nsub, hs = L.hs, bS = L.bS, hS = L.hS, bP = L.bP, hP = L.hP;
    const col = inp.col / 1000;
    const gx = inp.grid.x.map(v => v / 1000), gy = inp.grid.y.map(v => v / 1000);
    const LX = sum(gx), LY = sum(gy), A = LX * LY;
    const LPP = L.orient === 'Y' ? gy : gx, LPS = L.orient === 'Y' ? gx : gy;
    const nPP = LPP.length, nPS = LPS.length;
    const sI = LPP.map(l => l / nsub), s = max(sI), sMin = min(sI);
    const nLinesPS = nPP * nsub + 1, lenPS = sum(LPS);
    const nLinesPP = nPS + 1, lenPP = sum(LPP);
    const plaster = ld.plasterG * ld.plasterT / 1000;      // kN/m²
    const gQ = f.gQ * gL, gG = f.gG;

    const r = { type: 'ribbed1', ok: true, predimOk: true, slsOk: true, why: [], checks: [], warn: [], inp, m, cov, gL,
      geo: { LX, LY, A, LPP, LPS, nPP, nPS, s, sI, nsub, nLinesPS, nLinesPP, lenPS, lenPP } };
    const IMP = inp.bars && inp.bars.key === sigOf(inp) ? inp.bars : null;
    r.imposed = !!IMP;
    const check = (id, ok, data, kind) => { r.checks.push(Object.assign({ id, ok, kind: kind || 'uls' }, data || {})); if (!ok) { if (kind === 'predim') r.predimOk = false; else if (kind === 'sls') r.slsOk = false; else if (kind !== 'warn') r.ok = false; r.why.push(id); } return ok; };
    const stop = () => fast && !(r.ok && r.predimOk && r.slsOk);

    if (nPP < 2 || nPS < 2) { check('spans2', false); return finish(r); }

    // ---------------- Pré-dimensionnement (méthode du rapport) ----------------
    const LPSmax = max(LPS), LPPmax = max(LPP);
    check('oneWay', min(LPS) / s >= 2, { v: min(LPS) / s }, 'predim');
    check('hsMin', hs >= Math.max(inp.hsMin, s * 1000 / 30), { v: hs, lim: Math.max(inp.hsMin, s * 1000 / 30) }, 'predim');
    check('hS', LPSmax * 1000 / 18 - 1 <= hS && hS <= LPSmax * 1000 / 12 + 1, { v: hS, a: LPSmax * 1000 / 18, b: LPSmax * 1000 / 12 }, 'predim');
    check('bS', hS / 3 - 1 <= bS && bS <= hS / 2 + 1, { v: bS, a: hS / 3, b: hS / 2 }, 'predim');
    check('hP', LPPmax * 1000 / 14 - 1 <= hP && hP <= LPPmax * 1000 / 8 + 1, { v: hP, a: LPPmax * 1000 / 14, b: LPPmax * 1000 / 8 }, 'predim');
    check('bP', hP / 3 - 1 <= bP && bP <= hP / 2 + 1 && bP <= inp.col, { v: bP, a: hP / 3, b: Math.min(hP / 2, inp.col) }, 'predim');
    check('hPhS', hP - hS >= 150, { v: hP - hS }, 'predim');
    const uneq = a => max(a) / min(a) - 1;
    check('eqPS', uneq(LPS) <= 0.10 + 1e-9, { v: uneq(LPS) });
    check('eqSlab', uneq(sI) <= 0.10 + 1e-9, { v: uneq(sI) });
    if (stop()) return finish(r);

    // ================= DALLE =================
    const S = r.slab = {};
    S.gk = ld.finish + ld.gc * hs / 1000 + plaster;
    S.q = gG * S.gk + gQ * ld.qk;
    S.l0 = s - bS / 1000; S.ql2 = S.q * S.l0 * S.l0; S.h0 = hs - (cs + 5);
    S.Asmin = m.rhomin * 1000 * hs;
    const nsl = nsub * nPP;
    S.nsl = nsl; S.rows = []; S.As = {};
    for (const [k, c] of slabCoefs(nsl)) {
      const M = c * S.ql2, red = (k === '2' || k === 'C');
      const r1 = flex(Math.abs(M), 1000, S.h0, m);
      const r2 = red ? flex(0.8 * Math.abs(M), 1000, S.h0, m) : null;
      const okXi = check('slabXi_' + k, r1.xi !== null && r1.xi <= 0.35, { v: r1.xi });
      const req = okXi ? Math.max(r1.As, S.Asmin) : NaN;
      const reqm = okXi ? (red ? Math.max(r2.As, S.Asmin) : req) : NaN;
      S.As[k] = red ? 0.4 * req + 0.6 * reqm : req;          // moyenne pondérée bande de rive / centrale
      S.rows.push({ k, c, M, r1, r2, req, reqm, red });
      if (stop()) return finish(r);
    }
    if (!r.ok) return finish(r);
    S.rows.forEach(x => { x.be = slabBar(x.req); x.bm = x.red ? slabBar(x.reqm) : x.be; });
    if (IMP && IMP.slab) S.rows.forEach(x => {
      const sp = IMP.slab[x.k]; if (!sp) return;
      const [e, c] = Array.isArray(sp[0]) ? sp : [sp, sp], be = slabOf(e), bm = x.red ? slabOf(c) : be;
      if (check('impSlab_' + x.k, be.As >= x.req - 1e-6 && bm.As >= x.reqm - 1e-6, { v: be.As, lim: x.req }, 'warn')) { x.beAuto = x.be; x.bmAuto = x.bm; x.be = be; x.bm = bm; }
    });
    S.dist = Math.max(0.0015 * 1000 * hs, 0.15 * max(Object.values(S.As)), 251);

    // ================= POUTRE SECONDAIRE =================
    const B2 = r.ps = {};
    const gSof = sp => S.gk * sp + ld.gc * bS / 1000 * (hS - hs) / 1000 + plaster * (hS - hs) / 1000 * 2;
    B2.gk = gSof(s); B2.qk = ld.qk * s;
    B2.gSlab = S.gk * s; B2.gRib = ld.gc * bS / 1000 * (hS - hs) / 1000; B2.gPl = plaster * (hS - hs) / 1000 * 2;
    B2.q = gG * B2.gk + gQ * B2.qk;
    B2.ln = LPS.map(l => l - bP / 1000);
    B2.h0 = hS - (cb + 20);
    B2.bf = Math.min(min(B2.ln) * 1000 / 3, bS + (sMin * 1000 - bS));
    B2.Mf = m.a1 * m.fc * B2.bf * hs * (B2.h0 - hs / 2) / 1e6;
    B2.Asmin = m.rhomin * bS * hS;
    B2.rows = []; B2.As = {};
    for (const [k, c] of beamCoefs(nPS)) {
      const ln = lnFor(k, B2.ln), M = c * B2.q * ln * ln, top = c < 0, b = top ? bS : B2.bf;
      const rr = flex(Math.abs(M), b, B2.h0, m);
      const row = { k, c, ln, M, b, r: rr, top };
      B2.rows.push(row);
      if (!check('psSec_' + k, rr.xi !== null)) { if (stop()) return finish(r); continue; }
      if (k === 'B' || k === 'C') check('psXi_' + k, rr.xi <= 0.35, { v: rr.xi });
      if (!top) check('psT_' + k, Math.abs(M) <= B2.Mf, { v: Math.abs(M), lim: B2.Mf });
      row.As = Math.max(rr.As, B2.Asmin);
      check('psFit_' + k, fitRows(row.As, bS, top ? 25 : 22, top, top ? 1 : 2, cb));
      B2.As[k] = row.As;
      if (stop()) return finish(r);
    }
    if (!r.ok) return finish(r);
    B2.rows.forEach(x => { x.bar = beamBars(x.As, bS, x.top, cb, x.top ? 1 : 2); });
    if (IMP && IMP.ps) B2.rows.forEach(x => {
      const t = IMP.ps[x.k]; if (!t) return; const b = parseBeam(t);
      if (check('impPS_' + x.k, b.As >= x.As - 1e-6, { v: b.As, lim: x.As }, 'warn')) { x.barAuto = x.bar; x.bar = b; }
    });
    const lnMax = max(B2.ln);
    B2.V = [['AR', 0.50, lnFor('1', B2.ln)], ['BL', 0.55, lnFor('B', B2.ln)], ['BR', 0.55, lnFor('B', B2.ln)]]
      .map(([n, a, ln]) => ({ n, a, V: a * B2.q * ln }));
    B2.VS = 0.55 * B2.q * lnMax;
    B2.st = stirrups(B2.VS, bS, B2.h0, hS, m);
    if (!check('psV', B2.st.ok, { v: B2.VS, lim: B2.st.Vmax })) return finish(r);
    B2.V.forEach(x => { const st = stirrups(x.V, bS, B2.h0, hS, m); x.st = st; x.bar = stirrupBars(st.need, st.smax); x.Vcs = st.Vc + m.fyv * x.bar.v * B2.h0 / 1e3; });
    B2.asvMin = Math.max(0.24 * m.ft / m.fyv * bS, 2 * 28.3 / 250);
    B2.hw = B2.h0 - hs;
    if (B2.hw >= 450) B2.skin = skinBars(bS, B2.hw);

    // ================= POUTRE PRINCIPALE =================
    const B1 = r.pp = {};
    let Ltrib = 0;
    for (let i = 1; i < nPS; i++) Ltrib = Math.max(Ltrib, (LPS[i - 1] + LPS[i]) / 2);
    B1.Ltrib = Ltrib;
    B1.Gk = sI.map(sp => gSof(sp) * Ltrib + ld.gc * bP / 1000 * (hP - hs) / 1000 * sp + plaster * (hP - hs) / 1000 * sp * 2);
    B1.GkSec = sI.map(sp => gSof(sp) * Ltrib);
    B1.Qk = sI.map(sp => ld.qk * Ltrib * sp);
    B1.G = B1.Gk.map(v => gG * v); B1.Q = B1.Qk.map(v => gQ * v);
    B1.pos = sI.map(sp => { const p = []; for (let j = 1; j < nsub; j++) p.push(sp * j); return p; });
    const env = B1.env = envelope(LPP, B1.pos, B1.G, B1.Q);
    B1.Gonly = contBeam(LPP, B1.pos, B1.G);
    B1.V0 = max(B1.G.map((g, i) => (g + B1.Q[i]) * (nsub - 1) / 2));
    B1.MBaxis = max(env.Msup.map(Math.abs));
    B1.iB = env.Msup.map(Math.abs).indexOf(B1.MBaxis);
    B1.MB = B1.MBaxis - B1.V0 * col / 2;
    B1.bf = Math.min(min(LPP) * 1000 / 3, bP + (min(LPS) * 1000 - bP));
    B1.h02 = hP - (cb + 45); B1.h0B = hP - (cb + 70); B1.h01 = hP - (cb + 20);
    B1.Mspan = max(env.Mmax.map(max));
    B1.iSpan = env.Mmax.map(max).indexOf(B1.Mspan);
    B1.MnegSpan = -min(env.Mmin.map(min));
    B1.Mf = m.a1 * m.fc * B1.bf * hs * (B1.h02 - hs / 2) / 1e6;
    B1.Asmin = m.rhomin * bP * hP;
    if (!check('ppT', B1.Mspan <= B1.Mf, { v: B1.Mspan, lim: B1.Mf }) && stop()) return finish(r);
    B1.rSpan = flex(B1.Mspan, B1.bf, B1.h02, m);
    B1.rB = flex(B1.MB, bP, B1.h0B, m);
    if (!check('ppXiB', B1.rB.xi !== null && B1.rB.xi <= m.xib, { v: B1.rB.xi, lim: m.xib }) || B1.rSpan.xi === null) { r.ok = false; return finish(r); }
    B1.AsSpan = Math.max(B1.rSpan.As, B1.Asmin); B1.AsB = Math.max(B1.rB.As, B1.Asmin);
    check('ppFitB', fitRows(B1.AsB, bP, 32, true, 2, cb));
    check('ppFitS', fitRows(B1.AsSpan, bP, 28, false, 2, cb));
    if (stop()) return finish(r);
    B1.rNeg = flex(Math.max(B1.MnegSpan, 1e-6), bP, B1.h01, m);
    B1.AsT = Math.max(B1.rNeg.As || 0, 2 * 490.9);
    B1.VP = max(env.Vmax);
    B1.st = stirrups(B1.VP, bP, B1.h0B, hP, m);
    if (!check('ppV', B1.st.ok, { v: B1.VP, lim: B1.st.Vmax })) return finish(r);
    B1.asvMin = Math.max(0.24 * m.ft / m.fyv * bP, 2 * 50.3 / 250);
    B1.alpha = hP <= 800 ? 45 : 60;
    const sinA = Math.sin(B1.alpha * Math.PI / 180);
    B1.F = max(sI.map(sp => gG * gSof(sp) * Ltrib + gQ * ld.qk * Ltrib * sp));
    B1.Asb = B1.F * 1e3 / (2 * m.fy * sinA);
    B1.hw = B1.h02 - hs;
    // Sections de contrôle pour la note (moments par travée, efforts tranchants par appui)
    B1.spans = LPP.map((l, i) => ({ i, l, Mmax: max(env.Mmax[i]), Mmin: min(env.Mmin[i]) }));
    B1.supports = env.Msup.map((M, i) => ({ i, M }));
    B1.shear = [
      { n: 'A', V: Math.abs(env.VlMax[0]), h0: B1.h01 },
      { n: 'BL', V: Math.abs(env.VrMin[0]), h0: B1.h0B },
      { n: 'BR', V: Math.abs(env.VlMax[1]), h0: B1.h0B }
    ];
    B1.shear.forEach(x => { x.st = stirrups(x.V, bP, x.h0, hP, m); x.bar = x.st.need ? stirrupBars(x.st.need, x.st.smax) : null; if (x.bar) x.Vcs = x.st.Vc + m.fyv * x.bar.v * x.h0 / 1e3; });
    B1.barSpan = beamBars(B1.AsSpan, bP, false, cb, 2);
    B1.barB = beamBars(B1.AsB, bP, true, cb, 2);
    B1.barT = beamBars(B1.AsT, bP, true, cb, 1);
    B1.hang = hangerBars(B1.Asb);
    B1.sz = 2 * (hP - hS) + 3 * bS;
    if (B1.hw >= 450) B1.skin = skinBars(bP, B1.h01 - hs);      // hw = h0 − hf (section en T), comme le rapport
    if (IMP && IMP.pp) {
      const P = IMP.pp, imp = (key, t, need, set) => { if (!t) return; const b = parseBeam(t); if (check('impPP_' + key, b.As >= need * (1 - 1e-3), { v: b.As, lim: need }, 'warn')) set(b); };
      imp('span', P.span, B1.AsSpan, b => { B1.barSpanAuto = B1.barSpan; B1.barSpan = b; });
      imp('B', P.B, B1.AsB, b => { B1.barBAuto = B1.barB; B1.barB = b; });
      imp('top', P.top, B1.AsT, b => { B1.barT = b; });
      imp('hang', P.hang, B1.Asb, b => { B1.hang = b; });
      if (B1.skin) imp('skin', P.skin, B1.skin.req, b => { B1.skin = Object.assign({ req: B1.skin.req }, b); });
      if (P.span2) B1.barSpan2 = parseBeam(P.span2);
    }
    // vérifications « dans la note » (sections particulières), sans incidence sur le chiffrage
    B1.secs = [
      { id: 'span1', M: B1.spans[0].Mmax, b: B1.bf, h0: B1.h01 },
      { id: 'supB', M: -B1.MB, b: bP, h0: B1.h0B },
      { id: 'span2p', M: nPP > 2 ? B1.spans[1].Mmax : null, b: B1.bf, h0: B1.h01 },
      { id: 'span2n', M: nPP > 2 ? B1.spans[1].Mmin : null, b: bP, h0: B1.h01 }
    ].filter(x => x.M !== null).map(x => Object.assign(x, { r: flex(Math.abs(x.M), x.b, x.h0, m) }));
    if (B1.barSpan2) { const s2 = B1.secs.find(x => x.id === 'span2p'); if (!s2 || !check('impPP_span2', B1.barSpan2.As >= Math.max(s2.r.As || 0, B1.Asmin) - 1e-6, { v: B1.barSpan2.As }, 'warn')) delete B1.barSpan2; }

    // ================= ÉTATS LIMITES DE SERVICE =================
    const useSls = inp.options && inp.options.sls;
    if (useSls || !fast) sls(r, inp, m, cs, cb, gSof, plaster);
    if (stop()) return finish(r);

    // ================= QUANTITÉS ET COÛT (méthode optim.py) =================
    const inCost = useSls && inp.options.slsInCost && r.slsOk;
    const asS = k => (inCost && r.slsAs && r.slsAs.slab[k]) ? Math.max(S.As[k], r.slsAs.slab[k]) : S.As[k];
    const asPS = k => (inCost && r.slsAs && r.slsAs.ps[k]) ? Math.max(B2.As[k], r.slsAs.ps[k]) : B2.As[k];
    const asPPs = (inCost && r.slsAs && r.slsAs.pp.span) ? Math.max(B1.AsSpan, r.slsAs.pp.span) : B1.AsSpan;
    const asPPb = (inCost && r.slsAs && r.slsAs.pp.B) ? Math.max(B1.AsB, r.slsAs.pp.B) : B1.AsB;
    const Q = r.qty = {};
    // dalle
    const sl1 = asS('1'), sl2 = S.As['2'] !== undefined ? asS('2') : sl1;
    const bot = (2 * sl1 + (nsl - 2) * sl2) / nsl;
    const slC = S.As.C !== undefined ? S.As.C : S.As.B;
    const topA = (2 * S.As.A * 0.5 + 2 * asS('B') + (nsl - 3) * slC) / nsl;
    const topLen = (S.l0 / 2 + bS / 1000) / s;
    Q.steelSlab = (bot * 1.05 + topA * topLen + S.dist * 1.0 + 251 * 0.3) * 1e-6 * STEEL_RHO * A;
    Q.concSlab = A * hs / 1000;
    // poutres secondaires (par file)
    const spanK = i => (i === 0 || i === nPS - 1) ? '1' : '2';
    const supK = i => (i === 1 || i === nPS - 1) ? 'B' : 'C';
    let Lb = 0, Lt = 0, Le = 0;
    for (let i = 0; i < nPS; i++) { Lb += asPS(spanK(i)) * LPS[i] * 1.08; Le += 2 * 113.1 * B2.ln[i] / 3; }
    for (let i = 1; i < nPS; i++) { const lnS = Math.max(B2.ln[i - 1], B2.ln[i]); Lt += asPS(supK(i)) * (2 * lnS / 3 + bP / 1000); }
    Lt += B2.As.A * (B2.ln[0] / 3 + 0.5) + B2.As.A * (B2.ln[nPS - 1] / 3 + 0.5);
    const LkS = B2.hw >= 450 ? 2 * Math.max(0.001 * bS * B2.hw, 2 * 113.1) * lenPS : 0;
    const perimS = 2 * (bS + hS) / 1000 - 8 * 0.028;
    const LstS = ((B2.st.need + 2 * B2.asvMin) / 3) * perimS / 2 * lenPS;
    Q.steelPS = (Lb + Lt + Le + LkS + LstS) * 1e-6 * STEEL_RHO * nLinesPS;
    Q.concPS = bS / 1000 * (hS - hs) / 1000 * lenPS * nLinesPS;
    // poutres principales (par file)
    const nHang = (nsub - 1) * nPP;
    const Lhang = 2 * (hP - 100) / 1000 / sinA + 2 * 0.5 + bS / 1000;
    let supLen = 0; for (let i = 1; i < nPP; i++) supLen += (LPP[i - 1] + LPP[i]) / 2;
    const LbP = asPPs * lenPP * 1.05;
    const LtP = asPPb * 0.8 * supLen + B1.AsT * lenPP * 1.05;
    const LkP = B1.hw >= 450 ? 2 * Math.max(0.001 * bP * B1.hw, 2 * 113.1) * lenPP : 0;
    const perimP = 2 * (bP + hP) / 1000 - 8 * 0.03;
    const LstP = ((B1.st.need + 2 * B1.asvMin) / 3) * perimP / 2 * lenPP;
    const Lh = B1.Asb * Lhang * nHang;
    Q.steelPP = (LbP + LtP + LkP + LstP + Lh) * 1e-6 * STEEL_RHO * nLinesPP;
    Q.concPP = bP / 1000 * (hP - hs) / 1000 * lenPP * nLinesPP;
    // totaux
    Q.conc = Q.concSlab + Q.concPS + Q.concPP;
    Q.steel = (Q.steelSlab + Q.steelPS + Q.steelPP) / 1000;      // t
    Q.formSlab = A - bS / 1000 * lenPS * nLinesPS - bP / 1000 * lenPP * nLinesPP;
    Q.formPS = (2 * (hS - hs) / 1000 + bS / 1000) * lenPS * nLinesPS;
    Q.formPP = (2 * (hP - hs) / 1000 + bP / 1000) * lenPP * nLinesPP;
    Q.form = Q.formSlab + Q.formPS + Q.formPP;
    Q.costConc = Q.conc * P.conc; Q.costSteel = Q.steel * P.steel; Q.costForm = Q.form * P.form;
    Q.cost = Q.costConc + Q.costSteel + Q.costForm;
    Q.costM2 = Q.cost / A; Q.steelKgM2 = Q.steel * 1000 / A; Q.eqThick = Q.conc / A * 1000;
    Q.slsInCost = inCost;
    return finish(r, opts);
  }

  function finish(r, opts) {
    r.valid = r.ok && r.predimOk && (!(r.inp.options && r.inp.options.sls) || r.slsOk);
    if (opts && opts.note && r.qty && PL.notes && PL.notes.ribbed1) r.steps = PL.notes.ribbed1(r);
    return r;
  }

  function skinBars(b, hw) {
    const req = 0.001 * b * hw, n = Math.max(1, Math.ceil(hw / 200) - 1);
    const d = [10, 12, 14, 16].find(d => area(n, d) >= req) || 16;
    return { req, n, d, As: area(n, d) };
  }
  function hangerBars(Asb) {
    for (const n of [2, 4]) for (const d of [14, 16, 18, 20, 22, 25]) if (area(n, d) >= Asb) return { n, d, As: area(n, d) };
    return null;
  }

  /** ELS : fissuration (§7.1.2) et flèche (§7.2) sous combinaison quasi permanente.
      Les barres sont augmentées si nécessaire ; r.slsAs garde les sections d'acier imposées par l'ELS. */
  function sls(r, inp, m, cs, cb, gSof, plaster) {
    const S = r.slab, B2 = r.ps, B1 = r.pp, L = inp.layout, ld = inp.loads, psi = ld.psiQ;
    const wl = GB.wlim(inp.env);
    const nu = inp.mat.steel === 'HPB300' ? 0.7 : 1.0;          // §7.1.2 : deq = d/ν
    const out = r.sls = { wlim: wl, psi, nu };
    r.slsAs = { slab: {}, ps: {}, pp: {} };
    const row = (rows, k) => rows.find(x => x.k === k);
    // ---- dalle (bande de 1 m) ----
    {
      const qq = S.gk + psi * ld.qk, l0 = S.l0;
      const M1 = qq * l0 * l0 / 14, MB = qq * l0 * l0 / (r.slab.nsl === 2 ? 10 : 11), MA = qq * l0 * l0 / 16;
      let b1 = row(S.rows, '1').be, bB = row(S.rows, 'B').be;
      const lim = GB.flim(l0 * 1000);
      let res, guard = 0;
      const b1ini = b1, bBini = bB;
      for (;;) {
        const cS = crack(M1, b1.As, 1000, L.hs, S.h0, b1.d / nu, cs, m);
        const cB = crack(MB, bB.As, 1000, L.hs, S.h0, bB.d / nu, cs, m);
        const st = stiffness(M1, b1.As, 1000, L.hs, S.h0, m);
        const fl = 5 * Math.pow(l0 * 1000, 2) / (48 * st.B) * (M1 - 0.1 * (MA + MB)) * 1e6;
        res = { qq, M1, MB, MA, l0, cS, cB, st, f: fl, lim: lim.lim, limTxt: lim.txt, b1, bB };
        if (++guard > 40) break;
        let changed = false;
        if (cS.w > wl || fl > lim.lim) { const nb = slabBar(0, b1); if (nb) { b1 = nb; changed = true; } }
        if (cB.w > wl) { const nb = slabBar(0, bB); if (nb) { bB = nb; changed = true; } }
        if (!changed) break;
      }
      res.b1ini = row(S.rows, '1').beAuto || b1ini; res.bBini = row(S.rows, 'B').beAuto || bBini;
      res.okW = res.cS.w <= wl && res.cB.w <= wl; res.okF = res.f <= res.lim;
      if (b1 !== res.b1ini) r.slsAs.slab['1'] = b1.As;
      if (bB !== res.bBini) r.slsAs.slab.B = bB.As;
      out.slab = res;
    }
    // ---- poutre secondaire ----
    {
      const qq = B2.gk + psi * B2.qk;
      const ln1 = lnFor('1', B2.ln), lnB = lnFor('B', B2.ln);
      const M1 = qq * ln1 * ln1 / 14, MB = qq * lnB * lnB / (r.geo.nPS === 2 ? 10 : 11), MA = qq * ln1 * ln1 / 24;
      const csb = cb + 8;
      let b1 = row(B2.rows, '1').bar, bB = row(B2.rows, 'B').bar;
      const b1ini = b1, bBini = bB, lim = GB.flim(ln1 * 1000);
      let res, guard = 0;
      for (;;) {
        if (!b1 || !bB) { res = { fail: true }; break; }
        const cS = crack(M1, b1.As, L.bS, L.hS, b1.rows > 1 ? B2.h0 - 25 : B2.h0, deqOf(b1) / nu, csb, m);
        const cB = crack(MB, bB.As, L.bS, L.hS, B2.h0, deqOf(bB) / nu, csb, m, [B2.bf, L.hs]);
        const st = stiffness(M1, b1.As, L.bS, L.hS, b1.rows > 1 ? B2.h0 - 25 : B2.h0, m, B2.bf, L.hs);
        const fl = 5 * Math.pow(ln1 * 1000, 2) / (48 * st.B) * (M1 - 0.1 * (MA + MB)) * 1e6;
        res = { qq, M1, MB, MA, l0: ln1, cS, cB, st, f: fl, lim: lim.lim, limTxt: lim.txt, b1, bB };
        if (++guard > 40) break;
        let changed = false;
        if (cS.w > wl || fl > lim.lim) { const nb = barsUp(L.bS, false, cb, 2, b1, b1ini); if (nb) { b1 = nb; changed = true; } }
        if (cB.w > wl) { const nb = barsUp(L.bS, true, cb, 1, bB, null); if (nb) { bB = nb; changed = true; } }
        if (!changed) break;
      }
      if (res.fail) { res.okW = res.okF = false; }
      else {
        res.okW = res.cS.w <= wl && res.cB.w <= wl; res.okF = res.f <= res.lim;
        if (b1 !== b1ini) r.slsAs.ps['1'] = b1.As;
        if (bB !== bBini) r.slsAs.ps.B = bB.As;
      }
      out.ps = res;
    }
    // ---- poutre principale ----
    {
      const Gq = B1.Gk, Qq = B1.Qk.map(v => psi * v), LPP = r.geo.LPP, nsub = L.nsub;
      const envq = envelope(LPP, B1.pos, Gq, Qq);
      const iS = B1.iSpan, Mq = max(envq.Mmax[iS]);
      const iB = B1.iB, V0q = max(Gq.map((g, i) => (g + Qq[i]) * (nsub - 1) / 2));
      const MBq = Math.abs(envq.Msup[iB]) - V0q * inp.col / 1000 / 2;
      let bS_ = B1.barSpan, bB = B1.barB;
      const bSini = bS_, bBini = bB, l = LPP[iS] * 1000, lim = GB.flim(l);
      const csp = cb + 10;
      // flèche de la travée iS : charges sur cette travée et une sur deux
      const pat = LPP.map((_, i) => ((i - iS) % 2 === 0 ? 1 : 0));
      const cbq = contBeam(LPP, B1.pos, Gq.map((g, i) => g + Qq[i] * pat[i]));
      const Pq = Gq[iS] + Qq[iS], Mends = cbq.Ms[iS] + cbq.Ms[iS + 1];
      let res, guard = 0;
      for (;;) {
        if (!bS_ || !bB) { res = { fail: true }; break; }
        const h0s = bS_.rows > 1 ? B1.h02 : B1.h01;
        const cS = crack(Mq, bS_.As, L.bP, L.hP, h0s, deqOf(bS_) / nu, csp, m);
        const cB = crack(MBq, bB.As, L.bP, L.hP, B1.h0B, deqOf(bB) / nu, csp, m, [B1.bf, L.hs]);
        const st = stiffness(Mq, bS_.As, L.bP, L.hP, h0s, m, B1.bf, L.hs);
        let fpt = 0;
        B1.pos[iS].forEach(x => { const a = Math.min(x, LPP[iS] - x) * 1000; fpt += Pq * 1e3 * a * (3 * l * l - 4 * a * a) / (48 * st.B); });
        const fmb = Mends * 1e6 * l * l / (16 * st.B);
        res = { Gq, Qq, Mq, MBq, MBqAxis: envq.Msup[iB], V0q, iS, iB, l0: l / 1000, cS, cB, st, fpt, fmb, f: fpt + fmb, Pq, Mends, lim: lim.lim, limTxt: lim.txt, bS: bS_, bB, h0s };
        if (++guard > 40) break;
        let changed = false;
        if (cS.w > wl || res.f > lim.lim) { const nb = barsUp(L.bP, false, cb, 2, bS_, bSini.rows === 1 ? bSini : null); if (nb) { bS_ = nb; changed = true; } }
        if (cB.w > wl) { const nb = barsUp(L.bP, true, cb, 2, bB, bBini.rows === 1 ? bBini : null); if (nb) { bB = nb; changed = true; } }
        if (!changed) break;
      }
      if (res.fail) { res.okW = res.okF = false; }
      else {
        res.okW = res.cS.w <= wl && res.cB.w <= wl; res.okF = res.f <= res.lim;
        res.bSini = B1.barSpanAuto || bSini; res.bBini = B1.barBAuto || bBini;
        if (bS_ !== res.bSini) r.slsAs.pp.span = bS_.As;
        if (bB !== res.bBini) r.slsAs.pp.B = bB.As;
      }
      out.pp = res;
    }
    const k = 'sls';
    r.checks.push({ id: 'slabW', ok: out.slab.okW, kind: k }, { id: 'slabF', ok: out.slab.okF, kind: k },
      { id: 'psW', ok: out.ps.okW, kind: k }, { id: 'psF', ok: out.ps.okF, kind: k },
      { id: 'ppW', ok: out.pp.okW, kind: k }, { id: 'ppF', ok: out.pp.okF, kind: k });
    r.slsOk = out.slab.okW && out.slab.okF && out.ps.okW && out.ps.okF && out.pp.okW && out.pp.okF;
    if (!r.slsOk) r.why.push('sls');
  }

  // ---------------- Variantes pour l'optimisation ----------------
  /** Plages de variantes proposées automatiquement à partir de la grille. */
  function autoRanges(inp) {
    const sp = inp.grid.x.concat(inp.grid.y), lmin = min(sp), lmax = max(sp);
    const f50 = v => Math.floor(v / 50) * 50, c50 = v => Math.ceil(v / 50) * 50;
    const hS = [f50(lmin / 18), c50(lmax / 12)], hP = [f50(lmin / 14), c50(lmax / 8)];
    const hsMax = Math.max(150, Math.ceil(lmax / 2 / 30 / 10) * 10 + 40);
    return {
      orient: ['Y', 'X'], nsub: [2, 3, 4],
      hs: { from: inp.hsMin, to: hsMax, step: 10 },
      hS: { from: hS[0], to: hS[1], step: 50 }, bS: [200, 250, 300],
      hP: { from: hP[0], to: hP[1], step: 50 }, bP: [250, 300, 350, 400].filter(b => b <= inp.col)
    };
  }
  const seq = r => { const a = []; for (let v = r.from; v <= r.to + 1e-9; v += r.step) a.push(Math.round(v)); return a; };
  function* variants(R) {
    for (const orient of R.orient) for (const nsub of R.nsub) for (const hs of seq(R.hs)) for (const hS of seq(R.hS))
      for (const bS of R.bS) for (const hP of seq(R.hP)) for (const bP of R.bP)
        yield { orient, nsub, hs, bS, hS, bP, hP };
  }
  function countVariants(R) {
    return R.orient.length * R.nsub.length * seq(R.hs).length * seq(R.hS).length * R.bS.length * seq(R.hP).length * R.bP.length;
  }
  const PARAMS = ['orient', 'nsub', 'hs', 'bS', 'hS', 'bP', 'hP'];

  PL.types = PL.types || {};
  PL.types.ribbed1 = { id: 'ribbed1', DEFAULTS, design, autoRanges, variants, countVariants, PARAMS, fracTxt, slabCoefs, beamCoefs };
})(typeof self !== 'undefined' ? self : globalThis);
