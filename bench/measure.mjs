// Renders one film a benchmark agent left behind and reads the numbers off it. Used by run.mjs; on its own it re-measures a finished run:
//   node bench/measure.mjs bench/results/<run> [--final]
// For every cell (prompt/model/arm) it expects film/film.html and writes film.mp4, sheet.png and metrics.json next to it.
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { analyzeFrames } from '../render/qa-lib.mjs';
import { measure as measureFrame } from '../render/compare.mjs';
import { motionStats, describeLook, meanPalette, meanPairwise, paletteDistance } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const RENDER = path.join(HERE, '..', 'render');
const AN_FPS = 10, AN_SHORT = 108, LOOK_FRAMES = 12, LOOK_SHORT = 96;

export function run(cmd, argv, { timeout = 0, ...o } = {}) {
  return new Promise((res, rej) => {
    const p = spawn(cmd, argv, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, ...o });
    const so = [], se = []; p.stdout.on('data', d => so.push(d)); p.stderr.on('data', d => se.push(d));
    const timer = timeout ? setTimeout(() => { killTree(p); rej(new Error(`${path.basename(cmd)} timed out after ${Math.round(timeout / 1000)} s`)); }, timeout) : null;
    p.on('error', e => { clearTimeout(timer); rej(new Error(e.code === 'ENOENT' ? `${cmd} not found on PATH` : e.message)); });
    p.on('close', c => { clearTimeout(timer); const out = Buffer.concat(so), err = Buffer.concat(se).toString(); c === 0 ? res({ out, err }) : rej(new Error(`${path.basename(cmd)} exit ${c}\n${(err || out.toString()).slice(-1500)}`)); });
  });
}

// A renderer that is killed leaves its browsers behind unless the whole tree goes.
export function killTree(p) {
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true });
  else p.kill('SIGKILL');
}

export function findBash() {
  if (process.platform !== 'win32') return 'bash';
  // not the WSL launcher in System32: it cannot see Windows paths
  const c = [process.env.BASH, 'C:/Program Files/Git/bin/bash.exe', 'C:/Program Files/Git/usr/bin/bash.exe', 'C:/Program Files (x86)/Git/bin/bash.exe'].filter(Boolean);
  return c.find(p => fs.existsSync(p)) || 'bash';
}

async function probe(file) {
  const { out } = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', file]);
  const j = JSON.parse(out.toString()), v = (j.streams || []).find(s => s.codec_type === 'video');
  if (!v) throw new Error('the render has no video stream');
  return { w: v.width, h: v.height, hasAudio: (j.streams || []).some(s => s.codec_type === 'audio'), duration: parseFloat(j.format.duration) };
}

const fit = (w, h, short) => { const s = short / Math.min(w, h); return [Math.max(2, Math.round(w * s)), Math.max(2, Math.round(h * s))]; };

