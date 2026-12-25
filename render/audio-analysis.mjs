// Audio analysis shared by analyze.mjs, beatmap.mjs and beat-sync.mjs: decoding through ffmpeg, an onset envelope
// (spectral flux), onset peaks, local tempo, a dynamic-programming beat tracker, the beat map of a track and loudness.
// No dependencies besides ffmpeg on PATH.
import { spawn } from 'node:child_process';

export function decodePCM(file, sr = 11025) {
  return new Promise((res, rej) => {
    const p = spawn('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', String(sr), '-f', 'f32le', '-'], { stdio: ['ignore', 'pipe', 'inherit'] });
    const parts = [];
    p.stdout.on('data', d => parts.push(d));
    p.on('error', rej);
    p.on('close', c => {
      if (c !== 0) return rej(new Error(`ffmpeg exit ${c} while decoding ${file}`));
      const b = Buffer.concat(parts);
      res(new Float32Array(b.buffer, b.byteOffset, Math.floor(b.length / 4)));
    });
  });
}

function fft(re, im) {                       // in place, radix-2, length = power of two
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const ur = re[i + k], ui = im[i + k], vr = re[i + k + len / 2] * cr - im[i + k + len / 2] * ci, vi = re[i + k + len / 2] * ci + im[i + k + len / 2] * cr;
        re[i + k] = ur + vr; im[i + k] = ui + vi; re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
}

// Spectral flux on a log-magnitude spectrum, about 100 frames per second by default: the hop is a whole number of samples, so the
// true rate is returned as `fps` (100.23 at 11025 Hz). Use it for times: with 100 the beats slip 0.14 s in a minute.
// Returns the full-band envelope and a low-band one (kicks, bass) used to find downbeats.
export function onsetEnvelope(x, sr, { fps = 100, win = 1024 } = {}) {
  const hop = Math.round(sr / fps), n = Math.floor((x.length - win) / hop) + 1;
  const env = new Float32Array(Math.max(0, n)), low = new Float32Array(Math.max(0, n));
  const hann = Float64Array.from({ length: win }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / win));
  const lowBin = Math.round(180 / (sr / win));
  let prev = new Float64Array(win / 2);
  const re = new Float64Array(win), im = new Float64Array(win);
  for (let f = 0; f < n; f++) {
    for (let i = 0; i < win; i++) { re[i] = x[f * hop + i] * hann[i]; im[i] = 0; }
    fft(re, im);
    let s = 0, sl = 0; const cur = new Float64Array(win / 2);
    for (let k = 1; k < win / 2; k++) { const m = Math.log1p(10 * Math.hypot(re[k], im[k])); cur[k] = m; const d = m - prev[k]; if (d > 0) { s += d; if (k <= lowBin) sl += d; } }
    env[f] = s; low[f] = sl; prev = cur;
  }
  return { env, low, fps: sr / hop };
}

// The envelope the beat is tracked on: the full band and the low one, each on its own scale. Alone, the full band follows the loudest
// cymbal, which often plays between the beats; the kick and the bass play on them.
export function beatEnvelope({ env, low }, k = 1.5) {
  const sd = a => { let m = 0, v = 0; for (const x of a) m += x; m /= a.length || 1; for (const x of a) v += (x - m) ** 2; return Math.sqrt(v / (a.length || 1)) || 1; };
  const a = sd(env), b = sd(low);
  return Float32Array.from(env, (v, i) => v / a + k * low[i] / b);
}

// Local peaks above a moving threshold, at least minGap seconds apart
export function onsetPeaks(env, fps, { k = 1.5, minGap = .08, span = .5 } = {}) {
  const w = Math.round(span * fps), out = [];
  let mean = 0; for (const v of env) mean += v; mean /= env.length || 1;
  let last = -1e9;
  for (let i = 1; i < env.length - 1; i++) {
    let s = 0, c = 0; for (let j = Math.max(0, i - w); j < Math.min(env.length, i + w); j++) { s += env[j]; c++; }
    const thr = s / c * k + mean * .2;
    if (env[i] > thr && env[i] >= env[i - 1] && env[i] >= env[i + 1] && i / fps - last >= minGap) { out.push({ t: i / fps, s: env[i] }); last = i / fps; }
  }
  return out;
}

