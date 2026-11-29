/* Paper Pop-Up, BEAT TEMPLATE (owner, 2026-11-29): the Paper Pop-Up look (book, table, lamp, die-cut card, grade, sound),
 * with the camera and framing fixed here, for 16:9 and 9:16. A beat only supplies CONTENT (window.STAGE_CONTENT):
 *
 *   { kicker: "IMAGE GENERATION", title: ["Static", "clears"], line: "Step by step, a picture appears.",
 *     backdrop: "plain" | "field" | "tiles" | "sky" | "grid",
 *     pieces: [ { icon: "noise", label: "STATIC", color: "ink", at: [0.4, 2.6] },
 *               { icon: "picture", label: "IMAGE", color: "blue", at: [2.4, 99] } ],   // at: [rise, fold away] seconds
 *     flow: true,                 // arrows between consecutive pieces
 *     duration: 6, width: 1920, height: 1080 }
 *
 * Landscape: caption on the left page, pieces on the right page, both pages framed.
 * Portrait: the right page only; the caption is printed big along its front edge and the pieces stand behind it.
 */
(function () {
  window.STYLES = window.STYLES || {};
  const C = window.STAGE_CONTENT || {};
  const NAME = C.name || 'paper-beat';
  const PAL = {
    paper: '#f2e8d3', ink: '#2b2622', red: '#c23b2c', green: '#5f8f3a', dgreen: '#3e6a2c', lgreen: '#9cc35a',
    sky: '#bfdbe6', sun: '#f3c13a', orange: '#e0782f', teal: '#2f6f73', brick: '#a5442f', cream: '#f6efdf',
    blue: '#3b6fb0', brown: '#7a4a2a', burlap: '#c9a46a', cloth: '#5d2626', grey: '#8c949b', purple: '#6b4f9a',
  };
  const COLORS = ['ink', 'red', 'green', 'dgreen', 'sun', 'orange', 'teal', 'brick', 'cream', 'blue', 'brown', 'burlap', 'grey', 'purple'];
  const SERIF = '"Fraunces", "Georgia", serif';
  const D = Math.max(3, Math.min(12, Number(C.duration) || 6));
  const W = Number(C.width) || 1920, H = Number(C.height) || 1080, PORTRAIT = H > W;

  // ---------------------------------------------------------------- icon library (card units, y up; box -s..s)
  const ICONS = {
    person: (g, s) => { disc(g, 0, s * 0.55, s * 0.28); g.beginPath(); g.moveTo(-s * 0.55, -s); g.quadraticCurveTo(-s * 0.5, s * 0.15, 0, s * 0.15); g.quadraticCurveTo(s * 0.5, s * 0.15, s * 0.55, -s); g.fill(); },
    people: (g, s) => { for (const [x, k] of [[-0.42, 0.8], [0.42, 0.8], [0, 1]]) { g.save(); g.translate(x * s, -s * (1 - k) * 0.5); ICONS.person(g, s * 0.6 * k); g.restore(); } },
    house: (g, s) => { poly(g, [[-s * 0.8, -s], [s * 0.8, -s], [s * 0.8, s * 0.1], [0, s * 0.85], [-s * 0.8, s * 0.1]]); g.fillStyle = PAL.cream; g.fillRect(-s * 0.2, -s, s * 0.4, s * 0.6); },
    factory: (g, s) => { poly(g, [[-s, -s], [s, -s], [s, 0], [s * 0.4, s * 0.35], [s * 0.4, 0], [-s * 0.2, s * 0.35], [-s * 0.2, 0], [-s * 0.6, s * 0.35], [-s * 0.6, s], [-s * 0.85, s], [-s * 0.85, 0], [-s, 0]]); },
    shop: (g, s) => { const c = g.fillStyle; g.fillRect(-s * 0.85, -s, s * 1.7, s * 1.05); g.fillRect(-s * 0.95, s * 0.62, s * 1.9, s * 0.2);
      for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? PAL.cream : c; g.fillRect(-s * 0.95 + i * s * 0.3167, s * 0.12, s * 0.3167, s * 0.5); }
      g.fillStyle = PAL.cream; g.fillRect(-s * 0.25, -s, s * 0.5, s * 0.75); g.fillRect(s * 0.4, -s * 0.6, s * 0.32, s * 0.4); g.fillRect(-s * 0.72, -s * 0.6, s * 0.32, s * 0.4); },
    bank: (g, s) => { poly(g, [[-s, s * 0.45], [0, s], [s, s * 0.45]]); for (let i = -2; i <= 2; i++) g.fillRect(i * s * 0.4 - s * 0.08, -s * 0.75, s * 0.16, s * 1.1); g.fillRect(-s, -s, s * 2, s * 0.25); },
    city: (g, s) => { [[-1, 0.9, 0.4], [-0.55, 1.4, 0.45], [-0.05, 0.7, 0.4], [0.4, 1.7, 0.4], [0.85, 1.1, 0.3]].forEach(([x, h, w]) => g.fillRect(x * s - w * s / 2 + s * 0.1, -s, w * s, h * s)); },
    phone: (g, s) => { rr(g, -s * 0.5, -s, s * 0.5, s, s * 0.15); g.fillStyle = PAL.sky; g.fillRect(-s * 0.4, -s * 0.75, s * 0.8, s * 1.55); },
    laptop: (g, s) => { rr(g, -s * 0.8, -s * 0.2, s * 0.8, s * 0.85, s * 0.06); g.fillStyle = PAL.sky; g.fillRect(-s * 0.7, -s * 0.1, s * 1.4, s * 0.85); g.fillStyle = PAL.grey; g.fillRect(-s, -s * 0.4, s * 2, s * 0.2); },
    server: (g, s) => { for (let i = 0; i < 3; i++) { const c = g.fillStyle; rr(g, -s * 0.75, -s + i * s * 0.68, s * 0.75, -s + i * s * 0.68 + s * 0.58, s * 0.06); g.fillStyle = PAL.lgreen; disc(g, s * 0.5, -s + i * s * 0.68 + s * 0.29, s * 0.07); g.fillStyle = c; } },
    chip: (g, s) => { g.fillRect(-s * 0.6, -s * 0.6, s * 1.2, s * 1.2); for (let i = -2; i <= 2; i++) { g.fillRect(i * s * 0.25 - s * 0.05, s * 0.6, s * 0.1, s * 0.3); g.fillRect(i * s * 0.25 - s * 0.05, -s * 0.9, s * 0.1, s * 0.3); g.fillRect(s * 0.6, i * s * 0.25 - s * 0.05, s * 0.3, s * 0.1); g.fillRect(-s * 0.9, i * s * 0.25 - s * 0.05, s * 0.3, s * 0.1); } },
    cloud: (g, s) => { disc(g, -s * 0.45, -s * 0.1, s * 0.4); disc(g, s * 0.1, s * 0.15, s * 0.55); disc(g, s * 0.55, -s * 0.15, s * 0.38); g.fillRect(-s * 0.45, -s * 0.5, s, s * 0.42); },
    globe: (g, s) => { disc(g, 0, 0, s * 0.95); g.strokeStyle = PAL.cream; g.lineWidth = s * 0.07; g.beginPath(); g.ellipse(0, 0, s * 0.4, s * 0.95, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(-s * 0.95, 0); g.lineTo(s * 0.95, 0); g.stroke(); g.beginPath(); g.moveTo(-s * 0.8, s * 0.45); g.lineTo(s * 0.8, s * 0.45); g.moveTo(-s * 0.8, -s * 0.45); g.lineTo(s * 0.8, -s * 0.45); g.stroke(); },
    coin: (g, s) => { disc(g, 0, 0, s * 0.9); g.fillStyle = PAL.sun; disc(g, 0, 0, s * 0.72); g.fillStyle = PAL.brown; g.fillRect(-s * 0.08, -s * 0.5, s * 0.16, s); g.fillRect(-s * 0.32, -s * 0.08, s * 0.64, s * 0.16); },
    money: (g, s) => { for (let i = 0; i < 3; i++) { const c = g.fillStyle; rr(g, -s + i * s * 0.12, -s * 0.5 + i * s * 0.25, s * 0.8 + i * s * 0.12, s * 0.2 + i * s * 0.25, s * 0.05); g.fillStyle = PAL.cream; disc(g, -s * 0.1 + i * s * 0.12, -s * 0.15 + i * s * 0.25, s * 0.18); g.fillStyle = c; } },
    chartup: (g, s) => { [0.35, 0.65, 1.0, 1.5].forEach((h, i) => g.fillRect(-s * 0.9 + i * s * 0.48, -s, s * 0.36, h * s)); },
    chartdown: (g, s) => { [1.5, 1.0, 0.65, 0.35].forEach((h, i) => g.fillRect(-s * 0.9 + i * s * 0.48, -s, s * 0.36, h * s)); },
    lightbulb: (g, s) => { disc(g, 0, s * 0.25, s * 0.6); poly(g, [[-s * 0.3, -s * 0.2], [s * 0.3, -s * 0.2], [s * 0.22, -s * 0.65], [-s * 0.22, -s * 0.65]]); g.fillStyle = PAL.grey; g.fillRect(-s * 0.22, -s, s * 0.44, s * 0.35); },
    gear: (g, s) => { for (let k = 0; k < 8; k++) { g.save(); g.rotate(k * Math.PI / 4); g.fillRect(-s * 0.15, s * 0.6, s * 0.3, s * 0.35); g.restore(); } disc(g, 0, 0, s * 0.68); g.fillStyle = PAL.cream; disc(g, 0, 0, s * 0.28); },
    lock: (g, s) => { rr(g, -s * 0.65, -s, s * 0.65, s * 0.1, s * 0.1); g.lineWidth = s * 0.2; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(0, s * 0.15, s * 0.42, 0, Math.PI); g.stroke(); },
    document: (g, s) => { poly(g, [[-s * 0.65, -s], [s * 0.65, -s], [s * 0.65, s * 0.6], [s * 0.25, s], [-s * 0.65, s]]); g.fillStyle = PAL.cream; for (let i = 0; i < 4; i++) g.fillRect(-s * 0.45, s * 0.3 - i * s * 0.35, s * 0.9, s * 0.1); },
    picture: (g, s) => { rr(g, -s, -s * 0.8, s, s * 0.8, s * 0.06); g.fillStyle = PAL.sky; g.fillRect(-s * 0.85, -s * 0.65, s * 1.7, s * 1.3); g.fillStyle = PAL.sun; disc(g, s * 0.45, s * 0.25, s * 0.2); g.fillStyle = PAL.dgreen; poly(g, [[-s * 0.85, -s * 0.65], [-s * 0.3, s * 0.2], [s * 0.1, -s * 0.2], [s * 0.4, 0], [s * 0.85, -s * 0.65]]); },
    noise: (g, s) => { rr(g, -s, -s * 0.8, s, s * 0.8, s * 0.06); const r = K.rng(5); for (let i = 0; i < 520; i++) { g.fillStyle = r() < 0.5 ? '#ddd6c8' : '#55504a'; g.fillRect(-s * 0.9 + r() * s * 1.8, -s * 0.7 + r() * s * 1.4, s * 0.06, s * 0.06); } },
    car: (g, s) => { poly(g, [[-s, -s * 0.4], [s, -s * 0.4], [s, 0], [s * 0.5, s * 0.1], [s * 0.25, s * 0.5], [-s * 0.45, s * 0.5], [-s * 0.7, s * 0.05], [-s, 0]]); g.fillStyle = PAL.ink; disc(g, -s * 0.55, -s * 0.45, s * 0.22); disc(g, s * 0.55, -s * 0.45, s * 0.22); },
    truck: (g, s) => { g.fillRect(-s, -s * 0.35, s * 1.25, s * 0.9); poly(g, [[s * 0.3, -s * 0.35], [s, -s * 0.35], [s, s * 0.1], [s * 0.75, s * 0.35], [s * 0.3, s * 0.35]]); g.fillStyle = PAL.ink; disc(g, -s * 0.6, -s * 0.45, s * 0.2); disc(g, s * 0.6, -s * 0.45, s * 0.2); },
    plane: (g, s) => { g.save(); g.rotate(0.35); poly(g, [[-s, -s * 0.1], [s * 0.8, -s * 0.1], [s, 0], [s * 0.8, s * 0.1], [-s, s * 0.1]]); poly(g, [[-s * 0.1, 0], [s * 0.2, 0], [-s * 0.25, s * 0.8], [-s * 0.45, s * 0.8]]); poly(g, [[-s * 0.1, 0], [s * 0.2, 0], [-s * 0.25, -s * 0.8], [-s * 0.45, -s * 0.8]]); poly(g, [[-s, 0], [-s * 0.75, 0], [-s, s * 0.45]]); g.restore(); },
    ship: (g, s) => { poly(g, [[-s, -s * 0.2], [s, -s * 0.2], [s * 0.7, -s * 0.75], [-s * 0.7, -s * 0.75]]); g.fillRect(-s * 0.5, -s * 0.2, s * 0.9, s * 0.45); g.fillRect(-s * 0.2, s * 0.25, s * 0.25, s * 0.4); },
    tree: (g, s) => { disc(g, 0, s * 0.25, s * 0.65); g.fillStyle = PAL.brown; g.fillRect(-s * 0.12, -s, s * 0.24, s * 0.75); },
    plant: (g, s) => { g.beginPath(); g.ellipse(-s * 0.3, s * 0.2, s * 0.22, s * 0.5, 0.6, 0, 7); g.fill(); g.beginPath(); g.ellipse(s * 0.3, s * 0.25, s * 0.22, s * 0.5, -0.6, 0, 7); g.fill(); g.fillRect(-s * 0.04, -s * 0.5, s * 0.08, s * 0.8); g.fillStyle = PAL.orange; poly(g, [[-s * 0.4, -s], [s * 0.4, -s], [s * 0.5, -s * 0.45], [-s * 0.5, -s * 0.45]]); },
    sun: (g, s) => { disc(g, 0, 0, s * 0.5); g.lineWidth = s * 0.12; g.strokeStyle = g.fillStyle; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.65, Math.sin(a) * s * 0.65); g.lineTo(Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95); g.stroke(); } },
    water: (g, s) => { g.beginPath(); g.moveTo(0, s); g.quadraticCurveTo(s * 0.75, -s * 0.05, s * 0.6, -s * 0.4); g.arc(0, -s * 0.35, s * 0.6, 0, Math.PI, true); g.quadraticCurveTo(-s * 0.75, -s * 0.05, 0, s); g.fill(); },
    bolt: (g, s) => { poly(g, [[s * 0.15, s], [-s * 0.6, -s * 0.1], [-s * 0.05, -s * 0.1], [-s * 0.2, -s], [s * 0.6, s * 0.15], [s * 0.05, s * 0.15]]); },
    battery: (g, s) => { rr(g, -s * 0.9, -s * 0.5, s * 0.75, s * 0.5, s * 0.08); g.fillRect(s * 0.75, -s * 0.2, s * 0.2, s * 0.4); g.fillStyle = PAL.lgreen; g.fillRect(-s * 0.78, -s * 0.38, s * 1.0, s * 0.76); },
    heart: (g, s) => { g.beginPath(); g.moveTo(0, -s * 0.85); g.bezierCurveTo(-s * 1.2, 0, -s * 0.6, s, 0, s * 0.4); g.bezierCurveTo(s * 0.6, s, s * 1.2, 0, 0, -s * 0.85); g.fill(); },
    brain: (g, s) => { for (const [x, y, r] of [[-0.35, 0.25, 0.42], [0.3, 0.3, 0.45], [-0.3, -0.25, 0.4], [0.32, -0.22, 0.42]]) disc(g, x * s, y * s, r * s); g.strokeStyle = PAL.cream; g.lineWidth = s * 0.06; g.beginPath(); g.moveTo(0, s * 0.7); g.lineTo(0, -s * 0.65); g.stroke(); },
    magnifier: (g, s) => { g.lineWidth = s * 0.22; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(-s * 0.15, s * 0.15, s * 0.55, 0, 7); g.stroke(); g.beginPath(); g.moveTo(s * 0.25, -s * 0.25); g.lineTo(s * 0.85, -s * 0.85); g.stroke(); },
    clock: (g, s) => { disc(g, 0, 0, s * 0.95); g.fillStyle = PAL.cream; disc(g, 0, 0, s * 0.78); g.strokeStyle = PAL.ink; g.lineWidth = s * 0.1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, s * 0.55); g.moveTo(0, 0); g.lineTo(s * 0.4, -s * 0.2); g.stroke(); },
    check: (g, s) => { g.lineWidth = s * 0.3; g.strokeStyle = g.fillStyle; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * 0.75, 0); g.lineTo(-s * 0.2, -s * 0.6); g.lineTo(s * 0.8, s * 0.6); g.stroke(); },
    cross: (g, s) => { g.lineWidth = s * 0.3; g.strokeStyle = g.fillStyle; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s * 0.65, -s * 0.65); g.lineTo(s * 0.65, s * 0.65); g.moveTo(s * 0.65, -s * 0.65); g.lineTo(-s * 0.65, s * 0.65); g.stroke(); },
    warning: (g, s) => { poly(g, [[0, s * 0.95], [s, -s * 0.8], [-s, -s * 0.8]]); g.fillStyle = PAL.cream; g.fillRect(-s * 0.08, -s * 0.2, s * 0.16, s * 0.65); disc(g, 0, -s * 0.48, s * 0.1); },
    arrow: (g, s) => { poly(g, [[-s, -s * 0.22], [s * 0.3, -s * 0.22], [s * 0.3, -s * 0.55], [s, 0], [s * 0.3, s * 0.55], [s * 0.3, s * 0.22], [-s, s * 0.22]]); },
    book: (g, s) => { poly(g, [[0, -s * 0.75], [-s, -s * 0.5], [-s, s * 0.75], [0, s * 0.5]]); poly(g, [[0, -s * 0.75], [s, -s * 0.5], [s, s * 0.75], [0, s * 0.5]]); },
    cup: (g, s) => { poly(g, [[-s * 0.6, s * 0.6], [s * 0.6, s * 0.6], [s * 0.45, -s * 0.8], [-s * 0.45, -s * 0.8]]); g.lineWidth = s * 0.15; g.strokeStyle = g.fillStyle; g.beginPath(); g.arc(s * 0.62, s * 0.05, s * 0.28, -1.4, 1.4); g.stroke(); },
  };
  let K;   // set when the kit is loaded (build)
  function disc(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
  function rr(g, x0, y0, x1, y1, r) { g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x1 - r, y0); g.quadraticCurveTo(x1, y0, x1, y0 + r); g.lineTo(x1, y1 - r); g.quadraticCurveTo(x1, y1, x1 - r, y1); g.lineTo(x0 + r, y1); g.quadraticCurveTo(x0, y1, x0, y1 - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.fill(); }
  window.STAGE_ICONS = Object.keys(ICONS);   // the renderer can list them

  const pieces = (Array.isArray(C.pieces) ? C.pieces : []).slice(0, 4).map((p, i, a) => ({
    icon: ICONS[p.icon] ? p.icon : 'document', label: String(p.label || '').toUpperCase().slice(0, 14),
    color: COLORS.includes(p.color) ? p.color : ['blue', 'red', 'green', 'teal'][i % 4],
    at: [Math.max(0.2, Number((p.at || [])[0]) || (0.3 + i * Math.min(1.2, (D - 1.5) / a.length))), Number((p.at || [])[1]) || 99],
    slot: Number.isInteger(p.slot) ? p.slot : i,   // pieces with the same slot take turns in one spot (this becomes that)
  }));
  const SLOTS = [...new Set(pieces.map((p) => p.slot))];
  if (!pieces.length) pieces.push({ icon: 'document', label: '', color: 'blue', at: [0.4, 99] });

  window.STYLES[NAME] = {
    name: 'Paper Pop-Up beat', duration: D, width: W, height: H, fps: 30, samples: 32, shutter: 0.5,
    fonts: [`900 120px ${SERIF}`, `600 60px ${SERIF}`, `800 54px ${SERIF}`],
    finish: { exposure: 1.05, vignette: 0.55, grain: 0.03, contrast: 1.06, sat: 0.95, lift: [0.025, 0.015, 0.005], gain: [1.04, 1.0, 0.93] },

    build(S) {
      const T = S.THREE, scene = S.scene; K = S.K;
      const PW = 1.0, PD = 1.3, Y0 = 0.062;
      scene.background = new T.Color('#0c0907'); scene.fog = new T.Fog('#0c0907', 3.2, 7.5);

      const wood = K.canvas(1024, 1024, (g, w, h) => {
        const r = K.rng(7); const grd = g.createLinearGradient(0, 0, w, 0); grd.addColorStop(0, '#5a3a22'); grd.addColorStop(1, '#4a2f1c');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) { const y = r() * h, a = 0.04 + r() * 0.1, dark = r() < 0.6;
          g.strokeStyle = dark ? `rgba(30,16,8,${a})` : `rgba(150,100,60,${a})`; g.lineWidth = 0.5 + r() * 2.5;
          g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.006 + i) * 8 + Math.sin(x * 0.02 + i * 3) * 2); g.stroke(); }
      });
      wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(2.5, 2.5);
      const table = new T.Mesh(new T.PlaneGeometry(12, 12), new T.MeshStandardMaterial({ map: wood, roughness: 0.55 }));
      table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
      const cloth = new T.MeshStandardMaterial({ color: PAL.cloth, roughness: 0.9 }), block = new T.MeshStandardMaterial({ color: '#e8dcc2', roughness: 0.95 });
      for (const s of [-1, 1]) {
        const cover = new T.Mesh(new T.BoxGeometry(PW + 0.05, 0.014, PD + 0.07), cloth); cover.position.set(s * (PW + 0.05) / 2, 0.007, 0); cover.castShadow = cover.receiveShadow = true; scene.add(cover);
        const pages = new T.Mesh(new T.BoxGeometry(PW - 0.01, Y0 - 0.016, PD), block); pages.position.set(s * (PW / 2 + 0.005), 0.014 + (Y0 - 0.016) / 2, 0); pages.castShadow = pages.receiveShadow = true; scene.add(pages);
      }

      // page prints: paper grain + spine shading, the backdrop, the caption
      const PX = 1024, PY = Math.round(1024 * PD / PW);
      const paper = (g, w, h, spineRight, seed) => { g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h); const r = K.rng(seed);
        for (let i = 0; i < 1600; i++) { g.fillStyle = r() < 0.5 ? 'rgba(120,90,50,0.05)' : 'rgba(255,255,255,0.08)'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }
        const gx = spineRight ? w : 0, gr = g.createLinearGradient(gx, 0, spineRight ? w - 160 : 160, 0); gr.addColorStop(0, 'rgba(70,45,20,0.35)'); gr.addColorStop(1, 'rgba(70,45,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
      const backdrop = (g, w, h, y0, y1) => { const kind = C.backdrop || 'plain';
        if (kind === 'field') { g.fillStyle = '#a9c98a'; g.fillRect(0, y0, w, y1 - y0); g.strokeStyle = PAL.lgreen; g.lineWidth = 18; for (let y = y0 + 40; y < y1; y += 120) { g.beginPath(); g.moveTo(40, y); g.lineTo(w - 40, y); g.stroke(); } }
        else if (kind === 'tiles') for (let i = 0; i < 8; i++) for (let y = y0, j = 0; y < y1 - 20; y += 110, j++) { g.fillStyle = (i + j) % 2 ? '#c8714a' : '#e0a37a'; g.fillRect(40 + i * (w - 80) / 8, y, (w - 80) / 8 - 6, 104); }
        else if (kind === 'sky') { const sk = g.createLinearGradient(0, y0, 0, y1); sk.addColorStop(0, '#f6d7a3'); sk.addColorStop(1, '#9cc7dd'); g.fillStyle = sk; g.fillRect(30, y0, w - 60, y1 - y0); }
        else if (kind === 'grid') { g.strokeStyle = 'rgba(59,111,176,0.35)'; g.lineWidth = 6; for (let x = 40; x < w; x += 80) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); } for (let y = y0; y < y1; y += 80) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 30, y); g.stroke(); } } };
      const title = Array.isArray(C.title) ? C.title.slice(0, 2) : [String(C.title || '')];
      const fitFont = (g, text, weight, size, maxW) => { let s = size; do { g.font = `${weight} ${s}px ${SERIF}`; s -= 4; } while (g.measureText(text).width > maxW && s > 30); return s + 4; };
      const caption = (g, w, h, x, y, maxW, big) => {   // kicker, title (1-2 lines), line, red rule
        g.textBaseline = 'alphabetic';
        g.fillStyle = PAL.red; fitFont(g, String(C.kicker || '').toUpperCase(), 800, big ? 66 : 64, maxW); g.fillText(String(C.kicker || '').toUpperCase(), x, y);
        let yy = y; const ts = Math.min(...title.map((t) => fitFont(g, t, 900, big ? 168 : 150, maxW)));
        g.fillStyle = PAL.ink; for (const t of title) { yy += ts * 1.02; g.font = `900 ${ts}px ${SERIF}`; g.fillText(t, x, yy); }
        // the line: the largest size (down to 70%) at which it fits in at most two lines
        g.fillStyle = '#3f352d'; const words = String(C.line || '').split(' ').filter(Boolean);
        const wrap = (size) => { g.font = `600 ${size}px ${SERIF}`; const out = ['']; for (const wd of words) { const tr = (out[out.length - 1] + ' ' + wd).trim();
          if (g.measureText(tr).width <= maxW || !out[out.length - 1]) out[out.length - 1] = tr; else out.push(wd); } return out; };
        let ls = big ? 72 : 64, lines = wrap(ls);
        while ((lines.length > 2 || lines.some((ln) => g.measureText(ln).width > maxW)) && ls > (big ? 50 : 44)) { ls -= 2; lines = wrap(ls); }
        lines = lines.slice(0, 2); g.font = `600 ${ls}px ${SERIF}`;
        yy += ls * 0.35; for (const ln of lines) { yy += ls * 1.18; g.fillText(ln, x, yy); }
        g.strokeStyle = PAL.red; g.lineWidth = 9; g.beginPath(); g.moveTo(x, yy + 36); g.lineTo(x + 240, yy + 36); g.stroke(); };
      const pageMat = (draw) => new T.MeshStandardMaterial({ map: K.canvas(PX, PY, draw), roughness: 0.92 });
      const flat = (draw, x) => { const m = new T.Mesh(new T.PlaneGeometry(PW, PD), pageMat(draw)); m.rotation.x = -Math.PI / 2; m.position.set(x, Y0, 0); m.receiveShadow = true; scene.add(m); };
      if (PORTRAIT) {   // right page: backdrop behind, caption printed big along the front edge (bottom of the frame)
        flat((g, w, h) => { paper(g, w, h, true, 11); }, -PW / 2);
        flat((g, w, h) => { paper(g, w, h, false, 21); backdrop(g, w, h, h * 0.03, h * 0.5); caption(g, w, h, 150, h * 0.6, w - 290, true); }, PW / 2);
      } else {
        flat((g, w, h) => { paper(g, w, h, true, 11); caption(g, w, h, 110, h * 0.3, w - 190, false); }, -PW / 2);
        flat((g, w, h) => { paper(g, w, h, false, 21); backdrop(g, w, h, h * 0.03, h * 0.97); }, PW / 2);
      }

      // pop-up pieces: a card panel with a stand tab, the icon printed big, its label under it
      const n = SLOTS.length, span = PORTRAIT ? 0.8 : 0.9, cw = Math.min(n === 1 ? 0.56 : 0.42, (span - 0.04 * (n - 1)) / n), ch = cw * 1.22;
      const zRow = PORTRAIT ? -0.1 : 0.1;
      const shape = () => { const s = new T.Shape(), r = cw * 0.06, x0 = -cw / 2, x1 = cw / 2, y0 = cw * 0.1, y1 = ch;
        s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1);
        s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
        const tab = new T.Shape(); tab.moveTo(-cw * 0.12, 0); tab.lineTo(cw * 0.12, 0); tab.lineTo(cw * 0.12, y0 + 0.002); tab.lineTo(-cw * 0.12, y0 + 0.002); tab.closePath(); return [s, tab]; };
      const step = n > 1 ? (span - cw) / (n - 1) : 0;
      const placed = pieces.map((p, i) => {
        const card = K.card(shape(), { color: PAL.cream, print: (g) => {   // the icon, centred in the card's upper part
          g.save(); g.translate(0, ch * 0.6); g.fillStyle = PAL[p.color]; ICONS[p.icon](g, cw * 0.34); g.restore(); } });
        const k = SLOTS.indexOf(p.slot), x = n > 1 ? PW / 2 - span / 2 + cw / 2 + k * step : PW / 2;
        const pv = new T.Group(); pv.position.set(x, 0.0015 + Y0, zRow);
        pv.add(card); scene.add(pv);
        const tag = p.label ? K.card((() => { const s = new T.Shape(), lw = cw * 0.92, lh = cw * 0.2; s.moveTo(-lw / 2, 0); s.lineTo(lw / 2, 0); s.lineTo(lw / 2, lh); s.lineTo(-lw / 2, lh); s.closePath(); return s; })(),
          { color: PAL[p.color], print: (g, info) => { g.save(); g.translate(0, cw * 0.1); g.scale(1 / info.px, -1 / info.px); g.fillStyle = PAL.cream;
            let s = Math.round(cw * 0.13 * info.px); g.textAlign = 'center'; g.textBaseline = 'middle'; do { g.font = `800 ${s}px ${SERIF}`; s -= 2; } while (g.measureText(p.label).width > cw * 0.85 * info.px && s > 8); g.fillText(p.label, 0, 0); g.restore(); } }) : null;
        if (tag) { tag.position.set(0, cw * 0.12, 0.004); card.add(tag); }
        return { pv, card, ...p, x: pv.position.x };
      });

      // arrows between consecutive pieces (flat card arrows lying on the page, rising with the later piece)
      const arrows = [];
      const firstIn = SLOTS.map((sl) => placed.find((q) => q.slot === sl));   // one arrow between neighbouring slots
      if (C.flow && firstIn.length > 1) for (let i = 0; i < firstIn.length - 1; i++) {
        const a = firstIn[i], b = firstIn[i + 1]; const len = Math.max(0.03, b.x - a.x - cw * 0.9);
        const s = new T.Shape(); s.moveTo(-len / 2, -0.012); s.lineTo(len / 2 - 0.03, -0.012); s.lineTo(len / 2 - 0.03, -0.03); s.lineTo(len / 2, 0); s.lineTo(len / 2 - 0.03, 0.03); s.lineTo(len / 2 - 0.03, 0.012); s.lineTo(-len / 2, 0.012); s.closePath();
        const ar = K.card(s, { color: PAL.red, depth: 0.003 }); const pv = new T.Group(); pv.position.set((a.x + b.x) / 2, Y0 + 0.003, zRow + 0.12); pv.rotation.x = -Math.PI / 2; pv.add(ar); scene.add(pv);
        arrows.push({ pv, at: b.at });
      }

      // lights: the reference's warm key, hemisphere fill and cool rim
      const key = new T.SpotLight('#ffc485', 62, 0, 0.62, 0.7, 2); key.position.set(-1.45, 2.7, 1.05); key.target.position.set(0.3, 0, -0.1); scene.add(key, key.target);
      key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0003; key.shadow.normalBias = 0.015; key.shadow.camera.near = 0.8; key.shadow.camera.far = 7;
      S.softLight(key, 0.28); scene.add(new T.HemisphereLight('#ffe0bf', '#24160c', 0.45));
      const rim = new T.DirectionalLight('#9db3ff', 0.5); rim.position.set(2.2, 1.6, -2.4); scene.add(rim);

      const rise = (q, t) => K.seg(t, q.at[0], q.at[0] + 0.6) * (1 - K.seg(t, q.at[1], q.at[1] + 0.5));
      this._timing = { placed, rise };
      return function update(t) {
        for (const q of placed) { const u = rise(q, t); q.pv.visible = u > 0.002; q.pv.rotation.x = -(Math.PI / 2) * (1 - K.back(u, 1.4)); }
        for (const a of arrows) { const u = K.seg(t, a.at[0] - 0.3, a.at[0] + 0.2); a.pv.visible = u > 0.01; a.pv.scale.set(Math.max(0.01, u), 1, 1); }
        // camera: framed by the template. Landscape: the open book; portrait: the right page, pieces and caption.
        const push = K.smooth(K.seg(t, 0, D)), drift = Math.sin(t * 0.45) * 0.02;
        if (PORTRAIT) {
          S.cam.pos.set(0.5 + drift, K.lerp(2.3, 2.2, push), K.lerp(1.3, 1.2, push));
          S.cam.target.set(0.5, 0.1, -0.06); S.cam.focus = new T.Vector3(0.5, 0.15, zRow); S.cam.fov = 40; S.cam.aperture = 0.006;
        } else {
          S.cam.pos.set(0.02 + drift, K.lerp(1.72, 1.64, push), K.lerp(1.42, 1.32, push));
          S.cam.target.set(0.04 + drift * 0.4, 0.1, 0.06); S.cam.focus = new T.Vector3(0.45, 0.2, zRow); S.cam.fov = 40; S.cam.aperture = 0.007;
        }
      };
    },

    sound(k) {
      const tm = this._timing;
      k.bed('room', 0, D, { gain: 1 }); k.bed('hum', 0, D, { gain: 1 });
      if (tm) for (const q of tm.placed) {
        k.play('pop', q.at[0] + 0.56, { gain: 0.8, f: 260, pan: K.clamp((q.x - 0.5) * 1.2, -0.8, 0.8) });
        if (q.at[1] < D) k.play('snap', q.at[1] + 0.1, { gain: 0.3, minor: true });
      }
      k.melody([[0.3, 'E5'], [0.75, 'G5'], [1.2, 'C6']], { gain: 0.45, pan: -0.2 });
      k.play('chime', Math.max(0.5, D - 1.2), { gain: 0.45, f: 'C7' });
    },
  };
})();
