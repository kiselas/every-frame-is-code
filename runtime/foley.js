// The sounds of things and animals, synthesized like the rest of the kit: a crash, a splat, a bite, a meow, a bark (50-things.md). No recordings, no licences.
//   Foley.play(ac, t, out, kind, { gain, pitch, dur })      the context, the second, where to; KINDS: the names, also for "sfx" of a shot
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Foley = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
/** A generator of noise that is the same every time. */
const noise = seed => { let s = seed | 0; return () => { s = Math.imul(s ^ (s >>> 15), 1 | s); s ^= s + Math.imul(s ^ (s >>> 7), 61 | s); return ((s ^ (s >>> 14)) >>> 0) / 2147483648 - 1; }; };
/** A voice: a buzz through two or three resonances that move, like a throat. f0(k), formants(k) -> [[Hz, width, how loud]], loud(k), k from 0 to 1. */
function voice(sr, d, f0, formants, loud, breath = .06, seed = 7) {
  const n = Math.ceil(sr * d), x = new Float32Array(n), r = noise(seed), z = [[0, 0], [0, 0], [0, 0]]; let ph = 0;
  for (let i = 0; i < n; i++) { const k = i / n, f = f0(k); ph = (ph + f / sr) % 1; const buzz = (1 - 2 * ph) * .5 + .25 * Math.sin(TAU * ph) + breath * r(), F = formants(k); let v = 0; F.forEach(([hz, w, a], j) => { const R = Math.exp(-Math.PI * w / sr), c = 2 * R * Math.cos(TAU * hz / sr), y = (1 - R) * buzz * 2 + c * z[j][0] - R * R * z[j][1]; z[j][1] = z[j][0]; z[j][0] = y; v += y * a; }); x[i] = v * loud(k); }
  return x;
}
const MAKE = {
  crash(sr) { const d = 1.1, n = Math.ceil(sr * d), x = new Float32Array(n), r = noise(3), bits = Array.from({ length: 26 }, (_, i) => ({ f: 1800 + 5200 * Math.abs(r()), t: i < 9 ? .012 * Math.abs(r()) : .04 + .5 * Math.abs(r()) ** 1.6, a: i < 9 ? .5 : .28 * Math.abs(r()) + .05, k: 16 + 40 * Math.abs(r()) })); let hp = 0, was = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = r(); hp = .82 * (hp + w - was); was = w; let v = hp * .75 * Math.exp(-t * 26); for (const b of bits) if (t > b.t) v += b.a * Math.sin(TAU * b.f * (t - b.t)) * Math.exp(-(t - b.t) * b.k); x[i] = v; } return x; },
  splat(sr) { const n = Math.ceil(sr * .42), x = new Float32Array(n), r = noise(5); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, c = .03 + .34 * Math.exp(-t * 20) + .06 * Math.max(0, Math.sin(t * 95)); lp += c * (r() - lp); x[i] = lp * 2.4 * Math.exp(-t * 11) + .6 * Math.sin(TAU * (150 * t - 130 * t * t)) * Math.exp(-t * 24); } return x; },
  bonk(sr) { const n = Math.ceil(sr * .4), x = new Float32Array(n); for (let i = 0; i < n; i++) { const t = i / sr, f = 420 + 260 * Math.exp(-t * 60); x[i] = Math.sin(TAU * f * t) * Math.exp(-t * 17) + .5 * Math.sin(TAU * f * 2.71 * t) * Math.exp(-t * 30); } return x; },
  thud(sr) { const n = Math.ceil(sr * .3), x = new Float32Array(n), r = noise(9); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; lp += .09 * (r() - lp); x[i] = Math.sin(TAU * (110 * t - 90 * t * t)) * Math.exp(-t * 20) + lp * 2 * Math.exp(-t * 34); } return x; },
  pat(sr) { const n = Math.ceil(sr * .12), x = new Float32Array(n), r = noise(11); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr; lp += .22 * (r() - lp); x[i] = lp * 2 * Math.exp(-t * 52) + .5 * Math.sin(TAU * 230 * t) * Math.exp(-t * 46); } return x; },
  scrape(sr, o) { const d = o.dur || .25, n = Math.ceil(sr * d), x = new Float32Array(n), r = noise(13); let a = 0, b = 0; for (let i = 0; i < n; i++) { const k = i / n, w = r(); a += .4 * (w - a); b += .1 * (a - b); x[i] = (a - b) * 1.6 * smooth(k / .2) * smooth((1 - k) / .3) * (.7 + .3 * Math.sin(i / sr * 300)); } return x; },
  munch(sr) { const n = Math.ceil(sr * .2), x = new Float32Array(n), r = noise(17); let lp = 0, was = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = r(); lp += .5 * (w - lp); const g = Math.exp(-t * 60) + .8 * Math.exp(-Math.abs(t - .055) * 90) + .5 * Math.exp(-Math.abs(t - .1) * 80); x[i] = (lp - was * .6) * g; was = lp; } return x; },
  purr(sr, o) { const d = o.dur || 1.6, n = Math.ceil(sr * d), x = new Float32Array(n), r = noise(19); let lp = 0; for (let i = 0; i < n; i++) { const t = i / sr, k = i / n, beat = Math.max(0, Math.sin(TAU * 25 * t)) ** 3, half = .75 + .25 * Math.sin(TAU * .7 * t); lp += .07 * (r() - lp); x[i] = (lp * 3.4 + .5 * Math.sin(TAU * 62 * t)) * beat * half * smooth(k / .12) * smooth((1 - k) / .15); } return x; },
  meow(sr, o) { const p = o.pitch || 1, d = (o.dur || .62) / Math.sqrt(p); return voice(sr, d, k => p * (430 + 260 * Math.sin(Math.PI * clamp(k * 1.05)) ** .8 - 90 * k) * (1 + .012 * Math.sin(k * d * TAU * 6)), k => { const o = smooth(k / .35) * smooth((1 - k) / .55); return [[(380 + 640 * o) * p ** .3, 110, 1], [(2300 - 850 * o) * p ** .3, 170, .75], [3300 * p ** .2, 260, .3]]; }, k => smooth(k / .1) * smooth((1 - k) / .35), .05); },
  bark(sr, o) { const p = o.pitch || 1, one = voice(sr, .2, k => p * (330 - 170 * k + 120 * Math.sin(Math.PI * Math.min(1, k * 2.4))), k => [[620 * p ** .4 + 260 * Math.sin(Math.PI * k), 150, 1], [1500 * p ** .3, 220, .7], [2700, 400, .25]], k => smooth(k / .05) * (1 - k) ** 1.5, .5, 23), n = Math.ceil(sr * .52), x = new Float32Array(n); one.forEach((v, i) => { x[i] += v; const j = i + Math.floor(sr * .27); if (j < n) x[j] += v * .85; }); return x; },
};
const KINDS = Object.keys(MAKE), kept = new Map();
/** The samples of a sound, the loudest one at 1. */
function samples(kind, sr, o = {}) { const key = `${kind}|${sr}|${o.pitch || 1}|${o.dur || 0}`; if (!kept.has(key)) { const x = MAKE[kind](sr, o); let m = 0; for (const v of x) m = Math.max(m, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] /= m || 1; const e = Math.min(x.length, Math.round(sr * .006)); for (let i = 0; i < e; i++) x[x.length - 1 - i] *= i / e; kept.set(key, x); } return kept.get(key); }
function play(ac, t, out, kind, o = {}) { const x = samples(kind, ac.sampleRate, o), b = ac.createBuffer(1, x.length, ac.sampleRate); b.getChannelData(0).set(x); const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b; v.gain.value = o.gain ?? .3; s.connect(v).connect(out); s.start(t); }
return { KINDS, samples, play };
});