// Tempo of one stretch of the envelope, inside [lo, hi] BPM: a comb of 1, 2, 3 and 4 beats on the autocorrelation. The lags are not whole
// frames (a beat of 123.4 BPM is 48.7 of them), so the autocorrelation is read between its points. Four teeth tell a beat from one and a half.
export function tempoOf(env, fps, a = 0, b = env.length, { lo = 80, hi = 180 } = {}) {
  const seg = env.slice(a, b), n = seg.length; if (n < fps * 2) return null;
  let m = 0; for (const v of seg) m += v; m /= n;
  const cache = new Map(), at = lag => { if (!cache.has(lag)) { let s = 0; for (let i = lag; i < n; i++) s += (seg[i] - m) * (seg[i - lag] - m); cache.set(lag, lag < n * .8 ? s / (n - lag) : 0); } return cache.get(lag); };
  const ac = x => { const i = Math.floor(x), p = x - i; return Math.max(at(i), at(i + 1)) * .5 + (at(i) * (1 - p) + at(i + 1) * p) * .5; };
  const score = bpm => { const L = 60 / bpm * fps; let s = 0; for (let k = 1; k <= 4; k++) s += ac(L * k); return s - Math.abs(s) * .1 * Math.log2(bpm / 120) ** 2; };
  let best = lo, bv = -Infinity;
  for (let q = lo; q <= hi; q += .25) { const v = score(q); if (v > bv) { bv = v; best = q; } }
  // the fourth tooth is the sharpest measure of the period: the centre of its peak
  const L4 = 240 / best * fps, i = Math.round(L4); let p = i; for (let j = i - 2; j <= i + 2; j++) if (at(j) > at(p)) p = j;
  const y0 = at(p - 1), y1 = at(p), y2 = at(p + 1), d = (y0 - y2) / (2 * (y0 - 2 * y1 + y2) || 1);
  return at(p) > 0 ? 240 * fps / (p + (Math.abs(d) < 1 ? d : 0)) : best;
}

export function localTempo(env, fps, { win = 8, step = 4, lo = 80, hi = 180 } = {}) {
  const out = [];
  for (let t = 0; t + win <= env.length / fps + 1e-9; t += step) { const bpm = tempoOf(env, fps, Math.round(t * fps), Math.round((t + win) * fps), { lo, hi }); if (bpm) out.push({ t: t + win / 2, bpm }); }
  return out;
}

// local tempo as a function of time, linearly interpolated between windows
export function tempoCurve(tempo, fallback = 120) {
  if (!tempo.length) return () => fallback;
  return t => {
    if (t <= tempo[0].t) return tempo[0].bpm;
    for (let i = 1; i < tempo.length; i++) if (t < tempo[i].t) { const a = tempo[i - 1], b = tempo[i], p = (t - a.t) / (b.t - a.t); return a.bpm + (b.bpm - a.bpm) * p; }
    return tempo[tempo.length - 1].bpm;
  };
}

// How firmly events (cuts) are locked to a beat grid. Each event gets a phase 0..1 inside its beat.
// R is the circular concentration of phases (1 = every cut at the same phase, random ≈ 1/sqrt(n)).
// The tracker may put "one" on the offbeat, so the share is counted around the dominant phase:
// random events land within ±0.1 of any phase 20% of the time.
export function gridFit(events, beats) {
  if (beats.length < 2) return null;
  const ph = [];
  for (const t of events) { const i = beats.findIndex(b => b > t); if (i >= 1) ph.push((t - beats[i - 1]) / (beats[i] - beats[i - 1])); }
  if (!ph.length) return null;
  let c = 0, s = 0; for (const p of ph) { c += Math.cos(2 * Math.PI * p); s += Math.sin(2 * Math.PI * p); }
  const R = Math.hypot(c, s) / ph.length, phase = ((Math.atan2(s, c) / (2 * Math.PI)) + 1) % 1;
  const dist = p => { const d = Math.abs(p - phase) % 1; return Math.min(d, 1 - d); };
  return { R, phase, locked: ph.filter(p => dist(p) < .1).length / ph.length, n: ph.length, chanceR: 1 / Math.sqrt(ph.length) };
}

