// When was every word said? For engines that return only sound. Three ways, best first:
//   local     faster-whisper on this computer (render/align.py)
//   whisper   a transcription through OpenRouter: the audio is sent there, paid
//   letters   no recognition: words are spread by length between the pauses of the audio, marked approx
import { spawnSync } from 'node:child_process';
import { clean, wordsOf } from './voice-engines.mjs';

const norm = w => w.toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, '');
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };

/** Script words -> the recognized words (global alignment on the normalized text): [{ start, end }] per script word, or null when they do not match. */
export function alignToScript(scriptWords, heard) {
  const A = scriptWords.map(norm), B = heard.map(h => norm(h.word)), n = A.length, m = B.length;
  const sim = (a, b) => !a || !b ? -1 : a === b ? 2 : (1 - lev(a, b) / Math.max(a.length, b.length)) >= 0.6 ? 1 : -1;
  const S = Array.from({ length: n + 1 }, () => new Float32Array(m + 1)); for (let i = 1; i <= n; i++) S[i][0] = -i; for (let j = 1; j <= m; j++) S[0][j] = -j;
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) S[i][j] = Math.max(S[i - 1][j - 1] + sim(A[i - 1], B[j - 1]), S[i - 1][j] - 1, S[i][j - 1] - 1);
  const out = Array(n).fill(null); let i = n, j = m, hit = 0;
  while (i > 0 && j > 0) { if (S[i][j] === S[i - 1][j - 1] + sim(A[i - 1], B[j - 1])) { if (sim(A[i - 1], B[j - 1]) > 0) { out[i - 1] = { start: heard[j - 1].start, end: heard[j - 1].end }; hit++; } i--; j--; } else if (S[i][j] === S[i - 1][j] - 1) i--; else j--; }
  if (hit < 0.7 * n) return null;
  for (let k = 0; k < n; k++) if (!out[k]) {                       // a word nobody heard: between its neighbours, by letter count
    let a = k - 1, b = k + 1; while (a >= 0 && !out[a]) a--; while (b < n && !out[b]) b++;
    const t0 = a >= 0 ? out[a].end : out[b] ? Math.max(0, out[b].start - 0.3) : 0, t1 = b < n ? out[b].start : t0 + 0.3, run = scriptWords.slice(a + 1, b).reduce((s, w) => s + w.length, 0) || 1;
    let at = t0; for (let q = a + 1; q < b; q++) { const len = Math.max(0, t1 - t0) * scriptWords[q].length / run; if (!out[q]) out[q] = { start: at, end: at + len, guessed: true }; at += len; }
  }
  return out;
}

export const duration = f => parseFloat(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).stdout.toString());
/** The silences of a file, [start, end] in seconds. */
export function silences(f, { noise = -40, min = 0.05 } = {}) {
  const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', `silencedetect=noise=${noise}dB:d=${min}`, '-f', 'null', '-']).stderr.toString(), d = duration(f);
  const a = [...t.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => Math.max(0, +m[1])), b = [...t.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]);
  return a.map((s, i) => [s, b[i] ?? d]);
}
/** What counts as silence in a recording made at home, in dB: 32 dB under its loudest moment, so the noise of a room is not taken for speech. */
export function quietLevel(f) {
  const t = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', f, '-af', 'volumedetect', '-f', 'null', '-']).stderr.toString(), peak = parseFloat((/max_volume: (-?[\d.]+)/.exec(t) || [])[1]);
  return Number.isFinite(peak) ? Math.round(Math.max(-55, Math.min(-28, peak - 32))) : -40;
}
/** The speech of a file: from the end of the leading silence to the start of the trailing one. */
export function speechSpan(f, gaps = silences(f), d = duration(f)) {
  const first = gaps[0], last = gaps[gaps.length - 1];
  return { start: first && first[0] <= 0.01 ? first[1] : 0, end: last && last[1] >= d - 0.02 && last[0] > 0.01 ? last[0] : d };
}

