/* Paper Pop-Up - our own style.
 * A pop-up book open on a wooden table under a warm lamp. Each spread is flat die-cut card,
 * printed in a few flat colours, hinged on the page and snapping upright as the spread opens;
 * every cut edge shows the pale card core. Pages turn with a soft curl. No hard cuts.
 *
 * Sample story: "From bean to cup" in three spreads.
 */
(function () {
  window.STYLES = window.STYLES || {};

  // ================================================================ CONTENT
  const C = {
    kicker: 'FROM BEAN TO CUP',
    spreads: [
      { num: '1', title: ['The cherry', 'ripens'], line: 'Green to red on the branch.' },
      { num: '2', title: ['The', 'roast'], line: 'Heat turns green beans brown.' },
      { num: '3', title: ['Your', 'cup'], line: 'Ground, brewed, poured.' },
    ],
    // timeline (seconds)
    open: [0.15, 1.1],          // spread 1 rises
    turns: [[3.5, 4.8], [7.1, 8.4]],
    ripen: [1.3, 3.1],
    duration: 10.8,
  };
  const PAL = {
    paper: '#f2e8d3', ink: '#2b2622', red: '#c23b2c', green: '#5f8f3a', dgreen: '#3e6a2c', lgreen: '#9cc35a',
    sky: '#bfdbe6', sun: '#f3c13a', orange: '#e0782f', teal: '#2f6f73', brick: '#a5442f', cream: '#f6efdf',
    blue: '#3b6fb0', brown: '#7a4a2a', burlap: '#c9a46a', cloth: '#5d2626',
  };
  const SERIF = '"Fraunces", "Georgia", serif';

  // ================================================================ STYLE
  window.STYLES['paper-popup'] = {
    name: 'Paper Pop-Up',
    duration: C.duration, fps: 30, samples: 32, shutter: 0.5,
    fonts: [`900 120px ${SERIF}`, `600 60px ${SERIF}`, `italic 400 40px ${SERIF}`],
    finish: { exposure: 1.05, vignette: 0.55, grain: 0.03, contrast: 1.06, sat: 0.95, lift: [0.025, 0.015, 0.005], gain: [1.04, 1.0, 0.93] },

    build(S) {
      const T = S.THREE, K = S.K, scene = S.scene;
      const PW = 1.0, PD = 1.3, Y0 = 0.062;       // page width, page depth, page surface height
      scene.background = new T.Color('#0c0907');
      scene.fog = new T.Fog('#0c0907', 3.2, 7.5);

      // ------------------------------------------------ table
      const wood = K.canvas(1024, 1024, (g, w, h) => {
        const r = K.rng(7);
        const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#5a3a22'); grd.addColorStop(1, '#4a2f1c');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
          const y = r() * h, a = 0.04 + r() * 0.1, dark = r() < 0.6;
          g.strokeStyle = dark ? `rgba(30,16,8,${a})` : `rgba(150,100,60,${a})`; g.lineWidth = 0.5 + r() * 2.5;
          g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 8 + Math.sin(x * 0.02 + i * 3) * 2); g.stroke();
        }
        for (let p = 0; p < 4; p++) { g.fillStyle = 'rgba(20,10,5,0.12)'; g.fillRect(0, (p * h) / 4, w, 2); }   // plank seams
      });
      wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2.5, 2.5);
      const table = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshStandardMaterial({ map: wood, roughness: 0.55 }));
      table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

      // ------------------------------------------------ book body
      const cloth = new T.MeshStandardMaterial({ color: PAL.cloth, roughness: 0.9 });
      const block = new T.MeshStandardMaterial({ color: '#e8dcc2', roughness: 0.95 });
      for (const s of [-1, 1]) {
        const cover = new T.Mesh(new T.BoxGeometry(PW + 0.05, 0.014, PD + 0.07), cloth);
        cover.position.set(s * (PW + 0.05) / 2, 0.007, 0); cover.castShadow = cover.receiveShadow = true; scene.add(cover);
        const pages = new T.Mesh(new T.BoxGeometry(PW - 0.01, Y0 - 0.016, PD), block);
        pages.position.set(s * (PW / 2 + 0.005), 0.014 + (Y0 - 0.016) / 2, 0); pages.castShadow = pages.receiveShadow = true; scene.add(pages);
      }

      // ------------------------------------------------ page prints
      const PX = 1024, PY = Math.round(1024 * PD / PW);
      const paper = (g, w, h, spineRight, seed) => {
        g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h);
        const r = K.rng(seed);
        for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,90,50,0.05)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
        const gx = spineRight ? w : 0, gr = g.createLinearGradient(gx, 0, spineRight ? w - 160 : 160, 0);
        gr.addColorStop(0, 'rgba(70,45,20,0.35)'); gr.addColorStop(1, 'rgba(70,45,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      };
      const caption = (g, w, h, sp) => {                       // left pages: big printed caption, near half
        const x = 150;
        g.fillStyle = PAL.red; g.font = `800 54px ${SERIF}`; g.fillText(C.kicker, x, h * 0.40);
        g.fillStyle = PAL.ink; g.font = `900 300px ${SERIF}`; g.fillText(sp.num, x - 10, h * 0.64);
        g.font = `900 128px ${SERIF}`; g.fillText(sp.title[0], x + 215, h * 0.54); g.fillText(sp.title[1], x + 215, h * 0.635);
        g.fillStyle = '#3f352d'; g.font = `600 64px ${SERIF}`; g.fillText(sp.line, x, h * 0.75);
        g.strokeStyle = PAL.red; g.lineWidth = 8; g.beginPath(); g.moveTo(x, h * 0.79); g.lineTo(x + 220, h * 0.79); g.stroke();
      };
      const mirror = (draw) => (g, w, h) => { g.translate(w, 0); g.scale(-1, 1); draw(g, w, h); };
      const leftPage = (i) => (g, w, h) => { paper(g, w, h, true, 11 + i); caption(g, w, h, C.spreads[i]); };
      const rightPage = [
        (g, w, h) => { paper(g, w, h, false, 21);                                       // field rows
          g.fillStyle = '#a9c98a'; g.fillRect(0, h * 0.05, w, h * 0.9);
          g.strokeStyle = PAL.lgreen; g.lineWidth = 18;
          for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(40, h * (0.12 + i * 0.1)); g.lineTo(w - 40, h * (0.12 + i * 0.1)); g.stroke(); } },
        (g, w, h) => { paper(g, w, h, false, 22);                                       // tiled floor
          for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) { g.fillStyle = (i + j) % 2 ? '#c8714a' : '#e0a37a'; g.fillRect(40 + i * (w - 80) / 8, h * 0.05 + j * h * 0.09, (w - 80) / 8 - 6, h * 0.09 - 6); } },
        (g, w, h) => { paper(g, w, h, false, 23);                                       // gingham cloth
          g.fillStyle = '#e9eef6'; g.fillRect(30, h * 0.05, w - 60, h * 0.9);
          g.fillStyle = 'rgba(59,111,176,0.35)';
          for (let i = 0; i < 12; i++) { g.fillRect(30 + i * (w - 60) / 12, h * 0.05, (w - 60) / 24, h * 0.9); g.fillRect(30, h * 0.05 + i * h * 0.075, w - 60, h * 0.0375); } },
      ];
      const pageMat = (draw, side) => new T.MeshStandardMaterial({ map: K.canvas(PX, PY, draw), roughness: 0.92, side, shadowSide: T.DoubleSide });
      const flatPage = (draw, x) => {
        const m = new T.Mesh(new T.PlaneGeometry(PW, PD), pageMat(draw, T.FrontSide));
        m.rotation.x = -Math.PI / 2; m.position.set(x, Y0, 0); m.receiveShadow = true; scene.add(m); return m;
      };
      flatPage(leftPage(0), -PW / 2);
      flatPage(rightPage[2], PW / 2);

      // ------------------------------------------------ turning leaves (front = right page of spread i, back = left page of spread i+1)
      const SEG = 40;
      const leaves = [0, 1].map((i) => {
        const geo = new T.PlaneGeometry(PW, PD, SEG, 1); geo.rotateX(-Math.PI / 2); geo.translate(PW / 2, 0, 0);
        const u = []; const p = geo.attributes.position; for (let v = 0; v < p.count; v++) u.push(p.getX(v) / PW);
        const front = new T.Mesh(geo, pageMat(rightPage[i], T.FrontSide));
        const back = new T.Mesh(geo, pageMat(mirror(leftPage(i + 1)), T.BackSide));
        front.castShadow = true; front.receiveShadow = back.receiveShadow = true;
        const holder = new T.Group(); holder.add(front, back); scene.add(holder);
        const pivot = new T.Group(); scene.add(pivot);
        const fg = new T.Group(); pivot.add(fg);                 // pieces on the front (x > 0)
        const bg = new T.Group(); bg.rotation.z = Math.PI; pivot.add(bg);   // pieces on the back (x < 0)
        return { geo, u, holder, pivot, fg, bg };
      });
      const baseL = new T.Group(); baseL.position.y = Y0; scene.add(baseL);
      const baseR = new T.Group(); baseR.position.y = Y0; scene.add(baseR);
      const E = 0.0028;
      function setLeaf(L, i, p) {
        const th = Math.PI * p, beta = -0.85 * Math.sin(th);
        const yoff = K.lerp((2 - i) * E, (i + 1) * E, p) + Math.sin(th) * 0.004;
        L.holder.position.y = Y0 + yoff;
        const pos = L.geo.attributes.position, xs = [0], ys = [0];
        for (let j = 1; j <= SEG; j++) { const a = th + beta * ((j - 0.5) / SEG); xs.push(xs[j - 1] + Math.cos(a) * PW / SEG); ys.push(ys[j - 1] + Math.sin(a) * PW / SEG); }
        for (let v = 0; v < pos.count; v++) { const j = Math.round(L.u[v] * SEG); pos.setX(v, xs[j]); pos.setY(v, ys[j]); }
        pos.needsUpdate = true; L.geo.computeVertexNormals(); L.geo.computeBoundingSphere();
        L.pivot.position.set(0, Y0 + yoff, 0); L.pivot.rotation.z = th + beta * 0.25;
      }

      // ------------------------------------------------ shapes
      const rrect = (x0, y0, x1, y1, r) => { const s = new T.Shape(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
      const poly = (pts) => { const s = new T.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
      const disc = (cx, cy, r) => { const s = new T.Shape(); s.absarc(cx, cy, r, 0, Math.PI * 2, false); return s; };
      const wavyTop = (w, h, waves, amp, seed) => { const r = K.rng(seed), ph = r() * 6, pts = [[-w / 2, 0], [w / 2, 0]];
        for (let i = 0; i <= 48; i++) { const x = w / 2 - (i / 48) * w; pts.push([x, h - amp + amp * Math.sin((i / 48) * Math.PI * waves + ph) * (0.6 + 0.4 * Math.sin(i * 0.7))]); } return poly(pts); };
      const blob = (cx, cy, R, bumps, amp, seed) => { const r = K.rng(seed), ph = r() * 6, pts = [];
        for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; const rr = R * (1 + amp * Math.sin(a * bumps + ph) + amp * 0.4 * Math.sin(a * (bumps * 2 + 1))); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.85]); } return poly(pts); };
      const label = (g, info, str, x, y, size, color, weight = 700, align = 'center') => {
        g.save(); g.translate(x, y); g.scale(1 / info.px, -1 / info.px);
        g.fillStyle = color; g.font = `${weight} ${Math.round(size * info.px)}px ${SERIF}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, 0, 0); g.restore();
      };
      const dots = (g, seed, n, x0, y0, x1, y1, r0, r1, color) => { const r = K.rng(seed); g.fillStyle = color; for (let i = 0; i < n; i++) { g.beginPath(); g.arc(K.lerp(x0, x1, r()), K.lerp(y0, y1, r()), K.lerp(r0, r1, r()), 0, Math.PI * 2); g.fill(); } };

      // ------------------------------------------------ pop-up pieces
      const pieces = [];   // { pivot, page: 's0L'.., delay, x }
      function stand(parent, page, card, x, z, delay = 0) {
        const pv = new T.Group(); pv.position.set(x, 0.0015, z); pv.add(card); parent.add(pv);
        pieces.push({ pv, page, delay, x, size: card.userData.h }); return card;
      }

      // spread 1, right (leaf 0 front): field, sun, shrub with ripening cherries, basket
      const L0 = leaves[0], L1 = leaves[1];
      stand(L0.fg, 's0R', K.card(wavyTop(0.86, 0.36, 3, 0.05, 3), { color: PAL.green, print: (g, i) => {
        g.fillStyle = PAL.dgreen; g.fillRect(-0.5, 0, 1, 0.12);
        dots(g, 4, 90, -0.42, 0.02, 0.42, 0.28, 0.008, 0.016, PAL.lgreen); } }), 0.5, -0.46, 0.0);
      stand(L0.fg, 's0R', K.card([disc(0, 0.47, 0.085), rrect(-0.008, 0, 0.008, 0.4, 0.004)], { color: PAL.sun, print: (g) => {
        g.strokeStyle = PAL.orange; g.lineWidth = 0.012; for (let a = 0; a < 12; a++) { g.beginPath(); g.moveTo(Math.cos(a * 0.52) * 0.04, 0.47 + Math.sin(a * 0.52) * 0.04); g.lineTo(Math.cos(a * 0.52) * 0.075, 0.47 + Math.sin(a * 0.52) * 0.075); g.stroke(); } } }), 0.8, -0.55, 0.05);
      const shrub = stand(L0.fg, 's0R', K.card([blob(0, 0.3, 0.17, 6, 0.08, 9), rrect(-0.022, 0, 0.022, 0.16, 0.005)], { color: PAL.dgreen, print: (g) => {
        g.fillStyle = PAL.brown; g.fillRect(-0.03, 0, 0.06, 0.16);
        const r = K.rng(5); for (let i = 0; i < 40; i++) { const x = (r() - 0.5) * 0.3, y = 0.18 + r() * 0.24, a = r() * 3; g.fillStyle = r() < 0.5 ? PAL.green : PAL.lgreen; g.beginPath(); g.ellipse(x, y, 0.028, 0.012, a, 0, Math.PI * 2); g.fill(); } } }), 0.42, -0.16, 0.12);
      const cherries = [];
      [[-0.09, 0.27], [-0.03, 0.36], [0.05, 0.29], [0.11, 0.37], [0.0, 0.22], [0.13, 0.24], [-0.12, 0.38]].forEach(([x, y], k) => {
        const ch = K.card(disc(0, 0, 0.022), { color: PAL.lgreen, depth: 0.004 }); ch.position.set(x, y, 0.006 + k * 0.0008); shrub.add(ch); cherries.push(ch); });
      stand(L0.fg, 's0R', K.card(rrect(-0.09, 0, 0.09, 0.12, 0.02), { color: PAL.burlap, print: (g, i) => {
        g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 0.006; for (let k = 0; k < 7; k++) { g.beginPath(); g.moveTo(-0.09, k * 0.018); g.lineTo(0.09, k * 0.018); g.stroke(); }
        dots(g, 8, 10, -0.07, 0.1, 0.07, 0.125, 0.012, 0.016, PAL.red); } }), 0.78, 0.2, 0.3);

      // spread 1, left (base page): a sprig behind the caption
      stand(baseL, 's0L', K.card([blob(0, 0.2, 0.1, 5, 0.1, 21), rrect(-0.01, 0, 0.01, 0.12, 0.004)], { color: PAL.green, print: (g) => {
        dots(g, 22, 4, -0.07, 0.15, 0.07, 0.25, 0.018, 0.022, PAL.red); } }), -0.72, -0.45, 0.2);

      // spread 2, right (leaf 1 front): brick wall, roaster with spinning drum, flames, sack
      stand(L1.fg, 's1R', K.card(rrect(-0.43, 0, 0.43, 0.48, 0.01), { color: PAL.brick, print: (g) => {
        g.strokeStyle = '#7d2f20'; g.lineWidth = 0.006;
        for (let row = 0; row < 12; row++) { const y = row * 0.04; g.beginPath(); g.moveTo(-0.43, y); g.lineTo(0.43, y); g.stroke();
          for (let c = -6; c < 7; c++) { const x = c * 0.08 + (row % 2) * 0.04; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 0.04); g.stroke(); } } } }), 0.5, -0.47, 0.0);
      const roaster = stand(L1.fg, 's1R', K.card([rrect(-0.2, 0.1, 0.2, 0.36, 0.05), poly([[-0.07, 0.35], [0.07, 0.35], [0.12, 0.47], [-0.12, 0.47]]), rrect(-0.18, 0, -0.15, 0.12, 0.005), rrect(0.15, 0, 0.18, 0.12, 0.005)],
        { color: PAL.teal, print: (g, i) => {
          g.fillStyle = '#245457'; g.fillRect(-0.2, 0.1, 0.4, 0.03);
          g.fillStyle = '#d8d2c0'; [[-0.17, 0.33], [0.17, 0.33], [-0.17, 0.14], [0.17, 0.14]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 0.008, 0, 7); g.fill(); });
          label(g, i, 'ROAST', 0, 0.41, 0.035, PAL.cream, 800); } }), 0.48, -0.17, 0.1);
      const drumPv = new T.Group(); drumPv.position.set(0, 0.23, 0.007); roaster.add(drumPv);
      const drum = K.card(disc(0, 0, 0.075), { color: '#3a2a1e', print: (g) => {
        g.fillStyle = '#c7b58f'; g.beginPath(); g.arc(0, 0, 0.075, 0, 7); g.fill(); g.fillStyle = '#2b1d14'; g.beginPath(); g.arc(0, 0, 0.062, 0, 7); g.fill();
        const r = K.rng(41); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 0.01 + r() * 0.045; g.fillStyle = r() < 0.5 ? '#8a5530' : '#a0683a'; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.011, 0.007, a, 0, 7); g.fill(); } } });
      drumPv.add(drum);   // the disc is centred on the pivot, so it spins in place
      const flames = stand(L1.fg, 's1R', K.card(poly([[-0.12, 0], [0.12, 0], [0.1, 0.05], [0.07, 0.03], [0.05, 0.09], [0.02, 0.04], [0, 0.11], [-0.02, 0.05], [-0.05, 0.09], [-0.07, 0.03], [-0.1, 0.06]]),
        { color: PAL.orange, print: (g) => { g.fillStyle = PAL.sun; g.beginPath(); g.moveTo(-0.08, 0); g.lineTo(0, 0.07); g.lineTo(0.08, 0); g.fill(); } }), 0.48, -0.08, 0.25);
      stand(L1.fg, 's1R', K.card(poly([[-0.08, 0], [0.08, 0], [0.09, 0.1], [0.05, 0.16], [-0.05, 0.16], [-0.09, 0.1]]), { color: PAL.burlap, print: (g, i) => {
        label(g, i, 'GREEN', 0, 0.075, 0.03, '#5a3d1e', 800); label(g, i, 'BEANS', 0, 0.04, 0.03, '#5a3d1e', 800); } }), 0.82, 0.18, 0.35);

      // spread 2, left (leaf 0 back): temperature dial with a moving needle
      const dial = stand(L0.bg, 's1L', K.card([disc(0, 0.22, 0.1), rrect(-0.012, 0, 0.012, 0.14, 0.004)], { color: PAL.cream, print: (g, i) => {
        g.strokeStyle = PAL.ink; g.lineWidth = 0.008; g.beginPath(); g.arc(0, 0.22, 0.092, 0, 7); g.stroke();
        for (let k = 0; k <= 8; k++) { const a = Math.PI * (1.15 - k * 0.1625); g.beginPath(); g.moveTo(Math.cos(a) * 0.07, 0.22 + Math.sin(a) * 0.07); g.lineTo(Math.cos(a) * 0.085, 0.22 + Math.sin(a) * 0.085); g.stroke(); }
        g.fillStyle = PAL.red; g.beginPath(); g.arc(0, 0.22, 0.075, -0.15, 0.55); g.lineTo(0, 0.22); g.fill();
        label(g, i, 'HEAT', 0, 0.165, 0.022, PAL.ink, 800); } }), -0.7, -0.45, 0.15);
      const needlePv = new T.Group(); needlePv.position.set(0, 0.22, 0.007); dial.add(needlePv);
      const needle = K.card(poly([[-0.005, 0], [0.005, 0], [0.002, 0.075], [-0.002, 0.075]]), { color: PAL.ink, depth: 0.003 }); needlePv.add(needle);

      // spread 3, right (base page): window, cup with steam, plant
      stand(baseR, 's2R', K.card([rrect(-0.33, 0.05, 0.33, 0.55, 0.02), rrect(-0.33, 0, -0.29, 0.06, 0.003), rrect(0.29, 0, 0.33, 0.06, 0.003)], { color: '#f4efe4', print: (g) => {
        const sk = g.createLinearGradient(0, 0.1, 0, 0.5); sk.addColorStop(0, '#f6d7a3'); sk.addColorStop(1, '#9cc7dd'); g.fillStyle = sk;
        [[-0.29, 0.31], [0.01, 0.31], [-0.29, 0.09], [0.01, 0.09]].forEach(([x, y]) => g.fillRect(x, y, 0.28, 0.2));
        g.fillStyle = PAL.sun; g.beginPath(); g.arc(0.18, 0.2, 0.045, 0, 7); g.fill();
        g.fillStyle = PAL.red; g.fillRect(-0.33, 0.05, 0.07, 0.5); g.fillRect(0.26, 0.05, 0.07, 0.5); } }), 0.5, -0.47, 0.0);
      const cupShape = poly([[-0.1, 0.02], [0.1, 0.02], [0.13, 0.2], [-0.13, 0.2]]);
      const handle = new T.Shape(); handle.absarc(0.14, 0.12, 0.05, 0, Math.PI * 2, false);
      const hole = new T.Path(); hole.absarc(0.14, 0.12, 0.028, 0, Math.PI * 2, true); handle.holes.push(hole);
      const cup = stand(baseR, 's2R', K.card([cupShape, handle, rrect(-0.17, 0, 0.17, 0.025, 0.012)], { color: PAL.cream, print: (g, i) => {
        g.fillStyle = PAL.blue; g.fillRect(-0.15, 0.11, 0.3, 0.035); g.fillStyle = '#d9d1bd'; g.fillRect(-0.17, 0, 0.34, 0.025);
        g.fillStyle = '#4a2c18'; g.fillRect(-0.125, 0.185, 0.25, 0.015); } }), 0.45, -0.12, 0.12);
      const steam = [];
      [-0.05, 0.02, 0.08].forEach((x, k) => {
        const pts = []; for (let j = 0; j <= 30; j++) { const y = j / 30; pts.push([x + Math.sin(y * 6 + k) * 0.02 - 0.006, 0.22 + y * 0.2]); }
        for (let j = 30; j >= 0; j--) { const y = j / 30; pts.push([x + Math.sin(y * 6 + k) * 0.02 + 0.006, 0.22 + y * 0.2]); }
        const s = K.card(poly(pts), { color: '#fbf7ee', depth: 0.003 }); s.position.z = 0.004 + k * 0.001; cup.add(s); steam.push(s); });
      stand(baseR, 's2R', K.card([blob(0, 0.16, 0.07, 4, 0.18, 51), poly([[-0.05, 0], [0.05, 0], [0.06, 0.08], [-0.06, 0.08]])], { color: PAL.green, print: (g) => {
        g.fillStyle = PAL.orange; g.beginPath(); g.moveTo(-0.05, 0); g.lineTo(0.05, 0); g.lineTo(0.06, 0.08); g.lineTo(-0.06, 0.08); g.fill(); } }), 0.84, 0.2, 0.3);

      // spread 3, left (leaf 1 back): a moka pot
      stand(L1.bg, 's2L', K.card([poly([[-0.06, 0], [0.06, 0], [0.045, 0.12], [0.07, 0.25], [-0.07, 0.25], [-0.045, 0.12]]), poly([[-0.03, 0.25], [0.03, 0.25], [0.0, 0.29]]), rrect(0.07, 0.15, 0.11, 0.23, 0.01)],
        { color: '#b9bfc4', print: (g) => { g.fillStyle = '#8c949b'; g.fillRect(-0.06, 0.11, 0.12, 0.02); g.fillStyle = PAL.ink; g.fillRect(0.075, 0.155, 0.03, 0.07); } }), -0.68, -0.45, 0.15);

      // ------------------------------------------------ lights
      const key = new T.SpotLight('#ffc485', 62, 0, 0.62, 0.7, 2);
      key.position.set(-1.45, 2.7, 1.05); key.target.position.set(0.1, 0, -0.1); scene.add(key, key.target);
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015;
      key.shadow.camera.near = 0.8; key.shadow.camera.far = 7;
      S.softLight(key, 0.28);
      scene.add(new T.HemisphereLight('#ffe0bf', '#24160c', 0.45));
      const rim = new T.DirectionalLight('#9db3ff', 0.5); rim.position.set(2.2, 1.6, -2.4); scene.add(rim);

      // ------------------------------------------------ timing helpers (pure functions of t)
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
      const rise = (pc, t) => K.seg(pageOpen[pc.page](t), pc.delay, pc.delay + 0.6);
      this._timing = { pieces, rise, P };

      const green = new T.Color(PAL.lgreen), red = new T.Color(PAL.red), tmp = new T.Color();

      return function update(t) {
        setLeaf(L0, 0, P(t, 0)); setLeaf(L1, 1, P(t, 1));
        for (const pc of pieces) {
          const u = rise(pc, t);
          pc.pv.visible = u > 0.002;
          pc.pv.rotation.x = -(Math.PI / 2) * (1 - K.back(u, 1.4));
        }
        const rp = K.smooth(K.seg(t, C.ripen[0], C.ripen[1]));
        cherries.forEach((ch, k) => { const u = K.clamp(rp * 1.4 - k * 0.06); ch.userData.face.color.copy(tmp.copy(green).lerp(red, u)); });
        drumPv.rotation.z = -t * 2.2;
        needlePv.rotation.z = K.lerp(1.0, -0.55, K.smooth(K.seg(t, 4.6, 6.6))) + Math.sin(t * 9) * 0.015;
        flames.scale.y = 1 + 0.12 * Math.sin(t * 13) + 0.06 * Math.sin(t * 29 + 1);
        steam.forEach((s, k) => { s.rotation.z = Math.sin(t * 1.6 + k * 1.7) * 0.06; s.position.y = Math.sin(t * 1.2 + k) * 0.006; });

        // camera: slow push towards the open spread, drifting with the story
        const drift = Math.sin(t * 0.45) * 0.04;
        const push = K.smooth(K.seg(t, 0, C.duration));
        S.cam.pos.set(0.06 + drift, K.lerp(1.72, 1.55, push), K.lerp(2.3, 2.08, push));
        S.cam.target.set(0.04 + drift * 0.4, 0.12, -0.02);
        S.cam.focus = new T.Vector3(0.0, 0.1, 0.05);
        S.cam.fov = 32; S.cam.aperture = 0.013;
      };
    },

    sound(k) {
      const tm = this._timing, D = C.duration;
      k.bed('room', 0, D, { gain: 1 }); k.bed('hum', 0, D, { gain: 1 });
      // a card snaps up when it reaches its full height
      if (tm) for (const pc of tm.pieces) {
        for (let t = 0; t < D; t += 1 / 120) if (tm.rise(pc, t) >= 0.999) { k.play('pop', t - 0.04, { gain: 0.5 + pc.size, f: 160 + 120 / (0.3 + pc.size), pan: K.clamp(pc.x * 0.8, -0.8, 0.8) }); break; }
      }
      C.turns.forEach(([a, b]) => {
        k.play('rustle', a - 0.05, { gain: 0.35, dur: 0.3, minor: true });
        k.play('flip', a + 0.05, { gain: 0.9, dur: (b - a) * 0.8 });
        k.play('land', b - 0.06, { gain: 0.8 });
      });
      const r = K.rng(77); for (let t = 5.0; t < 7.0; t += 0.07 + r() * 0.12) k.play('snap', t, { gain: 0.18 + r() * 0.1, minor: true, pan: 0.2 });
      k.melody([[0.5, 'E5'], [0.95, 'G5'], [1.4, 'C6'], [1.85, 'B5'], [2.3, 'G5'], [2.9, 'A5']], { gain: 0.55, pan: -0.2 });
      k.melody([[5.0, 'F5'], [5.45, 'A5'], [5.9, 'C6'], [6.35, 'A5'], [6.8, 'G5']], { gain: 0.5, pan: -0.2 });
      k.melody([[8.6, 'E5'], [9.05, 'G5'], [9.5, 'C6'], [9.95, 'E6', 2.2]], { gain: 0.55, pan: -0.2 });
      k.play('whoosh', 8.7, { gain: 0.25, dur: 0.9, minor: true });
      k.play('chime', 9.95, { gain: 0.6, f: 'C7' });
    },
  };
  const K = window.K;
})();
