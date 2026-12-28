// The nose and the ears of a doll (62-features.md): sculpted, each one surface that grows out of the head, not balls and pipes stuck to it.
// In a design: nose: { long, width, tip, ... }, ears: { size, out, ... }. They are built once. The maths loads in plain Node; nose() and ears() need the kit of dolls.js.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./mouth.js')); else root.Features = factory(root.Mouth);
})(typeof self !== 'undefined' ? self : this, function (Mouth) {
'use strict';
const TURNS = 14, RAD = Math.PI / 180, TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, gauss = x => Math.exp(-x * x);
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dirOf = (a, e) => [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)];
/** A point of the face: side and up in degrees, out along the look of the head */
const onto = S => (a, e, out = 0) => add(S(a * RAD, e * RAD), dirOf(a * RAD, e * RAD), out);

// ---------------------------------------------------------------- the front of the head as a height over x, y: for a distance to it, and for the angles (the colour) under a point
const X0 = -.9, Y0 = -.75, CELL = .012, NX = 151, NY = 126;
function front(S) {
  const Z = new Float32Array(NX * NY).fill(-9), A = new Float32Array(NX * NY), E = new Float32Array(NX * NY), na = 72, ne = 60, P = new Float64Array((na + 1) * (ne + 1) * 5);
  for (let j = 0, k = 0; j <= ne; j++) for (let i = 0; i <= na; i++, k += 5) { const a = -75 + 150 * i / na, e = -64 + 128 * j / ne, p = S(a * RAD, e * RAD); P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; P[k + 3] = a; P[k + 4] = e; }
  const tri = (p, q, r) => { const d = (P[q + 1] - P[r + 1]) * (P[p] - P[r]) + (P[r] - P[q]) * (P[p + 1] - P[r + 1]); if (Math.abs(d) < 1e-12) return; const x0 = Math.max(0, Math.ceil((Math.min(P[p], P[q], P[r]) - X0) / CELL)), x1 = Math.min(NX - 1, Math.floor((Math.max(P[p], P[q], P[r]) - X0) / CELL)), y0 = Math.max(0, Math.ceil((Math.min(P[p + 1], P[q + 1], P[r + 1]) - Y0) / CELL)), y1 = Math.min(NY - 1, Math.floor((Math.max(P[p + 1], P[q + 1], P[r + 1]) - Y0) / CELL));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = X0 + x * CELL - P[r], py = Y0 + y * CELL - P[r + 1], u = ((P[q + 1] - P[r + 1]) * px + (P[r] - P[q]) * py) / d, v = ((P[r + 1] - P[p + 1]) * px + (P[p] - P[r]) * py) / d, w = 1 - u - v; if (u < -1e-6 || v < -1e-6 || w < -1e-6) continue; const z = u * P[p + 2] + v * P[q + 2] + w * P[r + 2], k = y * NX + x; if (z > Z[k]) { Z[k] = z; A[k] = u * P[p + 3] + v * P[q + 3] + w * P[r + 3]; E[k] = u * P[p + 4] + v * P[q + 4] + w * P[r + 4]; } } };
  for (let j = 0; j < ne; j++) for (let i = 0; i < na; i++) { const a = (j * (na + 1) + i) * 5, b = a + (na + 1) * 5; tri(a, a + 5, b); tri(b, a + 5, b + 5); }
  const read = (G, x, y) => { let fx = (x - X0) / CELL, fy = (y - Y0) / CELL; fx = fx < 0 ? 0 : fx > NX - 1.001 ? NX - 1.001 : fx; fy = fy < 0 ? 0 : fy > NY - 1.001 ? NY - 1.001 : fy; const i = fx | 0, j = fy | 0, k = j * NX + i, u = fx - i, v = fy - j, a = G[k] + (G[k + 1] - G[k]) * u, b = G[k + NX] + (G[k + NX + 1] - G[k + NX]) * u; return a + (b - a) * v; };
  const z = (x, y) => read(Z, x, y), normal = (x, y) => unit([z(x - .012, y) - z(x + .012, y), z(x, y - .012) - z(x, y + .012), .024]);
  const Nz = new Float32Array(NX * NY); for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) Nz[k] = normal(X0 + i * CELL, Y0 + j * CELL)[2];
  return { z, normal, angles: (x, y) => [read(A, x, y), read(E, x, y)], /** how far a point is in front of the face, about */ off: (x, y, pz) => (pz - read(Z, x, y)) * read(Nz, x, y) };
}

