// Many copies that do not look like copies (67-real.md): a forest, grass, a street of houses, signs, lamps. One shape, thousands of places, and for every copy
// its own turn, size and four numbers (ivA) from which the surface takes its colour, its windows and its light.
//
//   Scatter.copies(THREE, parent, geometry, material, list)        list: [{ at, turn?, size: s or [x, y, z], iv: [4] }]
//   Scatter.pine(THREE, mat, seed, rich)  -> { wood, needles }
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./air.js')); else root.Scatter = factory(root.Air);
})(typeof self !== 'undefined' ? self : this, function (Air) {
'use strict';
const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const rnd = (i, j = 0) => Air.hash(i * 1.618 + j * 57.31);
/** Soft noise on a plane, 0..1 */
const wave = (x, y, s = 0) => { const X = Math.floor(x), Y = Math.floor(y), u = smooth(x - X), v = smooth(y - Y), h = (i, j) => Air.hash((X + i) * 12.9898 + (Y + j) * 78.233 + s * 3.7); return lerp(lerp(h(0, 0), h(1, 0), u), lerp(h(0, 1), h(1, 1), u), v); };

function copies(T3, parent, geometry, material, list, { shadow = true } = {}) {
  if (!list.length) return null; const g = geometry.clone(), m = new T3.InstancedMesh(g, material, list.length), o = new T3.Object3D(), iv = new Float32Array(list.length * 4);
  list.forEach((q, i) => { o.position.set(...q.at); o.rotation.set(...(Array.isArray(q.turn) ? q.turn : [0, q.turn || 0, 0])); const s = q.size ?? 1; Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const v = q.iv || [rnd(i, 1), rnd(i, 2), rnd(i, 3), rnd(i, 4)]; iv.set(v, i * 4); });
  g.setAttribute('ivA', new T3.InstancedBufferAttribute(iv, 4)); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}
/** Points on a floor, no two close together: a grid whose knots have moved. keep(x, z, i) -> false, or what the copy gets */
function spread({ x: [x0, x1], z: [z0, z1], step, seed = 0, loose = .8 }, keep) {
  const out = []; let i = seed * 1000; for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) { i++; const a = x + (rnd(i, 7) - .5) * step * loose * 2, b = z + (rnd(i, 8) - .5) * step * loose * 2, k = keep(a, b, i); if (k) out.push(k === true ? { at: [a, 0, b] } : k); } return out;
}

// ---------------------------------------------------------------- shapes from lists of numbers
function shape(T3, P, N, uv, index) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new T3.Float32BufferAttribute(N, 3)); if (uv) g.setAttribute('uv', new T3.Float32BufferAttribute(uv, 2)); g.setIndex(index); if (!N) g.computeVertexNormals(); return g; }
/** Several shapes as one: [[geometry, x, y, z, turn?]] */
function join(T3, list) {
  const P = [], N = [], uv = [], index = []; for (const [g, x = 0, y = 0, z = 0, turn] of list) { const c = g.clone(); if (turn) c.applyMatrix4(new T3.Matrix4().makeRotationFromEuler(new T3.Euler(...turn))); c.translate(x, y, z); const b = P.length / 3, n = c.attributes.position.count; P.push(...c.attributes.position.array); N.push(...c.attributes.normal.array); uv.push(...(c.attributes.uv ? c.attributes.uv.array : new Array(n * 2).fill(0))); const k = c.index ? c.index.array : Array.from({ length: n }, (_, i) => i); for (const i of k) index.push(i + b); }
  return shape(T3, P, N, uv, index);
}
const box = (T3, w, h, d) => new T3.BoxGeometry(w, h, d), tube = (T3, r0, r1, h, n = 10) => new T3.CylinderGeometry(r1, r0, h, n);