async function motion(file, info) {
  const [w, h] = fit(info.w, info.h, AN_SHORT);
  const { out } = await run('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf', `fps=${AN_FPS},scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-']);
  return motionStats(analyzeFrames(out, w, h, AN_FPS));
}

// A dozen frames spread over the film, as colour: the palette of each, the mean palette of the film, and how far the frames are from each other.
async function look(file, info) {
  const [w, h] = fit(info.w, info.h, LOOK_SHORT);
  const { out } = await run('ffmpeg', ['-v', 'error', '-i', file, '-an', '-vf', `fps=${(LOOK_FRAMES / info.duration).toFixed(5)},scale=${w}:${h}:flags=area`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']);
  const size = w * h * 3, frames = [];
  for (let o = 0; o + size <= out.length; o += size) frames.push(measureFrame({ width: w, height: h, rgb: out.subarray(o, o + size) }));
  if (!frames.length) throw new Error('no frames to measure');
  const palette = meanPalette(frames.map(f => f.palette));
  const avg = k => +(frames.reduce((s, f) => s + f[k], 0) / frames.length).toFixed(4);
  return {
    look: { ...describeLook(palette), contrast: avg('contrast'), grain: avg('grain'), lines: avg('lines'), variety: +(meanPairwise(frames.map(f => f.palette), paletteDistance) ?? 0).toFixed(4) },
    palette: [...palette].map(x => +x.toFixed(5)),
  };
}

async function loudness(file) {
  const { err } = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const sum = err.slice(err.lastIndexOf('Summary:'));
  const num = re => { const m = re.exec(sum); return m && m[1] !== '-inf' ? parseFloat(m[1]) : null; };
  return { lufs: num(/I:\s+(-?[\d.]+|-inf)\s+LUFS/), truePeak: num(/Peak:\s+(-?[\d.]+|-inf)\s+dBFS/) };
}

// page: the film.html to render (where the agent wrote it, so its relative paths still hold); out: the cell directory of the results.
export async function measureFilm({ page, out, prompt, final = false, log = () => {} }) {
  const m = { delivered: fs.existsSync(page), rendered: false };
  if (!m.delivered) { m.error = 'no film/film.html'; return m; }
  const mp4 = path.join(out, 'film.mp4'), t0 = Date.now();
  try {
    const { out: so } = await run(process.execPath, [path.join(RENDER, 'render.mjs'), page, mp4, ...(final ? [] : ['--draft'])], { timeout: 20 * 60e3 });
    log(so.toString().trim().split('\n').slice(-2).join(' | '));
  } catch (e) { m.error = `render failed: ${e.message.slice(-700)}`; return m; }
  m.renderSeconds = Math.round((Date.now() - t0) / 1000);
  try {
    const info = await probe(mp4);
    const k = final ? 1 : .5;
    Object.assign(m, {
      rendered: true, width: Math.round(info.w / k), height: Math.round(info.h / k), duration: +info.duration.toFixed(2), hasAudio: info.hasAudio,
      sizeOk: Math.abs(info.w / k - prompt.W) <= 2 && Math.abs(info.h / k - prompt.H) <= 2,
      lengthOk: Math.abs(info.duration - prompt.duration) <= Math.max(1, prompt.duration * .1),
    });
    m.motion = await motion(mp4, info);
    Object.assign(m, await look(mp4, info));
    if (info.hasAudio) m.audio = await loudness(mp4);
    await run(findBash(), [path.join(RENDER, 'contact-sheet.sh').replace(/\\/g, '/'), mp4.replace(/\\/g, '/'), path.join(out, 'sheet.png').replace(/\\/g, '/'), '2'])
      .catch(e => { m.sheetError = e.message.slice(-300); });
  } catch (e) { m.rendered = false; m.error = `measure failed: ${e.message.slice(-700)}`; }
  return m;
}

export function listCells(runDir) {
  const cells = [], dirs = d => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter(e => e.isDirectory()).map(e => e.name) : [];
  for (const prompt of dirs(runDir)) for (const model of dirs(path.join(runDir, prompt))) for (const arm of dirs(path.join(runDir, prompt, model)))
    cells.push({ prompt, model, arm, dir: path.join(runDir, prompt, model, arm) });
  return cells;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), final = args.includes('--final'), runDir = args.find(a => !a.startsWith('--'));
  if (!runDir || !fs.existsSync(path.join(runDir, 'run.json'))) { console.error('usage: node bench/measure.mjs bench/results/<run> [--final]'); process.exit(2); }
  const prompts = JSON.parse(fs.readFileSync(path.join(runDir, 'run.json'), 'utf8')).prompts;
  for (const c of listCells(runDir)) {
    const prompt = prompts.find(p => p.id === c.prompt);
    if (!prompt) continue;
    // the one-file copy first: the film's own page may point at libraries that stayed in the agent's folder
    const inline = path.join(c.dir, 'film', 'film.inline.html');
    const m = await measureFilm({ page: fs.existsSync(inline) ? inline : path.join(c.dir, 'film', 'film.html'), out: c.dir, prompt, final, log: s => console.log(`  ${s}`) });
    fs.writeFileSync(path.join(c.dir, 'metrics.json'), JSON.stringify(m, null, 1));
    console.log(`${c.prompt} / ${c.model} / ${c.arm}: ${m.rendered ? 'measured' : m.error}`);
  }
}