// ---------------------------------------------------------------- distances (below 0: inside)
const smin = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };
/** The same, but it leaves the other surface without a corner: the edge of a nose on the face is not seen */
const melt = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * h * k / 6; };
/** Distance to a round cone from a to b: -> (x, y, z); flat: narrower to the sides */
const coneOf = (a, b, ra, rb, flat = 1) => { const [ax, ay, az] = a, dx = b[0] - ax, dy = b[1] - ay, dz = b[2] - az, dd = dx * dx + dy * dy + dz * dz, thin = Math.min(1, flat); return (x, y, z) => { const qx = (x - ax) / flat, qy = y - ay, qz = z - az; let t = (qx * dx + qy * dy + qz * dz) / dd; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = qx - dx * t, ey = qy - dy * t, ez = qz - dz * t; return (Math.sqrt(ex * ex + ey * ey + ez * ez) - ra - (rb - ra) * t) * thin; }; };
const ovalOf = (c, r) => { const [cx, cy, cz] = c, [rx, ry, rz] = r, ix = 1 / rx, iy = 1 / ry, iz = 1 / rz, least = -Math.min(rx, ry, rz); return (x, y, z) => { const a = (x - cx) * ix, b = (y - cy) * iy, d = (z - cz) * iz, k0 = Math.sqrt(a * a + b * b + d * d), k1 = Math.sqrt(a * ix * a * ix + b * iy * b * iy + d * iz * d * iz); return k1 ? k0 * (k0 - 1) / k1 : least; }; };
/** Distance to a line of two pieces */
const lineOf = ([a, b, c]) => { const f = coneOf(a, b, 0, 0), g = coneOf(b, c, 0, 0); return (x, y, z) => Math.min(f(x, y, z), g(x, y, z)); };

/** A nose on a head S(side, up) in radians. o, all optional: up, down: the height of the root of the bridge and of the tip, degrees; long: how far the tip stands from the face; width: of the bridge; tip: its size; lift: the tip goes up;
 *  hump; wings: 0..1.5; nostrils: 0..1.5; crooked: -1..1; mouth: the height of the mouth, the nose stays above it. -> point(u, v): u goes round, v from the tip (0) to the edge (1) */
