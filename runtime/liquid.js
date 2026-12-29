// A splash (70-flight.md): threads of liquid thrown out of a ring or a mouth, one skin over all of them. Every thread is a row of balls on their ballistic ways, and the
// skin is where the balls together are thick enough, so threads that meet become one and a thread that is stretched gets thin and tears into drops.
//
//   const S = Liquid.crown({ n: 26, seed: 2 })      S.balls(s) -> [[x, y, z, radius, vx, vy, vz], ...] at s seconds of the splash
//   const M = Liquid.skin(S.balls(.4), { cell: .035 })   -> { position, normal, speed, index }: arrays for a BufferGeometry
//
// No clock, no random: the same second is the same splash. Loads in plain Node.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.Liquid = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), rnd = n => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** kind "ring": a crown round something of radius r that breaks out of the liquid at height y; "mouth": a jet out of an opening at [x, y, z] */
function crown({ kind = 'ring', n = 34, seed = 1, r = .5, at = [0, -1.1, 0], up = 3.4, out = 1.5, g = 3.6, size = .066, long = 34 } = {}) {
  const list = [], jet = kind === 'mouth';
  for (let i = 0; i < n; i++) { const e = i * 3.17 + seed * 57, a = jet ? rnd(e) * TAU : (i + .7 * rnd(e)) / n * TAU, front = jet ? 1 : .42 + .58 * clamp((Math.abs(Math.atan2(Math.cos(a), Math.sin(a))) - .35) / .4) /* the name in front stays open */, p = (.55 + .75 * rnd(e + 1) ** 1.5) * front, o = (jet ? .16 : 1) * out * (.55 + .8 * rnd(e + 2)), c = Math.cos(a), s = Math.sin(a), w = (rnd(e + 3) - .5) * .7, R = jet ? r * .5 * rnd(e + 4) : r; for (let j = 0; j < long; j++) { const l = j / long, v = 1 - .42 * l, bend = .14 * Math.sin(l * 5 + e * 3); list.push({ lag: l * .26 + (jet ? .2 * rnd(e + 5) : 0), p: [at[0] + c * R, at[1], at[2] + s * R], v: [(c * o - s * (w + bend)) * v, up * p * v, (s * o + c * (w + bend)) * v], size: size * (.45 + .85 * rnd(e + 6) ** 2) * (l < .06 ? 1.5 - 8 * l : .78 + .75 * l ** 1.5) * (1 + .14 * Math.sin(l * 13 + e)) }); } }
  if (!jet) for (let i = 0; i < 84; i++) { const a = i / 84 * TAU, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < 6; j++) { const v = (1 - j * .1) * (1 + .12 * Math.sin(a * 7 + seed)); list.push({ lag: j * .035, p: [at[0] + c * r, at[1], at[2] + s * r], v: [c * out * .62 * v, up * .5 * v, s * out * .62 * v], size: size * (.7 + .5 * j / 6) }); } }
  const balls = s => { const o = []; for (const b of list) { const t = s - b.lag; if (t <= 0) continue; const k = clamp(t / .06) * Math.max(.0, 1 - .42 * t); if (k * b.size < .012) continue; o.push([b.p[0] + b.v[0] * t, b.p[1] + b.v[1] * t - g * t * t / 2, b.p[2] + b.v[2] * t, b.size * k, b.v[0], b.v[1] - g * t, b.v[2]]); } return o; };
  /** drops that tore off: [x, y, z, r, vx, vy, vz] */
  const spray = (s, m = 700) => { const o = []; for (let i = 0; i < m; i++) { const e = i * 5.31 + seed * 91, a = rnd(e) * TAU, lag = .02 + .2 * rnd(e + 1), t = s - lag; if (t <= 0) continue; const p = .4 + 1.15 * rnd(e + 2), q = (jet ? .3 : 1) * out * (.4 + 1.7 * rnd(e + 3)), v = [Math.cos(a) * q, up * p, Math.sin(a) * q], R = jet ? r * .4 : r; o.push([at[0] + Math.cos(a) * R + v[0] * t, at[1] + v[1] * t - g * t * t / 2, at[2] + Math.sin(a) * R + v[2] * t, (.005 + .034 * rnd(e + 4) ** 4) * (jet ? .45 : 1) * clamp(t / .05), v[0], v[1] - g * t, v[2]]); } return o; };
  return { balls, spray, g };
}
/** One skin over the balls: the surface where their fields add up to LEVEL, as a net with one point in each cell it passes through */
const LEVEL = .42;
function skin(balls, { cell = .035, max = 4e6 } = {}) {
  const none = { position: new Float32Array(0), normal: new Float32Array(0), speed: new Float32Array(0), index: new Uint32Array(0) }; if (!balls.length) return none; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const b of balls) for (let a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], b[a] - 2 * b[3]); hi[a] = Math.max(hi[a], b[a] + 2 * b[3]); }
  let c = cell; const size = () => [0, 1, 2].map(a => Math.ceil((hi[a] - lo[a]) / c) + 5); let N = size(); while (N[0] * N[1] * N[2] > max) { c *= 1.15; N = size(); } const [X, Y, Z] = N, XY = X * Y, F = new Float32Array(XY * Z), S = [0, 1, 2].map(() => new Float32Array(XY * Z)), o = lo.map(v => v - 2 * c);
  for (const b of balls) { const R = b[3] * 2, R2 = R * R, r = [0, 1, 2].map(a => [Math.max(1, Math.floor((b[a] - R - o[a]) / c)), Math.min(N[a] - 2, Math.ceil((b[a] + R - o[a]) / c))]); for (let z = r[2][0]; z <= r[2][1]; z++) { const dz = o[2] + z * c - b[2]; for (let y = r[1][0]; y <= r[1][1]; y++) { const dy = o[1] + y * c - b[1], q = dz * dz + dy * dy; if (q >= R2) continue; for (let x = r[0][0]; x <= r[0][1]; x++) { const dx = o[0] + x * c - b[0], d = q + dx * dx; if (d >= R2) continue; const k = 1 - d / R2, w = k * k * k, i = x + y * X + z * XY; F[i] += w; S[0][i] += w * b[4]; S[1][i] += w * b[5]; S[2][i] += w * b[6]; } } } }
  const id = new Int32Array(XY * Z).fill(-1), P = [], V = [], G = [], I = [], C = [0, 1, X, X + 1, XY, XY + 1, XY + X, XY + X + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], grad = (i, a) => { const s = a === 0 ? 1 : a === 1 ? X : XY; return F[i - s] - F[i + s]; };
  for (let z = 1; z < Z - 2; z++) for (let y = 1; y < Y - 2; y++) for (let x = 1; x < X - 2; x++) {
    const i = x + y * X + z * XY; let m = 0; for (let k = 0; k < 8; k++) if (F[i + C[k]] > LEVEL) m |= 1 << k; if (!m || m === 255) continue; let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) { if (((m >> a) & 1) === ((m >> b) & 1)) continue; const fa = F[i + C[a]], fb = F[i + C[b]], t = (LEVEL - fa) / (fb - fa); px += (a & 1) + ((b & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } px /= n; py /= n; pz /= n;
    let gx = 0, gy = 0, gz = 0, vx = 0, vy = 0, vz = 0, w = 0; for (let k = 0; k < 8; k++) { const j = i + C[k], q = ((k & 1) ? px : 1 - px) * ((k >> 1 & 1) ? py : 1 - py) * ((k >> 2) ? pz : 1 - pz); gx += q * grad(j, 0); gy += q * grad(j, 1); gz += q * grad(j, 2); w += F[j]; vx += S[0][j]; vy += S[1][j]; vz += S[2][j]; } const l = Math.hypot(gx, gy, gz) || 1;
    id[i] = P.length / 3; P.push(o[0] + (x + px) * c, o[1] + (y + py) * c, o[2] + (z + pz) * c); G.push(gx / l, gy / l, gz / l); V.push(vx / w, vy / w, vz / w);
    const quad = (a, b, s, on) => { const A = id[i], B = id[i - a], D = id[i - a - b], H = id[i - b]; if (A < 0 || B < 0 || D < 0 || H < 0) return; on ? I.push(A, B, D, A, D, H) : I.push(A, D, B, A, H, D); }; const f0 = F[i] > LEVEL;
    if (f0 !== (F[i + 1] > LEVEL)) quad(X, XY, 1, f0); if (f0 !== (F[i + X] > LEVEL)) quad(XY, 1, X, f0); if (f0 !== (F[i + XY] > LEVEL)) quad(1, X, XY, f0);
  }
  return { position: new Float32Array(P), normal: new Float32Array(G), speed: new Float32Array(V), index: new Uint32Array(I), cell: c };
}
return { crown, skin, LEVEL };
});
