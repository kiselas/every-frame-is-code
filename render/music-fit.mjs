// Fit a music take (ACE-Step, Strudel, a licensed track) to a film: cut to the film's length, fade in and out, set the level
// against the voice, and duck it under the speech. Writes one WAV that render.mjs mixes with --music.
//
// Usage:  node music-fit.mjs take.wav --words out/voice.words.json --voice out/voice.wav --duration 61.5 --out out/music.wav
//
//   --duration S        the film's length in seconds (required)
//   --words FILE        voice.words.json: the music is ducked while someone speaks (without it: no ducking)
//   --voice FILE        voice.wav: sets the level of the music against the voice (without it: --gain-db is used as it is)
//   --under 17          loudness of the music UNDER speech, in LU below the voice (a bed: 15-20)
//   --duck 9            how many dB the music drops while a word is spoken; in the pauses it comes back by that much
//   --attack 0.15       seconds to go down at the first word        --release 0.5   seconds to come back after the last word
//   --merge 0.5         a pause shorter than this is not a pause: the music stays down through it
//   --pad 0.08          the duck starts this early and ends this late around each word
//   --start 0           where in the take the film starts (seconds); the take must be longer than --start + --duration
//   --fade-in 0.8  --fade-out 3
//   --gain-db N         a fixed gain when there is no --voice
//
// The envelope is computed from the word times, not from the voice's level, so it is the same on every run and does not pump on
// a breath. It is written as a float WAV and multiplied in (amultiply).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (name, dflt) => { const i = args.indexOf(name); if (i < 0) return dflt; const v = args[i + 1]; args.splice(i, 2); return v; };
const num = (name, dflt) => parseFloat(opt(name, String(dflt)));

const SR = 48000;
const ffmpeg = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...a]); if (r.status) throw new Error('ffmpeg: ' + r.stderr); };
const durationOf = f => parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.toString());
// integrated loudness (LUFS) of a file, or of a stretch of it
function lufs(file, start = 0, dur = 0) {
  const a = ['-hide_banner', '-nostats', ...(start ? ['-ss', String(start)] : []), ...(dur ? ['-t', String(dur)] : []), '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'];
  const t = spawnSync('ffmpeg', a).stderr.toString(), summary = t.slice(t.lastIndexOf('Summary:'));
  const m = /I:\s+(-?[\d.]+) LUFS/.exec(summary), p = /Peak:\s+(-?[\d.]+) dBFS/.exec(summary);
  if (!m) throw new Error('could not measure the loudness of ' + file);
  return { lufs: parseFloat(m[1]), peak: p ? parseFloat(p[1]) : null };
}

// the gain envelope: 1 outside speech, 10^(-duck/20) inside, with an attack and a release. Float32 samples at SR.
export function duckEnvelope(words, duration, { duck = 9, attack = 0.15, release = 0.5, merge = 0.5, pad = 0.08 } = {}) {
  const spans = [];
  for (const w of words) {
    const a = Math.max(0, w.start - pad), b = w.end + pad, last = spans[spans.length - 1];
    if (last && a - last[1] < merge) last[1] = Math.max(last[1], b); else spans.push([a, b]);
  }
  const n = Math.ceil(duration * SR), env = new Float32Array(n), low = Math.pow(10, -duck / 20);
  const ca = 1 - Math.exp(-1 / (attack * SR)), cr = 1 - Math.exp(-1 / (release * SR));
  let y = 1, k = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    while (k < spans.length && t >= spans[k][1]) k++;
    const target = k < spans.length && t >= spans[k][0] ? low : 1;
    y += (target - y) * (target < y ? ca : cr);
    env[i] = y;
  }
  return { env, spans };
}
const writeFloatWav = (file, samples) => {                       // mono, 32-bit float
  const h = Buffer.alloc(44), data = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
};

export function fitMusic({ take, out, duration, words = null, voice = null, under = 17, duck = 9, attack = 0.15, release = 0.5, merge = 0.5, pad = 0.08, start = 0, fadeIn = 0.8, fadeOut = 3, gainDb = -12 }) {
  const have = durationOf(take);
  if (have < start + duration - 0.05) throw new Error(`the take is ${have.toFixed(1)} s, the film needs ${duration.toFixed(1)} s from ${start} s: ask for a longer take (film + 3 s)`);
  const report = { take: path.basename(take), takeSeconds: +have.toFixed(1) };
  const tk = lufs(take, start, duration);
  let gain = gainDb;
  if (voice) {
    const v = lufs(voice);
    // ducked level = voice - under; un-ducked level = that + duck (the swell in a pause and at the ends)
    gain = (v.lufs - under + (words ? duck : 0)) - tk.lufs;
    report.voiceLufs = v.lufs;
  }
  report.takeLufs = tk.lufs; report.gainDb = +gain.toFixed(1);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'music-fit-'));
  try {
    let filter = `[0:a]aformat=sample_rates=${SR}:channel_layouts=stereo,afade=t=in:d=${fadeIn},afade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(3)}:d=${fadeOut},volume=${gain.toFixed(2)}dB[m]`;
    const a = ['-ss', String(start), '-t', String(duration), '-i', take];
    if (words) {
      const { env, spans } = duckEnvelope(words, duration, { duck, attack, release, merge, pad });
      const ef = path.join(tmp, 'env.wav'); writeFloatWav(ef, env);
      a.push('-i', ef); report.duckSpans = spans.length;
      filter += `;[1:a]aformat=sample_rates=${SR}:channel_layouts=stereo[e];[m][e]amultiply[o]`;
    } else filter += ';[m]anull[o]';
    filter += ';[o]alimiter=limit=0.92:attack=5:release=80:level=disabled[z]';
    ffmpeg(...a, '-filter_complex', filter, '-map', '[z]', '-t', String(duration), '-c:a', 'pcm_s16le', '-ar', String(SR), out);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  const res = lufs(out); report.outLufs = res.lufs; report.outPeak = res.peak;
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const wordsFile = opt('--words', ''), voice = opt('--voice', ''), out = opt('--out', ''), duration = num('--duration', 0);
  const o = { under: num('--under', 17), duck: num('--duck', 9), attack: num('--attack', 0.15), release: num('--release', 0.5), merge: num('--merge', 0.5), pad: num('--pad', 0.08), start: num('--start', 0), fadeIn: num('--fade-in', 0.8), fadeOut: num('--fade-out', 3), gainDb: num('--gain-db', -12) };
  const take = args[0];
  if (!take || !out || !duration) { console.error('usage: node music-fit.mjs take.wav --duration S --out music.wav [--words voice.words.json] [--voice voice.wav] [--under 17] [--duck 9]'); process.exit(1); }
  const words = wordsFile ? JSON.parse(fs.readFileSync(wordsFile, 'utf8')) : null;
  const r = fitMusic({ take, out, duration, words, voice: voice || null, ...o });
  console.log(`${out}: ${duration.toFixed(1)} s from ${r.take} (${r.takeSeconds} s); take ${r.takeLufs} LUFS, voice ${r.voiceLufs ?? '-'} LUFS -> gain ${r.gainDb} dB, ${r.duckSpans ?? 0} duck span(s); result ${r.outLufs} LUFS, peak ${r.outPeak} dBFS`);
}
