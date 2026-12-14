/* Outils de calcul du béton armé (GB 50010-2010), communs à tous les types de plancher. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const area = (n, d) => n * Math.PI * d * d / 4;

  /** Flexion simple, section rectangulaire b×h0 (§6.2.10). M en kN·m, b et h0 en mm.
      Renvoie αs, ξ et As (mm²) ; ξ = null si αs ≥ 0,5 (section insuffisante). */
  function flex(M, b, h0, m, fy) {
    fy = fy || m.fy;
    const as = M * 1e6 / (m.a1 * m.fc * b * h0 * h0);
    if (as >= 0.5) return { as, xi: null, As: null };
    const xi = 1 - Math.sqrt(1 - 2 * as);
    return { as, xi, As: m.a1 * m.fc * b * h0 * xi / fy };
  }

  /** Étriers 2 brins (§6.3.1, §6.3.4, §9.2.9). Renvoie Asv/s retenu (mm²/mm) et ok.
      Logique identique à optim.py (étude d'optimisation du rapport). */
  function stirrups(V, b, h0, h, m) {
    const Vmax = 0.25 * m.bc * m.fc * b * h0 / 1e3;
    const Vc = 0.7 * m.ft * b * h0 / 1e3;
    const smax = h <= 800 ? 250 : 300;
    const req = Math.max(0, (V - Vc) * 1e3 / (m.fyv * h0));
    const mn = 0.24 * m.ft / m.fyv * b;
    const need = Math.max(req, mn, 2 * 28.3 / smax);
    const ok = V <= Vmax && need <= 2 * 113.1 / 100;      // au plus φ12@100
    return { need: V > Vmax ? null : need, ok, Vmax, Vc, req, mn, smax };
  }

  /** Les barres tiennent-elles en `rows` lits ? (§9.2.1 : espacements libres) */
  function perRow(b, d, top, cb) {
    const clear = top ? Math.max(30, 1.5 * d) : Math.max(25, d);
    return Math.floor((b - 2 * (cb + 10) + clear) / (d + clear));
  }
  function fitRows(As, b, d, top, rows, cb) {
    const per = perRow(b, d, top, cb);
    return per >= 2 && As <= rows * per * area(1, d);
  }

  // ---------- Choix des armatures (dispositions pratiques) ----------
  const SLAB_D = [8, 10, 12], SLAB_S = [200, 180, 160, 150, 140, 130, 120, 110, 100];
  const SLAB_BARS = [];
  SLAB_D.forEach(d => SLAB_S.forEach(s => SLAB_BARS.push({ d, s, As: area(1, d) * 1000 / s })));
  SLAB_BARS.sort((a, b) => a.As - b.As || b.s - a.s);
  /** Plus petite nappe de dalle ≥ As (mm²/m) ; `after` : nappe strictement plus forte. */
  function slabBar(As, after) {
    const min = after ? after.As + 1e-9 : As;
    return SLAB_BARS.find(x => x.As >= min && x.As >= As) || null;
  }

  const BEAM_D = [14, 16, 18, 20, 22, 25, 28, 32];
  /** Barres longitudinales de poutre : un seul diamètre, 1 lit de préférence, sinon 2 lits. */
  function beamBars(As, b, top, cb, maxRows, after) {
    const min = after ? after.As + 1e-9 : As;
    for (let rows = 1; rows <= (maxRows || 2); rows++) {
      let best = null;
      BEAM_D.forEach(d => {
        const per = perRow(b, d, top, cb);
        if (per < 2) return;
        for (let n = 2; n <= per * rows; n++) {
          const a = area(n, d);
          if (a >= min && a >= As) {
            if (!best || a < best.As - 1e-9 || (Math.abs(a - best.As) < 1e-9 && n < best.n)) best = { n, d, As: a, rows: Math.ceil(n / per), per };
            break;
          }
        }
      });
      if (best) return best;
    }
    return null;
  }

  /** Renforcement pour l'ELS : prochaine disposition de section strictement supérieure à `cur`,
      soit un seul diamètre, soit les barres de `base` (1er lit) + n2 barres d2 ≤ d en 2e lit. */
  function barsUp(b, top, cb, maxRows, cur, base) {
    const keepRow1 = base && maxRows >= 2;     // on garde le 1er lit et on complète en 2e lit
    let best = keepRow1 ? null : beamBars(0, b, top, cb, maxRows, cur);
    if (keepRow1) {
      BEAM_D.filter(d2 => d2 <= base.d).forEach(d2 => {
        const per = perRow(b, d2, top, cb);
        for (let n2 = 2; n2 <= per; n2++) {
          const As = area(base.n, base.d) + area(n2, d2);
          if (As > cur.As + 1e-9) {
            if (!best || As < best.As - 1e-9) best = { n: base.n, d: base.d, n2, d2, As, rows: 2 };
            break;
          }
        }
      });
      if (!best) best = beamBars(0, b, top, cb, maxRows, cur);
    }
    return best;
  }
  /** Diamètre équivalent d_eq = Σ n d² / Σ n d (§7.1.2). */
  const deqOf = x => x.parts ? (q => sum2(q, 2) / sum2(q, 1))([].concat.apply([], x.parts)) : x.n2 ? (x.n * x.d * x.d + x.n2 * x.d2 * x.d2) / (x.n * x.d + x.n2 * x.d2) : x.d;
  const sum2 = (q, e) => q.reduce((a, [n, d]) => a + n * Math.pow(d, e), 0);
  const barTxt = (x, sym) => x && x.parts ? x.parts.map(rw => rw.map(([n, d]) => n + sym + d).join('+')).join(' / ') : x ? `${x.n}${sym}${x.d}` + (x.n2 ? `+${x.n2}${sym}${x.d2}` : '') : '—';

  const ST_D = [8, 10, 12], ST_S = [200, 150, 120, 100];
  /** Étriers 2 brins : φ ≥ 8, espacement ≤ min(smax, 200) ; 100 mm seulement si nécessaire. */
  function stirrupBars(need, smax) {
    let best = null;
    ST_D.forEach(d => ST_S.forEach(s => {
      if (s > Math.min(smax, 200)) return;
      const v = area(2, d) / s;
      if (v + 1e-9 < need) return;
      const score = v + (s === 100 ? 10 : 0);
      if (!best || score < best.score) best = { d, s, v, score };
    }));
    return best;
  }

  // ---------- États limites de service ----------
  /** Ouverture des fissures (§7.1.2). flange = [bf, hf] pour une table tendue. */
  function crack(Mq, As, b, h, h0, deq, cs, m, flange) {
    const Ate = 0.5 * b * h + (flange ? (flange[0] - b) * flange[1] : 0);
    const rte = Math.max(As / Ate, 0.01);
    const ss = Mq * 1e6 / (0.87 * h0 * As);
    const psi = Math.min(1.0, Math.max(0.2, 1.1 - 0.65 * m.ftk / (rte * ss)));
    const csx = Math.min(65, Math.max(cs, 20));
    const w = 1.9 * psi * ss / m.Es * (1.9 * csx + 0.08 * deq / rte);
    return { Mq, As, Ate, rte, ss, psi, w, deq, cs: csx };
  }
  /** Rigidité à court terme Bs (§7.2.3) et à long terme B = Bs/θ, θ = 2 (§7.2.5, ρ' = 0). */
  function stiffness(Mq, As, b, h, h0, m, bf, hf) {
    const c = crack(Mq, As, b, h, h0, 1, 20, m);
    const aE = m.Es / m.Ec, rho = As / (b * h0);
    const gf = bf ? (bf - b) * Math.min(hf, 0.2 * h0) / (b * h0) : 0;
    const Bs = m.Es * As * h0 * h0 / (1.15 * c.psi + 0.2 + 6 * aE * rho / (1 + 3.5 * gf));
    return { psi: c.psi, ss: c.ss, rho, gf, aE, Bs, theta: 2.0, B: Bs / 2.0 };
  }

  // ---------- Poutre continue élastique (équation des trois moments) ----------
  function solve(A, rhs) {
    const n = rhs.length, M = A.map((r, i) => r.slice().concat([rhs[i]]));
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
      [M[i], M[p]] = [M[p], M[i]];
      for (let r = i + 1; r < n; r++) {
        const f = M[r][i] / M[i][i];
        for (let c = i; c <= n; c++) M[r][c] -= f * M[i][c];
      }
    }
    const x = new Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) {
      let s = M[i][n];
      for (let c = i + 1; c < n; c++) s -= M[i][c] * x[c];
      x[i] = s / M[i][i];
    }
    return x;
  }
  /** Poutre continue sur appuis simples, travées L[i] (m) éventuellement inégales,
      charges concentrées P[i] (kN) aux abscisses pos[i][] (m) de chaque travée.
      Renvoie moments d'appui Ms, moments aux points de charge Mp et efforts tranchants Vl, Vr. */
  function contBeam(L, pos, P) {
    const ns = L.length;
    let Ms;
    if (ns === 1) Ms = [0, 0];
    else {
      const n = ns - 1, A = [], r = [];
      for (let i = 0; i < n; i++) {
        A.push(new Array(n).fill(0));
        const Ll = L[i], Lr = L[i + 1];
        A[i][i] = 2 * (Ll + Lr);
        if (i > 0) A[i][i - 1] = Ll;
        if (i < n - 1) A[i][i + 1] = Lr;
        let t = 0;
        pos[i].forEach(a => { t += P[i] * a * (Ll * Ll - a * a) / Ll; });
        pos[i + 1].forEach(a => { const b = Lr - a; t += P[i + 1] * b * (Lr * Lr - b * b) / Lr; });
        r.push(-t);
      }
      Ms = [0].concat(solve(A, r), [0]);
    }
    const Mp = [], Vl = [], Vr = [];
    for (let s = 0; s < ns; s++) {
      const l = L[s], Ml = Ms[s], Mr = Ms[s + 1], Ps = P[s], ps = pos[s];
      let R0 = 0; ps.forEach(a => { R0 += Ps * (l - a) / l; });
      Mp.push(ps.map(a => {
        let m0 = R0 * a; ps.forEach(b => { if (b < a) m0 -= Ps * (a - b); });
        return m0 + Ml + (Mr - Ml) * a / l;
      }));
      const vl = R0 + (Mr - Ml) / l;
      Vl.push(vl); Vr.push(vl - Ps * ps.length);
    }
    return { Ms, Mp, Vl, Vr };
  }

  /** Enveloppe sous G permanent + Q variable placé sur toutes les combinaisons de travées. */
  function envelope(L, pos, G, Q) {
    const ns = L.length;
    const Mmax = pos.map(p => p.map(() => -Infinity)), Mmin = pos.map(p => p.map(() => Infinity));
    const Msup = new Array(ns + 1).fill(0), Vmax = new Array(ns).fill(0);
    const VlMax = new Array(ns).fill(-Infinity), VrMin = new Array(ns).fill(Infinity);
    const VlMin = new Array(ns).fill(Infinity), VrMax = new Array(ns).fill(-Infinity);
    const patSup = new Array(ns + 1).fill(null);
    for (let k = 0; k < (1 << ns); k++) {
      const pat = []; for (let i = 0; i < ns; i++) pat.push((k >> i) & 1);
      const r = contBeam(L, pos, pat.map((p, i) => G[i] + Q[i] * p));
      for (let s = 0; s < ns; s++) {
        r.Mp[s].forEach((m, j) => {
          if (m > Mmax[s][j]) Mmax[s][j] = m;
          if (m < Mmin[s][j]) Mmin[s][j] = m;
        });
        Vmax[s] = Math.max(Vmax[s], Math.abs(r.Vl[s]), Math.abs(r.Vr[s]));
        VlMax[s] = Math.max(VlMax[s], r.Vl[s]); VlMin[s] = Math.min(VlMin[s], r.Vl[s]);
        VrMin[s] = Math.min(VrMin[s], r.Vr[s]); VrMax[s] = Math.max(VrMax[s], r.Vr[s]);
      }
      for (let i = 0; i <= ns; i++) if (r.Ms[i] < Msup[i]) { Msup[i] = r.Ms[i]; patSup[i] = pat; }
    }
    return { Mmax, Mmin, Msup, Vmax, VlMax, VlMin, VrMin, VrMax, patSup };
  }

  PL.RC = { area, flex, stirrups, perRow, fitRows, slabBar, beamBars, barsUp, deqOf, barTxt, stirrupBars, crack, stiffness, solve, contBeam, envelope, SLAB_BARS };
})(typeof self !== 'undefined' ? self : globalThis);
