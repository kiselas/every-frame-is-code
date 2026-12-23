// A film that follows a track ("music": { "file": ..., "sync": "beats" }, 41-beat-sync.md): from the beat map of the track to the grid the film
// is laid on, the report of what misses its beat, and the measurement of the finished video. Used by make.mjs, lint-spec.mjs and spec-lib.mjs.
//
//   attachGrid(spec, voice, { take, cacheDir })   spec.music.grid = the beats in FILM seconds; runtime/timing.js reads it from there
//   syncReport(spec, T)                           each cut and each accent of the plan against its beat, in milliseconds
//   measureSync(mp4, { spec, T, audio })          the same cuts in the rendered file: the beats of its sound, the frames where its picture changes
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { MAP_VERSION, beatMap, decodePCM, median } from './audio-analysis.mjs';

const Timing = createRequire(import.meta.url)('../runtime/timing.js');
const SR = 11025;

/** "beats" or { bar, on, shift, beatsPerBar } -> the full form, or an Error that says what is wrong with it. */
export function parseSync(sync) {
  if (sync === 'beats' || sync === true) return { bar: 0, on: null, shift: 0, beatsPerBar: 4 };
  if (!sync || typeof sync !== 'object' || Array.isArray(sync)) throw new Error('"sync" is "beats" or { "bar": 8, "on": "shot id" }');
  const extra = Object.keys(sync).filter(k => !['bar', 'on', 'shift', 'beatsPerBar'].includes(k));
  if (extra.length) throw new Error(`"sync" has no "${extra[0]}" (use bar, on, shift, beatsPerBar)`);
  const s = { bar: 0, on: null, shift: 0, beatsPerBar: 4, ...sync };
  if (s.bar !== 'lift' && !(Number.isInteger(s.bar) && s.bar >= 0)) throw new Error('"sync.bar" is a bar number of the track (0 is the first) or "lift"');
  if (!Number.isInteger(s.shift)) throw new Error('"sync.shift" is a whole number of beats');
  if (!(Number.isInteger(s.beatsPerBar) && s.beatsPerBar >= 2 && s.beatsPerBar <= 7)) throw new Error('"sync.beatsPerBar" is a whole number from 2 to 7');
  if (s.on !== null && typeof s.on !== 'string' && !(s.on && typeof s.on === 'object' && typeof s.on.$word === 'string')) throw new Error('"sync.on" is a shot id or { "$word": "..." }');
  return s;
}

/** The beat map of a file, kept in cacheDir/beats.json: an unchanged track is not analysed again. */
export async function mapOf(file, { bpb = 4, cacheDir = null } = {}) {
  const key = crypto.createHash('sha1').update(fs.readFileSync(file)).digest('hex') + `|${bpb}|${MAP_VERSION}`, cache = cacheDir && path.join(cacheDir, 'beats.json');
  if (cache && fs.existsSync(cache)) { try { const c = JSON.parse(fs.readFileSync(cache, 'utf8')); if (c.key === key) return { map: c.map, cached: true }; } catch { /* a broken cache is made again */ } }
  const map = beatMap(await decodePCM(file, SR), SR, { bpb });
  if (!map) throw new Error(`no steady pulse was found in ${path.basename(file)}: choose a track with drums or a clear beat, or drop "sync"`);
  const r = v => Math.round(v * 1e4) / 1e4;
  map.duration = r(map.duration); map.beats = map.beats.map(r); map.bars = map.bars.map(b => ({ t: r(b.t), bpm: +b.bpm.toFixed(2), db: +b.db.toFixed(1) })); map.hits = map.hits.map(h => ({ t: r(h.t), s: +h.s.toFixed(2) }));
  if (cache) { fs.mkdirSync(cacheDir, { recursive: true }); fs.writeFileSync(cache, JSON.stringify({ key, map })); }
  return { map, cached: false };
}

