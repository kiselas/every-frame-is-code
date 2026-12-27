// Hands that hold (63-hands.md): one smooth skin over a skeleton of nineteen bones, nails, creases, and fingers that are told what to touch and not how to bend.
// Pure math, no DOM and no clock; Hands.build puts the result into a Three.js mesh. runtime/test/hands.test.mjs checks it.
//
//   const R = Hands.build(THREE, scene, { side: 'R', skin: '#e2a37c' })
//   R.set({ p: [x, y, z], q: [x, y, z, w], arm: [x, y, z], shape: Hands.shape('grip') })            a pose by name
//   R.set({ p, q, arm, touch: [thumb, index, middle, ring, little] })                               a point in the world for every finger that touches something, null for the rest
//
// The frame of a hand: the wrist is 0, the fingers go to +z, the back of the hand is +y, the thumb of R is on +x. L is the mirror image: its pose is given in the
// world like the other one, and written for R inside. One unit is the length of a playing card; a hand is SIZE units long from the wrist to the middle finger tip.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Hands = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const PI = Math.PI, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => (x = clamp(x), x * x * (3 - 2 * x)), step = (a, b, x) => smooth((x - a) / (b - a));
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rot = (q, v) => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; }, inv = q => [-q[0], -q[1], -q[2], q[3]];
/** the turn whose three axes are these */
const quat = (x, y, z) => { const t = x[0] + y[1] + z[2], n = (a, b, c, d) => { const l = Math.hypot(a, b, c, d); return [a / l, b / l, c / l, d / l]; }; if (t > 0) return n(y[2] - z[1], z[0] - x[2], x[1] - y[0], t + 1); if (x[0] > y[1] && x[0] > z[2]) return n(1 + x[0] - y[1] - z[2], x[1] + y[0], z[0] + x[2], y[2] - z[1]); if (y[1] > z[2]) return n(x[1] + y[0], 1 + y[1] - x[0] - z[2], y[2] + z[1], z[0] - x[2]); return n(z[0] + x[2], y[2] + z[1], 1 + z[2] - x[0] - y[1], x[1] - y[0]); };
// a frame is three axes and an origin: [x, y, z, o]
const at = (F, v) => [0, 1, 2].map(i => F[0][i] * v[0] + F[1][i] * v[1] + F[2][i] * v[2] + F[3][i]), turn = (F, v) => [0, 1, 2].map(i => F[0][i] * v[0] + F[1][i] * v[1] + F[2][i] * v[2]), into = (F, p) => { const d = sub(p, F[3]); return [dot(d, F[0]), dot(d, F[1]), dot(d, F[2])]; };
const pitch = (F, a) => { const c = Math.cos(a), s = Math.sin(a); return [F[0], F[1].map((v, i) => v * c + F[2][i] * s), F[2].map((v, i) => v * c - F[1][i] * s), F[3]]; }, yaw = (F, a) => { const c = Math.cos(a), s = Math.sin(a); return [F[0].map((v, i) => v * c - F[2][i] * s), F[1], F[2].map((v, i) => v * c + F[0][i] * s), F[3]]; }, roll = (F, a) => { const c = Math.cos(a), s = Math.sin(a); return [F[0].map((v, i) => v * c + F[1][i] * s), F[1].map((v, i) => v * c - F[0][i] * s), F[2], F[3]]; };

// ---------------------------------------------------------------- the skeleton at rest: a flat hand, the fingers a little apart
const SIZE = 1.8;
// knuckle [x, y, z], how far it leans to the thumb, the three lengths, the radius at the knuckle, at the two joints and at the tip
const FINGERS = [
  { at: [.285, .0, .9], out: .13, len: [.40, .245, .20], r: [.104, .092, .083, .070] },
  { at: [.095, .02, .95], out: .02, len: [.45, .285, .21], r: [.106, .095, .085, .072] },
  { at: [-.095, .01, .91], out: -.1, len: [.415, .265, .205], r: [.102, .090, .081, .069] },
  { at: [-.27, -.025, .81], out: -.24, len: [.325, .195, .185], r: [.092, .080, .072, .062] },
];
const THUMB = { at: [.2, -.05, .2], to: [.49, -.13, .52], len: [.33, .26], r: [.15, .112, .1, .078] };
const frame = (o, z, y) => { z = unit(z); const x = unit(cross(y, z)); return [x, cross(z, x), z, o]; };
/** the bones at rest: 0 the forearm, 1 the palm, then 3 for every finger (2..13) and 3 for the thumb (14..16) */
const REST = (() => { const B = [[[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]]]; for (const f of FINGERS) { let F = yaw([[1, 0, 0], [0, 1, 0], [0, 0, 1], f.at], f.out); for (const l of f.len) { B.push(F); F = [F[0], F[1], F[2], at(F, [0, 0, l])]; } } const up = unit([.62, .75, -.2]); let F = frame(THUMB.at, sub(THUMB.to, THUMB.at), up); B.push(F); F = yaw([F[0], F[1], F[2], THUMB.to], -.24); B.push(F); B.push([F[0], F[1], F[2], at(F, [0, 0, THUMB.len[0]])]); return B; })();
const LENGTH = [0, 0, ...FINGERS.flatMap(f => f.len), len(sub(THUMB.to, THUMB.at)), ...THUMB.len];

