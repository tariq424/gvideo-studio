/* Glass and Light, BEAT TEMPLATE (owner, 2026-11-29): the Glass and Light look (back-lit glassware on dark stone, liquids
 * that pour, layer, turn milky and clear, coloured light pools, one slow dolly), with timing and framing fixed here for
 * 16:9 and 9:16. A beat only supplies CONTENT (window.STAGE_CONTENT):
 *
 *   { kicker: "IMAGE GENERATION", title: "Noise becomes a picture", line: "The model cleans static step by step.",
 *     jar: { label: "MODEL" },
 *     pours: [ { label: "NOISE", color: "grey" }, { label: "PROMPT", color: "blue" } ],   // 1-2 bottles, poured in order
 *     mix: true,                                     // lid on, shaken: the layers turn milky
 *     result: { label: "IMAGE", color: "teal" },    // then it clears into this colour and the jar's label changes
 *     duration: 6, width: 1920, height: 1080 }
 * Every time is derived from the duration, so the beat always plays out and ends on the result.
 */
(function () {
  window.STYLES = window.STYLES || {};
  const C = window.STAGE_CONTENT || {};
  const NAME = C.name || 'glass-beat';
  const PALETTE = { amber: '#ffb52e', blue: '#4f9bff', teal: '#22e0b0', red: '#ff5a4f', green: '#6fe06a', violet: '#a87bff',
                    pink: '#ff7ac8', gold: '#ffd84a', cyan: '#8af3ff', grey: '#b9c2cc', milky: '#d8cbe6' };
  const col = (c, d) => PALETTE[c] || d;
  const SANS = '"Inter", "Segoe UI", sans-serif';
  const D = Math.max(3, Math.min(12, Number(C.duration) || 6));
  const W = Number(C.width) || 1920, H = Number(C.height) || 1080, PORTRAIT = H > W;
  const pours = (Array.isArray(C.pours) ? C.pours : []).slice(0, 2).map((p, i) => ({
    label: String(p.label || '').toUpperCase().slice(0, 12), color: col(p.color, i ? PALETTE.blue : PALETTE.amber) }));
  if (!pours.length) pours.push({ label: '', color: PALETTE.amber });
  const MIX = !!C.mix, RES = C.result && C.result.color ? { label: String(C.result.label || '').toUpperCase().slice(0, 12), color: col(C.result.color, PALETTE.teal) } : null;
  const JAR = String((C.jar && C.jar.label) || '').toUpperCase().slice(0, 12);

  // the timeline, from the duration: pours, then the shake, then the clearing; the last ~0.8 s holds
  const parts = pours.length + (MIX ? 1 : 0) + (RES ? 0.8 : 0), span = D - 0.5 - 0.8, unit = span / Math.max(1, parts);
  let at = 0.4; const seq = pours.map(() => { const s = { lift: [at, at + unit * 0.22], pour: [at + unit * 0.22, at + unit * 0.78], back: [at + unit * 0.78, at + unit * 0.98] }; at += unit; return s; });
  const lidT = MIX ? { down: [at, at + unit * 0.15], shake: [at + unit * 0.18, at + unit * 0.82], up: [at + unit * 0.85, at + unit * 0.98] } : null; if (MIX) at += unit;
  const clearT = RES ? [at, at + unit * 0.8] : null;

  window.STYLES[NAME] = {
    name: 'Glass and Light beat', duration: D, width: W, height: H, fps: 30, samples: 32, shutter: 0.5,
    fonts: [`700 80px ${SANS}`, `500 40px ${SANS}`, `800 30px ${SANS}`],
    finish: { exposure: 1.0, vignette: 0.5, grain: 0.022, contrast: 1.08, sat: 1.05, lift: [0.0, 0.004, 0.01], gain: [1.0, 1.0, 1.03] },

    overlay(g, t, w, h) {                               // the caption: lower left (portrait: lower third), large, on a soft shade
      const a = Math.min(K.seg(t, 0.15, 0.6), 1);
      if (a <= 0) return;
      const u = Math.min(w, h) / 1080, x = 70 * u + (PORTRAIT ? 20 : 40) * u, maxW = w - x * 2;
      const fitF = (txt, weight, size) => { let s = size; do { g.font = `${weight} ${Math.round(s)}px ${SANS}`; s -= 2; } while (g.measureText(txt).width > maxW && s > 18); return s + 2; };
      const title = String(C.title || ''), line = String(C.line || ''), kick = String(C.kicker || '').toUpperCase();
      const ts = fitF(title, 700, (PORTRAIT ? 104 : 84) * u), ls = fitF(line, 500, (PORTRAIT ? 52 : 42) * u);
      const yb = h - (PORTRAIT ? 260 : 100) * u;
      const grd = g.createLinearGradient(0, yb - ts * 3, 0, h); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, `rgba(0,0,0,${0.6 * a})`);
      g.fillStyle = grd; g.fillRect(0, yb - ts * 3, w, h - yb + ts * 3);
      g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 12; g.textBaseline = 'alphabetic';
      g.fillStyle = '#9fe9ff'; g.font = `800 ${Math.round(32 * u * (PORTRAIT ? 1.25 : 1))}px ${SANS}`; g.fillText(kick, x, yb - ts * 1.25 - 20 * u);
      g.fillStyle = '#ffffff'; g.font = `700 ${ts}px ${SANS}`; g.fillText(title, x - 4 * u, yb - ls * 0.9);
      g.fillStyle = 'rgba(255,255,255,0.88)'; g.font = `500 ${ls}px ${SANS}`; g.fillText(line, x, yb + ls * 0.4);
      g.globalAlpha = 1; g.shadowBlur = 0;
    },

    build(S) {
      const T = S.THREE, scene = S.scene, R = S.renderer;
      scene.background = new T.Color('#050608');
      const envScene = new T.Scene(); envScene.background = new T.Color('#020203');
      const glow = (w, h, x, y, z, ry, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; envScene.add(m); };
      glow(30, 2.2, 0, 0.6, -8, 0, '#fff3e0', 2.2); glow(2.2, 4, -5, 2, 1, Math.PI / 2, '#ffffff', 6); glow(2.2, 4, 5, 2, 1, -Math.PI / 2, '#ffffff', 5); glow(3, 1.5, 0, 4, 4, Math.PI, '#ffffff', 1.5);
      const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(envScene, 0.03).texture;
      const back = new T.Mesh(new T.PlaneGeometry(14, 6), new T.MeshBasicMaterial({ map: K.canvas(1024, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#010102'); gr.addColorStop(0.5, '#040508'); gr.addColorStop(0.585, '#2c3340'); gr.addColorStop(0.635, '#fff1dc'); gr.addColorStop(0.675, '#8d98aa'); gr.addColorStop(0.73, '#14171d'); gr.addColorStop(1, '#050608');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) { const x = w * (0.1 + i * 0.1) + (i % 2) * 20; g.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.25)'; g.fillRect(x, h * 0.45, 10 + (i % 3) * 8, h * 0.35); }
        const v = g.createRadialGradient(w / 2, h * 0.64, 10, w / 2, h * 0.64, w * 0.6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
      }) }));
      back.position.set(0, 1.2, -2.6); scene.add(back);
      const stone = K.canvas(1024, 1024, (g, w, h) => {
        g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h);
        const r = K.rng(3); for (let i = 0; i < 9000; i++) { const v = 12 + r() * 18; g.fillStyle = `rgba(${v},${v},${v + 3},${0.25 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
        for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(90,92,98,${0.04 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 160; y += (r() - 0.3) * 120; g.lineTo(x, y); } g.stroke(); }
      });
      stone.wrapS = stone.wrapT = T.RepeatWrapping; stone.repeat.set(3, 3);
      const table = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshStandardMaterial({ map: stone, roughness: 0.38, metalness: 0, envMapIntensity: 0.12 }));
      table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

      const glassShell = () => new T.MeshPhysicalMaterial({ color: '#000000', roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, specularIntensity: 1 });
      const glassSolid = () => new T.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: 0.06, ior: 1.5, roughness: 0.02, envMapIntensity: 1.5, dispersion: 0.4 });
      const liquidMat = (c) => new T.MeshPhysicalMaterial({ color: new T.Color(c).lerp(new T.Color('#ffffff'), 0.55), transmission: 0.9, thickness: 0.35, ior: 1.34, attenuationColor: new T.Color(c), attenuationDistance: 0.4, roughness: 0.03, envMapIntensity: 1.2, specularIntensity: 1 });
      const steel = new T.MeshStandardMaterial({ color: '#b9bec4', metalness: 1, roughness: 0.32, envMapIntensity: 1.4 });
      const fit = (g, text, w, h, weight = 800) => { let s = h * 0.7; g.font = `${weight} ${Math.round(s)}px ${SANS}`; const m = g.measureText(text).width;
        if (m > w * 0.86) { s *= (w * 0.86) / m; g.font = `${weight} ${Math.round(s)}px ${SANS}`; } g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.55); };
      const print = (r, y, h, arc, draw, px = 512) => {
        const tex = K.canvas(Math.round(px * arc * r / h) || 64, px, (g, w, hh) => { g.clearRect(0, 0, w, hh); draw(g, w, hh); });
        const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 48, 1, true, -arc / 2, arc), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#ffffff' }));
        m.position.y = y + h / 2; return m; };
      const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
      function vessel({ r, h, neck = null, foot = 0.035, wall = 0.006 }) {
        const g = new T.Group(), outer = [], inner = [];
        if (!neck) { outer.push([r, foot], [r, h], [r + 0.004, h + 0.004]); inner.push([r - wall, h], [r - wall, foot + 0.002]); }
        else { const [nr, nh, sh] = neck;
          for (let k = 0; k <= 12; k++) { const u = k / 12, y = sh + (nh - 0.05 - sh) * u; outer.push([K.lerp(r, nr, K.smooth(u)), y]); }
          outer.unshift([r, foot]); outer.push([nr, nh], [nr + 0.006, nh + 0.004]);
          inner.push([nr - wall, nh]); for (let k = 12; k >= 0; k--) { const u = k / 12, y = sh + (nh - 0.05 - sh) * u; inner.push([K.lerp(r, nr, K.smooth(u)) - wall, y]); } inner.push([r - wall, foot + 0.002]); }
        const shell = new T.Mesh(lathe([...outer, ...inner]), glassShell()); shell.renderOrder = 2; g.add(shell);
        const ft = new T.Mesh(new T.CylinderGeometry(r, r * 0.98, foot, 96), glassSolid()); ft.position.y = foot / 2; g.add(ft);
        g.userData = { r, h, foot, inner: r - wall }; return g; }
      function liquid(r, c) {
        const g = new T.Group(), mat = liquidMat(c);
        const body = new T.Mesh(new T.CylinderGeometry(r, r, 1, 96, 1), mat); body.position.y = 0.5; g.add(body);
        const men = new T.Mesh(lathe([[r * 0.86, 0], [r * 0.95, 0.002], [r * 0.99, 0.006], [r, 0.012], [r, 0]], 96), mat); g.add(men);
        g.userData = { body, men, mat, set(h, y0 = 0) { g.position.y = y0; body.scale.y = Math.max(0.0005, h); body.position.y = h / 2; men.position.y = h; g.visible = h > 0.001; } };
        return g; }

      // the jar, centre stage, with its label (and the result's label, which takes over as it clears)
      const jar = vessel({ r: 0.2, h: 0.5, foot: 0.045 }); scene.add(jar);
      const JR = jar.userData.inner;
      jar.add(print(0.201, 0.08, 0.36, 1.2, (g, w, h) => { g.fillStyle = 'rgba(255,255,255,0.9)'; for (let k = 0; k <= 8; k++) { const y = h - (k / 8) * h * 0.96 - 4; g.fillRect(w * 0.08, y, k % 2 ? w * 0.05 : w * 0.1, 3); } }));
      const jarLabel = JAR ? print(0.201, 0.41, 0.075, 1.6, (g, w, h) => fit(g, JAR, w, h), 256) : null; if (jarLabel) jar.add(jarLabel);
      const resLabel = RES && RES.label ? print(0.202, 0.41, 0.075, 1.6, (g, w, h) => fit(g, RES.label, w, h), 256) : null; if (resLabel) { resLabel.material.opacity = 0; jar.add(resLabel); }
      const layers = pours.map((p) => { const L = liquid(JR - 0.001, p.color); jar.add(L); return L; });
      const lid = new T.Mesh(new T.CylinderGeometry(0.212, 0.212, 0.04, 96), steel); lid.castShadow = true; scene.add(lid);
      const knob = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 0.03, 48), steel); knob.position.y = 0.035; lid.add(knob);

      const mkBottle = (c, name) => { const b = vessel({ r: 0.085, h: 0.38, neck: [0.024, 0.4, 0.24], foot: 0.03 });
        const liq = liquid(0.078, c); b.add(liq); if (name) b.add(print(0.0855, 0.17, 0.06, 2.4, (g, w, h) => fit(g, name, w, h), 256));
        scene.add(b); b.userData.liq = liq; return b; };
      const bottles = pours.map((p) => mkBottle(p.color, p.label));
      const BX = PORTRAIT ? 0.4 : 0.62;
      const rests = pours.length === 1 ? [new T.Vector3(-BX, 0, 0.05)] : [new T.Vector3(-BX, 0, 0.05), new T.Vector3(BX, 0, 0.0)];
      const sides = pours.length === 1 ? [-1] : [-1, 1];

      const streamMat = liquidMat(pours[0].color);
      const stream = new T.Mesh(new T.CylinderGeometry(0.006, 0.0045, 1, 16, 8), streamMat); scene.add(stream);
      const rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 64), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; scene.add(m); return m; });

      const lamp = new T.SpotLight('#fff1dc', 90, 0, 0.75, 0.6, 2);
      lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02;
      scene.add(lamp, lamp.target); lamp.target.position.set(0, 0, 0.5); S.softLight(lamp, 0.25);
      scene.add(new T.HemisphereLight('#a8b8d0', '#050505', 0.07));
      const rimL = new T.DirectionalLight('#ffffff', 0.6); rimL.position.set(-3, 1.2, 0.4); scene.add(rimL);
      const rimR = new T.DirectionalLight('#ffffff', 0.5); rimR.position.set(3, 1.2, 0.2); scene.add(rimR);
      const front = new T.DirectionalLight('#fff4e6', 0.55); front.position.set(0.3, 1.0, 3); scene.add(front);
      const caustic = K.canvas(512, 512, (g, w, h) => {
        const rg = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(0.45, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(0, 0, w, h); const r = K.rng(11); g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 16; k++) { const rr = w * (0.12 + r() * 0.3), a0 = r() * 6.28, sp = 0.6 + r() * 1.4; g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.45})`; g.lineWidth = 1.5 + r() * 3;
          g.beginPath(); for (let s = 0; s <= 40; s++) { const a = a0 + (s / 40) * sp, wob = Math.sin(s * 0.7 + k) * w * 0.02; g.lineTo(w / 2 + Math.cos(a) * (rr + wob), h / 2 + Math.sin(a) * (rr + wob) * 0.8); } g.stroke(); } });
      const pool = () => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: caustic, color: '#ffffff', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.002; scene.add(m); return m; };
      const jarPool = pool(), bottlePools = bottles.map(() => pool());
      const lampXZ = new T.Vector2();
      function placePool(p, obj, radius, strength, c) {
        const o = new T.Vector2(obj.position.x, obj.position.z), dir = o.clone().sub(lampXZ).normalize(), cc = o.clone().add(dir.clone().multiplyScalar(radius + 0.22));
        p.position.x = cc.x; p.position.z = cc.y; p.rotation.z = -Math.atan2(dir.y, dir.x) + Math.PI / 2; p.scale.set(radius * 3.2, radius * 4.6, 1);
        p.material.color.set(c).multiplyScalar(strength); p.visible = strength > 0.01; }
      const lipLocal = new T.Vector3(0, 0.405, 0), tmpV = new T.Vector3();
      function pourPose(side, angle, lip, Hh) { const rz = side * angle, n = new T.Vector3(-Math.sin(rz) * Hh, Math.cos(rz) * Hh, 0); return { pos: lip.clone().sub(n), rz }; }
      function animBottle(b, rest, side, sq, t) {
        const Hh = 0.405, lip = new T.Vector3(side * 0.05, 0.7, 0.0);
        const up = K.seg(t, sq.lift[0], sq.lift[1]), dn = K.seg(t, sq.back[0], sq.back[1]);
        const tip = K.lerp(1.72, 2.1, K.smooth(K.seg(t, sq.pour[0], sq.pour[1]))), k = K.ease(up) * (1 - K.ease(dn));
        const pose = pourPose(side, tip, lip, Hh), a = K.ease(K.seg(k, 0.25, 1));
        b.position.copy(rest).lerp(pose.pos, K.ease(k)); b.position.y += Math.sin(Math.PI * k) * 0.1; b.position.z = K.lerp(rest.z, 0, K.ease(k)); b.rotation.z = pose.rz * a;
        return { k }; }
      const PER = 0.27 / pours.length;   // each pour adds this much liquid

      return function update(t) {
        const sw = Math.sin(t * 0.38 + 0.4) * 0.9; lamp.position.set(sw, 2.3, -1.7); lampXZ.set(sw, -1.7);
        const fills = seq.map((s) => K.smooth(K.seg(t, s.pour[0] + 0.1, s.pour[1])));
        const mix = lidT ? K.smooth(K.seg(t, lidT.shake[0] + 0.1, lidT.shake[1] - 0.1)) : 0, clear = clearT ? K.smooth(K.seg(t, clearT[0], clearT[1])) : 0;
        const sk = lidT ? K.seg(t, lidT.shake[0], lidT.shake[1]) : 0, lift = Math.sin(Math.PI * sk) * (sk > 0 && sk < 1 ? 1 : 0), amp = Math.pow(Math.sin(Math.PI * sk), 0.5) * (sk > 0 && sk < 1 ? 1 : 0);
        jar.position.set(Math.sin(t * 38) * 0.025 * amp, 0.09 * lift, 0); jar.rotation.z = Math.sin(t * 31 + 1) * 0.07 * amp; jar.rotation.x = Math.sin(t * 27) * 0.03 * amp;
        const lidIn = lidT ? K.ease(K.seg(t, lidT.down[0], lidT.down[1])) * (1 - K.ease(K.seg(t, lidT.up[0], lidT.up[1]))) : 0;
        lid.visible = lidIn > 0.001; jar.updateMatrixWorld();
        tmpV.set(0, 0.52 + (1 - lidIn) * 0.35, 0); jar.localToWorld(tmpV); lid.position.copy(tmpV); lid.rotation.copy(jar.rotation); lid.position.x += (1 - lidIn) * 0.35;
        const ft = jar.userData.foot, milky = new T.Color(PALETTE.milky), fin = RES ? new T.Color(RES.color) : null;
        let y = ft, topCol = null;
        layers.forEach((L, i) => { const h = PER * fills[i]; let c = new T.Color(pours[i].color).lerp(milky, mix); if (fin) c = c.lerp(fin, clear);
          L.userData.set(h, y); y += h; const m = L.userData.mat; m.attenuationColor.copy(c); m.color.copy(c).lerp(new T.Color('#ffffff'), 0.55 - 0.25 * mix * (1 - clear));
          m.transmission = 0.9 - 0.5 * mix * (1 - clear); m.roughness = 0.03 + 0.35 * mix * (1 - clear); m.attenuationDistance = 0.4 + 0.3 * mix * (1 - clear);
          L.userData.men.visible = false; if (h > 0.002) topCol = c; });
        const topL = [...layers].reverse().find((L, j) => PER * fills[layers.length - 1 - j] > 0.002); if (topL) topL.userData.men.visible = true;
        if (jarLabel) jarLabel.material.opacity = resLabel ? 1 - clear : 1;
        if (resLabel) resLabel.material.opacity = clear;
        let land = null, active = -1;
        bottles.forEach((b, i) => { const r = animBottle(b, rests[i], sides[i], seq[i], t);
          const L = b.userData.liq, hb = K.lerp(0.2, 0.05, fills[i]), tilt = K.smooth(K.clamp(Math.abs(b.rotation.z) / 1.6)); L.userData.set(hb, 0.03 + tilt * Math.max(0, 0.2 - hb) * 0.6);
          if (t > seq[i].pour[0] && t < seq[i].pour[1]) active = i;
          placePool(bottlePools[i], b, 0.085, 1.4 * (1 - fills[i] * 0.6) * (1 - r.k), pours[i].color); });
        stream.visible = active >= 0;
        if (active >= 0) { const b = bottles[active]; b.updateMatrixWorld(); const lip = b.localToWorld(lipLocal.clone()), y1 = jar.position.y + y + 0.004, len = Math.max(0.01, lip.y - y1);
          stream.position.set(lip.x + Math.sin(t * 9) * 0.002, y1 + len / 2, lip.z); stream.scale.set(1, len, 1);
          streamMat.attenuationColor.set(pours[active].color); streamMat.color.set(pours[active].color).lerp(new T.Color('#ffffff'), 0.4);
          land = { x: lip.x, z: lip.z, y: y1, t0: seq[active].pour[0] }; }
        rings.forEach((rg, k) => { if (!land) { rg.visible = false; return; } const ph = ((t - land.t0) * 1.6 + k / 3) % 1;
          rg.visible = t > land.t0; rg.position.set(K.clamp(land.x, -JR * 0.5, JR * 0.5) + jar.position.x, land.y, land.z);
          const s = 0.012 + ph * 0.13; rg.scale.set(s, s, 0.06); rg.material.opacity = (1 - ph) * 0.35; });
        placePool(jarPool, jar, 0.2, 0.3 + 5 * (y - ft) * (1 + 0.6 * clear) * (1 - 0.5 * mix * (1 - clear)), topCol || new T.Color(pours[0].color));

        // camera: one slow dolly, wide (everything in frame) to closer on the jar; portrait stands further back
        const u = K.ease(K.seg(t, 0.2, D)), drift = Math.sin(t * 0.3) * 0.03;
        if (PORTRAIT) { S.cam.pos.set(drift, K.lerp(0.9, 0.78, u), K.lerp(3.4, 3.05, u)); S.cam.target.set(0, K.lerp(0.22, 0.24, u), 0); S.cam.fov = 34; }
        else { S.cam.pos.set(K.lerp(0.0, 0.08, u) + drift, K.lerp(0.66, 0.56, u), K.lerp(2.75, 2.1, u)); S.cam.target.set(0, K.lerp(0.4, 0.32, u), 0); S.cam.fov = 30; }
        S.cam.focus = new T.Vector3(0, 0.25, 0.1); S.cam.aperture = K.lerp(0.01, 0.016, u);
      };
    },

    sound(k) {
      k.bed('room', 0, D, { gain: 0.8 }); k.bed('pad', 0.2, D, { gain: 1, notes: ['D3', 'A3', 'F#4'] });
      seq.forEach((s, i) => { k.play('clink', s.lift[0] + 0.05, { gain: 0.5, f: i ? 'G7' : 'E7', pan: i ? 0.5 : -0.5 });
        k.play('pour', s.pour[0] + 0.1, { gain: 0.8, dur: s.pour[1] - s.pour[0] - 0.1 }); k.play('clink', s.back[1] - 0.05, { gain: 0.6, f: 'C7', pan: i ? 0.5 : -0.5 }); });
      if (lidT) { k.play('clank', lidT.down[1], { gain: 0.9 }); k.play('slosh', lidT.shake[0] + 0.1, { gain: 0.9, dur: lidT.shake[1] - lidT.shake[0] - 0.2, rate: 10 });
        k.play('clank', lidT.up[0] + 0.05, { gain: 0.5, f: 700 }); }
      if (clearT) k.play('chime', clearT[1] - 0.3, { gain: 0.5, f: 'D7' });
    },
  };
  const K = window.K;
})();
