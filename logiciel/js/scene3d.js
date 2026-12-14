/* Maquette 3D paramétrique (Three.js, local) — d'après rapport/maquette3d/index.html.
   La géométrie et les armatures sont générées à partir des résultats du moteur (design()).
   Repère local : u = sens de portée des PS, v = sens de portée des PP.
   Monde : x le long des axes ①…, z le long des axes Ⓐ… ; y vertical. */
(function (root) {
  'use strict';
  const PL = root.PL = root.PL || {};
  const sum = a => a.reduce((x, y) => x + y, 0);
  const cum = a => a.reduce((o, v) => (o.push(o[o.length - 1] + v), o), [0]);
  const CIRC = i => i < 20 ? String.fromCharCode(0x2460 + i) : String(i + 1);
  const LETT = j => j < 26 ? String.fromCharCode(0x24B6 + j) : 'A' + j;

  // ===================== Modèle de données 3D (extrait des résultats) =====================
  function model(r) {
    const inp = r.inp, L = inp.layout, mm = v => v / 1000;
    const gx = inp.grid.x.map(mm), gy = inp.grid.y.map(mm);
    const X = cum(gx), Z = cum(gy), LX = sum(gx), LZ = sum(gy);
    const oY = L.orient === 'Y';
    const U = oY ? X : Z, V = oY ? Z : X, lPS = oY ? gx : gy, lPP = oY ? gy : gx;
    const psV = [];
    lPP.forEach((l, i) => { for (let j = 0; j < L.nsub; j++) psV.push({ v: V[i] + j * l / L.nsub, grid: j === 0, span: i, j }); });
    psV.push({ v: V[V.length - 1], grid: true, span: lPP.length - 1, j: L.nsub });
    const M = {
      r, oY, H: 3.0, gx, gy, X, Z, LX, LZ, U, V, lPS, lPP, nsub: L.nsub,
      col: mm(inp.col), hs: mm(L.hs), bS: mm(L.bS), hS: mm(L.hS), bP: mm(L.bP), hP: mm(L.hP), psV,
      sym: r.m.sym, symv: r.m.symv, cb: r.cov.beam, cs: r.cov.slab, bars: null
    };
    M.bi = lPS.length >= 3 ? 1 : 0;                 // travée de PS « type » pour le chemin des charges
    if (r.pp && r.qty && r.slab && r.ps) {
      const RC = PL.RC, S = r.slab, B2 = r.ps, B1 = r.pp, sl = r.sls || {};
      const row = (rs, k) => rs.find(x => x.k === k);
      const s1 = (sl.slab && sl.slab.b1) || row(S.rows, '1').be;
      const qg = inp.loads.qk / S.gk;
      const aRaw = S.l0 * (qg > 3 ? 1 / 3 : 1 / 4);
      let bot2 = null;
      const sec2 = (B1.secs || []).find(x => x.id === 'span2p');
      if (B1.barSpan2) bot2 = B1.barSpan2;
      else if (sec2 && sec2.r && sec2.r.As) bot2 = RC.beamBars(Math.max(sec2.r.As, B1.Asmin), L.bP, false, r.cov.beam, 2);
      const stOf = x => (x && x.bar) || RC.stirrupBars(B1.asvMin, B1.st.smax) || { d: 8, s: 200 };
      M.bars = {
        slab: {
          bot: s1, botIni: row(S.rows, '1').be, topB: (sl.slab && sl.slab.bB) || row(S.rows, 'B').be, topA: row(S.rows, 'A').be,
          inner: row(S.rows, '2') ? row(S.rows, '2').bm : null, dist: RC.slabBar(S.dist) || { d: 8, s: 200, As: 251 },
          constr: RC.slabBar(Math.max(251, s1.As / 3)), ln: S.l0, a: Math.ceil(aRaw * 1000 / 50) * 50 / 1000, aRaw, qg, f: sl.slab && sl.slab.f, flim: sl.slab && sl.slab.lim
        },
        ps: {
          bot: (sl.ps && sl.ps.b1) || row(B2.rows, '1').bar, topB: (sl.ps && sl.ps.bB) || row(B2.rows, 'B').bar, topA: row(B2.rows, 'A').bar,
          st: B2.V.map(x => x.bar || { d: 8, s: 200 }), ln: B2.ln, bf: B2.bf
        },
        pp: {
          bot1: (sl.pp && sl.pp.bS) || B1.barSpan, bot2: bot2 || (sl.pp && sl.pp.bS) || B1.barSpan, topB: (sl.pp && sl.pp.bB) || B1.barB, corner: B1.barT,
          st: B1.shear.map(stOf), hang: B1.hang, alpha: B1.alpha, skin: B1.skin, F: B1.F
        }
      };
    }
    return M;
  }

  /** Répartition des barres d'une poutre en lits (mm). */
  function layers(bar, b, cb, dst) {
    const res = [];
    if (!bar) return res;
    const put = (k, d, row) => { if (k <= 0) return; const inner = b - 2 * (cb + dst) - d; res.push({ d, row, xs: k === 1 ? [0] : Array.from({ length: k }, (_, i) => -inner / 2 + i * inner / (k - 1)) }); };
    if (bar.parts) {
      // lit mixte (ex. 2C25+1C32) : le groupe le plus nombreux aux angles, l'autre au centre
      bar.parts.forEach((rw, row) => {
        const N = rw.reduce((a, p) => a + p[0], 0), dmax = Math.max.apply(null, rw.map(p => p[1]));
        const inner = b - 2 * (cb + dst) - dmax, xs = N === 1 ? [0] : Array.from({ length: N }, (_, i) => -inner / 2 + i * inner / (N - 1));
        const ds = new Array(N).fill(rw[0][1]);
        if (rw.length > 1) { const srt = rw.slice().sort((p, q) => q[0] - p[0]), nIn = N - srt[0][0], i0 = Math.floor((N - nIn) / 2); for (let i = 0; i < N; i++) ds[i] = (i >= i0 && i < i0 + nIn) ? srt[1][1] : srt[0][1]; }
        res.push({ d: dmax, row, xs, ds });
      });
      return res;
    }
    if (bar.n2) { put(bar.n, bar.d, 0); put(bar.n2, bar.d2, 1); }
    else { const per = bar.per || bar.n, n1 = Math.min(bar.n, per); put(n1, bar.d, 0); put(bar.n - n1, bar.d, 1); }
    return res;
  }

  // ===================== Scène =====================
  function create(cv, hooks) {
    const THREE = root.THREE;
    hooks = hooks || {};
    const SHOT = /[?#&]shot/.test(location.href), reduce = SHOT || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eOut = t => 1 - Math.pow(1 - t, 3);
    const OFF = 1000;

    const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: SHOT });
    ren.setPixelRatio(Math.min(devicePixelRatio, 2));
    ren.outputEncoding = THREE.sRGBEncoding;
    ren.toneMapping = THREE.ACESFilmicToneMapping; ren.toneMappingExposure = 1.05;
    ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
    ren.localClippingEnabled = true;
    const scene = new THREE.Scene();
    const BG = new THREE.Color(0x0b0f1a);   // fond toujours sombre, comme la maquette d'origine
    scene.background = BG; scene.fog = new THREE.Fog(BG, 120, 260);
    const cam = new THREE.PerspectiveCamera(45, 1, 0.03, 600);
    const ctl = new THREE.OrbitControls(cam, cv);
    ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.maxPolarAngle = Math.PI * .98; ctl.minDistance = .5; ctl.maxDistance = 200;
    ctl.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x20242e, .75));
    const sun = new THREE.DirectionalLight(0xffffff, .95);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(0x8fb2ff, .35); fill.position.set(60, 10, 50); scene.add(fill);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x121827, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.002; ground.receiveShadow = true; scene.add(ground);
    const grid = new THREE.GridHelper(140, 140, 0x2a3450, 0x1a2238); grid.position.y = .001; scene.add(grid);

    // ---------- matériaux : aspect « light + tint » du rapport ----------
    const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .82, metalness: 0 }, o || {}));
    const MAT = { sl: std(0xeae6e1), ps: std(0xd2cbc4), pp: std(0x9e1b1b), col: std(0xb9b2ab) };
    Object.values(MAT).forEach(m => { m.transparent = true; });
    const EDGE = {}; Object.keys(MAT).forEach(k => { EDGE[k] = new THREE.LineBasicMaterial({ color: k === 'pp' ? 0x3a0606 : 0x3b4252, transparent: true, opacity: .5 }); });
    const EDGE_OF = new Map(Object.keys(MAT).map(k => [MAT[k], EDGE[k]]));
    const BASE = { sl: 0xeae6e1, ps: 0xd2cbc4, pp: 0x9e1b1b, col: 0xb9b2ab };
    const st = c => std(c, { roughness: .45, metalness: .5 });
    // couleurs des aciers de la maquette d'origine, lisibles sur fond sombre
    const RB = { pp: st(0xff6b6b), ppTop: st(0xffd166), stir: st(0x4f8cff), hang: st(0x30c48d), skin: st(0xc084fc), sl: st(0xffb020), slDist: st(0x7dd3fc), slTop: st(0xff7ab6), ps: st(0xa78bfa) };
    const planeV = new THREE.Plane(new THREE.Vector3(0, 0, -1), OFF), planeY = new THREE.Plane(new THREE.Vector3(0, -1, 0), OFF);
    [...Object.values(MAT), ...Object.values(RB), ...Object.values(EDGE)].forEach(m => { m.clippingPlanes = [planeV, planeY]; m.clipShadows = true; });

    const G = {};
    ['col', 'pp', 'ps', 'sl', 'rPP', 'rPS', 'rSL', 'axes', 'dims', 'flow'].forEach(k => { const g = new THREE.Group(); g.name = k; scene.add(g); G[k] = g; });
    ['rPP', 'rPS', 'rSL'].forEach(k => { G[k].visible = false; });
    let pick = [];
    let M = null;
    const ST = { build: { col: 1, pp: 1, ps: 1, sl: 1 }, xr: 0, ex: 0, cut: OFF, hcut: OFF, drop: 7, offX: 0, offY: 0 };
    const EXK = { sl: 3.2, ps: 1.8, pp: .7, rSL: 3.2, rPS: 1.8, rPP: .7 };

    // ---------- tweens ----------
    const TW = [];
    function tween(obj, key, to, dur, done) {
      for (let i = TW.length - 1; i >= 0; i--) if (TW[i].obj === obj && TW[i].key === key) TW.splice(i, 1);
      TW.push({ obj, key, from: obj[key], to, t: 0, dur: reduce ? 1 : (dur === undefined ? 900 : dur), done });
    }
    function tweenTick(dt) {
      for (let i = TW.length - 1; i >= 0; i--) {
        const w = TW[i]; w.t += dt * 1000; const u = Math.min(1, w.t / w.dur);
        w.obj[w.key] = w.from + (w.to - w.from) * ease(u);
        if (u >= 1) { TW.splice(i, 1); if (w.done) w.done(); }
      }
    }

    // ---------- outils géométriques ----------
    const W = (u, y, v) => M.oY ? [u, y, v] : [v, y, u];
    const UP = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3();
    function disposeGroup(g) {
      g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
      while (g.children.length) g.remove(g.children[0]);
    }
    // boîte en repère local : du (le long de u), dv (le long de v)
    function boxL(g, du, h, dv, u, y, v, mat, info, bay) {
      const [w, , d] = W(du, 0, dv), [x, yy, z] = W(u, y, v);
      const e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      e.position.set(x, yy, z); e.castShadow = e.receiveShadow = true; e.userData.info = info; e.userData.bay = !!bay;
      if (EDGE_OF.has(mat)) e.add(new THREE.LineSegments(new THREE.EdgesGeometry(e.geometry), EDGE_OF.get(mat)));
      g.add(e); pick.push(e); return e;
    }
    // barres droites : liste de [u1,y1,v1,u2,y2,v2] en repère local
    function rods(g, list, r, mat, info) {
      if (!list.length) return null;
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r, 1, 10, 1), mat, list.length);
      list.forEach((a, i) => {
        const p1 = new THREE.Vector3(...W(a[0], a[1], a[2])), p2 = new THREE.Vector3(...W(a[3], a[4], a[5]));
        _d.subVectors(p2, p1); const len = _d.length(); _q.setFromUnitVectors(UP, _d.normalize());
        _p.addVectors(p1, p2).multiplyScalar(.5); _s.set(1, len, 1); _m.compose(_p, _q, _s); im.setMatrixAt(i, _m);
      });
      im.userData.info = info; g.add(im); pick.push(im); return im;
    }
    function polyTube(pts, r) { const cp = new THREE.CurvePath(); for (let k = 0; k < pts.length - 1; k++) cp.add(new THREE.LineCurve3(pts[k], pts[k + 1])); return new THREE.TubeGeometry(cp, pts.length * 8, r, 6, false); }
    // cadres : forme [(a, y)] dans la section ; axis 'v' = poutre le long de v (a = décalage en u), 'u' = poutre le long de u
    function stirrups(g, shape, r, pos, mat, info, axis) {
      if (!pos.length) return null;
      const pts = shape.map(([a, y]) => new THREE.Vector3(...(axis === 'v' ? W(a, y, 0) : W(0, y, a))));
      const im = new THREE.InstancedMesh(polyTube(pts, r), mat, pos.length);
      pos.forEach((p, i) => { const t = axis === 'v' ? W(0, 0, p) : W(p, 0, 0); _m.makeTranslation(t[0], t[1], t[2]); im.setMatrixAt(i, _m); });
      im.userData.info = info; g.add(im); pick.push(im); return im;
    }
    function tubeL(g, pts, r, mat, info) {
      const m = new THREE.Mesh(polyTube(pts.map(p => new THREE.Vector3(...W(p[0], p[1], p[2]))), r), mat);
      m.userData.info = info; g.add(m); pick.push(m); return m;
    }
    function sprite(txt, opt) {
      opt = opt || {};
      const c = document.createElement('canvas'), s = 128; c.width = opt.w || s; c.height = s; const g = c.getContext('2d');
      if (opt.circle) {
        g.fillStyle = '#0b0f1a'; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 6, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = '#d2443b'; g.stroke();
        g.fillStyle = '#fff'; g.font = '700 58px system-ui, "Segoe UI", "Microsoft YaHei", sans-serif';
      } else {
        g.fillStyle = opt.bg || 'rgba(11,15,26,.85)'; const Wd = c.width; g.beginPath();
        if (g.roundRect) g.roundRect(4, 24, Wd - 8, 80, 10); else g.rect(4, 24, Wd - 8, 80);
        g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.18)'; g.stroke();
        g.fillStyle = opt.color || '#e8edf8'; g.font = (opt.font || '600 50px system-ui, "Segoe UI", "Microsoft YaHei", sans-serif');
      }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, c.width / 2, s / 2 + 2);
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
      sp.renderOrder = 10; const k = opt.k || 1.4; sp.scale.set(k * c.width / s, k, 1); return sp;
    }
    const num = s => (PL.i18n ? PL.i18n.num(s) : s);
    const mmTxt = v => String(Math.round(v * 1000)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

    // ===================== construction =====================
    function buildStructure() {
      ['col', 'pp', 'ps', 'sl'].forEach(k => { const g = new THREE.Group(); g.name = k; scene.add(g); G[k] = g; });
      const { H, hs, U, V, psV, bS, hS, bP, hP, col, lPS, lPP, bi } = M;
      // poteaux
      U.forEach((u, i) => V.forEach((v, j) => {
        const bay = (i === bi || i === bi + 1) && (j === 0 || j === 1);
        const [x, , z] = W(u, 0, v), ix = M.oY ? i : j, jz = M.oY ? j : i;
        boxL(G.col, col, H - hs, col, u, (H - hs) / 2, v, MAT.col, { k: 'col', ix, jz, x, z }, bay);
      }));
      // poutres principales : lignes u = U[i], le long de v, segmentées par travée
      U.forEach((u, i) => lPP.forEach((l, j) => {
        boxL(G.pp, bP, hP - hs, l, u, H - hs - (hP - hs) / 2, V[j] + l / 2, MAT.pp, { k: 'pp', line: i, span: j }, j === 0 && (i === bi || i === bi + 1));
      }));
      // poutres secondaires : lignes v = psV, le long de u, segmentées par travée
      psV.forEach((p, q) => lPS.forEach((l, i) => {
        boxL(G.ps, l, hS - hs, bS, U[i] + l / 2, H - hs - (hS - hs) / 2, p.v, MAT.ps, { k: 'ps', q, span: i, grid: p.grid }, i === bi && p.span === 0 && !p.grid);
      }));
      // dalle : rive au nu extérieur des poteaux
      const [w, , d] = [M.LX + col, 0, M.LZ + col];
      const e = new THREE.Mesh(new THREE.BoxGeometry(w, hs, d), MAT.sl);
      e.position.set(M.LX / 2, H - hs / 2, M.LZ / 2); e.castShadow = e.receiveShadow = true; e.userData.info = { k: 'sl' };
      e.add(new THREE.LineSegments(new THREE.EdgesGeometry(e.geometry), EDGE.sl));
      G.sl.add(e); pick.push(e);
    }

    function buildRebar() {
      pick = pick.filter(o => !(o.userData.info && o.userData.info.k === 'bar'));
      ['rPP', 'rPS', 'rSL'].forEach(k => disposeGroup(G[k]));
      if (!M.bars) return;
      const B = M.bars, { H, hs, bS, hS, bP, hP, U, V, lPP, psV } = M;
      const cb = M.cb / 1000, cs = M.cs / 1000, mm = v => v / 1000;
      const U1 = U[1], V1 = V[1], l1 = lPP[0], l2 = lPP[1] || lPP[0], zE = V1 + l2 / 2;
      // ---- PP (ZL1) sur la ligne u = U1 : travée 1, appui B, demi-travée 2 ----
      {
        const g = G.rPP, X = U1, yb = H - hP, P = B.pp;
        const dst = mm(Math.max(...P.st.map(s => s.d)));
        const sTop = B.slab.topB ? mm(B.slab.topB.d) : .01, psTop = B.ps.topB ? mm(B.ps.topB.d) : .025;
        const L1 = layers(P.bot1, M.r.inp.layout.bP, M.cb, dst * 1000), L2 = layers(P.bot2, M.r.inp.layout.bP, M.cb, dst * 1000);
        const yRow = (lay, k) => { const d0 = mm(lay[0].d); return k === 0 ? yb + cb + dst + d0 / 2 : yb + cb + dst + d0 + .025 + mm(lay[1].d) / 2; };
        const b1 = L1.length ? yRow(L1, 0) : yb + .05;
        L1.forEach((ly, k) => {
          const y = yRow(L1, k), r = mm(ly.d) / 2;
          rods(g, ly.xs.map(dx => k === 0 ? [X + mm(dx), y, -.17, X + mm(dx), y, V1 + .3] : [X + mm(dx), y, -.10, X + mm(dx), y, V1 - .1 * l1]), r, RB.pp, { k: 'bar', id: k === 0 ? 'ppBot1' : 'ppBot1b' });
        });
        if (L2.length) rods(g, L2[0].xs.map(dx => [X + mm(dx), b1, V1 - .3, X + mm(dx), b1, zE]), mm(L2[0].d) / 2, RB.pp, { k: 'bar', id: 'ppBot2' });
        // aciers hauts : sous les aciers de dalle et de PS
        const LT = layers(P.topB, M.r.inp.layout.bP, M.cb, dst * 1000);
        const dT = LT.length ? mm(LT[0].d) : .025, dC = P.corner ? mm(P.corner.d) : .025;
        const t1 = H - cs - sTop - psTop - Math.max(dT, dC) / 2, t2 = t1 - Math.max(dT, dC) / 2 - Math.max(.025, LT[1] ? mm(LT[1].d) : dT) - (LT[1] ? mm(LT[1].d) : dT) / 2;
        const inner = bP - 2 * (cb + dst);
        const zA = V1 - .43 * l1, zB2 = V1 + .48 * l2, lap = .15;
        if (P.corner) {
          // aciers hauts filants (架立筋), recouvrement de 150 mm avec les chapeaux d'appui
          const nC = P.corner.n, wC = inner - dC, xs = nC === 1 ? [0] : Array.from({ length: nC }, (_, i) => -wC / 2 + i * wC / (nC - 1));
          rods(g, xs.flatMap(dx => [[X + dx, t1, -.17, X + dx, t1, zA + lap], [X + dx, t1, zB2 - lap, X + dx, t1, zE]]), dC / 2, RB.ppTop, { k: 'bar', id: 'ppCorner' });
        }
        if (LT.length) {
          const xs1 = LT[0].xs.map(mm);
          // un appel par diamètre (lits mixtes)
          const byD = (ly, f) => { const ds = ly.ds || ly.xs.map(() => ly.d); [...new Set(ds)].forEach(d => f(ly.xs.filter((_, i) => ds[i] === d), d)); };
          byD(LT[0], (xs, d) => rods(g, xs.map(dx => [X + mm(dx), t1, zA, X + mm(dx), t1, zB2]), mm(d) / 2, RB.ppTop, { k: 'bar', id: 'ppTopB1' }));
          if (LT[1]) byD(LT[1], (xs, d) => rods(g, xs.map(dx => [X + mm(dx), t2, V1 - .30 * l1, X + mm(dx), t2, V1 + .35 * l2]), mm(d) / 2, RB.ppTop, { k: 'bar', id: 'ppTopB2' }));
        }
        // armatures de peau
        if (P.skin) {
          const lo = b1 + .12, hi = H - hs - .06, n = P.skin.n, ys = Array.from({ length: n }, (_, i) => lo + (i + 1) * (hi - lo) / (n + 1));
          const dx = bP / 2 - cb - dst - mm(P.skin.d) / 2;
          rods(g, [-dx, dx].flatMap(x => ys.map(y => [X + x, y, -.15, X + x, y, zE])), mm(P.skin.d) / 2, RB.skin, { k: 'bar', id: 'ppSkin' });
        }
        // étriers par zones : A, gauche de B (l/3), droite de B (l/3), courante
        const sz = [], zs = [];
        let z = M.col / 2 + .05;
        while (z < zE) {
          if (!(z > V1 - M.col / 2 - .05 && z < V1 + M.col / 2 + .05)) { sz.push(+z.toFixed(3)); }
          const s = z < V1 && z > V1 - l1 / 3 ? P.st[1].s : (z > V1 && z < V1 + l2 / 3 ? P.st[2].s : P.st[0].s);
          zs.push(s); z += mm(s);
        }
        const w = bP / 2 - cb - dst / 2, ya = yb + cb + dst / 2, yt = H - cb - dst / 2;
        const stIm = stirrups(g, [[-w, ya], [w, ya], [w, yt], [-w, yt], [-w, ya], [-w + .07, ya + .07]], dst / 2, sz, RB.stir, { k: 'bar', id: 'ppSt' }, 'v');
        // cadres translatés le long de v ; recalage sur u = X
        if (stIm) { const t = W(X, 0, 0); stIm.position.set(t[0], 0, t[2]); }
        // suspentes aux PS intermédiaires (travée 1 et début de travée 2)
        if (P.hang) {
          const top = t1 - .03, bot = b1 + .035, d = (top - bot) / Math.tan(P.alpha * Math.PI / 180), hw = bS / 2 + .05;
          const n = P.hang.n, dxs = n >= 4 ? [-.09, -.03, .03, .09] : [-.06, .06];
          psV.filter(p => !p.grid && p.v < zE).forEach(p => dxs.forEach(dx => {
            const zc = p.v;
            tubeL(g, [[X + dx, top, zc - hw - d - .4], [X + dx, top, zc - hw - d], [X + dx, bot, zc - hw], [X + dx, bot, zc + hw], [X + dx, top, zc + hw + d], [X + dx, top, zc + hw + d + .4]], mm(P.hang.d) / 2, RB.hang, { k: 'bar', id: 'ppHang' });
          }));
        }
      }
      // ---- PS (CL1) sur la ligne v = Z (première PS intermédiaire) : travée 1 + appui B ----
      {
        const g = G.rPS, Pq = B.ps, Z = psV[1].v, yb = H - hS, bSmm = M.r.inp.layout.bS;
        const dst = mm(Math.max(...Pq.st.map(s => s.d)));
        const sTop = B.slab.topB ? mm(B.slab.topB.d) : .01;
        const lnA = Pq.ln[0], lnB = Math.max(Pq.ln[0], Pq.ln[1] || Pq.ln[0]);
        const LB = layers(Pq.bot, bSmm, M.cb, dst * 1000);
        LB.forEach((ly, k) => {
          const y = yb + cb + dst + mm(LB[0].d) / 2 + (k ? mm(LB[0].d) / 2 + .025 + mm(ly.d) / 2 : 0);
          rods(g, ly.xs.map(dz => [-.12, y, Z + mm(dz), U1 + .2, y, Z + mm(dz)]), mm(ly.d) / 2, RB.ps, { k: 'bar', id: k ? 'psBot1b' : 'psBot1' });
        });
        const LT = layers(Pq.topB, bSmm, M.cb, dst * 1000);
        if (LT.length) {
          const y = H - cs - sTop - mm(LT[0].d) / 2;
          LT.forEach((ly, k) => rods(g, ly.xs.map(dz => [U1 - bP / 2 - lnB / 3, y - k * (mm(ly.d) + .03), Z + mm(dz), U1 + bP / 2 + lnB / 3, y - k * (mm(ly.d) + .03), Z + mm(dz)]), mm(ly.d) / 2, RB.ps, { k: 'bar', id: 'psTopB' }));
        }
        const LA = layers(Pq.topA, bSmm, M.cb, dst * 1000);
        if (LA.length) {
          const y = H - cs - sTop - mm(LA[0].d) / 2;
          rods(g, LA[0].xs.map(dz => [-.12, y, Z + mm(dz), lnA * .2 + .2, y, Z + mm(dz)]), mm(LA[0].d) / 2, RB.ps, { k: 'bar', id: 'psTopA' });
        }
        const xs = [];
        for (let x = M.col / 2 + .05; x < U1 - bP / 2 - .05;) { xs.push(+x.toFixed(3)); x += mm(x > U1 - lnA / 3 ? Pq.st[1].s : Pq.st[0].s); }
        for (let x = U1 + bP / 2 + .05; x < U1 + bP / 2 + lnB / 3 + .1;) { xs.push(+x.toFixed(3)); x += mm(Pq.st[2].s); }
        const w = bS / 2 - cb - dst / 2, ya = yb + cb + dst / 2, yt = H - cb - dst / 2;
        const stIm = stirrups(g, [[-w, ya], [w, ya], [w, yt], [-w, yt], [-w, ya], [-w + .06, ya + .06]], dst / 2, xs, RB.stir, { k: 'bar', id: 'psSt' }, 'u');
        if (stIm) { const t = W(0, 0, Z); stIm.position.set(t[0], 0, t[2]); }
      }
      // ---- Dalle : panneau de rive u ∈ [0, U1] × v ∈ [0, Z] ----
      {
        const g = G.rSL, Sb = B.slab, Z = psV[1].v, y0 = H - hs;
        const d1 = mm(Sb.bot.d), dd = mm(Sb.dist.d), dT = mm(Sb.topB.d), dA = mm(Sb.topA.d);
        const yb = y0 + cs + d1 / 2, yd = yb + d1 / 2 + dd / 2, yt = H - cs - dT / 2, ytd = yt - dT / 2 - dd / 2;
        const x0 = M.col / 2 + .05, x1 = U1 - bP / 2 - .05;
        const xs = (stp, a, b) => { const r = []; for (let x = a; x <= b + 1e-6; x += stp) r.push(x); return r; };
        const a = Sb.a;
        rods(g, xs(mm(Sb.bot.s), x0, x1).map(x => [x, yb, -.17, x, yb, Z + .12]), d1 / 2, RB.sl, { k: 'bar', id: 'slBot' });
        rods(g, xs(mm(Sb.dist.s), .1, Z - .1).map(z => [-.17, yd, z, U1 + .15, yd, z]), dd / 2, RB.slDist, { k: 'bar', id: 'slDist' });
        rods(g, xs(mm(Sb.topB.s), x0, x1).map(x => [x, yt, Z - bS / 2 - a, x, yt, Z + bS / 2 + a]), dT / 2, RB.slTop, { k: 'bar', id: 'slTopB' });
        rods(g, xs(mm(Sb.topA.s), x0, x1).map(x => [x, H - cs - dA / 2, -.17, x, H - cs - dA / 2, bS / 2 + a]), dA / 2, RB.slTop, { k: 'bar', id: 'slTopA' });
        const lc = Math.ceil(Sb.ln / 4 * 20) / 20;
        rods(g, xs(mm(Sb.constr.s), .1, Z - .1).map(z => [U1 - bP / 2 - lc, yt, z, U1 + bP / 2 + lc, yt, z]), mm(Sb.constr.d) / 2, RB.slTop, { k: 'bar', id: 'slConstr' });
        const vz = [];
        for (let z = Z - bS / 2 - .3; z > Z - bS / 2 - a; z -= .3) vz.push(z);
        for (let z = Z + bS / 2 + .3; z < Z + bS / 2 + a; z += .3) vz.push(z);
        for (let z = bS / 2 + .25; z < bS / 2 + a; z += .3) vz.push(z);
        rods(g, vz.map(z => [x0 - .1, ytd, z, x1 + .1, ytd, z]), dd / 2, RB.slDist, { k: 'bar', id: 'slDistTop' });
      }
    }

    function buildAnnot() {
      disposeGroup(G.axes); disposeGroup(G.dims);
      const { H, X, Z, LX, LZ, gx, gy } = M;
      const lm = new THREE.LineDashedMaterial({ color: 0xd2443b, dashSize: .5, gapSize: .25, transparent: true, opacity: .6 });
      const al = [];
      X.forEach((x, i) => { al.push(new THREE.Vector3(x, .02, -2.2), new THREE.Vector3(x, .02, LZ + 1.2)); const s = sprite(CIRC(i), { circle: 1 }); s.position.set(x, .7, -2.9); G.axes.add(s); });
      Z.forEach((z, j) => { al.push(new THREE.Vector3(-2.2, .02, z), new THREE.Vector3(LX + 1.2, .02, z)); const s = sprite(LETT(j), { circle: 1 }); s.position.set(-2.9, .7, z); G.axes.add(s); });
      const ln = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(al), lm); ln.computeLineDistances(); G.axes.add(ln);
      const dl = [];
      gx.forEach((l, i) => { const s = sprite(mmTxt(l), { w: 256, k: 1.1 }); s.position.set(X[i] + l / 2, H + .55, -1.3); G.dims.add(s); });
      gy.forEach((l, j) => { const s = sprite(mmTxt(l), { w: 256, k: 1.1 }); s.position.set(-1.3, H + .55, Z[j] + l / 2); G.dims.add(s); });
      X.forEach(x => dl.push(new THREE.Vector3(x, H + .1, -1.4), new THREE.Vector3(x, H + .1, -.4)));
      dl.push(new THREE.Vector3(0, H + .1, -1.1), new THREE.Vector3(LX, H + .1, -1.1));
      Z.forEach(z => dl.push(new THREE.Vector3(-1.4, H + .1, z), new THREE.Vector3(-.4, H + .1, z)));
      dl.push(new THREE.Vector3(-1.1, H + .1, 0), new THREE.Vector3(-1.1, H + .1, LZ));
      // espacement des PS dans la première travée de PP
      const sp = M.lPP[0] / M.nsub;
      for (let q = 0; q < M.nsub; q++) {
        const s = sprite(mmTxt(sp), { w: 256, k: .85 }), a = q * sp + sp / 2;
        if (M.oY) s.position.set(LX + 1.4, H + .4, a); else s.position.set(a, H + .4, LZ + 1.4);
        G.dims.add(s);
      }
      for (let q = 0; q <= M.nsub; q++) {
        const a = q * sp;
        if (M.oY) dl.push(new THREE.Vector3(LX + .4, H + .1, a), new THREE.Vector3(LX + 1.4, H + .1, a));
        else dl.push(new THREE.Vector3(a, H + .1, LZ + .4), new THREE.Vector3(a, H + .1, LZ + 1.4));
      }
      if (M.oY) dl.push(new THREE.Vector3(LX + 1.1, H + .1, 0), new THREE.Vector3(LX + 1.1, H + .1, M.lPP[0]));
      else dl.push(new THREE.Vector3(0, H + .1, LZ + 1.1), new THREE.Vector3(M.lPP[0], H + .1, LZ + 1.1));
      G.dims.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(dl), new THREE.LineBasicMaterial({ color: 0x9fb3d9 })));
      const hsS = sprite(num('+3.000'), { w: 256, k: .9 }); hsS.position.set(-1.2, H + .2, -1.6); G.dims.add(hsS);
      const h0 = sprite(num('±0.000'), { w: 256, k: .9 }); h0.position.set(-1.2, .35, -1.6); G.dims.add(h0);
    }

    // ---------- chemin des charges ----------
    const FLOW = { on: false, t: 0, paths: [] };
    function buildFlow() {
      disposeGroup(G.flow); FLOW.paths = [];
      const { H, U, V, psV, bi } = M;
      const u0 = U[bi], u1 = U[bi + 1], v0 = V[0], v1 = V[1];
      const inner = psV.filter(p => p.span === 0 && !p.grid);
      const N = 150, im = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), N);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      const cols = [new THREE.Color(0xdfe6f2), new THREE.Color(0xf5a524), new THREE.Color(0xff5a5f), new THREE.Color(0x7dd3fc)];
      for (let i = 0; i < N; i++) {
        const vp = inner[i % inner.length].v, us = u0 + .5 + Math.random() * (u1 - u0 - 1), upp = us < (u0 + u1) / 2 ? u0 : u1, vc = vp < (v0 + v1) / 2 ? v0 : v1, y = H - .16;
        const pts = [[us, H + 1.6, vp + (Math.random() - .5) * 1.4], [us, H + .05, vp], [us, y, vp], [upp, y, vp], [upp, y, vc], [upp, .15, vc]].map(p => W(p[0], p[1], p[2]));
        FLOW.paths.push({ o: Math.random(), p: pts, c: cols }); im.setColorAt(i, cols[0]);
      }
      FLOW.paths.forEach(f => { f.L = [0]; for (let i = 1; i < f.p.length; i++) { const a = f.p[i - 1], b = f.p[i]; f.L.push(f.L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } });
      G.flow.add(im); FLOW.im = im;
      const cone = new THREE.ConeGeometry(.12, .35, 12); cone.rotateX(Math.PI);
      const ar = new THREE.InstancedMesh(cone, new THREE.MeshBasicMaterial({ color: 0xff5a5f, transparent: true, opacity: .85, toneMapped: false }), 48);
      let k = 0;
      for (let a = 0; a < 8; a++) for (let b = 0; b < 6; b++) { const p = W(u0 + (a + .5) * (u1 - u0) / 8, H + .9, v0 + (b + .5) * (v1 - v0) / 6); _m.makeTranslation(p[0], p[1], p[2]); ar.setMatrixAt(k++, _m); }
      G.flow.add(ar); FLOW.ar = ar;
      const f = M.r.inp.factors, gl = M.r.gL || 1;
      const qs = sprite(num(`q = ${f.gG} G + ${+(f.gQ * gl).toFixed(2)} Q`), { w: 440, k: 1 }); const pc = W((u0 + u1) / 2, H + 2.1, (v0 + v1) / 2); qs.position.set(...pc); G.flow.add(qs);
      G.flow.visible = FLOW.on;
    }
    function flowTick(dt) {
      if (!FLOW.on || !FLOW.im) return; FLOW.t += dt * .11; const im = FLOW.im;
      FLOW.paths.forEach((f, i) => {
        const u = (FLOW.t + f.o) % 1, d = u * f.L[f.L.length - 1]; let s = 1;
        while (s < f.L.length - 1 && f.L[s] < d) s++;
        const a = f.p[s - 1], b = f.p[s], r = (d - f.L[s - 1]) / ((f.L[s] - f.L[s - 1]) || 1);
        _p.set(a[0] + (b[0] - a[0]) * r, a[1] + (b[1] - a[1]) * r, a[2] + (b[2] - a[2]) * r);
        const sc = u < .04 ? u / .04 : u > .96 ? (1 - u) / .04 : 1; _s.set(sc, sc, sc); _m.compose(_p, _q.identity(), _s);
        im.setMatrixAt(i, _m); im.setColorAt(i, f.c[Math.max(0, Math.min(3, s - 2))]);
      });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; FLOW.ar.position.y = Math.sin(performance.now() / 260) * .12;
    }
    let HL = [];
    function hl(list) {
      HL.forEach(m => { if (m.userData.m0) m.material = m.userData.m0; }); HL = list;
      list.forEach(m => { m.userData.m0 = m.material; const c = m.material.clone(); c.emissive = new THREE.Color(m.material.color).multiplyScalar(.55); c.opacity = .82; c.depthWrite = false; m.material = c; });
    }
    function setFlow(on) {
      FLOW.on = on; G.flow.visible = on; tween(ST, 'xr', on ? .75 : 0, 700);
      hl(on ? pick.filter(m => m.userData.bay && vis(m)) : []);
      if (hooks.onChange) hooks.onChange();
    }

    // ---------- éléments non conformes : pulsation ----------
    let BAD = [];
    function setBad(list) {
      BAD = list || [];
      Object.keys(MAT).forEach(k => { if (!BAD.includes(k)) { MAT[k].emissive.setHex(0); MAT[k].color.setHex(BASE[k]); } });
    }
    function badTick() {
      if (!BAD.length) return;
      const p = .5 + .5 * Math.sin(performance.now() / 240);
      BAD.forEach(k => { MAT[k].color.setHex(0xe23b2e); MAT[k].emissive.setRGB(.55 * p, .05 * p, .02 * p); });
    }

    // ---------- état animé ----------
    const fading = [];
    function apply() {
      const cutting = ST.cut < OFF / 2 || ST.hcut < M.H;
      for (const k of ['col', 'pp', 'ps', 'sl']) {
        const b = ST.build[k], g = G[k]; g.visible = b > .002;
        if (k === 'col') { g.scale.y = Math.max(.001, eOut(b)); g.position.y = 0; } else g.position.y = (1 - eOut(b)) * ST.drop + ST.ex * EXK[k];
        const m = MAT[k], o = Math.min(b * 1.6, 1) * (1 - (k === 'col' ? .55 : .84) * ST.xr);
        m.opacity = o; m.depthWrite = o > .95; m.side = cutting ? THREE.DoubleSide : THREE.FrontSide;
        EDGE[k].opacity = o * (k === 'sl' ? .45 : .55);
      }
      for (const k of ['rSL', 'rPS', 'rPP']) G[k].position.y = ST.ex * EXK[k];
      planeV.constant = ST.cut; planeY.constant = ST.hcut;
    }

    // ---------- caméra ----------
    let VIEWS = {};
    function makeViews() {
      const { LX, LZ, H, U, V, hP, psV, bi, lPS, lPP } = M;
      const diag = Math.hypot(LX, LZ), c = [LX / 2, 1, LZ / 2], dir = [-.737, .393, -.549];
      const Lw = (u, y, v) => W(u, y, v);
      const U1 = U[1], V1 = V[1], Z = psV[1].v, u0 = U[bi], u1 = U[bi + 1];
      const kb = Math.max(u1 - u0, V1) / 8.1;
      const bayC = Lw((u0 + u1) / 2, 2.2, V1 / 2);
      const bayP = Lw(u0 - 9 * kb, 10 * Math.max(.8, kb), -7.5 * kb);
      VIEWS = {
        iso: { p: c.map((x, i) => x + dir[i] * diag * 1.03 + (i === 1 ? 0 : 0)), t: c, n: 'iso' },
        top: { p: [LX / 2, diag * 1.03, LZ / 2 + .01], t: [LX / 2, H, LZ / 2], n: 'top' },
        under: { p: [LX * .773, .6, -LZ * .288], t: [LX / 2, 2.6, LZ / 2], n: 'under' },
        low: { p: [-LX * .24, 5.5, -LZ * .33], t: [LX * .313, 1.6, LZ * .335], n: 'low' },
        bay: { p: bayP, t: bayC, n: 'bay' },
        node: { c: 1, p: Lw(U1 + 2.9, 1.5, -2.2), t: Lw(U1, 2.5, .6), n: 'node' },
        slabR: { c: 1, p: Lw(-.9, 4.4, -1.6), t: Lw(Math.min(2.4, U1 * .32), H - .08, Z * .48), n: 'slabR', r: 'rSL' },
        psR: { c: 1, p: Lw(U1 - 2.9, 1.9, Z - 2.1), t: Lw(U1 - .5, H - M.hS / 2 + .0, Z), n: 'psR', r: 'rPS' },
        ppR: { c: 1, p: Lw(U1 + 4.3, H - hP - 1.0, .6), t: Lw(U1, H - hP * .53, V1 * .52), n: 'ppR', r: 'rPP' },
        supB: { c: 1, p: Lw(U1 + 3.7, 1.6, V1 + 3.3), t: Lw(U1, H - .35, V1), n: 'supB', r: 'rPP' },
        sect: { c: 1, p: Lw(U1 + 1.25, H - .65, V1 + 1.35), t: Lw(U1, H - .44, V1 - .45), n: 'sect', r: 'rPP', cut: V1 - .45 }
      };
      void lPS; void lPP;
    }
    // Cadrage : la distance des vues d'ensemble est calculée à partir de la boîte englobante (plancher entier, ou travée
    // pour « bay »), du champ de vision et de la partie de la fenêtre réellement visible (tiroir, feuille, lecteur, en-tête).
    let camAnim = null, curView = 'iso', userMoved = false, FX = 1, FY = 1, refitT = 0;
    ctl.addEventListener('start', () => { userMoved = true; });
    const _e = new THREE.Vector3(), _t = new THREE.Vector3(), _mx = new THREE.Matrix4(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _z = new THREE.Vector3(), _c = new THREE.Vector3();
    function boxOf(k) {
      if (k === 'bay') { const u0 = M.U[M.bi], u1 = M.U[M.bi + 1], V1 = M.V[1], a = W(u0 - .5, 0, -.5), b = W(u1 + .5, M.H, V1 + .5); return [a, b]; }
      return [[-.6, 0, -.6], [M.LX + .6, M.H, M.LZ + .6]];
    }
    function fitDist(t, d, box, margin) {
      // d : vecteur unitaire cible -> caméra. Retourne la distance qui fait tenir les 8 coins de la boîte dans la partie visible.
      const tanV = Math.tan(cam.fov * Math.PI / 360), tanH = tanV * cam.aspect;
      const tV = tanV * FY, tH = tanH * FX;
      _t.copy(t); _e.copy(t).add(d); _mx.lookAt(_e, _t, UP); _mx.extractBasis(_r, _u, _z);
      let D = 0;
      for (let i = 0; i < 8; i++) {
        _c.set(box[i & 1 ? 1 : 0][0], box[i & 2 ? 1 : 0][1], box[i & 4 ? 1 : 0][2]).sub(t);
        const along = _c.dot(_z), x = Math.abs(_c.dot(_r)), y = Math.abs(_c.dot(_u));
        D = Math.max(D, along + Math.max(x / tH, y / tV));
      }
      return D * (margin || 1.06);
    }
    function camFor(k, dirOverride) {
      const v = VIEWS[k], t1 = new THREE.Vector3(...v.t);
      const d = dirOverride ? dirOverride.clone() : new THREE.Vector3(...v.p).sub(t1);
      if (v.c) {
        // vues de détail : on garde la position choisie, allongée si la zone visible est plus étroite que la référence (16/9)
        const effA = cam.aspect * FX / FY, ref = 1.6, k2 = Math.min(1.8, Math.max(1, Math.sqrt(ref / effA)) * (FY < .6 ? 1.15 : 1));
        return [t1, t1.clone().add(d.multiplyScalar(k2))];
      }
      const len = d.length() || 1; d.divideScalar(len);
      const D = fitDist(t1, d, boxOf(k));
      return [t1, t1.clone().add(d.multiplyScalar(Math.max(D, 3)))];
    }
    function go(k, dur) {
      const v = VIEWS[k]; if (!v) return;
      dur = dur === undefined ? 1600 : dur;
      const [t1, p1] = camFor(k);
      curView = k; userMoved = false;
      const p0 = cam.position.clone(), q0 = ctl.target.clone(), lift = Math.min(6, p0.distanceTo(p1) * .12); let u = reduce ? 1 : 0;
      camAnim = dt => { u = Math.min(1, u + dt * 1000 / dur); const e = ease(u); cam.position.lerpVectors(p0, p1, e); cam.position.y += Math.sin(Math.PI * e) * lift; ctl.target.lerpVectors(q0, t1, e); if (u >= 1) camAnim = null; };
      if (hooks.onView) hooks.onView(k);
    }
    function refit() {
      // recadre la vue courante (sans changer l'angle, autorotation comprise) si l'utilisateur n'a pas manipulé la caméra
      if (!M || userMoved || camAnim || !VIEWS[curView]) return;
      const v = VIEWS[curView];
      const dir = v.c ? null : cam.position.clone().sub(ctl.target);
      const [t1, p1] = camFor(curView, dir);
      if (v.c) return;
      const p0 = cam.position.clone(), q0 = ctl.target.clone(); let u = reduce ? 1 : 0;
      camAnim = dt => { u = Math.min(1, u + dt * 1000 / 550); const e = ease(u); cam.position.lerpVectors(p0, p1, e); ctl.target.lerpVectors(q0, t1, e); if (u >= 1) camAnim = null; };
    }
    function setFrame(fx, fy) {
      // fx, fy : fraction de la largeur / hauteur de la fenêtre visible autour de l'axe optique
      fx = Math.max(.15, Math.min(1, fx)); fy = Math.max(.12, Math.min(1, fy));
      if (Math.abs(fx - FX) < .005 && Math.abs(fy - FY) < .005) return;
      FX = fx; FY = fy; clearTimeout(refitT); refitT = setTimeout(refit, 160);
    }

    // ---------- sélection ----------
    const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
    const vis = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
    const vOf = p => M.oY ? p.z : p.x;
    cv.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; if (hooks.onDown) hooks.onDown(); });
    cv.addEventListener('pointerup', e => {
      if (!down) return; const mv = Math.hypot(e.clientX - down[0], e.clientY - down[1]), dtm = performance.now() - down[2]; down = null;
      if (mv > 6 || dtm > 500) return;
      const rc = cv.getBoundingClientRect();
      ptr.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(ptr, cam);
      const hits = ray.intersectObjects(pick.filter(vis), false).filter(h => vOf(h.point) <= ST.cut + 1e-3 && h.point.y <= ST.hcut + 1e-3 && (h.object.isInstancedMesh || h.object.material.opacity === undefined || h.object.material.opacity > .3));
      if (!hits.length) { if (hooks.onPick) hooks.onPick(null); return; }
      const o = hits[0].object;
      if (hooks.onPick) hooks.onPick(o.userData.info, o);
      if (!o.isInstancedMesh && !FLOW.on) { hl([o]); setTimeout(() => { if (!FLOW.on) hl([]); }, 1600); }
    });

    // ---------- reconstruction ----------
    let first = true;
    /** mode : 'intro' (construction élément par élément), 'morph' (l'ancien modèle s'efface, le nouveau se construit), 'soft' (sans animation de structure). */
    function rebuild(r, mode) {
      const prevKey = M ? geomKey(M.r) : null;
      M = model(r);
      const key = geomKey(r);
      const geomChanged = key !== prevKey;
      if (geomChanged) {
        if (!first && mode !== 'none') {
          ['col', 'pp', 'ps', 'sl'].forEach(k => {
            const old = G[k], fm = MAT[k].clone(); fm.opacity = Math.min(1, MAT[k].opacity); fm.transparent = true; fm.depthWrite = false; fm.emissive = new THREE.Color(0);
            old.traverse(o => { if (o.isMesh) o.material = fm; else if (o.isLineSegments) o.visible = false; });
            const f = { g: old, m: fm, v: 1, y0: old.position.y }; fading.push(f);
            tween(f, 'v', 0, 650, () => { scene.remove(old); disposeGroup(old); fading.splice(fading.indexOf(f), 1); fm.dispose(); });
          });
        } else ['col', 'pp', 'ps', 'sl'].forEach(k => { scene.remove(G[k]); disposeGroup(G[k]); });
        if (FLOW.on) hl([]);
        pick = [];
        buildStructure();
        // réglages dépendant de la taille
        const D = Math.max(M.LX, M.LZ);
        sun.position.set(M.LX / 2 - 20, 34, M.LZ / 2 - 26); sun.target.position.set(M.LX / 2, 0, M.LZ / 2);
        Object.assign(sun.shadow.camera, { left: -D * .8 - 5, right: D * .8 + 5, top: D * .8 + 5, bottom: -D * .8 - 5, near: 1, far: 140 }); sun.shadow.camera.updateProjectionMatrix();
        ground.position.set(M.LX / 2, -.002, M.LZ / 2);
        scene.fog.near = Math.max(120, D * 3); scene.fog.far = Math.max(260, D * 6);
        planeV.normal.set(M.oY ? 0 : -1, 0, M.oY ? -1 : 0);
        makeViews(); buildAnnot(); buildFlow();
        if (mode === 'intro' || mode === 'morph') {
          ST.drop = mode === 'intro' ? 7 : 3;
          const keep = Object.assign({}, ST.build);
          for (const k in ST.build) ST.build[k] = 0;
          const st0 = mode === 'intro' ? 350 : 250, gap = mode === 'intro' ? 380 : 160, dur = mode === 'intro' ? 1100 : 700;
          ['col', 'pp', 'ps', 'sl'].forEach((k, i) => { if (keep[k] < .5 && mode !== 'intro') return; setTimeout(() => { tween(ST.build, k, 1, dur); }, reduce ? 0 : st0 + i * gap); });
        }
      } else {
        makeViews(); buildAnnot();
      }
      buildRebar();
      if (FLOW.on) hl(pick.filter(m => m.userData.bay && vis(m)));
      first = false;
      if (hooks.onChange) hooks.onChange();
      return geomChanged;
    }
    function geomKey(r) { const i = r.inp; return JSON.stringify([i.grid, i.col, i.layout]); }
    function relabel() { if (M) { buildAnnot(); const on = FLOW.on; buildFlow(); FLOW.on = on; G.flow.visible = on; } }

    // ---------- boucle ----------
    let offTarget = [0, 0];
    function size() {
      const w = innerWidth, h = innerHeight; ren.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < .8 ? 58 : 45; updOffset();
    }
    function updOffset() {
      const w = innerWidth, h = innerHeight;
      if (Math.abs(ST.offX) > .5 || Math.abs(ST.offY) > .5) cam.setViewOffset(w, h, -ST.offX, ST.offY, w, h); else cam.clearViewOffset();
      cam.updateProjectionMatrix();
    }
    function setOffset(dx, dy, dur) {
      if (offTarget[0] === dx && offTarget[1] === dy) return;
      offTarget = [dx, dy]; tween(ST, 'offX', dx, dur === undefined ? 450 : dur); tween(ST, 'offY', dy, dur === undefined ? 450 : dur);
    }
    addEventListener('resize', size); size();
    cam.position.set(-36, 36, -32);
    const clock = new THREE.Clock();
    let lastOff = [0, 0];
    function loop() {
      requestAnimationFrame(loop);
      const dt = Math.min(clock.getDelta(), .05);
      tweenTick(dt);
      fading.forEach(f => { f.m.opacity = f.v * .9; f.g.position.y = f.y0 - (1 - f.v) * 1.2; f.g.visible = f.v > .01; });
      if (M) apply();
      if (lastOff[0] !== ST.offX || lastOff[1] !== ST.offY) { lastOff = [ST.offX, ST.offY]; updOffset(); }
      if (camAnim) camAnim(dt);
      flowTick(dt); badTick();
      if (hooks.onTick) hooks.onTick(dt);
      ctl.update(); ren.render(scene, cam);
    }
    loop();

    return {
      rebuild, relabel, go, setFrame, refit, tween, apply, setFlow, setBad, hl, size, setOffset,
      get M() { return M; }, get views() { return VIEWS; }, get flowOn() { return FLOW.on; },
      ST, G, ctl, cam, OFF, isBuilt: () => !!M, reduce,
      setXR(on) { tween(ST, 'xr', on ? 1 : 0, 700); },
      xrOn() { return ST.xr > .5 || TW.some(w => w.key === 'xr' && w.to >= .75); },
      build(b, dur) { for (const k in b) { if (b[k]) G[k].visible = true; ST.drop = 7; tween(ST.build, k, b[k], dur || 1300); } },
      firstLook() { ctl.target.set(M.LX / 2, 1.2, M.LZ / 2); const d = Math.hypot(M.LX, M.LZ) * Math.max(1, 1.4 / (cam.aspect * FX / FY)); cam.position.set(M.LX / 2 - d * .8, d * .8, M.LZ / 2 - d * .72); },
      get frame() { return { FX, FY, curView, userMoved }; }
    };
  }

  PL.scene3d = { create, model, layers, CIRC, LETT };
})(typeof self !== 'undefined' ? self : globalThis);