// ---------------------------------------------------------------- the skin as a distance
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
function cone(p, a, b, ra, rb) { const d = sub(b, a), l = dot(d, d), q = sub(p, a), t = clamp(dot(q, d) / l); return Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t) - lerp(ra, rb, t); }
const egg = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k = Math.hypot(x, y, z), g = Math.hypot(x / r[0], y / r[1], z / r[2]); return g < 1e-6 ? -Math.min(...r) : k * (k - 1) / g; };
/** a finger is a little flatter than round, thicker at the joints, and its tip has a soft pad on the side of the palm */
function finger(p, first, r, n = 3) {
  let d = 9; for (let i = 0; i < n; i++) { const F = REST[first + i], L = LENGTH[first + i], q = into(F, p), last = i === n - 1; q[1] *= 1.05; const e = last ? L - r[i + 1] : L; d = smin(d, cone(q, [0, 0, 0], [0, 0, e], r[i], r[i + 1]), .03); if (last) d = smin(d, egg(q, [0, -r[i + 1] * .3, e - r[i + 1] * .35], [r[i + 1] * .98, r[i + 1] * .86, r[i + 1] * 1.5]), .03); else d = smin(d, egg(q, [0, -r[i] * .18, L * .5], [r[i] * .95, r[i] * .95, L * .42]), .05); if (i) d = smin(d, egg(q, [0, r[i] * .16, 0], [r[i] * 1.03, r[i] * .98, r[i] * .95]), .04); }
  return d;
}
function skinAt(p) {
  // the palm: four bones of the hand under one skin, two soft pads, a hollow between them
  let d = 9; for (let i = 0; i < 4; i++) { const f = FINGERS[i]; d = smin(d, cone(p, [f.at[0] * .52, .0, .1], [f.at[0] * .98, f.at[1] - .03, f.at[2] - .05], .155, .122), .16); }
  d = smin(d, egg(p, [.25, -.1, .4], [.17, .135, .3]), .12); d = smin(d, egg(p, [-.25, -.075, .36], [.12, .125, .32]), .1); d = -smin(-d, egg(p, [.0, -.4, .5], [.19, .3, .36]), .12);
  for (const f of FINGERS) d = smin(d, egg(p, add(f.at, [0, f.r[0] * .34, -.02]), [f.r[0] * .8, f.r[0] * .72, f.r[0] * 1.1]), .1);          // the knuckles
  // the wrist and the arm that goes into the sleeve
  { const q = [p[0], p[1] * 1.3, p[2]]; d = smin(d, cone(q, [0, -.01, .12], [0, 0, -.9], .235, .25) * .85, .16); d = smin(d, egg(p, [-.19, .1, -.1], [.06, .06, .08]), .08); }
  const T = [14, 15, 16].map(i => REST[i]), r = THUMB.r; let t = cone(p, T[0][3], T[1][3], r[0], r[1]); t = smin(t, finger(p, 15, r.slice(1), 2), .05); d = smin(d, t, .13);
  let g = 9; FINGERS.forEach((f, i) => { g = smin(g, finger(p, 2 + i * 3, f.r), .022); }); return smin(d, g, .07);
}
const slope = (f, p, e = .004) => unit([f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e])]);

/** A closed smooth surface f = 0 in a box as a net of points (surface nets), put exactly on the surface: { points, normals, faces } */
function net(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), id = (i, j, k) => i + n[0] * (j + n[1] * k), V = new Float32Array(n[0] * n[1] * n[2]).fill(9), S = 4;
  // far from the skin a rough look is enough
  for (let k = 0; k < n[2]; k += S) for (let j = 0; j < n[1]; j += S) for (let i = 0; i < n[0]; i += S) { const c = f([lo[0] + (i + S / 2) * h, lo[1] + (j + S / 2) * h, lo[2] + (k + S / 2) * h]), near = Math.abs(c) < h * S * 1.5; for (let z = k; z < Math.min(n[2], k + S); z++) for (let y = j; y < Math.min(n[1], j + S); y++) for (let x = i; x < Math.min(n[0], i + S); x++) V[id(x, y, z)] = near ? f([lo[0] + x * h, lo[1] + y * h, lo[2] + z * h]) : c; }
  const cell = new Int32Array(V.length).fill(-1), points = [], faces = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) { let m = 0, x = 0, y = 0, z = 0; const c = []; for (let q = 0; q < 8; q++) c.push(V[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) { const u = c[a], v = c[a | b]; if (u < 0 !== v < 0) { const t = u / (u - v); m++; x += (a & 1) + (b === 1 ? t : 0); y += (a >> 1 & 1) + (b === 2 ? t : 0); z += (a >> 2) + (b === 4 ? t : 0); } } if (m) { cell[id(i, j, k)] = points.length; points.push([lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h]); } }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const a = V[id(i, j, k)] < 0; for (const [dx, dy, dz, u, v] of [[1, 0, 0, [0, 1, 0], [0, 0, 1]], [0, 1, 0, [0, 0, 1], [1, 0, 0]], [0, 0, 1, [1, 0, 0], [0, 1, 0]]]) { if (a === V[id(i + dx, j + dy, k + dz)] < 0) continue; const w = (p, q) => cell[id(i - u[0] * p - v[0] * q, j - u[1] * p - v[1] * q, k - u[2] * p - v[2] * q)], A = w(0, 0), B = w(1, 0), C = w(1, 1), D = w(0, 1); if (A < 0 || B < 0 || C < 0 || D < 0) continue; a ? faces.push(A, B, C, A, C, D) : faces.push(A, C, B, A, D, C); } }
  const normals = points.map((p, i) => { for (let s = 0; s < 3; s++) { const g = slope(f, p); p = add(p, g, -f(p) * .9); } points[i] = p; return slope(f, p); }); return { points, normals, faces };
}

