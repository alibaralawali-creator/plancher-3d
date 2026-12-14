/* Rendu HTML de la note de calcul à partir des étapes neutres renvoyées par design().
   Mise en page « académique » d'après rapport/Rapport_final.pdf : page de garde, sommaire, chapitres « 第X章 »
   centrés avec filet fin-épais, tableaux et figures numérotés avec légende, récapitulatif final.
   render(steps, title, opts) — opts : { r (résultat complet), figs (PL.drawings.all(r)) }. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const LANG = () => PL.i18n.lang;
  const L = (fr, zh, en) => ({ fr, zh, en })[LANG()] || fr;
  const CH_OF = { 'n.layout': 'layout', 'n.slab': 'slab', 'n.ps': 'ps', 'n.pp': 'pp' };
  const ZH_NUM = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];

  function chapLabel(i) { return L(`Chapitre ${i}`, `第${ZH_NUM[i] || i}章`, `Chapter ${i}`); }
  function tabLabel(i) { return L(`Tableau ${i} —`, `表 ${i}`, `Table ${i} —`); }
  function figLabel(i) { return L(`Figure ${i} —`, `图 ${i}`, `Figure ${i} —`); }

  function cover(r, num0, date) {
    const num = (v, d) => d === undefined ? num0(v) : num0((Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d));
    const I = r.inp, Ly = I.layout, Q = r.qty || {}, m = r.m;
    const gx = I.grid.x, gy = I.grid.y;
    const grid = a => { const same = a.every(v => v === a[0]); return same ? `${a.length} × ${num(a[0] / 1000)} m` : a.map(v => num(v / 1000)).join(' + ') + ' m'; };
    const rows = [
      [L('Grille', '轴网', 'Grid'), `${grid(gx)} × ${grid(gy)}`],
      [L('Surface', '面积', 'Area'), r.geo ? `${num(r.geo.A, 2)} m²` : '—'],
      [L('Matériaux', '材料', 'Materials'), `${m.concrete} / ${m.steel} / ${m.stirrup}`],
      [L('Charges', '荷载', 'Loads'), `q_k = ${num(I.loads.qk)} kN/m² ; ${L('revêtement', '面层', 'finish')} ${num(I.loads.finish)} kN/m²`],
      [L('Poutres principales', '主梁 ZL1', 'Main beams'), `${Ly.bP} × ${Ly.hP} mm ${L('selon', '沿', 'along')} ${Ly.orient}`],
      [L('Poutres secondaires', '次梁 CL1', 'Secondary beams'), `${Ly.bS} × ${Ly.hS} mm, ${Ly.nsub} ${L('panneaux par travée', '等分每跨', 'panels per span')}`],
      [L('Dalle', '板 B1', 'Slab'), `h = ${Ly.hs} mm`],
      [L('Poteaux', '柱 KZ1', 'Columns'), `${I.col} × ${I.col} mm`]
    ];
    const ok = r.valid;
    const res = Q.costM2 ? `<div class="cv-res ${ok ? 'ok' : 'ko'}"><div><span>${L('Coût', '造价', 'Cost')}</span><b>${num(Q.costM2, 1)} ¥/m²</b></div><div><span>${L('Béton', '混凝土', 'Concrete')}</span><b>${num(Q.conc, 1)} m³</b></div><div><span>${L('Acier', '钢筋', 'Steel')}</span><b>${num(Q.steel, 2)} t</b></div><div><span>${L('Vérifications', '验算', 'Checks')}</span><b>${ok ? L('conforme', '全部满足', 'all satisfied') : L('non conforme', '存在不满足项', 'some fail')}</b></div></div>` : '';
    return `<section class="n-cover">
  <div class="cv-band"><span>${L('Planchers BA', '钢筋混凝土楼盖', 'RC Floors')}</span><span>${L('NOTE DE CALCUL', '计 算 书', 'CALCULATION NOTE')}</span></div>
  <div class="cv-main">
    <p class="cv-kicker">${L('Plancher nervuré à dalle portant dans un sens', '单向板肋梁楼盖', 'One-way ribbed floor')}</p>
    <h1 class="cv-title">${L('Note de calcul du plancher', '钢筋混凝土单向板肋梁楼盖设计计算书', 'Floor calculation note')}</h1>
    <p class="cv-alt">${L('钢筋混凝土单向板肋梁楼盖设计计算书', 'Note de calcul — plancher nervuré unidirectionnel en béton armé', '钢筋混凝土单向板肋梁楼盖设计计算书')}</p>
    <div class="cv-rule"></div>
    <table class="cv-data"><tbody>${rows.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</tbody></table>
    ${res}
  </div>
  <div class="cv-foot"><div><span>${L('Normes', '规范', 'Codes')}</span>GB 50010-2010 · GB 50009-2012</div><div><span>${L('Date', '日期', 'Date')}</span>${esc(date)}</div><div><span>${L('Logiciel', '软件', 'Software')}</span>${L('« Planchers BA » — étape 1 (hors ligne)', '“钢筋混凝土楼盖”软件 · 第1阶段', '“RC Floors” — stage 1')}</div></div>
</section>`;
  }

  function render(steps, title, opts) {
    opts = opts || {};
    const { t, num } = PL.i18n;
    const r = opts.r, figs = opts.figs || [];
    const isRef = s => /§|GB |CECS/.test(s);
    const txt = c => (c && typeof c === 'object' && c.t) ? esc(t(c.t, c.a)) : (isRef(String(c)) ? esc(c) : esc(num(c)));
    const math = s => esc(num(s)).replace(/\^(−?\d+)/g, '<sup>$1</sup>').replace(/_([A-Za-z0-9]+)/g, '<sub>$1</sub>');
    const nf = (v, d = 0) => num((Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toFixed(d));
    let h2 = 0, h3 = 0, tab = 0, fig = 0, curCh = null;
    const toc = [], body = [], lof = [], lot = [];
    const flushFigs = () => {
      if (!curCh) return;
      figs.filter(f => f.ch === curCh).forEach(f => {
        fig++; lof.push([fig, f.title]);
        body.push(`<figure class="n-fig"><div class="dwg-card">${f.svg}</div><figcaption><b>${figLabel(fig)}</b> ${esc(f.title)}${f.sub ? ` <span class="sc">(${esc(f.sub)})</span>` : ''}</figcaption></figure>`);
      });
      curCh = null;
    };
    steps.forEach(x => {
      switch (x.k) {
        case 'h2':
          flushFigs(); h2++; h3 = 0; curCh = CH_OF[x.t] || null;
          toc.push({ n: `${h2}`, t: t(x.t), sub: [] });
          body.push(`<h2 class="ch" id="s${h2}"><span class="chn">${chapLabel(h2)}</span><span class="cht">${esc(t(x.t))}</span></h2>`);
          break;
        case 'h3': h3++; toc[toc.length - 1].sub.push({ n: `${h2}.${h3}`, t: t(x.t) }); body.push(`<h3 id="s${h2}_${h3}"><span class="hn">${h2}.${h3}</span> ${esc(t(x.t))}</h3>`); break;
        case 'p': body.push(`<p>${esc(num(t(x.t, x.a)))}</p>`); break;
        case 'eq': body.push(`<div class="eq"><div class="eq-l">${esc(t(x.t))}</div><div class="eq-f"><span class="fx">${math(x.f)}</span>${x.v ? `<span class="v">= ${math(x.v)}</span>` : ''}${x.res ? `<span class="r">= ${math(x.res)}</span>` : ''}</div><div class="eq-ref">${x.ref ? txt(x.ref) : ''}</div></div>`); break;
        case 'chk': body.push(`<div class="chk ${x.ok ? 'ok' : 'ko'}"><span class="mark">${x.ok ? '✔' : '✘'}</span><b>${esc(t(x.t))}</b><span class="cv">${math(x.v)}</span>${x.ref ? `<span class="eq-ref">${txt(x.ref)}</span>` : ''}</div>`); break;
        case 'tbl': {
          tab++; lot.push([tab, t(x.cap)]);
          const nc = x.head.length;
          const head = x.head.map(c => `<th>${txt(c)}</th>`).join('');
          const rows = x.rows.map(rw => '<tr>' + rw.map((c, i) => `<td${i === 0 ? ' class="c0"' : ''}>${txt(c)}</td>`).join('') + '</tr>').join('');
          body.push(`<div class="tblwrap"><table class="nt nc${Math.min(nc, 9)}"><caption><b>${tabLabel(tab)}</b> ${esc(t(x.cap))}</caption><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`);
          break;
        }
      }
    });
    flushFigs();
    // ---- récapitulatif final ----
    if (r && r.qty && r.pp) {
      h2++;
      const Q = r.qty, okN = r.checks.filter(c => c.ok).length, totN = r.checks.length;
      const M = PL.scene3d ? PL.scene3d.model(r) : null, Bx = M && M.bars;
      const sym = r.m.sym, symv = r.m.symv, bb = b => b ? PL.RC.barTxt(b, sym) : '—', sb = b => b ? `${sym}${b.d}@${b.s}` : '—', st = b => b ? `${symv}${b.d}@${b.s}` : '—';
      toc.push({ n: `${h2}`, t: L('Récapitulatif', '设计结果汇总', 'Final summary'), sub: [] });
      const rowsB = Bx ? [
        [L('Dalle B1', '板 B1', 'Slab B1'), `${L('bas', '底筋', 'bottom')} ${sb(Bx.slab.bot)} ; ${L('chapeaux', '负筋', 'top')} ${sb(Bx.slab.topB)} ; ${L('répartition', '分布筋', 'distribution')} ${sb(Bx.slab.dist)}`],
        [L('Poutre secondaire CL1', '次梁 CL1', 'Secondary beam CL1'), `${L('travée', '跨中', 'span')} ${bb(Bx.ps.bot)} ; ${L('appui B', 'B 支座', 'support B')} ${bb(Bx.ps.topB)} ; ${L('étriers', '箍筋', 'stirrups')} ${Bx.ps.st.map(st).join(' / ')}`],
        [L('Poutre principale ZL1', '主梁 ZL1', 'Main beam ZL1'), `${L('travée', '跨中', 'span')} ${bb(Bx.pp.bot1)} ; ${L('appui B', 'B 支座', 'support B')} ${bb(Bx.pp.topB)} ; ${L('filants', '通长筋', 'continuous')} ${bb(Bx.pp.corner)}`],
        [L('ZL1 : étriers, suspentes, peau', 'ZL1 箍筋、吊筋、腰筋', 'ZL1: stirrups, hangers, skin'), `${Bx.pp.st.map(st).join(' / ')} ; ${Bx.pp.hang ? Bx.pp.hang.n + sym + Bx.pp.hang.d : '—'} ; ${Bx.pp.skin ? 'G' + 2 * Bx.pp.skin.n + sym + Bx.pp.skin.d : '—'}`]
      ] : [];
      tab++; lot.push([tab, L('Armatures retenues (après vérification ELS)', '最终配筋（含正常使用验算调整）', 'Adopted reinforcement (after SLS)')]);
      body.push(`<section class="n-recap"><h2 class="ch" id="s${h2}"><span class="chn">${chapLabel(h2)}</span><span class="cht">${L('Récapitulatif', '设计结果汇总', 'Final summary')}</span></h2>
<div class="rc-kpi"><div><span>${L('Coût', '造价', 'Cost')}</span><b>${nf(Q.costM2, 1)}</b><i>¥/m²</i></div><div><span>${L('Coût total', '总造价', 'Total')}</span><b>${nf(Q.cost, 0)}</b><i>¥</i></div><div><span>${L('Béton', '混凝土', 'Concrete')}</span><b>${nf(Q.conc, 1)}</b><i>m³</i></div><div><span>${L('Acier', '钢筋', 'Steel')}</span><b>${nf(Q.steel, 2)}</b><i>t (${nf(Q.steelKgM2, 1)} kg/m²)</i></div><div><span>${L('Coffrage', '模板', 'Formwork')}</span><b>${nf(Q.form, 0)}</b><i>m²</i></div><div class="${r.valid ? 'ok' : 'ko'}"><span>${L('Vérifications', '验算', 'Checks')}</span><b>${okN} / ${totN}</b><i>${r.valid ? L('toutes satisfaites', '全部满足', 'all satisfied') : L('à revoir', '需修改', 'to revise')}</i></div></div>
<div class="tblwrap"><table class="nt nc2"><caption><b>${tabLabel(tab)}</b> ${lot[lot.length - 1][1]}</caption><thead><tr><th>${L('Élément', '构件', 'Member')}</th><th>${L('Armatures', '配筋', 'Reinforcement')}</th></tr></thead><tbody>${rowsB.map(([a, b]) => `<tr><td class="c0">${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody></table></div>
<p class="rc-end">${r.valid ? L('Toutes les vérifications ELU et ELS sont satisfaites : la solution peut être retenue.', '承载能力及正常使用极限状态验算均满足要求，方案可行。', 'All ULS and SLS checks are satisfied: the solution can be adopted.') : L('Certaines vérifications ne sont pas satisfaites : modifier les sections (voir les tableaux de vérification).', '部分验算不满足，应调整截面（见验算表）。', 'Some checks fail: revise the sections (see the check tables).')}</p></section>`);
    }
    const date = new Date().toLocaleDateString(LANG() === 'zh' ? 'zh-CN' : LANG() === 'en' ? 'en-GB' : 'fr-FR', { year: 'numeric', month: 'long', day: 'numeric' });
    const tocHtml = `<nav class="toc"><h2 class="toc-t">${L('Sommaire', '目　录', 'Contents')}<small>${L('目录', 'Sommaire', '目录')}</small></h2>
<ol class="toc-l">${toc.map(c => `<li class="t1"><a href="#s${c.n}"><span class="tn">${chapLabel(+c.n)}</span><span class="tt">${esc(c.t)}</span></a>${c.sub.length ? `<ol>${c.sub.map(s => `<li class="t2"><a href="#s${s.n.replace('.', '_')}"><span class="tn">${s.n}</span><span class="tt">${esc(s.t)}</span></a></li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>
<div class="lists">${lof.length ? `<div><h3>${L('Liste des figures', '插图目录', 'List of figures')}</h3><ol>${lof.map(([i, x]) => `<li><span class="tn">${figLabel(i).replace(' —', '')}</span><span class="tt">${esc(x)}</span></li>`).join('')}</ol></div>` : ''}<div><h3>${L('Liste des tableaux', '表格目录', 'List of tables')}</h3><ol>${lot.map(([i, x]) => `<li><span class="tn">${tabLabel(i).replace(' —', '')}</span><span class="tt">${esc(x)}</span></li>`).join('')}</ol></div></div></nav>`;
    const head = r ? cover(r, num, date) : `<header class="note-head"><h1>${esc(title || t('n.docTitle'))}</h1><p class="muted">${esc(t('n.generated'))} ${esc(date)} — GB 50010-2010 / GB 50009-2012</p></header>`;
    // en-tête / pied de page de l'impression (boîtes de marge @page)
    const hdr = L('Plancher nervuré en béton armé · Note de calcul', '钢筋混凝土单向板肋梁楼盖设计 · 计算书', 'RC ribbed floor · Calculation note').replace(/"/g, '');
    const pageCss = `<style class="n-page">@media print{@page{@top-center{content:"${hdr}";font:8.5pt "Times New Roman",SimSun,serif;color:#9e1b1b;border-bottom:.6pt solid #9e1b1b;vertical-align:bottom;padding-bottom:1.5mm;margin-bottom:3mm}@bottom-center{content:"— " counter(page) " —";font:9pt "Times New Roman",serif;color:#333}}@page cover{@top-center{content:none;border:0}@bottom-center{content:none}}}</style>`;
    return `${pageCss}${head}${tocHtml}<div class="n-body">${body.join('\n')}</div>`;
  }
  PL.renderNote = render;
})(typeof self !== 'undefined' ? self : globalThis);