function noseShape(S, o = {}) {
  const { up = 14, down = -6, long = .18, width = .12, tip = .13, lift = 0, hump = 0, wings = 1, nostrils = 1, crooked = 0, mouth = -36 } = o;
  const on = onto(S), F = front(S), R = Math.hypot(...S(0, down * RAD)), r = tip * .76;
  const top = on(0, up, -width * .3), mid = add(on(0, lerp(up, down, .52), long * .46 + hump), [crooked * .035, 0, 0]), T = add(on(0, down, long), [crooked * .05, lift, 0]);
  const rw = [tip * .42 * wings, tip * .44 * wings, tip * .6 * wings], W = [-1, 1].map(s => add(T, [s * tip * .72, -tip * .2, -tip * .68])), comic = smooth((long - .28) / .14);
  const crease = W.map((c, i) => { const s = i ? 1 : -1; return [add(c, [s * rw[0] * .05, rw[1] * 1.05, rw[2] * .25]), add(c, [s * rw[0] * .85, rw[1] * .6, -rw[2] * .2]), add(c, [s * rw[0] * 1.08, -rw[1] * .25, -rw[2] * .35])]; });
  const holes = [-1, 1].map(s => ({ c: add(T, [s * r * .52, -r * .8, -r * .1]), s })), hr = [r * .27 * nostrils, r * .42 * nostrils, r * .46 * nostrils], turn = 28 * RAD;
  const slots = nostrils ? holes.map(({ c, s }) => ({ x: c[0], y: c[1], z: c[2], cs: Math.cos(s * turn), sn: Math.sin(s * turn), of: ovalOf([0, 0, 0], hr) })) : [];
  const hole = (x, y, z) => { let k = 9; for (const h of slots) { const qx = x - h.x, qz = z - h.z; k = Math.min(k, h.of(qx * h.cs - qz * h.sn, y - h.y, qx * h.sn + qz * h.cs)); } return k; };
  const long_ = long > .35, C0 = on(0, long_ ? lerp(down, up, .3) : down, -.05), knee = add(mix(C0, T, .42), [0, hump, 0]);
  const stem = long_ ? [coneOf(C0, knee, width * .6, width * .38), coneOf(knee, T, width * .38, tip * .5), coneOf(top, knee, width * .26, width * .3)] : [coneOf(top, mid, width * .27, width * .34 + hump * .25, .92), coneOf(mid, T, width * .34 + hump * .25, tip * .55, .95)];
  const ball_ = ovalOf(T, [r * 1.03, r * .93, r]), lobes = wings ? W.map(w => ovalOf(w, rw)) : [], fill = long_ ? null : [coneOf(on(0, lerp(down, up, .5), -.03), mid, width * .26, width * .28), coneOf(on(0, down, -.03), T, Math.max(tip * .5, width * .34), r * .8)], lines = wings ? crease.map(lineOf) : [], deep = .011 * Math.min(1, wings);
  const f3 = (x, y, z) => {
    let n = long_ ? smin(smin(stem[0](x, y, z), stem[1](x, y, z), .03), stem[2](x, y, z), .04) : smin(stem[0](x, y, z), stem[1](x, y, z), .03); n = smin(n, ball_(x, y, z), long_ ? .03 : .05);
    for (const w of lobes) n = smin(n, w(x, y, z), .016);
    if (fill) n = smin(smin(n, fill[0](x, y, z), .03), fill[1](x, y, z), .025);
    let f = melt(F.off(x, y, z), n, .085); for (const c of lines) { const d = c(x, y, z) / .017; if (d < 3.5) f += deep * Math.exp(-d * d); }
    return slots.length ? -smin(-f, hole(x, y, z), .016) : f;
  }, field = p => f3(p[0], p[1], p[2]);
  // the edge of the nose on the face: an oval, narrow at the top, above the mouth
  const base = lerp(Math.max(tip * 1.3, width * 1.2), width * 1.25, comic), wide = Math.asin(Math.min(.9, base / R)) / RAD + 8, deg = x => Math.asin(Math.min(.9, x / R)) / RAD, midE = down + 1, hi = up + 7, lo = Math.max(mouth + 7.5, down - deg(lerp(r, width * .6, comic) + Math.max(0, -lift)) - 9);
  const edge = f => { const c = Math.cos(f), s = Math.sin(f); return [s * wide * (c > 0 ? 1 - .42 * c : 1), c >= 0 ? midE + (hi - midE) * c : midE + (midE - lo) * c]; };
  // rays go out from inside. A short nose is seen whole from one point under the skin; a long one is a tip, then a stem, then it opens onto the face
  const Z = long_ ? [0, 0, 1] : unit(sub(T, C0)), Xa = unit(cross([0, 1, 0], Z)), Ya = cross(Z, Xa), PART = .36, STEM = .36;
  /** From inside: the first place that is outside */
  const meet = (q, d) => { const [x, y, z] = q, [i, j, k] = d; let a = 0, b = .012; while (b < 1.2 && f3(x + i * b, y + j * b, z + k * b) < 0) { a = b; b += .012; } for (let n = 0; n < 7; n++) { const m = (a + b) / 2; if (f3(x + i * m, y + j * m, z + k * m) < 0) a = m; else b = m; } const m = (a + b) / 2; return [x + i * m, y + j * m, z + k * m]; };
  /** Sideways from the stem, more and more forward near the face, so that a ray does not run off inside the head */
  const lean_ = (d, k) => unit(add(d, [0, 0, 1], .85 * k ** 3));
  /** From the direction d (k 0) towards e (k 1) */
  const turned = (d, e, k) => { const t = Math.acos(clamp(dot(d, e), -1, 1)); return t < 1e-4 ? d : unit(add(d.map(x => x * Math.sin(t * (1 - k))), e, Math.sin(t * k))); };
  const cast = (u, v) => {
    const f = u * TAU, radial = add(Xa.map(x => x * Math.sin(f)), Ya, Math.cos(f)), [a, e] = edge(f), at = on(a, e), goal = unit(sub(at, C0)); let p, s = 0;
    if (!long_) { s = v; p = meet(C0, turned(Z, goal, v)); }
    else if (v <= PART) { const t = v / PART * Math.PI / 2; p = meet(T, unit(add(Z.map(x => x * Math.cos(t)), radial, Math.sin(t)))); }
    else if (v < PART + STEM) { const k = (v - PART) / STEM; p = meet(mix(T, C0, k), lean_(radial, k)); }
    else { s = (v - PART - STEM) / (1 - PART - STEM); p = meet(C0, turned(lean_(radial, 1), goal, s)); }
    return s >= 1 - 1e-9 ? at : p;
  };
  // the net is pulled even: what a ray missed (under a wing, inside a nostril) is taken by the points around it. Plain numbers in one array: there are many turns
  const nu = 104, nv = 76, N3 = nu * 3; let G = new Float64Array((nv + 1) * N3), was = new Float64Array(G.length);
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) G.set(cast(i / nu, j / nv), j * N3 + i * 3);
  for (let turn_ = 0; turn_ < TURNS; turn_++) { was.set(G); for (let j = long_ && turn_ > 2 ? Math.round(nv * .56) : 1; j < nv; j++) for (let i = 0; i < nu; i++) { const q = j * N3 + i * 3, l = j * N3 + (i ? i - 1 : nu - 1) * 3, r = j * N3 + (i < nu - 1 ? i + 1 : 0) * 3; for (let c = 0; c < 3; c++) G[q + c] = was[q + c] * .3 + (was[l + c] + was[r + c] + was[q - N3 + c] + was[q + N3 + c]) * .175; }
    if (!long_ || turn_ < 3) for (let c = 0; c < 3; c++) { let a = 0; for (let i = 0; i < nu; i++) a += G[N3 + i * 3 + c]; for (let i = 0; i < nu; i++) G[i * 3 + c] = a / nu; } }
  // where there is no nose the sheet goes just under the skin of the head, so the two never fight
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) { const q = j * N3 + i * 3, x = G[q], y = G[q + 1], z = G[q + 2], k = .0011 * Math.max(smooth((j / nv - .9) / .1), 1 - smooth(F.off(x, y, z) / .008)); if (k) { const n = F.normal(x, y); G[q] = x - n[0] * k; G[q + 1] = y - n[1] * k; G[q + 2] = z - n[2] * k; } }
  const at3 = q => [G[q], G[q + 1], G[q + 2]];
  const point = (u, v) => { const x = clamp(u) * nu, y = clamp(v) * nv, i = Math.floor(x), j = Math.min(nv - 1, Math.floor(y)), a = j * N3 + (i % nu) * 3, b = j * N3 + ((i + 1) % nu) * 3, fx = x - i, fy = y - j; return mix(mix(at3(a), at3(b), fx), mix(at3(a + N3), at3(b + N3), fx), fy); };
  return { nu, nv, pole: Z, point, field, hole, holes, F, T, W, tip: r, edge, on };
}