/** The picture of a branch: a twig, side twigs and needles, drawn once. The thin end is up */
let branch = null;
function branchMap(T3) {
  if (branch) return branch; const W = 256, H = 512, c = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = c.getContext('2d'); let k = 1; const r = () => rnd(k++, 21); x.lineCap = 'round';
  const needles = (x0, y0, x1, y1, len) => { const n = Math.hypot(x1 - x0, y1 - y0) / 2.1, a = Math.atan2(y1 - y0, x1 - x0); for (let i = 0; i < n; i++) { const f = i / n, px = lerp(x0, x1, f), py = lerp(y0, y1, f); for (const s of [-1, 1]) { const b = a + s * (.55 + .45 * r()), l = len * (.65 + .5 * r()) * (1 - .3 * f), g = r(); x.strokeStyle = `rgb(${44 + 38 * g},${64 + 38 * g},${38 + 20 * g})`; x.lineWidth = 2.3; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); x.stroke(); } } };
  const twig = (x0, y0, x1, y1, w) => { x.strokeStyle = '#4a3322'; x.lineWidth = w; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); };
  for (let i = 0; i < 13; i++) { const f = i / 13, y = H - 14 - f * (H - 70), l = (1 - f * .8) * W * .47 * (.8 + .3 * r()); for (const s of [-1, 1]) { const X = W / 2 + s * l, Y = y - l * (.5 + .25 * r()); twig(W / 2, y, X, Y, 3); needles(W / 2, y, X, Y, 17); } } twig(W / 2, H, W / 2, 16, 6); needles(W / 2, H - 20, W / 2, 8, 19);
  branch = new T3.CanvasTexture(c); branch.colorSpace = T3.SRGBColorSpace; branch.anisotropy = 4; return branch;
}
/** A spruce, one metre high: a trunk and branches in whorls that hang lower the lower they are. rich: how many */
function pine(T3, seed = 1, rich = 1) {
  const P = [], N = [], uv = [], index = [], levels = Math.round(rich > .6 ? 32 : 15), r = (i, j) => rnd(seed * 97 + i * 3.1, j);
  for (let l = 0; l < levels; l++) { const f = l / (levels - 1), y = .07 + .9 * f ** .92, R = (.205 * (1 - f) ** .82 + .018) * (.86 + .28 * r(l, 1)), n = Math.max(4, Math.round((9 - 4 * f) * (rich > .6 ? 1 : .7)));
    for (let i = 0; i < n; i++) { const a = (i + r(l * 9 + i, 2) * .8) / n * TAU + l * 2.4, k = R * (.75 + .5 * r(l * 9 + i, 3)), droop = lerp(.62, -.55, f ** 1.3) + (r(l * 9 + i, 4) - .5) * .3, w = k * (.48 + .2 * (1 - f)), ca = Math.cos(a), sa = Math.sin(a), b = P.length / 3, roll = (r(l * 9 + i, 5) - .5) * .7;
      for (let s = 0; s < 4; s++) { const q = s / 3, out = k * q, down = -Math.sin(droop) * out - k * .2 * q * q * (1 - f) + k * .13 * Math.max(0, q - .6), wide = w; for (const e of [-1, 1]) { P.push(ca * out - sa * e * wide, y + down + e * roll * wide - Math.abs(wide) * .2, sa * out + ca * e * wide); const nx = ca * .55 * q - sa * e * .25, nz = sa * .55 * q + ca * e * .25, ny = .72, m = Math.hypot(nx, ny, nz); N.push(nx / m, ny / m, nz / m); uv.push(e * .5 + .5, q); } }
      for (let s = 0; s < 3; s++) { const v = b + s * 2; index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); } } }
  const wood = tube(T3, .0095, .0012, .97, 7); wood.translate(0, .49, 0); return { wood, needles: shape(T3, P, N, uv, index) };
}
/** A tuft of grass: blades that bend */
function tuft(T3, seed = 1) {
  const P = [], N = [], C = [], index = []; for (let i = 0; i < 13; i++) { const a = rnd(seed * 31 + i, 1) * TAU, h = .16 + .3 * rnd(seed * 31 + i, 2), lean = .1 + .3 * rnd(seed * 31 + i, 3), ox = (rnd(seed + i, 4) - .5) * .3, oz = (rnd(seed + i, 5) - .5) * .3, b = P.length / 3, w = .011; for (let s = 0; s < 4; s++) { const f = s / 3, k = w * (1 - f * .92), d = lean * f * f * h * 2; P.push(ox + Math.cos(a) * d - Math.sin(a) * k, h * f * (1 - .2 * f * lean), oz + Math.sin(a) * d + Math.cos(a) * k, ox + Math.cos(a) * d + Math.sin(a) * k, h * f * (1 - .2 * f * lean), oz + Math.sin(a) * d - Math.cos(a) * k); for (let e = 0; e < 2; e++) { N.push(Math.cos(a) * .3, .9, Math.sin(a) * .3); C.push(f, f); } } for (let s = 0; s < 3; s++) { const v = b + s * 2; index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3); } } const g = shape(T3, P, N, C, index); g.setAttribute('laneA', new T3.Float32BufferAttribute(C, 2)); return g;
}
/** A stone: a ball with dents */
function rock(T3, seed = 1) { const g = new T3.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = [p.getX(i), p.getY(i), p.getZ(i)], k = .72 + .5 * wave(v[0] * 1.7 + 9 + seed, v[1] * 1.7 + v[2] * 1.3 + 5, seed); p.setXYZ(i, v[0] * k, v[1] * k * .7, v[2] * k); } g.computeVertexNormals(); return g; }
/** A sign with a word: letters under each other in a frame of light */
function signMap(T3, word, color, { back = '#0c0d14', wide = false } = {}) {
  const c = document.createElement('canvas'), n = [...word].length, U = 128; c.width = wide ? U * (n * .72 + .8) : 192; c.height = wide ? 192 : U * n + 70; const x = c.getContext('2d'); x.fillStyle = back; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = color; x.lineWidth = 9; x.shadowColor = color; x.shadowBlur = 20; x.strokeRect(17, 17, c.width - 34, c.height - 34); x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${wide ? 118 : 116}px "Arial Narrow", Arial, sans-serif`;
  for (let q = 0; q < 2; q++) if (wide) x.fillText(word, c.width / 2, c.height / 2 + 6, c.width - 70); else [...word].forEach((l, i) => x.fillText(l, c.width / 2, 40 + U * (i + .5), 128)); const t = new T3.CanvasTexture(c); t.colorSpace = T3.SRGBColorSpace; t.anisotropy = 8; return { map: t, ratio: c.width / c.height };
}

return { copies, spread, shape, join, box, tube, pine, tuft, rock, branchMap, signMap, wave, rnd, clamp, lerp, smooth };
});