/** Where in the track the film starts, and the track's beats, bars and hits in film seconds from there. Pure. */
export function gridOf(map, spec, voice = null) {
  const s = parseSync(spec.music.sync), first = ((map.phase + s.shift) % s.beatsPerBar + s.beatsPerBar) % s.beatsPerBar;
  const barAt = n => map.beats[first + n * s.beatsPerBar];
  if (s.bar === 'lift' && map.lift === null) throw new Error('sync.bar is "lift" but the track keeps one level: give a bar number (node render/beatmap.mjs track --bars)');
  const bar = s.bar === 'lift' ? map.lift : s.bar, count = Math.floor((map.beats.length - first) / s.beatsPerBar);
  if (barAt(bar) === undefined) throw new Error(`sync.bar is ${bar} but the track has ${count} bars (0 .. ${count - 1})`);
  let start = barAt(bar), before = 0;
  if (s.on !== null) {
    const late = need => { const ok = map.beats.findIndex((t, i) => i >= first && (i - first) % s.beatsPerBar === 0 && t >= need); return new Error(`bar ${bar} comes ${barAt(bar).toFixed(1)} s into the track, but the film needs ${need.toFixed(1)} s before it${ok >= 0 ? `: use bar ${(ok - first) / s.beatsPerBar} or a later one` : ''}`); };
    const plain = { ...spec, music: null };
    if (typeof s.on === 'string') {
      const i = spec.shots.findIndex(x => x.id === s.on); if (i < 0) throw new Error(`sync.on: no shot "${s.on}"`);
      const prior = spec.shots.slice(0, i);
      if (!prior.some(x => x.phrases) && !(i && spec.shots[i].phrases)) {            // a silent stretch is laid on beats: count them back from the bar
        const loose = prior.find(x => !x.beats || x.hold); if (loose) throw new Error(`sync.on: "${s.on}" can only be placed when every shot before it has "beats" and no "hold" ("${loose.id}" has not)`);
        const n = prior.reduce((a, x) => a + x.beats, 0), k = first + bar * s.beatsPerBar - n;
        if (k < 0) throw new Error(`bar ${bar} is beat ${first + bar * s.beatsPerBar} of the track, but the shots before "${s.on}" take ${n} beats: use bar ${Math.ceil((n - first) / s.beatsPerBar)} or a later one`);
        start = map.beats[k];
      } else { before = Timing.resolve(plain, voice).shots[i].start; start -= before; if (start < -1e-3) throw late(before); }
    } else {
      if (!voice) throw new Error('sync.on: a $word needs a voice');
      before = Timing.resolve(plain, voice).wordTime(s.on.$word, s.on.n || 1) + (s.on.off || 0); start -= before; if (start < -1e-3) throw late(before);
    }
  }
  start = Math.max(0, start);
  const r = v => Math.round(v * 1e4) / 1e4, i0 = map.beats.findIndex(t => t >= start - .02), beats = map.beats.slice(i0).map(t => r(t - start));
  const gaps = beats.slice(1).map((t, i) => t - beats[i]);
  return {
    start: r(start), end: r(map.duration - start), bpm: +(60 / median(gaps.slice(0, 64))).toFixed(2), bpb: s.beatsPerBar,
    down: ((first - i0) % s.beatsPerBar + s.beatsPerBar) % s.beatsPerBar, bar: Math.floor((i0 - first) / s.beatsPerBar),
    beats, hits: map.hits.filter(h => h.t > start).map(h => [r(h.t - start), h.s]),
  };
}

/** Analyses the track (cached) and puts the grid into spec.music.grid. */
export async function attachGrid(spec, voice, { take, cacheDir }) {
  const s = parseSync(spec.music.sync), { map, cached } = await mapOf(take, { bpb: s.beatsPerBar, cacheDir });
  spec.music = { ...spec.music, grid: gridOf(map, spec, voice) };
  return { map, cached, grid: spec.music.grid };
}

// ---------------------------------------------------------------- the plan against the beat
const starred = text => { let n = 0; for (const w of String(text).split(/[\s|]+/).filter(Boolean)) { if (w[0] === '*') return n; n++; } return -1; };
const pulse = a => a && typeof a === 'object' && ('$beat' in a || '$bar' in a || '$hit' in a);
function* pulses(o, p) {
  if (pulse(o)) yield [p, o];
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* pulses(o[i], `${p}[${i}]`);
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) yield* pulses(v, `${p}.${k}`);
}
/**
 * What the plan puts where. A cut is measured where it is seen: on the first frame of the new shot. Accents: the payoff word of a statement as the
 * page will place it, sound effects (a riser by its end; a whoosh leads into its moment and is not counted), and every $beat, $bar and $hit in a
 * picture. An anchor is measured against the pulse it names, without its "off"; plain seconds against the nearest beat, half beat or strong hit.
 * -> { frame, cuts: [{ shot, t, ms, spoken }], accents: [{ shot, what, t, ms }] }     ms: how late (+) or early (-)
 */
