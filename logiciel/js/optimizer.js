/* Parcours des variantes et classement par coût — commun à tous les types de plancher. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};

  /** inp : données saisies ; R : plages de variantes ; onProgress(done, total) facultatif.
      Renvoie { total, rows (valides, triées par coût), rejected: {raison: nombre} }. */
  function optimize(inp, R, onProgress) {
    const T = PL.types[inp.type];
    const total = T.countVariants(R);
    const rows = [], rejected = {};
    let done = 0;
    const work = JSON.parse(JSON.stringify(inp));
    for (const v of T.variants(R)) {
      work.layout = v;
      const r = T.design(work, { fast: true });
      if (r.valid && r.qty) {
        const q = r.qty;
        rows.push(Object.assign({}, v, {
          s: r.geo.s, conc: q.conc, steel: q.steel, form: q.form, cost: q.cost, costM2: q.costM2,
          steelKgM2: q.steelKgM2, eqThick: q.eqThick, costConc: q.costConc, costSteel: q.costSteel, costForm: q.costForm
        }));
      } else {
        const why = (r.why[0] || 'autre').replace(/_.*/, '');
        rejected[why] = (rejected[why] || 0) + 1;
      }
      done++;
      if (onProgress && done % 2000 === 0) onProgress(done, total);
    }
    rows.sort((a, b) => a.cost - b.cost);
    return { total, rows, rejected };
  }
  PL.optimize = optimize;
})(typeof self !== 'undefined' ? self : globalThis);
