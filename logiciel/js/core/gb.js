/* Données normatives GB 50010-2010 / GB 50009-2012 / GB 50068-2018.
   Script « universel » : marche dans le navigateur, dans un Web Worker et sous Node. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};

  // GB 50010-2010 tableaux 4.1.4-1 / 4.1.3-2 / 4.1.5 (N/mm²)
  const CONCRETE = {
    C20: { fc: 9.6, ft: 1.10, ftk: 1.54, Ec: 2.55e4 },
    C25: { fc: 11.9, ft: 1.27, ftk: 1.78, Ec: 2.80e4 },
    C30: { fc: 14.3, ft: 1.43, ftk: 2.01, Ec: 3.00e4 },
    C35: { fc: 16.7, ft: 1.57, ftk: 2.20, Ec: 3.15e4 },
    C40: { fc: 19.1, ft: 1.71, ftk: 2.39, Ec: 3.25e4 },
    C45: { fc: 21.1, ft: 1.80, ftk: 2.51, Ec: 3.35e4 },
    C50: { fc: 23.1, ft: 1.89, ftk: 2.64, Ec: 3.45e4 }
  };
  // GB 50010-2010 tableaux 4.2.3-1 / 4.2.5 (N/mm²) ; fyv plafonné à 360 (§4.2.3)
  const STEEL = {
    HPB300: { fy: 270, Es: 2.1e5, sym: 'φ' },
    HRB400: { fy: 360, Es: 2.0e5, sym: 'C' },
    HRB500: { fy: 435, Es: 2.0e5, sym: 'D' }
  };

  /** Propriétés de calcul des matériaux (α1 = βc = 1, β1 = 0,8 jusqu'à C50). */
  function materials(m) {
    const c = CONCRETE[m.concrete], s = STEEL[m.steel], v = STEEL[m.stirrup];
    if (!c || !s || !v) throw new Error('Matériau inconnu');
    const ecu = 0.0033, b1 = 0.8;
    const xib = b1 / (1 + s.fy / (s.Es * ecu));           // §6.2.7, éq. 6.2.7-1
    return {
      concrete: m.concrete, steel: m.steel, stirrup: m.stirrup,
      fc: c.fc, ft: c.ft, ftk: c.ftk, Ec: c.Ec, a1: 1.0, bc: 1.0, b1,
      fy: s.fy, Es: s.Es, sym: s.sym, fyv: Math.min(v.fy, 360), symv: v.sym,
      xib: Math.round(xib * 1000) / 1000,
      rhomin: Math.max(0.002, 0.45 * c.ft / s.fy)         // §8.5.1
    };
  }

  // Enrobage minimal c (mm) — GB 50010 tableau 8.2.1 : [dalle, poutre]
  const COVER = { I: [15, 20], IIa: [20, 25], IIb: [25, 35], IIIa: [30, 40], IIIb: [40, 50] };
  function cover(env, concrete, life) {
    const base = COVER[env] || COVER.I;
    const add = (parseInt(concrete.slice(1), 10) <= 25) ? 5 : 0;   // note 1 du tableau
    const k = life >= 100 ? 1.4 : 1.0;                               // §8.2.1-3
    const r = x => Math.ceil((x + add) * k / 5) * 5;
    return { slab: r(base[0]), beam: r(base[1]) };
  }
  // Ouverture limite des fissures (béton armé) — GB 50010 tableau 3.4.5
  const wlim = env => (env === 'I' ? 0.30 : 0.20);
  // Flèche limite — GB 50010 tableau 3.4.3 (l0 en mm)
  function flim(l0) {
    if (l0 < 7000) return { lim: l0 / 200, txt: 'l0/200' };
    if (l0 <= 9000) return { lim: l0 / 250, txt: 'l0/250' };
    return { lim: l0 / 300, txt: 'l0/300' };
  }
  // Coefficient de durée de vie γL — GB 50009-2012 tableau 3.2.5
  const gammaL = life => (life >= 100 ? 1.1 : life <= 5 ? 0.9 : 1.0);

  PL.GB = { CONCRETE, STEEL, COVER, materials, cover, wlim, flim, gammaL };
})(typeof self !== 'undefined' ? self : globalThis);
