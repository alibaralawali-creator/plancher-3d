/* Textes de la maquette 3D (interface, fiches, étapes de démonstration) en FR / 中文 / EN.
   Les valeurs viennent des résultats du moteur : rien n'est codé en dur pour un projet particulier. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const lang = () => PL.i18n.lang;
  const L = (fr, zh, en) => ({ fr, zh, en })[lang()] || fr;
  const { CIRC, LETT } = PL.scene3d;

  // ---------- nombres ----------
  function n(v, d) {
    if (v === null || v === undefined || !isFinite(v)) return '—';
    let s = (+v).toFixed(d === undefined ? 0 : d);
    const [i, f] = s.split('.');
    s = i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (f ? (lang() === 'fr' ? ',' : '.') + f : '');
    return s.replace('-', '−');
  }
  const m1 = v => n(v, 1), m2 = v => n(v, 2);
  const mmTxt = v => n(v * 1000, 0);

  // ---------- interface ----------
  const K = {
    demo: ['Démo', '演示', 'Demo'], views: ['Vues', '视图', 'Views'], layers: ['Calques', '图层', 'Layers'], tools: ['Outils', '工具', 'Tools'], calc: ['Calcul', '计算', 'Design'],
    viewsSub: ['transitions animées', '动画切换', 'animated transitions'], layersSub: ['toucher pour afficher / masquer', '点击显示 / 隐藏', 'tap to show / hide'],
    xray: ['Rayons X', '透视', 'X-ray'], xrayT: ['Béton transparent', '混凝土半透明', 'Transparent concrete'], xrayZ: ['montre les armatures', '显示钢筋', 'shows the reinforcement'],
    exploded: ['Vue éclatée', '爆炸图', 'Exploded view'], vcut: ['Coupe verticale (sens des PP)', '竖向剖切（沿主梁方向）', 'Vertical section (along main beams)'], hcut: ['Coupe horizontale', '水平剖切', 'Horizontal section'],
    flow: ['Chemin des charges', '传力路线', 'Load path'], flowZ: ['animation', '动画', 'animation'], rot: ['Rotation auto', '自动旋转', 'Auto-rotate'], rotZ: ['', '', ''],
    dims: ['Cotes', '尺寸标注', 'Dimensions'], dimsZ: ['et axes', '与轴线', 'and axes'], reset: ['Réinitialiser', '复位', 'Reset'], resetZ: ['vue d\'ensemble', '整体视图', 'overall view'],
    tInput: ['Données', '输入', 'Input'], tRes: ['Résultats', '结果', 'Results'], tOpt: ['Optimiser', '优化', 'Optimise'], tNote: ['Note', '计算书', 'Report'], tDwg: ['Plans', '图纸', 'Drawings'],
    fig: ['Figure', '图', 'Figure'], zoom: ['Agrandir', '放大', 'Enlarge'], see3d: ['Voir en 3D', '三维查看', 'See in 3D'], dwgTitle: ['Plans et dessins', '施工图与计算简图', 'Drawings'], dwgIntro: ['Dessins générés à partir des résultats du calcul (à l’échelle, cotés). Ils figurent aussi dans la note imprimée.', '图纸由计算结果自动生成（按比例、带尺寸），并编入打印的计算书。', 'Drawings generated from the results (to scale, dimensioned). They are also included in the printed note.'],
    inTitle: ['Dimensionner le plancher', '楼盖设计', 'Design the floor'], demoT: ['Démonstration', '演示', 'Demonstration'],
    hint: ['Glisser : tourner · pincer / molette : zoom · toucher un élément', '拖动旋转 · 双指 / 滚轮缩放 · 点击构件', 'Drag: rotate · pinch / wheel: zoom · tap an element'],
    yes: ['oui', '是', 'yes'], no: ['non', '否', 'no'], pause: ['Pause', '暂停', 'Pause'], play: ['Lecture', '播放', 'Play'], step: ['Étape', '步骤', 'Step'],
    rebuilt: ['Modèle reconstruit', '模型已更新', 'Model rebuilt'], applied: ['Variante appliquée au projet', '已应用该方案', 'Variant applied to the project'],
    bad: ['non conforme', '不满足', 'fails'], ok: ['conforme', '满足', 'complies'], noBars: ['Ferraillage indisponible : solution non calculable.', '无法配筋：方案无法计算。', 'Reinforcement unavailable: the solution cannot be computed.'],
    secTbl: ['Données du projet', '设计数据', 'Project data'], barTbl: ['Ferraillage calculé', '计算配筋', 'Computed reinforcement'], element: ['Élément', '构件', 'Member'], section: ['Section', '截面', 'Section'], span: ['Portée', '跨度', 'Span'],
    zone: ['Zone', '部位', 'Zone'], bars: ['Aciers', '钢筋', 'Bars'], see3d: ['Voir en 3D', '三维查看', 'Show in 3D'], badEl: ['Éléments à revoir (en rouge clignotant sur la maquette)', '需修改的构件（模型中红色闪烁）', 'Members to revise (flashing red in the model)']
  };
  const k = key => { const e = K[key]; return e ? e[{ fr: 0, zh: 1, en: 2 }[lang()]] : key; };

  const VIEWN = {
    iso: ['Perspective', '轴测图', 'Perspective'], top: ['Dessus', '俯视', 'Top'], under: ['Dessous', '仰视 · 梁格', 'Underside'], low: ['Vue basse', '低角度', 'Low view'],
    bay: ['Une travée', '单个柱网', 'One bay'], node: ['Nœud poutres-poteau', '梁柱节点', 'Beam-column node'], slabR: ['Aciers dalle', '板配筋', 'Slab bars'],
    psR: ['Aciers PS', '次梁配筋', 'SB bars'], ppR: ['PP en travée', '主梁跨中', 'MB mid-span'], supB: ['PP sur appui B', '主梁支座', 'MB at support B'], sect: ['Coupe de la PP', '主梁剖面', 'MB section']
  };
  const viewName = key => { const e = VIEWN[key]; return e ? e[{ fr: 0, zh: 1, en: 2 }[lang()]] : key; };
  const viewSub = key => { const e = VIEWN[key]; return e ? (lang() === 'zh' ? e[0] : e[1]) : ''; };

  const LAYERS = [['col', ['Poteaux', '柱 KZ1', 'Columns'], '#b9b2ab'], ['pp', ['Poutres principales', '主梁 ZL1', 'Main beams'], '#c4302b'], ['ps', ['Poutres secondaires', '次梁 CL1', 'Secondary beams'], '#d2cbc4'],
    ['sl', ['Dalle', '板 B1', 'Slab'], '#eae6e1'], ['rPP', ['Aciers PP', '主梁钢筋', 'MB bars'], '#ff6b6b'], ['rPS', ['Aciers PS', '次梁钢筋', 'SB bars'], '#a78bfa'], ['rSL', ['Aciers dalle', '板钢筋', 'Slab bars'], '#ffb020'],
    ['axes', ['Axes', '轴线', 'Axes'], '#d2443b'], ['dims', ['Cotes', '尺寸', 'Dimensions'], '#9fb3d9']];
  const layerName = e => e[1][{ fr: 0, zh: 1, en: 2 }[lang()]];
  const layerSub = e => lang() === 'zh' ? e[1][0] : e[1][1];

  function legendRows(mode, G) {
    if (mode === 'flow') return [['#dfe6f2', L('Charge sur la dalle', '板上荷载', 'Load on the slab')], ['#f5a524', L('→ poutre secondaire', '→ 次梁', '→ secondary beam')], ['#ff5a5f', L('→ poutre principale', '→ 主梁', '→ main beam')], ['#7dd3fc', L('→ poteau → fondation', '→ 柱 → 基础', '→ column → foundation')]];
    const r = [];
    if (G.rPP.visible) r.push(['#ff6b6b', L('PP : aciers inférieurs', '主梁底筋', 'MB: bottom bars')], ['#ffd166', L('PP : aciers supérieurs', '主梁上部筋', 'MB: top bars')], ['#4f8cff', L('Étriers', '箍筋', 'Stirrups')], ['#30c48d', L('Suspentes', '吊筋', 'Hanger bars')], ['#c084fc', L('Armatures de peau', '腰筋', 'Skin bars')]);
    if (G.rPS.visible) r.push(['#a78bfa', L('PS : aciers', '次梁钢筋', 'SB: bars')]);
    if (G.rSL.visible) r.push(['#ffb020', L('Dalle : inférieurs', '板底筋', 'Slab: bottom bars')], ['#ff7ab6', L('Dalle : chapeaux', '板面负筋', 'Slab: top bars')], ['#7dd3fc', L('Dalle : répartition', '分布筋', 'Slab: distribution')]);
    return r;
  }

  // ---------- aides ----------
  const sl = (M, b) => b ? `${M.sym}${b.d}@${b.s}` : '—';
  const bm = (M, b) => b ? PL.RC.barTxt(b, M.sym) : '—';
  const stx = (M, b) => b ? `${M.symv}${b.d}@${b.s}` : '—';
  const uAx = (M, i) => M.oY ? CIRC(i) : LETT(i);
  const vAx = (M, j) => M.oY ? LETT(j) : CIRC(j);
  const gridTxt = M => {
    const g = a => a.every(v => Math.abs(v - a[0]) < 1e-9) ? `${a.length} × ${m1(a[0])}` : a.map(m1).join(' + ');
    return `${g(M.gx)} m × ${g(M.gy)} m`;
  };
  const clearSp = (M, bar, b) => {   // espacement net du premier lit (mm)
    if (!bar) return null; const lay = PL.scene3d.layers(bar, b, M.cb, 10)[0]; if (!lay || lay.xs.length < 2) return null;
    return (lay.xs[1] - lay.xs[0]) - lay.d;
  };
  const row = (rs, key) => rs.find(x => x.k === key);
  function axesRange(M) { return { u: `${uAx(M, 0)}–${uAx(M, M.U.length - 1)}`, v: `${vAx(M, 0)}–${vAx(M, M.V.length - 1)}` }; }

  // ---------- fiches au clic ----------
  function fiche(info, M) {
    if (!info || !M) return null;
    const r = M.r, inp = r.inp, Ly = inp.layout, B = M.bars, S = r.slab, B2 = r.ps, B1 = r.pp;
    const ok = c => c ? ' ✓' : ' ✗';
    switch (info.k) {
      case 'col': {
        const uI = M.oY ? info.ix : info.jz, vI = M.oY ? info.jz : info.ix;
        const tu = ((M.lPS[uI - 1] || 0) + (M.lPS[uI] || 0)) / 2, tv = ((M.lPP[vI - 1] || 0) + (M.lPP[vI] || 0)) / 2, At = tu * tv;
        const d = [`${inp.col} × ${inp.col} mm`, num('±0.000 → +3.000')];
        if (r.qty) {
          const gA = r.qty.conc * inp.loads.gc / M.r.geo.A + inp.loads.finish + inp.loads.plasterG * inp.loads.plasterT / 1000;
          const qu = inp.factors.gG * gA + inp.factors.gQ * (r.gL || 1) * inp.loads.qk;
          d.push(L(`Aire tributaire ≈ ${m1(At)} m² · N ≈ ${n(qu * At, 0)} kN (estimation)`, `从属面积 ≈ ${m1(At)} m² · N ≈ ${n(qu * At, 0)} kN（估算）`, `Tributary area ≈ ${m1(At)} m² · N ≈ ${n(qu * At, 0)} kN (estimate)`));
        }
        d.push(L('Nœud : reçoit les PP et les PS', '节点：承受主梁与次梁', 'Node: receives the main and secondary beams'));
        return { t: L('Poteau KZ1 · ', '柱 KZ1 · ', 'Column KZ1 · ') + CIRC(info.ix) + '/' + LETT(info.jz), z: L('柱 KZ1', 'Poteau', '柱 KZ1'), d };
      }
      case 'pp': {
        const l = M.lPP[info.span];
        const d = [`${Ly.bP} × ${Ly.hP} mm`, L(`l₀ = ${m2(l)} m · ${M.lPP.length} travées continues`, `l₀ = ${m2(l)} m · ${M.lPP.length} 跨连续梁`, `l₀ = ${m2(l)} m · ${M.lPP.length} continuous spans`),
          L(`Porte ${M.nsub - 1} PS par travée (charges ponctuelles)`, `每跨承受 ${M.nsub - 1} 根次梁（集中荷载）`, `Carries ${M.nsub - 1} secondary beams per span (point loads)`)];
        if (B1 && B1.spans) {
          const sp = B1.spans[info.span];
          d.push(L(`Enveloppe : M⁺ = ${m1(sp.Mmax)} kN·m, M⁻ travée = ${m1(sp.Mmin)} kN·m`, `包络：跨中 M⁺ = ${m1(sp.Mmax)} kN·m，M⁻ = ${m1(sp.Mmin)} kN·m`, `Envelope: M⁺ = ${m1(sp.Mmax)} kN·m, span M⁻ = ${m1(sp.Mmin)} kN·m`));
          if (B) d.push(L(`Aciers : ${bm(M, B.pp.bot1)} en bas · ${bm(M, B.pp.topB)} sur appui`, `配筋：底筋 ${bm(M, B.pp.bot1)} · 支座 ${bm(M, B.pp.topB)}`, `Bars: ${bm(M, B.pp.bot1)} bottom · ${bm(M, B.pp.topB)} at support`));
        }
        return { t: L('Poutre principale ZL1 · axe ', '主梁 ZL1 · 轴 ', 'Main beam ZL1 · axis ') + uAx(M, info.line) + ' · ' + vAx(M, info.span) + '–' + vAx(M, info.span + 1), z: L('主梁 ZL1', 'Poutre principale', '主梁 ZL1'), d, bad: !r.valid && badKinds(r).includes('pp') };
      }
      case 'ps': {
        const ln = B2 ? B2.ln[info.span] : M.lPS[info.span] - M.bP;
        const d = [`${Ly.bS} × ${Ly.hS} mm`, L(`l₀ = ${m2(ln)} m · ${M.lPS.length} travées`, `l₀ = ${m2(ln)} m · ${M.lPS.length} 跨`, `l₀ = ${m2(ln)} m · ${M.lPS.length} spans`),
          info.grid ? L('Sur une file de poteaux, mais reste une PS (aucune poutre ne s\'appuie dessus)', '位于柱列上，但仍为次梁（无梁支承于其上）', 'On a column line, but still a secondary beam (no beam rests on it)')
            : L('Appuyée sur les poutres principales', '支承于主梁', 'Supported by the main beams')];
        if (B2 && B2.rows) { const a = row(B2.rows, '1'), b = row(B2.rows, 'B'); d.push(L(`M₁ = ${m1(a.M)} · M_B = ${m1(b.M)} kN·m (redistribution)`, `M₁ = ${m1(a.M)} · M_B = ${m1(b.M)} kN·m（塑性重分布）`, `M₁ = ${m1(a.M)} · M_B = ${m1(b.M)} kN·m (redistribution)`)); }
        if (B) d.push(L(`Aciers : ${bm(M, B.ps.bot)} en travée · ${bm(M, B.ps.topB)} sur appui · ${stx(M, B.ps.st[1])}`, `配筋：跨中 ${bm(M, B.ps.bot)} · 支座 ${bm(M, B.ps.topB)} · ${stx(M, B.ps.st[1])}`, `Bars: ${bm(M, B.ps.bot)} span · ${bm(M, B.ps.topB)} support · ${stx(M, B.ps.st[1])}`));
        return { t: L('Poutre secondaire CL1 · ', '次梁 CL1 · ', 'Secondary beam CL1 · ') + uAx(M, info.span) + '–' + uAx(M, info.span + 1), z: L('次梁 CL1', 'Poutre secondaire', '次梁 CL1'), d };
      }
      case 'sl': {
        const s = r.geo.s, ratio = Math.min(...M.lPS) / s;
        const d = [`h = ${Ly.hs} mm · l₀ = ${S ? m2(S.l0) : m2(s - M.bS)} m`,
          ratio >= 2 ? L(`Unidirectionnelle : ${m2(Math.min(...M.lPS))} / ${m2(s)} = ${m2(ratio)} > 2`, `单向板：${m2(Math.min(...M.lPS))} / ${m2(s)} = ${m2(ratio)} > 2`, `One-way: ${m2(Math.min(...M.lPS))} / ${m2(s)} = ${m2(ratio)} > 2`)
            : L(`Rapport ${m2(ratio)} < 2 : dalle bidirectionnelle ✗`, `长短边比 ${m2(ratio)} < 2：双向板 ✗`, `Ratio ${m2(ratio)} < 2: two-way slab ✗`)];
        if (S) d.push(L(`q = ${m2(S.q)} kN/m (bande de 1 m)`, `q = ${m2(S.q)} kN/m（1 m 板带）`, `q = ${m2(S.q)} kN/m (1 m strip)`));
        if (B) d.push(L(`Aciers : ${sl(M, B.slab.bot)} en bas · ${sl(M, B.slab.topB)} chapeaux`, `配筋：板底 ${sl(M, B.slab.bot)} · 支座 ${sl(M, B.slab.topB)}`, `Bars: ${sl(M, B.slab.bot)} bottom · ${sl(M, B.slab.topB)} top`));
        return { t: L('Dalle B1', '板 B1', 'Slab B1'), z: L('板 B1', 'Dalle', '板 B1'), d };
      }
      case 'bar': return barFiche(info.id, M, ok);
    }
    return null;
  }
  function barFiche(id, M, ok) {
    const r = M.r, B = M.bars, S = r.slab, B2 = r.ps, B1 = r.pp, m = r.m, Ly = r.inp.layout, sls = r.sls || {};
    if (!B) return null;
    const P = B.pp, Q = B.ps, D = B.slab;
    const F = (t, z, d) => ({ t, z, d: d.filter(Boolean) });
    switch (id) {
      case 'ppBot1': case 'ppBot1b': {
        const cs = clearSp(M, P.bot1, Ly.bP);
        return F(`${bm(M, P.bot1)} — ` + L('aciers inférieurs, travée de rive', '主梁底筋（边跨）', 'bottom bars, end span'), '主梁底筋', [
          `As = ${n(P.bot1.As, 0)} ≥ ${n(B1.AsSpan, 0)} mm²` + ok(P.bot1.As >= B1.AsSpan - 1e-6),
          L(`M max = ${m1(B1.Mspan)} kN·m (section en T, b'f = ${n(B1.bf, 0)} mm)`, `M max = ${m1(B1.Mspan)} kN·m（T 形截面 b'f = ${n(B1.bf, 0)} mm）`, `M max = ${m1(B1.Mspan)} kN·m (T-section, b'f = ${n(B1.bf, 0)} mm)`),
          cs !== null && L(`Espacement net ${m1(cs)} mm ≥ max(25 ; d)`, `净距 ${m1(cs)} mm ≥ max(25 ; d)`, `Clear spacing ${m1(cs)} mm ≥ max(25 ; d)`) + ok(cs >= Math.max(25, P.bot1.d) - .5),
          sls.pp && sls.pp.bSini && sls.pp.bSini !== P.bot1 && L(`Augmenté de ${bm(M, sls.pp.bSini)} pour l'ELS`, `因正常使用验算由 ${bm(M, sls.pp.bSini)} 增大`, `Increased from ${bm(M, sls.pp.bSini)} for the SLS`)]);
      }
      case 'ppBot2': return F(`${bm(M, P.bot2)} — ` + L('inférieurs, travée intermédiaire', '中跨底筋', 'bottom, interior span'), '中跨底筋', [`As = ${n(P.bot2.As, 0)} mm²`, B1.spans[1] && `M = ${m1(B1.spans[1].Mmax)} kN·m`]);
      case 'ppCorner': return F(`${bm(M, P.corner)} — ` + L('aciers hauts filants', '上部通长筋', 'continuous top bars'), '通长筋 / 架立筋', [`As = ${n(P.corner.As, 0)} ≥ ${n(B1.AsT, 0)} mm²`, L('Recouvrement 150 mm avec les chapeaux (22G101-1)', '与支座负筋搭接 150 mm（22G101-1）', '150 mm lap with the support bars (22G101-1)'), L('Tiennent les étriers', '固定箍筋', 'Hold the stirrups')]);
      case 'ppTopB1': case 'ppTopB2': return F(`${bm(M, P.topB)} — ` + L('appui B', '支座负筋', 'support B') + (P.topB.rows > 1 ? L(`, ${P.topB.rows} lits`, `，${P.topB.rows} 排`, `, ${P.topB.rows} layers`) : ''), '支座负筋', [
        `As = ${n(P.topB.As, 0)} ≥ ${n(B1.AsB, 0)} mm²` + ok(P.topB.As >= B1.AsB - 1e-6),
        L(`M au nu = ${m1(B1.MB)} kN·m · ξ = ${n(B1.rB.xi, 3)} < ξb = ${n(m.xib, 3)}`, `支座边缘 M = ${m1(B1.MB)} kN·m · ξ = ${n(B1.rB.xi, 3)} < ξb = ${n(m.xib, 3)}`, `M at face = ${m1(B1.MB)} kN·m · ξ = ${n(B1.rB.xi, 3)} < ξb = ${n(m.xib, 3)}`) + ok(B1.rB.xi <= m.xib),
        L('Arrêt selon le diagramme des matériaux', '按抵抗弯矩图截断', 'Curtailed per the resisting-moment diagram')]);
      case 'ppSkin': return F(`${P.skin.n}${M.sym}${P.skin.d} ` + L('de peau par face', '腰筋（每侧）', 'skin bars per face'), '腰筋', [`hw = ${n(B1.hw, 0)} mm ≥ 450 mm`, `As = ${n(P.skin.As, 0)} ≥ 0,1 % b hw = ${n(P.skin.req, 0)} mm²`.replace('0,1', lang() === 'fr' ? '0,1' : '0.1'), L('Espacement ≤ 200 mm', '间距 ≤ 200 mm', 'Spacing ≤ 200 mm')]);
      case 'ppSt': return F(L('Étriers ZL1, crochets 135°', '主梁箍筋，135° 弯钩', 'ZL1 stirrups, 135° hooks'), '箍筋', [
        L(`${stx(M, P.st[0])} côté A · ${stx(M, P.st[1])} à gauche de B · ${stx(M, P.st[2])} à droite de B`, `A 端 ${stx(M, P.st[0])} · B 左 ${stx(M, P.st[1])} · B 右 ${stx(M, P.st[2])}`, `${stx(M, P.st[0])} at A · ${stx(M, P.st[1])} left of B · ${stx(M, P.st[2])} right of B`),
        ...B1.shear.filter(x => x.Vcs).map(x => `${x.n} : Vcs = ${m1(x.Vcs)} ≥ V = ${m1(x.V)} kN` + ok(x.Vcs >= x.V - 1e-6))]);
      case 'ppHang': return F(`${P.hang.n}${M.sym}${P.hang.d} ` + L(`suspentes à ${P.alpha}°`, `吊筋 ${P.alpha}°`, `hanger bars at ${P.alpha}°`), '吊筋', [
        L(`F = ${m1(P.F)} kN (réaction de la PS)`, `F = ${m1(P.F)} kN（次梁传来）`, `F = ${m1(P.F)} kN (SB reaction)`),
        `Asb = F / (2 fy sin ${P.alpha}°) = ${n(B1.Asb, 0)} ≤ ${n(P.hang.As, 0)} mm²` + ok(B1.Asb <= P.hang.As + 1e-6)]);
      case 'psBot1': case 'psBot1b': { const a = row(B2.rows, '1'); const cs = clearSp(M, Q.bot, Ly.bS);
        return F(`${bm(M, Q.bot)} — ` + L('PS, inférieurs, travée 1', '次梁底筋（边跨）', 'SB bottom bars, span 1'), '次梁底筋', [
          `As = ${n(Q.bot.As, 0)} ≥ ${n(a.As, 0)} mm²` + ok(Q.bot.As >= a.As - 1e-6), L(`Section en T, b'f = ${n(B2.bf, 0)} mm`, `T 形截面 b'f = ${n(B2.bf, 0)} mm`, `T-section, b'f = ${n(B2.bf, 0)} mm`),
          cs !== null && L(`Espacement net ${m1(cs)} mm`, `净距 ${m1(cs)} mm`, `Clear spacing ${m1(cs)} mm`)]); }
      case 'psTopB': { const b = row(B2.rows, 'B'); return F(`${bm(M, Q.topB)} — ` + L('PS, chapeaux, appui B', '次梁支座负筋', 'SB top bars, support B'), '次梁支座负筋', [`As = ${n(Q.topB.As, 0)} ≥ ${n(b.As, 0)} mm²` + ok(Q.topB.As >= b.As - 1e-6), `M_B = ${m1(b.M)} kN·m · ξ = ${n(b.r.xi, 3)} ≤ 0,35`.replace('0,35', lang() === 'fr' ? '0,35' : '0.35'), L('Prolongés de ln/3 au-delà du nu', '伸过支座边 ln/3', 'Extended ln/3 beyond the face')]); }
      case 'psTopA': { const a = row(B2.rows, 'A'); return F(`${bm(M, Q.topA)} — ` + L('PS, appui de rive A', '次梁端支座负筋', 'SB end support A'), '端支座负筋', [`M = −ql²/24 = ${m1(a.M)} kN·m · As = ${n(Q.topA.As, 0)} mm²`]); }
      case 'psSt': { const rho = 2 * Math.PI * Q.st[0].d * Q.st[0].d / 4 / (Ly.bS * Q.st[0].s) * 100, lim = 0.24 * m.ft / m.fyv * 100;
        return F(L('PS · étriers ', '次梁箍筋 ', 'SB · stirrups ') + stx(M, Q.st[0]), '次梁箍筋', [`ρsv = ${n(rho, 3)} % ≥ 0,24 ft/fyv = ${n(lim, 3)} %`.replace('0,24', lang() === 'fr' ? '0,24' : '0.24') + ok(rho >= lim - 1e-9), B2.V[1].Vcs && `Vcs = ${m1(B2.V[1].Vcs)} ≥ V = ${m1(B2.V[1].V)} kN`]); }
      case 'slBot': { const a = row(S.rows, '1'); return F(L('Dalle · ', '板 · ', 'Slab · ') + sl(M, D.bot) + L(' inférieurs, travée de rive', ' 板底受力筋（边跨）', ' bottom bars, end span'), '板底受力筋', [
        `As = ${n(D.bot.As, 0)} ≥ ${n(a.req, 0)} mm²/m` + ok(D.bot.As >= a.req - 1e-6),
        D.bot !== D.botIni && L(`Porté de ${sl(M, D.botIni)} à ${sl(M, D.bot)} pour l'ELS : f = ${m2(D.f)} ≤ ${m2(D.flim)} mm`, `为满足正常使用由 ${sl(M, D.botIni)} 增至 ${sl(M, D.bot)}：f = ${m2(D.f)} ≤ ${m2(D.flim)} mm`, `Increased from ${sl(M, D.botIni)} to ${sl(M, D.bot)} for the SLS: f = ${m2(D.f)} ≤ ${m2(D.flim)} mm`),
        L(`Espacement ${D.bot.s} mm ≤ 200 mm`, `间距 ${D.bot.s} mm ≤ 200 mm`, `Spacing ${D.bot.s} mm ≤ 200 mm`) + ok(D.bot.s <= 200)]); }
      case 'slDist': return F(L('Dalle · répartition ', '板 · 分布钢筋 ', 'Slab · distribution ') + sl(M, D.dist), '分布钢筋', [`${n(D.dist.As, 0)} ≥ ${n(S.dist, 0)} mm²/m` + ok(D.dist.As >= S.dist - 1e-6), L('≥ 0,15 % bh et ≥ 15 % des aciers principaux', '≥ 0.15% bh 且 ≥ 15% 受力筋', '≥ 0.15 % bh and ≥ 15 % of main bars')]);
      case 'slTopB': { const b = row(S.rows, 'B'); return F(L('Dalle · chapeaux ', '板 · 支座负筋 ', 'Slab · top bars ') + sl(M, D.topB) + L(' sur la PS (appui B)', '（次梁 B 支座）', ' over the SB (support B)'), '板支座负筋', [`As = ${n(D.topB.As, 0)} ≥ ${n(b.req, 0)} mm²/m` + ok(D.topB.As >= b.req - 1e-6),
        L(`a = ln/${D.qg > 3 ? 3 : 4} = ${n(D.aRaw * 1000, 0)} → ${n(D.a * 1000, 0)} mm au-delà du nu (q/g = ${m2(D.qg)})`, `a = ln/${D.qg > 3 ? 3 : 4} = ${n(D.aRaw * 1000, 0)} → ${n(D.a * 1000, 0)} mm（q/g = ${m2(D.qg)}）`, `a = ln/${D.qg > 3 ? 3 : 4} = ${n(D.aRaw * 1000, 0)} → ${n(D.a * 1000, 0)} mm beyond the face (q/g = ${m2(D.qg)})`)]); }
      case 'slTopA': { const a = row(S.rows, 'A'); return F(L('Dalle · chapeaux ', '板 · 端支座负筋 ', 'Slab · top bars ') + sl(M, D.topA) + L(' sur la rive A', '（边支座 A）', ' at edge A'), '端支座负筋', [`As = ${n(D.topA.As, 0)} ≥ ${n(a.req, 0)} mm²/m` + ok(D.topA.As >= a.req - 1e-6)]); }
      case 'slConstr': return F(L('Dalle · ', '板 · ', 'Slab · ') + sl(M, D.constr) + L(' de construction le long de la PP', ' 垂直主梁的板面构造筋', ' construction bars along the MB'), '板面构造筋', [L('≥ 1/3 des aciers de travée et ≥ φ8@200', '≥ 跨中钢筋的 1/3 且 ≥ φ8@200', '≥ 1/3 of the span bars and ≥ φ8@200'), L('Prolongés de ln/4', '伸出 ln/4', 'Extended by ln/4')]);
      case 'slDistTop': return F(L('Dalle · répartition sous chapeaux ', '板 · 负筋下分布筋 ', 'Slab · distribution under top bars ') + sl(M, D.dist), '分布钢筋', []);
    }
    return null;
  }
  const num = s => PL.i18n.num(s);

  /** Familles d'éléments en défaut (pour la mise en évidence 3D). */
  function badKinds(r) {
    const out = new Set();
    r.checks.filter(c => !c.ok && (c.kind !== 'sls' || (r.inp.options && r.inp.options.sls))).forEach(c => {
      const id = c.id;
      if (/^slab|^hsMin|^oneWay|^eqSlab/.test(id)) out.add('sl');
      else if (/^ps|^hS$|^bS$|^eqPS/.test(id)) out.add('ps');
      else if (/^pp|^hP$|^bP$|^hPhS/.test(id)) out.add('pp');
      else if (id === 'spans2') { out.add('pp'); out.add('ps'); }
    });
    if (!r.valid && !out.size && !r.qty) { out.add('pp'); }
    return [...out];
  }

  // ---------- étapes de la démonstration ----------
  function steps(M) {
    const r = M.r, inp = r.inp, Ly = inp.layout, B = M.bars, q = r.qty, S = r.slab, B2 = r.ps, B1 = r.pp;
    const ax = axesRange(M), nCol = M.U.length * M.V.length, s = r.geo.s;
    const ppAxes = M.oY ? `${CIRC(0)}…${CIRC(M.U.length - 1)}` : `${LETT(0)}…${LETT(M.U.length - 1)}`;
    const lpp = M.lPP.every(v => Math.abs(v - M.lPP[0]) < 1e-9) ? m2(M.lPP[0]) : M.lPP.map(m2).join(' / ');
    const lps = M.lPS.every(v => Math.abs(v - M.lPS[0]) < 1e-9) ? m2(M.lPS[0]) : M.lPS.map(m2).join(' / ');
    const ratio = Math.min(...M.lPS) / s;
    const st = [];
    const ver = r.valid ? L('solution conforme', '方案满足要求', 'compliant solution') : L('solution NON conforme', '方案不满足要求', 'NON-compliant solution');
    st.push({ id: 'intro', v: 'iso', t: L('Le projet', '工程概况', 'The project'), z: '钢筋混凝土单向板肋梁楼盖',
      x: L(`Plancher nervuré en béton armé ${inp.mat.concrete} / ${inp.mat.steel}, sur une grille de ${gridTxt(M)} (${m1(M.LX)} × ${m1(M.LZ)} m). Charge d'exploitation ${m1(inp.loads.qk)} kN/m². ${q ? `Coût estimé ${m1(q.costM2)} ¥/m² — ${ver}.` : ver + '.'}`,
        `${inp.mat.concrete} / ${inp.mat.steel} 钢筋混凝土肋梁楼盖，柱网 ${gridTxt(M)}（${m1(M.LX)} × ${m1(M.LZ)} m），活荷载 ${m1(inp.loads.qk)} kN/m²。${q ? `估算造价 ${m1(q.costM2)} ¥/m²，${ver}。` : ver + '。'}`,
        `Ribbed floor in ${inp.mat.concrete} / ${inp.mat.steel} reinforced concrete on a ${gridTxt(M)} grid (${m1(M.LX)} × ${m1(M.LZ)} m). Live load ${m1(inp.loads.qk)} kN/m². ${q ? `Estimated cost ${m1(q.costM2)} ¥/m² — ${ver}.` : ver + '.'}`),
      k: [`${n(r.geo.A, 0)} m²`, L(`${nCol} poteaux`, `${nCol} 根柱`, `${nCol} columns`), `${inp.mat.concrete} · ${inp.mat.steel}`].concat(q ? [`${m1(q.costM2)} ¥/m²`] : []) });
    st.push({ id: 'col', v: 'iso', t: L('1 · Les poteaux KZ1', '1 · 柱 KZ1', '1 · Columns KZ1'), z: `柱 ${inp.col} × ${inp.col}`,
      x: L(`${nCol} poteaux de ${inp.col} × ${inp.col} mm, de ±0,000 à +3,000, aux croisements des axes ${CIRC(0)}–${CIRC(M.X.length - 1)} et ${LETT(0)}–${LETT(M.Z.length - 1)}. Toute la charge du plancher finit dans ces poteaux.`,
        `${nCol} 根 ${inp.col} × ${inp.col} mm 柱，标高 ±0.000 至 +3.000，位于轴线 ${CIRC(0)}–${CIRC(M.X.length - 1)} 与 ${LETT(0)}–${LETT(M.Z.length - 1)} 的交点。楼盖全部荷载最终传给柱。`,
        `${nCol} columns, ${inp.col} × ${inp.col} mm, from ±0.000 to +3.000, at the intersections of axes ${CIRC(0)}–${CIRC(M.X.length - 1)} and ${LETT(0)}–${LETT(M.Z.length - 1)}. The whole floor load ends up in these columns.`),
      k: [`${inp.col} × ${inp.col} mm`, 'H = ' + num('3.0') + ' m'] });
    st.push({ id: 'pp', v: 'iso', t: L('2 · Les poutres principales ZL1', '2 · 主梁 ZL1', '2 · Main beams ZL1'), z: `主梁 ${Ly.bP} × ${Ly.hP} · 按弹性理论计算`,
      x: L(`Sur chaque axe ${ppAxes}, dans le sens des ${lpp} m. Poutres continues à ${M.lPP.length} travées, calculées en élasticité avec la courbe enveloppe des moments (équation des trois moments).`,
        `沿每条轴线 ${ppAxes} 布置，跨度 ${lpp} m。${M.lPP.length} 跨连续梁，按弹性理论计算并绘制弯矩包络图（三弯矩方程）。`,
        `On each axis ${ppAxes}, spanning ${lpp} m. ${M.lPP.length}-span continuous beams, designed elastically with the bending-moment envelope (three-moment equation).`),
      k: [`${Ly.bP} × ${Ly.hP} mm`, `l₀ = ${lpp} m`].concat(B1 && B1.MB ? [`M_B = −${m1(B1.MBaxis)} kN·m`] : []) });
    st.push({ id: 'ps', v: 'low', t: L('3 · Les poutres secondaires CL1', '3 · 次梁 CL1', '3 · Secondary beams CL1'), z: `次梁 ${Ly.bS} × ${Ly.hS} · 塑性内力重分布`,
      x: L(`Tous les ${m2(s)} m (${M.nsub} intervalles par travée de PP). Une sur ${M.nsub} passe sur une file de poteaux, mais elle porte la dalle comme les autres : c'est le chemin des charges qui fait la poutre principale. Calcul avec redistribution plastique.`,
        `间距 ${m2(s)} m（每跨主梁分为 ${M.nsub} 段）。每 ${M.nsub} 根中有一根位于柱列上，但它与其他次梁一样承受板传来的荷载：主次梁由传力路线决定。按塑性内力重分布计算。`,
        `Every ${m2(s)} m (${M.nsub} intervals per main-beam span). One in ${M.nsub} lies on a column line, but it carries the slab like the others: the load path decides which beam is the main beam. Designed with plastic redistribution.`),
      k: [`${Ly.bS} × ${Ly.hS} mm`, `l₀ = ${B2 && B2.ln ? m2(Math.max(...B2.ln)) : lps} m`, L(`${M.lPS.length} travées`, `${M.lPS.length} 跨`, `${M.lPS.length} spans`)] });
    st.push({ id: 'sl', v: 'iso', t: L('4 · La dalle B1', '4 · 板 B1', '4 · Slab B1'), z: `板 h = ${Ly.hs} mm · ${ratio >= 2 ? '单向板' : '双向板 ✗'}`,
      x: ratio >= 2 ? L(`Panneaux de ${lps} × ${m2(s)} m : rapport ${m2(ratio)} > 2, la dalle porte dans un seul sens, vers les poutres secondaires. Calcul sur une bande de 1 m avec redistribution plastique.`,
        `板块 ${lps} × ${m2(s)} m：长短边之比 ${m2(ratio)} > 2，按单向板计算，荷载传给次梁。取 1 m 板带，按塑性内力重分布计算。`,
        `Panels of ${lps} × ${m2(s)} m: ratio ${m2(ratio)} > 2, so the slab spans one way, onto the secondary beams. Designed on a 1 m strip with plastic redistribution.`)
        : L(`Panneaux de ${lps} × ${m2(s)} m : rapport ${m2(ratio)} < 2. La dalle travaillerait dans les deux sens : ce type n'est pas traité ici (dalles bidirectionnelles : étape suivante).`,
          `板块 ${lps} × ${m2(s)} m：长短边之比 ${m2(ratio)} < 2，应按双向板计算（下一阶段实现）。`,
          `Panels of ${lps} × ${m2(s)} m: ratio ${m2(ratio)} < 2. The slab would span both ways: not handled here (two-way slabs: next stage).`),
      k: [`h = ${Ly.hs} mm`].concat(S ? [`l₀ = ${m2(S.l0)} m`, `q = ${m2(S.q)} kN/m`] : []) });
    st.push({ id: 'flow', v: 'bay', t: L('5 · Le chemin des charges', '5 · 传力路线', '5 · Load path'), z: '传力路线：板 → 次梁 → 主梁 → 柱',
      x: L('La charge tombe sur la dalle, passe dans les poutres secondaires, qui la donnent en charges ponctuelles aux poutres principales, puis aux poteaux et aux fondations.' + (B1 ? ` Chaque PS apporte F = ${m1(B1.F)} kN à la PP.` : ''),
        '荷载作用于板，传给次梁，次梁以集中力形式传给主梁，再传给柱和基础。' + (B1 ? `每根次梁传给主梁 F = ${m1(B1.F)} kN。` : ''),
        'The load falls on the slab and goes into the secondary beams, which pass it as point loads to the main beams, then to the columns and the foundations.' + (B1 ? ` Each SB brings F = ${m1(B1.F)} kN to the MB.` : '')),
      k: [L('Dalle', '板', 'Slab'), '→ CL1', '→ ZL1', '→ KZ1'] });
    const noB = { x: k('noBars') + (r.why.length ? ' (' + PL.groupChecks(r.checks.filter(c => !c.ok)).slice(0, 3).map(c => PL.i18n.t('c.' + c.id)).join(' · ') + ')' : ''), k: [k('bad')] };
    st.push(Object.assign({ id: 'rSL', v: 'slabR', t: L('6 · Ferraillage de la dalle', '6 · 板配筋', '6 · Slab reinforcement'), z: '板配筋 · 分离式配筋', layers: ['rSL'] }, B ? {
      x: L(`${sl(M, B.slab.bot)} en partie basse dans la travée de rive${B.slab.bot !== B.slab.botIni ? ' (augmenté pour l\'ELS)' : ''}, chapeaux ${sl(M, B.slab.topB)} sur les poutres secondaires prolongés de ln/${B.slab.qg > 3 ? 3 : 4} = ${n(B.slab.a * 1000, 0)} mm, répartition ${sl(M, B.slab.dist)}.`,
        `边跨板底配 ${sl(M, B.slab.bot)}${B.slab.bot !== B.slab.botIni ? '（为满足正常使用而增大）' : ''}，次梁上支座负筋 ${sl(M, B.slab.topB)}，伸出 ln/${B.slab.qg > 3 ? 3 : 4} = ${n(B.slab.a * 1000, 0)} mm，分布筋 ${sl(M, B.slab.dist)}。`,
        `${sl(M, B.slab.bot)} bottom bars in the end span${B.slab.bot !== B.slab.botIni ? ' (increased for the SLS)' : ''}, top bars ${sl(M, B.slab.topB)} over the secondary beams extended by ln/${B.slab.qg > 3 ? 3 : 4} = ${n(B.slab.a * 1000, 0)} mm, distribution bars ${sl(M, B.slab.dist)}.`),
      k: [sl(M, B.slab.bot), sl(M, B.slab.topB), sl(M, B.slab.dist), `a = ${n(B.slab.a * 1000, 0)} mm`] } : noB));
    st.push(Object.assign({ id: 'rPS', v: 'psR', t: L('7 · Ferraillage de la poutre secondaire', '7 · 次梁 CL1 配筋', '7 · Secondary beam reinforcement'), z: '次梁 CL1 配筋', layers: ['rPS', 'rSL'] }, B ? {
      x: L(`${bm(M, B.ps.bot)} en travée (section en T, b'f = ${n(B2.bf, 0)} mm), ${bm(M, B.ps.topB)} sur l'appui B, étriers ${stx(M, B.ps.st[1])}. Les aciers inférieurs de CL1 passent au-dessus de ceux de ZL1.`,
        `跨中 ${bm(M, B.ps.bot)}（T 形截面 b'f = ${n(B2.bf, 0)} mm），B 支座 ${bm(M, B.ps.topB)}，箍筋 ${stx(M, B.ps.st[1])}。次梁底筋置于主梁底筋之上。`,
        `${bm(M, B.ps.bot)} in the span (T-section, b'f = ${n(B2.bf, 0)} mm), ${bm(M, B.ps.topB)} over support B, stirrups ${stx(M, B.ps.st[1])}. The bottom bars of CL1 pass above those of ZL1.`),
      k: [bm(M, B.ps.bot), bm(M, B.ps.topB), stx(M, B.ps.st[1])] } : noB));
    st.push(Object.assign({ id: 'rPP1', v: 'ppR', t: L('8 · ZL1 en travée : les suspentes', '8 · 主梁跨中 · 吊筋', '8 · ZL1 at mid-span: hanger bars'), z: '主梁跨中 · 吊筋', layers: ['rPP'] }, B ? {
      x: L(`${bm(M, B.pp.bot1)} en partie basse. ${B.pp.hang ? `Sous chaque poutre secondaire, ${B.pp.hang.n}${M.sym}${B.pp.hang.d} suspentes à ${B.pp.alpha}° reprennent la charge ponctuelle F = ${m1(B.pp.F)} kN.` : ''}`,
        `底部配 ${bm(M, B.pp.bot1)}。${B.pp.hang ? `每根次梁下设 ${B.pp.hang.n}${M.sym}${B.pp.hang.d} 吊筋（${B.pp.alpha}°），承受集中力 F = ${m1(B.pp.F)} kN。` : ''}`,
        `Bottom bars ${bm(M, B.pp.bot1)}. ${B.pp.hang ? `Under each secondary beam, ${B.pp.hang.n}${M.sym}${B.pp.hang.d} hanger bars at ${B.pp.alpha}° carry the point load F = ${m1(B.pp.F)} kN.` : ''}`),
      k: [bm(M, B.pp.bot1)].concat(B.pp.hang ? [`${B.pp.hang.n}${M.sym}${B.pp.hang.d} · ${B.pp.alpha}°`, `F = ${m1(B.pp.F)} kN`] : []) } : noB));
    st.push(Object.assign({ id: 'rPP2', v: 'supB', t: L('9 · ZL1 sur l\'appui B', '9 · 主梁支座 B', '9 · ZL1 over support B'), z: '主梁支座 · 抵抗弯矩图', layers: ['rPP'] }, B ? {
      x: L(`Aciers supérieurs ${bm(M, B.pp.topB)}${B.pp.topB.rows > 1 ? ` en ${B.pp.topB.rows} lits` : ''}, arrêtés selon le diagramme des matériaux, avec les filants ${bm(M, B.pp.corner)}. Étriers resserrés ${stx(M, B.pp.st[1])} et ${stx(M, B.pp.st[2])} près de l'appui.`,
        `支座上部筋 ${bm(M, B.pp.topB)}${B.pp.topB.rows > 1 ? `（${B.pp.topB.rows} 排）` : ''}，按抵抗弯矩图截断，另设通长筋 ${bm(M, B.pp.corner)}。支座附近箍筋加密 ${stx(M, B.pp.st[1])} / ${stx(M, B.pp.st[2])}。`,
        `Top bars ${bm(M, B.pp.topB)}${B.pp.topB.rows > 1 ? ` in ${B.pp.topB.rows} layers` : ''}, curtailed according to the resisting-moment diagram, with continuous bars ${bm(M, B.pp.corner)}. Closer stirrups ${stx(M, B.pp.st[1])} and ${stx(M, B.pp.st[2])} near the support.`),
      k: [`As = ${n(B.pp.topB.As, 0)} mm²`, `ξ = ${n(B1.rB.xi, 3)}`, stx(M, B.pp.st[1])] } : noB));
    st.push(Object.assign({ id: 'sect', v: 'sect', t: L('10 · Coupe transversale de ZL1', '10 · 主梁剖面', '10 · Cross-section of ZL1'), z: '主梁剖面', layers: ['rPP', 'rPS', 'rSL'], cut: true }, B ? {
      x: L(`Coupe juste avant l'appui B : aciers supérieurs, ${B.pp.skin ? 'armatures de peau, ' : ''}étriers, et au-dessus les aciers de la poutre secondaire et de la dalle.`,
        `B 支座左侧剖面：上部钢筋、${B.pp.skin ? '腰筋、' : ''}箍筋，以及其上的次梁与板钢筋。`,
        `Section just before support B: top bars, ${B.pp.skin ? 'skin bars, ' : ''}stirrups, and above them the bars of the secondary beam and of the slab.`),
      k: [`h₀ = ${n(B1.h0B, 0)} mm`].concat(B.pp.skin ? [L(`${B.pp.skin.n}${M.sym}${B.pp.skin.d} de peau / face`, `腰筋 ${B.pp.skin.n}${M.sym}${B.pp.skin.d} / 侧`, `${B.pp.skin.n}${M.sym}${B.pp.skin.d} skin / face`)] : []) } : noB));
    st.push({ id: 'ex', v: 'iso', t: L('11 · Vue éclatée', '11 · 爆炸图', '11 · Exploded view'), z: '爆炸图 · 谢谢！',
      x: L(`Les niveaux de l'ossature se séparent : dalle, poutres secondaires, poutres principales et poteaux.${q ? ` Béton ${m1(q.conc)} m³, acier ${m2(q.steel)} t, coffrage ${n(q.form, 0)} m².` : ''} Merci de votre attention !`,
        `结构各层分开显示：板、次梁、主梁和柱。${q ? `混凝土 ${m1(q.conc)} m³，钢筋 ${m2(q.steel)} t，模板 ${n(q.form, 0)} m²。` : ''}谢谢！`,
        `The levels of the structure separate: slab, secondary beams, main beams and columns.${q ? ` Concrete ${m1(q.conc)} m³, steel ${m2(q.steel)} t, formwork ${n(q.form, 0)} m².` : ''} Thank you for your attention!`),
      k: [L('Dalle', '板', 'Slab'), 'CL1', 'ZL1', 'KZ1'] });
    return st;
  }

  // ---------- tableaux « Données du projet » ----------
  function tables(M) {
    const r = M.r, inp = r.inp, Ly = inp.layout, B = M.bars, S = r.slab;
    const sec = [[L('Dalle B1', '板 B1', 'Slab B1'), `h = ${Ly.hs} mm`, `l₀ = ${S ? m2(S.l0) : '—'} m`], [L('Poutre secondaire CL1', '次梁 CL1', 'Secondary beam CL1'), `${Ly.bS} × ${Ly.hS}`, `l₀ = ${r.ps && r.ps.ln ? m2(Math.max(...r.ps.ln)) : '—'} m`],
      [L('Poutre principale ZL1', '主梁 ZL1', 'Main beam ZL1'), `${Ly.bP} × ${Ly.hP}`, `l₀ = ${m2(Math.max(...M.lPP))} m`], [L('Poteau KZ1', '柱 KZ1', 'Column KZ1'), `${inp.col} × ${inp.col}`, num('±0 → +3.000')],
      [L('Charges', '荷载', 'Loads'), S ? `gk = ${n(S.gk, 3)} kN/m²` : '—', `qk = ${m1(inp.loads.qk)} kN/m²`], [L('Combinaison', '组合', 'Combination'), num(`${inp.factors.gG} G + ${+(inp.factors.gQ * (r.gL || 1)).toFixed(2)} Q`), `${inp.mat.concrete} / ${inp.mat.steel}`]];
    if (!B) return { sec, bars: [] };
    const bars = [[L('Dalle · travée de rive', '板 · 边跨', 'Slab · end span'), sl(M, B.slab.bot)], [L('Dalle · appuis A / B', '板 · 支座 A / B', 'Slab · supports A / B'), `${sl(M, B.slab.topA)} / ${sl(M, B.slab.topB)}`],
      B.slab.inner && [L('Dalle · panneaux intérieurs (×0,8)', '板 · 中间板带（×0.8）', 'Slab · interior panels (×0.8)'), sl(M, B.slab.inner)], [L('Dalle · répartition', '板 · 分布筋', 'Slab · distribution'), sl(M, B.slab.dist)],
      [L('PS · travée 1 / appui B', '次梁 · 边跨 / B 支座', 'SB · span 1 / support B'), `${bm(M, B.ps.bot)} / ${bm(M, B.ps.topB)}`], [L('PS · étriers', '次梁 · 箍筋', 'SB · stirrups'), stx(M, B.ps.st[1])],
      [L('PP · travée de rive (bas)', '主梁 · 边跨底筋', 'MB · end span (bottom)'), bm(M, B.pp.bot1)], [L('PP · travée intérieure (bas)', '主梁 · 中跨底筋', 'MB · interior span (bottom)'), bm(M, B.pp.bot2)],
      [L('PP · appui B (haut)', '主梁 · B 支座负筋', 'MB · support B (top)'), bm(M, B.pp.topB)], [L('PP · filants (haut)', '主梁 · 上部通长筋', 'MB · continuous (top)'), bm(M, B.pp.corner)],
      [L('PP · étriers', '主梁 · 箍筋', 'MB · stirrups'), [...new Set(B.pp.st.map(x => stx(M, x)))].join(' · ')], B.pp.hang && [L('PP · suspentes', '主梁 · 吊筋', 'MB · hangers'), `${B.pp.hang.n}${M.sym}${B.pp.hang.d} · ${B.pp.alpha}°`],
      B.pp.skin && [L('PP · peau (par face)', '主梁 · 腰筋（每侧）', 'MB · skin (per face)'), `${B.pp.skin.n}${M.sym}${B.pp.skin.d}`]].filter(Boolean);
    return { sec, bars };
  }

  function header(M) {
    const inp = M.r.inp;
    return { t: L('Plancher nervuré BA', '单向板肋梁楼盖', 'RC ribbed floor') + (lang() === 'zh' ? '' : ' · 单向板肋梁楼盖'), s: `${gridTxt(M)} · ${inp.mat.concrete} / ${inp.mat.steel} · q = ${m1(inp.loads.qk)} kN/m²` };
  }

  PL.T3 = { L, n, k, K, viewName, viewSub, LAYERS, layerName, layerSub, legendRows, fiche, steps, tables, header, badKinds, mmTxt };
})(typeof self !== 'undefined' ? self : globalThis);
