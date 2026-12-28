// Frame-by-frame render of an HTML animation to MP4.
// Usage: node render.mjs <input.html> [out.mp4] [options]   (see render/README.md or --help)
// The page must expose window.__meta = {W,H,FPS,DURATION}, window.__draw(t), window.__ready = true.
// Optional: window.__renderAudio() -> base64 WAV.
// Chrome: the installed Google Chrome by default; set CHROME_PATH for another binary.
//
// Native opaque canvases can opt into raw capture. Other pages use CDP screenshots.
// Workers encode independent chunks that are joined without another video encode.

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { pageURL, pageReady } from './page-url.mjs';
import { openRawCapture } from './raw-capture.mjs';
import { finish, launchBrowser, leave, openTab } from './browser.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const HELP = `usage: node render.mjs <input.html> [out.mp4] [options]
  --from S, --to S        render a fragment (seconds)
  --shot ID[..ID2]        render one shot, a chapter, or a range of them (pages built with runtime/film.js)
  --shots                 print the shot list with timecodes and exit
  --workers N|auto        parallel browsers (default: auto = a quarter of the CPU cores, 1 to 6)
  --draft                 fast preview: --scale 0.5 --fps 30 --preset veryfast, and jpeg where raw capture is not possible
  --scale K               capture scale, e.g. 0.5 for a 960x540 draft of a 1080p page
  --fps N                 override the page FPS (the time step is 1/N)
  --format auto|png|raw|jpeg   auto uses raw for opted-in canvases that fill the page, otherwise PNG (JPEG in a draft)
  --quality Q             jpeg quality (default 92)
  --crf N, --preset P     x264 settings (default 18, slow)
  --voice FILE.wav        mix a voice-over into the page audio
  --music FILE            mix a music track (any format ffmpeg reads); can be combined with --voice
  --sfx FILE              mix a track of sound effects placed on the film's timeline (render/sfx-fit.mjs makes one)
  --loudnorm              normalize the final audio to -14 LUFS, with a limiter (-3 dB, room for the AAC overshoot) after it (single-pass loudnorm alone can overshoot)
  --no-audio              skip window.__renderAudio
  --profile               time every frame, print the slowest ones and where the time goes`;

// --- options ---------------------------------------------------------------
const started = performance.now();
const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1] : def; };
if (flag('--help') || flag('-h')) { console.log(HELP); process.exit(0); }
const draft = flag('--draft');
const profile = flag('--profile');
const loudnorm = flag('--loudnorm');
const noAudio = flag('--no-audio');
let from = parseFloat(opt('--from', '0'));
const toArg = opt('--to', null);
const shotArg = opt('--shot', null);
const listShots = flag('--shots');
const voice = opt('--voice', null);
const music = opt('--music', null);
const sfxTrack = opt('--sfx', null);
const scale = parseFloat(opt('--scale', draft ? '0.5' : '1'));
const fpsArg = opt('--fps', draft ? '30' : null);
const requested = opt('--format', 'auto'), fallback = draft ? 'jpeg' : 'png';
const quality = parseInt(opt('--quality', '92'), 10);
const crf = opt('--crf', '18');
const preset = opt('--preset', draft ? 'veryfast' : 'slow');
const workersArg = opt('--workers', 'auto');
const [input, out = 'out.mp4'] = args;
if (!input || !['auto', 'png', 'raw', 'jpeg'].includes(requested)) { console.error(HELP); process.exit(1); }

const chromeArgs = [
  '--autoplay-policy=no-user-gesture-required',
  '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
  '--hide-scrollbars',
];
const url = pageURL(input);

function run(cmd, argv, stdio = ['ignore', 'ignore', 'inherit']) {
  const p = spawn(cmd, argv, { stdio });
  p.done = new Promise((res, rej) => { p.on('error', rej); p.on('close', c => c === 0 ? res() : rej(new Error(`${cmd} exit ${c}`))); });
  return p;
}

async function openPage(starting) {
  const browser = await (starting || launchBrowser(chromeArgs));
  const page = await openTab(browser);
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[page]', e.message));
  const ready = pageReady(page);
  await page.goto(url);
  await ready();
  const meta = await page.evaluate(() => window.__meta);
  await page.setViewportSize({ width: meta.W, height: meta.H });
  const box = await page.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; });
  const cdp = await page.context().newCDPSession(page);
  return { browser, page, cdp, meta, clip: { ...box, scale } };
}

// All browsers share one GPU: on a laptop iGPU throughput stops growing at 4-6 workers and drops after that.
// A worker takes up to 2 GB in a lit 3D film (Chrome, its GPU process, one or two encoders) and other programs need some too, so a machine with little free memory gets fewer.
const wanted = Math.max(1, workersArg === 'auto' ? Math.min(6, Math.floor(os.cpus().length / 4), Math.floor((os.freemem() - 2e9) / 2e9)) : parseInt(workersArg, 10) || 1);
// Starting Chrome takes seconds, so the others start together with the first one; a fragment of S seconds never needs more than S workers.
const spare = Array.from({ length: listShots || shotArg ? 0 : Math.min(wanted, toArg ? Math.max(1, Math.ceil(parseFloat(toArg) - from)) : wanted) - 1 }, () => { const b = launchBrowser(chromeArgs); b.catch(() => {}); return b; });

// --- first browser: metadata, audio, then it becomes worker 0 ----------------
const first = await openPage();
const { W, H, DURATION } = first.meta;
const nativeSize = first.clip.x === 0 && first.clip.y === 0 &&
  first.clip.width === W && first.clip.height === H;
const optedIn = nativeSize && await first.page.evaluate(() =>
  document.querySelector('canvas').dataset.capture === 'raw');
const format = requested === 'auto' ? (optedIn ? 'raw' : fallback) : requested;
if (format === 'raw' && !nativeSize) {
  await first.browser.close();
  throw new Error('raw capture requires a full-viewport canvas');
}
const FPS = fpsArg ? parseFloat(fpsArg) : first.meta.FPS;
let to = toArg ? parseFloat(toArg) : DURATION;
if (shotArg || listShots) {
  // window.__shots = [{id, chapter, start, end}] is published by runtime/film.js
  const shots = await first.page.evaluate(() => window.__shots || null);
  if (!shots) { console.error('the page has no window.__shots (build it with runtime/film.js)'); process.exit(1); }
  const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
  if (listShots) {
    for (const s of shots) console.log(`${fmt(s.start)}-${fmt(s.end)}  ${s.id.padEnd(18)} ${s.chapter || ''}`);
    await leave([first.browser]); finish(0); await new Promise(() => {});
  }
  const pick = id => shots.filter(s => s.id === id || s.chapter === id);
  const [a, b = a] = shotArg.split('..'), A = pick(a), B = pick(b);
  if (!A.length || !B.length) { console.error(`no shot or chapter "${!A.length ? a : b}". Shots: ${shots.map(s => s.id).join(', ')}`); process.exit(1); }
  from = A[0].start; to = B[B.length - 1].end;
  console.log(`--shot ${shotArg}: ${fmt(from)}-${fmt(to)}`);
}
const f0 = Math.round(from * FPS), f1 = Math.round(to * FPS), total = f1 - f0;
const workers = Math.max(1, Math.min(wanted, Math.ceil(total / FPS)));
for (const b of spare.splice(workers - 1)) b.then(b => leave([b]), () => {});            // a film shorter than expected

// chunks: several per worker, so a heavy scene does not leave the other workers idle
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mk-'));
const chunkLen = Math.max(Math.ceil(FPS), Math.ceil(total / (workers * 4)));
const chunks = [];
// Left alone, every encoder opens 1.5 threads a core and keeps frames for each: ten of them took 3.8 GB on a 20-core machine, and x264 ran out of memory.
const encoderThreads = Math.max(2, Math.ceil(os.cpus().length / workers));
for (let a = f0; a < f1; a += chunkLen) chunks.push({ a, b: Math.min(f1, a + chunkLen), file: path.join(tmp, `c${String(chunks.length).padStart(4, '0')}.mp4`) });

const audioInputs = [];
const hasAudio = !noAudio && await first.page.evaluate(() => typeof window.__renderAudio === 'function');
if (hasAudio) {
  process.stdout.write('rendering audio... ');
  const wav = path.join(tmp, 'music.wav');
  fs.writeFileSync(wav, Buffer.from(await first.page.evaluate(() => window.__renderAudio()), 'base64'));
  audioInputs.push(wav); console.log('ok');
}
if (music) audioInputs.push(path.resolve(music));
if (sfxTrack) audioInputs.push(path.resolve(sfxTrack));
if (voice) audioInputs.push(path.resolve(voice));

const outW = Math.round(W * scale), outH = Math.round(H * scale);
console.log(`${input}: ${total} frames, ${outW}x${outH} @ ${FPS} fps, ${format}, ${workers} worker(s), ${chunks.length} chunks`);

// --- workers -----------------------------------------------------------------
const times = [];      // [t, drawMs, captureMs] per frame, for the report
let done = 0, next = 0;
const tStart = Date.now();
const still = format === 'raw' ? fallback : format;               // what a screenshot is, also when raw capture has to give up
const shot = { format: still, optimizeForSpeed: true, captureBeyondViewport: false, fromSurface: true, ...(still === 'jpeg' ? { quality } : {}) };

async function encode(ctx, ch, raw) {
  const { page, cdp, clip } = ctx;
  const req = { ...shot, clip };
  const source = raw ? ['-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${outW}x${outH}`]
    : ['-f', 'image2pipe', '-c:v', shot.format === 'png' ? 'png' : 'mjpeg'];
  const ff = run('ffmpeg', ['-y', '-v', 'error', ...source, '-framerate', String(FPS), '-i', '-',
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', '-c:v', 'libx264', '-threads', String(encoderThreads), '-pix_fmt', 'yuv420p', '-crf', crf, '-preset', preset, ch.file], ['pipe', 'ignore', 'inherit']);
  const samples = [];
  let pipeError, draining;
  ff.stdin.on('error', e => { pipeError = e; });
  ff.done.catch(e => { pipeError = e; });
  try {
    for (let i = ch.a; i < ch.b; i++) {
      const t = i / FPS;
      const start = performance.now();
      let drawMs, data;
      if (raw) {
        ({ data, drawMs } = await raw.capture(t, i));
      } else {
        drawMs = await page.evaluate(async t => { const a = performance.now(); await window.__draw(t); return performance.now() - a; }, t);
        const result = await cdp.send('Page.captureScreenshot', req);
        data = Buffer.from(result.data, 'base64');
      }
      const captureMs = performance.now() - start - drawMs;
      // Draw the next frame while the previous write drains. Never queue a
      // second write above the stream high water mark.
      if (draining) await draining;
      if (pipeError) throw pipeError;
      draining = ff.stdin.write(data) ? null : once(ff.stdin, 'drain').catch(e => { pipeError = e; });
      samples.push([t, drawMs, captureMs]);
      done++;
    }
    if (draining) await draining;
    if (pipeError) throw pipeError;
    ff.stdin.end();
    for (const sample of samples) times.push(sample);
    return ff;
  } catch (error) {
    if (pipeError) error = Object.assign(new Error(pipeError.message), { encoder: true });
    done -= samples.length;
    ff.stdin.destroy();
    ff.kill();
    await ff.done.catch(() => {});
    throw error;
  }
}

// An encoder that dies (nearly always: no memory for a moment) loses its chunk, not the film: the chunk is made again at the end, by fewer workers.
const again = []; let alive = workers;
function lost(ch, e) {
  ch.tries = (ch.tries || 0) + 1; if (ch.tries > 2) throw e;
  console.warn(`\nthe encoder stopped on frames ${ch.a}-${ch.b - 1} (${e.message}): they are made again`); again.push(ch);
}
const settle = p => p.done.catch(e => { done -= p.ch.b - p.ch.a; for (let i = times.length; i--;) if (times[i][0] >= p.ch.a / FPS && times[i][0] < p.ch.b / FPS - 1e-9) times.splice(i, 1); lost(p.ch, e); });

async function worker(ctx) {
  let raw, previous;
  try {
    if (format === 'raw') {
      try {
        raw = await openRawCapture(ctx.page, W, H, scale);
      } catch (e) {
        if (requested !== 'auto') throw e;
        console.warn(`Using ${still.toUpperCase()}:`, e.message);
      }
    }
    for (;;) {
      const ch = next < chunks.length ? chunks[next++] : again.shift();
      if (!ch) { if (!previous) break; const p = previous; previous = null; await settle(p); continue; }      // the last flush can bring a chunk back
      let ff;
      try {
        ff = await encode(ctx, ch, raw);
      } catch (e) {
        if (e.encoder) { lost(ch, e); if (alive > 1 && next < chunks.length) break; continue; }               // one browser less: that is the memory the others need
        if (requested !== 'auto' || !raw || e.name !== 'RawCaptureError') throw e;
        // Restart the entire failed chunk so the FFmpeg pipe has just one format.
        raw.close();
        raw = null;
        console.warn(`Retrying with ${still.toUpperCase()}:`, e.message);
        ff = await encode(ctx, ch, null);
      }
      // Overlap one encoder flush with capture of the next chunk.
      const flushed = previous;
      previous = { ch, done: ff.done };
      if (flushed) await settle(flushed);
    }
    if (previous) { const p = previous; previous = null; await settle(p); }
  } finally {
    alive--; raw?.close();
    leave([ctx.browser]);                                          // the join does not wait for Chrome to go away
    if (previous) await previous.done.catch(() => {});
  }
}

const progress = setInterval(() => {
  const el = (Date.now() - tStart) / 1000, fps = done / Math.max(el, .001);
  process.stdout.write(`\rframe ${done}/${total}  ${fps.toFixed(1)} fps  eta ${Math.round((total - done) / Math.max(fps, .001))}s   `);
}, 1000);

try {
  const rest = await Promise.all(Array.from({ length: workers - 1 }, (_, i) => openPage(spare[i])));
  await Promise.all([first, ...rest].map(worker));
} catch (e) {
  clearInterval(progress); console.error('\n' + e.message);
  if (/ffmpeg exit/.test(e.message)) console.error(`the video encoder stopped. If a line above says "malloc ... failed", the machine is out of memory: close other programs, or run with fewer workers (--workers ${Math.max(1, Math.floor(workers / 2))})`);
  process.exit(1);
}
clearInterval(progress);
const elapsed = (Date.now() - tStart) / 1000;
console.log(`\rframe ${done}/${total}  ${(done / elapsed).toFixed(1)} fps  ${elapsed.toFixed(1)}s                 `);

// --- join chunks, add audio ------------------------------------------------------
// Older Windows FFmpeg builds need forward slashes to resolve files relative to the list.
const list = path.join(tmp, 'list.txt').replaceAll(path.sep, '/');
fs.writeFileSync(list, chunks.map(c => `file ${path.basename(c.file)}`).join('\n'));
const ffArgs = ['-y', '-v', 'error', '-f', 'concat', '-i', list];
for (const a of audioInputs) ffArgs.push('-ss', String(from), '-t', String(to - from), '-i', a);
ffArgs.push('-map', '0:v');
const af = [];
if (audioInputs.length > 1) af.push(audioInputs.map((_, i) => `[${i + 1}:a]`).join('') + `amix=inputs=${audioInputs.length}:normalize=0`);
else if (audioInputs.length === 1) af.push('[1:a]anull');
if (af.length) { ffArgs.push('-filter_complex', af[0] + (loudnorm ? ',loudnorm=I=-14:TP=-1.5:LRA=11,alimiter=limit=0.72:attack=5:release=60:level=disabled' : '') + '[a]', '-map', '[a]', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000'); }
ffArgs.push('-c:v', 'copy', '-movflags', '+faststart', path.resolve(out));
await run('ffmpeg', ffArgs).done;
fs.rmSync(tmp, { recursive: true, force: true });

// --- report ------------------------------------------------------------------
const avg = k => times.reduce((s, r) => s + r[k], 0) / times.length;
console.log(`done: ${out}  (${(avg(1) + avg(2)).toFixed(0)} ms per frame per worker: draw call ${avg(1).toFixed(1)} ms, capture ${avg(2).toFixed(0)} ms)`);
if (profile) {
  console.log(`end to end including browser startup, audio and mux: ${((performance.now() - started) / 1000).toFixed(2)}s`);
  // "draw" is only the JS side of __draw: the GPU finishes the frame inside the capture call,
  // so the capture column carries the real cost of heavy effects. Rank by the total.
  const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
  const firstOfChunk = new Set(chunks.map(c => c.a / FPS));
  console.log('slowest frames (the first frame of a chunk also pays for encoder start-up and is skipped):');
  for (const [t, d, c] of [...times].filter(r => !firstOfChunk.has(r[0])).sort((a, b) => (b[1] + b[2]) - (a[1] + a[2])).slice(0, 10))
    console.log(`  ${fmt(t)}  total ${(d + c).toFixed(0).padStart(5)} ms  (draw call ${d.toFixed(1)} ms)`);
  const sec = {};
  for (const [t, d, c] of times) { const k = Math.floor(t); (sec[k] ??= []).push(d + c); }
  console.log('mean frame time per second of film, ms:');
  console.log(Object.entries(sec).map(([k, v]) => `${k}s:${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(0)}`).join('  '));
}
finish(0);
