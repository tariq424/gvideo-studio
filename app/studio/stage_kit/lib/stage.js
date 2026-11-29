/* stage.js - our own soft-render stage for three.js.
 *
 * Every frame is rendered many times and averaged. Each pass moves:
 *   - the lens over a small aperture       -> depth of field
 *   - the time inside a half-frame shutter -> motion blur
 *   - each soft light inside its radius    -> soft shadows
 *   - the camera by a sub-pixel            -> anti-aliasing
 * then a finishing pass does filmic tone mapping, grade, vignette and grain.
 *
 * Needs window.THREE. Exposes window.K.
 *
 * A style is { name, duration, fps?, samples?, fonts?, finish?, build(S) -> update(t), sound?(k) }.
 * update(t) must set the WHOLE scene for time t (it is called many times per frame, at
 * slightly different times), so: no state that builds up between calls, no Math.random,
 * no Date or timers. Use K.rng(seed) for anything random.
 */
(function () {
  const T = window.THREE;
  const K = {};

  // ---------------------------------------------------------------- maths
  K.clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  K.lerp = (a, b, u) => a + (b - a) * u;
  K.seg = (t, a, b) => K.clamp((t - a) / (b - a));            // 0..1 across [a, b]
  K.smooth = (u) => u * u * (3 - 2 * u);
  K.ease = (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
  K.easeOut = (u) => 1 - Math.pow(1 - u, 3);
  K.easeIn = (u) => u * u * u;
  K.back = (u, s = 1.6) => (u <= 0 ? 0 : u >= 1 ? 1 : 1 + (s + 1) * Math.pow(u - 1, 3) + s * Math.pow(u - 1, 2));
  K.rng = (seed) => {                                           // xorshift32, deterministic
    let s = (seed >>> 0) || 0x9e3779b9;
    return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const disk = (u, v) => { const r = Math.sqrt(u), a = 2 * Math.PI * v; return [r * Math.cos(a), r * Math.sin(a)]; };

  // ---------------------------------------------------------------- canvas textures
  K.canvas = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); draw(ctx, w, h);
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
    return tex;
  };
  K.fonts = async (specs = []) => {
    for (const s of specs) { try { await document.fonts.load(s); } catch (e) { /* fall back */ } }
  };

  /* A flat die-cut card: a THREE.Shape extruded by `depth`, printed on the front with
   * print(ctx, w, h) drawn over the shape's bounding box, with a pale core on the cut edges.
   * The shape's base should sit on y = 0 so the card stands on its hinge. */
  K.card = (shape, opts = {}) => {
    const depth = opts.depth ?? 0.005;
    const geo = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: opts.curve ?? 24 });
    geo.computeBoundingBox();
    const bb = geo.boundingBox, w = bb.max.x - bb.min.x, h = bb.max.y - bb.min.y;
    const px = opts.px ?? 512;
    const cw = Math.max(8, Math.round(px * Math.min(2, w / Math.max(w, h)) * 1.2));
    const ch = Math.max(8, Math.round(px * Math.min(2, h / Math.max(w, h)) * 1.2));
    let map = null;
    if (opts.print) {
      map = K.canvas(cw, ch, (ctx) => {
        ctx.fillStyle = opts.color || '#ccc'; ctx.fillRect(0, 0, cw, ch);
        ctx.save(); ctx.translate(0, ch); ctx.scale(cw / w, -ch / h); ctx.translate(-bb.min.x, -bb.min.y);
        opts.print(ctx, { w, h, x0: bb.min.x, y0: bb.min.y, px: cw / w });
        ctx.restore();
      });
      map.repeat.set(1 / w, 1 / h); map.offset.set(-bb.min.x / w, -bb.min.y / h);
    }
    const face = new T.MeshStandardMaterial({ color: map ? 0xffffff : (opts.color || '#ccc'), map, roughness: opts.rough ?? 0.82, metalness: 0 });
    const edge = new T.MeshStandardMaterial({ color: opts.core || '#efe6d2', roughness: 0.95 });
    const mesh = new T.Mesh(geo, [face, edge]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.position.z = -depth / 2;
    const g = new T.Group(); g.add(mesh); g.userData = { w, h, face, edge, mesh };
    return g;
  };

  // ---------------------------------------------------------------- shaders
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const ACC = `uniform sampler2D prev; uniform sampler2D cur; uniform float w; varying vec2 vUv;
    void main(){ gl_FragColor = mix(texture2D(prev, vUv), texture2D(cur, vUv), w); }`;
  const FIN = `uniform sampler2D src; uniform sampler2D ov; uniform float useOv; uniform float exposure, vignette, grain, seed, contrast, sat;
    uniform vec3 lift, gain; uniform vec2 res; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + seed) * 43758.5453); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, 1.055*pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
    void main(){
      vec3 c = texture2D(src, vUv).rgb * exposure;
      c = aces(c * gain);
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, sat);
      c = (c - 0.18) * contrast + 0.18;
      c = max(c, 0.0) + lift * (1.0 - c);
      vec2 q = vUv - 0.5; q.x *= res.x / res.y;
      c *= mix(1.0, smoothstep(1.05, 0.25, length(q)), vignette);
      c = toSRGB(clamp(c, 0.0, 1.0));
      if (useOv > 0.5) { vec4 o = texture2D(ov, vUv); c = mix(c, o.rgb, o.a); }
      c += (h(vUv * res) - 0.5) * grain;
      gl_FragColor = vec4(c, 1.0);
    }`;

  // ---------------------------------------------------------------- run
  K.run = async (canvas, style, opts = {}) => {
    const W = style.width || 1920, H = style.height || 1080, fps = style.fps || 30;
    if (style.fonts) await K.fonts(style.fonts);
    const renderer = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.toneMapping = T.NoToneMapping;

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(30, W / H, 0.05, 200);
    const S = {
      THREE: T, K, scene, camera, renderer, W, H, fps,
      cam: { pos: new T.Vector3(0, 1, 3), target: new T.Vector3(), focus: null, aperture: 0, fov: 30 },
      soft: [],                                     // { light, radius }
      softLight(light, radius) { this.soft.push({ light, radius }); return light; },
      finish: Object.assign({ exposure: 1, vignette: 0.35, grain: 0.035, contrast: 1, sat: 1,
        lift: [0, 0, 0], gain: [1, 1, 1] }, style.finish || {}),
    };
    const update = await style.build(S);

    const rt = (depth) => new T.WebGLRenderTarget(W, H, { type: T.HalfFloatType, depthBuffer: depth, samples: 0 });
    const frameRT = rt(true), acc = [rt(false), rt(false)];
    const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
    const qScene = new T.Scene(); qScene.add(quad); quad.frustumCulled = false;
    const accMat = new T.ShaderMaterial({ uniforms: { prev: { value: null }, cur: { value: null }, w: { value: 1 } },
      vertexShader: VS, fragmentShader: ACC, depthTest: false, depthWrite: false });
    const finMat = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FIN, depthTest: false, depthWrite: false,
      uniforms: { src: { value: null }, ov: { value: null }, useOv: { value: 0 }, exposure: { value: 1 }, vignette: { value: 0 }, grain: { value: 0 }, seed: { value: 0 },
        contrast: { value: 1 }, sat: { value: 1 }, lift: { value: new T.Vector3() }, gain: { value: new T.Vector3(1, 1, 1) },
        res: { value: new T.Vector2(W, H) } } });

    // optional 2D overlay (captions, labels) drawn once per frame on top of the finished image:
    // style.overlay(ctx, t, W, H) draws on a transparent W x H canvas; it is not blurred or graded.
    let ovCanvas = null, ovCtx = null, ovTex = null;
    if (style.overlay) {
      ovCanvas = document.createElement('canvas'); ovCanvas.width = W; ovCanvas.height = H; ovCtx = ovCanvas.getContext('2d');
      ovTex = new T.CanvasTexture(ovCanvas); ovTex.colorSpace = T.NoColorSpace; ovTex.premultiplyAlpha = false;
      finMat.uniforms.ov.value = ovTex; finMat.uniforms.useOv.value = 1;
    }
    const fwd = new T.Vector3(), right = new T.Vector3(), up = new T.Vector3(), focus = new T.Vector3();
    const saved = [];

    function placeCamera(i, n) {
      const c = S.cam;
      camera.fov = c.fov; camera.updateProjectionMatrix();
      camera.position.copy(c.pos); camera.up.set(0, 1, 0); camera.lookAt(c.target);
      if (n > 1 && c.aperture > 0) {
        // the sharp plane sits at the focus distance along the view axis; moving the eye
        // over the aperture while still aiming at that point blurs everything off that plane
        const fd = c.pos.distanceTo(c.focus || c.target);
        camera.getWorldDirection(fwd); right.crossVectors(fwd, camera.up).normalize(); up.crossVectors(right, fwd).normalize();
        focus.copy(c.pos).addScaledVector(fwd, fd);
        const [dx, dy] = disk(halton(i + 1, 5), halton(i + 1, 7));
        camera.position.addScaledVector(right, dx * c.aperture).addScaledVector(up, dy * c.aperture);
        camera.lookAt(focus);
      }
      if (n > 1) camera.setViewOffset(W, H, halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5, W, H);
      else camera.clearViewOffset();
    }

    function jitterLights(i, n) {
      saved.length = 0;
      for (const s of S.soft) {
        saved.push(s.light.position.clone());
        if (n > 1) {
          const [dx, dy] = disk(halton(i + 1, 11), halton(i + 1, 13));
          const dz = halton(i + 1, 17) * 2 - 1;
          s.light.position.x += dx * s.radius; s.light.position.y += dz * s.radius * 0.5; s.light.position.z += dy * s.radius;
        }
      }
    }
    const restoreLights = () => S.soft.forEach((s, j) => s.light.position.copy(saved[j]));

    function render(t, n = opts.samples || style.samples || 24) {
      const shutter = (style.shutter ?? 0.5) / fps;
      for (let i = 0; i < n; i++) {
        const ts = n > 1 ? t + (halton(i + 1, 19) - 0.5) * shutter : t;
        update(Math.max(0, ts));
        placeCamera(i, n); jitterLights(i, n);
        renderer.setRenderTarget(frameRT); renderer.clear(); renderer.render(scene, camera);
        restoreLights();
        accMat.uniforms.prev.value = acc[0].texture; accMat.uniforms.cur.value = frameRT.texture;
        accMat.uniforms.w.value = 1 / (i + 1);
        quad.material = accMat; renderer.setRenderTarget(acc[1]); renderer.render(qScene, quadCam);
        acc.reverse();
      }
      const f = S.finish, u = finMat.uniforms;
      u.src.value = acc[0].texture; u.exposure.value = f.exposure; u.vignette.value = f.vignette; u.grain.value = f.grain;
      u.contrast.value = f.contrast; u.sat.value = f.sat; u.lift.value.set(...f.lift); u.gain.value.set(...f.gain);
      u.seed.value = Math.floor(t * fps) * 0.618;
      if (ovCtx) { ovCtx.clearRect(0, 0, W, H); ovCtx.save(); style.overlay(ovCtx, t, W, H); ovCtx.restore(); ovTex.needsUpdate = true; }
      quad.material = finMat; renderer.setRenderTarget(null); renderer.render(qScene, quadCam);
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      S, renderer, duration: style.duration, fps,
      gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown',
      seek: (t, n) => render(t, n ?? 2),
      render,
    };
  };

  window.K = K;
})();
