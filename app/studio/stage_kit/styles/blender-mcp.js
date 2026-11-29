/* How Blender MCP works - in the Paper Pop-Up style (storyboard block-out).
 * Beats: 1 you ask -> 2 MCP carries the code (bridge across the fold) -> 3 Blender runs it
 * -> 4 it looks at the result and fixes it.
 */
(function () {
  window.STYLES = window.STYLES || {};

  // ================================================================ CONTENT
  const C = {
    kicker: 'HOW BLENDER MCP WORKS',
    spreads: [
      { num: '1', title: ['You', 'ask'], line: 'Plain words, typed to Claude.' },
      { num: '2', title: ['MCP', 'carries it'], line: 'A bridge on your PC sends code.' },
      { num: '3', title: ['Blender', 'builds it'], line: 'Python runs inside Blender.' },
    ],
    open: [0.15, 1.1],
    typing: [0.9, 1.6],
    bubble: [1.5, 2.1],
    turns: [[3.8, 5.1], [8.0, 9.3]],
    packets: [5.5, 7.9],
    mug: [9.6, 10.2],
    flash: 10.9,
    handle: [11.5, 11.9],
    sign: [11.9, 12.5],
    duration: 14.0,
  };
  const PAL = {
    paper: '#f2e8d3', ink: '#2b2622', red: '#c23b2c', green: '#5f8f3a', lgreen: '#9cc35a', sun: '#f3c13a', orange: '#e0782f',
    cream: '#f6efdf', blue: '#3b6fb0', claude: '#cc7a5a', blender: '#2f5d8f', bOrange: '#e8873a', steel: '#9aa3ab', slate: '#3d4650',
    cloth: '#5d2626',
  };
  const SERIF = '"Fraunces", "Georgia", serif';

  window.STYLES['blender-mcp'] = {
    name: 'How Blender MCP works', duration: C.duration, fps: 30, samples: 32, shutter: 0.5,
    fonts: [`900 120px ${SERIF}`, `800 60px ${SERIF}`, `600 60px ${SERIF}`],
    finish: { exposure: 1.05, vignette: 0.55, grain: 0.03, contrast: 1.06, sat: 0.95, lift: [0.025, 0.015, 0.005], gain: [1.04, 1.0, 0.93] },

    build(S) {
      const T = S.THREE, K = S.K, scene = S.scene;
      const PW = 1.0, PD = 1.3, Y0 = 0.062;
      scene.background = new T.Color('#0c0907');
      scene.fog = new T.Fog('#0c0907', 3.2, 7.5);

      // ------------------------------------------------ table + book body
      const wood = K.canvas(1024, 1024, (g, w, h) => {
        const r = K.rng(7), grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#5a3a22'); grd.addColorStop(1, '#4a2f1c');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) { const y = r() * h, a = 0.04 + r() * 0.1; g.strokeStyle = r() < 0.6 ? `rgba(30,16,8,${a})` : `rgba(150,100,60,${a})`; g.lineWidth = 0.5 + r() * 2.5;
          g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 8 + Math.sin(x * 0.02 + i * 3) * 2); g.stroke(); }
        for (let p = 0; p < 4; p++) { g.fillStyle = 'rgba(20,10,5,0.12)'; g.fillRect(0, (p * h) / 4, w, 2); }
      });
      wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2.5, 2.5);
      const table = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshStandardMaterial({ map: wood, roughness: 0.55 }));
      table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
      const cloth = new T.MeshStandardMaterial({ color: PAL.cloth, roughness: 0.9 }), block = new T.MeshStandardMaterial({ color: '#e8dcc2', roughness: 0.95 });
      for (const s of [-1, 1]) {
        const cover = new T.Mesh(new T.BoxGeometry(PW + 0.05, 0.014, PD + 0.07), cloth); cover.position.set(s * (PW + 0.05) / 2, 0.007, 0); cover.castShadow = cover.receiveShadow = true; scene.add(cover);
        const pages = new T.Mesh(new T.BoxGeometry(PW - 0.01, Y0 - 0.016, PD), block); pages.position.set(s * (PW / 2 + 0.005), 0.014 + (Y0 - 0.016) / 2, 0); pages.castShadow = pages.receiveShadow = true; scene.add(pages);
      }

      // ------------------------------------------------ page prints
      const PX = 1024, PY = Math.round(1024 * PD / PW);
      const paper = (g, w, h, spineRight, seed) => {
        g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h);
        const r = K.rng(seed); for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,90,50,0.05)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
        const gr = g.createLinearGradient(spineRight ? w : 0, 0, spineRight ? w - 160 : 160, 0); gr.addColorStop(0, 'rgba(70,45,20,0.35)'); gr.addColorStop(1, 'rgba(70,45,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      };
      const caption = (g, w, h, sp) => {
        const x = 150;
        g.fillStyle = PAL.red; g.font = `800 50px ${SERIF}`; g.fillText(C.kicker, x, h * 0.40);
        g.fillStyle = PAL.ink; g.font = `900 300px ${SERIF}`; g.fillText(sp.num, x - 10, h * 0.64);
        g.font = `900 120px ${SERIF}`; g.fillText(sp.title[0], x + 215, h * 0.54); g.fillText(sp.title[1], x + 215, h * 0.635);
        g.fillStyle = '#3f352d'; g.font = `600 60px ${SERIF}`; g.fillText(sp.line, x, h * 0.75);
        g.strokeStyle = PAL.red; g.lineWidth = 8; g.beginPath(); g.moveTo(x, h * 0.79); g.lineTo(x + 220, h * 0.79); g.stroke();
      };
      const mirror = (draw) => (g, w, h) => { g.translate(w, 0); g.scale(-1, 1); draw(g, w, h); };
      const leftPage = (i) => (g, w, h) => { paper(g, w, h, true, 11 + i); caption(g, w, h, C.spreads[i]); };
      const rightPage = [
        (g, w, h) => { paper(g, w, h, false, 21);                                       // desk top
          g.fillStyle = '#d9b98c'; g.fillRect(30, h * 0.05, w - 60, h * 0.9);
          g.strokeStyle = 'rgba(120,80,40,0.25)'; g.lineWidth = 4; for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo(30, h * (0.08 + i * 0.065)); g.lineTo(w - 30, h * (0.08 + i * 0.065) + 6); g.stroke(); } },
        (g, w, h) => { paper(g, w, h, false, 22);                                       // river under the bridge
          g.fillStyle = '#9ccbd6'; g.fillRect(0, h * 0.06, w, h * 0.32);
          g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 6; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(40 + i * 60, h * (0.1 + i * 0.045)); g.lineTo(220 + i * 60, h * (0.1 + i * 0.045)); g.stroke(); }
          g.fillStyle = '#b9d38f'; g.fillRect(0, h * 0.38, w, h * 0.57); },
        (g, w, h) => { paper(g, w, h, false, 23);                                       // studio floor grid
          g.fillStyle = '#d7d9dc'; g.fillRect(30, h * 0.05, w - 60, h * 0.9);
          g.strokeStyle = 'rgba(60,70,80,0.25)'; g.lineWidth = 3;
          for (let i = 0; i <= 12; i++) { const x = 30 + i * (w - 60) / 12; g.beginPath(); g.moveTo(x, h * 0.05); g.lineTo(x, h * 0.95); g.stroke(); }
          for (let j = 0; j <= 14; j++) { const y = h * 0.05 + j * h * 0.9 / 14; g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); } },
      ];
      const leftBack = [null, (g, w, h) => { paper(g, w, h, true, 12);                  // spread 2 left: river continues
          g.fillStyle = '#9ccbd6'; g.fillRect(0, h * 0.06, w, h * 0.32); g.fillStyle = '#b9d38f'; g.fillRect(0, h * 0.38, w, h * 0.04); caption(g, w, h, C.spreads[1]); }, null];
      const pageMat = (draw, side) => new T.MeshStandardMaterial({ map: K.canvas(PX, PY, draw), roughness: 0.92, side, shadowSide: T.DoubleSide });
      const flatPage = (draw, x) => { const m = new T.Mesh(new T.PlaneGeometry(PW, PD), pageMat(draw, T.FrontSide)); m.rotation.x = -Math.PI / 2; m.position.set(x, Y0, 0); m.receiveShadow = true; scene.add(m); return m; };
      flatPage(leftPage(0), -PW / 2);
      flatPage(rightPage[2], PW / 2);

      // ------------------------------------------------ turning leaves
      const SEG = 40;
      const leaves = [0, 1].map((i) => {
        const geo = new T.PlaneGeometry(PW, PD, SEG, 1); geo.rotateX(-Math.PI / 2); geo.translate(PW / 2, 0, 0);
        const u = []; const p = geo.attributes.position; for (let v = 0; v < p.count; v++) u.push(p.getX(v) / PW);
        const front = new T.Mesh(geo, pageMat(rightPage[i], T.FrontSide));
        const back = new T.Mesh(geo, pageMat(mirror(leftBack[i + 1] || leftPage(i + 1)), T.BackSide));
        front.castShadow = true; front.receiveShadow = back.receiveShadow = true;
        const holder = new T.Group(); holder.add(front, back); scene.add(holder);
        const pivot = new T.Group(); scene.add(pivot);
        const fg = new T.Group(); pivot.add(fg); const bg = new T.Group(); bg.rotation.z = Math.PI; pivot.add(bg);
        return { geo, u, holder, pivot, fg, bg };
      });
      const baseL = new T.Group(); baseL.position.y = Y0; scene.add(baseL);
      const baseR = new T.Group(); baseR.position.y = Y0; scene.add(baseR);
      const E = 0.0028;
      function setLeaf(L, i, p) {
        const th = Math.PI * p, beta = -0.85 * Math.sin(th), yoff = K.lerp((2 - i) * E, (i + 1) * E, p) + Math.sin(th) * 0.004;
        L.holder.position.y = Y0 + yoff;
        const pos = L.geo.attributes.position, xs = [0], ys = [0];
        for (let j = 1; j <= SEG; j++) { const a = th + beta * ((j - 0.5) / SEG); xs.push(xs[j - 1] + Math.cos(a) * PW / SEG); ys.push(ys[j - 1] + Math.sin(a) * PW / SEG); }
        for (let v = 0; v < pos.count; v++) { const j = Math.round(L.u[v] * SEG); pos.setX(v, xs[j]); pos.setY(v, ys[j]); }
        pos.needsUpdate = true; L.geo.computeVertexNormals(); L.geo.computeBoundingSphere();
        L.pivot.position.set(0, Y0 + yoff, 0); L.pivot.rotation.z = th + beta * 0.25;
      }

      // ------------------------------------------------ shapes + print helpers
      const rrect = (x0, y0, x1, y1, r) => { const s = new T.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
      const poly = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
      const disc = (cx, cy, r) => { const s = new T.Shape(); s.absarc(cx, cy, r, 0, Math.PI * 2, false); return s; };
      const ring = (cx, cy, r0, r1) => { const s = new T.Shape(); s.absarc(cx, cy, r1, 0, Math.PI * 2, false); const h = new T.Path(); h.absarc(cx, cy, r0, 0, Math.PI * 2, true); s.holes.push(h); return s; };
      const blob = (cx, cy, R, bumps, amp, seed) => { const r = K.rng(seed), ph = r() * 6, pts = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, rr = R * (1 + amp * Math.sin(a * bumps + ph)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85]); } return poly(pts); };
      const label = (g, info, str, x, y, size, color, weight = 800, align = 'center', font = SERIF) => {
        g.save(); g.translate(x, y); g.scale(1 / info.px, -1 / info.px); g.fillStyle = color; g.font = `${weight} ${Math.round(size * info.px)}px ${font}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, 0, 0); g.restore(); };
      const MONO = '"Consolas", "Courier New", monospace';

      // ------------------------------------------------ pieces
      const pieces = [];
      function stand(parent, page, card, x, z, delay = 0, at = null) {
        const pv = new T.Group(); pv.position.set(x, 0.0015, z); pv.add(card); parent.add(pv);
        pieces.push({ pv, page, delay, at, x, size: card.userData.h }); return card;
      }
      const L0 = leaves[0], L1 = leaves[1];

      // beat 1 - right page: window wall, laptop, speech bubble, mug-less desk lamp
      stand(L0.fg, 's0R', K.card(rrect(-0.4, 0, 0.4, 0.46, 0.01), { color: '#e9dcc4', print: (g) => {
        g.fillStyle = '#c9d9e3'; g.fillRect(-0.3, 0.12, 0.25, 0.26); g.fillRect(0.05, 0.12, 0.25, 0.26);
        g.strokeStyle = '#8a7a66'; g.lineWidth = 0.012; g.strokeRect(-0.3, 0.12, 0.25, 0.26); g.strokeRect(0.05, 0.12, 0.25, 0.26);
        g.fillStyle = '#b4c96f'; g.beginPath(); g.arc(-0.17, 0.12, 0.08, Math.PI, 0); g.fill(); } }), 0.5, -0.47, 0.0);
      const laptop = stand(L0.fg, 's0R', K.card([rrect(-0.17, 0.03, 0.17, 0.26, 0.012), poly([[-0.21, 0], [0.21, 0], [0.18, 0.035], [-0.18, 0.035]])], { color: PAL.slate, print: (g, i) => {
        g.fillStyle = '#f4f1ea'; g.fillRect(-0.15, 0.05, 0.3, 0.19);
        g.fillStyle = PAL.claude; g.fillRect(-0.15, 0.215, 0.3, 0.025); label(g, i, 'Claude', -0.135, 0.2275, 0.018, '#fff', 800, 'left');
        g.fillStyle = '#e4ddd0'; [[0.075, 0.08], [0.115, 0.06], [0.155, 0.1]].forEach(([y, w]) => g.fillRect(-0.13, y, w * 1.6, 0.018));
        g.fillStyle = '#a9b1b9'; g.fillRect(-0.19, 0.005, 0.38, 0.022); } }), 0.42, -0.18, 0.1);
      const bubble = stand(L0.fg, 's0R', K.card([rrect(-0.2, 0.3, 0.2, 0.45, 0.04), poly([[-0.02, 0.305], [0.04, 0.305], [-0.06, 0.25]]), rrect(-0.006, 0, 0.006, 0.27, 0.003)],
        { color: '#ffffff', print: (g, i) => { label(g, i, 'Make me a', 0, 0.4, 0.04, PAL.ink); label(g, i, 'coffee mug', 0, 0.348, 0.04, PAL.red); } }), 0.62, -0.08, 0, C.bubble);
      stand(L0.fg, 's0R', K.card([blob(0, 0.15, 0.06, 4, 0.18, 51), poly([[-0.045, 0], [0.045, 0], [0.055, 0.075], [-0.055, 0.075]])], { color: PAL.green, print: (g) => {
        g.fillStyle = PAL.orange; g.beginPath(); g.moveTo(-0.045, 0); g.lineTo(0.045, 0); g.lineTo(0.055, 0.075); g.lineTo(-0.055, 0.075); g.fill(); } }), 0.84, 0.18, 0.3);

      // beat 2 - towers on either side of the fold, a bridge across it, packets crossing
      const tower = (name, color, accent) => K.card([rrect(-0.11, 0, 0.11, 0.42, 0.02), poly([[-0.12, 0.42], [0.12, 0.42], [0, 0.5]])], { color, print: (g, i) => {
        g.fillStyle = accent; g.fillRect(-0.11, 0.3, 0.22, 0.05);
        for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { g.fillStyle = '#f6efdf'; g.fillRect(-0.07 + c * 0.08, 0.06 + r * 0.055, 0.06, 0.035); }
        label(g, i, name, 0, 0.325, 0.036, '#ffffff', 900); } });
      stand(L0.bg, 's1L', tower('CLAUDE', PAL.claude, '#9c4f33'), -0.38, -0.42, 0.0);
      stand(L1.fg, 's1R', tower('BLENDER', PAL.blender, PAL.bOrange), 0.38, -0.42, 0.05);
      const deck = 0.2;
      // each half is a cantilever from its tower to the fold, so the two meet as one span
      const bridgeHalf = (side) => K.card(poly([[0, deck - 0.035], [0.24, deck - 0.035], [0.27, 0], [0.295, 0], [0.295, deck], [0, deck]].map(([x, y]) => [side * x, y])),
        { color: PAL.steel, print: (g, i) => { g.strokeStyle = '#6f7880'; g.lineWidth = 0.007; for (let k = 0; k < 8; k++) { const x = side * (0.005 + k * 0.03); g.beginPath(); g.moveTo(x, deck - 0.035); g.lineTo(x + side * 0.03, deck); g.stroke(); }
          g.fillStyle = '#7d868e'; g.fillRect(side > 0 ? 0 : -0.295, deck - 0.006, 0.295, 0.006); } });
      stand(L0.bg, 's1L', bridgeHalf(-1), -0.0015, -0.36, 0.25);
      stand(L1.fg, 's1R', bridgeHalf(1), 0.0015, -0.36, 0.3);
      stand(L1.fg, 's1R', K.card(rrect(-0.1, 0, 0.1, 0.12, 0.015), { color: PAL.cream, print: (g, i) => {
        label(g, i, 'MCP', 0, 0.08, 0.05, PAL.ink, 900); label(g, i, 'on your PC', 0, 0.03, 0.022, '#5b4f45', 600); } }), 0.16, -0.12, 0.45);
      const packets = [];
      for (let k = 0; k < 3; k++) {
        const p = K.card(rrect(-0.075, 0, 0.075, 0.075, 0.012), { color: '#fff8e8', depth: 0.004, print: (g, i) => label(g, i, '{code}', 0, 0.038, 0.034, PAL.blender, 900, 'center', MONO) });
        p.position.z = -0.36 + 0.012; scene.add(p); packets.push(p);
      }

      // beat 3/4 - Blender window, the mug (handle added after the look), camera flash, sign
      const code = stand(L1.bg, 's2L', K.card(rrect(-0.19, 0, 0.19, 0.4, 0.012), { color: '#fbfaf6', px: 900, print: (g, i) => {
        g.fillStyle = PAL.slate; g.fillRect(-0.19, 0.345, 0.38, 0.055); label(g, i, 'mug.py', -0.165, 0.372, 0.032, '#fff', 800, 'left', MONO);
        [['import bpy', PAL.blender], ['add cylinder', PAL.ink], ['hollow it', PAL.ink]].forEach(([s, c], k) => label(g, i, s, -0.165, 0.29 - k * 0.06, 0.034, c, 800, 'left', MONO)); } }), -0.62, -0.45, 0.15);
      // the fix: a new line pasted onto the script after the look
      const fixLine = K.card(rrect(-0.175, 0, 0.175, 0.055, 0.006), { color: '#fde7c8', depth: 0.003, px: 700, print: (g, i) => label(g, i, '+ add handle', -0.15, 0.0275, 0.034, PAL.red, 900, 'left', MONO) });
      const fixPv = new T.Group(); fixPv.position.set(0, 0.07, 0.005); fixPv.add(fixLine); code.add(fixPv);
      const win = stand(baseR, 's2R', K.card(rrect(-0.38, 0, 0.38, 0.5, 0.015), { color: '#2d3238', print: (g, i) => {
        g.fillStyle = '#454b52'; g.fillRect(-0.36, 0.03, 0.72, 0.41);
        g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 0.004; for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(k * 0.06, 0.03); g.lineTo(k * 0.06, 0.44); g.stroke(); g.beginPath(); g.moveTo(-0.36, 0.235 + k * 0.034); g.lineTo(0.36, 0.235 + k * 0.034); g.stroke(); }
        g.fillStyle = '#1f2327'; g.fillRect(-0.38, 0.45, 0.76, 0.05); g.fillStyle = PAL.bOrange; g.beginPath(); g.arc(-0.35, 0.475, 0.014, 0, 7); g.fill();
        label(g, i, 'Blender', -0.32, 0.475, 0.026, '#e6e6e6', 700, 'left'); } }), 0.5, -0.47, 0.0);
      // the same mug, drawn in the viewport: body first, handle after the fix
      const vpPv = new T.Group(); vpPv.position.set(-0.02, 0.09, 0.005); win.add(vpPv);
      const vpMug = K.card(rrect(-0.09, 0, 0.09, 0.22, 0.018), { color: '#cfd3d8', depth: 0.002, print: (g) => {
        g.fillStyle = PAL.bOrange; g.fillRect(-0.09, 0.08, 0.18, 0.035); g.strokeStyle = PAL.bOrange; g.lineWidth = 0.006; g.strokeRect(-0.087, 0.003, 0.174, 0.214); } });
      vpPv.add(vpMug);
      const vpHandlePv = new T.Group(); vpHandlePv.position.set(0.09, 0.11, 0.0005); vpPv.add(vpHandlePv);
      vpHandlePv.add(K.card(ring(0.04, 0, 0.026, 0.048), { color: '#cfd3d8', depth: 0.002 }));
      const mug = stand(baseR, 's2R', K.card([rrect(-0.1, 0, 0.1, 0.24, 0.02)], { color: '#e9e4da', print: (g) => {
        g.fillStyle = PAL.bOrange; g.fillRect(-0.1, 0.09, 0.2, 0.04); g.fillStyle = '#d5cfc3'; g.fillRect(-0.1, 0, 0.2, 0.02); } }), 0.42, -0.16, 0, C.mug);
      const handlePv = new T.Group(); handlePv.position.set(0.1, 0.12, 0); mug.add(handlePv);
      const handle = K.card(ring(0.045, 0, 0.03, 0.055), { color: '#e9e4da' }); handle.children[0].position.y = -0.0; handlePv.add(handle);
      const cam = stand(baseR, 's2R', K.card([rrect(-0.07, 0.07, 0.07, 0.15, 0.012), rrect(-0.008, 0, 0.008, 0.08, 0.003), rrect(-0.03, 0.145, 0.0, 0.165, 0.004)], { color: PAL.slate, print: (g) => {
        g.fillStyle = '#20262c'; g.beginPath(); g.arc(0.005, 0.11, 0.03, 0, 7); g.fill(); g.fillStyle = '#6fa8dc'; g.beginPath(); g.arc(0.005, 0.11, 0.018, 0, 7); g.fill(); } }), 0.18, 0.1, 0.25, [C.mug[0] + 0.3, C.mug[1] + 0.4]);
      const flash = new T.Mesh(new T.CircleGeometry(0.09, 40), new T.MeshBasicMaterial({ color: '#fff6d8', transparent: true, opacity: 0, depthWrite: false }));
      flash.position.set(0.005, 0.11, 0.01); cam.add(flash);
      const flashLight = new T.PointLight('#fff1cf', 0, 1.2, 2); flashLight.position.set(0.005, 0.11, 0.06); cam.add(flashLight);
      const sign = stand(baseR, 's2R', K.card([rrect(-0.15, 0.05, 0.15, 0.15, 0.015), rrect(-0.007, 0, 0.007, 0.06, 0.003)], { color: PAL.red, print: (g, i) => {
        label(g, i, 'It looks,', 0, 0.118, 0.034, '#fff', 900); label(g, i, 'then fixes.', 0, 0.075, 0.034, '#fff', 900); } }), 0.72, 0.16, 0, C.sign);

      // ------------------------------------------------ lights
      const key = new T.SpotLight('#ffc485', 62, 0, 0.62, 0.7, 2);
      key.position.set(-1.45, 2.7, 1.05); key.target.position.set(0.1, 0, -0.1); scene.add(key, key.target);
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.camera.near = 0.8; key.shadow.camera.far = 7;
      S.softLight(key, 0.28);
      scene.add(new T.HemisphereLight('#ffe0bf', '#24160c', 0.45));
      const rim = new T.DirectionalLight('#9db3ff', 0.5); rim.position.set(2.2, 1.6, -2.4); scene.add(rim);

      // ------------------------------------------------ timing
      const P = (t, i) => K.ease(K.seg(t, C.turns[i][0], C.turns[i][1]));
      const open0 = (t) => K.smooth(K.seg(t, C.open[0], C.open[1]));
      const pageOpen = {
        s0L: (t) => open0(t) * (1 - K.smooth(K.seg(P(t, 0), 0.55, 0.9))),
        s0R: (t) => open0(t) * (1 - K.smooth(K.seg(P(t, 0), 0.0, 0.3))),
        s1L: (t) => K.smooth(K.seg(P(t, 0), 0.7, 1)) * (1 - K.smooth(K.seg(P(t, 1), 0.55, 0.9))),
        s1R: (t) => K.smooth(K.seg(P(t, 0), 0.12, 0.45)) * (1 - K.smooth(K.seg(P(t, 1), 0.0, 0.3))),
        s2L: (t) => K.smooth(K.seg(P(t, 1), 0.7, 1)),
        s2R: (t) => K.smooth(K.seg(P(t, 1), 0.12, 0.45)),
      };
      const rise = (pc, t) => { const base = K.seg(pageOpen[pc.page](t), pc.delay, pc.delay + 0.6); return pc.at ? Math.min(base, K.seg(t, pc.at[0], pc.at[1])) : base; };
      this._timing = { pieces, rise, P };

      return function update(t) {
        setLeaf(L0, 0, P(t, 0)); setLeaf(L1, 1, P(t, 1));
        for (const pc of pieces) { const u = rise(pc, t); pc.pv.visible = u > 0.002; pc.pv.rotation.x = -(Math.PI / 2) * (1 - K.back(u, 1.4)); }
        // packets ride the deck from Claude to Blender
        const show = Math.min(pageOpen.s1L(t), pageOpen.s1R(t)) * K.seg(t, C.packets[0], C.packets[0] + 0.2) * (1 - K.seg(t, C.packets[1] - 0.2, C.packets[1]));
        packets.forEach((p, k) => {
          const u = ((t - C.packets[0]) * 0.42 + k / 3) % 1;
          p.visible = show > 0.01 && t > C.packets[0];
          p.position.set(K.lerp(-0.3, 0.3, u), Y0 + 0.003 + deck + Math.sin(u * Math.PI) * 0.0, -0.36 + 0.012);
          p.scale.setScalar(Math.max(0.001, show * K.smooth(K.seg(u, 0, 0.08)) * (1 - K.smooth(K.seg(u, 0.92, 1)))));
        });
        // the handle is missing until the look, then snaps on
        const hu = K.seg(t, C.handle[0], C.handle[1]);
        handlePv.visible = hu > 0.001; handlePv.scale.setScalar(Math.max(0.001, K.back(hu, 2)));
        const fl = Math.max(0, 1 - Math.abs(t - C.flash) / 0.15);
        flash.material.opacity = fl * 0.95; flashLight.intensity = fl * 6;
        const mu = K.seg(t, C.mug[0] + 0.15, C.mug[1] + 0.15);
        vpPv.visible = mu > 0.001; vpPv.scale.setScalar(Math.max(0.001, K.back(mu, 1.6)));
        vpHandlePv.visible = hu > 0.001; vpHandlePv.scale.setScalar(Math.max(0.001, K.back(hu, 2)));
        const fu = K.seg(t, C.handle[0] - 0.3, C.handle[0]);
        fixPv.visible = fu > 0.001; fixPv.scale.set(1, Math.max(0.001, K.back(fu, 1.5)), 1);
        // bubble bobs a little once it is up
        bubble.position.y = Math.sin(t * 2.2) * 0.004;

        const drift = Math.sin(t * 0.45) * 0.04, push = K.smooth(K.seg(t, 0, C.duration));
        S.cam.pos.set(0.06 + drift, K.lerp(1.72, 1.55, push), K.lerp(2.3, 2.08, push));
        S.cam.target.set(0.04 + drift * 0.4, 0.12, -0.02);
        S.cam.focus = new T.Vector3(0.0, 0.1, 0.05); S.cam.fov = 32; S.cam.aperture = 0.013;
      };
    },

    sound(k) {
      const tm = this._timing, D = C.duration, K = window.K;
      k.bed('room', 0, D, { gain: 1 }); k.bed('hum', 0, D, { gain: 1 });
      if (tm) for (const pc of tm.pieces) for (let t = 0; t < D; t += 1 / 120) if (tm.rise(pc, t) >= 0.999) { k.play('pop', t - 0.04, { gain: 0.5 + pc.size, f: 160 + 120 / (0.3 + pc.size), pan: K.clamp(pc.x * 0.8, -0.8, 0.8) }); break; }
      const r = K.rng(5); for (let t = C.typing[0]; t < C.typing[1]; t += 0.06 + r() * 0.07) k.play('tick', t, { gain: 0.35, f: 1800 + r() * 600, minor: true, pan: 0.3 });
      C.turns.forEach(([a, b]) => { k.play('rustle', a - 0.05, { gain: 0.35, dur: 0.3, minor: true }); k.play('flip', a + 0.05, { gain: 0.9, dur: (b - a) * 0.8 }); k.play('land', b - 0.06, { gain: 0.8 }); });
      for (let t = C.packets[0] + 0.3; t < C.packets[1] - 0.2; t += 0.8) k.play('tick', t, { gain: 0.4, f: 'E6', pan: 0.3, minor: true });
      k.play('snap', C.flash, { gain: 0.9 }); k.play('whoosh', C.flash + 0.05, { gain: 0.25, dur: 0.4, minor: true });
      k.play('pop', C.handle[1] - 0.05, { gain: 1, f: 300 }); k.play('chime', C.handle[1] + 0.05, { gain: 0.6, f: 'C7' });
      k.melody([[0.5, 'E5'], [0.95, 'G5'], [1.4, 'C6'], [1.85, 'B5'], [2.3, 'G5'], [2.9, 'A5']], { gain: 0.5, pan: -0.2 });
      k.melody([[5.4, 'F5'], [5.85, 'A5'], [6.3, 'C6'], [6.75, 'A5'], [7.2, 'G5']], { gain: 0.45, pan: -0.2 });
      k.melody([[9.6, 'E5'], [10.05, 'G5'], [12.0, 'C6'], [12.45, 'E6', 2.2]], { gain: 0.5, pan: -0.2 });
    },
  };
})();
