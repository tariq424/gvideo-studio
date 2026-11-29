/* Glass and Light - our own style.
 * Glassware on a dark stone table in front of a glowing backdrop, back-lit like glass
 * photography. Liquids refract the backdrop, deepen with thickness, layer with sharp
 * boundaries and turn milky when mixed. Every liquid throws a pool of its own coloured
 * light, with caustic lines, on the table in front of it; the lamp behind swings slowly
 * so the pools sweep. One slow continuous dolly, wide to close.
 *
 * Content: "How Blender MCP works".
 *   amber bottle (YOUR ASK) pours -> blue bottle (MCP: CODE) layers on top
 *   -> lid on, jar shaken: Blender runs it (milky) -> a drop from the FIX vial clears it.
 */
(function () {
  window.STYLES = window.STYLES || {};

  // ================================================================ CONTENT
  const C = {
    kicker: 'HOW BLENDER MCP WORKS',
    beats: [
      { t: [0.4, 4.5], num: '1', title: 'You ask', line: 'Your request, in plain words, goes to Claude.' },
      { t: [4.7, 8.7], num: '2', title: 'MCP carries the code', line: 'A bridge on your PC pours Claude’s Python into Blender.' },
      { t: [8.9, 12.0], num: '3', title: 'Blender runs it', line: 'The code runs inside Blender and builds the scene.' },
      { t: [12.2, 16.0], num: '4', title: 'It looks, then fixes', line: 'Claude checks a picture of the result and adjusts.' },
    ],
    pourA: { lift: [0.6, 1.6], pour: [1.6, 3.7], back: [3.7, 4.5] },
    pourB: { lift: [4.7, 5.7], pour: [5.7, 7.8], back: [7.8, 8.6] },
    lid: { down: [8.7, 9.2], shake: [9.3, 10.9], up: [11.3, 11.9] },
    vial: { lift: [12.0, 12.8], drops: [12.95, 13.25, 13.55], back: [13.75, 14.5] },
    clear: [13.0, 14.7],
    duration: 16.0,
  };
  const COL = { amber: '#ffb52e', blue: '#4f9bff', milky: '#d8cbe6', final: '#22e0b0', fix: '#8af3ff' };
  const SANS = '"Inter", "Segoe UI", sans-serif';

  window.STYLES['glass-and-light'] = {
    name: 'Glass and Light', duration: C.duration, fps: 30, samples: 32, shutter: 0.5,
    fonts: [`700 80px ${SANS}`, `500 40px ${SANS}`, `800 30px ${SANS}`],
    finish: { exposure: 1.0, vignette: 0.5, grain: 0.022, contrast: 1.08, sat: 1.05, lift: [0.0, 0.004, 0.01], gain: [1.0, 1.0, 1.03] },

    overlay(g, t, W, H) {                              // captions: lower left, clean, readable on a phone
      for (const b of C.beats) {
        const a = Math.min(K.seg(t, b.t[0], b.t[0] + 0.45), 1 - K.seg(t, b.t[1] - 0.35, b.t[1]));
        if (a <= 0) continue;
        const y = H - 110 + (1 - K.easeOut(a)) * 18;
        const grd = g.createLinearGradient(0, H - 330, 0, H); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, `rgba(0,0,0,${0.55 * a})`);
        g.fillStyle = grd; g.fillRect(0, H - 330, W, 330);
        g.globalAlpha = a; g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 12;
        g.fillStyle = '#9fe9ff'; g.font = `800 30px ${SANS}`; g.letterSpacing = '4px'; g.fillText(`${C.kicker}  ·  ${b.num} / 4`, 110, y - 130);
        g.letterSpacing = '0px'; g.fillStyle = '#ffffff'; g.font = `700 80px ${SANS}`; g.fillText(b.title, 106, y - 50);
        g.fillStyle = 'rgba(255,255,255,0.86)'; g.font = `500 40px ${SANS}`; g.fillText(b.line, 110, y + 6);
        g.globalAlpha = 1; g.shadowBlur = 0;
      }
    },

    build(S) {
      const T = S.THREE, scene = S.scene, R = S.renderer;
      scene.background = new T.Color('#050608');

      // ------------------------------------------------ environment for reflections: dark room, bright horizon, two softboxes
      const envScene = new T.Scene(); envScene.background = new T.Color('#020203');
      const glow = (w, h, x, y, z, ry, col, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry; envScene.add(m); };
      glow(30, 2.2, 0, 0.6, -8, 0, '#fff3e0', 2.2);         // horizon behind
      glow(2.2, 4, -5, 2, 1, Math.PI / 2, '#ffffff', 6);     // softbox left
      glow(2.2, 4, 5, 2, 1, -Math.PI / 2, '#ffffff', 5);     // softbox right
      glow(3, 1.5, 0, 4, 4, Math.PI, '#ffffff', 1.5);        // faint front card
      const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(envScene, 0.03).texture;

      // ------------------------------------------------ backdrop: dark above, bright horizon, a few vertical bars for the glass to bend
      const back = new T.Mesh(new T.PlaneGeometry(14, 6), new T.MeshBasicMaterial({ map: K.canvas(1024, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#010102'); gr.addColorStop(0.5, '#040508'); gr.addColorStop(0.585, '#2c3340'); gr.addColorStop(0.635, '#fff1dc'); gr.addColorStop(0.675, '#8d98aa'); gr.addColorStop(0.73, '#14171d'); gr.addColorStop(1, '#050608');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 9; i++) { const x = w * (0.1 + i * 0.1) + (i % 2) * 20; g.fillStyle = i % 3 === 0 ? 'rgba(0,0,0,0.55)' : 'rgba(0,0,0,0.25)'; g.fillRect(x, h * 0.45, 10 + (i % 3) * 8, h * 0.35); }
        const v = g.createRadialGradient(w / 2, h * 0.64, 10, w / 2, h * 0.64, w * 0.6); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.7)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
      }) }));
      back.position.set(0, 1.2, -2.6); scene.add(back);

      // ------------------------------------------------ dark stone table
      const stone = K.canvas(1024, 1024, (g, w, h) => {
        g.fillStyle = '#0c0d0f'; g.fillRect(0, 0, w, h);
        const r = K.rng(3); for (let i = 0; i < 9000; i++) { const v = 12 + r() * 18; g.fillStyle = `rgba(${v},${v},${v + 3},${0.25 + r() * 0.3})`; g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3); }
        for (let i = 0; i < 30; i++) { g.strokeStyle = `rgba(90,92,98,${0.04 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; g.beginPath(); let x = r() * w, y = r() * h; g.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (r() - 0.5) * 160; y += (r() - 0.3) * 120; g.lineTo(x, y); } g.stroke(); }
      });
      stone.wrapS = stone.wrapT = T.RepeatWrapping; stone.repeat.set(3, 3);
      const table = new T.Mesh(new T.PlaneGeometry(10, 10), new T.MeshStandardMaterial({ map: stone, roughness: 0.38, metalness: 0, envMapIntensity: 0.12 }));
      table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);

      // ------------------------------------------------ materials
      const glassShell = () => new T.MeshPhysicalMaterial({ color: '#000000', roughness: 0.04, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.2,
        transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, specularIntensity: 1 });
      const glassSolid = () => new T.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, thickness: 0.06, ior: 1.5, roughness: 0.02, envMapIntensity: 1.5, dispersion: 0.4 });
      const liquidMat = (col) => new T.MeshPhysicalMaterial({ color: new T.Color(col).lerp(new T.Color('#ffffff'), 0.55), transmission: 0.9, thickness: 0.35, ior: 1.34,
        attenuationColor: new T.Color(col), attenuationDistance: 0.4, roughness: 0.03, envMapIntensity: 1.2, specularIntensity: 1 });
      const steel = new T.MeshStandardMaterial({ color: '#b9bec4', metalness: 1, roughness: 0.32, envMapIntensity: 1.4 });

      // printed white marks / labels on a curved glass surface, facing the camera
      const fit = (g, text, w, h, weight = 800) => {      // centred text, as large as fits
        let s = h * 0.7; g.font = `${weight} ${Math.round(s)}px ${SANS}`; const m = g.measureText(text).width;
        if (m > w * 0.86) { s *= (w * 0.86) / m; g.font = `${weight} ${Math.round(s)}px ${SANS}`; }
        g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h * 0.55);
      };
      const print = (r, y, h, arc, draw, px = 512) => {
        const tex = K.canvas(Math.round(px * arc * r / h) || 64, px, (g, w, hh) => { g.clearRect(0, 0, w, hh); draw(g, w, hh); });
        const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 48, 1, true, -arc / 2, arc), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, color: '#ffffff' }));
        m.position.y = y + h / 2; return m;
      };

      // ------------------------------------------------ vessels
      const lathe = (pts, seg = 96) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg);
      function vessel({ r, h, neck = null, foot = 0.035, wall = 0.006 }) {
        const g = new T.Group(), outer = [], inner = [];
        if (!neck) { outer.push([r, foot], [r, h], [r + 0.004, h + 0.004]); inner.push([r - wall, h], [r - wall, foot + 0.002]); }
        else {
          const [nr, nh, sh] = neck;                       // neck radius, neck top, shoulder start
          for (let k = 0; k <= 12; k++) { const u = k / 12, y = sh + (nh - 0.05 - sh) * u; outer.push([K.lerp(r, nr, K.smooth(u)), y]); }
          outer.unshift([r, foot]); outer.push([nr, nh], [nr + 0.006, nh + 0.004]);
          inner.push([nr - wall, nh]); for (let k = 12; k >= 0; k--) { const u = k / 12, y = sh + (nh - 0.05 - sh) * u; inner.push([K.lerp(r, nr, K.smooth(u)) - wall, y]); } inner.push([r - wall, foot + 0.002]);
        }
        const shell = new T.Mesh(lathe([...outer, ...inner]), glassShell()); shell.renderOrder = 2; g.add(shell);
        const ft = new T.Mesh(new T.CylinderGeometry(r, r * 0.98, foot, 96), glassSolid()); ft.position.y = foot / 2; g.add(ft);
        g.userData = { r, h, foot, inner: r - wall };
        return g;
      }
      // a liquid column: body + a meniscus ring that climbs the wall
      function liquid(r, col) {
        const g = new T.Group(), mat = liquidMat(col);
        const body = new T.Mesh(new T.CylinderGeometry(r, r, 1, 96, 1), mat); body.position.y = 0.5; g.add(body);
        const men = new T.Mesh(lathe([[r * 0.86, 0], [r * 0.95, 0.002], [r * 0.99, 0.006], [r, 0.012], [r, 0]], 96), mat); g.add(men);
        g.userData = { body, men, mat, set(h, y0 = 0) { g.position.y = y0; body.scale.y = Math.max(0.0005, h); body.position.y = h / 2; men.position.y = h; g.visible = h > 0.001; } };
        return g;
      }

      // the jar (Blender), centre stage
      const jar = vessel({ r: 0.2, h: 0.5, foot: 0.045 }); scene.add(jar);
      const JR = jar.userData.inner;
      jar.add(print(0.201, 0.08, 0.36, 1.2, (g, w, h) => {            // measure marks
        g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = `600 ${Math.round(h * 0.045)}px ${SANS}`;
        for (let k = 0; k <= 8; k++) { const y = h - (k / 8) * h * 0.96 - 4; g.fillRect(w * 0.08, y, k % 2 ? w * 0.05 : w * 0.1, 3); if (k % 2 === 0 && k) g.fillText(`${k * 50}`, w * 0.2, y + 8); }
      }));
      jar.add(print(0.201, 0.41, 0.075, 1.6, (g, w, h) => fit(g, 'BLENDER', w, h), 256));
      const lowLayer = liquid(JR - 0.001, COL.amber), highLayer = liquid(JR - 0.001, COL.blue);
      jar.add(lowLayer, highLayer);
      const lid = new T.Mesh(new T.CylinderGeometry(0.212, 0.212, 0.04, 96), steel); lid.castShadow = true; scene.add(lid);
      const knob = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 0.03, 48), steel); knob.position.y = 0.035; lid.add(knob);

      // two bottles and a vial
      const mkBottle = (col, name, scale = 1) => {
        const b = vessel({ r: 0.085, h: 0.38, neck: [0.024, 0.4, 0.24], foot: 0.03 });
        const liq = liquid(0.078, col); b.add(liq);
        b.add(print(0.0855, 0.17, 0.06, 2.4, (g, w, h) => fit(g, name, w, h), 256));
        b.scale.setScalar(scale); scene.add(b); b.userData.liq = liq; return b;
      };
      const bottleA = mkBottle(COL.amber, 'YOUR ASK'), bottleB = mkBottle(COL.blue, 'MCP · CODE'), vial = mkBottle(COL.fix, 'FIX', 0.5);
      const REST = { A: new T.Vector3(-0.62, 0, 0.05), B: new T.Vector3(0.62, 0, 0.0), V: new T.Vector3(0.42, 0, 0.36) };

      // stream, rings, drops
      const streamMat = liquidMat(COL.amber);
      const stream = new T.Mesh(new T.CylinderGeometry(0.006, 0.0045, 1, 16, 8), streamMat); scene.add(stream);
      const rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.TorusGeometry(1, 0.06, 6, 64), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = Math.PI / 2; scene.add(m); return m; });
      const drops = C.vial.drops.map(() => { const m = new T.Mesh(new T.SphereGeometry(0.015, 20, 14), liquidMat(COL.fix)); scene.add(m); return m; });

      // ------------------------------------------------ light: lamp behind and above, swinging; faint fill
      const lamp = new T.SpotLight('#fff1dc', 90, 0, 0.75, 0.6, 2);
      lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004; lamp.shadow.normalBias = 0.02;
      scene.add(lamp, lamp.target); lamp.target.position.set(0, 0, 0.5); S.softLight(lamp, 0.25);
      scene.add(new T.HemisphereLight('#a8b8d0', '#050505', 0.07));
      const rimL = new T.DirectionalLight('#ffffff', 0.6); rimL.position.set(-3, 1.2, 0.4); scene.add(rimL);
      const rimR = new T.DirectionalLight('#ffffff', 0.5); rimR.position.set(3, 1.2, 0.2); scene.add(rimR);
      const front = new T.DirectionalLight('#fff4e6', 0.4); front.position.set(0.3, 1.0, 3); scene.add(front);   // faint fill so liquids read against the dark sky

      // coloured light pools with caustic lines, cast forward on the table
      const caustic = K.canvas(512, 512, (g, w, h) => {
        const rg = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2); rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(0.45, 'rgba(255,255,255,0.35)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = rg; g.fillRect(0, 0, w, h);
        const r = K.rng(11); g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 16; k++) { const rr = w * (0.12 + r() * 0.3), a0 = r() * 6.28, sp = 0.6 + r() * 1.4; g.strokeStyle = `rgba(255,255,255,${0.25 + r() * 0.45})`; g.lineWidth = 1.5 + r() * 3;
          g.beginPath(); for (let s = 0; s <= 40; s++) { const a = a0 + (s / 40) * sp, wob = Math.sin(s * 0.7 + k) * w * 0.02; g.lineTo(w / 2 + Math.cos(a) * (rr + wob), h / 2 + Math.sin(a) * (rr + wob) * 0.8); } g.stroke(); }
      });
      const pool = (col) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: caustic, color: col, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.002; scene.add(m); return m; };
      const pools = { jar: pool(COL.amber), A: pool(COL.amber), B: pool(COL.blue), V: pool(COL.fix) };
      const lampXZ = new T.Vector2();
      function placePool(p, obj, radius, strength, col) {
        const o = new T.Vector2(obj.position.x, obj.position.z), dir = o.clone().sub(lampXZ).normalize();
        const c = o.clone().add(dir.clone().multiplyScalar(radius + 0.22));
        p.position.x = c.x; p.position.z = c.y; p.rotation.z = -Math.atan2(dir.y, dir.x) + Math.PI / 2;
        p.scale.set(radius * 3.2, radius * 4.6, 1);
        p.material.color.set(col).multiplyScalar(strength); p.visible = strength > 0.01;
      }

      // ------------------------------------------------ motion helpers
      const lipLocal = new T.Vector3(0, 0.405, 0), tmpV = new T.Vector3();
      function pourPose(side, angle, lip, H) {           // base position so that the lip sits at `lip`
        const rz = side * angle, n = new T.Vector3(-Math.sin(rz) * H, Math.cos(rz) * H, 0);
        return { pos: lip.clone().sub(n), rz };
      }
      function animBottle(b, rest, side, seq, t, scale = 1, lipY = 0.7) {
        const H = 0.405 * scale, lip = new T.Vector3(side * 0.05, lipY, 0.0);
        const up = K.seg(t, seq.lift[0], seq.lift[1]), dn = K.seg(t, seq.back[0], seq.back[1]);
        const tip = K.lerp(1.72, 2.1, K.smooth(K.seg(t, seq.pour ? seq.pour[0] : seq.lift[1], seq.pour ? seq.pour[1] : seq.back[0])));
        const k = K.ease(up) * (1 - K.ease(dn));
        const pose = pourPose(side, tip, lip, H);         // left bottle (side -1) tips clockwise, neck towards the jar
        const a = K.ease(K.seg(k, 0.25, 1));
        b.position.copy(rest).lerp(pose.pos, K.ease(k)); b.position.y += Math.sin(Math.PI * k) * 0.1;
        b.position.z = K.lerp(rest.z, 0, K.ease(k));
        b.rotation.z = pose.rz * a;
        return { k, a };
      }
      const jarTop = () => jar.position.y + jar.userData.foot + lowH + highH;
      let lowH = 0, highH = 0;

      // ------------------------------------------------ timing used by sound
      this._t = { C };

      return function update(t) {
        // lamp swings slowly behind the glass
        const sw = Math.sin(t * 0.38 + 0.4) * 0.9;
        lamp.position.set(sw, 2.3, -1.7); lampXZ.set(sw, -1.7);

        // jar levels
        const fillA = K.smooth(K.seg(t, C.pourA.pour[0] + 0.15, C.pourA.pour[1])), fillB = K.smooth(K.seg(t, C.pourB.pour[0] + 0.15, C.pourB.pour[1]));
        lowH = 0.15 * fillA; highH = 0.12 * fillB;
        const mix = K.smooth(K.seg(t, C.lid.shake[0] + 0.2, C.lid.shake[1] - 0.2)), clear = K.smooth(K.seg(t, C.clear[0], C.clear[1]));

        // shaking: lid on, jar lifted and shaken hard, set down
        const sk = K.seg(t, C.lid.shake[0], C.lid.shake[1]), lift = Math.sin(Math.PI * sk) * (sk > 0 && sk < 1 ? 1 : 0);
        const amp = Math.pow(Math.sin(Math.PI * sk), 0.5) * (sk > 0 && sk < 1 ? 1 : 0);
        jar.position.set(Math.sin(t * 38) * 0.025 * amp, 0.09 * lift, 0); jar.rotation.z = Math.sin(t * 31 + 1) * 0.07 * amp; jar.rotation.x = Math.sin(t * 27) * 0.03 * amp;
        const lidIn = K.ease(K.seg(t, C.lid.down[0], C.lid.down[1])) * (1 - K.ease(K.seg(t, C.lid.up[0], C.lid.up[1])));
        lid.visible = lidIn > 0.001;
        jar.updateMatrixWorld();
        tmpV.set(0, 0.52 + (1 - lidIn) * 0.35, 0); jar.localToWorld(tmpV); lid.position.copy(tmpV); lid.rotation.copy(jar.rotation);
        lid.position.x += (1 - lidIn) * 0.35;

        // layers: sharp boundary, then milky one colour when mixed, then clear and bright after the fix
        const ft = jar.userData.foot;
        const mixed = new T.Color(COL.milky), fin = new T.Color(COL.final);
        const cLow = new T.Color(COL.amber).lerp(mixed, mix).lerp(fin, clear), cHigh = new T.Color(COL.blue).lerp(mixed, mix).lerp(fin, clear);
        for (const [L, col, h, y0] of [[lowLayer, cLow, lowH, ft], [highLayer, cHigh, highH, ft + lowH]]) {
          L.userData.set(h, y0);
          const m = L.userData.mat; m.attenuationColor.copy(col); m.color.copy(col).lerp(new T.Color('#ffffff'), 0.55 - 0.25 * mix * (1 - clear));
          m.transmission = 0.9 - 0.5 * mix * (1 - clear); m.roughness = 0.03 + 0.35 * mix * (1 - clear);
          m.attenuationDistance = 0.4 + 0.3 * mix * (1 - clear);
        }
        // the meniscus between layers only shows on the top layer
        lowLayer.userData.men.visible = highH < 0.002;

        // bottles
        const a = animBottle(bottleA, REST.A, -1, C.pourA, t), b = animBottle(bottleB, REST.B, 1, C.pourB, t);
        const v = animBottle(vial, REST.V, 1, { lift: C.vial.lift, pour: [C.vial.lift[1], C.vial.back[0]], back: C.vial.back }, t, 0.5, 0.515);
        const lvl = (bt, seq, f) => { const L = bt.userData.liq, full = 0.2, h = K.lerp(full, 0.05, f); const tilt = K.smooth(K.clamp(bt.rotation.z * Math.sign(bt.rotation.z || 1) / 1.6));
          L.userData.set(h, 0.03 + tilt * Math.max(0, 0.2 - h) * 0.6); };
        lvl(bottleA, C.pourA, fillA); lvl(bottleB, C.pourB, fillB); lvl(vial, null, K.seg(t, C.vial.drops[0], C.vial.drops[2]) * 0.3);

        // stream from the active bottle's lip to the surface
        let active = null, sc = COL.amber;
        if (t > C.pourA.pour[0] && t < C.pourA.pour[1]) { active = bottleA; sc = COL.amber; } else if (t > C.pourB.pour[0] && t < C.pourB.pour[1]) { active = bottleB; sc = COL.blue; }
        stream.visible = !!active;
        let land = null;
        if (active) {
          active.updateMatrixWorld(); const lip = active.localToWorld(lipLocal.clone());
          const y1 = jarTop() + 0.004, len = Math.max(0.01, lip.y - y1);
          stream.position.set(lip.x + Math.sin(t * 9) * 0.002, y1 + len / 2, lip.z); stream.scale.set(1, len, 1);
          streamMat.attenuationColor.set(sc); streamMat.color.set(sc).lerp(new T.Color('#ffffff'), 0.4);
          land = { x: lip.x, z: lip.z, y: y1, t0: active === bottleA ? C.pourA.pour[0] : C.pourB.pour[0] };
        }
        // drops from the vial
        drops.forEach((d, k) => {
          const t0 = C.vial.drops[k], dt = t - t0; vial.updateMatrixWorld(); const lip = vial.localToWorld(new T.Vector3(0, 0.405, 0));
          const y = lip.y - 4.9 * dt * dt; d.visible = dt > 0 && y > jarTop(); d.position.set(lip.x, y, lip.z);
          if (dt > 0 && y <= jarTop() && dt < 0.8) land = { x: lip.x, z: lip.z, y: jarTop() + 0.003, t0: t0 + Math.sqrt(Math.max(0, lip.y - jarTop()) / 4.9) };
        });
        // rings where the stream or a drop lands
        rings.forEach((rg, k) => {
          if (!land) { rg.visible = false; return; }
          const ph = ((t - land.t0) * 1.6 + k / 3) % 1;
          rg.visible = t > land.t0; rg.position.set(K.clamp(land.x, -JR * 0.5, JR * 0.5) + jar.position.x, land.y, land.z);
          const s = 0.012 + ph * 0.13; rg.scale.set(s, s, 0.06); rg.material.opacity = (1 - ph) * 0.35;
        });

        // pools of coloured light, strength from how much liquid there is
        const jarCol = cHigh.clone().lerp(cLow, highH > 0.002 ? 0.5 : 1);
        placePool(pools.jar, jar, 0.2, 0.3 + 5 * (lowH + highH) * (1 + 0.6 * clear) * (1 - 0.5 * mix * (1 - clear)), jarCol);
        placePool(pools.A, bottleA, 0.085, 1.4 * (1 - fillA * 0.6) * (1 - a.k), COL.amber);
        placePool(pools.B, bottleB, 0.085, 1.4 * (1 - fillB * 0.6) * (1 - b.k), COL.blue);
        placePool(pools.V, vial, 0.045, 1.0 * (1 - v.k), COL.fix);

        // one slow continuous dolly: wide -> close on the jar, still drifting
        const u = K.ease(K.seg(t, 0.2, C.duration)), drift = Math.sin(t * 0.3) * 0.04;
        S.cam.pos.set(K.lerp(0.0, 0.16, u) + drift, K.lerp(0.62, 0.46, u), K.lerp(2.75, 1.22, u));
        S.cam.target.set(K.lerp(0, 0.02, u), K.lerp(0.33, 0.27, u), 0);
        S.cam.focus = new T.Vector3(0, 0.25, 0.1); S.cam.fov = 30; S.cam.aperture = K.lerp(0.012, 0.02, u);
      };
    },

    sound(k) {
      const D = C.duration;
      k.bed('room', 0, D, { gain: 0.8 });
      k.bed('pad', 0.2, D, { gain: 1, notes: ['D3', 'A3', 'F#4'] });
      for (const [seq, f] of [[C.pourA, 'E7'], [C.pourB, 'G7']]) {
        k.play('clink', seq.lift[0] + 0.05, { gain: 0.5, f, pan: f === 'E7' ? -0.5 : 0.5 });
        k.play('pour', seq.pour[0] + 0.1, { gain: 0.8, dur: seq.pour[1] - seq.pour[0] - 0.1 });
        k.play('clink', seq.back[1] - 0.05, { gain: 0.6, f: 'C7', pan: f === 'E7' ? -0.5 : 0.5 });
      }
      k.play('clank', C.lid.down[1], { gain: 0.9 });
      k.play('slosh', C.lid.shake[0] + 0.1, { gain: 0.9, dur: C.lid.shake[1] - C.lid.shake[0] - 0.2, rate: 10 });
      k.play('clink', C.lid.shake[1] + 0.05, { gain: 0.8, f: 'A6' });
      k.play('clank', C.lid.up[0] + 0.05, { gain: 0.5, f: 700 });
      k.play('clink', C.vial.lift[0] + 0.05, { gain: 0.4, f: 'B7', pan: 0.4 });
      C.vial.drops.forEach((t, i) => k.play('drop', t + 0.16, { gain: 0.9, f: 1700 + i * 200 }));
      k.play('chime', C.clear[1] - 0.3, { gain: 0.5, f: 'D7' });
    },
  };
  const K = window.K;
})();
