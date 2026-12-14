/* Étapes de la note de calcul du plancher nervuré unidirectionnel.
   Les étapes sont indépendantes de la langue : libellés = clés i18n, formules et nombres = texte neutre.
   Types d'éléments : h2, h3, p, eq, tbl, chk (voir js/note.js pour le rendu). */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const n = (x, d) => (x === null || x === undefined || isNaN(x)) ? '—' : (Math.round(x * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d).replace(/^-/, '−');
  const e = (x, d) => { if (!x) return '0'; const p = Math.floor(Math.log10(Math.abs(x))); return n(x / Math.pow(10, p), d) + '×10^' + p; };
  const T = k => ({ t: k });
  const R10 = 'GB 50010-2010', R09 = 'GB 50009-2012';
  const OK = v => v ? '✔' : '✘';

  function bars(r) {
    const sym = r.m.sym, symv = r.m.symv;
    return {
      slab: b => b ? `${sym}${b.d}@${b.s}` : '—',
      beam: b => PL.RC.barTxt(b, sym),
      st: b => b ? `${symv}${b.d}@${b.s}` : '—'
    };
  }

  function note(r) {
    const st = [], I = r.inp, m = r.m, L = I.layout, g = r.geo, ld = I.loads, f = I.factors, B = bars(r);
    const push = x => st.push(x);
    const S = r.slab, B2 = r.ps, B1 = r.pp, Q = r.qty;
    const gQ = f.gQ * r.gL;
    const qTxt = `${n(f.gG, 2)} g_k + ${n(f.gQ, 2)}${r.gL !== 1 ? '×' + n(r.gL, 1) : ''} q_k`;

    // ======================= 1. Données =======================
    push({ k: 'h2', t: 'n.data' });
    push({ k: 'p', t: 'n.dataIntro' });
    push({ k: 'tbl', cap: 'n.tabData', head: [T('n.item'), T('n.value'), T('n.ref')], rows: [
      [T('n.gridX'), I.grid.x.map(v => n(v, 0)).join(' + ') + ' = ' + n(g.LX * 1000, 0) + ' mm', ''],
      [T('n.gridY'), I.grid.y.map(v => n(v, 0)).join(' + ') + ' = ' + n(g.LY * 1000, 0) + ' mm', ''],
      [T('n.qk'), n(ld.qk, 2) + ' kN/m²', R09 + ' §5.1'],
      [T('n.finish'), n(ld.finish, 2) + ' kN/m²', R09 + ' App. A'],
      [T('n.plaster'), n(ld.plasterT, 0) + ' mm × ' + n(ld.plasterG, 0) + ' kN/m³', R09 + ' App. A'],
      [T('n.gc'), n(ld.gc, 0) + ' kN/m³', R09 + ' App. A'],
      [T('n.factors'), `γG = ${n(f.gG, 2)} ; γQ = ${n(f.gQ, 2)} ; γL = ${n(r.gL, 1)}`, 'GB 50068-2018 §8.2.9 ; ' + R09 + ' §3.2.5'],
      [T('n.psiq'), n(ld.psiQ, 1), R09 + ' §5.1.1'],
      [T('n.concrete'), `${m.concrete} : fc = ${n(m.fc, 1)} ; ft = ${n(m.ft, 2)} ; ftk = ${n(m.ftk, 2)} N/mm² ; Ec = ${e(m.Ec, 2)} N/mm²`, R10 + ' §4.1.4, §4.1.5'],
      [T('n.steel'), `${m.steel} : fy = ${n(m.fy, 0)} N/mm² ; Es = ${e(m.Es, 1)} ; ξb = ${n(m.xib, 3)}`, R10 + ' §4.2.3, §6.2.7'],
      [T('n.stirrup'), `${m.stirrup} : fyv = ${n(m.fyv, 0)} N/mm²`, R10 + ' §4.2.3'],
      [T('n.col'), `${n(I.col, 0)} × ${n(I.col, 0)} mm`, ''],
      [T('n.env'), I.env, R10 + ' §3.5.2'],
      [T('n.life'), String(I.life), R09 + ' §3.2.5'],
      [T('n.cover'), `${r.cov.slab} / ${r.cov.beam} mm`, R10 + ' §8.2.1'],
      [T('n.rhomin'), `ρmin = max(0.2 %, 0.45 ft/fy) = ${n(m.rhomin * 100, 3)} %`, R10 + ' §8.5.1'],
      [T('n.prices'), `${n(I.prices.conc, 0)} ¥/m³ ; ${n(I.prices.steel, 0)} ¥/t ; ${n(I.prices.form, 0)} ¥/m²`, '']
    ] });
    push({ k: 'p', t: 'n.rules' });

    // ======================= 2. Disposition =======================
    push({ k: 'h2', t: 'n.layout' });
    push({ k: 'p', t: L.orient === 'Y' ? 'n.orientY' : 'n.orientX', a: { LPP: g.LPP.map(v => n(v, 2)).join(' / '), LPS: g.LPS.map(v => n(v, 2)).join(' / '), nsub: L.nsub, s: n(g.s * 1000, 0) } });
    push({ k: 'tbl', cap: 'n.tabPredim', head: [T('n.criterion'), T('n.value'), T('n.limit'), T('n.ref'), ''], rows: r.checks.filter(c => c.kind === 'predim' || c.id === 'eqPS' || c.id === 'eqSlab').map(c => {
      const map = {
        oneWay: ['n.cOneWay', `l2/l1 = ${n(c.v, 2)}`, '≥ 2', R10 + ' §9.1.1'],
        hsMin: ['n.cHs', `h = ${n(c.v, 0)} mm`, `≥ ${n(c.lim, 0)} mm (l/30 ; ${I.hsMin})`, R10 + ' §9.1.2'],
        hS: ['n.cHS', `h = ${n(c.v, 0)} mm`, `${n(c.a, 0)} ~ ${n(c.b, 0)} mm (l/18 ~ l/12)`, T('n.textbook')],
        bS: ['n.cbS', `b = ${n(c.v, 0)} mm`, `${n(c.a, 0)} ~ ${n(c.b, 0)} mm (h/3 ~ h/2)`, T('n.textbook')],
        hP: ['n.chP', `h = ${n(c.v, 0)} mm`, `${n(c.a, 0)} ~ ${n(c.b, 0)} mm (l/14 ~ l/8)`, T('n.textbook')],
        bP: ['n.cbP', `b = ${n(c.v, 0)} mm`, `${n(c.a, 0)} ~ ${n(c.b, 0)} mm`, T('n.textbook')],
        hPhS: ['n.chPhS', `${n(c.v, 0)} mm`, '≥ 150 mm', T('n.textbook')],
        eqPS: ['n.cEqPS', n(c.v * 100, 1) + ' %', '≤ 10 %', 'CECS 51:93'],
        eqSlab: ['n.cEqSlab', n(c.v * 100, 1) + ' %', '≤ 10 %', 'CECS 51:93']
      }[c.id];
      return [T(map[0]), map[1], map[2], map[3], OK(c.ok)];
    }) });

    // ======================= 3. Dalle =======================
    push({ k: 'h2', t: 'n.slab' });
    push({ k: 'p', t: 'n.slabIntro', a: { h: L.hs } });
    const supSeq = k => Array.from({ length: k + 1 }, (_, i) => (i === 0 || i === k) ? 'A' : (i === 1 || i === k - 1) ? 'B' : 'C').join(' – ');
    push({ k: 'p', t: S.nsl > 5 ? 'n.slabSeq5' : 'n.slabSeq', a: { n: S.nsl, seq: supSeq(S.nsl), seq5: supSeq(5) } });
    push({ k: 'h3', t: 'n.loads' });
    const pl = ld.plasterG * ld.plasterT / 1000;
    push({ k: 'eq', t: 'n.gk', f: 'g_k = g_rev + γ_c h + γ_e e', v: `${n(ld.finish, 3)} + ${n(ld.gc, 0)} × ${n(L.hs / 1000, 3)} + ${n(ld.plasterG, 0)} × ${n(ld.plasterT / 1000, 3)}`, res: `${n(S.gk, 3)} kN/m²` });
    push({ k: 'eq', t: 'n.qd', f: 'q = ' + qTxt, v: `${n(f.gG, 2)} × ${n(S.gk, 3)} + ${n(gQ, 2)} × ${n(ld.qk, 2)}`, res: `${n(S.q, 2)} kN/m²`, ref: 'GB 50068-2018 §8.2.9' });
    push({ k: 'eq', t: 'n.l0slab', f: 'l0 = ln = s − b_PS', v: `${n(g.s * 1000, 0)} − ${L.bS}`, res: `${n(S.l0 * 1000, 0)} mm`, ref: T('n.teacherL0') });
    push({ k: 'eq', t: 'n.h0', f: 'h0 = h − (c + 5)', v: `${L.hs} − ${r.cov.slab + 5}`, res: `${n(S.h0, 0)} mm`, ref: R10 + ' §8.2.1' });
    push({ k: 'h3', t: 'n.flexion' });
    push({ k: 'p', t: 'n.slabCoef' });
    push({ k: 'eq', t: 'n.mcoef', f: 'q l0²', v: `${n(S.q, 2)} × ${n(S.l0, 3)}²`, res: `${n(S.ql2, 2)} kN·m`, ref: R10 + ' §5.4 ; CECS 51:93' });
    push({ k: 'eq', t: 'n.flexEq', f: 'α_s = M / (α1 fc b h0²) ; ξ = 1 − √(1 − 2α_s) ; As = α1 fc b h0 ξ / fy', v: '', res: '', ref: R10 + ' §6.2.10' });
    push({ k: 'tbl', cap: 'n.tabSlab', head: [T('n.section'), 'α_M', 'M (kN·m)', 'α_s', 'ξ', 'As (mm²)', T('n.barsEdge'), T('n.barsMid')], rows: S.rows.map(x => [
      x.k, PL.types.ribbed1.fracTxt(x.c), n(x.M, 2) + (x.red ? ` (${n(0.8 * x.M, 2)})` : ''), n(x.r1.as, 3) + (x.red ? ` (${n(x.r2.as, 3)})` : ''),
      n(x.r1.xi, 3) + (x.red ? ` (${n(x.r2.xi, 3)})` : ''), n(x.req, 1) + (x.red ? ` (${n(x.reqm, 1)})` : ''),
      `${B.slab(x.be)} (${n(x.be && x.be.As, 0)})`, `${B.slab(x.bm)} (${n(x.bm && x.bm.As, 0)})`]) });
    push({ k: 'p', t: 'n.slabRed' });
    const xiMax = Math.max.apply(null, S.rows.map(x => x.r1.xi || 0));
    push({ k: 'chk', t: 'n.chkXi35', ok: xiMax <= 0.35, v: `ξ_max = ${n(xiMax, 3)} ≤ 0.35`, ref: 'CECS 51:93 §3.0.4' });
    push({ k: 'chk', t: 'n.chkRho', ok: true, v: `As,min = ${n(m.rhomin * 100, 3)} % × 1000 × ${L.hs} = ${n(S.Asmin, 1)} mm²/m`, ref: R10 + ' §8.5.1' });
    push({ k: 'eq', t: 'n.dist', f: 'As,dist ≥ max(0.15 % b h ; 15 % As ; φ8@200)', v: '', res: `${n(S.dist, 0)} mm²/m`, ref: R10 + ' §9.1.7' });

    // ======================= 4. Poutre secondaire =======================
    push({ k: 'h2', t: 'n.ps' });
    push({ k: 'p', t: 'n.psIntro', a: { b: L.bS, h: L.hS } });
    push({ k: 'p', t: r.geo.nPS > 5 ? 'n.psSeq5' : 'n.slabSeq', a: { n: r.geo.nPS, seq: supSeq(r.geo.nPS), seq5: supSeq(5) } });
    push({ k: 'h3', t: 'n.loads' });
    push({ k: 'tbl', cap: 'n.tabPsLoads', head: [T('n.item'), T('n.calc'), T('n.value')], rows: [
      [T('n.fromSlab'), `${n(S.gk, 3)} × ${n(g.s, 3)}`, n(B2.gSlab, 3) + ' kN/m'],
      [T('n.selfW'), `${n(ld.gc, 0)} × ${n(L.bS / 1000, 3)} × (${n(L.hS / 1000, 3)} − ${n(L.hs / 1000, 3)})`, n(B2.gRib, 3) + ' kN/m'],
      [T('n.plasterW'), `${n(pl, 3)} × (${n(L.hS / 1000, 3)} − ${n(L.hs / 1000, 3)}) × 2`, n(B2.gPl, 3) + ' kN/m'],
      ['g_k', '', n(B2.gk, 3) + ' kN/m'], ['q_k', `${n(ld.qk, 2)} × ${n(g.s, 3)}`, n(B2.qk, 2) + ' kN/m']] });
    push({ k: 'eq', t: 'n.qd', f: 'q = ' + qTxt, v: `${n(f.gG, 2)} × ${n(B2.gk, 3)} + ${n(gQ, 2)} × ${n(B2.qk, 2)}`, res: `${n(B2.q, 2)} kN/m` });
    push({ k: 'eq', t: 'n.l0ps', f: 'l0 = ln = l − b_PP', v: g.LPS.map((l, i) => `${n(l * 1000, 0)} − ${L.bP}`).filter((v, i, a) => a.indexOf(v) === i).join(' ; '), res: B2.ln.map(v => n(v * 1000, 0)).filter((v, i, a) => a.indexOf(v) === i).join(' / ') + ' mm', ref: T('n.teacherL0') });
    push({ k: 'eq', t: 'n.bf', f: "b'f = min(l0/3 ; b + s_n)", v: `min(${n(Math.min.apply(null, B2.ln) * 1000 / 3, 0)} ; ${L.bS} + ${n(Math.min.apply(null, g.sI) * 1000 - L.bS, 0)})`, res: `${n(B2.bf, 0)} mm`, ref: R10 + ' §5.2.4' });
    push({ k: 'eq', t: 'n.Mf', f: "M_f = α1 fc b'f h'f (h0 − h'f/2)", v: `${n(m.fc, 1)} × ${n(B2.bf, 0)} × ${L.hs} × (${n(B2.h0, 0)} − ${L.hs / 2})`, res: `${n(B2.Mf, 1)} kN·m`, ref: R10 + ' §6.2.11' });
    push({ k: 'h3', t: 'n.flexion' });
    push({ k: 'tbl', cap: 'n.tabPs', head: [T('n.section'), 'α_M', 'l0 (mm)', 'M (kN·m)', 'b (mm)', 'α_s', 'ξ', 'As (mm²)', T('n.bars')], rows: B2.rows.map(x => [
      x.k, PL.types.ribbed1.fracTxt(x.c), n(x.ln * 1000, 0), n(x.M, 2), n(x.b, 0), n(x.r.as, 3), n(x.r.xi, 3), n(x.As, 1), `${B.beam(x.bar)} (${n(x.bar && x.bar.As, 0)})`]) });
    const xB = B2.rows.find(x => x.k === 'B');
    push({ k: 'chk', t: 'n.chkXi35B', ok: xB.r.xi <= 0.35, v: `ξ_B = ${n(xB.r.xi, 3)} ≤ 0.35`, ref: 'CECS 51:93' });
    push({ k: 'chk', t: 'n.chkT1', ok: Math.max.apply(null, B2.rows.filter(x => !x.top).map(x => Math.abs(x.M))) <= B2.Mf, v: `M_max = ${n(Math.max.apply(null, B2.rows.filter(x => !x.top).map(x => Math.abs(x.M))), 1)} ≤ M_f = ${n(B2.Mf, 1)} kN·m`, ref: R10 + ' §6.2.11' });
    push({ k: 'chk', t: 'n.chkRho', ok: true, v: `As,min = ${n(m.rhomin * 100, 3)} % × ${L.bS} × ${L.hS} = ${n(B2.Asmin, 1)} mm²`, ref: R10 + ' §8.5.1' });
    push({ k: 'h3', t: 'n.shear' });
    push({ k: 'eq', t: 'n.shearEq', f: 'V ≤ 0.25 βc fc b h0 ; Vcs = 0.7 ft b h0 + fyv (Asv/s) h0 ; ρsv ≥ 0.24 ft/fyv', v: '', res: '', ref: R10 + ' §6.3.1, §6.3.4, §9.2.9' });
    push({ k: 'tbl', cap: 'n.tabPsV', head: [T('n.section'), 'V (kN)', '0.25βcfcbh0 (kN)', '0.7ftbh0 (kN)', 'Asv/s req (mm²/mm)', T('n.stirrups'), 'Vcs (kN)', 'ρsv'], rows: B2.V.map(x => [
      T('n.v' + x.n), `${n(x.a, 2)} q ln = ${n(x.V, 2)}`, n(x.st.Vmax, 2), n(x.st.Vc, 2), n(x.st.req, 3), `${B.st(x.bar)} (${n(x.bar.v, 3)})`, n(x.Vcs, 2) + ' ' + OK(x.Vcs >= x.V), n(x.bar.v / L.bS * 100, 3) + ' % ≥ ' + n(24 * m.ft / m.fyv, 3) + ' %']) });
    if (B2.skin) push({ k: 'eq', t: 'n.skin', f: 'hw ≥ 450 : As,peau ≥ 0.1 % b hw (par face), s ≤ 200', v: `0.001 × ${L.bS} × ${n(B2.hw, 0)}`, res: `${n(B2.skin.req, 0)} mm² → ${B2.skin.n}${m.sym}${B2.skin.d} (${n(B2.skin.As, 0)} mm²)`, ref: R10 + ' §9.2.13' });

    // ======================= 5. Poutre principale =======================
    push({ k: 'h2', t: 'n.pp' });
    push({ k: 'p', t: 'n.ppIntro', a: { b: L.bP, h: L.hP, n: g.nPP } });
    push({ k: 'h3', t: 'n.loads' });
    push({ k: 'eq', t: 'n.Gk', f: 'G_k = g_PS · l_PS + γ_c b (h − h_f) s + γ_e e (h − h_f) s · 2', v: `${n(B1.GkSec[0], 2)} + ${n(B1.Gk[0] - B1.GkSec[0], 2)}`, res: `${n(B1.Gk[0], 2)} kN` });
    push({ k: 'eq', t: 'n.Qk', f: 'Q_k = q_k · l_PS · s', v: `${n(ld.qk, 2)} × ${n(B1.Ltrib, 2)} × ${n(g.sI[0], 3)}`, res: `${n(B1.Qk[0], 2)} kN` });
    push({ k: 'eq', t: 'n.GQ', f: 'G = γG G_k ; Q = γQ γL Q_k', v: `${n(f.gG, 2)} × ${n(B1.Gk[0], 2)} ; ${n(gQ, 2)} × ${n(B1.Qk[0], 2)}`, res: `G = ${n(B1.G[0], 2)} kN ; Q = ${n(B1.Q[0], 2)} kN` });
    push({ k: 'h3', t: 'n.elastic' });
    push({ k: 'p', t: 'n.elasticTxt', a: { n: g.nPP, p: Math.pow(2, g.nPP) } });
    push({ k: 'eq', t: 'n.threeM', f: 'M_{i−1} l_i + 2 M_i (l_i + l_{i+1}) + M_{i+1} l_{i+1} = − Σ P a (l² − a²) / l', v: '', res: '', ref: T('n.textbookElastic') });
    push({ k: 'tbl', cap: 'n.tabEnvM', head: [T('n.span'), 'l0 (m)', 'M_max (kN·m)', 'M_min (kN·m)', T('n.gOnly')], rows: B1.spans.map(x => [
      String(x.i + 1), n(x.l, 2), n(x.Mmax, 2), n(x.Mmin, 2), B1.Gonly.Mp[x.i].map(v => n(v, 1)).join(' / ')]) });
    push({ k: 'tbl', cap: 'n.tabEnvS', head: [T('n.support'), 'M_min (kN·m)', 'V_l max (kN)', 'V_r max (kN)'], rows: B1.supports.map(x => [
      String.fromCharCode(65 + x.i), n(x.M, 2), x.i > 0 ? n(Math.abs(B1.env.VrMin[x.i - 1]), 2) : '—', x.i < g.nPP ? n(B1.env.VlMax[x.i], 2) : '—']) });
    push({ k: 'eq', t: 'n.MBface', f: 'M_B,nu = |M_B| − V0 b/2 ; V0 = (G + Q) n / 2', v: `${n(B1.MBaxis, 2)} − ${n(B1.V0, 2)} × ${n(I.col / 1000, 2)} / 2`, res: `${n(B1.MB, 2)} kN·m`, ref: T('n.textbook') });
    push({ k: 'h3', t: 'n.flexion' });
    push({ k: 'eq', t: 'n.bfPP', f: "b'f = min(l0/3 ; b + s_n)", v: '', res: `${n(B1.bf, 0)} mm ; M_f = ${n(B1.Mf, 1)} kN·m (h0 = ${n(B1.h02, 0)})`, ref: R10 + ' §5.2.4, §6.2.11' });
    const SEC = { span1: 'n.secSpan1', supB: 'n.secSupB', span2p: 'n.secSpan2p', span2n: 'n.secSpan2n' };
    push({ k: 'tbl', cap: 'n.tabPp', head: [T('n.section'), 'M (kN·m)', 'b / h0 (mm)', 'α_s', 'ξ', 'As (mm²)'], rows: B1.secs.map(x => [
      T(SEC[x.id]), n(x.M, 2), `${n(x.b, 0)} / ${n(x.h0, 0)}`, n(x.r.as, 3), n(x.r.xi, 3), n(Math.max(x.r.As, B1.Asmin), 1)]) });
    push({ k: 'p', t: 'n.ppDesign', a: { Ms: n(B1.Mspan, 2), As: n(B1.AsSpan, 1), h0: n(B1.h02, 0), MB: n(B1.MB, 2), AsB: n(B1.AsB, 1), h0B: n(B1.h0B, 0), bs: B.beam(B1.barSpan), bb: B.beam(B1.barB), bt: B.beam(B1.barT), AsT: n(B1.AsT, 0) } });
    push({ k: 'chk', t: 'n.chkXib', ok: B1.rB.xi <= m.xib, v: `ξ_B = ${n(B1.rB.xi, 3)} ≤ ξb = ${n(m.xib, 3)}`, ref: R10 + ' §6.2.7' });
    push({ k: 'chk', t: 'n.chkT1', ok: B1.Mspan <= B1.Mf, v: `M = ${n(B1.Mspan, 1)} ≤ M_f = ${n(B1.Mf, 1)} kN·m`, ref: R10 + ' §6.2.11' });
    push({ k: 'chk', t: 'n.chkRho', ok: true, v: `As,min = ${n(B1.Asmin, 1)} mm²`, ref: R10 + ' §8.5.1' });
    push({ k: 'h3', t: 'n.shear' });
    push({ k: 'tbl', cap: 'n.tabPpV', head: [T('n.section'), 'V (kN)', 'h0 (mm)', '0.25βcfcbh0 (kN)', '0.7ftbh0 (kN)', 'Asv/s req', T('n.stirrups'), 'Vcs (kN)', 'ρsv'], rows: B1.shear.map(x => [
      T('n.vp' + x.n), n(x.V, 2), n(x.h0, 0), n(x.st.Vmax, 2) + ' ' + OK(x.V <= x.st.Vmax), n(x.st.Vc, 2), n(x.st.req, 3), x.bar ? `${B.st(x.bar)} (${n(x.bar.v, 3)})` : '—', x.bar ? n(x.Vcs, 2) + ' ' + OK(x.Vcs >= x.V) : '—', x.bar ? n(x.bar.v / L.bP * 100, 3) + ' %' : '—']) });
    if (B1.skin) push({ k: 'eq', t: 'n.skin', f: 'hw ≥ 450 : As,peau ≥ 0.1 % b hw (par face), s ≤ 200', v: `0.001 × ${L.bP} × ${n(B1.hw, 0)}`, res: `${n(B1.skin.req, 0)} mm² → ${B1.skin.n}${m.sym}${B1.skin.d} (${n(B1.skin.As, 0)} mm²)`, ref: R10 + ' §9.2.13' });
    push({ k: 'h3', t: 'n.hangers' });
    push({ k: 'eq', t: 'n.F', f: 'F = γG G_PS + γQ γL Q_k', v: '', res: `${n(B1.F, 2)} kN` });
    push({ k: 'eq', t: 'n.Asb', f: 'Asb = F / (2 fy sin α)', v: `${n(B1.F * 1000, 0)} / (2 × ${m.fy} × sin ${B1.alpha}°)`, res: `${n(B1.Asb, 1)} mm² → ${B1.hang ? B1.hang.n + m.sym + B1.hang.d + ' (' + n(B1.hang.As, 0) + ' mm²)' : '—'} ; s = 2h1 + 3b = ${n(B1.sz, 0)} mm`, ref: R10 + ' §9.2.11' });

    // ======================= 6. ELS =======================
    if (r.sls) {
      const E = r.sls;
      push({ k: 'h2', t: 'n.sls' });
      push({ k: 'p', t: 'n.slsIntro', a: { psi: n(E.psi, 1), w: n(E.wlim, 2) } });
      push({ k: 'eq', t: 'n.crackEq', f: 'w_max = α_cr ψ σ_s / Es (1.9 c_s + 0.08 d_eq / ρ_te) ; ψ = 1.1 − 0.65 ftk / (ρ_te σ_s) ; σ_s = M_q / (0.87 h0 As)', v: 'α_cr = 1.9', res: '', ref: R10 + ' §7.1.2' });
      const cr = (lab, c, bar) => [T(lab), n(c.Mq, 2), `${bar} (${n(c.As, 0)})`, n(c.ss, 1), n(c.rte, 4), n(c.psi, 3), n(c.deq, 1), n(c.w, 3) + ' ' + OK(c.w <= E.wlim)];
      const rows = [cr('n.slabSpan', E.slab.cS, B.slab(E.slab.b1)), cr('n.slabSup', E.slab.cB, B.slab(E.slab.bB))];
      if (E.ps.cS) rows.push(cr('n.psSpan', E.ps.cS, B.beam(E.ps.b1)), cr('n.psSup', E.ps.cB, B.beam(E.ps.bB)));
      if (E.pp.cS) rows.push(cr('n.ppSpan', E.pp.cS, B.beam(E.pp.bS)), cr('n.ppSup', E.pp.cB, B.beam(E.pp.bB)));
      push({ k: 'tbl', cap: 'n.tabCrack', head: [T('n.section'), 'M_q (kN·m)', 'As (mm²)', 'σ_s (N/mm²)', 'ρ_te', 'ψ', 'd_eq', 'w_max (mm)'], rows });
      push({ k: 'eq', t: 'n.BsEq', f: 'Bs = Es As h0² / (1.15 ψ + 0.2 + 6 α_E ρ / (1 + 3.5 γ\'f)) ; B = Bs / θ, θ = 2.0', v: `α_E = ${n(m.Es / m.Ec, 3)}`, res: '', ref: R10 + ' §7.2.3, §7.2.5' });
      push({ k: 'eq', t: 'n.fCont', f: 'f = 5 l0² / (48 B) · [M_c − 0.1 (M_A + M_B)]', v: '', res: '', ref: T('n.textbook') });
      push({ k: 'eq', t: 'n.fPP', f: 'f = Σ P a (3l² − 4a²) / (48 B) + (M_l + M_r) l² / (16 B)', v: '', res: '', ref: T('n.textbook') });
      const fr = (lab, x, bar) => [T(lab), bar, n(x.st.psi, 3), n(x.st.rho, 4), n(x.st.gf, 3), e(x.st.B, 3), n(x.f, 2), `${n(x.lim, 2)} (${x.limTxt})`, OK(x.f <= x.lim)];
      const fRows = [fr('n.slabSpan', E.slab, B.slab(E.slab.b1))];
      if (E.ps.st) fRows.push(fr('n.psSpan', E.ps, B.beam(E.ps.b1)));
      if (E.pp.st) fRows.push(fr('n.ppSpan', E.pp, B.beam(E.pp.bS)));
      push({ k: 'tbl', cap: 'n.tabDefl', head: [T('n.section'), T('n.bars'), 'ψ', 'ρ', "γ'f", 'B (N·mm²)', 'f (mm)', 'f_lim (mm)', ''], rows: fRows });
      const ch = [];
      if (E.slab.b1 !== E.slab.b1ini) ch.push(`${T('n.slabSpan').t}|${B.slab(E.slab.b1ini)} → ${B.slab(E.slab.b1)}`);
      if (E.slab.bB !== E.slab.bBini) ch.push(`${T('n.slabSup').t}|${B.slab(E.slab.bBini)} → ${B.slab(E.slab.bB)}`);
      const p1 = B2.rows.find(x => x.k === '1').bar, pB = xB.bar;
      if (E.ps.b1 && E.ps.b1 !== p1) ch.push(`n.psSpan|${B.beam(p1)} → ${B.beam(E.ps.b1)}`);
      if (E.ps.bB && E.ps.bB !== pB) ch.push(`n.psSup|${B.beam(pB)} → ${B.beam(E.ps.bB)}`);
      if (E.pp.bS && E.pp.bS !== E.pp.bSini) ch.push(`n.ppSpan|${B.beam(E.pp.bSini)} → ${B.beam(E.pp.bS)}`);
      if (E.pp.bB && E.pp.bB !== E.pp.bBini) ch.push(`n.ppSup|${B.beam(E.pp.bBini)} → ${B.beam(E.pp.bB)}`);
      if (ch.length) push({ k: 'tbl', cap: 'n.tabSlsBars', head: [T('n.section'), T('n.bars')], rows: ch.map(c => { const [a, b] = c.split('|'); return [T(a), b]; }) });
      push({ k: 'p', t: Q.slsInCost ? 'n.slsCostYes' : 'n.slsCostNo' });
    }

    // ======================= 7. Quantités et coût =======================
    push({ k: 'h2', t: 'n.qty' });
    push({ k: 'p', t: 'n.qtyIntro' });
    push({ k: 'tbl', cap: 'n.tabQty', head: [T('n.item'), T('n.slabS'), T('n.psS'), T('n.ppS'), T('n.total'), T('n.cost')], rows: [
      [T('n.qConc'), n(Q.concSlab, 2), n(Q.concPS, 2), n(Q.concPP, 2), n(Q.conc, 2) + ' m³', n(Q.costConc, 0) + ' ¥'],
      [T('n.qSteel'), n(Q.steelSlab / 1000, 3), n(Q.steelPS / 1000, 3), n(Q.steelPP / 1000, 3), n(Q.steel, 3) + ' t', n(Q.costSteel, 0) + ' ¥'],
      [T('n.qForm'), n(Q.formSlab, 1), n(Q.formPS, 1), n(Q.formPP, 1), n(Q.form, 1) + ' m²', n(Q.costForm, 0) + ' ¥'],
      [T('n.total'), '', '', '', '', n(Q.cost, 0) + ' ¥']] });
    push({ k: 'p', t: 'n.ratios', a: { c: n(Q.costM2, 2), s: n(Q.steelKgM2, 2), t: n(Q.eqThick, 1) } });

    // ======================= 8. Synthèse =======================
    push({ k: 'h2', t: 'n.summary' });
    push({ k: 'tbl', cap: 'n.tabSum', head: [T('n.element'), T('n.section'), T('n.bars')], rows: [
      [T('n.slabS'), T('n.span1'), (r.sls && r.sls.slab.b1 !== r.sls.slab.b1ini ? B.slab(r.sls.slab.b1ini) + ' → ' + B.slab(r.sls.slab.b1) : B.slab(S.rows.find(x => x.k === '1').be))],
      [T('n.slabS'), T('n.supB'), B.slab(S.rows.find(x => x.k === 'B').be)],
      [T('n.psS'), T('n.span1'), B.beam(B2.rows.find(x => x.k === '1').bar)],
      [T('n.psS'), T('n.supB'), B.beam(xB.bar)],
      [T('n.psS'), T('n.stirrups'), B.st(B2.V[1].bar)],
      [T('n.ppS'), T('n.spanMax'), (r.sls && r.sls.pp.bS && r.sls.pp.bS !== r.sls.pp.bSini ? B.beam(r.sls.pp.bSini) + ' → ' + B.beam(r.sls.pp.bS) : B.beam(B1.barSpan))],
      [T('n.ppS'), T('n.supB'), B.beam(B1.barB)],
      [T('n.ppS'), T('n.topCont'), B.beam(B1.barT)],
      [T('n.ppS'), T('n.stirrups'), B1.shear.map(x => x.bar ? B.st(x.bar) : '—').join(' / ')],
      [T('n.ppS'), T('n.hangers'), B1.hang ? `${B1.hang.n}${m.sym}${B1.hang.d}` : '—']] });
    push({ k: 'tbl', cap: 'n.tabChecks', head: [T('n.check'), ''], rows: groupChecks(r.checks.filter(c => c.kind !== 'predim')).map(c => [T('c.' + c.id), OK(c.ok)]) });
    return st;
  }

  /** Regroupe les vérifications de même nature (ex. slabXi_A, slabXi_B…) : conforme si toutes le sont. */
  function groupChecks(list) {
    const out = [];
    list.forEach(c => {
      const id = c.id.replace(/_.*/, ''), o = out.find(x => x.id === id);
      if (o) o.ok = o.ok && c.ok; else out.push({ id, ok: c.ok });
    });
    return out;
  }
  PL.groupChecks = groupChecks;

  PL.notes = PL.notes || {};
  PL.notes.ribbed1 = note;
})(typeof self !== 'undefined' ? self : globalThis);