// Ellis-style beat tracking: each frame's score is its onset strength plus the best score one
// beat period earlier, penalized for deviating from the local tempo. Backtrack from the best end.
export function trackBeats(env, fps, tempoAt, { tight = 100 } = {}) {
  const n = env.length; let mean = 0, sd = 0;
  for (const v of env) mean += v; mean /= n; for (const v of env) sd += (v - mean) ** 2; sd = Math.sqrt(sd / n) || 1;
  const o = Float64Array.from(env, v => (v - mean) / sd);
  const score = new Float64Array(n), back = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const P = 60 * fps / tempoAt(i / fps); let best = 0, arg = -1;
    for (let p = Math.round(P / 2); p <= Math.round(P * 2); p++) {
      const j = i - p; if (j < 0) break;
      const v = score[j] - tight * Math.log(p / P) ** 2;
      if (arg < 0 || v > best) { best = v; arg = j; }
    }
    score[i] = o[i] + (arg >= 0 ? best : 0); back[i] = arg;
  }
  const tailFrom = Math.max(0, n - Math.round(60 * fps / tempoAt(n / fps)));
  let i = tailFrom; for (let k = tailFrom; k < n; k++) if (score[k] > score[i]) i = k;
  const beats = []; while (i >= 0) { beats.push(i / fps); i = back[i]; }
  return beats.reverse();
}