// ---------------------------------------------------------------- an ear. In its own plane: x to the back of the head, y up, z away from the head
/** o, all optional: y: its height on the head, degrees; size; w, h: half of the width and of the height; out: how far its back edge stands off, degrees; lift: the whole ear off the head; lean: the top goes back, degrees; lobe: 0..1.5; point: 0..1;
 *  side: -1 the doll's right, 1 its left. -> point(u, v): u goes round, v from the hollow (0) over the rim to the root on the head (1) */
function earShape(S, o = {}, side = 1) {
  const { y = 2, size = 1, out = 24, lift = .022, lean = 10, lobe = 1, point = 0 } = o, w = (o.w ?? .125) * size, h = (o.h ?? .185) * size, thick = .042 * Math.sqrt(size);
  const on = onto(S), at = on(90, y), N = [1, 0, 0], t = out * RAD, l = lean * RAD, Xp = [Math.sin(t), 0, -Math.cos(t)], Zp = [Math.cos(t), 0, Math.sin(t)], Xa = add(Xp.map(v => v * Math.cos(l)), [0, 1, 0], -Math.sin(l)), Ya = add([0, Math.cos(l), 0], Xp, Math.sin(l));
  const O = add(add(at, N, lift + Math.sin(t) * w * .55), Xp, w * .12), world = (x, yy, z) => add(add(add(O, Xa, x), Ya, yy), Zp, z);
  const skinAt = p => { const d = Math.hypot(...p), a = Math.atan2(p[0], p[2]), e = Math.asin(p[1] / d), q = S(a, e); return { q, gap: d - Math.hypot(...q), a: a / RAD, e: e / RAD }; };
  /** The outline: a wide round top, a narrower lobe */
  const outline = f => { const c = Math.cos(f), s = Math.sin(f), low = Math.max(0, -s); let x = w * c * (1 + .1 * s - .2 * low * low), yy = h * s * (1 + .12 * (lobe - 1) * low ** 4); const p = point * gauss((f - 1.05) / .32); return [x + p * w * .22, yy * (1 + p * .34)]; };
  const sector = f => { const s = Math.sin(f), c = Math.cos(f); return { rim: clamp(.35 + .75 * smooth((s + .5) / .9) + .3 * c) * smooth((c + .99) / .35 + Math.max(0, s) * .9), lobe: smooth((-s - .55) / .3), front: smooth((-c - .6) / .35) * (1 - .6 * smooth(Math.abs(s) * 1.4 - .5)) }; };
  /** The front of the ear over (rho, angle): the hollow, the inner ridge with its fork, the groove, the little flap before the hole */
  const relief = (rho, f) => {
    const Q = sector(f), [ox, oy] = outline(f), x = ox * rho, yy = oy * rho, soft = 1 - Q.lobe;
    let z = .016 - .048 * size * gauss(Math.hypot((x + w * .16) / (w * .36), (yy + h * .08) / (h * .3))); // the hollow
    z += .034 * size * gauss((rho - .52) / .11) * soft * clamp(.3 + Math.cos(f) * .9 + Math.sin(f) * .5); // the inner ridge
    z -= .012 * size * gauss((rho - .72) / .09) * soft * Q.rim; // the groove under the rim
    z += .022 * size * smooth((rho - .7) / .16) * Q.rim; // the rim stands up
    z += .046 * size * gauss(Math.hypot((x + w * .66) / (w * .24), (yy + h * .15) / (h * .17))); // the flap before the hole
    z += .008 * Q.lobe * gauss((rho - .7) / .22);
    return z - .03 * Q.front * rho * rho;
  };
  const F1 = .52, F2 = .7;
  const local = (u, v) => {
    const f = -u * TAU, Q = sector(f), [ox, oy] = outline(f), R = .85, th = thick * (.55 + .45 * Q.rim + .25 * Q.lobe);
    if (v <= F1) { const rho = v / F1 * R, k = 1 - rho / R; return { x: ox * rho - w * .14 * k * k, y: oy * rho - h * .06 * k * k, z: relief(rho, f), rho, f, side: 0, Q }; }
    const zr = relief(R, f);
    if (v <= F2) { const b = (v - F1) / (F2 - F1) * Math.PI, rho = R + (1 - R) * Math.sin(b) * (1 + .15 * Q.rim); return { x: ox * rho, y: oy * rho, z: zr - th / 2 + th / 2 * Math.cos(b), rho, f, side: b / Math.PI, Q }; }
    const s = (v - F2) / (1 - F2), rho = lerp(R, .5, s); return { x: ox * rho, y: oy * rho, z: zr - th - .012 * Math.sin(s * Math.PI), rho, f, side: 1, back: s, Q };
  };
  const right = (u, v) => {
    const L = local(u, v); let p = world(L.x, L.y, L.z);
    if (L.back !== undefined) { const root = skinAt(world(L.x, L.y, 0)).q, q = add(root, unit(root), -.022); p = mix(p, q, smooth(L.back)); }
    else if (L.side === 0 && L.rho < .75) { const g = skinAt(p), least = .008 + L.z * .25 + .03 * size * L.rho * L.rho; if (g.gap < least) p = add(p, unit(p), (least - g.gap) * (1 - smooth((L.rho - .55) / .2))); }
    return p;
  };
  const fn = side > 0 ? right : (u, v) => { const p = right(1 - u, v); return [-p[0], p[1], p[2]]; };
  const lobeAt = (() => { const p = right(.25, F1 + (F2 - F1) * .5); return [side * (p[0] + .006), p[1] + .008, p[2]]; })();
  return { w, h, point: fn, local: (u, v) => local(side > 0 ? u : 1 - u, v), lobe: lobeAt, at: [side * at[0], at[1], at[2]], skinAt };
}

