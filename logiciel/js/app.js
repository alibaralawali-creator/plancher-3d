/* Interface : maquette 3D (d'après rapport/maquette3d) + dimensionnement, résultats, optimisation, note. */
(function () {
  'use strict';
  const PL = self.PL, T3 = PL.T3, { t } = PL.i18n;
  const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
  const clone = o => JSON.parse(JSON.stringify(o));
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const N = (v, d) => T3.n(v, d);
  const L = T3.L, k = T3.k;
  const store = {
    get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } },
    set(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };
  const URLQ = location.href;
  const TYPE = () => PL.types.ribbed1;
  const F = name => $('form').elements[name];
  const state = { inp: null, r: null, opt: null, ranges: null, worker: null, sort: { key: 'cost', dir: 1 }, tab: 'input', drawer: false };
  const isPhone = () => innerWidth < 760;
  const demo = { on: false, i: 0, play: true, t: 0 };
  let STEPS = [];

  // ===================== Saisie (reprise de l'interface de l'étape 1) =====================
  function parseSpans(s) {
    const out = [];
    for (const part of String(s).split(/[,;，\s]+/).filter(Boolean)) {
      const m = part.match(/^(\d+)\s*[×xX*]\s*(\d+(?:\.\d+)?)$/);
      if (m) { for (let i = 0; i < +m[1]; i++) out.push(+m[2]); }
      else if (/^\d+(\.\d+)?$/.test(part)) out.push(+part);
      else return null;
    }
    return out.length && out.length <= 20 && out.every(v => v >= 1000 && v <= 20000) ? out : null;
  }
  const spansTxt = a => a.every(v => v === a[0]) ? `${a.length}×${a[0]}` : a.join(', ');
  function fillSelects() {
    const sel = (name, list) => { F(name).innerHTML = list.map(v => `<option>${v}</option>`).join(''); };
    sel('concrete', Object.keys(PL.GB.CONCRETE)); sel('steel', Object.keys(PL.GB.STEEL)); sel('stirrup', Object.keys(PL.GB.STEEL));
  }
  function toForm(inp) {
    F('gx').value = spansTxt(inp.grid.x); F('gy').value = spansTxt(inp.grid.y);
    const Ld = inp.loads;
    Object.entries({ qk: Ld.qk, finish: Ld.finish, plasterT: Ld.plasterT, plasterG: Ld.plasterG, gc: Ld.gc, psiQ: Ld.psiQ,
      gG: inp.factors.gG, gQ: inp.factors.gQ, concrete: inp.mat.concrete, steel: inp.mat.steel, stirrup: inp.mat.stirrup,
      col: inp.col, env: inp.env, life: inp.life, hsMin: inp.hsMin, pConc: inp.prices.conc, pSteel: inp.prices.steel, pForm: inp.prices.form,
      orient: inp.layout.orient, nsub: inp.layout.nsub, hs: inp.layout.hs, bS: inp.layout.bS, hS: inp.layout.hS, bP: inp.layout.bP, hP: inp.layout.hP
    }).forEach(([key, v]) => { F(key).value = v; });
    F('sls').checked = !!inp.options.sls; F('slsInCost').checked = !!inp.options.slsInCost;
    syncOrient();
  }
  function fromForm() {
    const v = key => F(key).value, n = key => parseFloat(F(key).value);
    const gx = parseSpans(v('gx')), gy = parseSpans(v('gy'));
    F('gx').classList.toggle('bad', !gx); F('gy').classList.toggle('bad', !gy);
    if (!gx || !gy) return null;
    const inp = {
      type: 'ribbed1', grid: { x: gx, y: gy },
      loads: { qk: n('qk'), finish: n('finish'), plasterT: n('plasterT'), plasterG: n('plasterG'), gc: n('gc'), psiQ: n('psiQ') },
      factors: { gG: n('gG'), gQ: n('gQ') },
      mat: { concrete: v('concrete'), steel: v('steel'), stirrup: v('stirrup') },
      col: n('col'), env: v('env'), life: +v('life'), hsMin: n('hsMin'),
      prices: { conc: n('pConc'), steel: n('pSteel'), form: n('pForm') },
      layout: { orient: v('orient'), nsub: Math.round(n('nsub')), hs: n('hs'), bS: n('bS'), hS: n('hS'), bP: n('bP'), hP: n('hP') },
      options: { sls: F('sls').checked, slsInCost: F('slsInCost').checked },
      bars: TYPE().DEFAULTS.bars       // barres du rapport (appliquées seulement à ce projet)
    };
    const L0 = inp.layout;
    const nums = [inp.col, inp.hsMin, ...Object.values(inp.loads), ...Object.values(inp.factors), ...Object.values(inp.prices), L0.nsub, L0.hs, L0.bS, L0.hS, L0.bP, L0.hP];
    if (!nums.every(x => isFinite(x))) return null;
    // garde-fous géométriques (évite une maquette absurde pendant la saisie)
    if (L0.hs < 40 || L0.bS < 100 || L0.hS <= L0.hs || L0.bP < 100 || L0.hP <= L0.hs || inp.col < 150 || L0.nsub < 2 || L0.nsub > 6) return null;
    return inp;
  }
  function syncOrient() { $$('#orientT button').forEach(b => b.classList.toggle('on', b.dataset.o === F('orient').value)); }
  function summaries(inp) {
    if (!inp) return;
    const LX = inp.grid.x.reduce((a, b) => a + b, 0) / 1000, LY = inp.grid.y.reduce((a, b) => a + b, 0) / 1000, Lo = inp.layout;
    $('sumGrid').textContent = `${N(LX, 1)} × ${N(LY, 1)} m · ${N(LX * LY, 0)} m²`;
    $('sumLoads').textContent = `q = ${N(inp.loads.qk, 1)} kN/m²`;
    $('sumMat').textContent = `${inp.mat.concrete} · ${inp.mat.steel}`;
    $('sumSect').textContent = `${Lo.hs} · ${Lo.bS}×${Lo.hS} · ${Lo.bP}×${Lo.hP}`;
    $('sumPrice').textContent = `${inp.prices.conc} · ${inp.prices.steel} · ${inp.prices.form}`;
  }

  // ===================== Scène 3D =====================
  const S3 = PL.scene3d.create($('c'), {
    onPick: showTip,
    onDown() { hideHint(); if (demo.on && demo.play) { demo.play = false; setPlay(); } },
    onView(key) { $$('#viewBtns .tg').forEach(b => b.classList.toggle('on', b.dataset.v === key)); },
    onChange() { syncUI(); legend(); },
    onTick: demoTick
  });
  const G = S3.G, ST = S3.ST, ctl = S3.ctl;

  let tipT = null;
  function showTip(info, obj) {
    const tp = $('tip');
    if (!info) { tp.classList.remove('show'); return; }
    closeSheets();
    const f = T3.fiche(info, S3.M); if (!f) return;
    const bad = (info.k === 'pp' || info.k === 'ps' || info.k === 'sl' || info.k === 'col') && state.r && !state.r.valid && T3.badKinds(state.r).includes(info.k);
    tp.innerHTML = `<b>${esc(f.t)}</b><div class="sub">${esc(f.z)}</div>` + f.d.map(x => `<div class="ln">${esc(x)}</div>`).join('') + (bad ? `<div class="ln badline">✗ ${esc(k('bad'))} — ${esc(failText(info.k))}</div>` : '');
    tp.classList.add('show'); clearTimeout(tipT); tipT = setTimeout(() => tp.classList.remove('show'), 7000);
    void obj;
  }
  function failText(kind) {
    const r = state.r; if (!r) return '';
    const ids = r.checks.filter(c => !c.ok && (c.kind !== 'sls' || r.inp.options.sls)).map(c => c.id);
    const mine = ids.filter(id => T3.badKinds({ checks: [{ id, ok: false }], inp: r.inp, valid: false, qty: 1 }).includes(kind));
    return [...new Set(PL.groupChecks(mine.map(id => ({ id, ok: false }))).map(c => t('c.' + c.id)))].slice(0, 3).join(' · ');
  }

  // ===================== Calcul =====================
  let timer = null, lastGeoKey = null;
  function scheduleCompute() { clearTimeout(timer); timer = setTimeout(() => compute('morph'), 260); }
  function compute(mode) {
    const inp = fromForm();
    if (!inp) { $('msg').textContent = t('ui.badSpans'); return; }
    $('msg').textContent = '';
    state.inp = inp; store.set('pl.inp', inp); summaries(inp);
    try { state.r = TYPE().design(inp, { note: true }); }
    catch (e) { $('msg').textContent = String(e.message || e); return; }
    const r = state.r;
    const changed = S3.rebuild(r, mode || 'morph');
    if (mode === 'intro') { S3.firstLook(); S3.go('iso', 2600); }
    else if (changed && (mode === 'apply' || !demo.on)) {
      const key = JSON.stringify([inp.grid, inp.layout.orient]);
      if (key !== lastGeoKey || mode === 'apply') S3.go('iso', 1600);
      toast(mode === 'apply' ? k('applied') : k('rebuilt'));
    }
    lastGeoKey = JSON.stringify([inp.grid, inp.layout.orient]);
    S3.setBad(r.valid ? [] : T3.badKinds(r));
    $('cut').max = 1000;
    header(); renderResults();
    if (state.tab === 'note' && state.drawer) renderNote(); else state.noteDirty = true;
    if (state.tab === 'dwg' && state.drawer) renderDwg(); else state.dwgDirty = true;
    if (state.opt) renderOpt();
    if (demo.on) { STEPS = T3.steps(S3.M); demo.i = Math.min(demo.i, STEPS.length - 1); runStep(demo.i, false); }
  }
  function header() {
    if (!S3.M) return;
    const h = T3.header(S3.M), r = state.r, q = r.qty;
    $('hTitle').textContent = h.t; $('hSub').textContent = h.s;
    const st = $('stat');
    st.className = 'stat ' + (r.valid ? 'ok' : 'ko');
    st.innerHTML = r.valid ? `✓ <b>${q ? N(q.costM2, 1) : '—'}</b> ¥/m²` : `✕ ${esc(k('bad'))}${q ? ` · ${N(q.costM2, 1)} ¥/m²` : ''}`;
    $('tabDot').className = r.valid ? '' : 'ko';
    document.title = h.t.split(' · ')[0] + ' · ' + L('maquette 3D', '三维模型', '3D model');
  }

  // ===================== Résultats =====================
  function renderResults() {
    const r = state.r, el = $('results');
    if (!r || !S3.M) { el.innerHTML = ''; return; }
    const q = r.qty, M = S3.M;
    const fails = PL.groupChecks(r.checks.filter(c => !c.ok && (c.kind !== 'sls' || r.inp.options.sls)));
    let h = `<div class="hero"><div><span class="pill ${r.valid ? 'ok' : 'ko'}">${r.valid ? '✓ ' + t('ui.valid') : '✕ ' + t('ui.invalid')}</span>
      <div class="big">${q ? N(q.costM2, 1) : '—'}<small> ¥/m²</small></div><div class="muted">${q ? `${N(q.cost, 0)} ¥ ${t('ui.inTotal')} · ${N(r.geo.A, 0)} m²` : ''}</div></div>
      ${q ? `<dl class="stats"><div><dt>${t('ui.conc')}</dt><dd>${N(q.conc, 1)}</dd></div><div><dt>${t('ui.steelT')}</dt><dd>${N(q.steel, 2)}</dd></div><div><dt>${t('ui.steelKg')}</dt><dd>${N(q.steelKgM2, 1)}</dd></div><div><dt>${t('ui.form')}</dt><dd>${N(q.form, 0)}</dd></div></dl>` : ''}</div>`;
    if (!r.valid && fails.length) {
      const bk = T3.badKinds(r);
      h += `<div class="why"><b>${esc(k('badEl'))}</b><ul>${fails.map(c => `<li>${esc(t('c.' + c.id))}</li>`).join('')}</ul>
        <div class="btns">${bk.map(x => `<button class="btn sm" data-see="${x}">${k('see3d')} · ${esc(T3.layerName(T3.LAYERS.find(l => l[0] === x)))}</button>`).join('')}</div></div>`;
    }
    const tb = T3.tables(M);
    let tn = 0;
    const cap = s => { tn++; return `<caption>${PL.i18n.lang === 'zh' ? '表 ' + tn + ' ' : (PL.i18n.lang === 'fr' ? 'Tableau ' + tn + ' — ' : 'Table ' + tn + ' — ')}${esc(s)}</caption>`; };
    h += `<table class="tl">${cap(k('secTbl'))}<thead><tr><th>${k('element')}</th><th>${k('section')}</th><th>${k('span')}</th></tr></thead><tbody>${tb.sec.map(x => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td><td>${esc(x[2])}</td></tr>`).join('')}</tbody></table>`;
    if (tb.bars.length) {
      h += `<table class="tl">${cap(k('barTbl'))}<thead><tr><th>${k('zone')}</th><th>${k('bars')}</th></tr></thead><tbody>${tb.bars.map(x => `<tr><td>${esc(x[0])}</td><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table>
        <div class="btns see">${[['sl', 'slabR'], ['ps', 'psR'], ['pp', 'ppR']].map(([x]) => `<button class="btn sm" data-see="${x}">${k('see3d')} · ${esc(T3.layerName(T3.LAYERS.find(l => l[0] === x)))}</button>`).join('')}</div>`;
    }
    if (q) {
      h += `<table class="tl">${cap(t('n.tabQty'))}<thead><tr><th></th><th>${t('n.slabS')}</th><th>${t('n.psS')}</th><th>${t('n.ppS')}</th><th>${t('n.total')}</th></tr></thead><tbody>
        <tr><td>${t('n.qConc')}</td><td>${N(q.concSlab, 1)}</td><td>${N(q.concPS, 1)}</td><td>${N(q.concPP, 1)}</td><td>${N(q.conc, 1)}</td></tr>
        <tr><td>${t('n.qSteel')}</td><td>${N(q.steelSlab / 1000, 2)}</td><td>${N(q.steelPS / 1000, 2)}</td><td>${N(q.steelPP / 1000, 2)}</td><td>${N(q.steel, 2)}</td></tr>
        <tr><td>${t('n.qForm')}</td><td>${N(q.formSlab, 0)}</td><td>${N(q.formPS, 0)}</td><td>${N(q.formPP, 0)}</td><td>${N(q.form, 0)}</td></tr>
        <tr><td>${t('n.cost')} (¥)</td><td colspan="3">${N(q.costConc, 0)} + ${N(q.costSteel, 0)} + ${N(q.costForm, 0)}</td><td>${N(q.cost, 0)}</td></tr></tbody></table>`;
    }
    const kinds = [['predim', 'ui.kpredim'], ['uls', 'ui.kuls']].concat(r.inp.options.sls ? [['sls', 'ui.ksls']] : []);
    const all = []; kinds.forEach(([kk, lab]) => { const l = PL.groupChecks(r.checks.filter(c => (c.kind || 'uls') === kk)); if (l.length) all.push([lab, l]); });
    const tot = all.reduce((a, [, l]) => a + l.length, 0), okN = all.reduce((a, [, l]) => a + l.filter(c => c.ok).length, 0);
    h += `<div class="checks"><h3>${t('ui.checks')} <small>${t('ui.checksOk', { n: okN, m: tot })}</small></h3><div class="meter"><div style="width:${tot ? okN / tot * 100 : 0}%"></div></div>
      <details${okN < tot ? ' open' : ''}><summary>${t('ui.details')}</summary><ul class="clist">
      ${all.map(([lab, l]) => `<li class="grp">${t(lab)}</li>` + l.map(c => `<li class="${c.ok ? '' : 'ko'}">${c.ok ? '✓' : '✕'} ${esc(t('c.' + c.id))}</li>`).join('')).join('')}</ul></details></div>`;
    el.innerHTML = h;
  }
  function see(kind) {
    const map = { sl: ['rSL', 'slabR'], ps: ['rPS', 'psR'], pp: ['rPP', 'ppR'] }[kind];
    if (isPhone()) closeDrawer();
    if (map && S3.M.bars) { ['rPP', 'rPS', 'rSL'].forEach(x => { G[x].visible = x === map[0]; }); S3.setXR(true); S3.go(map[1]); }
    else { S3.go('iso'); }
    legend(); syncUI();
  }

  // ===================== Note de calcul =====================
  function renderNote() {
    const r = state.r, el = $('note'); state.noteDirty = false;
    if (!r || !r.steps) { el.innerHTML = `<p class="empty">${t('ui.noNote')}</p>`; return; }
    el.innerHTML = PL.renderNote(r.steps, null, { r, figs: PL.drawings ? PL.drawings.all(r) : [] });
  }

  // ===================== Plans / dessins =====================
  function renderDwg() {
    const r = state.r, el = $('dwgOut'); state.dwgDirty = false;
    const d = state.dwgs = (r && PL.drawings) ? PL.drawings.all(r) : [];
    if (!d.length) { el.innerHTML = '<p class="empty">' + k('noBars') + '</p>'; return; }
    el.innerHTML = d.map((x, i) => '<figure class="dwg"><figcaption><b>' + k('fig') + ' ' + (i + 1) + '</b> ' + esc(x.title) + (x.sub ? ' <span class="muted">(' + esc(x.sub) + ')</span>' : '') + '</figcaption>'
      + '<div class="dwg-card" data-z="' + i + '" title="' + k('zoom') + '">' + x.svg + '</div>'
      + '<div class="btns"><button class="btn sm" type="button" data-z="' + i + '">' + k('zoom') + '</button><button class="btn sm" type="button" data-v="' + i + '">' + k('see3d') + '</button></div></figure>').join('');
  }
  const VIEW_LAYER = { slabR: 'rSL', psR: 'rPS', ppR: 'rPP', supB: 'rPP', sect: 'rPP' };
  function seeView(v) {
    if (isPhone()) closeDrawer();
    const lay = VIEW_LAYER[v];
    if (lay && S3.M.bars) { ['rPP', 'rPS', 'rSL'].forEach(x => { G[x].visible = x === lay; }); S3.setXR(true); } else { ['rPP', 'rPS', 'rSL'].forEach(x => { G[x].visible = false; }); S3.setXR(false); }
    S3.go(v); legend(); syncUI();
  }
  let dwgZ = 1;
  function openDwg(i) {
    const x = state.dwgs && state.dwgs[i]; if (!x) return;
    $('dwgvT').textContent = k('fig') + ' ' + (i + 1) + ' — ' + x.title; $('dwgvC').innerHTML = x.svg; dwgZ = 1; zoomDwg(0);
    $('dwgView').classList.add('open');
  }
  function zoomDwg(dz) { dwgZ = Math.max(1, Math.min(4, dwgZ + dz)); $('dwgvC').style.width = (dwgZ * 100) + '%'; }

  // ===================== Optimisation (Web Worker existant) =====================
  const RANGE_KEYS = [['orient', 'ui.orient', 'list'], ['nsub', 'ui.nsubS', 'list'], ['hs', 'ui.slabH', 'range'], ['hS', 'ui.psH', 'range'], ['bS', 'ui.psB', 'list'], ['hP', 'ui.ppH', 'range'], ['bP', 'ui.ppB', 'list']];
  function renderRanges() {
    const R = state.ranges;
    $('ranges').innerHTML = RANGE_KEYS.map(([key, lab, kind]) => kind === 'list'
      ? `<label class="f"><span>${t(lab)}</span><input data-r="${key}" value="${R[key].join(', ')}"></label>`
      : `<div class="f"><span>${t(lab)} — ${t('ui.from')} / ${t('ui.to')} / ${t('ui.step')}</span><div class="r3"><input type="number" data-r="${key}.from" value="${R[key].from}"><input type="number" data-r="${key}.to" value="${R[key].to}"><input type="number" data-r="${key}.step" value="${R[key].step}"></div></div>`).join('')
      + `<p class="hint" id="nVar"></p>`;
    updateCount();
  }
  function readRanges() {
    const R = {};
    RANGE_KEYS.forEach(([key, , kind]) => {
      if (kind === 'list') {
        const raw = document.querySelector(`[data-r="${key}"]`).value.split(/[,;\s]+/).filter(Boolean);
        R[key] = key === 'orient' ? raw.map(s => s.toUpperCase()).filter(s => s === 'X' || s === 'Y') : raw.map(Number).filter(v => v > 0);
      } else R[key] = { from: +document.querySelector(`[data-r="${key}.from"]`).value, to: +document.querySelector(`[data-r="${key}.to"]`).value, step: Math.max(1, +document.querySelector(`[data-r="${key}.step"]`).value) };
    });
    return R;
  }
  function updateCount() {
    try { const R = readRanges(); state.ranges = R; store.set('pl.ranges', R); $('nVar').textContent = TYPE().countVariants(R).toLocaleString() + ' ' + t('ui.nVar'); } catch (e) { /* saisie en cours */ }
  }
  function runOpt() {
    const inp = fromForm(); if (!inp) { setTab('input'); return; }
    const R = readRanges(); state.ranges = R;
    const prog = $('optProg'), pbar = prog.firstElementChild;
    prog.hidden = false; pbar.style.width = '0%'; $('btnRun').disabled = true; $('btnStop').hidden = false; $('optInfo').textContent = '';
    const done = res => { $('btnRun').disabled = false; $('btnStop').hidden = true; prog.hidden = true; state.opt = Object.assign(res, { inp: clone(inp) }); renderOpt(); };
    let w = null;
    try { w = new Worker('js/worker.js'); } catch (e) { w = null; }
    if (w) {
      state.worker = w;
      w.onmessage = e => {
        const d = e.data;
        if (d.type === 'progress') { pbar.style.width = (d.done / d.total * 100) + '%'; $('optInfo').textContent = `${d.done.toLocaleString()} / ${d.total.toLocaleString()}`; }
        else if (d.type === 'done') { w.terminate(); state.worker = null; done(d); }
        else if (d.type === 'error') { w.terminate(); state.worker = null; $('optInfo').textContent = d.message; $('btnRun').disabled = false; $('btnStop').hidden = true; }
      };
      w.onerror = ev => { ev.preventDefault(); w.terminate(); state.worker = null; runInline(inp, R, done); };
      w.postMessage({ cmd: 'optimize', inp, ranges: R });
    } else runInline(inp, R, done);
  }
  function runInline(inp, R, done) { setTimeout(() => { const t0 = Date.now(); const res = PL.optimize(inp, R); res.ms = Date.now() - t0; done(res); }, 30); }
  function stopOpt() {
    if (state.worker) { state.worker.terminate(); state.worker = null; }
    $('btnRun').disabled = false; $('btnStop').hidden = true; $('optProg').hidden = true; $('optInfo').textContent = '';
  }
  const COLS = [['orient', 'ui.orient', 0], ['nsub', 'ui.nsubC', 0], ['hs', 'ui.slabH', 0], ['bS', 'ui.psB', 0], ['hS', 'ui.psH', 0], ['bP', 'ui.ppB', 0], ['hP', 'ui.ppH', 0],
    ['conc', 'ui.conc', 1], ['steel', 'ui.steelT', 2], ['steelKgM2', 'ui.steelKg', 1], ['costM2', 'ui.costM2', 1]];
  const short = key => t(key).replace(/ \(.*\)$/, '');
  const oTxt = v => t(v === 'Y' ? 'ui.oY' : 'ui.oX');
  function renderOpt() {
    const o = state.opt, el = $('optOut');
    if (!o) { el.innerHTML = `<p class="empty">${t('ui.optEmpty')}</p>`; return; }
    $('optInfo').textContent = `${o.total.toLocaleString()} ${t('ui.nVar')} · ${o.rows.length.toLocaleString()} ${t('ui.nValid')} · ${N(o.ms / 1000, 1)} s`;
    if (!o.rows.length) { el.innerHTML = `<p class="empty">${t('ui.noOpt')}</p>`; return; }
    const best = o.rows[0], r = state.r && state.r.qty ? state.r : null;
    const cur = r ? Object.assign({}, r.inp.layout, r.qty) : null;
    const d = cur ? (best.costM2 / cur.costM2 - 1) * 100 : null;
    const same = cur && ['orient', 'nsub', 'hs', 'bS', 'hS', 'bP', 'hP'].every(key => cur[key] === best[key]);
    const chip = (lab, v) => `<span class="chip"><b>${lab}</b> ${v}</span>`;
    let h = `<div class="bestc"><div class="bh"><span class="pill ok">★ ${t('ui.bestFound')}</span>
      <div class="big">${N(best.costM2, 1)}<small> ¥/m²</small></div>
      ${d !== null ? `<div class="delta ${d <= 0 ? 'down' : 'up'}">${d <= 0 ? t('ui.cheaper', { p: N(-d, 1) }) : t('ui.dearer', { p: N(d, 1) })} (${N(cur.costM2, 1)} ¥/m²)</div>` : ''}</div>
      <div class="chips">${chip(t('ui.orient'), oTxt(best.orient))}${chip(t('ui.nsubC'), best.nsub)}${chip(t('ui.slabH'), best.hs)}${chip(t('n.psS'), best.bS + '×' + best.hS)}${chip(t('n.ppS'), best.bP + '×' + best.hP)}${chip(t('ui.steelKg'), N(best.steelKgM2, 1))}</div>
      <button class="btn red" data-use="0" ${same ? 'disabled' : ''}>${t('ui.apply')}</button></div>`;
    h += `<div class="charts">${PL.charts.scatter(o.rows, best, cur, t('ui.chartScatter'))}${PL.charts.breakdown([{ label: t('ui.best'), ...best }].concat(cur ? [{ label: t('ui.input'), ...cur }] : []), best.cost / best.costM2, t('ui.chartBreak'))}</div>`;
    h += `<h3 class="stitle">${t('ui.chartParam')}</h3><div class="small-multiples">${['orient', 'nsub', 'hs', 'hS', 'bS', 'hP', 'bP'].map(key => PL.charts.paramChart(o.rows, key, short(RANGE_KEYS.find(x => x[0] === key)[1]), cur ? cur[key] : undefined, key === 'orient' ? oTxt : null)).join('')}</div>`;
    const { key, dir } = state.sort;
    const rows = o.rows.slice().sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir).slice(0, 300);
    const idx = new Map(o.rows.map((x, i) => [x, i]));
    h += `<details class="tbl"${state.tableOpen ? ' open' : ''} id="tblCard"><summary>${t('ui.allVariants')} (${o.rows.length.toLocaleString()})</summary><div class="tblwrap"><table class="tl grid sort" id="optTable"><thead><tr><th>#</th>${COLS.map(([kk, lab]) => `<th data-k="${kk}" class="${kk === key ? (dir > 0 ? 'asc' : 'desc') : ''}">${short(lab)}</th>`).join('')}<th></th></tr></thead><tbody>
      ${rows.map(x => `<tr class="${x === best ? 'best' : ''}"><td>${idx.get(x) + 1}</td>${COLS.map(([kk, , dd]) => `<td>${kk === 'orient' ? oTxt(x[kk]) : N(x[kk], dd)}</td>`).join('')}<td><button class="lnk" data-use="${idx.get(x)}">${t('ui.use')}</button></td></tr>`).join('')}
      </tbody></table></div></details>`;
    el.innerHTML = h;
  }
  function useVariant(i) {
    const v = state.opt.rows[i];
    ['orient', 'nsub', 'hs', 'bS', 'hS', 'bP', 'hP'].forEach(key => { F(key).value = v[key]; });
    syncOrient();
    if (isPhone()) closeDrawer(); else setTab('res');
    reset(false);
    compute('apply');
  }

  // ===================== Tiroir =====================
  const wideTab = () => state.tab === 'opt' || state.tab === 'note' || state.tab === 'dwg';
  function drawerWidth() { return isPhone() ? 0 : (wideTab() ? Math.min(820, Math.round(innerWidth * .62)) : 430); }
  function layoutDrawer() {
    const dw = state.drawer ? drawerWidth() : 0;
    document.body.style.setProperty('--dw', dw + 'px');
    document.body.classList.toggle('dr-open', state.drawer);
    document.body.classList.toggle('dr-wide', state.drawer && wideTab());
    let offY = demo.on ? Math.min(($('player').offsetHeight || 0) * .5, innerHeight * .22) : 0;
    if (state.drawer && isPhone()) offY = Math.min(innerHeight * (wideTab() ? .44 : .31), innerHeight * .44);
    S3.setOffset(dw / 2, offY);
    // partie de la fenêtre réellement visible autour de l'axe optique (centre décalé de dw/2 et offY) -> cadrage de la caméra
    const Wd = innerWidth, Hd = innerHeight, cx = Wd / 2 + dw / 2, cy = Hd / 2 - offY;
    const topE = ($('top').offsetHeight || 56) + 14;
    let botE = Hd - (($('dock').offsetHeight || 70) + 18);
    if (demo.on) botE = Hd - (($('player').offsetHeight || 200) + 16);
    if (state.drawer && isPhone()) botE = Hd * (1 - (document.body.classList.contains('dr-wide') ? .88 : .62));
    const halfW = Math.min(cx - dw, Wd - cx), halfH = Math.max(Hd * .06, Math.min(cy - topE, botE - cy));
    S3.setFrame(2 * halfW / Wd, 2 * halfH / Hd);
  }
  function openDrawer(tab) { closeSheets(); if (demo.on) stopDemo(); state.drawer = true; $('bCalc').classList.add('on'); if (tab) setTab(tab); else layoutDrawer(); }
  function closeDrawer() { state.drawer = false; $('bCalc').classList.remove('on'); layoutDrawer(); }
  function setTab(tab) {
    state.tab = tab;
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $$('.pane').forEach(p => p.classList.toggle('on', p.id === 'p-' + tab));
    if (tab === 'note' && state.noteDirty) renderNote();
    if (tab === 'dwg' && state.dwgDirty !== false) renderDwg();
    if (tab === 'opt' && !state.opt) renderOpt();
    $('drawer').querySelector('.dr-body').scrollTop = 0;
    store.set('pl.tab', tab);
    layoutDrawer();
  }

  // ===================== Vues, calques, outils (maquette) =====================
  const SHEETS = ['views', 'layers', 'tools'];
  function closeSheets() { SHEETS.forEach(s => $('s-' + s).classList.remove('open')); $$('.db[data-s]').forEach(b => b.classList.remove('on')); }
  function buildButtons() {
    const vb = $('viewBtns'); vb.innerHTML = '';
    Object.keys(S3.views).forEach(key => {
      const d = document.createElement('div'); d.className = 'tg vb'; d.dataset.v = key;
      d.innerHTML = `<b>${esc(T3.viewName(key))}</b><span class="z">${esc(T3.viewSub(key))}</span>`;
      d.onclick = () => {
        const v = S3.views[key];
        if (v.r && S3.M.bars) setLayer(v.r, true);
        if (v.cut !== undefined) { S3.tween(ST, 'cut', v.cut, 900); syncCut(v.cut); }
        S3.go(key); closeSheets(); if (isPhone() && state.drawer) closeDrawer();
      };
      vb.appendChild(d);
    });
    const lb = $('layerBtns'); lb.innerHTML = '';
    T3.LAYERS.forEach(e => {
      const d = document.createElement('div'); d.className = 'tg'; d.dataset.k = e[0];
      d.innerHTML = `<span class="sw" style="background:${e[2]}"></span><div>${esc(T3.layerName(e))}<span class="z">${esc(T3.layerSub(e))}</span></div>`;
      d.onclick = () => setLayer(e[0], !G[e[0]].visible || (e[0] in ST.build && ST.build[e[0]] < .5));
      lb.appendChild(d);
    });
    syncUI();
  }
  function setLayer(key, on) {
    if (key in ST.build) { ST.build[key] = on ? 1 : 0; }
    G[key].visible = on;
    if (key[0] === 'r' && on && ST.xr < .5) S3.setXR(true);
    legend(); syncUI();
  }
  function syncUI() {
    $$('#layerBtns .tg').forEach(d => d.classList.toggle('on', d.dataset.k in ST.build ? ST.build[d.dataset.k] > .5 : G[d.dataset.k].visible));
    const x = S3.xrOn(); $('xr').classList.toggle('on', x); $('xrV').textContent = k(x ? 'yes' : 'no');
    $('tDim').classList.toggle('on', G.dims.visible); $('tRot').classList.toggle('on', ctl.autoRotate); $('tFlow').classList.toggle('on', S3.flowOn);
  }
  function legend(mode) {
    const rows = T3.legendRows(mode || (S3.flowOn ? 'flow' : null), G);
    $('legend').innerHTML = rows.map(r => `<div><i style="background:${r[0]}"></i>${esc(r[1])}</div>`).join('');
    $('legend').classList.toggle('show', rows.length > 0);
  }
  function lv() { return S3.M ? S3.M.V[S3.M.V.length - 1] : 1; }
  function syncCut(v) { const LV = lv(); $('cut').value = v >= LV ? 1000 : Math.round(v / LV * 1000); $('cutV').textContent = v >= LV ? 'off' : 'v = ' + N(v, 1) + ' m'; }
  function reset(moveCam) {
    S3.setFlow(false);
    for (const key in ST.build) { ST.build[key] = 1; G[key].visible = true; }
    ['rPP', 'rPS', 'rSL'].forEach(key => { G[key].visible = false; });
    G.axes.visible = G.dims.visible = true;
    S3.tween(ST, 'ex', 0, 600); S3.tween(ST, 'cut', S3.OFF, 10); ST.hcut = S3.OFF;
    $('ex').value = 0; $('cut').value = 1000; $('hcut').value = 320; $('exV').textContent = '0 %'; $('cutV').textContent = $('hcutV').textContent = 'off';
    S3.setXR(false); ctl.autoRotate = false; legend(); syncUI(); if (moveCam) S3.go('iso');
  }

  // ===================== Démonstration : raconte le projet en cours =====================
  const DUR = 9000;
  const ALL = { col: 1, pp: 1, ps: 1, sl: 1 };
  function pre(dims, ax) { ctl.autoRotate = false; G.dims.visible = !!dims; G.axes.visible = ax === undefined ? true : !!ax; S3.tween(ST, 'cut', S3.OFF, 400); ST.hcut = S3.OFF; }
  function show(rk) { ['rPP', 'rPS', 'rSL'].forEach(key => { G[key].visible = rk.includes(key); }); S3.setXR(rk.length > 0); S3.tween(ST, 'ex', 0, 600); legend(); syncUI(); }
  function runStep(i, moveCam) {
    const s = STEPS[i], hasB = !!(S3.M && S3.M.bars);
    if (s.id !== 'flow' && S3.flowOn) S3.setFlow(false);
    switch (s.id) {
      case 'intro': reset(false); ctl.autoRotate = true; ctl.autoRotateSpeed = .8; break;
      case 'col': pre(0); show([]); S3.build({ col: 1, pp: 0, ps: 0, sl: 0 }); break;
      case 'pp': pre(0); show([]); S3.build({ col: 1, pp: 1, ps: 0, sl: 0 }); break;
      case 'ps': pre(0); show([]); S3.build({ col: 1, pp: 1, ps: 1, sl: 0 }); break;
      case 'sl': pre(1); show([]); S3.build(ALL); break;
      case 'flow': pre(0); show([]); S3.build(ALL); S3.setFlow(true); break;
      case 'ex': pre(1); S3.build(ALL); show([]); setTimeout(() => { if (demo.on && STEPS[demo.i].id === 'ex') S3.tween(ST, 'ex', 1, 1800); }, 700); ctl.autoRotate = true; ctl.autoRotateSpeed = .7; break;
      default: pre(0, 0); S3.build(ALL); show(hasB ? s.layers : []); if (s.cut && hasB) S3.tween(ST, 'cut', S3.views.sect.cut, 1200);
    }
    if (s.id !== 'ex') S3.tween(ST, 'ex', 0, 600);
    if (moveCam !== false) S3.go(hasB || !s.layers ? s.v : 'iso', 2000);
    syncUI(); playerText();
  }
  function goStep(i) {
    demo.i = (i + STEPS.length) % STEPS.length; demo.t = 0;
    runStep(demo.i);
    [...$('pProg').children].forEach((e, j) => { e.firstChild.style.width = j < demo.i ? '100%' : '0'; });
  }
  function playerText() {
    const s = STEPS[demo.i]; if (!s) return;
    $('pNum').textContent = `${k('step')} ${demo.i + 1} / ${STEPS.length}`;
    $('pT').textContent = s.t; $('pZ').textContent = s.z; $('pX').textContent = s.x;
    $('pK').innerHTML = s.k.map(x => `<span>${esc(x)}</span>`).join('');
  }
  function startDemo() {
    closeSheets(); if (state.drawer) closeDrawer();
    STEPS = T3.steps(S3.M);
    const pr = $('pProg'); pr.innerHTML = '';
    STEPS.forEach((s, i) => { const e = document.createElement('i'); e.innerHTML = '<b></b>'; e.onclick = () => goStep(i); pr.appendChild(e); });
    demo.on = true; demo.play = true;
    $('dock').classList.add('hide'); $('player').classList.add('open'); $('tip').classList.remove('show'); hideHint();
    setPlay(); goStep(0); setTimeout(layoutDrawer, 450);
  }
  function stopDemo() { demo.on = false; $('player').classList.remove('open'); $('dock').classList.remove('hide'); reset(true); setTimeout(layoutDrawer, 10); }
  function setPlay() { $('pPlayI').textContent = demo.play ? '❚❚' : '▶'; $('pPlayT').textContent = k(demo.play ? 'pause' : 'play'); }
  function demoTick(dt) {
    if (!demo.on || !demo.play || !STEPS.length) return;
    demo.t += dt * 1000; const w = Math.min(1, demo.t / DUR);
    const bar = $('pProg').children[demo.i]; if (bar) bar.firstChild.style.width = (w * 100) + '%';
    if (w >= 1) { if (demo.i < STEPS.length - 1) goStep(demo.i + 1); else { demo.play = false; setPlay(); } }
  }

  // ===================== Langue =====================
  function applyLang() {
    const lg = PL.i18n.lang;
    document.documentElement.lang = lg === 'zh' ? 'zh-CN' : lg;
    $$('[data-i]').forEach(el => { el.textContent = t(el.dataset.i); });
    $$('[data-k]').forEach(el => { if (el.closest('#layerBtns')) return; el.textContent = k(el.dataset.k); });
    $$('[data-lang]').forEach(b => b.classList.toggle('on', b.dataset.lang === lg));
    if (state.ranges) renderRanges();
    S3.relabel(); buildButtons(); legend(); setPlay();
    if (state.inp) summaries(state.inp);
    header(); renderResults(); if (state.tab === 'note' && state.drawer) renderNote(); else state.noteDirty = true; if (state.tab === 'dwg' && state.drawer) renderDwg(); else state.dwgDirty = true; renderOpt();
    if (demo.on) { STEPS = T3.steps(S3.M); playerText(); }
    $('tip').classList.remove('show');
  }

  // ===================== Divers =====================
  let toastT = null;
  function toast(msg) { const e = $('toast'); e.textContent = msg; e.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('show'), 1800); }
  let hintOff = false;
  function hideHint() { if (hintOff) return; hintOff = true; $('hint').style.opacity = 0; }

  function init() {
    fillSelects();
    const qL = (URLQ.match(/[?#&]lang=(fr|en|zh)/) || [])[1];
    const nl = navigator.language || 'fr';
    PL.i18n.lang = qL || store.get('pl.lang') || (nl.startsWith('zh') ? 'zh' : nl.startsWith('en') ? 'en' : 'fr');
    const saved = /[?#&]report/.test(URLQ) ? null : store.get('pl.inp');
    const D = TYPE().DEFAULTS;
    state.inp = saved && saved.type === 'ribbed1' ? Object.assign(clone(D), saved, { loads: Object.assign(clone(D.loads), saved.loads), layout: Object.assign(clone(D.layout), saved.layout), options: Object.assign(clone(D.options), saved.options) }) : clone(D);
    toForm(state.inp);
    state.ranges = store.get('pl.ranges') || TYPE().autoRanges(state.inp);
    applyLang();
    layoutDrawer();
    compute('intro');
    applyLang();

    // saisie
    $('form').addEventListener('input', scheduleCompute);
    $('form').addEventListener('change', scheduleCompute);
    $$('#orientT button').forEach(b => b.addEventListener('click', () => { F('orient').value = b.dataset.o; syncOrient(); compute('morph'); }));
    $$('[data-step]').forEach(b => b.addEventListener('click', () => { const v = Math.min(6, Math.max(2, (+F('nsub').value || 3) + +b.dataset.step)); F('nsub').value = v; compute('morph'); }));
    $('btnExample').addEventListener('click', () => { toForm(clone(TYPE().DEFAULTS)); reset(false); compute('apply'); });
    // tiroir
    $('bCalc').onclick = () => { if (state.drawer) closeDrawer(); else openDrawer(store.get('pl.tab') || 'input'); };
    $('drClose').onclick = closeDrawer;
    $('stat').onclick = () => openDrawer('res');
    $$('.tabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
    $('dwgOut').addEventListener('click', e => { const z = e.target.closest('[data-z]'), v = e.target.closest('[data-v]'); if (v) seeView(state.dwgs[+v.dataset.v].view); else if (z) openDwg(+z.dataset.z); });
    $('dwgvClose').onclick = () => $('dwgView').classList.remove('open');
    $('dwgvIn').onclick = () => zoomDwg(.5); $('dwgvOut').onclick = () => zoomDwg(-.5);
    addEventListener('keydown', e => { if (e.key === 'Escape') $('dwgView').classList.remove('open'); });
    $('results').addEventListener('click', e => { const b = e.target.closest('[data-see]'); if (b) see(b.dataset.see); });
    // optimisation
    $('btnRun').addEventListener('click', runOpt);
    $('btnStop').addEventListener('click', stopOpt);
    $('btnAuto').addEventListener('click', () => { state.ranges = TYPE().autoRanges(fromForm() || state.inp); renderRanges(); });
    $('ranges').addEventListener('input', updateCount);
    $('optOut').addEventListener('click', e => {
      const th = e.target.closest('#optTable th[data-k]');
      if (th) { const kk = th.dataset.k; state.sort = { key: kk, dir: state.sort.key === kk ? -state.sort.dir : 1 }; state.tableOpen = true; renderOpt(); return; }
      const b = e.target.closest('[data-use]'); if (b && !b.disabled) useVariant(+b.dataset.use);
    });
    $('optOut').addEventListener('toggle', e => { if (e.target.id === 'tblCard') state.tableOpen = e.target.open; }, true);
    $('btnPrint').addEventListener('click', () => { if (state.noteDirty) renderNote(); if (state.r && state.r.steps) window.print(); });
    // langue
    $$('[data-lang]').forEach(b => b.addEventListener('click', () => { PL.i18n.lang = b.dataset.lang; store.set('pl.lang', b.dataset.lang); applyLang(); }));
    // dock et feuilles
    $$('.db[data-s]').forEach(b => b.onclick = () => { const s = b.dataset.s, open = $('s-' + s).classList.contains('open'); closeSheets(); if (isPhone() && state.drawer) closeDrawer(); if (!open) { $('s-' + s).classList.add('open'); b.classList.add('on'); syncUI(); } });
    $('xr').onclick = () => { S3.setXR(!S3.xrOn()); setTimeout(syncUI, 20); };
    $('ex').oninput = e => { ST.ex = e.target.value / 100; $('exV').textContent = e.target.value + ' %'; };
    $('cut').oninput = e => { const LV = lv(), v = e.target.value / 1000 * LV; ST.cut = e.target.value >= 1000 ? S3.OFF : v; $('cutV').textContent = e.target.value >= 1000 ? 'off' : 'v = ' + N(v, 1) + ' m'; };
    $('hcut').oninput = e => { const v = e.target.value / 100; ST.hcut = v >= 3.19 ? S3.OFF : v; $('hcutV').textContent = v >= 3.19 ? 'off' : 'y = ' + N(v, 2) + ' m'; };
    $('tFlow').onclick = () => { S3.setFlow(!S3.flowOn); if (S3.flowOn) { S3.go('bay'); closeSheets(); } legend(); syncUI(); };
    $('tRot').onclick = () => { ctl.autoRotate = !ctl.autoRotate; ctl.autoRotateSpeed = .6; syncUI(); };
    $('tDim').onclick = () => { G.dims.visible = !G.dims.visible; G.axes.visible = G.dims.visible; syncUI(); };
    $('tReset').onclick = () => { reset(true); closeSheets(); };
    // démo
    $('bDemo').onclick = startDemo; $('pClose').onclick = stopDemo; $('pNext').onclick = () => goStep(demo.i + 1); $('pPrev').onclick = () => goStep(demo.i - 1);
    $('pPlay').onclick = () => { demo.play = !demo.play; setPlay(); };
    addEventListener('keydown', e => {
      if (e.target.closest && e.target.closest('input,select,textarea')) return;
      if (!demo.on) { if (e.key === 'Escape') { closeSheets(); closeDrawer(); } return; }
      if (e.key === 'ArrowRight') goStep(demo.i + 1); if (e.key === 'ArrowLeft') goStep(demo.i - 1);
      if (e.key === ' ') { demo.play = !demo.play; setPlay(); e.preventDefault(); } if (e.key === 'Escape') stopDemo();
    });
    addEventListener('resize', () => layoutDrawer());
    setTimeout(hideHint, 8000);
    setTimeout(() => { $('loading').style.opacity = 0; setTimeout(() => $('loading').remove(), 600); }, 150);

    // paramètres d'URL (comme la maquette) : ?demo, ?step=n, ?view=, ?calc=tab, ?clean
    const mS = URLQ.match(/[?#&]step=(\d+)/), SHOT = /[?#&]shot/.test(URLQ);
    if (mS) setTimeout(() => { startDemo(); goStep(+mS[1]); demo.play = false; setPlay(); }, SHOT ? 300 : 2600);
    else if (/[?#&]demo/.test(URLQ)) setTimeout(startDemo, 2600);
    const mT = URLQ.match(/[?#&]calc=(input|res|opt|dwg|note)/); if (mT) openDrawer(mT[1]);
    const mV = URLQ.match(/[?#&]view=(\w+)/); if (mV && S3.views[mV[1]]) setTimeout(() => S3.go(mV[1], 10), SHOT ? 200 : 2700);
    if (/[?#&]clean/.test(URLQ)) { const st = document.createElement('style'); st.textContent = '#top,#dock,#hint,#legend,#tip,#player,#drawer{display:none!important}'; document.head.appendChild(st); setTimeout(() => { G.axes.visible = G.dims.visible = false; }, 300); }

    // PWA
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { $('offline').textContent = '· ' + t('ui.offline'); }).catch(() => {});
    }
    let deferred = null;
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; $('btnInstall').hidden = false; });
    $('btnInstall').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('btnInstall').hidden = true; });
    window.__app = { state, S3, compute, startDemo, stopDemo, goStep, openDrawer, closeDrawer, setTab, useVariant, runOpt };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