/** Words by letter count over the speech, held in place by its pauses: a pause that lies near a punctuation mark is taken for that mark's. */
export function spread(text, span, gaps = []) {
  const tokens = text.split(/\s+/).filter(Boolean), ws = [], marks = [];
  for (const t of tokens) {
    if (/[\p{L}\p{N}]/u.test(t)) { ws.push(t); if (/[.,;:!?…—–]["»)]*$/.test(t)) marks.push(ws.length); } else if (ws.length && marks[marks.length - 1] !== ws.length) marks.push(ws.length);
  }
  const lens = ws.map(w => w.length + 1), total = lens.reduce((a, b) => a + b, 0), inner = gaps.filter(([a, b]) => a > span.start + .02 && b < span.end - .02);
  const speech = span.end - span.start - inner.reduce((s, [a, b]) => s + b - a, 0);
  const at = i => lens.slice(0, i).reduce((a, b) => a + b, 0) / total * speech;             // speech time (pauses left out) before word i
  const heard = inner.map(([a, b], i) => ({ a, b, t: a - span.start - inner.slice(0, i).reduce((s, [x, y]) => s + y - x, 0) }));
  const pins = [];
  for (const g of [...heard].sort((x, y) => (y.b - y.a) - (x.b - x.a))) {                   // the longest pauses choose first
    const free = marks.filter(m => m < ws.length && !pins.some(p => p.m === m || (p.m < m) !== (p.a < g.a))).sort((p, q) => Math.abs(at(p) - g.t) - Math.abs(at(q) - g.t))[0];
    if (free !== undefined && Math.abs(at(free) - g.t) < Math.max(.6, speech * .15)) pins.push({ m: free, a: g.a, b: g.b });
  }
  pins.sort((x, y) => x.m - y.m);
  const out = []; let i0 = 0, t0 = span.start;
  for (const p of [...pins, { m: ws.length, a: span.end, b: span.end }]) {
    const n = lens.slice(i0, p.m).reduce((a, b) => a + b, 0); let t = t0;
    for (let i = i0; i < p.m; i++) { const d = (p.a - t0) * lens[i] / n; out.push({ word: clean(ws[i]), start: +t.toFixed(3), end: +(t + d).toFixed(3), approx: true }); t += d; }
    i0 = p.m; t0 = p.b;
  }
  return out;
}

/** The recognizer's words put on the script's words, with its known weak spots repaired. null: it heard something else.
 *  `reach`: how far (s) the first and the last word may be moved to the edge of the sound. A synthesized take is speech from edge to edge; a recording may start with a cough. */
export function fromHeard(text, heard, span, { reach = Infinity, gaps = [] } = {}) {
  const ws = wordsOf(text), al = heard && heard.length ? alignToScript(ws, heard) : null;
  if (!al) return null;
  const words = ws.map((w, k) => ({ word: clean(w), start: +al[k].start.toFixed(3), end: +al[k].end.toFixed(3), ...(al[k].guessed ? { approx: true } : {}) }));
  for (let k = 1; k < words.length; k++) {                        // two words heard as one: the recognizer gives the second no time, so the pair's span is shared by letter count
    const x = words[k - 1], y = words[k];
    if (y.end - y.start < 0.06 && x.end - x.start > 0.12) { const e = Math.max(x.end, y.end), m = +(x.start + (e - x.start) * x.word.length / (x.word.length + y.word.length)).toFixed(3); x.end = m; y.start = m; y.end = +e.toFixed(3); }
  }
  for (const w of words) for (const [a, b] of gaps) {              // nobody starts or ends a word in the middle of a silence
    if (w.start >= a && w.start < b && b < w.end - 0.04) w.start = +b.toFixed(3);
    if (w.end > a && w.end <= b && a > w.start + 0.04) w.end = +a.toFixed(3);
  }
  // a recognizer puts the first word up to 0.3 s late and the last one early: the takes are cut by these two times, so they must be the edges of the real sound
  const first = words[0], last = words[words.length - 1];
  if (first.start < span.start || first.start - span.start <= reach) first.start = +span.start.toFixed(3);
  if (last.end > span.end || span.end - last.end <= reach) last.end = +span.end.toFixed(3);
  if (first.end <= first.start) first.end = +(first.start + 0.1).toFixed(3);
  if (last.end <= last.start) last.end = +(last.start + 0.1).toFixed(3);
  return words;
}

/** Heard words -> the paragraphs of a script: a pause of `gap` seconds after the end of a sentence, or a very long one anywhere, starts a new paragraph. */
export function paragraphs(heard, gap = 0.6) {
  const out = []; let cur = [];
  heard.forEach((w, i) => {
    cur.push(w.word.trim());
    const next = heard[i + 1], pause = next ? next.start - w.end : Infinity;
    if (pause >= gap * 2.5 || (pause >= gap && /[.!?…]["»)]*$/.test(w.word.trim()))) { out.push(cur.join(' ')); cur = []; }
  });
  return out;
}