// ---------------------------------------------------------------- on a doll. K: what dress() of dolls.js gets ({ sheet, mat, lin, head, S, skin, D, ball })
const painted = new WeakMap();
/** The skin of this head, coloured point by point: the same stuff as the head itself, so no step of colour shows at the edge */
function flesh(K) {
  const { D, mat, lin, skin } = K, tone = D.head.tone; if (tone) return { m: mat(D.skinKind || 'latex', null), base: tone };
  let m = painted.get(skin); if (!m) { m = skin.clone(); m.vertexColors = true; m.color.set('#ffffff'); m.onBeforeCompile = skin.onBeforeCompile; m.customProgramCacheKey = () => 'flesh' + skin.customProgramCacheKey(); painted.set(skin, m); } const c = lin(D.skin); return { m, base: () => c };
}
const shapes = new WeakMap();
/** The shape of the nose of a design: two dolls of one kind build it once */
function shapeFor(K, o) { const all = { mouth: K.D.mouth ? K.D.mouth.at : -45, ...o }, key = JSON.stringify(all), of = shapes.get(K.D.head) || new Map(); shapes.set(K.D.head, of); if (!of.has(key)) of.set(key, noseShape(K.S, all)); return of.get(key); }
/** What moves on a nose, as offsets of its points: wide (a grin, a smile, anger), sniff (the nostrils flare), droop (the mouth is wide open). Nothing of it reaches the edge */
function noseFields(N, rest) {
  const n = rest.length, wide = new Float32Array(n), sniff = new Float32Array(n), droop = new Float32Array(n), t = N.tip / .76, near = (p, c, r) => { const x = (p[0] - c[0]) / r, y = (p[1] - c[1]) / r, z = (p[2] - c[2]) / r; return Math.exp(-(x * x + y * y + z * z)); };
  for (let q = 0; q < n; q += 3) { const p = [rest[q], rest[q + 1], rest[q + 2]], edge = smooth(N.F.off(...p) / (.3 * t)); if (!edge) continue;
    N.W.forEach((c, i) => { const s = i ? 1 : -1, w = near(p, c, t * .8) * edge; wide[q] += s * .2 * t * w; wide[q + 1] += .15 * t * w; sniff[q] += s * .25 * t * w; sniff[q + 1] += .08 * t * w; });
    for (const h of N.holes) { const g = near(p, h.c, t * .34) * edge * .17 * t, x = p[0] - h.c[0], z = p[2] - h.c[2], l = Math.hypot(x, z, .02); sniff[q] += x / l * g; sniff[q + 2] += z / l * g; }
    const d = near(p, N.T, t * 1.25) * edge; droop[q + 1] -= .17 * t * d; droop[q + 2] += .03 * t * d; }
  return { wide, sniff, droop };
}
/** How much of each the state of a doll asks for */
const feeling = s => [clamp(.75 * clamp(s.grin || 0) + .5 * clamp(s.smile || 0) + .5 * clamp(s.brow || 0) + clamp(s.sneer || 0)), clamp(s.sniff || 0), smooth(((s.mouth || 0) - .35) / .55)].map(v => Math.round(v * 100) / 100);
function nose(K, o = {}) {
  const { sheet, lin, D } = K, S = K.S, N = shapeFor(K, o), { m, base } = flesh(K), red = lin(o.redden || '#bf5f4a'), dark = lin('#2c0d09'), blush = o.red ?? .22;
  const mesh = sheet(K.under || K.head, m, N.nu, N.nv, (u, v) => N.point(u, v), { paint: (u, v, p) => { const [a, e] = N.F.angles(p[0], p[1]); let c = base(a, e); const q = sub(p, N.T), k = Math.max(gauss(Math.hypot(...q) / (N.tip * 1.5)), ...N.W.map(w => .8 * gauss(Math.hypot(...sub(p, w)) / (N.tip * .8)))); c = mix(c, red, blush * k * smooth(N.F.off(...p) / .04)); const h = N.hole(...p); return mix(c, dark, .94 * smooth((.02 - h) / .018)); } });
  const pole = () => { const normals = mesh.geometry.attributes.normal; for (let i = 0; i <= N.nu; i++) normals.setXYZ(i, ...N.pole); }; pole();
  mesh.name = 'nose'; mesh.userData = { S, shape: N };
  const rest = Float32Array.from(mesh.geometry.attributes.position.array), F = noseFields(N, rest), row = N.nu + 1; let last = '0,0,0';
  mesh.userData.move = s => { const k = feeling(s); if (String(k) === last) return; last = String(k); const [a, b, c] = k, P = [0, 0, 0]; mesh.put((u, v, i, j) => { const q = (j * row + i) * 3; for (let n = 0; n < 3; n++) P[n] = rest[q + n] + a * F.wide[q + n] + b * F.sniff[q + n] + c * F.droop[q + n]; return P; }); pole(); };
  return mesh;
}

