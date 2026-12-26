// Takes a short apart, helps to make one like it, and changes what is made (52-remake.md).
//   node render/remake.mjs scan clip.mp4 [dir]              what it is made of: dir/scan.json, report.md, sheet.jpg, keys/, sound.wav, voice.json and a draft spec.json
//   node render/remake.mjs compare clip.mp4 mine.mp4 [dir]  the two side by side at the same moments, and how alike they move, shot by shot
//   node render/remake.mjs change spec.json new.json [--style name] [--cast old=new] [--set name] [--text "old=new"] [--only shot,shot] [--id name]
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path';
import { decodePCM, onsetEnvelope, localTempo, median } from './audio-analysis.mjs';
import * as L from './remake-lib.mjs'; import { createRequire } from 'node:module';
const { round } = L, args = process.argv.slice(2), many = n => { const out = []; for (let i; (i = args.indexOf(n)) >= 0;) out.push(args.splice(i, 2)[1]); return out; }, one = n => many(n).pop();
const FONT = process.platform === 'win32' ? ":fontfile='C\\:/Windows/Fonts/consola.ttf'" : '';
const ff = a => new Promise((res, rej) => { const p = spawn('ffmpeg', ['-v', 'error', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'] }), c = []; let e = ''; p.stdout.on('data', d => c.push(d)); p.stderr.on('data', d => { e += d; }); p.on('error', rej); p.on('close', k => k ? rej(new Error(`ffmpeg: ${e.slice(-600)}`)) : res(Buffer.concat(c))); });
function probe(f) { const p = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height,r_frame_rate', '-of', 'json', f], { encoding: 'utf8' })), v = p.streams.find(s => s.codec_type === 'video'), [a, b] = v.r_frame_rate.split('/').map(Number); return { W: v.width, H: v.height, fps: a / (b || 1), dur: +p.format.duration, audio: p.streams.some(s => s.codec_type === 'audio') }; }
async function small(f, fps, W, H, wide = 96) { const w = wide, h = Math.round(wide * H / W / 2) * 2, rgb = await ff(['-i', f, '-an', '-vf', `fps=${fps},scale=${w}:${h}:flags=area`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']); return { w, h, n: Math.floor(rgb.length / (w * h * 3)), rgb }; }
async function sheet(f, fps, frames, out, { cols = 10, cw = 180, crop = '' } = {}) {
  const sel = frames.map(n => `eq(n\\,${n})`).join('+'); await ff(['-i', f, '-an', '-vf', `fps=${fps},select='${sel}',${crop}scale=${cw}:-2,drawtext=text='%{pts\\:flt}':x=4:y=4:fontsize=13:fontcolor=yellow:box=1:boxcolor=black@0.6${FONT},tile=${cols}x${Math.ceil(frames.length / cols)}`, '-fps_mode', 'vfr', '-frames:v', '1', '-q:v', '3', out]);
}
async function scan(file, dir) {
  const t0 = Date.now(), P = probe(file), fps = Math.min(60, Math.round(P.fps)); fs.mkdirSync(path.join(dir, 'keys'), { recursive: true });
  const S = await small(file, fps, P.W, P.H), M = L.motionOf(S), end = L.endCard(M, fps), n = end ?? S.n, cuts = L.cutsOf({ diff: M.diff.slice(0, n), jump: M.jump.slice(0, n) }), bounds = [0, ...cuts, n].slice(0, -1).map((a, i, all) => [a, [...all, n][i + 1]]);
  const keys = L.keysOf({ luma: M.luma.slice(0, n) }, S.w, S.h, bounds, Math.max(24, Math.min(100, Math.round(n / 5)))), accents = L.accentsOf({ diff: M.diff.slice(0, n) }, cuts, fps);
  let sound = null; const wav = path.join(dir, 'sound.wav');
  if (P.audio) { await ff(['-i', file, '-vn', '-ar', '48000', '-t', String(n / fps), wav]); const x = await decodePCM(wav, 16000); sound = L.soundOf(x, 16000, fps, n); const y = await decodePCM(wav, 11025), e = onsetEnvelope(y, 11025, { win: 512 }); sound.bpm = round(median(localTempo(e.env, e.fps).map(q => q.bpm)), 1); fs.writeFileSync(path.join(dir, 'voice.json'), JSON.stringify({ fps, mouth: sound.mouth })); }
  const shots = bounds.map(([a, b], i) => ({ id: `s${i + 1}`, from: a, to: b, start: round(a / fps), dur: round((b - a) / fps), box: L.pictureBox(M, S.w, S.h, a, b), camera: (({ path: _, ...c }) => c)(L.cameraOf(M, S.w, S.h, a, b)), palette: L.paletteOf(S, a, b), moves: round(median([...M.diff.slice(a + 1, b)]), 1), accents: accents.filter(f => f >= a && f < b).map(f => round((f - a) / fps, 2)), keys: keys.filter(f => f >= a && f < b).map(f => round((f - a) / fps, 2)) }));
  const R = { file: path.basename(file), size: [P.W, P.H], fps, frames: n, seconds: round(n / fps), endCard: end === null ? null : round(end / fps), shots, sound: sound && { bpm: sound.bpm, hits: sound.hits.map(f => round(f / fps, 2)), voice: runsOf(sound.mouth, fps) } };
  fs.writeFileSync(path.join(dir, 'scan.json'), JSON.stringify(R, null, 1)); fs.writeFileSync(path.join(dir, 'report.md'), report(R));
  const pick = keys.length <= 60 ? keys : keys.filter((_, i) => i % Math.ceil(keys.length / 60) === 0); await sheet(file, fps, pick, path.join(dir, 'sheet.jpg'), P.W > P.H ? { cols: 6, cw: 320 } : {});
  const spec = path.join(dir, 'spec.json'); if (!fs.existsSync(spec)) fs.writeFileSync(spec, JSON.stringify(draft(R, path.basename(path.resolve(dir))), null, 1) + '\n'); console.log(report(R)); console.log(`${dir}: scan.json, report.md, sheet.jpg${sound ? ', sound.wav, voice.json' : ''}, spec.json   ${((Date.now() - t0) / 1000).toFixed(1)} s`);
}
const runsOf = (m, fps) => { const out = []; let a = -1, quiet = 0; m.forEach((v, f) => { if (v > .12) { if (a < 0) a = f; quiet = 0; } else if (a >= 0 && ++quiet > fps * .22) { if (f - quiet - a > 2) out.push([round(a / fps, 2), round((f - quiet + 1) / fps, 2)]); a = -1; } }); if (a >= 0) out.push([round(a / fps, 2), round(m.length / fps, 2)]); return out; };
function report(R) {
  const o = [`# ${R.file}`, '', `${R.size.join('x')}, ${R.fps} fps, ${R.seconds} s of the film itself${R.endCard === null ? '' : ` (a platform's end card from ${R.endCard} s is left out)`}, ${R.shots.length} shot(s).`, '', '| shot | from | s | picture | camera | moves | accents, s from its start | colours |', '|---|---|---|---|---|---|---|---|'];
  for (const s of R.shots) o.push(`| ${s.id} | ${s.start} | ${s.dur} | ${s.box.join() === '0,0,1,1' ? 'whole frame' : `box ${s.box.join(' ')}`} | ${s.camera.says} | ${s.moves} | ${s.accents.slice(0, 14).join(' ')} | ${s.palette.slice(0, 5).join(' ')} |`);
  if (R.sound) o.push('', `Sound: ${R.sound.bpm} bpm if it is music. It starts at once at ${R.sound.hits.slice(0, 30).join(', ') || 'nowhere'} s. A voice (or something as loud) at ${R.sound.voice.slice(0, 30).map(v => v.join('-')).join(', ')} s.`); return o.join('\n') + '\n';
}
/** A spec that runs at once: the same cuts, the same sound, one keyed picture a shot with the camera of the original. Who and what is for the author. */
function draft(R, id) {
  const wide = R.size[0] > R.size[1], k = 1080 / Math.min(...R.size);
  return { id: id.toLowerCase().replace(/[^a-z0-9-]+/g, '-'), title: id, lang: 'en', genre: 'remake', thesis: 'What the joke is, in one sentence.', hook: 'What the first two seconds ask.', format: { W: wide ? 1920 : 1080, H: wide ? 1080 : 1920, FPS: R.fps }, tempo: 120, voice: null, style: { mix: 'dollhouse' }, hud: { kind: 'none' },
    ...(R.sound ? { music: { file: 'sound.wav', raw: true }, mouths: 'voice.json' } : {}),
    shots: R.shots.map(s => ({ id: s.id, dur: s.dur, ...(s.id === 's1' ? {} : { in: 'cut' }), picture: { block: 'play', set: 'room', who: [{ as: 'cheery', x: 0, talk: true }], cam: { zoom: s.camera.zoom === 1 ? 1 : [[0, 1], [s.dur, s.camera.zoom]] }, ...(s.box.join() === '0,0,1,1' ? {} : { box: s.box }) } })) };
}
async function compare(a, b, dir) {
  fs.mkdirSync(dir, { recursive: true }); const A = probe(a), B = probe(b), fps = Math.round(A.fps), [sa, sb] = await Promise.all([small(a, fps, A.W, A.H), small(b, fps, B.W, B.H)]), ma = L.motionOf(sa), mb = L.motionOf(sb), n = Math.min(sb.n, L.endCard(ma, fps) ?? sa.n), cut = m => L.cutsOf({ diff: m.diff.slice(0, n), jump: m.jump.slice(0, n) });
  const ca = cut(ma), cb = cut(mb), bounds = [0, ...ca, n].slice(0, -1).map((f, i, all) => [f, [...all, n][i + 1]]), rows = L.alike(ma, mb, bounds), lost = ca.filter(f => !cb.some(g => Math.abs(g - f) <= 2) && !L.jumpAt(mb.diff, f)), extra = cb.filter(f => !ca.some(g => Math.abs(g - f) <= 2));
  const keys = L.keysOf({ luma: ma.luma.slice(0, n) }, sa.w, sa.h, bounds, 40), pick = keys.length > 40 ? keys.filter((_, i) => i % Math.ceil(keys.length / 40) === 0) : keys, cols = 10, cw = 180, sel = pick.map(f => `eq(n\\,${f})`).join('+'), lab = `drawtext=text='%{pts\\:flt}':x=4:y=4:fontsize=13:fontcolor=yellow:box=1:boxcolor=black@0.6${FONT}`, ch = Math.round(cw * A.H / A.W / 2) * 2;
  await ff(['-i', a, '-i', b, '-filter_complex', `[0:v]fps=${fps},select='${sel}',scale=${cw}:${ch},${lab}[p];[1:v]fps=${fps},select='${sel}',scale=${cw}:${ch}:force_original_aspect_ratio=decrease,pad=${cw}:${ch}:-1:-1[q];[p][q]vstack,tile=${cols}x${Math.ceil(pick.length / cols)}`, '-fps_mode', 'vfr', '-frames:v', '1', '-q:v', '3', path.join(dir, 'compare.jpg')]);
  const T = f => round(f / fps, 2), o = [`cuts: ${ca.length} in the original, ${lost.length ? `missed at ${lost.map(T).join(', ')} s` : 'all are there'}${extra.length ? `, extra at ${extra.map(T).join(', ')} s` : ''}`, 'how alike it moves (1: the same rhythm, 0: another one; lag: frames that mine is late):', ...rows.map((r, i) => `  shot ${i + 1}  ${T(r.from)}-${T(r.to)} s  ${r.r}${r.lag ? `  lag ${r.lag}` : ''}${r.r < .3 && r.to - r.from > 12 ? '   <- look here' : ''}`), `the pairs: ${path.join(dir, 'compare.jpg')} (above the original, below mine)`]; console.log(o.join('\n')); fs.writeFileSync(path.join(dir, 'compare.json'), JSON.stringify({ cuts: ca.map(T), missed: lost.map(T), extra: extra.map(T), shots: rows }, null, 1));
}
function change(from, to) {
  const pair = s => { const i = s.indexOf('='); if (i < 1) throw new Error(`"${s}": write old=new`); return [s.slice(0, i), s.slice(i + 1)]; }, how = { tall: createRequire(import.meta.url)('../runtime/blocks-play.js').tall, style: one('--style'), set: one('--set'), id: one('--id'), only: one('--only')?.split(','), cast: Object.fromEntries(many('--cast').map(pair)), text: many('--text').map(pair) };
  const [src, dst] = [from, to].map(f => path.resolve(f)), r = L.change(JSON.parse(fs.readFileSync(src, 'utf8')), how); if (!r.did.length && !how.id) throw new Error('nothing to change: --style, --cast, --set, --text');
  if (path.dirname(src) !== path.dirname(dst)) for (const o of [r.spec.music, r.spec]) for (const k of ['file', 'mouths']) if (o && typeof o[k] === 'string') o[k] = path.relative(path.dirname(dst), path.resolve(path.dirname(src), o[k])).replace(/\\/g, '/');
  fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst, JSON.stringify(r.spec, null, 1) + '\n'); console.log(`${to}: ${r.did.join(', ')}`);
}
const how = args.shift(), usage = 'usage: node render/remake.mjs scan clip.mp4 [dir] | compare clip.mp4 mine.mp4 [dir] | change spec.json new.json --style name --cast old=new --set name --text "old=new"';
try {
  if (how === 'scan' && args[0]) await scan(args[0], args[1] || path.basename(args[0]).replace(/\.[^.]+$/, '') + '-remake');
  else if (how === 'compare' && args[1]) await compare(args[0], args[1], args[2] || path.dirname(args[1]));
  else if (how === 'change' && args[1]) change(...(([a, b]) => [a, b])(args.filter(a => a.endsWith('.json')))); else { console.error(usage); process.exit(1); }
} catch (e) { console.error(e.message); process.exit(1); }
