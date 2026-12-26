// Numbers that change on the second (52-remake.md): how a remake writes a movement down. Pure, loads in plain Node.
//
//   0.4                                   stays
//   [[0, 0], [.5, 20], [1.2, 5, 'out']]   key frames: [second, value, how it gets there]. The value may be a number, a list of numbers or a word (a word changes at its second)
//   { sum: [track, track] }               one movement over another
//   { wave: [amount, times a second, phase 0..1] }      breath, a dance, a shake
//   { jolt: [[second, amount, seconds?], ...] }         a push that dies away
//   { voice: k, from?: 0 }                the curve of the voice times k (Tracks.voice(curve, fps) says which)
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Tracks = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), back = 1.6;
const EASE = { io: k => k * k * (3 - 2 * k), in: k => k * k, out: k => 1 - (1 - k) * (1 - k), lin: k => k, hard: k => 1 - (1 - k) ** 4, over: k => 1 + (back + 1) * (k - 1) ** 3 + back * (k - 1) ** 2, cut: k => k >= 1 ? 1 : 0, drop: k => k < .7 ? (k / .7) ** 2 : 1 - .16 * Math.sin((k - .7) / .3 * Math.PI) };
let curve = null, rate = 30;
/** The curve of the voice of the film: how far a mouth is open, frame by frame */
const voice = (c, fps = 30) => { curve = c; rate = fps; };
function heard(t) { if (!curve) return 0; const q = clamp(t * rate, 0, curve.length - 1), i = Math.floor(q); return curve[i] + ((curve[i + 1] ?? curve[i]) - curve[i]) * (q - i); }
const isKeys = v => Array.isArray(v) && v.length > 0 && v.every(k => Array.isArray(k) && k.length >= 2 && typeof k[0] === 'number') && (v.length > 1 || v[0].length > 1) && v.every((k, i) => !i || k[0] >= v[i - 1][0]);
const mix = (a, b, k) => typeof a === 'number' && typeof b === 'number' ? a + (b - a) * k : Array.isArray(a) && Array.isArray(b) ? a.map((v, i) => mix(v, b[i] ?? v, k)) : k >= 1 ? b : a;
/** The value of a track at second t. film: the second of the film, for the voice */
function at(v, t, film = t) {
  if (v === null || typeof v !== 'object') return v;
  if (isKeys(v)) { if (t <= v[0][0]) return v[0][1]; for (let i = 1; i < v.length; i++) if (t < v[i][0]) { const [a, x] = v[i - 1], [b, y, e = 'io'] = v[i]; if (!EASE[e]) throw new Error(`tracks: no ease "${e}" (${Object.keys(EASE).join(', ')})`); return mix(x, y, EASE[e]((t - a) / (b - a || 1))); } return v[v.length - 1][1]; }
  if (Array.isArray(v)) { const n = v.findIndex((k, i) => i && Array.isArray(k) && Array.isArray(v[i - 1]) && typeof k[2] === 'string' && k[0] < v[i - 1][0]); if (n > 0) throw new Error(`tracks: key frames go back in time: ${v[n][0]} comes after ${v[n - 1][0]}`); return v.map(x => at(x, t, film)); }
  if (v.sum) return v.sum.map(x => at(x, t, film)).reduce((a, b) => Array.isArray(a) ? a.map((q, i) => q + (Array.isArray(b) ? b[i] : b)) : a + b);
  if (v.wave) { const [a, hz, ph = 0] = v.wave; return at(a, t, film) * Math.sin((t * hz + ph) * Math.PI * 2); }
  if (v.jolt) { let s = 0; for (const [b, a, d = .35] of v.jolt) if (t >= b && t < b + d * 3) { const q = (t - b) / d; s += a * Math.exp(-q * 2.2) * Math.cos(q * 9); } return s; }
  if ('voice' in v) return clamp((v.from || 0) + v.voice * heard(film), -9, 9);
  return v;
}
/** Every field of an object at second t; the names in `keep` stay as they are */
const all = (o, t, film = t, keep = []) => { const out = {}; for (const k of Object.keys(o)) out[k] = keep.includes(k) ? o[k] : at(o[k], t, film); return out; };
/** A blink every few seconds, never at the same distance: 0 open .. 1 shut */
const blink = (t, seed = 0) => { const n = Math.floor((t + seed * 1.7) / 2.9), a = (Math.sin((n + 1) * 127.1 + seed * 311.7) * 43758.5453) % 1, d = (t + seed * 1.7) - n * 2.9 - 1 - Math.abs(a) * 1.6; return clamp(1 - Math.abs(d) / .085); };
return { at, all, voice, heard, blink, isKeys, EASE, clamp };
});