// ---------------------------------------------------------------- the fold of a cheek: a soft ridge from behind the wing of the nose, that melts into the face
/** F: { to: [[side, up], ...] in degrees, the way of the ridge from the nose; h: how high; w: how wide }; from: [side, up] behind the wing. -> at(u, v): [side, up, how far out, across -1 (the mouth) .. 1 (the cheek), how much of the ridge] for side 1 */
function foldShape(S, F, from) {
  const P = [from, ...F.to], R = Math.hypot(...S(0, from[1] * RAD)), h = F.h ?? .03, w = (F.w ?? .07) / R / RAD;
  const line = v => { const s = clamp(v) * (P.length - 1), k = Math.min(P.length - 2, Math.floor(s)), t = s - k, q = i => P[clamp(i, 0, P.length - 1)]; return [0, 1].map(c => { const a = q(k - 1)[c], b = q(k)[c], d = q(k + 1)[c], e = q(k + 2)[c]; return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t ** 3); }); };
  return { at: (u, v) => {
    const x = u * 2 - 1, c = line(v), a = line(v - .02), b = line(v + .02), da = b[0] - a[0], de = b[1] - a[1], l = Math.hypot(da, de) || 1, env = smooth(v / .22) * (1 - smooth((v - .4) / .6)), across = x * (x < 0 ? .5 : 1.4) * w * (.5 + .5 * Math.sin(Math.PI * (v * .86 + .07))), k = env * (1 - x * x) ** 2;
    return [c[0] - de / l * across, c[1] + da / l * across, h * k - .0012 * (1 - smooth(k / .12)), x, env];
  } };
}
function folds(K, D) {
  const { sheet, lin, S } = K, { m, base } = flesh(K), shade = lin('#9a5640'), N = D.nose ? shapeFor(K, D.nose) : null, M = D.mouth ? Mouth.shape(D.mouth, S) : null;
  return [-1, 1].map(side => {
    const long = N && D.nose.long > .35, R = Math.hypot(...S(0, (D.nose?.down ?? -6) * RAD)), from = D.folds.from || (!N ? [14, -8] : [Math.asin((long ? D.nose.width * 1.1 : Math.abs(N.W[1][0]) + N.tip * .25) / R) / RAD, (D.nose.down ?? -6) + 1]), G = foldShape(S, D.folds, from);
    const nu = 20, nv = 44, pts = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pts.push(G.at(side > 0 ? 1 - i / nu : i / nu, j / nv));
    const lies = onto(S), mesh = sheet(K.under || K.head, m, nu, nv, (u, v, i, j) => { const [a, e, out] = pts[j * (nu + 1) + i]; return lies(side * a, e, out); }, { wrap: false, paint: (u, v) => { const [a, e, , x, env] = G.at(side > 0 ? 1 - u : u, v); return mix(base(side * a, e), shade, .2 * env * gauss((x + .45) / .3)); } });
    mesh.name = 'fold'; let last = '';
    /* it lies on the living skin of mouth.js, and goes aside when the mouth is wide */
    mesh.userData = { S, side, move: s => { if (!M) return; const st = M.set(s), key = JSON.stringify(st); if (key === last) return; last = key; mesh.put((u, v, i, j) => { const [a, e, out] = pts[j * (nu + 1) + i], p = side * a, aside = side * Math.max(0, M.W() + 6 - Math.abs(p - st.x)) * gauss((e - D.mouth.at - M.bend() * .8) / 17); return M.on(p + aside, e, out); }); } };
    mesh.userData.move({});
    return mesh;
  });
}

