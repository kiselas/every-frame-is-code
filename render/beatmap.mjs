// Turns a music track into a tempo map the film can be cut to: beats, downbeats, strong hits, how loud each bar is, and a
// runtime/film.js tempo spec [{bar, bpm}]. With --trim, also writes the track cut so that the first
// downbeat is at 0:00, so the film's bar 1 starts with the music.
// Usage: node beatmap.mjs <track> [out.json] [--trim track-trimmed.wav] [--bpb 4] [--tol 1.5] [--bars]
//   --bars   print every bar: its number, its time in the track, its tempo and its loudness (to choose "sync": { "bar": n }, 41-beat-sync.md)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { decodePCM, beatMap, loudness, median, fmtTime } from './audio-analysis.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : d; };
const flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const trim = opt('--trim', null), BPB = parseInt(opt('--bpb', '4'), 10), TOL = parseFloat(opt('--tol', '1.5')) / 100, showBars = flag('--bars');
const [input, outArg] = args;
if (!input) { console.error('usage: node beatmap.mjs <track> [out.json] [--trim trimmed.wav] [--bpb 4] [--tol 1.5] [--bars]'); process.exit(1); }
const out = outArg || input.replace(/\.[^.]+$/, '') + '.beats.json';

const sr = 11025, x = await decodePCM(input, sr), DUR = x.length / sr;
const map = beatMap(x, sr, { bpb: BPB });
if (!map) { console.error('too few beats found: is this music with a pulse?'); process.exit(1); }
const { beats, phase } = map, offset = beats[phase], grid = beats.slice(phase).map(b => b - offset);

// tempo per bar, then merge bars into constant-tempo segments
const sm = map.bars.map((b, i) => ({ bar: i, bpm: median(map.bars.slice(Math.max(0, i - 1), i + 2).map(q => q.bpm)) }));
const segs = [];
for (const b of sm) {
  const cur = segs[segs.length - 1];
  if (cur && Math.abs(b.bpm - cur.mean) / cur.mean < TOL) { cur.vals.push(b.bpm); cur.mean = median(cur.vals); }
  else segs.push({ bar: b.bar, vals: [b.bpm], mean: b.bpm });
}
const spec = segs.map(s => ({ bar: s.bar, bpm: +s.mean.toFixed(2) }));

// how far the constant-tempo map drifts from the tracked beats
const bpmAtBar = bar => { let v = spec[0].bpm; for (const s of spec) if (bar >= s.bar) v = s.bpm; return v; };
let t = 0, drift = 0;
for (let i = 1; i < grid.length; i++) { t += 60 / bpmAtBar(Math.floor((i - 1) / BPB)); drift = Math.max(drift, Math.abs(t - grid[i])); }

const loud = loudness(x, sr, 1), medDb = median(loud.map(l => l.db));
const result = {
  file: path.basename(input), duration: +DUR.toFixed(3), offset: +offset.toFixed(3), beatsPerBar: BPB,
  tempo: spec, bars: Math.floor(grid.length / BPB), maxDriftMs: Math.round(drift * 1000), lift: map.lift,
  beats: grid.map(b => +b.toFixed(3)), downbeats: grid.filter((_, i) => i % BPB === 0).map(b => +b.toFixed(3)),
  barDb: map.bars.map(b => +b.db.toFixed(1)),
  quiet: loud.filter(l => l.db < medDb - 8).map(l => +(l.t - offset).toFixed(1)).filter(v => v >= 0),
  hits: map.hits.map(h => +(h.t - offset).toFixed(3)).filter(v => v >= 0),
};
fs.writeFileSync(out, JSON.stringify(result, null, 1));

console.log(`${input}: ${fmtTime(DUR)}, ${beats.length} beats, first downbeat at ${offset.toFixed(3)} s, ${result.bars} bars`);
console.log(`tempo map (film.js): ${JSON.stringify(spec)}`);
console.log(`max drift of the map from the tracked beats: ${result.maxDriftMs} ms${result.maxDriftMs > 40 ? '  (large: the track is not on a steady grid; cut to result.beats instead)' : ''}`);
console.log(map.lift === null ? 'no lift: the track keeps one level' : `the track lifts at bar ${map.lift} (${fmtTime(map.bars[map.lift].t)})`);
if (showBars) {
  const lo = Math.min(...map.bars.map(b => b.db));
  console.log(' bar     time     bpm      dB');
  map.bars.forEach((b, i) => console.log(`${String(i).padStart(4)}  ${fmtTime(b.t).padStart(7)}  ${b.bpm.toFixed(1).padStart(6)}  ${b.db.toFixed(1).padStart(6)}  ${'#'.repeat(Math.round(Math.min(30, b.db - lo) + 1))}${i === map.lift ? '  <- lift' : ''}`));
}
console.log(`written: ${out}`);

if (trim) {
  await new Promise((res, rej) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-y', '-ss', String(offset), '-i', input, '-ar', '48000', '-ac', '2', trim], { stdio: 'inherit' });
    p.on('close', c => c === 0 ? res() : rej(new Error(`ffmpeg exit ${c}`)));
  });
  console.log(`trimmed track: ${trim} (bar 1 at 0:00; render with --music ${trim})`);
}
