/* sound.js - our own synthesised sound kit (Web Audio, no samples).
 *
 * A style scores itself with sound(k):
 *   k.play(name, t, { gain, pan, f, dur, minor })   one-shot at timeline time t (seconds)
 *   k.bed(name, t0, t1, { gain })                     looping bed from t0 to t1
 *   k.melody([[t, 'E5'], ...], { voice, gain, pan })  notes
 * Voices: flip, land, pop, snap, tick, rustle, whoosh, thump, chime, musicbox, pluck.
 * Beds:   room, hum.
 *
 * SOUND.live(score, fromT, { voiceover }) -> stop()        plays in the browser from fromT
 * SOUND.renderOffline(score, dur, sr, { voiceover }) -> ArrayBuffer (16-bit stereo WAV)
 * In voiceover mode minor sounds play at 60%, beds and music are dropped, all a little lower.
 */
(function () {
  const rng = (seed) => { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
  const NOTES = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };
  const hz = (f) => {
    if (typeof f === 'number') return f;
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(f); if (!m) return 440;
    const n = NOTES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) - 4) * 12;
    return 440 * Math.pow(2, n / 12);
  };

  function buffers(c) {
    if (c._kit) return c._kit;
    const sr = c.sampleRate, n = sr * 3, r = rng(1234);
    const white = c.createBuffer(1, n, sr), wd = white.getChannelData(0);
    for (let i = 0; i < n; i++) wd[i] = r() * 2 - 1;
    const pink = c.createBuffer(1, n, sr), pd = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = r() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
    // smooth the loop seam
    const fade = Math.floor(sr * 0.05);
    for (const d of [wd, pd]) for (let i = 0; i < fade; i++) { const a = i / fade; d[n - fade + i] = d[n - fade + i] * (1 - a) + d[i] * a; }
    return (c._kit = { white, pink });
  }

  // envelope on a GainNode: points [[dt, value], ...] relative to t
  function env(c, t, pts, peak) {
    const g = c.createGain(); g.gain.setValueAtTime(0, t);
    for (const [dt, v] of pts) g.gain.linearRampToValueAtTime(Math.max(0, v * peak), t + dt);
    return g;
  }
  function noise(c, t, dur, kind = 'white', seed = 0) {
    const s = c.createBufferSource(); s.buffer = buffers(c)[kind]; s.loop = true;
    s.start(t, (seed * 0.37) % 2.5); s.stop(t + dur + 0.05); return s;
  }
  function filt(c, type, f, q = 0.7) { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; }
  function osc(c, t, dur, f, type = 'sine') { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + dur + 0.05); return o; }
  const chain = (...n) => { for (let i = 0; i < n.length - 1; i++) n[i].connect(n[i + 1]); return n[n.length - 1]; };

  const VOICES = {
    flip(c, out, t, o, seed) {               // a page lifting and sweeping over
      const d = o.dur || 0.75, bp = filt(c, 'bandpass', 600, 0.8);
      bp.frequency.setValueAtTime(500, t); bp.frequency.exponentialRampToValueAtTime(3400, t + d * 0.35); bp.frequency.exponentialRampToValueAtTime(900, t + d);
      chain(noise(c, t, d, 'white', seed), bp, env(c, t, [[0.04, 0.5], [d * 0.3, 1], [d * 0.7, 0.45], [d, 0]], o.gain), out);
      const lo = filt(c, 'lowpass', 500);
      chain(noise(c, t, d, 'pink', seed + 1), lo, env(c, t, [[0.08, 0.6], [d * 0.6, 0.4], [d, 0]], o.gain * 0.8), out);
    },
    land(c, out, t, o, seed) {               // a page settling flat
      chain(noise(c, t, 0.25, 'pink', seed), filt(c, 'lowpass', 900), env(c, t, [[0.008, 1], [0.08, 0.35], [0.25, 0]], o.gain), out);
      const s = osc(c, t, 0.2, 95); s.frequency.exponentialRampToValueAtTime(55, t + 0.2);
      chain(s, env(c, t, [[0.005, 0.6], [0.2, 0]], o.gain), out);
    },
    pop(c, out, t, o, seed) {                // a card snapping upright
      const f = hz(o.f || 240);
      chain(noise(c, t, 0.03, 'white', seed), filt(c, 'highpass', 2200), env(c, t, [[0.002, 1], [0.025, 0]], o.gain * 0.7), out);
      const b = osc(c, t, 0.12, f * 1.6, 'triangle'); b.frequency.exponentialRampToValueAtTime(f, t + 0.06);
      chain(b, env(c, t, [[0.004, 0.55], [0.12, 0]], o.gain), out);
    },
    snap(c, out, t, o, seed) {
      chain(noise(c, t, 0.02, 'white', seed), filt(c, 'bandpass', 3800, 1.2), env(c, t, [[0.001, 1], [0.018, 0]], o.gain), out);
    },
    tick(c, out, t, o) { chain(osc(c, t, 0.05, hz(o.f || 1400)), env(c, t, [[0.002, 1], [0.04, 0]], o.gain * 0.5), out); },
    rustle(c, out, t, o, seed) {
      const d = o.dur || 0.35;
      chain(noise(c, t, d, 'white', seed), filt(c, 'bandpass', 2600, 0.6), env(c, t, [[d * 0.3, 0.6], [d, 0]], o.gain), out);
    },
    whoosh(c, out, t, o, seed) {
      const d = o.dur || 0.6, bp = filt(c, 'bandpass', 300, 1.1);
      bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(2200, t + d * 0.6); bp.frequency.exponentialRampToValueAtTime(600, t + d);
      chain(noise(c, t, d, 'pink', seed), bp, env(c, t, [[d * 0.55, 1], [d, 0]], o.gain), out);
    },
    thump(c, out, t, o) {
      const s = osc(c, t, 0.3, 120); s.frequency.exponentialRampToValueAtTime(42, t + 0.25);
      chain(s, env(c, t, [[0.004, 1], [0.3, 0]], o.gain), out);
    },
    chime(c, out, t, o) {                    // small bell
      const f = hz(o.f || 'E6'), d = o.dur || 1.8;
      [[1, 1], [2.76, 0.4], [5.4, 0.18], [8.9, 0.07]].forEach(([m, a]) =>
        chain(osc(c, t, d, f * m), env(c, t, [[0.003, a], [d * 0.25 / m, a * 0.45], [d / Math.sqrt(m), 0]], o.gain * 0.5), out));
    },
    musicbox(c, out, t, o) {                 // tine: bright attack, long ring
      const f = hz(o.f || 'C5'), d = o.dur || 1.4;
      [[1, 1], [2, 0.18], [3.01, 0.12], [5.98, 0.05]].forEach(([m, a]) =>
        chain(osc(c, t, d, f * m), env(c, t, [[0.002, a], [0.05, a * 0.6], [d / m, 0]], o.gain * 0.35), out));
    },
    clink(c, out, t, o) {                    // glass touching glass or stone
      const f = hz(o.f || 'E7'), d = o.dur || 0.7;
      chain(noise(c, t, 0.01, 'white', 3), filt(c, 'highpass', 5000), env(c, t, [[0.001, 0.5], [0.008, 0]], o.gain), out);
      [[1, 1], [2.32, 0.45], [4.25, 0.22], [6.63, 0.1]].forEach(([m, a]) =>
        chain(osc(c, t, d, f * m), env(c, t, [[0.001, a], [d / Math.sqrt(m * 2), 0]], o.gain * 0.3), out));
    },
    pour(c, out, t, o, seed) {               // a thin stream running into liquid
      const d = o.dur || 2, bp = filt(c, 'bandpass', 1400, 0.7), g = env(c, t, [[0.15, 1], [d - 0.25, 0.85], [d, 0]], o.gain * 0.8);
      const trem = c.createGain(); trem.gain.value = 0.7;
      const lfo = osc(c, t, d, 7.5); const depth = c.createGain(); depth.gain.value = 0.3; lfo.connect(depth); depth.connect(trem.gain);
      chain(noise(c, t, d, 'white', seed), bp, trem, g, out);
      chain(noise(c, t, d, 'pink', seed + 2), filt(c, 'lowpass', 500), env(c, t, [[0.2, 0.7], [d - 0.2, 0.6], [d, 0]], o.gain * 0.6), out);
    },
    drop(c, out, t, o) {                     // a drop landing: plink
      const s = osc(c, t, 0.2, 700); s.frequency.exponentialRampToValueAtTime(hz(o.f || 1900), t + 0.04);
      chain(s, env(c, t, [[0.003, 1], [0.15, 0]], o.gain * 0.45), out);
    },
    slosh(c, out, t, o, seed) {              // liquid shaken in a closed jar
      const d = o.dur || 1.2, g = c.createGain(); g.gain.value = 0;
      const rate = o.rate || 9; for (let k = 0; k < d * rate; k++) { const tk = t + k / rate; g.gain.setValueAtTime(0, tk); g.gain.linearRampToValueAtTime(o.gain, tk + 0.03); g.gain.linearRampToValueAtTime(0.1 * o.gain, tk + 0.09); }
      g.gain.linearRampToValueAtTime(0, t + d);
      chain(noise(c, t, d, 'pink', seed), filt(c, 'lowpass', 900), g, out);
      chain(noise(c, t, d, 'white', seed + 1), filt(c, 'bandpass', 2600, 1.5), env(c, t, [[0.1, 0.25], [d, 0]], o.gain), out);
    },
    clank(c, out, t, o) {                    // a steel lid seating
      const f = hz(o.f || 520);
      chain(noise(c, t, 0.02, 'white', 5), filt(c, 'bandpass', 3000, 1), env(c, t, [[0.001, 0.8], [0.02, 0]], o.gain), out);
      [[1, 1], [2.76, 0.5], [5.4, 0.25]].forEach(([m, a]) => chain(osc(c, t, 0.5, f * m), env(c, t, [[0.002, a], [0.45 / m, 0]], o.gain * 0.25), out));
    },
    pluck(c, out, t, o) {
      const f = hz(o.f || 'G4'), d = o.dur || 0.9, lp = filt(c, 'lowpass', f * 6);
      lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + d * 0.5);
      chain(osc(c, t, d, f, 'triangle'), lp, env(c, t, [[0.004, 1], [d, 0]], o.gain * 0.4), out);
    },
  };

  const BEDS = {
    room(c, out, t0, t1, o, seed) {          // quiet room tone
      const d = t1 - t0;
      chain(noise(c, t0, d, 'pink', seed), filt(c, 'lowpass', 420), env(c, t0, [[Math.min(1, d / 3), 1], [d - Math.min(1, d / 3), 1], [d, 0]], o.gain * 0.25), out);
    },
    pad(c, out, t0, t1, o) {                 // soft held chord, o.notes = ['C3', 'G3', 'E4']
      const d = t1 - t0, lp = filt(c, 'lowpass', 900), g = env(c, t0, [[Math.min(2, d / 3), 1], [d - Math.min(2, d / 3), 1], [d, 0]], o.gain * 0.06);
      chain(lp, g, out);
      (o.notes || ['C3', 'G3', 'E4']).forEach((n) => [-6, 6].forEach((cents) => { const v = osc(c, t0, d, hz(n), 'triangle'); v.detune.value = cents; v.connect(lp); }));
    },
    hum(c, out, t0, t1, o) {                  // a lamp's faint mains hum
      const d = t1 - t0;
      [[100, 1], [200, 0.35], [300, 0.12]].forEach(([f, a]) =>
        chain(osc(c, t0, d, f), env(c, t0, [[1, a], [d - 1, a], [d, 0]], o.gain * 0.02), out));
    },
  };

  function score(c, master, fn, fromT, base, vo) {
    let seed = 1, minorDepth = 0;
    const place = (t) => base + (t - fromT);
    const out = (o) => {
      let node = master;
      if (o.pan) { const p = c.createStereoPanner(); p.pan.value = o.pan; p.connect(node); node = p; }
      return node;
    };
    const k = {
      play(name, t, o = {}) {
        const v = VOICES[name]; if (!v || t < fromT - 0.02) return;
        const minor = o.minor || minorDepth > 0;
        const g = Object.assign({ gain: 1 }, o);
        g.gain *= vo ? (minor ? 0.6 : 0.85) : 1;
        v(c, out(o), Math.max(c.currentTime, place(t)), g, seed++);
      },
      bed(name, t0, t1, o = {}) {
        if (vo || !BEDS[name] || t1 <= fromT) return;
        const a = Math.max(t0, fromT);
        BEDS[name](c, out(o), place(a), place(t1), Object.assign({ gain: 1 }, o), seed++);
      },
      melody(notes, o = {}) {
        if (vo) return;
        for (const [t, f, d] of notes) k.play(o.voice || 'musicbox', t, Object.assign({}, o, { f, dur: d || o.dur }));
      },
      withMinor(f) { minorDepth++; try { f(); } finally { minorDepth--; } },
    };
    fn(k);
  }

  function masterChain(c, dest) {
    const g = c.createGain(); g.gain.value = 0.8;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.004; comp.release.value = 0.2;
    g.connect(comp); comp.connect(dest); return g;
  }

  function wav(buf) {
    const ch = buf.numberOfChannels, n = buf.length, sr = buf.sampleRate;
    const ab = new ArrayBuffer(44 + n * ch * 2), v = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); v.setUint32(4, 36 + n * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ch, true); v.setUint32(24, sr, true);
    v.setUint32(28, sr * ch * 2, true); v.setUint16(32, ch * 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * ch * 2, true);
    const data = []; for (let i = 0; i < ch; i++) data.push(buf.getChannelData(i));
    let o = 44;
    for (let i = 0; i < n; i++) for (let j = 0; j < ch; j++) { const s = Math.max(-1, Math.min(1, data[j][i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true); o += 2; }
    return ab;
  }

  const SOUND = {
    live(fn, fromT = 0, opts = {}) {
      const c = new (window.AudioContext || window.webkitAudioContext)();
      const master = masterChain(c, c.destination);
      score(c, master, fn, fromT, c.currentTime + 0.05, !!opts.voiceover);
      return () => { try { c.close(); } catch (e) { /* closed */ } };
    },
    async renderOffline(fn, duration, sr = 48000, opts = {}) {
      const c = new OfflineAudioContext(2, Math.ceil(duration * sr), sr);
      const master = masterChain(c, c.destination);
      score(c, master, fn, 0, 0, !!opts.voiceover);
      return wav(await c.startRendering());
    },
    hz,
  };
  window.SOUND = SOUND;
})();