// The beat map of a track: tracked beats made exact, the downbeats, the strong hits, how loud each bar is and where the track lifts.
// x: mono samples. Times are seconds of the track. null when no pulse was found.
//   { duration, bpb, phase, beats: [t], bars: [{ t, bpm, db }], hits: [{ t, s }], lift: bar number | null }
//   phase: which beat is the first "one"; bar n starts at beats[phase + n * bpb]. s: the strength of a hit, 1 = a usual beat of this track.
export const MAP_VERSION = 1;                    // part of the key of a cached map: raise it when the analysis changes
const LATENCY = .033;                            // the flux peaks when a sound has entered most of the 46 ms window: this much before its attack
export function beatMap(x, sr, { bpb = 4 } = {}) {
  const on = onsetEnvelope(x, sr, { win: 512 }), { low, fps } = on, env = beatEnvelope(on), duration = x.length / sr;
  if (env.length < fps * 4) return null;
  const db = (t0, t1) => { const p = Math.max(0, Math.round(t0 * sr)), q = Math.min(x.length, Math.round(t1 * sr)); let e = 0; for (let i = p; i < q; i++) e += x[i] * x[i]; return 10 * Math.log10(e / Math.max(1, q - p) + 1e-12); };
  const raw = trackBeats(env, fps, tempoCurve(localTempo(env, fps)));
  // the tracker always finds something: in noise and in speech its steps differ by 40 ms and more from one to the next, in music by 10
  const steps = raw.slice(1).map((t, i) => t - raw[i]);
  if (steps.length < bpb * 2 || median(steps.slice(1).map((v, i) => Math.abs(v - steps[i]))) > .025) return null;
  let beats = straighten(raw.map(t => peakNear(env, fps, t))).map(t => t + LATENCY);
  // the tracker also counts through silence: the grid starts and ends with the sound
  const floor = Math.max(-65, db(0, duration) - 30), heard = t => db(t, t + .25) > floor;
  while (beats.length && (beats[0] < -.02 || !heard(beats[0]))) beats.shift();
  while (beats.length && !heard(beats[beats.length - 1])) beats.pop();
  beats = beats.map(t => Math.max(0, t));
  if (beats.length < bpb * 2) return null;
  const top = (e, t) => { const i = Math.round((t - LATENCY) * fps); let m = 0; for (let j = Math.max(0, i - 3); j <= Math.min(e.length - 1, i + 3); j++) m = Math.max(m, e[j]); return m; };

  // the downbeat: the phase of the bar with the most low-end attack (the kick and the bass land on "one")
  let phase = 0, bv = -1;
  for (let k = 0; k < bpb; k++) { let v = 0, n = 0; for (let i = k; i < beats.length; i += bpb) { v += top(low, beats[i]); n++; } if (v / n > bv) { bv = v / n; phase = k; } }
  const bars = [];
  for (let i = phase; i + bpb < beats.length; i += bpb) bars.push({ t: beats[i], bpm: 60 * bpb / (beats[i + bpb] - beats[i]), db: db(beats[i], beats[i + bpb]) });

  // the lift: the bar from which the track is fuller than before it, over up to four bars on each side. Fuller is louder and busier: a mastered
  // track hides its drop from the loudness alone.
  const busy = b => { const p = Math.round(b.t * fps), q = Math.min(env.length, Math.round((b.t + 60 * bpb / b.bpm) * fps)); let v = 0; for (let j = p; j < q; j++) v += env[j]; return 10 * Math.log10(v / Math.max(1, q - p) + 1e-6); };
  const full = bars.map(b => b.db + busy(b)), mean = (p, q) => full.slice(p, q).reduce((v, w) => v + w, 0) / (q - p);
  let lift = null, rise = 2.5;
  for (let i = 2; i + 2 <= bars.length; i++) { const v = mean(i, Math.min(bars.length, i + 4)) - mean(Math.max(0, i - 4), i); if (v > rise && full[i] > full[i - 1]) { rise = v; lift = i; } }

  // strong hits: the peaks that stand above a usual beat
  const usual = median(beats.map(t => top(env, t))) || 1, peaks = [];
  for (let i = 1; i < env.length - 1; i++) if (env[i] >= env[i - 1] && env[i] > env[i + 1] && env[i] > usual * 1.1) peaks.push({ t: Math.max(0, peakNear(env, fps, i / fps) + LATENCY), s: env[i] / usual });
  const hits = []; for (const p of peaks.sort((p, q) => q.s - p.s)) if (hits.every(h => Math.abs(h.t - p.t) >= .2)) hits.push(p);
  return { duration, bpb, phase, beats, bars, hits: hits.sort((p, q) => p.t - q.t), lift };
}
// the top of the envelope's peak next to t, between its frames
function peakNear(env, fps, t) {
  const i = Math.round(t * fps); let p = i; for (let j = Math.max(1, i - 1); j <= Math.min(env.length - 2, i + 1); j++) if (env[j] > env[p]) p = j;
  const y0 = env[p - 1], y1 = env[p], y2 = env[p + 1], d = (y0 - y2) / (2 * (y0 - 2 * y1 + y2) || 1);
  return (p + (y1 >= y0 && y1 >= y2 && Math.abs(d) < 1 ? d : 0)) / fps;
}
// Takes the jitter out of tracked beats (they sit on 10 ms frames, and a beat nobody plays is a guess): each beat is read off a straight
// line through its neighbours. Of the lines through the beats before, around and after it the best fitting one counts, so a change of tempo
// stays sharp. A line that leaves the beat itself out has to fit much better: it corrects a beat that was guessed wrong.
function straighten(b, r = 6) {
  return b.map((t, i) => {
    let best = null;
    for (const [p, q, w] of [[i - r, i, 1], [i - r / 2, i + r / 2, 1], [i, i + r, 1], [i - r - 1, i - 1, 1.5], [i + 1, i + r + 1, 1.5]]) {
      if (p < 0 || q >= b.length) continue;
      let sk = 0, st = 0, skk = 0, skt = 0; const n = q - p + 1;
      for (let j = p; j <= q; j++) { const k = j - i; sk += k; st += b[j]; skk += k * k; skt += k * b[j]; }
      const v = (n * skt - sk * st) / (n * skk - sk * sk), c = (st - v * sk) / n; let e = .004;
      for (let j = p; j <= q; j++) e += Math.abs(b[j] - c - v * (j - i));
      if (!best || e * w < best.e) best = { e: e * w, c };
    }
    // a tempo that glides bends the line: a parabola through the four beats on each side, when it fits much better
    if (i >= 4 && i + 4 < b.length) {
      let s0 = 0, s1 = 0, s2 = 0; for (let k = -4; k <= 4; k++) { s0 += b[i + k]; s1 += k * b[i + k]; s2 += k * k * b[i + k]; }
      const c = (59 * s0 - 5 * s2) / 231, v = s1 / 60, a = (s2 - 60 * c) / 708; let e = .004;
      for (let k = -4; k <= 4; k++) e += Math.abs(b[i + k] - c - v * k - a * k * k);
      if (e * 7 / 9 * 1.3 < best.e) return c;
    }
    return best ? best.c : t;
  });
}

// RMS loudness in dBFS per window
export function loudness(x, sr, win = 2) {
  const n = Math.round(win * sr), out = [];
  for (let a = 0; a < x.length; a += n) { let s = 0; const b = Math.min(x.length, a + n); for (let i = a; i < b; i++) s += x[i] * x[i]; out.push({ t: a / sr, db: 10 * Math.log10(s / Math.max(1, b - a) + 1e-12) }); }
  return out;
}

export const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const fmtTime = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
