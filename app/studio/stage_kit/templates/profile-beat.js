/* Descent profile, BEAT TEMPLATE (owner, 2026-11-29: "I expect to see the trajectory of the flight going down from public
 * data"). The Paper Pop-Up world (wooden table, warm lamp, card), with a chart board standing on the table: the altitude
 * line draws itself reading by reading while a small plane rides it down; markers and tags pop up at the published points.
 * Data only (no AI writing): window.STAGE_CONTENT =
 *   { kicker: "FLYDUBAI FZ1073", title: "The dive", source: "Flightradar24 data via Hindustan Times",
 *     points: [ { alt: 34000, label: "DIVE BEGAN" }, { alt: 33225 }, { alt: 18925 }, ... , { alt: 2551, label: "TABUK" } ],
 *     spans:  [ { from: 1, to: 2, label: "-14,300 FT IN 37 S" } ],     // a bracket between two readings
 *     ymax: 36000, unit: "ft", duration: 8, width: 1920, height: 1080 }
 * The x axis is the order of the published readings (their times are not all published), and the board says so.
 */
(function () {
  window.STYLES = window.STYLES || {};
  const C = window.STAGE_CONTENT || {};
  const NAME = C.name || 'profile-beat';
  const PAL = { paper: '#f2e8d3', ink: '#2b2622', red: '#c23b2c', blue: '#3b6fb0', cream: '#f6efdf', grid: 'rgba(59,111,176,0.22)', cloth: '#5d2626', teal: '#2f6f73' };
  const SERIF = '"Fraunces", "Georgia", serif';
  const D = Math.max(4, Math.min(14, Number(C.duration) || 8));
  const W = Number(C.width) || 1920, H = Number(C.height) || 1080, PORTRAIT = H > W;
  const PTS = (C.points || []).filter((p) => Number.isFinite(Number(p.alt)));
  const YMAX = Number(C.ymax) || Math.ceil(Math.max(...PTS.map((p) => p.alt), 1000) / 5000) * 5000;
  const UNIT = C.unit || 'ft';
  const fmt = (v) => Math.round(v).toLocaleString('en-US');

  window.STYLES[NAME] = {
    name: 'Descent profile beat', duration: D, width: W, height: H, fps: 30, samples: 32, shutter: 0.5,
    fonts: [`900 120px ${SERIF}`, `600 60px ${SERIF}`, `800 54px ${SERIF}`],
    finish: { exposure: 1.05, vignette: 0.5, grain: 0.03, contrast: 1.06, sat: 0.95, lift: [0.025, 0.015, 0.005], gain: [1.04, 1.0, 0.93] },

    build(S) {
      const T = S.THREE, scene = S.scene;
      scene.background = new T.Color('#0c0907'); scene.fog = new T.Fog('#0c0907', 4, 9);
      const wood = K.canvas(1024, 1024, (g, w, h) => { const r = K.rng(7); const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#5a3a22'); grd.addColorStop(1, '#4a2f1c'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) { const y = r() * h, a = 0.04 + r() * 0.1, dark = r() < 0.6; g.strokeStyle = dark ? `rgba(30,16,8,${a})` : `rgba(150,100,60,${a})`; g.lineWidth = 0.5 + r() * 2.5;
          g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 8 + Math.sin(x * 0.02 + i * 3) * 2); g.stroke(); } });
      wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2.5, 2.5);
      const table = new T.Mesh(new T.PlaneGeometry(14, 14), new T.MeshStandardMaterial({ map: wood, roughness: 0.55 })); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

      // the board: a big card standing on the table, its plot printed on it
      const BW = PORTRAIT ? 1.0 : 1.7, BH = PORTRAIT ? 1.45 : 0.98;
      const PL = { x0: -BW / 2 + (PORTRAIT ? 0.16 : 0.2), x1: BW / 2 - 0.08, y0: PORTRAIT ? 0.3 : 0.16, y1: BH - (PORTRAIT ? 0.42 : 0.3) };
      const X = (i) => K.lerp(PL.x0, PL.x1, PTS.length > 1 ? i / (PTS.length - 1) : 0.5);
      const Y = (alt) => K.lerp(PL.y0, PL.y1, Math.max(0, Math.min(1, alt / YMAX)));
      const text = (g, info, str, x, y, size, color, weight = 700, align = 'left', maxW = 0) => { g.save(); g.translate(x, y); g.scale(1 / info.px, -1 / info.px);
        let px = Math.round(size * info.px); g.font = `${weight} ${px}px ${SERIF}`;
        while (maxW && g.measureText(str).width > maxW * info.px && px > 8) { px -= 2; g.font = `${weight} ${px}px ${SERIF}`; }   // fit the board
        g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, 0, 0); g.restore(); };
      const shape = (() => { const s = new T.Shape(), r = 0.03; s.moveTo(-BW / 2 + r, 0); s.lineTo(BW / 2 - r, 0); s.quadraticCurveTo(BW / 2, 0, BW / 2, r); s.lineTo(BW / 2, BH - r); s.quadraticCurveTo(BW / 2, BH, BW / 2 - r, BH);
        s.lineTo(-BW / 2 + r, BH); s.quadraticCurveTo(-BW / 2, BH, -BW / 2, BH - r); s.lineTo(-BW / 2, r); s.quadraticCurveTo(-BW / 2, 0, -BW / 2 + r, 0); return s; })();
      const board = K.card(shape, { color: PAL.paper, px: 1400, depth: 0.012, print: (g, info) => {
        const r = K.rng(3); for (let i = 0; i < 2600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,90,50,0.05)' : 'rgba(255,255,255,0.08)'; g.fillRect(-BW / 2 + r() * BW, r() * BH, 0.002, 0.002); }
        // title block
        const ts = PORTRAIT ? 0.07 : 0.062;
        text(g, info, String(C.kicker || '').toUpperCase(), -BW / 2 + 0.06, BH - 0.07, ts * 0.55, PAL.red, 800, 'left', BW - 0.12);
        text(g, info, String(C.title || ''), -BW / 2 + 0.055, BH - 0.07 - ts * 1.1, ts * 1.35, PAL.ink, 900, 'left', BW - 0.12);
        // grid and axis
        g.strokeStyle = PAL.grid; g.lineWidth = 0.003;
        const step = YMAX > 20000 ? 10000 : 5000;
        for (let v = 0; v <= YMAX; v += step) { const y = Y(v); g.beginPath(); g.moveTo(PL.x0, y); g.lineTo(PL.x1, y); g.stroke();
          text(g, info, `${fmt(v)}`, PL.x0 - 0.018, y, PORTRAIT ? 0.03 : 0.026, '#5a4d40', 600, 'right'); }
        text(g, info, `ALTITUDE (${UNIT.toUpperCase()})`, PL.x0 - 0.01, PL.y1 + 0.045, PORTRAIT ? 0.026 : 0.022, '#5a4d40', 800, 'left');
        g.strokeStyle = PAL.ink; g.lineWidth = 0.005; g.beginPath(); g.moveTo(PL.x0, PL.y1 + 0.01); g.lineTo(PL.x0, PL.y0); g.lineTo(PL.x1, PL.y0); g.stroke();
        text(g, info, 'PUBLISHED READINGS, IN ORDER →', PL.x1, PL.y0 - 0.04, PORTRAIT ? 0.024 : 0.02, '#5a4d40', 700, 'right');
        if (C.source) text(g, info, `Source: ${C.source}`, -BW / 2 + 0.06, 0.045, PORTRAIT ? 0.022 : 0.019, '#6b5d4f', 500, 'left');
      } });
      const BZ = PORTRAIT ? -0.05 : -0.1;
      board.position.set(0, 0, BZ); scene.add(board);
      const FZ = BZ + 0.012;   // in front of the board's face

      // the line: one thin strip per segment, revealed over the draw window
      const lineMat = new T.MeshStandardMaterial({ color: PAL.red, roughness: 0.6 });
      const segs = [];
      for (let i = 0; i < PTS.length - 1; i++) {
        const a = new T.Vector2(X(i), Y(PTS[i].alt)), b = new T.Vector2(X(i + 1), Y(PTS[i + 1].alt)), len = a.distanceTo(b);
        const m = new T.Mesh(new T.BoxGeometry(1, PORTRAIT ? 0.012 : 0.01, 0.006), lineMat); m.castShadow = true;
        const pv = new T.Group(); pv.position.set(a.x, a.y, FZ + 0.004); pv.rotation.z = Math.atan2(b.y - a.y, b.x - a.x); m.position.x = 0.5; pv.add(m); scene.add(pv);
        segs.push({ pv, len, m });
      }
      const dots = PTS.map((p, i) => { const d = new T.Mesh(new T.CylinderGeometry(PORTRAIT ? 0.016 : 0.013, PORTRAIT ? 0.016 : 0.013, 0.008, 32), new T.MeshStandardMaterial({ color: p.label ? PAL.red : PAL.ink, roughness: 0.5 }));
        d.rotation.x = Math.PI / 2; d.position.set(X(i), Y(p.alt), FZ + 0.006); scene.add(d); return d; });

      // tags: a small card that pops out of the board at a labelled reading
      const tagCard = (str, w, h, color, fg) => K.card((() => { const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath(); return s; })(),
        { color, depth: 0.004, print: (g, info) => { g.save(); g.translate(0, h / 2); g.scale(1 / info.px, -1 / info.px); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
          let s = Math.round(h * 0.55 * info.px); do { g.font = `800 ${s}px ${SERIF}`; s -= 2; } while (g.measureText(str).width > w * 0.9 * info.px && s > 8); g.fillText(str, 0, 0); g.restore(); } });
      const TS = PORTRAIT ? 1.25 : 1;
      const tags = [];
      PTS.forEach((p, i) => { if (!p.label) return; const str = `${p.label} · ${fmt(p.alt)} ${UNIT.toUpperCase()}`;
        const w = Math.min(0.5, 0.022 * str.length * TS + 0.04), h = 0.055 * TS, c = tagCard(str, w, h, PAL.ink, PAL.cream);
        const above = i === 0 || i === PTS.length - 1 || p.alt > YMAX * 0.5, dx = i === PTS.length - 1 ? -w / 2 - 0.02 : (i === 0 ? w / 2 - 0.02 : 0);
        const pv = new T.Group(); pv.position.set(K.clamp(X(i) + dx, -BW / 2 + w / 2 + 0.02, BW / 2 - w / 2 - 0.02), Y(p.alt) + (above ? 0.045 : -0.045 - h), FZ + 0.01); pv.add(c); scene.add(pv);
        tags.push({ pv, i }); });
      (C.spans || []).forEach((sp) => { const a = PTS[sp.from], b = PTS[sp.to]; if (!a || !b) return;
        const str = String(sp.label || ''), w = Math.min(0.62, 0.021 * str.length * TS + 0.05), h = 0.06 * TS, c = tagCard(str, w, h, PAL.red, PAL.cream);
        const mx = (X(sp.from) + X(sp.to)) / 2, my = (Y(a.alt) + Y(b.alt)) / 2;
        const pv = new T.Group(); pv.position.set(K.clamp(mx + w / 2 + 0.04, -BW / 2 + w / 2 + 0.02, BW / 2 - w / 2 - 0.02), my - h / 2, FZ + 0.012); pv.add(c); scene.add(pv);
        tags.push({ pv, i: sp.to, span: true }); });

      // the plane rides the line
      const plane = K.card((() => { const s = new T.Shape(), k = PORTRAIT ? 0.05 : 0.042; const p = [[-k, -k * 0.12], [k * 0.8, -k * 0.12], [k, 0], [k * 0.8, k * 0.12], [-k, k * 0.12]];
        p.forEach(([x, y], j) => (j ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath();
        const w1 = new T.Shape(); [[-k * 0.1, 0], [k * 0.2, 0], [-k * 0.25, k * 0.75], [-k * 0.45, k * 0.75]].forEach(([x, y], j) => (j ? w1.lineTo(x, y) : w1.moveTo(x, y))); w1.closePath();
        const w2 = new T.Shape(); [[-k * 0.1, 0], [k * 0.2, 0], [-k * 0.25, -k * 0.75], [-k * 0.45, -k * 0.75]].forEach(([x, y], j) => (j ? w2.lineTo(x, y) : w2.moveTo(x, y))); w2.closePath();
        const tl = new T.Shape(); [[-k, 0], [-k * 0.75, 0], [-k, k * 0.45]].forEach(([x, y], j) => (j ? tl.lineTo(x, y) : tl.moveTo(x, y))); tl.closePath(); return [s, w1, w2, tl]; })(), { color: PAL.blue, depth: 0.006 });
      const planePv = new T.Group(); planePv.add(plane); scene.add(planePv);

      const key = new T.SpotLight('#ffc485', 70, 0, 0.7, 0.7, 2); key.position.set(-1.6, 2.8, 1.8); key.target.position.set(0, 0.5, BZ); scene.add(key, key.target);
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; S.softLight(key, 0.25);
      scene.add(new T.HemisphereLight('#ffe0bf', '#24160c', 0.55));
      const fill = new T.DirectionalLight('#fff1e0', 0.35); fill.position.set(0.5, 1.2, 3); scene.add(fill);

      // timing: the board is there from frame one; the line draws over the middle of the beat; the last second holds
      const DRAW = [0.6, Math.max(1.6, D - 1.4)], total = segs.reduce((s, q) => s + q.len, 0) || 1;
      const cum = []; segs.reduce((s, q) => { cum.push(s); return s + q.len; }, 0);
      const tagAt = (i) => DRAW[0] + (DRAW[1] - DRAW[0]) * ((cum[i - 1] ?? 0) + (i > 0 ? segs[i - 1].len : 0)) / total;
      this._t = { tags, tagAt, DRAW };

      return function update(t) {
        const u = K.clamp((t - DRAW[0]) / (DRAW[1] - DRAW[0])), dist = u * total;
        let head = new T.Vector2(X(0), Y(PTS[0] ? PTS[0].alt : 0)), ang = 0;
        segs.forEach((q, i) => { const f = K.clamp((dist - cum[i]) / q.len); q.pv.visible = f > 0.001; q.m.scale.x = Math.max(0.001, f) * q.len; q.m.position.x = Math.max(0.001, f) * q.len / 2;
          if (f > 0 && f <= 1 && dist >= cum[i]) { head = new T.Vector2(X(i), Y(PTS[i].alt)).lerp(new T.Vector2(X(i + 1), Y(PTS[i + 1].alt)), f); ang = q.pv.rotation.z; } });
        planePv.position.set(head.x, head.y + 0.01, FZ + 0.03); planePv.rotation.z = ang;
        dots.forEach((d, i) => { const k = K.back(K.seg(t, tagAt(i) - 0.05, tagAt(i) + 0.25), 1.6); d.scale.setScalar(Math.max(0.001, k)); });
        tags.forEach((g) => { const k = K.back(K.seg(t, tagAt(g.i) + (g.span ? 0.05 : 0.1), tagAt(g.i) + 0.5), 1.4); g.pv.scale.setScalar(Math.max(0.001, k)); g.pv.visible = k > 0.002; });
        const push = K.smooth(K.seg(t, 0, D)), drift = Math.sin(t * 0.4) * 0.015;
        if (PORTRAIT) { S.cam.pos.set(drift, K.lerp(1.0, 0.97, push), K.lerp(2.95, 2.8, push)); S.cam.target.set(0, 0.72, BZ); S.cam.fov = 40; }
        else { S.cam.pos.set(drift, K.lerp(0.82, 0.78, push), K.lerp(2.05, 1.92, push)); S.cam.target.set(0, 0.5, BZ); S.cam.fov = 34; }
        S.cam.focus = new T.Vector3(0, PORTRAIT ? 0.72 : 0.5, BZ); S.cam.aperture = 0.004;
      };
    },

    sound(k) {
      const tm = this._t; k.bed('room', 0, D, { gain: 1 }); k.bed('hum', 0, D, { gain: 1 });
      if (tm) { k.play('whoosh', tm.DRAW[0], { gain: 0.35, dur: tm.DRAW[1] - tm.DRAW[0], minor: true }); tm.tags.forEach((g) => k.play('pop', tm.tagAt(g.i) + 0.4, { gain: 0.7, f: g.span ? 220 : 300 })); }
      k.play('chime', Math.max(0.5, D - 1.0), { gain: 0.45, f: 'C7' });
    },
  };
  const K = window.K;
})();
