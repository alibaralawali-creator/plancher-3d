/* Petits graphiques SVG sans bibliothèque externe. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const fmt = (v, d) => PL.i18n.num(v.toFixed(d));
  function ticks(a, b, n) {
    const span = b - a || 1, step0 = span / n, p = Math.pow(10, Math.floor(Math.log10(step0)));
    const step = [1, 2, 2.5, 5, 10].map(k => k * p).find(s => s >= step0);
    const out = []; for (let v = Math.ceil(a / step) * step; v <= b + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }

  /** Coût minimal par valeur d'un paramètre (petit multiple). */
  function paramChart(rows, key, label, cur, fmtVal) {
    const best = new Map();
    rows.forEach(r => { const v = r[key]; if (!best.has(v) || r.costM2 < best.get(v)) best.set(v, r.costM2); });
    const vals = [...best.keys()].sort((a, b) => (typeof a === 'number' ? a - b : String(a).localeCompare(String(b))));
    const W = 220, H = 140, l = 38, rgt = 8, t = 10, bt = 26;
    const ys = vals.map(v => best.get(v)); const y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pad = (y1 - y0) * 0.15 || 2, lo = y0 - pad, hi = y1 + pad;
    const X = i => l + (vals.length === 1 ? (W - l - rgt) / 2 : i * (W - l - rgt) / (vals.length - 1));
    const Y = v => t + (hi - v) / (hi - lo) * (H - t - bt);
    let s = '';
    ticks(lo, hi, 3).forEach(v => { s += `<line class="grid" x1="${l}" x2="${W - rgt}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 4}" y="${Y(v) + 3}" text-anchor="end">${fmt(v, 0)}</text>`; });
    s += `<polyline fill="none" style="stroke:var(--c1)" stroke-width="2" points="${vals.map((v, i) => X(i) + ',' + Y(best.get(v))).join(' ')}"/>`;
    vals.forEach((v, i) => {
      const isCur = cur !== undefined && String(v) === String(cur);
      s += `<circle cx="${X(i)}" cy="${Y(best.get(v))}" r="${isCur ? 5 : 3.2}" style="fill:${isCur ? 'var(--c2)' : 'var(--c1)'}"><title>${fmtVal ? fmtVal(v) : v} : ${fmt(best.get(v), 1)} ¥/m²</title></circle>`;
      s += `<text x="${X(i)}" y="${H - bt + 14}" text-anchor="middle">${fmtVal ? fmtVal(v) : v}</text>`;
    });
    return `<div class="chart"><h4>${label}</h4><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">${s}</svg></div>`;
  }

  /** Nuage coût / acier de toutes les variantes conformes. */
  function scatter(rows, best, cur, title) {
    const W = 560, H = 300, l = 50, r = 12, t = 12, b = 36;
    const xs = rows.map(d => d.steelKgM2), ys = rows.map(d => d.costM2);
    if (cur) { xs.push(cur.steelKgM2); ys.push(cur.costM2); }
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const X = v => l + (v - x0) / ((x1 - x0) || 1) * (W - l - r), Y = v => t + (y1 - v) / ((y1 - y0) || 1) * (H - t - b);
    let s = '';
    ticks(y0, y1, 5).forEach(v => { s += `<line class="grid" x1="${l}" x2="${W - r}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${l - 5}" y="${Y(v) + 3}" text-anchor="end">${fmt(v, 0)}</text>`; });
    ticks(x0, x1, 6).forEach(v => { s += `<text x="${X(v)}" y="${H - b + 15}" text-anchor="middle">${fmt(v, 1)}</text>`; });
    s += `<text x="${(W + l) / 2}" y="${H - 4}" text-anchor="middle">kg/m²</text><text x="12" y="${t + 8}">¥/m²</text>`;
    const step = Math.max(1, Math.floor(rows.length / 4000));
    for (let i = rows.length - 1; i >= 0; i -= step) {
      const d = rows[i]; s += `<circle cx="${X(d.steelKgM2).toFixed(1)}" cy="${Y(d.costM2).toFixed(1)}" r="2" style="fill:var(--c1)" fill-opacity="0.35"/>`;
    }
    if (best) s += `<circle cx="${X(best.steelKgM2)}" cy="${Y(best.costM2)}" r="6" style="fill:var(--c3);stroke:var(--panel)" stroke-width="1.5"/>`;
    if (cur) s += `<path d="M${X(cur.steelKgM2) - 6},${Y(cur.costM2)} l6,-6 l6,6 l-6,6z" style="fill:var(--c2);stroke:var(--panel)" stroke-width="1.5"/>`;
    const t_ = PL.i18n.t;
    return `<div class="chart"><h4>${title}</h4><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${title}">${s}</svg>
      <div class="legend"><span><i style="background:var(--c1);opacity:.5"></i>${rows.length} ${t_('ui.nValid')}</span><span><i style="background:var(--c3)"></i>${t_('ui.best')}</span>${cur ? `<span><i style="background:var(--c2)"></i>${t_('ui.input')}</span>` : ''}</div></div>`;
  }

  /** Barres empilées : béton / acier / coffrage (¥/m²). */
  function breakdown(items, A, title) {
    const t_ = PL.i18n.t;
    const W = 560, rowH = 34, l = 90, r = 70, H = items.length * rowH + 30;
    const mx = Math.max(...items.map(d => d.cost / A));
    const X = v => v / mx * (W - l - r);
    const parts = [['costConc', 'var(--c1)', 'ui.conc'], ['costSteel', 'var(--c2)', 'ui.steelT'], ['costForm', 'var(--c3)', 'ui.form']];
    let s = '';
    items.forEach((d, i) => {
      let x = l; const y = 6 + i * rowH;
      s += `<text x="${l - 6}" y="${y + 17}" text-anchor="end">${d.label}</text>`;
      parts.forEach(([k, c]) => { const w = X(d[k] / A); s += `<rect x="${x}" y="${y}" width="${w}" height="24" style="fill:${c}"><title>${fmt(d[k] / A, 1)} ¥/m²</title></rect>`; x += w; });
      s += `<text x="${x + 6}" y="${y + 17}">${fmt(d.cost / A, 1)}</text>`;
    });
    return `<div class="chart"><h4>${title} (¥/m²)</h4><svg viewBox="0 0 ${W} ${H}">${s}</svg><div class="legend">${parts.map(([, c, k]) => `<span><i style="background:${c}"></i>${t_(k).replace(/ \(.*\)/, '')}</span>`).join('')}</div></div>`;
  }

  PL.charts = { paramChart, scatter, breakdown };
})(typeof self !== 'undefined' ? self : globalThis);
