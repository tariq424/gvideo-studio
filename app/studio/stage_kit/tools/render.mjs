// render.mjs - render a style to stills or an MP4 with headless Chrome + ffmpeg. No npm packages.
//
//   node tools/render.mjs --style paper-popup --stills 0.8,2.6,4.1,6,9.8 --out out/stills
//   node tools/render.mjs --style paper-popup --video out/paper-popup.mp4 [--samples 32] [--fps 30]
//
// Serves the project folder on 127.0.0.1, opens player.html?headless in Chrome (GPU on),
// calls window.renderFrame(t) per frame and pipes the JPEGs into ffmpeg, then renders the
// sound score offline (window.renderAudio) and muxes it in at about -15 LUFS.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, all) => (v.startsWith('--') ? [...a, [v.slice(2), all[i + 1] && !all[i + 1].startsWith('--') ? all[i + 1] : true]] : a), []));
const STYLE = args.style || 'paper-popup';
const CHROME = args.chrome || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find((p) => fs.existsSync(p));
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------------------------------------------------------------- static server
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const p = path.normalize(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
  if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const PORT = server.address().port;

// ---------------------------------------------------------------- chrome
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'popup-chrome-'));
const DBG = 9300 + Math.floor(Math.random() * 500);
const url = `http://127.0.0.1:${PORT}/player.html?style=${encodeURIComponent(STYLE)}&headless=1`;
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${DBG}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--window-size=1920,1080', '--hide-scrollbars', '--mute-audio', '--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=d3d11', '--enable-unsafe-webgpu', url], { stdio: 'ignore' });
let finished = false;
const cleanup = () => { try { chrome.kill(); } catch {} server.close(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true }); } catch {} }, 1500); };
process.on('exit', () => { if (!finished) cleanup(); });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 100 && !target; i++) {
  await sleep(200);
  try { target = (await (await fetch(`http://127.0.0.1:${DBG}/json/list`)).json()).find((x) => x.type === 'page' && x.url.includes('player.html')); } catch {}
}
if (!target) throw new Error('Chrome did not open the page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((ok, bad) => { ws.onopen = ok; ws.onerror = bad; });
let nextId = 1; const waiting = new Map();
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && waiting.has(msg.id)) { const { ok, bad } = waiting.get(msg.id); waiting.delete(msg.id); msg.error ? bad(new Error(msg.error.message)) : ok(msg.result); }
  else if (msg.method === 'Runtime.consoleAPICalled') log('page:', msg.params.args.map((a) => a.value ?? a.description).join(' '));
  else if (msg.method === 'Runtime.exceptionThrown') log('PAGE ERROR:', msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
};
const send = (method, params = {}) => new Promise((ok, bad) => { const id = nextId++; waiting.set(id, { ok, bad }); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
await send('Runtime.enable');
for (let i = 0; i < 300; i++) { if (await evaluate('window.READY === true').catch(() => false)) break; if (i === 299) throw new Error('page never became READY'); await sleep(200); }
const DURATION = await evaluate('window.DURATION');
const FPS = Number(args.fps || (await evaluate('window.FPS')));
log(`ready: style=${STYLE} duration=${DURATION}s gpu="${await evaluate('window.GPU')}"`);
const samples = args.samples ? Number(args.samples) : 'undefined';

// ---------------------------------------------------------------- debug: --eval "expr;;expr"
if (args.eval) for (const e of String(args.eval).split(';;')) {
  const t0 = Date.now();
  const v = await Promise.race([evaluate(e), sleep(Number(args.evalTimeout || 20000)).then(() => '<<timeout>>')]);
  log(`eval ${e} -> ${JSON.stringify(v)?.slice(0, 300)} (${Date.now() - t0} ms)`);
}

// ---------------------------------------------------------------- stills
if (args.stills) {
  const out = path.resolve(args.out || 'out/stills'); fs.mkdirSync(out, { recursive: true });
  for (const t of String(args.stills).split(',').map(Number)) {
    const t0 = Date.now();
    const url = await evaluate(`window.renderFrame(${t}, ${samples}, 'image/jpeg', 0.97)`);
    const f = path.join(out, `${STYLE}_${t.toFixed(2)}.jpg`);
    fs.writeFileSync(f, Buffer.from(url.split(',')[1], 'base64'));
    log(`still t=${t} -> ${f} (${Date.now() - t0} ms)`);
  }
}

// ---------------------------------------------------------------- video
if (args.video) {
  const outFile = path.resolve(args.video); fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const silent = outFile.replace(/\.mp4$/, '.video.mp4'), wavFile = outFile.replace(/\.mp4$/, '.wav');
  const n = Math.round(DURATION * FPS), t0 = Date.now();
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', silent], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ffDone = new Promise((ok, bad) => ff.on('close', (c) => (c === 0 ? ok() : bad(new Error('ffmpeg exit ' + c)))));
  for (let i = 0; i < n; i++) {
    const url = await evaluate(`window.renderFrame(${i / FPS}, ${samples}, 'image/jpeg', 0.95)`);
    if (!ff.stdin.write(Buffer.from(url.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 30 === 0 || i === n - 1) log(`frame ${i + 1}/${n}  ${((Date.now() - t0) / (i + 1)).toFixed(0)} ms/frame`);
  }
  ff.stdin.end(); await ffDone;
  log('rendering sound');
  fs.writeFileSync(wavFile, Buffer.from(await evaluate('window.renderAudio(48000)'), 'base64'));
  await new Promise((ok, bad) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', silent, '-i', wavFile, '-filter:a', 'loudnorm=I=-15:TP=-1.5:LRA=11,alimiter=limit=0.8:level=false',
    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', outFile], { stdio: 'inherit' })
    .on('close', (c) => (c === 0 ? ok() : bad(new Error('mux exit ' + c)))));
  fs.rmSync(silent);
  log(`video -> ${outFile}  (${n} frames, ${((Date.now() - t0) / 1000).toFixed(1)} s total)`);
}

finished = true; ws.close(); cleanup();
console.log('RENDER_DONE');
process.exit(0);