function ears(K, o = {}) {
  const { sheet, lin, S, mat, ball } = K, { m, base } = flesh(K), red = lin(o.redden || '#bd5a48'), deep = lin('#713023');
  return [-1, 1].map(side => {
    const E = earShape(S, o, side), mesh = sheet(K.under || K.head, m, 64, 50, (u, v) => E.point(u, v), { paint: (u, v, p) => {
      const L = E.local(u, v), g = E.skinAt(p); let c = base(g.a, g.e); const soft = L.back === undefined ? 1 : 1 - smooth(L.back * 1.3);
      c = mix(c, red, .34 * soft * clamp(smooth((L.rho - .7) / .25) * (.4 + .6 * L.Q.rim) + L.Q.lobe * smooth((L.rho - .4) / .4)));
      if (L.side === 0) c = mix(c, deep, clamp(.66 * gauss(Math.hypot((L.x + E.w * .18) / (E.w * .3), (L.y + E.h * .08) / (E.h * .24))) + .22 * gauss((L.rho - .71) / .09) * L.Q.rim * (1 - L.Q.lobe)));
      return c; } });
    mesh.name = 'ear'; mesh.userData = { S, shape: E, side };
    if (o.ring) { const b = ball(K.under || K.head, mat('light', o.ring, { lit: 2.2 }), ...E.lobe, .032); b.castShadow = false; }
    return mesh;
  });
}
/** What the design asks for. -> move(state): the nose and the folds react to the face; call it with the state the mouth is told */
function build(K, D) { const live = []; if (D.nose) live.push(nose(K, D.nose)); if (D.ears) ears(K, D.ears); if (D.folds) live.push(...folds(K, D)); return s => { for (const m of live) m.userData.move(s); }; }
return { front, noseShape, earShape, foldShape, nose, ears, folds, build };
});