export function syncReport(spec, T) {
  const G = T.grid; if (!G) return null;
  const fps = (spec.format && spec.format.FPS) || 30, ms = v => Math.round(v * 1000), cuts = [], accents = [];
  const nearest = t => { let best = Infinity; const k = Math.floor(G.index(t)); for (const b of [k, k + .5, k + 1]) { const v = t - G.time(b); if (Math.abs(v) < Math.abs(best)) best = v; } for (const [h] of G.hits) if (Math.abs(t - h) < Math.abs(best)) best = t - h; return best; };
  T.shots.forEach((s, i) => { if (i) { const t = Math.ceil(s.start * fps - 1e-6) / fps; cuts.push({ shot: s.id, t, ms: ms(t - G.time(Math.round(G.index(t)))), spoken: !!(s.phrases || T.shots[i - 1].phrases) }); } });
  const add = (i, what, a, t) => { const sh = T.shots[i], aim = pulse(a) ? sh.start + T.anchor(i, { ...a, off: 0 }) : null; accents.push({ shot: sh.id, what, t, ms: ms(aim === null ? nearest(t) : t - aim) }); };
  spec.shots.forEach((sh, i) => {
    const t0 = T.shots[i].start;
    try {
      for (const say of [].concat(sh.say || [])) {
        const k = say && typeof say.text === 'string' ? starred(say.text) : -1;
        if (k < 0 || say.payoff === undefined || (typeof say.payoff !== 'number' && !pulse(say.payoff))) continue;
        const start = say.start !== undefined ? T.anchor(i, say.start) : T.firstWord(i), p = Timing.pace(start, T.anchor(i, say.payoff), k, T.beat, true);
        add(i, `payoff "${/\*([^*]+)\*/.exec(say.text)?.[1] ?? ''}"`, say.payoff, t0 + start + (k * p.per + p.gap) * T.beat);
      }
      for (const e of [].concat(sh.sfx || [])) {
        const a = e.at ?? 0; if (e.kind === 'whoosh' || (typeof a !== 'number' && !pulse(a))) continue;
        if (e.kind === 'riser') { const t = t0 + T.anchor(i, a) + (e.dur ?? 1); add(i, 'riser (its end)', 0, t); } else add(i, `sfx ${e.kind}`, a, t0 + T.anchor(i, a));
      }
      for (const [p, a] of pulses(sh.picture, 'picture')) add(i, p, a, t0 + T.anchor(i, a));
    } catch { /* an anchor that does not resolve is an error of its own in the linter */ }
  });
  return { frame: 1000 / fps, cuts, accents };
}
/** The line of the build log: "cuts on the beat: 9 of 9 (the worst is 14 ms off)". */
export function syncLine(r) {
  const tol = 1.5 * r.frame, on = r.cuts.filter(c => Math.abs(c.ms) <= tol), worst = on.reduce((m, c) => Math.max(m, Math.abs(c.ms)), 0), off = r.cuts.length - on.length;
  const acc = r.accents.filter(a => Math.abs(a.ms) <= tol).length;
  return `cuts on the beat: ${on.length} of ${r.cuts.length}${on.length ? ` (within ${worst} ms)` : ''}${off && r.cuts.some(c => c.spoken) ? `, ${off} set by the words` : ''}${r.accents.length ? `; accents: ${acc} of ${r.accents.length}` : ''}`;
}

// ---------------------------------------------------------------- the finished video against the beat
const grab = (args) => new Promise((res, rej) => { const p = spawn('ffmpeg', ['-v', 'error', ...args], { stdio: ['ignore', 'pipe', 'inherit'] }), parts = []; p.stdout.on('data', d => parts.push(d)); p.on('error', rej); p.on('close', c => c ? rej(new Error(`ffmpeg exit ${c}`)) : res(Buffer.concat(parts))); });
/**
 * Nothing of the plan is trusted here but the list of cuts: the beats are tracked again on the sound of the video, and the picture is searched for the
 * frame where it changes. audio: a file to listen to instead of the video's own sound (a voice hides the beat, so a voiced film gives its music).
 * -> { cuts: [{ shot, t, seen, sound, ms }], beats }   seen: the time of the first frame of the new shot (hard cuts only), sound: the nearest beat, ms: seen - sound
 */
export async function measureSync(mp4, { spec, T, audio = null }) {
  const fps = (spec.format && spec.format.FPS) || 30, map = beatMap(await decodePCM(audio || mp4, SR), SR, { bpb: T.grid.bpb });
  if (!map) return null;
  const w = 54, h = 96, px = w * h, f = await grab(['-i', mp4, '-an', '-vf', `scale=${w}:${h}:flags=area,format=gray`, '-f', 'rawvideo', '-']), n = Math.floor(f.length / px);
  const diff = k => { if (k < 1 || k >= n) return 0; let s = 0; for (let i = 0; i < px; i++) s += Math.abs(f[k * px + i] - f[(k - 1) * px + i]); return s / px; };
  const cuts = T.shots.slice(1).map((s, k) => {
    const type = spec.shots[k + 1].in, hard = !type || type === 'cut', at = Math.ceil(s.start * fps - 1e-6); let best = at;
    if (hard) for (let q = at - 5; q <= at + 5; q++) if (diff(q) > diff(best)) best = q;
    const seen = best / fps, sound = map.beats.reduce((m, b) => Math.abs(b - seen) < Math.abs(m - seen) ? b : m, Infinity);
    return { shot: s.id, t: at / fps, seen, hard, sound, ms: Math.round((seen - sound) * 1000) };
  });
  return { cuts, beats: map.beats, frame: 1000 / fps };
}