/** Who moves a point of the skin: [[bone, share], ...] */
function shares(p) {
  const w = new Float64Array(17), wrist = step(-.16, .14, p[2]); w[0] = 1 - wrist; let palm = wrist;
  const near = FINGERS.map((f, i) => { let d = 9; for (let b = 2 + i * 3; b < 5 + i * 3; b++) { const q = into(REST[b], p), z = clamp(q[2], b % 3 === 2 ? -.3 : 0, LENGTH[b]); d = Math.min(d, Math.hypot(q[0], q[1], q[2] - z)); } return d; }), T = [14, 15, 16].map(b => { const q = into(REST[b], p), z = clamp(q[2], 0, LENGTH[b]); return Math.hypot(q[0], q[1], q[2] - z); }), thumb = Math.min(...T), least = Math.min(...near), e = near.map(d => Math.exp(-(d - least) / .028)), sum = e.reduce((a, b) => a + b);
  // the thumb takes its own flesh and the ball under it
  const tk = clamp((least - thumb + .13) / .2) * step(.02, .26, into(REST[14], p)[2] + .1) * (thumb < .27 ? 1 : 0) * step(.3, .17, thumb) * step(-.02, .2, p[0]); let left = palm * (1 - tk); palm = left;
  FINGERS.forEach((f, i) => { const q = into(REST[2 + i * 3], p), go = step(-.13, .1, q[2]) * e[i] / sum; let share = left * go; palm -= share; for (const [j, b] of [[1, .085], [2, .07]]) { const z = into(REST[2 + i * 3 + j], p)[2], k = step(-b, b, z); w[1 + i * 3 + j] += share * (1 - k); share *= k; } w[4 + i * 3] += share; });
  { let share = wrist * tk; for (const [j, b] of [[1, .1], [2, .085]]) { const z = into(REST[14 + j], p)[2], k = step(-b, b, z); w[13 + j] += share * (1 - k); share *= k; } w[16] += share; }
  w[1] += Math.max(0, palm); return [...w].map((v, i) => [i, v]).filter(v => v[1] > .004);
}

// ---------------------------------------------------------------- poses
// a shape: for the four fingers [knuckle, middle, end] bend and the side lean, for the thumb [to the palm, away from the palm, middle, end], in radians
const S = (k, m, e, out = 0) => [k, out, m, e], hand4 = (a, b = a, c = b, d = c) => [a, b, c, d];
const SHAPES = {
  flat: { f: hand4(S(.05, .1, .05)), t: [0, 0, .05, .05] }, relaxed: { f: [S(.28, .42, .22), S(.36, .5, .26), S(.42, .55, .28), S(.46, .58, .28)], t: [.25, .2, .25, .25] }, open: { f: [S(-.08, .16, .1, .06), S(-.04, .14, .1), S(.0, .18, .1, -.05), S(.05, .22, .12, -.12)], t: [-.15, .1, .05, .1] },
  palm: { f: [S(.1, .32, .22, .02), S(.1, .36, .24), S(.12, .4, .26), S(.16, .44, .26, -.05)], t: [-.1, .15, .1, .2] }, cup: { f: [S(.32, .55, .35), S(.34, .6, .38), S(.38, .64, .4), S(.42, .66, .4)], t: [.2, .35, .3, .3] }, grip: { f: [S(.62, .75, .4), S(.6, .82, .42), S(.62, .84, .42), S(.66, .8, .42)], t: [.35, .6, .35, .35] },
  fist: { f: [S(1.35, 1.6, .9), S(1.4, 1.65, .95), S(1.42, 1.65, .95), S(1.45, 1.6, .9)], t: [.75, .55, .7, .6] }, point: { f: [S(.05, .08, .05), S(1.3, 1.6, .9), S(1.35, 1.6, .9), S(1.4, 1.55, .9)], t: [.7, .6, .6, .5] }, pinch: { f: [S(.7, .75, .35), S(.55, .6, .3), S(.45, .5, .25), S(.38, .42, .22)], t: [.5, .75, .3, .25] },
};
const shape = (a, b, k = 0) => { const get = n => { const s = typeof n === 'string' ? SHAPES[n] : n; if (!s) throw new Error(`hands: no shape "${n}" (${Object.keys(SHAPES).join(', ')})`); return s; }, x = get(a); if (!b || k <= 0) return { f: x.f.map(v => v.slice()), t: x.t.slice() }; const y = get(b); return { f: x.f.map((v, i) => v.map((n, j) => lerp(n, y.f[i][j], k))), t: x.t.map((v, i) => lerp(v, y.t[i], k)) }; };
// what a joint can do: [least, most]
const CAN = { f: [[-.45, 1.6], [-.3, .3], [0, 1.95], [-.12, 1.25]], t: [[-.5, 1.15], [-.45, 1.15], [-.1, 1.05], [-.45, 1.35]] };

