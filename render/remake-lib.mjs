// What a short is made of, measured (52-remake.md): cuts, the end card, bars, the frames that matter, how the camera moves, where the picture moves, the colours of a shot,
// and the curve of the voice that opens a mouth. Pure functions over small frames and samples: remake.mjs feeds them, the tests feed them drawings.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), median = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
export const round = (x, k = 3) => +x.toFixed(k);

/** Frames as { w, h, n, rgb: Uint8Array of n*w*h*3 } -> per frame: luma, how much it differs from the one before, its histogram's distance */
export function motionOf({ w, h, n, rgb }) {
  const size = w * h, luma = [], mean = new Float32Array(n), diff = new Float32Array(n), jump = new Float32Array(n), cx = new Float32Array(n), cy = new Float32Array(n); let H0 = null;
  for (let f = 0; f < n; f++) {
    const y = new Float32Array(size), H = new Float32Array(216); let m = 0;
    for (let i = 0, p = f * size * 3; i < size; i++, p += 3) { const r = rgb[p], g = rgb[p + 1], b = rgb[p + 2]; y[i] = .299 * r + .587 * g + .114 * b; m += y[i]; H[((r / 43) | 0) * 36 + ((g / 43) | 0) * 6 + ((b / 43) | 0)]++; }
    mean[f] = m / size;
    if (f) { const q = luma[f - 1]; let d = 0, sx = 0, sy = 0, s = 0; for (let i = 0; i < size; i++) { const e = Math.abs(y[i] - q[i]); d += e; if (e > 14) { s += e; sx += e * (i % w); sy += e * ((i / w) | 0); } } diff[f] = d / size; cx[f] = s ? sx / s / w : .5; cy[f] = s ? sy / s / h : .5; let b = 0; for (let k = 0; k < 216; k++) b += Math.sqrt(H[k] * H0[k]); jump[f] = Math.sqrt(Math.max(0, 1 - b / size)); }
    luma.push(y); H0 = H;
  }
  return { luma, mean, diff, jump, cx, cy };
}
/** The first frame of every shot after the first one: a jump that is much more than what the picture does around it */
/** Does the picture change at this frame much more than around it? A cut inside one room is seen like this and not by its size */
export function jumpAt(diff, f, { near = 2, wide = 10, times = 3 } = {}) { const top = Math.max(...diff.slice(Math.max(0, f - near), f + near + 1)), rest = [...diff.slice(Math.max(0, f - wide), Math.max(0, f - near)), ...diff.slice(f + near + 1, f + wide + 1)].sort((a, b) => a - b); return rest.length > 0 && top > times * Math.max(1e-6, rest[rest.length >> 1]); }
export function cutsOf({ diff, jump }, { minGap = 4 } = {}) {
  const out = [], n = diff.length;
  for (let f = 1; f < n; f++) { const near = [...diff.slice(Math.max(1, f - 6), f), ...diff.slice(f + 1, f + 7)]; if (diff[f] > 9 && diff[f] > 3 * median(near) + 3 && jump[f] > .16 && (!out.length || f - out[out.length - 1] >= minGap)) out.push(f); }
  return out;
}
/** Where a platform's end card begins: the picture stops, goes dark and stays so. null: there is none */
export function endCard({ mean, diff }, fps) {
  const n = mean.length; if (n < fps * 2) return null; let f = n - 1; if (mean[f] < 3) { while (f > 1 && mean[f - 1] < 3) f--; if (n - f < fps * 1.2) return f; f = n - 1; } const last = median([...mean.slice(-Math.round(fps))]);
  while (f > 1 && Math.abs(mean[f - 1] - last) < Math.max(4, last * .35) && diff[f] < 6) f--;
  const before = median([...mean.slice(Math.max(0, f - Math.round(fps * .8)), Math.max(1, f - 2))]); return n - f > fps * 1.2 && last < before * .62 ? f : null;
}
/** Black bars that never change: [left, top, right, bottom] of the picture inside them, as parts of the frame */
export function pictureBox({ luma }, w, h, from = 0, to = luma.length) {
  const rows = new Float32Array(h), cols = new Float32Array(w), step = Math.max(1, Math.round((to - from) / 24));
  for (let f = from; f < to; f += step) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = luma[f][y * w + x]; rows[y] += v > 26 ? 1 : 0; cols[x] += v > 26 ? 1 : 0; }
  const k = Math.ceil((to - from) / step), R = [...rows].map(v => v / k / w > .5), C = [...cols].map(v => v / k / h > .12);   // a line of text on black is not a picture
  const a = R.indexOf(true), b = R.lastIndexOf(true), l = C.indexOf(true), r = C.lastIndexOf(true); if (a < 0) return [0, 0, 1, 1];
  const box = [l / w, a / h, (r + 1) / w, (b + 1) / h].map(v => round(v)); return box[0] < .03 && box[1] < .03 && box[2] > .97 && box[3] > .97 ? [0, 0, 1, 1] : box;
}
/** The frames that tell the story: the ends of the shots and, between them, wherever the frame is worst guessed from its neighbours */
export function keysOf({ luma }, w, h, bounds, want) {
  const sw = Math.max(8, w >> 1), sh = Math.max(8, h >> 1), S = luma.map(y => { const s = new Float32Array(sw * sh); for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) { const p = Math.min(h - 1, j * 2) * w + Math.min(w - 1, i * 2); s[j * sw + i] = (y[p] + y[Math.min(y.length - 1, p + 1)] + y[Math.min(y.length - 1, p + w)]) / 3; } return s; });
  const worst = (a, b) => { let e = 0, at = a; for (let f = a + 1; f < b; f++) { const u = (f - a) / (b - a), A = S[a], B = S[b], C = S[f]; let d = 0; for (let i = 0; i < C.length; i++) d += Math.abs(C[i] - A[i] * (1 - u) - B[i] * u); d /= C.length; if (d > e) { e = d; at = f; } } return { a, b, e, at }; };
  const keys = new Set(), gaps = []; for (const [a, b] of bounds) { keys.add(a); keys.add(b - 1); if (b - 1 - a > 3) gaps.push(worst(a, b - 1)); }
  while (keys.size < want && gaps.length) { gaps.sort((x, y) => y.e - x.e); const g = gaps.shift(); if (g.e < .8) break; keys.add(g.at); if (g.at - g.a > 3) gaps.push(worst(g.a, g.at)); if (g.b - g.at > 3) gaps.push(worst(g.at, g.b)); }
  return [...keys].sort((x, y) => x - y);
}
/** How the whole picture went from one frame to the next: a shift and a zoom that explain most of it (what moves by itself is left out). In parts of the width. */
export function shiftOf(a, b, w, h) {
  let dx = 0, dy = 0, dz = 0;
  for (let round_ = 0; round_ < 4; round_++) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], B = [0, 0, 0], E = [], G = [];
    for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) {
      const u = x - w / 2, v = y - h / 2, X = x + dx + u * dz, Y = y + dy + v * dz, i = X | 0, j = Y | 0; if (i < 1 || j < 1 || i > w - 3 || j > h - 3) continue; const p = j * w + i, fx = X - i, fy = Y - j;
      const q = (b[p] * (1 - fx) + b[p + 1] * fx) * (1 - fy) + (b[p + w] * (1 - fx) + b[p + w + 1] * fx) * fy, gx = (b[p + 1] - b[p - 1]) / 2, gy = (b[p + w] - b[p - w]) / 2; if (gx * gx + gy * gy < 6) continue; const e = a[y * w + x] - q; E.push(Math.abs(e)); G.push([gx, gy, gx * u + gy * v, e]);
    }
    if (G.length < 40) break; const s = median(E) * 2 + 1;
    for (const [gx, gy, gz, e] of G) { const k = 1 / (1 + (e / s) ** 2) ** 2, g = [gx, gy, gz]; for (let r = 0; r < 3; r++) { B[r] += k * g[r] * e; for (let c = 0; c < 3; c++) A[r][c] += k * g[r] * g[c]; } }
    A[0][0] += 1; A[1][1] += 1; A[2][2] += 1e3; const d = solve(A, B); dx += d[0]; dy += d[1]; dz += d[2]; if (Math.abs(d[0]) + Math.abs(d[1]) < .01) break;
  }
  return Math.abs(dx) > w * .12 || Math.abs(dy) > w * .12 || Math.abs(dz) > .12 ? [0, 0, 0] : [dx / w, dy / w, dz];
}
function solve(M, b) { const a = M.map((r, i) => [...r, b[i]]); for (let i = 0; i < 3; i++) { let p = i; for (let j = i + 1; j < 3; j++) if (Math.abs(a[j][i]) > Math.abs(a[p][i])) p = j; [a[i], a[p]] = [a[p], a[i]]; for (let j = 0; j < 3; j++) if (j !== i) { const k = a[j][i] / (a[i][i] || 1e-9); for (let c = i; c < 4; c++) a[j][c] -= k * a[i][c]; } } return a.map((r, i) => r[3] / (r[i] || 1e-9)); }
/** The camera of a shot in words: how far it went and how it breathes */
export function cameraOf({ luma }, w, h, a, b) {
  let x = 0, y = 0, z = 1, wobble = []; const path = [];
  for (let f = a + 1; f < b; f++) { const [dx, dy, dz] = shiftOf(luma[f - 1], luma[f], w, h); x += dx; y += dy; z *= 1 + dz; wobble.push(Math.hypot(dx, dy)); path.push([round(x), round(y), round(z)]); }
  const shake = round(median(wobble), 4), said = []; if (z > 1.04) said.push(`goes in ${round(z, 2)}x`); if (z < .96) said.push(`goes out ${round(1 / z, 2)}x`); if (Math.abs(x) > .05) said.push(`pans ${x > 0 ? 'left' : 'right'} by ${Math.round(Math.abs(x) * 100)}% of the width`); if (Math.abs(y) > .05) said.push(`tilts ${y > 0 ? 'up' : 'down'} by ${Math.round(Math.abs(y) * 100)}%`); if (shake > .0025) said.push('held in a hand');
  return { x: round(x), y: round(y), zoom: round(z), shake, says: said.join(', ') || 'stands still', path };
}
/** Six colours of a stretch of frames, the most frequent first (k-means over a sample, the seeds are fixed) */
export function paletteOf({ w, h, rgb }, a, b, k = 6) {
  const P = [], size = w * h; for (let f = a; f < b; f += Math.max(1, Math.round((b - a) / 5))) for (let i = 0; i < size; i += 7) { const p = (f * size + i) * 3; P.push([rgb[p], rgb[p + 1], rgb[p + 2]]); }
  const C = Array.from({ length: k }, (_, i) => [...P[Math.floor((i + .5) / k * P.length)]]), N = new Array(k).fill(0);
  for (let it = 0; it < 9; it++) { const S = C.map(() => [0, 0, 0, 0]); for (const q of P) { let m = 1e9, at = 0; C.forEach((c, i) => { const d = (c[0] - q[0]) ** 2 + (c[1] - q[1]) ** 2 + (c[2] - q[2]) ** 2; if (d < m) { m = d; at = i; } }); S[at][0] += q[0]; S[at][1] += q[1]; S[at][2] += q[2]; S[at][3]++; } S.forEach((s, i) => { N[i] = s[3]; if (s[3]) C[i] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; }); }
  return C.map((c, i) => [N[i], '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')]).sort((x, y) => y[0] - x[0]).filter(c => c[0]).map(c => c[1]);
}
/** The moments when the picture moves most, as frames: what an action has to land on */
export function accentsOf({ diff }, cuts, fps) {
  const out = [], n = diff.length, cut = new Set(cuts); const s = Array.from(diff, (_, f) => cut.has(f) ? 0 : (diff[f - 1] || 0) * .25 + diff[f] * .5 + (diff[f + 1] || 0) * .25), m = median(s);
  for (let f = 2; f < n - 2; f++) if (!cut.has(f) && !cut.has(f - 1) && !cut.has(f + 1) && s[f] > m * 1.9 + 1 && s[f] === Math.max(...s.slice(Math.max(0, f - Math.round(fps * .2)), f + Math.round(fps * .2) + 1))) out.push(f);
  return out;
}
/** Sound per frame: loud (0..1 of what is loud here), hits (frames where it starts all at once), and mouth: how far the voice opens a mouth, 0..1 */
export function soundOf(x, sr, fps, n) {
  const N = sr / fps, db = new Float32Array(n), v = new Float32Array(n); let lp = 0, hp = 0, p0 = 0; const al = 1 - Math.exp(-2 * Math.PI * 2600 / sr), ah = Math.exp(-2 * Math.PI * 180 / sr);
  for (let f = 0; f < n; f++) { let s = 0, q = 0, c = 0; for (let i = Math.floor(f * N); i < Math.min(x.length, Math.floor((f + 1) * N)); i++) { const a = x[i]; s += a * a; hp = ah * (hp + a - p0); p0 = a; lp += al * (hp - lp); q += lp * lp; c++; } db[f] = 10 * Math.log10(s / Math.max(1, c) + 1e-8); v[f] = Math.sqrt(q / Math.max(1, c)); }
  const sorted = [...db].sort((a, b) => a - b), lo = sorted[Math.floor(n * .1)], hi = sorted[Math.floor(n * .97)], loud = Array.from(db, d => round(clamp((d - lo) / Math.max(6, hi - lo)), 2)), top = [...v].sort((a, b) => a - b)[Math.floor(n * .96)] || 1e-6;
  const hits = []; for (let f = 1; f < n; f++) if (db[f] - db[f - 1] > 8 && db[f] > lo + .45 * (hi - lo) && (!hits.length || f - hits[hits.length - 1] > 2)) hits.push(f);
  const mouth = Array.from(v, (_, f) => { const a = (v[f - 1] || 0) * .25 + v[f] * .5 + (v[f + 1] || 0) * .25; return round(clamp((a / top - .13) / .72) ** .72, 2); });
  return { loud, hits, mouth, db: Array.from(db, d => round(d, 1)) };
}
/** How alike two films move: the correlation of what the picture does, for a shift of up to `reach` frames, shot by shot. bounds: [[from, to], ...] of the original */
export function alike(a, b, bounds, reach = 5) {
  return bounds.map(([f0, f1]) => {
    const A = Array.from(a.diff.slice(f0 + 2, f1 - 1), v => Math.log(1 + v)); let best = { r: -1, lag: 0 };
    for (let lag = -reach; lag <= reach; lag++) { const B = A.map((_, i) => Math.log(1 + (b.diff[f0 + 2 + i + lag] || 0))), ma = A.reduce((s, v) => s + v, 0) / A.length, mb = B.reduce((s, v) => s + v, 0) / B.length; let ab = 0, aa = 0, bb = 0; A.forEach((v, i) => { ab += (v - ma) * (B[i] - mb); aa += (v - ma) ** 2; bb += (B[i] - mb) ** 2; }); const r = ab / Math.sqrt(aa * bb + 1e-6); if (r > best.r + .02) best = { r, lag }; }
    return { from: f0, to: f1, r: round(best.r, 2), lag: best.lag };
  });
}
/** Change a spec without writing it again: { cast: { ann: 'klodik' }, set, style: 'cyberpunk', text: [['old', 'new']], only: ['shot'], tall: name => its height, so that whoever takes a role fits its place } */
export function change(spec, how) {
  const out = structuredClone(spec), walk = (o, f) => { if (Array.isArray(o)) o.forEach(v => walk(v, f)); else if (o && typeof o === 'object') { f(o); Object.values(o).forEach(v => walk(v, f)); } }, did = [];
  const only = how.only && new Set(how.only), parts = [out.scene, !only && out.play, !only && out.toon, ...out.shots.filter(s => !only || only.has(s.id)).map(s => s.picture)].filter(Boolean);
  if (how.style) { out.style = { ...(out.style || {}), mix: how.style }; for (const k of ['pack', 'look', 'backdrop']) delete out.style[k]; for (const p of parts) walk(p, o => { if (o.block || p === out.play) { delete o.light; delete o.finish; delete o.weather; } }); did.push(`style ${how.style}`); }
  for (const [from, to] of Object.entries(how.cast || {})) { let n = 0; for (const p of parts) walk(p, o => { if (o.cast && typeof o.cast === 'object' && !Array.isArray(o.cast)) for (const id of Object.keys(o.cast)) { const v = o.cast[id], name = typeof v === 'string' ? v : v && (v.preset || v.as); if (id === from || name === from) { o.cast[id] = v && typeof v === 'object' ? { preset: to, ...(v.size ? { size: v.size } : {}) } : to; n++; } } if (o.as === from) { const was = how.tall?.(from), now = how.tall?.(to); o.as = to; if (was && now && was !== now && (o.size === undefined || typeof o.size === 'number')) o.size = round((o.size || 1) * was / now, 2); n++; } }); if (!n) throw new Error(`nobody here is called "${from}"`); did.push(`${from} is ${to} now (${n})`); }
  if (how.set) { let n = 0; for (const p of parts) walk(p, o => { if (o.set !== undefined && (o.block || o === out.play || o === out.toon)) { o.set = how.set; n++; } }); if (!n) throw new Error('no picture here has a set'); did.push(`set ${how.set}`); }
  for (const [a, b] of how.text || []) { let n = 0; const swap = o => { for (const k of Object.keys(o)) if (typeof o[k] === 'string' && o[k].includes(a)) { o[k] = o[k].split(a).join(b); n++; } }; walk(out.shots, swap); if (out.words) walk(out.words, swap); if (out.scene) walk(out.scene, swap); if (!n) throw new Error(`the text "${a}" is nowhere in the spec`); did.push(`"${a}" -> "${b}" (${n})`); }
  if (how.id) out.id = how.id; return { spec: out, did };
}