/** The bones of a pose in the frame of the hand. arm: the frame of the forearm, or nothing when it goes on straight */
function bones(s, arm) {
  const B = [arm || REST[0], REST[1]]; s.f.forEach((v, i) => fingerBones(i, v, B)); thumbBones(s.t, B); return B;
}
function fingerBones(i, v, B = []) { const b = 2 + i * 3; let F = pitch(yaw(REST[b], v[1]), v[0]); B[b] = F; F = pitch([F[0], F[1], F[2], at(F, [0, 0, LENGTH[b]])], v[2]); B[b + 1] = F; B[b + 2] = pitch([F[0], F[1], F[2], at(F, [0, 0, LENGTH[b + 1]])], v[3]); return B; }
// the thumb: it swings over the palm (0), stands away from it (1) and turns its pad to the fingers as it goes
function thumbBones(v, B = []) { let F = REST[14]; const A = [0, 1, 0], X = [1, 0, 0], about = (F, ax, a) => { const c = Math.cos(a), s = Math.sin(a), t = u => add(add(u.map(x => x * c), cross(ax, u), s), ax, dot(ax, u) * (1 - c)); return [t(F[0]), t(F[1]), t(F[2]), F[3]]; }; F = about(about(F, A, -v[0] * .85), unit([-.45, 0, -.9]), -v[1] * .75); F = about(F, X, v[1] * .35); F = roll(F, v[0] * .55 + v[1] * .5); B[14] = F; const L = i => LENGTH[i], rel = into(REST[14], REST[15][3]), G = [0, 1, 2].map(k => turn(F, [dot(REST[15][k], REST[14][0]), dot(REST[15][k], REST[14][1]), dot(REST[15][k], REST[14][2])])); F = pitch([...G, at(F, rel)], v[2]); B[15] = F; B[16] = pitch([F[0], F[1], F[2], at(F, [0, 0, L(15)])], v[3]); return B; }
/** the place on a finger that touches: 0 the thumb, 1..4 the fingers; k: 0 the middle of the pad, 1 the very tip */
const PAD = (n, k = 0) => { const r = n ? FINGERS[n - 1].r[3] : THUMB.r[3], L = n ? FINGERS[n - 1].len[2] : THUMB.len[1]; return [0, -r * lerp(1.1, .35, k), L - r * lerp(1.25, .12, k)]; };
const padOf = (n, v, k) => { const B = n ? fingerBones(n - 1, v) : thumbBones(v); return at(B[n ? 1 + n * 3 : 16], PAD(n, k)); };

/** the middle of the end of a finger, over its pad */
const rad = n => n ? FINGERS[n - 1].r[3] : THUMB.r[3], coreOf = (n, v) => { const B = n ? fingerBones(n - 1, v) : thumbBones(v), r = n ? FINGERS[n - 1].r[3] : THUMB.r[3]; return at(B[n ? 1 + n * 3 : 16], [0, 0, LENGTH[n ? 1 + n * 3 : 16] - r * 1.25]); };

/** The bend of a finger that puts its pad on a point (in the frame of the hand). It stays as close to `from` as it can; tip: 0..1, how much the very tip touches; a point out of reach is reached for.
 *  out: the way out of the thing at that point. A pad on a point can still have its finger inside of the thing; with `out` the finger comes from outside */
const KNOWN = new Map();
function reach(n, goal, from, tip = 0, out = null) {
  // a hand that carries a pack asks the same thing in every frame
  const near = v => v.map(x => Math.round(x * 1e4) / 1e4); goal = near(goal); out = out && near(out); from = near(from); const key = [n, tip, goal, from, out].join(), had = KNOWN.get(key); if (had) return had.slice(); if (KNOWN.size > 4000) KNOWN.clear(); const v = search(n, goal, from, tip, out); KNOWN.set(key, v); return v.slice();
}
function search(n, goal, from, tip, out) {
  const lim = n ? CAN.f : CAN.t, m = 4, soft = n ? [.012, .05, .012, .03] : [.012, .012, .03, .025]; let v = from.slice(), mu = .003; const R = (n ? FINGERS[n - 1].r[3] : THUMB.r[3]) * 1.06;
  const err = v => { const p = padOf(n, v, tip); return [...sub(p, goal), ...(out ? sub(sub(coreOf(n, v), goal), out.map(x => x * R)).map(x => x * .6) : []), ...v.map((x, i) => (x - from[i]) * soft[i]), ...(n ? [(v[3] - v[2] * .55) * .035] : [])]; }, cost = e => e.reduce((s, x) => s + x * x, 0); let e = err(v), c = cost(e);
  for (let it = 0; it < 40; it++) {
    const J = v.map((x, i) => { const u = v.slice(); u[i] += 1e-4; return err(u).map((y, j) => (y - e[j]) / 1e-4); }), A = J.map((a, i) => [...J.map((b, j) => a.reduce((s, x, k) => s + x * b[k], 0) + (i === j ? mu : 0)), -a.reduce((s, x, k) => s + x * e[k], 0)]);
    for (let i = 0; i < m; i++) { let p = i; for (let j = i + 1; j < m; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j; [A[i], A[p]] = [A[p], A[i]]; for (let j = 0; j < m; j++) if (j !== i) { const k = A[j][i] / A[i][i]; for (let q = i; q <= m; q++) A[j][q] -= A[i][q] * k; } }
    const u = v.map((x, i) => clamp(x + clamp(A[i][m] / A[i][i], -.5, .5), ...lim[i])), e2 = err(u), c2 = cost(e2); if (c2 < c) { const done = c - c2 < 1e-9; v = u; e = e2; c = c2; mu = Math.max(1e-6, mu * .4); if (done) break; } else { mu *= 6; if (mu > 1e3) break; }
  }
  return v;
}
const BEND = 1.32, flipQ = q => [q[0], -q[1], -q[2], q[3]], flip = p => p && [-p[0], p[1], p[2]];
/** A whole pose: { p, q, arm, shape, touch, tip } of one side in the world -> the bends and the bones in the frame of R */
function solve(pose, side = 'R') {
  const L = side === 'L', p = L ? flip(pose.p) : pose.p, q = L ? flipQ(pose.q) : pose.q, s = shape(pose.shape || 'relaxed'), home = v => rot(inv(q), sub(L ? flip(v) : v, p)); let miss = 0;
  (pose.touch || []).forEach((g, n) => { if (!g) return; const goal = home(g), from = n ? s.f[n - 1] : s.t, tip = [].concat(pose.tip ?? 0), k = tip[n] ?? tip[0], v = reach(n, goal, from, k, pose.out && pose.out[n] ? rot(inv(q), L ? flip(pose.out[n]) : pose.out[n]) : null), w = pose.hold ? pose.hold[n] ?? 1 : 1; miss = Math.max(miss, len(sub(padOf(n, v, k), goal))); const out = v.map((x, i) => lerp(from[i], x, w)); if (n) s.f[n - 1] = out; else s.t = out; });
  let arm = null; if (pose.arm) { const d = unit(home(pose.arm).map(v => -v)), a = Math.acos(clamp(d[2], -1, 1)), k = a > BEND ? BEND / a : 1, z = k < 1 ? unit([d[0] * Math.sin(a * k) / Math.sin(a), d[1] * Math.sin(a * k) / Math.sin(a), Math.cos(a * k)]) : d, x = unit(cross([0, 1, 0], z)); arm = [x, cross(z, x), z, [0, 0, 0]]; }
  return { p, q, s, B: bones(s, arm), miss, mirrored: L };
}

/** The hand as rods, in the world: { a, b, r, n } with n 0 for the thumb, 1..4 for the fingers, 5 for the palm. For checks: what goes through what */
function rods(pose, side = 'R') {
  const h = solve(pose, side), B = h.B, put = v => { const u = add(rot(h.q, v), h.p); return h.mirrored ? flip(u) : u; }, out = [];
  FINGERS.forEach((F, i) => { const b = 2 + i * 3, r = F.r; for (let j = 0; j < 3; j++) out.push({ a: put(B[b + j][3]), b: put(at(B[b + j], [0, 0, LENGTH[b + j] - (j === 2 ? r[3] : 0)])), r: (r[j] + r[j + 1]) / 2, n: i + 1 }); out.push({ a: put([F.at[0] * .45, 0, .12]), b: put(B[b][3]), r: r[0] * 1.05, n: 5 }); });
  [15, 16].forEach((b, j) => out.push({ a: put(B[b][3]), b: put(at(B[b], [0, 0, LENGTH[b] - (j ? THUMB.r[3] : 0)])), r: (THUMB.r[j + 1] + THUMB.r[Math.min(3, j + 2)]) / 2, n: 0 })); return out;
}
/** How deep two hands are in one another: 0 and less is air between them. -> { deep, a, b: which fingers } */
function clash(A, B) {
  let best = { deep: -9 }; for (const x of A) for (const y of B) { const u = sub(x.b, x.a), v = sub(y.b, y.a), w = sub(x.a, y.a), a = dot(u, u), b = dot(u, v), c = dot(v, v), d = dot(u, w), e = dot(v, w), D = a * c - b * b; let s = D > 1e-9 ? clamp((b * e - c * d) / D) : 0, t = clamp((b * s + e) / (c || 1)); s = clamp((b * t - d) / (a || 1)); const deep = x.r + y.r - len(sub(add(x.a, u, s), add(y.a, v, t))); if (deep > best.deep) best = { deep, a: x.n, b: y.n }; } return best;
}

// ---------------------------------------------------------------- the skin that follows the bones
let MODEL = null;
/** the mesh at rest, made once: points, normals, faces, who moves what, how red the skin is there */
function model() {
  if (MODEL) return MODEL; const M = net(skinAt, [-.62, -.36, -.72], [1.0, .3, 1.98], .021), n = M.points.length; M.share = M.points.map(shares);
  // a bent joint keeps its bone under the skin: the points on its back are pushed out as it bends
  M.push = M.points.map(p => { const o = []; for (let b = 2; b < 17; b++) { if (b === 14) continue; const q = into(REST[b], p), i = b - 2, r = b < 14 ? FINGERS[i / 3 | 0].r[i % 3] : THUMB.r[b - 14]; if (Math.hypot(q[0], q[1]) > r * 1.7) continue; const k = Math.exp(-((q[2] / (r * .9)) ** 2)) * step(-.1, .75, q[1] / r) * step(r * 1.5, r * .5, Math.abs(q[0])); if (k > .02) o.push([b, k * r]); } return o; });
  M.tone = M.points.map((p, i) => {
    let red = 0, dark = 0; const N = M.normals[i];
    for (let b = 2; b < 17; b++) { if (b === 14) continue; const q = into(REST[b], p), f = b - 2, first = b < 14 && f % 3 === 0, r = b < 14 ? FINGERS[f / 3 | 0].r[f % 3] : THUMB.r[b - 14]; if (Math.hypot(q[0], q[1]) > r * 1.6 || q[2] < -r * 2 || q[2] > LENGTH[b] + r) continue; const side = q[1] / r;
      red = Math.max(red, (first ? .5 : .62) * Math.exp(-((q[2] / (r * .8)) ** 2)) * step(.1, .8, side)); if ((b < 14 && f % 3 === 2) || b === 16) red = Math.max(red, .85 * step(LENGTH[b] * .35, LENGTH[b] * .95, q[2]));
      if (!first && side < .2) dark = Math.max(dark, .5 * Math.exp(-((q[2] / .012) ** 2)) * step(.2, -.4, side)); if (first && side < 0 && q[2] > 0) dark = Math.max(dark, .4 * Math.exp(-(((q[2] - .13) / .012) ** 2)) * step(0, -.5, side)); if (!first && side > .3) for (const z of [-.028, 0, .028]) dark = Math.max(dark, .22 * Math.exp(-(((q[2] - z) / .007) ** 2)) * step(.4, .85, side)); }
    // the lines of the palm
    if (N[1] < -.3) for (const [a, b, c] of [[[.33, .72], [.05, .55], [.06, .08]], [[.33, .73], [.0, .66], [-.3, .42]], [[.2, .86], [-.05, .7], [-.34, .66]]]) for (let k = 0; k <= 24; k++) { const t = k / 24, x = (1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], z = (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]; dark = Math.max(dark, .42 * Math.exp(-(((p[0] - x) ** 2 + (p[2] - z) ** 2) / .00022)) * step(-.3, -.7, N[1])); }
    return [red, dark, step(.2, -.6, N[1])]; });
  M.nails = [16, 4, 7, 10, 13].map(b => { const n = b === 16 ? 0 : (b - 1) / 3, r = n ? FINGERS[n - 1].r[3] : THUMB.r[3], F = REST[b], L = LENGTH[b], w = r * .8, l0 = L - r * 2.25, l1 = L - r * .02, NU = 12, NV = 14, P = [], K = [];
    for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { const u = i / NU * 2 - 1, v = j / NV, z = lerp(l0, l1, v) - (1 - v) * -.0 - (v < .3 ? 0 : 0), round = v < .28 ? Math.sqrt(Math.max(0, 1 - ((.28 - v) / .28) ** 2)) * .35 + .65 : v > .82 ? .86 + .14 * Math.sqrt(Math.max(0, 1 - ((v - .82) / .18) ** 2)) : 1, x = u * w * round, zz = z - (v > .5 ? u * u * r * .26 * (v - .5) * 2 : 0) + (v < .5 ? u * u * r * .3 * (.5 - v) * 2 : 0); let y = r * 1.7; for (let s = 0; s < 40; s++) { const d = skinAt(at(F, [x, y, zz])); if (d < .0006 || y < -.02) break; y -= d * .8; } const e = Math.max(Math.abs(u), v < .12 ? 1 - v / .12 : 0); let top = lerp(.006, -.006, step(.7, 1, e)); if (v > .8) { const y0 = P[(j - 1) * (NU + 1) + i][1]; y = Math.max(y, y0 - .006 - r * .05); top = lerp(.006, -.002, step(.8, 1, Math.abs(u))); } P.push([x, y + top, zz]); K.push(v > .92 ? 1 : v < .24 ? -step(.24, .1, v) : 0); }
    const faces = []; for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++) { const a = j * (NU + 1) + i, c = a + NU + 1; faces.push(a, c, a + 1, a + 1, c, c + 1); } return { b, P, K, faces }; });
  return MODEL = M;
}
/** the moved points for a solved pose: fills P and N (Float32Array) in the world; the bends decide how far the joints stand out */
function skin(M, pose, P, N, stump = 9) {
  const { B, p, q, s, mirrored } = pose, X = B.map((F, b) => { const R = REST[b], m = [0, 1, 2].map(r => [0, 1, 2].map(c => F[0][r] * R[0][c] + F[1][r] * R[1][c] + F[2][r] * R[2][c])), t = R[3]; return { m, t: [0, 1, 2].map(r => F[3][r] - m[r][0] * t[0] - m[r][1] * t[1] - m[r][2] * t[2]) }; });
  const bend = []; s.f.forEach((v, i) => { bend[2 + i * 3] = v[0] * .55; bend[3 + i * 3] = v[2]; bend[4 + i * 3] = v[3]; }); bend[15] = s.t[2]; bend[16] = s.t[3];
  M.points.forEach((v, i) => { if (v[2] < -stump) v = [v[0] * .6, v[1] * .6, -stump]; let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; const n = M.normals[i]; for (const [k, w] of M.share[i]) { const { m, t } = X[k]; x += w * (m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2] + t[0]); y += w * (m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2] + t[1]); z += w * (m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2] + t[2]); a += w * (m[0][0] * n[0] + m[0][1] * n[1] + m[0][2] * n[2]); b += w * (m[1][0] * n[0] + m[1][1] * n[1] + m[1][2] * n[2]); c += w * (m[2][0] * n[0] + m[2][1] * n[1] + m[2][2] * n[2]); }
    const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; for (const [j, k] of M.push[i]) { const g = Math.max(0, bend[j] || 0), out = k * (1 - Math.cos(g / 2)) * .95; x += a * out; y += b * out; z += c * out; }
    let o = add(rot(q, [x, y, z]), p), e = rot(q, [a, b, c]); if (mirrored) { o = flip(o); e = flip(e); } P[i * 3] = o[0]; P[i * 3 + 1] = o[1]; P[i * 3 + 2] = o[2]; N[i * 3] = e[0]; N[i * 3 + 1] = e[1]; N[i * 3 + 2] = e[2]; });
}

/** Skin that light goes into: the shadow side of the edge is warm. lin: the color of what is under it */
function flesh(T3, m, wrap = [.32, .17, .12]) {
  const old = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (old) old.call(m, s, r); const c = T3.ShaderChunk.lights_physical_pars_fragment, a = 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 irradiance = dotNL * directLight.color;', gloss = 'directSpecular += irradiance * BRDF_GGX'; /* only what goes into the skin comes round the edge: a gloss there is divided by nothing, and the rim burns */ if (!c.includes(a) || !c.includes(gloss)) throw new Error('hands: this Three.js lights skin in another way'); s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', c.replace(a, `float dotNL = saturate( dot( geometryNormal, directLight.direction ) );\n\tvec3 wr_ = vec3(${wrap.join()}), wrapped_ = clamp((vec3(dot(geometryNormal, directLight.direction)) + wr_) / (1. + wr_), 0., 1.);\n\tvec3 irradiance = wrapped_ * wrapped_ * (1. + .4 * (1. - wrapped_)) * directLight.color;`).replace(gloss, 'directSpecular += dotNL * directLight.color * BRDF_GGX')); }; const key = m.customProgramCacheKey && m.customProgramCacheKey !== T3.Material.prototype.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.customProgramCacheKey = () => key + 'flesh' + wrap; return m;
}
const POOR = 'float hh_(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float vn_(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh_(i),hh_(i+vec3(1,0,0)),f.x),mix(hh_(i+vec3(0,1,0)),hh_(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh_(i+vec3(0,0,1)),hh_(i+vec3(1,0,1)),f.x),mix(hh_(i+vec3(0,1,1)),hh_(i+vec3(1,1,1)),f.x),f.y),f.z);}';

/** A hand in a scene. stump: where the forearm ends behind the wrist, so that it does not come out of a short sleeve at a sharp bend. set(pose) puts it there; .pads: where the five pads are, .miss: how far the worst of them is from what it had to touch */
function build(T3, parent, { side = 'R', skin: color = '#e2a37c', red = '#d0664f', palm = '#f0b795', size = 1, stump } = {}) {
  const M = model(), n = M.points.length, g = new T3.BufferGeometry(), P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), R = new Float32Array(n * 3), c0 = new T3.Color(color), c1 = new T3.Color(red), c2 = new T3.Color(palm), deep = new T3.Color(color).lerp(new T3.Color('#7a2f22'), .55), t = new T3.Color(); if (size !== 1) throw new Error('hands: a hand has one size; scale the cards');
  M.tone.forEach(([r, d, u], i) => { t.copy(c0).lerp(c2, u * .75).lerp(c1, r * .34).lerp(deep, d * .75); C.set([t.r, t.g, t.b], i * 3); R.set(M.points[i], i * 3); });
  const pa = new T3.BufferAttribute(P, 3), na = new T3.BufferAttribute(N, 3); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new T3.BufferAttribute(C, 3)); g.setAttribute('rest', new T3.BufferAttribute(R, 3)); const f = M.faces.slice(); if (side === 'L') for (let i = 0; i < f.length; i += 3) [f[i], f[i + 1]] = [f[i + 1], f[i]]; g.setIndex(f);
  const mat = new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: .52, clearcoat: .08, clearcoatRoughness: .4, envMapIntensity: .8 }); mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 rest;varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest=rest;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;' + POOR).replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.95+.1*vn_(vRest*7.);diffuseColor.r*=1.+.05*(vn_(vRest*13.+4.)-.5);').replace('#include <normal_fragment_maps>', '{float h=vn_(vRest*70.)*.0011+vn_(vRest*31.)*.0016;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,normal),b=cross(normal,sx);float d=dot(sx,a),see=abs(dot(normal,normalize(vViewPosition)));vec3 q=abs(d)*normal-sign(d)*(dFdx(h)*a+dFdy(h)*b);/* at the very edge the relief has no size: without this the rim sparkles */ float l=dot(q,q);if(l>1e-20&&see>.12)normal=normalize(mix(normal,q/sqrt(l),smoothstep(.12,.35,see)));}'); }; mat.customProgramCacheKey = () => 'hand'; flesh(T3, mat);
  // on the rim the middle of a pixel is outside the triangle, and a colour or a normal counted there is nonsense: sparks. centroid asks inside of it (not for the places: the relief takes their differences)
  { const old = mat.onBeforeCompile, inside = (src, way, end) => ['color', 'normal'].reduce((a, n) => a.replace(`#include <${n}_pars_${end}>`, `#undef varying\n#define varying centroid ${way}\n#include <${n}_pars_${end}>\n#undef varying\n#define varying ${way}`), src); mat.onBeforeCompile = (s, r) => { old.call(mat, s, r); s.vertexShader = inside(s.vertexShader, 'out', 'vertex'); s.fragmentShader = inside(s.fragmentShader, 'in', 'fragment'); }; }
  const mesh = new T3.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; parent.add(mesh);
  const nailM = new T3.MeshPhysicalMaterial({ vertexColors: true, roughness: .3, clearcoat: .5, clearcoatRoughness: .25, side: T3.DoubleSide, envMapIntensity: 1 }), pink = new T3.Color(color).lerp(new T3.Color('#f3a591'), .5), white = new T3.Color('#fbeee0'), moon = new T3.Color('#ffd9c8');
  const nails = M.nails.map(q => { const g = new T3.BufferGeometry(), m = q.P.length, C = new Float32Array(m * 3); g.setAttribute('position', new T3.BufferAttribute(new Float32Array(m * 3), 3)); q.K.forEach((k, i) => { t.copy(pink).lerp(k > 0 ? white : moon, Math.abs(k) * (k > 0 ? .5 : .45)); C.set([t.r, t.g, t.b], i * 3); }); g.setAttribute('color', new T3.BufferAttribute(C, 3)); const f = q.faces.slice(); if (side === 'L') for (let i = 0; i < f.length; i += 3) [f[i], f[i + 1]] = [f[i + 1], f[i]]; g.setIndex(f); const e = new T3.Mesh(g, nailM); e.receiveShadow = true; e.frustumCulled = false; parent.add(e); return e; });
  const own = { mesh, nails, side, miss: 0, pads: [], visible(v) { mesh.visible = v; nails.forEach(e => e.visible = v); },
    set(pose) { const s = solve(pose, side), w = v => { let o = add(rot(s.q, v), s.p); return s.mirrored ? flip(o) : o; }; skin(M, s, P, N, stump); pa.needsUpdate = na.needsUpdate = true; M.nails.forEach((q, i) => { const a = nails[i].geometry.attributes.position; q.P.forEach((v, j) => a.setXYZ(j, ...w(at(s.B[q.b], v)))); a.needsUpdate = true; nails[i].geometry.computeVertexNormals(); }); own.miss = s.miss; own.pads = [0, 1, 2, 3, 4].map(n => w(at(s.B[n ? 1 + n * 3 : 16], PAD(n)))); own.bones = s.B.map(F => w(F[3])); own.bend = s.s; own.at = (b, v) => w(at(s.B[b], v)); return own; } };
  return own.set({ p: [0, 0, 0], q: [0, 0, 0, 1], shape: 'relaxed' });
}
return { quat, build, solve, rods, clash, reach, shape, model, skin, net, flesh, skinAt, padOf, coreOf, rad, SHAPES, SIZE, FINGERS, THUMB, REST, CAN, vec: { add, sub, dot, len, unit, cross, rot, inv, lerp, clamp, smooth, step, smin, cone, egg } };
});
